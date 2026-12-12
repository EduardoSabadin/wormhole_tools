#!/usr/bin/env node
'use strict';
/*
 * Importa da ESI (API oficial da CCP) todos os tipos que podem aparecer no D-scan / overview
 * e gera js/kb-types.js: typeID → nome + grupo (+ marcas de papel das naves).
 *
 *   node tools/import-esi.js            # gera o arquivo
 *   node tools/import-esi.js --dry-run  # só mostra o resumo
 *
 * Sem dependências (Node 18+). Concorrência baixa para respeitar o rate limit da ESI.
 */
const fs = require('fs');
const path = require('path');

const ESI = 'https://esi.evetech.net/latest';
const OUT = path.join(__dirname, '..', 'js', 'kb-types.js');
const DRY = process.argv.includes('--dry-run');
const UA = 'eveTranslator-kb-import/1.0 (static knowledge base builder)';
// Ship, Celestial (containers, wrecks…), Station, Drone, Deployable, Starbase, Sovereignty, Asteroid, Orbitals, Structure, Fighter
const CATEGORIES = [6, 2, 3, 18, 22, 23, 25, 40, 46, 65, 87];
// NPCs (Entity): ~7.000 tipos — só os GRUPOS vão para a base ("Asteroid Guristas Battleship" já diz facção e casco);
// o tipo em si é resolvido ao vivo pelo typeID.
const GROUPS_ONLY = [11];
// Grupos de Charge que aparecem no espaço: Scanner Probe, Interdiction Probe, Bombs
const EXTRA_GROUPS = [479, 548, 90];
// Cenário que nunca é útil traduzir (e só incha o arquivo)
const SKIP_GROUPS = /^(Region|Constellation|Solar System|Non-Interactable Object|Scalable Non-Interactable Object|Cloud|Non-Scalable Clouds|Invisible Beacon|Station Conversion Monuments|Logo Display Monument|MassiveEnvironments|Abyssal Environment|Asteroid OLD|Planetary Cloud)$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function esi(url, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(ESI + url, {
      method: body ? 'POST' : 'GET',
      headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    if (attempt >= 5) throw new Error(`HTTP ${res.status} em ${url}`);
    await sleep(2000 * attempt);
  }
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
      if (++done % 50 === 0) process.stdout.write(`\r  ${done}/${items.length}`);
    }
  }));
  process.stdout.write(`\r  ${items.length}/${items.length}\n`);
  return out;
}

/* Papel da nave a partir dos dados oficiais (a ESI às vezes põe naves de mineração em "Destroyer" etc.). */
const MINING_HOLD = 1556; // dogma generalMiningHoldCapacity
function shipFlags(t, mgChain) {
  const f = [];
  const mg = mgChain.join(' > ');
  if ((t.dogma_attributes || []).some((a) => a.attribute_id === MINING_HOLD && a.value > 0)) f.push('mine');
  if (/Navy Faction/.test(mg)) f.push('navy');
  if (/Pirate Faction/.test(mg)) f.push('pirate');
  if (/Special Edition/.test(mg)) f.push('special');
  return f;
}

(async () => {
  console.log('Categorias…');
  const groupIds = [...EXTRA_GROUPS];
  for (const c of CATEGORIES) {
    const cat = await esi(`/universe/categories/${c}/`);
    groupIds.push(...cat.groups);
    console.log(`  ${c} ${cat.name}: ${cat.groups.length} grupos`);
  }

  const onlyGroups = [];
  for (const c of GROUPS_ONLY) {
    const cat = await esi(`/universe/categories/${c}/`);
    onlyGroups.push(...cat.groups);
    console.log(`  ${c} ${cat.name}: ${cat.groups.length} grupos (só grupos)`);
  }

  console.log('Grupos…');
  const groups = {};
  const typeGroup = {};
  const gs = await pool([...groupIds, ...onlyGroups], 8, (g) => esi(`/universe/groups/${g}/`));
  for (const g of gs) {
    if (!g || SKIP_GROUPS.test(g.name)) continue;
    if (GROUPS_ONLY.includes(g.category_id) && !g.types.length) continue;
    groups[g.group_id] = [g.name, g.category_id];
    if (!GROUPS_ONLY.includes(g.category_id)) g.types.forEach((id) => (typeGroup[id] = g.group_id));
  }

  console.log('Nomes…');
  const ids = Object.keys(typeGroup).map(Number);
  const names = {};
  for (let i = 0; i < ids.length; i += 1000) {
    const r = await esi('/universe/names/', ids.slice(i, i + 1000));
    r.forEach((x) => (names[x.id] = x.name));
  }

  console.log('Naves (descrição + market group)…');
  const shipIds = ids.filter((id) => groups[typeGroup[id]][1] === 6);
  const mgCache = {};
  const mgChain = async (id) => {
    const out = [];
    while (id) {
      if (!mgCache[id]) mgCache[id] = esi(`/markets/groups/${id}/`);
      const g = await mgCache[id];
      if (!g) break;
      out.unshift(g.name);
      id = g.parent_group_id;
    }
    return out;
  };
  const flags = {};
  const published = {};
  await pool(shipIds, 10, async (id) => {
    const t = await esi(`/universe/types/${id}/`);
    if (!t) return;
    published[id] = t.published;
    const f = shipFlags(t, t.market_group_id ? await mgChain(t.market_group_id) : []);
    if (f.length) flags[id] = f;
  });

  // types: id → [nome, grupo, flags?]; naves não publicadas (testes/NPC) ficam de fora
  const types = {};
  for (const id of ids) {
    if (!names[id]) continue;
    if (groups[typeGroup[id]][1] === 6 && !published[id]) continue;
    types[id] = flags[id] ? [names[id], typeGroup[id], flags[id].join(',')] : [names[id], typeGroup[id]];
  }

  const mine = Object.entries(flags).filter(([, f]) => f.includes('mine')).map(([id]) => names[id]);
  console.log(`Tipos: ${Object.keys(types).length}, grupos: ${Object.keys(groups).length}`);
  console.log(`Naves de mineração detectadas (${mine.length}): ${mine.sort().join(', ')}`);

  const data = { generated: new Date().toISOString().slice(0, 10), source: 'https://esi.evetech.net', groups, types };
  if (DRY) return;
  const js = `'use strict';\n/* GERADO por tools/import-esi.js a partir da ESI (CCP). Não edite à mão. */\nwindow.KB_TYPES = ${JSON.stringify(data)};\n`;
  fs.writeFileSync(OUT, js);
  console.log(`Gravado ${path.relative(process.cwd(), OUT)} (${(js.length / 1024).toFixed(0)} KB)`);
})().catch((e) => { console.error(e); process.exit(1); });
