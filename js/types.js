'use strict';
/*
 * Tipos de item do EVE (naves, drones, containers, estruturas…) vindos da ESI, a API oficial da CCP:
 *   - estática: js/kb-types.js (gerado por tools/import-esi.js);
 *   - ao vivo: typeID ou nome que não está na base → consulta a ESI (CORS liberado) e guarda no localStorage.
 * O D-scan traz o typeID na primeira coluna, então praticamente tudo é identificável.
 */
window.TypesKB = (() => {
  const ESI = 'https://esi.evetech.net/latest';
  const STATIC = window.KB_TYPES || { groups: {}, types: {} };
  const KEY = 'eveTranslator.typesCache';
  const DAY = 86400000;
  const HIT_TTL = 90 * DAY;
  const MISS_TTL = 2 * DAY;
  const ERR_TTL = 10 * 60000;
  const MINING_HOLD = 1556; // dogma generalMiningHoldCapacity

  let cache = { t: {}, g: {}, n: {} }; // tipos por id, grupos por id, nome → id
  try { cache = { ...cache, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { /* ignora */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* ignora */ } };
  const pending = new Set();
  const errors = {};
  let onUpdate = () => {};

  const fresh = (c) => c && Date.now() - c.ts < (c.miss ? MISS_TTL : HIT_TTL);
  const lc = (s) => String(s || '').trim().toLowerCase();

  let nameIdx = null;
  const byNameIdx = () => {
    if (!nameIdx) {
      nameIdx = {};
      for (const [id, v] of Object.entries(STATIC.types)) if (!nameIdx[lc(v[0])]) nameIdx[lc(v[0])] = +id;
    }
    return nameIdx;
  };

  function group(gid) {
    const g = STATIC.groups[gid] || (cache.g[gid] && cache.g[gid].v);
    return g ? { name: g[0], cat: g[1] } : null;
  }

  function entry(id, v, src) {
    const g = group(v[1]);
    return { id: +id, name: v[0], groupId: v[1], group: g ? g.name : null, cat: g ? g.cat : null,
      flags: v[2] ? v[2].split(',') : [], src };
  }

  /** { id, name, group, cat, flags, src } | { miss: true } | null (ainda não consultado) */
  function lookup(id, name) {
    // ID que contradiz um nome conhecido (ex.: colado à mão errado) → vale o nome.
    // Nome desconhecido com ID válido → vale o ID (cliente em russo/alemão/… mostra nomes traduzidos).
    const sidByName = name ? byNameIdx()[lc(name)] : null;
    if (sidByName && id && +id !== sidByName) id = null;
    if (id && STATIC.types[id]) return entry(id, STATIC.types[id], 'static');
    if (id && fresh(cache.t[id])) return cache.t[id].miss ? { miss: true } : entry(id, cache.t[id].v, 'live');
    const n = lc(name);
    if (!n) return null;
    const sid = byNameIdx()[n];
    if (sid) return entry(sid, STATIC.types[sid], 'static');
    const c = cache.n[n];
    if (fresh(c)) return c.miss ? { miss: true } : lookup(c.id, null);
    return null;
  }

  async function get(url, body) {
    const res = await fetch(ESI + url, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function fetchType(id) {
    const t = await get(`/universe/types/${id}/`);
    if (!t) { cache.t[id] = { ts: Date.now(), miss: true }; return; }
    if (!group(t.group_id)) {
      const g = await get(`/universe/groups/${t.group_id}/`);
      if (g) cache.g[t.group_id] = { ts: Date.now(), v: [g.name, g.category_id] };
    }
    const flags = (t.dogma_attributes || []).some((a) => a.attribute_id === MINING_HOLD && a.value > 0) ? 'mine' : '';
    cache.t[id] = { ts: Date.now(), v: flags ? [t.name, t.group_id, flags] : [t.name, t.group_id] };
  }

  async function fetchName(name) {
    const r = await get('/universe/ids/', [name]);
    const hit = r && (r.inventory_types || []).find((x) => lc(x.name) === lc(name));
    if (!hit) { cache.n[lc(name)] = { ts: Date.now(), miss: true }; return; }
    cache.n[lc(name)] = { ts: Date.now(), id: hit.id };
    if (!lookup(hit.id)) await fetchType(hit.id);
  }

  const status = (key) => (pending.has(key) ? 'pending' : errors[key] && Date.now() - errors[key] < ERR_TTL ? 'error' : null);
  const keyOf = (id, name) => (id ? `#${id}` : lc(name));

  /** Dispara a consulta ao vivo (uma vez por chave). */
  function request(id, name) {
    const key = keyOf(id, name);
    if (!key || status(key) || lookup(id, name)) return;
    pending.add(key);
    (id ? fetchType(id) : fetchName(name))
      .then(save)
      .catch(() => { errors[key] = Date.now(); })
      .finally(() => { pending.delete(key); onUpdate(); });
  }

  /** Nomes de tipos conhecidos (para reconhecer nomes de naves dentro de textos). */
  const isTypeName = (s) => !!byNameIdx()[lc(s)];

  return {
    lookup, request, isTypeName, status: (id, name) => status(keyOf(id, name)),
    clearCache() { cache = { t: {}, g: {}, n: {} }; save(); },
    get generated() { return STATIC.generated || null; },
    set onUpdate(fn) { onUpdate = fn || (() => {}); },
  };
})();
