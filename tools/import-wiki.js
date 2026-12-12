#!/usr/bin/env node
'use strict';
/*
 * Importa sites de exploração/combate da EVE University Wiki e gera js/kb-wiki.js.
 *
 *   node tools/import-wiki.js            # gera o arquivo
 *   node tools/import-wiki.js --dry-run  # só mostra o resumo
 *
 * Sem dependências (Node 18+, usa fetch nativo). Requisições sequenciais e espaçadas para não pesar na wiki.
 */
const fs = require('fs');
const path = require('path');
const WP = require('../js/wiki-parse.js');

const API = 'https://wiki.eveuniversity.org/api.php';
const OUT = path.join(__dirname, '..', 'js', 'kb-wiki.js');
const CATEGORIES = ['Wormhole sites', 'Relic sites', 'Data sites', 'DED Complexes', 'Unrated Complexes', 'Combat Anomalies', 'Gas sites'];
const SKIP_TITLE = /^(List of|Relic and data sites$|Wormhole sites$)/i;
const DRY = process.argv.includes('--dry-run');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...params })}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'eveTranslator-kb-import/1.0 (static knowledge base builder)' } });
    if (res.ok) {
      const j = await res.json();
      if (!j.error) { await sleep(250); return j; }
      if (j.error.code !== 'maxlag' || attempt >= 5) throw new Error(`API: ${j.error.code} ${j.error.info}`);
    } else if (attempt >= 5) throw new Error(`HTTP ${res.status} em ${url}`);
    await sleep(2000 * attempt);
  }
}

async function categoryMembers(cat) {
  const out = [];
  let cont = {};
  do {
    const j = await api({ action: 'query', list: 'categorymembers', cmtitle: `Category:${cat}`, cmnamespace: '0', cmlimit: '500', ...cont });
    out.push(...j.query.categorymembers.map((m) => m.title));
    cont = j.continue || null;
  } while (cont);
  return out;
}

async function contents(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const j = await api({ action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main', titles: batch.join('|'), redirects: '1' });
    const redir = {};
    (j.query.redirects || []).forEach((r) => (redir[r.to] = r.from));
    for (const p of j.query.pages) {
      if (p.missing || !p.revisions) continue;
      const rev = p.revisions[0];
      out[redir[p.title] || p.title] = { text: rev.slots.main.content, ts: rev.timestamp };
    }
    process.stdout.write(`\r  páginas: ${Math.min(i + 50, titles.length)}/${titles.length}`);
  }
  process.stdout.write('\n');
  return out;
}

(async () => {
  console.log('Templates de referência…');
  const ref = await contents(['Template:Npcwh', 'Template:Whisk', 'List of data and relic sites']);
  const npc = WP.parseNpcCodes(ref['Template:Npcwh'].text);
  const whisk = WP.parseWhisk(ref['Template:Whisk'].text);
  const dr = WP.parseDataRelicList(ref['List of data and relic sites'].text);
  console.log(`  ${Object.keys(npc).length} códigos de Sleepers, ${Object.keys(whisk).length} entradas de blue loot, ${dr.length} padrões de data/relic`);

  console.log('Categorias…');
  const cats = {};
  for (const c of CATEGORIES) {
    const members = await categoryMembers(c);
    console.log(`  ${c}: ${members.length}`);
    members.forEach((t) => (cats[t] = (cats[t] || []).concat(c)));
  }
  const titles = Object.keys(cats).filter((t) => !SKIP_TITLE.test(t));

  console.log('Conteúdo…');
  const pages = await contents(titles);

  const sites = {};
  let skipped = 0;
  // Páginas "X (updated)" substituem "X"
  const ordered = Object.keys(pages).sort((a, b) => /updated\)$/i.test(a) - /updated\)$/i.test(b));
  for (const title of ordered) {
    const e = WP.parseSitePage(title, pages[title].text, { npc, whisk, cats: cats[title] });
    if (!WP.useful(e)) { skipped++; continue; }
    e.rev = pages[title].ts.slice(0, 10);
    const key = WP.norm(title.replace(/\s*\(updated\)\s*$/i, ''));
    sites[key] = e;
  }

  const byNpc = {};
  Object.values(sites).forEach((e) => (byNpc[e.npc || '?'] = (byNpc[e.npc || '?'] || 0) + 1));
  console.log(`Sites: ${Object.keys(sites).length} (ignoradas sem dados: ${skipped}). Veredito:`, byNpc);

  const data = { generated: new Date().toISOString().slice(0, 10), source: 'https://wiki.eveuniversity.org', npc, whisk, dr, sites };
  if (DRY) return;
  const js = `'use strict';\n/* GERADO por tools/import-wiki.js a partir da EVE University Wiki (CC BY-SA). Não edite à mão. */\nwindow.KB_WIKI = ${JSON.stringify(data)};\n`;
  fs.writeFileSync(OUT, js);
  console.log(`Gravado ${path.relative(process.cwd(), OUT)} (${(js.length / 1024).toFixed(0)} KB)`);
})().catch((e) => { console.error(e); process.exit(1); });
