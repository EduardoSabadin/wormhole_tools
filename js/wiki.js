'use strict';
/*
 * Base vinda da EVE University Wiki:
 *   - estática: js/kb-wiki.js (gerado por tools/import-wiki.js);
 *   - ao vivo: quando um nome não está em lugar nenhum, consulta a API da wiki (CORS com origin=*),
 *     interpreta com WikiParse e guarda o resultado no localStorage.
 */
window.WikiKB = (() => {
  const API = 'https://wiki.eveuniversity.org/api.php';
  const PAGE = 'https://wiki.eveuniversity.org/';
  const STATIC = window.KB_WIKI || { sites: {}, npc: {}, whisk: {}, dr: [] };
  const KEY = 'eveTranslator.wikiCache';
  const DAY = 86400000;
  const HIT_TTL = 30 * DAY;   // achou: revalida depois de 30 dias
  const MISS_TTL = 3 * DAY;   // não achou: tenta de novo em 3 dias (a wiki pode ter documentado nesse meio tempo)
  const ERR_TTL = 10 * 60000; // erro de rede: tenta de novo em 10 min (só em memória)
  const { norm } = WikiParse;

  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { cache = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* storage cheio/indisponível */ } };
  const pending = new Set();
  const errors = {};
  let onUpdate = () => {};

  const fresh = (c) => c && Date.now() - c.ts < (c.e ? HIT_TTL : MISS_TTL);
  const pageUrl = (title) => PAGE + encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/');

  /** { e, src: 'static'|'live', ts } | { miss: true, ts } | null (nunca consultado) */
  function lookup(name) {
    const key = norm(name);
    if (STATIC.sites[key]) return { e: STATIC.sites[key], src: 'static', ts: STATIC.generated };
    const c = cache[key];
    if (fresh(c)) return c.e ? { e: c.e, src: 'live', ts: c.ts } : { miss: true, ts: c.ts };
    return null;
  }

  function status(name) {
    const key = norm(name);
    if (pending.has(key)) return 'pending';
    if (errors[key] && Date.now() - errors[key] < ERR_TTL) return 'error';
    return null;
  }

  async function api(params) {
    const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = await res.json();
    if (j.error) throw new Error(j.error.info || j.error.code);
    return j;
  }

  async function page(title) {
    const j = await api({ action: 'query', prop: 'revisions|categories', rvprop: 'content|timestamp', rvslots: 'main',
      cllimit: 'max', titles: title, redirects: '1' });
    const p = j.query.pages[0];
    if (!p || p.missing || !p.revisions) return null;
    return { title: p.title, text: p.revisions[0].slots.main.content, ts: p.revisions[0].timestamp,
      cats: (p.categories || []).map((c) => c.title) };
  }

  async function fetchSite(name) {
    let pg = await page(name);
    if (!pg) {
      // Título com outra grafia/maiúsculas: só aceita correspondência exata depois de normalizar.
      const j = await api({ action: 'query', list: 'search', srsearch: name, srnamespace: '0', srlimit: '10' });
      const want = norm(name);
      const hit = j.query.search.find((r) => norm(r.title.replace(/\s*\(updated\)\s*$/i, '')) === want);
      if (hit) pg = await page(hit.title);
    }
    if (!pg || /#redirect/i.test(pg.text.slice(0, 20))) return null;
    const e = WikiParse.parseSitePage(pg.title, pg.text, { npc: STATIC.npc, whisk: STATIC.whisk, cats: pg.cats });
    if (!WikiParse.useful(e)) return null;
    e.rev = pg.ts.slice(0, 10);
    return e;
  }

  function request(name) {
    const key = norm(name);
    if (!key || pending.has(key) || status(name) === 'error' || lookup(name)) return;
    pending.add(key);
    fetchSite(name)
      .then((e) => { cache[key] = { ts: Date.now(), e }; save(); })
      .catch(() => { errors[key] = Date.now(); })
      .finally(() => { pending.delete(key); onUpdate(); });
  }

  /** Padrões k-space da "List of data and relic sites": "Ruined Guristas Monument Site" → linha da tabela. */
  function dataRelic(name) {
    const n = String(name || '').trim();
    for (const d of STATIC.dr) {
      if (n.startsWith(d.tier + ' ') && n.endsWith(' ' + d.suffix) && n.length > d.tier.length + d.suffix.length + 2) return d;
    }
    return null;
  }

  function clearCache() { cache = {}; save(); }

  return {
    lookup, request, status, dataRelic, pageUrl, clearCache,
    get generated() { return STATIC.generated || null; },
    set onUpdate(fn) { onUpdate = fn || (() => {}); },
  };
})();
