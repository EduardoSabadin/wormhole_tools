'use strict';
/*
 * Parser de wikitext da EVE University Wiki (wiki.eveuniversity.org) — sem IA, só regras.
 * Usado em dois lugares:
 *   - tools/import-wiki.js (Node) para gerar js/kb-wiki.js;
 *   - js/wiki.js (navegador) para buscar sites desconhecidos em tempo real.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WikiParse = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  const norm = (s) => String(s || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  /* ---------- Templates: {{nome|a|b|k=v}} com chaves aninhadas ---------- */
  function splitTop(s, sep) {
    const out = [];
    let depth = 0, sq = 0, cur = '';
    for (let i = 0; i < s.length; i++) {
      const two = s.slice(i, i + 2);
      if (two === '{{') { depth++; cur += two; i++; continue; }
      if (two === '}}') { depth--; cur += two; i++; continue; }
      if (two === '[[') { sq++; cur += two; i++; continue; }
      if (two === ']]') { sq--; cur += two; i++; continue; }
      if (s[i] === sep && depth === 0 && sq === 0) { out.push(cur); cur = ''; continue; }
      cur += s[i];
    }
    out.push(cur);
    return out;
  }

  /** Todas as chamadas de template de nível superior; devolve [{name, pos:[...], named:{...}, start, end}]. */
  function templates(text) {
    const out = [];
    let i = 0;
    while ((i = text.indexOf('{{', i)) !== -1) {
      let depth = 0, j = i;
      for (; j < text.length; j++) {
        if (text.startsWith('{{', j)) { depth++; j++; } else if (text.startsWith('}}', j)) { depth--; j++; if (!depth) break; }
      }
      if (depth) break;
      const inner = text.slice(i + 2, j - 1);
      const parts = splitTop(inner, '|');
      const name = parts.shift().trim();
      const pos = [], named = {};
      for (const p of parts) {
        const m = p.match(/^\s*([\w ]+?)\s*=([\s\S]*)$/);
        if (m && !/^\d+$/.test(m[1])) named[m[1].toLowerCase()] = m[2].trim();
        else pos.push(p.trim());
      }
      out.push({ name, key: norm(name), pos, named, start: i, end: j + 1 });
      i = j + 1;
    }
    return out;
  }

  /** Wikitext → texto simples (para resumos curtos). */
  function plain(s) {
    let t = String(s || '');
    for (let k = 0; k < 5 && /\{\{[^{}]*\}\}/.test(t); k++) {
      t = t.replace(/\{\{\s*co\s*\|[^|{}]*\|([^{}]*)\}\}/gi, '$1').replace(/\{\{[^{}]*\}\}/g, '');
    }
    return t
      .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '')
      .replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '')
      .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1')
      .replace(/\[\[([^\]]*)\]\]/g, '$1')
      .replace(/\[https?:\S+ ([^\]]*)\]/g, '$1')
      .replace(/'''?/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ---------- Template:Npcwh → tabela de naves Sleeper ---------- */
  function parseNpcCodes(wikitext) {
    const codes = {};
    const re = /^\|\s*([^=\n<]+?)\s*=\s*<tr>([\s\S]*?)<\/tr>/gm;
    let m;
    while ((m = re.exec(wikitext))) {
      const keys = m[1].split('|').map((k) => k.trim()).filter(Boolean);
      const body = m[2];
      const name = keys[0];
      const hullM = body.match(/icon_red_(\w+)\.png/i);
      const hull = hullM ? hullM[1][0].toUpperCase() + hullM[1].slice(1).toLowerCase() : null;
      const ewar = [];
      if (/Stasis Webifier/.test(body)) ewar.push('web');
      if (/Warp (Disruptor|Scrambler)/.test(body)) ewar.push('scram');
      if (/Energy Neutrali[sz]/.test(body)) ewar.push('neut');
      if (/Remote Repair/.test(body)) ewar.push('rr');
      let dps = 0;
      const dre = /(\d[\d,]*)\s*\[\[image:icon_\w+\.png\|\d+px\|link=\|DPS/gi;
      let d;
      while ((d = dre.exec(body))) dps += parseInt(d[1].replace(/,/g, ''), 10) || 0;
      const info = { name, hull, ewar, dps };
      for (const k of keys) if (!codes[k.toLowerCase()]) codes[k.toLowerCase()] = info; // #switch: o primeiro vence
    }
    return codes;
  }

  /* ---------- Template:Whisk → classe + blue loot ---------- */
  function parseWhisk(wikitext) {
    const out = {};
    let cls = null;
    for (const line of wikitext.split('\n')) {
      const c = line.match(/<!--\s*Class\s*(\d)\s*-->/i);
      if (c) { cls = 'C' + c[1]; continue; }
      const m = line.match(/^\|\s*([^=]+?)\s*=\s*\*?\s*([\d,]+)/);
      if (!m || !cls) continue;
      const info = { cls, isk: parseInt(m[2].replace(/,/g, ''), 10) };
      m[1].split('|').forEach((k) => (out[k.trim().toLowerCase()] = info));
    }
    return out;
  }

  /* ---------- "List of data and relic sites" → padrões k-space ---------- */
  function parseDataRelicList(wikitext) {
    const out = [];
    const tables = wikitext.split(/\n\{\|/).slice(1);
    for (const tb of tables) {
      const body = tb.split(/\n\|\}/)[0];
      const rows = body.split(/\n\|-/);
      const head = rows.find((r) => /site name/i.test(r));
      if (!head) continue;
      const cols = head.split(/\n!/).slice(1).map((c) => plain(c.split('|').pop()));
      const kind = /relic/i.test(cols[0]) ? 'relic' : 'data';
      const contNames = cols.slice(3);
      for (const r of rows) {
        if (r === head) continue;
        const cells = r.split(/\n\|/).slice(1).map((c) => plain(c.replace(/^\s*(?:[a-z-]+="[^"]*"\s*)+\|/i, '')));
        if (cells.length < 4) continue;
        const nm = cells[0].match(/^(\w+)\s*\(Faction\)\s*(.+)$/);
        if (!nm) continue;
        const containers = {};
        contNames.forEach((cn, i) => {
          const v = (cells[3 + i] || '').trim();
          if (/^\d+$/.test(v)) containers[cn] = +v;
        });
        out.push({ tier: nm[1], suffix: nm[2].trim(), kind, safe: /^yes/i.test(cells[1]), scan: cells[2].trim(), containers });
      }
    }
    return out;
  }

  /* ---------- Página de site → entrada ---------- */
  const HULL_WORDS = /(frigate|destroyer|cruiser|battlecruiser|battleship|sentry|tower|dreadnought|carrier|titan|elite)/i;

  function firstParagraph(wikitext) {
    let body = wikitext;
    for (const t of templates(wikitext).reverse()) body = body.slice(0, t.start) + body.slice(t.end);
    for (const para of body.split(/\n\s*\n|\n(?==)/)) {
      const line = para.trim();
      if (!line || /^(=|\*|#|:|\||\{\||\[\[(File|Image|Category):)/i.test(line)) continue;
      const p = plain(line);
      if (p.length < 40) continue;
      return p.length > 360 ? p.slice(0, p.lastIndexOf(' ', 350)) + '…' : p;
    }
    return null;
  }

  /**
   * @param title  título da página na wiki
   * @param wikitext conteúdo
   * @param ctx    { npc: tabela de parseNpcCodes, whisk: tabela de parseWhisk, cats: [categorias] }
   */
  function parseSitePage(title, wikitext, ctx = {}) {
    const npcCodes = ctx.npc || {};
    const whisk = ctx.whisk || {};
    const cats = (ctx.cats || []).map((c) => c.replace(/^Category:/, ''));
    const tpl = templates(wikitext);
    const e = { t: title };
    const ewar = new Set();

    const kindOf = () => {
      const c = cats.join('|');
      if (/Wormhole sites/.test(c)) return 'wh';
      if (/DED Complexes/.test(c)) return 'ded';
      if (/Combat Anomalies/.test(c)) return 'anom';
      if (/Unrated Complexes/.test(c)) return 'unrated';
      if (/Gas sites/.test(c)) return 'gas';
      if (/Relic sites/.test(c)) return 'relic';
      if (/Data sites/.test(c)) return 'data';
      return null;
    };
    const kind = kindOf();
    if (kind) e.k = kind;

    // Ondas de Sleepers
    const waves = [];
    let cur = null;
    for (const t of tpl) {
      if (t.key === 'whcobox') {
        const inner = templates(t.pos.join('|'));
        for (const it of inner) if (it.key === 'whisk' && it.pos[0]) {
          const w = whisk[it.pos[0].toLowerCase()];
          if (w) Object.assign(e, { cls: w.cls, isk: w.isk });
        }
        const isk = t.pos.join(' ').match(/([\d,]{6,})\s*ISK/i);
        if (isk && !e.isk) e.isk = parseInt(isk[1].replace(/,/g, ''), 10);
        continue;
      }
      if (t.key !== 'npcwh') continue;
      const code = (t.pos[0] || '').toLowerCase();
      if (code === 'start' || code === 'start2' || code === 'end') continue;
      if (code === 'wave') { cur = { l: plain(t.pos[1] || `Wave ${waves.length + 1}`), s: [] }; waves.push(cur); continue; }
      const info = npcCodes[code];
      if (!cur) { cur = { l: 'Wave 1', s: [] }; waves.push(cur); }
      const n = parseInt(t.pos[1], 10) || 1;
      const ship = { n, c: code };
      if (info) { ship.name = info.name; ship.hull = info.hull; ship.dps = info.dps; info.ewar.forEach((x) => ewar.add(x)); }
      if (/trigger/i.test(t.pos.slice(2).join(' '))) ship.tr = 1;
      cur.s.push(ship);
    }
    if (waves.length) e.waves = waves;
    const wk = whisk[norm(title.replace(/\s*\(updated\)\s*$/i, ''))];
    if (!e.cls && wk) Object.assign(e, { cls: wk.cls, isk: wk.isk });
    if (!e.isk) {
      const isk = wikitext.match(/Blue Loot\s*=\s*([\d,]+)/i);
      if (isk) e.isk = parseInt(isk[1].replace(/,/g, ''), 10);
    }

    // DED / combate k-space
    const info = tpl.find((t) => t.key === 'cmbsiteinfo');
    if (info) {
      const n = info.named;
      if (n.rating) e.ded = plain(n.rating);
      if (n['ship limit']) e.limit = plain(n['ship limit']);
      if (n.faction) e.fac = plain(n.faction);
      if (n.location) e.loc = plain(n.location);
      if (n.type && !e.k) e.k = plain(n.type).toLowerCase();
    }

    // Tabelas de NPC / containers
    const npcRows = [];
    const cont = [];
    for (const t of tpl) {
      if (t.key !== 'npctablerow') continue;
      const [type, qty, names] = t.pos;
      const row = { type: plain(type), n: plain(qty), name: plain(names || '') };
      if (t.named.note) row.note = plain(t.named.note);
      if (/hackable|analy[sz]able/i.test(row.type)) cont.push({ n: row.n, name: row.name, note: row.note });
      else if (HULL_WORDS.test(row.type)) {
        npcRows.push(row);
        if (t.named.trigger) row.tr = 1;
        if (t.named.ewar) {
          const ew = t.named.ewar;
          if (/web/i.test(ew)) ewar.add('web');
          if (/scram|disrupt|point/i.test(ew)) ewar.add('scram');
          if (/neut/i.test(ew)) ewar.add('neut');
          if (/ecm|jam/i.test(ew)) ewar.add('ecm');
          if (/damp/i.test(ew)) ewar.add('damp');
          if (/\bTP\b|paint/i.test(ew)) ewar.add('tp');
        }
      }
    }
    if (cont.length) e.cont = cont.slice(0, 8);
    if (npcRows.length) {
      const byType = {};
      for (const r of npcRows) {
        const v = parseInt(r.n, 10);
        if (!isNaN(v)) byType[r.type] = (byType[r.type] || 0) + v;
      }
      if (Object.keys(byType).length) e.npcs = byType;
    }

    const exp = tpl.find((t) => t.key === 'expected npc');
    if (exp && !e.npcs) {
      const byType = {};
      for (const [k, v] of Object.entries(exp.named)) {
        const n = parseInt(v, 10);
        const ty = k.replace(/^totalexp/i, '');
        if (n) byType[ty[0].toUpperCase() + ty.slice(1)] = n;
      }
      if (Object.keys(byType).length) e.npcs = byType;
    }

    // Gás
    const gas = tpl.find((t) => /^infobox gas/.test(t.key));
    if (gas) {
      const g = plain(gas.named['is guarded'] || '');
      if (/^no/i.test(g)) e.guard = 0; else if (/^yes/i.test(g)) e.guard = 1;
      if (gas.named['cloud damage'] && !/none/i.test(gas.named['cloud damage'])) e.cloudDmg = plain(gas.named['cloud damage']);
    }

    if (ewar.size) e.ewar = [...ewar];
    const sum = firstParagraph(wikitext);
    if (sum) e.sum = sum;
    e.npc = verdict(e);
    if (!e.npc) delete e.npc;
    return e;
  }

  /** Veredito de NPCs só com regras sobre os dados estruturados. */
  function verdict(e) {
    if (e.waves && e.waves.length) return 'yes';
    if (e.npcs && Object.keys(e.npcs).length) return 'yes';
    if (e.ded) return 'yes';
    if (e.k === 'anom' || e.k === 'ded') return 'yes';
    if (e.guard === 1) return 'yes';
    if (e.guard === 0) return 'no';
    return null;
  }

  /** Dados úteis o bastante para valer a pena guardar/mostrar? */
  const useful = (e) => !!(e.waves || e.npcs || e.ded || e.cont || e.isk || e.guard != null || e.sum);

  return { norm, templates, plain, parseNpcCodes, parseWhisk, parseDataRelicList, parseSitePage, verdict, useful };
});
