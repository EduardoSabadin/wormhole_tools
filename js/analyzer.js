'use strict';
/* Converte texto colado em um "view model": linhas → células + notas anotadas. */
window.Analyzer = (() => {
  const { t, tr } = I18N;
  const { esc, NPC, GROUPS, CATEGORIES, GLOSSARY } = KB;
  const SIG_ID = /^[A-Z]{3}-\d{3}$/;
  const DIST = /^(-|[\d.,\s]+\s*(AU|km|m))$/i;
  const GROUP_NAMES = Object.keys(GROUPS);
  const CAT_NAMES = Object.keys(CATEGORIES);

  const badge = (npc) => `<span class="badge lvl-${NPC[npc].level}">${t(NPC[npc].label)}</span>`;
  const tipsHtml = (tips) => (tips && tips.length ? `<ul class="tips">${tips.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');

  /* ---------- Intel dos NPCs + "dá pra lutar?" ---------- */
  let myShip = null;
  const dmgChips = (list) => `<span class="dmgs">${list.map((d) => `<span class="dmg dmg-${d}">${t(KB.DMG[d])}</span>`).join('')}</span>`;
  const irow = (k, v) => `<div class="irow"><span class="k">${k}</span><span class="v">${v}</span></div>`;

  function verdictHtml(intel) {
    if (intel.req == null) return '';
    const need = KB.reqLabel(intel.req);
    const est = intel.approx ? ` <span class="dim">(${tr('estimate', 'estimativa')})</span>` : '';
    if (!myShip) {
      return `<div class="verdict lvl-info">${tr('Suggested minimum', 'Mínimo sugerido')}: <b>${need}</b>${est}<br><span class="dim">${tr('Set "Your ship" above to compare.', 'Informe "Sua nave" acima para comparar.')}</span></div>`;
    }
    const diff = myShip.power - intel.req;
    const who = `<b>${esc(myShip.name)}</b> (${myShip.cls})`;
    let lvl, msg;
    if (myShip.power === 0) { lvl = 'danger'; msg = tr(`✖ Your ${who} is not a combat ship.`, `✖ Sua ${who} não é nave de combate.`); }
    else if (diff >= 0) { lvl = 'ok'; msg = tr(`✔ Your ${who} can handle it with a decent PvE fit.`, `✔ Sua ${who} dá conta com um fit de PvE decente.`); }
    else if (diff >= -1) { lvl = 'warn'; msg = tr(`⚠ Risky with your ${who}: only with a strong fit and good skills.`, `⚠ Arriscado com sua ${who}: só com fit forte e boas skills.`); }
    else { lvl = 'danger'; msg = tr(`✖ Not recommended with your ${who}.`, `✖ Não recomendado com sua ${who}.`); }
    return `<div class="verdict lvl-${lvl}">${msg}<br><span class="dim">${tr('Suggested minimum', 'Mínimo sugerido')}: ${need}${est}</span></div>`;
  }

  function intelHtml(intel, compact, hasWaves) {
    if (!intel) return '';
    const p = intel.faction ? KB.NPC_PROFILES[intel.faction] : null;
    if (compact) {
      return `<div class="intel">${p ? irow(tr('Tank', 'Tanque'), dmgChips(p.dmg)) : ''}${verdictHtml(intel)}</div>`;
    }
    const rows = [];
    if (p) {
      rows.push(irow(tr('Faction', 'Facção'), `<b>${p.name}</b>`));
      rows.push(irow(tr('They deal', 'Dano deles'), `${dmgChips(p.dmg)}<span class="dim">${tr('→ tank against this', '→ faça tank contra isso')}</span>`));
      rows.push(irow(tr('Weak to', 'Ponto fraco'), p.weak
        ? `${dmgChips(p.weak)}<span class="dim">${tr('→ use this ammo/damage', '→ use esta munição/dano')}</span>`
        : tr('Omni — no resist hole. Use your best damage type.', 'Omni — sem buraco de resistência. Use seu melhor tipo de dano.')));
      if (p.ewar) rows.push(irow('EWAR', t(p.ewar)));
      if (p.hulls) {
        const [lo, hi] = intel.hulls || [1, 5];
        const list = Object.entries(p.hulls).filter(([k]) => +k >= lo && +k <= hi)
          .map(([k, v]) => `<b>${esc(v)}</b> <span class="dim">${KB.HULL[k]}</span>`).join(', ');
        rows.push(irow(tr('Ships', 'Naves'), `${list}${intel.hulls ? ` <span class="dim">(${tr('estimate', 'estimativa')})</span>` : ''}<br><span class="dim">${tr('Names as they appear in your overview.', 'Nomes como aparecem no overview.')}</span>`));
      }
    }
    if (intel.note) rows.push(`<p class="inote">${intel.note}</p>`);
    const foot = hasWaves ? '' : `<p class="dim small">${tr('Exact waves for this site are not in my database yet.', 'As ondas exatas deste site ainda não estão na minha base.')}</p>`;
    return `<div class="intel">${rows.join('')}${verdictHtml(intel)}${foot}</div>`;
  }

  /* ---------- EVE University Wiki ---------- */
  let live = false; // só a tela principal dispara buscas na wiki (o histórico não)
  const EWAR = { web: 'Web', scram: 'Scram', neut: 'Neut', rr: L('Remote rep', 'Reparo remoto'), ecm: 'ECM', damp: 'Damp', tp: 'Target painter' };
  const fmtIsk = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : String(v)) + ' ISK';

  function wikiFor(p, site) {
    if (!p.name) return {};
    const dr = WikiKB.dataRelic(p.name);
    const w = WikiKB.lookup(p.name);
    let state = null;
    if (!w && site.fallback) {
      if (live) WikiKB.request(p.name);
      state = WikiKB.status(p.name);
    } else if (w && w.miss) state = 'miss';
    return { e: w && w.e, src: w && w.src, ts: w && w.ts, state, dr };
  }

  function wikiShort(e) {
    const bits = [];
    if (e.cls) bits.push(tr(`${e.cls} wormhole`, `wormhole ${e.cls}`));
    if (e.ded) bits.push(`DED ${esc(e.ded)}`);
    if (e.waves) bits.push(tr(`${e.waves.length} waves`, `${e.waves.length} ondas`));
    if (e.isk) bits.push(fmtIsk(e.isk));
    const lead = e.npc === 'yes' ? tr('The EVE Uni wiki lists NPCs here.', 'A wiki da EVE Uni lista NPCs aqui.')
      : e.npc === 'no' ? tr('The EVE Uni wiki lists no defenders.', 'A wiki da EVE Uni não lista defensores.')
      : tr('Found on the EVE Uni wiki, but without NPC data.', 'Achei na wiki da EVE Uni, mas sem dados de NPCs.');
    return `${lead}${bits.length ? ` <span class="dim">${bits.join(' · ')}</span>` : ''}`;
  }

  const stateMsg = (state) => ({
    pending: `<span class="wsearch">${tr('Searching the EVE University wiki…', 'Procurando na wiki da EVE University…')}</span>`,
    miss: tr('Not on the EVE University wiki either — treat it as unknown: go in with D-scan open and ready to warp out.',
             'Também não está na wiki da EVE University — trate como desconhecido: entre com D-scan aberto e pronto pra warpar fora.'),
    error: tr('Couldn\'t reach the EVE University wiki (will retry later).', 'Não consegui acessar a wiki da EVE University (tento de novo depois).'),
  }[state] || '');

  function wikiHtml(wk, compact) {
    const e = wk.e;
    const rows = [];
    if (e) {
      const head = [];
      if (e.cls) head.push(`<b>${esc(e.cls)}</b>`);
      if (e.ded) head.push(`DED <b>${esc(e.ded)}</b>`);
      if (e.limit) head.push(tr(`max <b>${esc(e.limit)}</b>`, `máx. <b>${esc(e.limit)}</b>`));
      if (e.isk) head.push(`${tr('Blue loot', 'Blue loot')} ≈ <b>${fmtIsk(e.isk)}</b>`);
      if (head.length) rows.push(irow(tr('Site', 'Site'), head.join(' · ')));
      if (e.loc) rows.push(irow(tr('Where', 'Onde'), esc(e.loc)));
      if (e.waves && !compact) {
        const list = e.waves.map((w) => {
          const dps = w.s.reduce((a, s) => a + (s.dps || 0) * s.n, 0);
          const ships = w.s.map((s) => `${s.n}× <b>${esc(s.name || s.c)}</b>${s.hull ? ` <span class="dim">${esc(s.hull)}</span>` : ''}${s.tr
            ? ` <span class="wtrig" title="${tr('Killing the last of these spawns the next wave', 'Matar o último destes chama a próxima onda')}">⚑</span>` : ''}`).join(', ');
          return `<div class="wave"><span class="k">${esc(w.l)}</span> ${ships}${dps ? ` <span class="dim">≈ ${dps} DPS</span>` : ''}</div>`;
        }).join('');
        rows.push(`<div class="waves">${list}<p class="dim small">⚑ = ${tr('trigger: killing it spawns the next wave', 'trigger: matar chama a próxima onda')}</p></div>`);
      } else if (e.waves) {
        const n = e.waves.reduce((a, w) => a + w.s.reduce((b, s) => b + s.n, 0), 0);
        rows.push(irow(tr('Waves', 'Ondas'), tr(`${e.waves.length} waves, ${n} ships`, `${e.waves.length} ondas, ${n} naves`)));
      }
      if (e.npcs && !e.waves) {
        rows.push(irow('NPCs', Object.entries(e.npcs).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v}× ${esc(k)}`).join(' · ')
          + ` <span class="dim">(${tr('whole site', 'site inteiro')})</span>`));
      }
      if (e.ewar && e.ewar.length) rows.push(irow('EWAR', `<span class="dmgs">${e.ewar.map((x) => `<span class="dmg ewar">${t(EWAR[x] || x)}</span>`).join('')}</span>`));
      if (e.cloudDmg) rows.push(irow(tr('Clouds', 'Nuvens'), tr(`deal damage: ${esc(e.cloudDmg)}`, `causam dano: ${esc(e.cloudDmg)}`)));
      if (e.cont && !compact) rows.push(irow(tr('Hacking', 'Hacking'), e.cont.map((c) => `${esc(c.n)}× ${esc(c.name)}${c.note ? ` <span class="dim">${esc(c.note)}</span>` : ''}`).join('<br>')));
    }
    if (wk.dr) {
      const d = wk.dr;
      rows.push(irow(tr('Containers', 'Containers'), Object.entries(d.containers).map(([k, v]) => `${v}× <b>${esc(k)}</b>`).join(' · ')
        + ` <span class="dim">${tr('scan', 'scan')} ${esc(d.scan)}</span>`));
      if (!compact) rows.push(irow(tr('Safe?', 'Seguro?'), d.safe
        ? tr('<b>Yes</b> — no NPCs, timers or traps. Other players are still the danger.', '<b>Sim</b> — sem NPCs, timers nem armadilhas. O perigo continua sendo outros jogadores.')
        : tr('<b>No</b> — NPCs or traps.', '<b>Não</b> — NPCs ou armadilhas.')));
    }
    if (e && e.sum && !compact) rows.push(`<p class="wsum">“${esc(e.sum)}”</p>`);
    if (!rows.length) return '';
    if (compact) return `<div class="intel">${rows.join('')}</div>`;
    const title = e ? e.t : 'List of data and relic sites';
    const when = wk.src === 'live' ? tr('looked up live', 'consultado ao vivo') : tr(`imported ${esc(WikiKB.generated || '')}`, `importado em ${esc(WikiKB.generated || '')}`);
    return `<div class="intel">${rows.join('')}<p class="dim small wsrc">${tr('Source', 'Fonte')}: <a href="${WikiKB.pageUrl(title)}" target="_blank" rel="noopener">EVE University Wiki — ${esc(title)}</a> · ${when}</p></div>`;
  }

  /* ---------- Probe Scanner ---------- */
  function parseProbe(line) {
    const cols = line.split('\t').map((s) => s.trim());
    if (cols.length >= 6 && SIG_ID.test(cols[0])) {
      const [id, group, category, name, signal, distance] = cols;
      return { id, group, category, name, signal, distance };
    }
    const m = line.trim().replace(/\s+/g, ' ').match(/^([A-Z]{3}-\d{3}) (.*?) ?(\d+(?:[.,]\d+)?\s?%) ?([\d.,]+ ?(?:AU|km|m))?$/i);
    if (!m) return null;
    let rest = m[2].trim();
    const group = GROUP_NAMES.find((g) => rest.startsWith(g)) || '';
    rest = rest.slice(group.length).trim();
    const category = CAT_NAMES.find((c) => rest.startsWith(c)) || '';
    const name = rest.slice(category.length).trim();
    return { id: m[1], group, category, name, signal: m[3], distance: m[4] || '' };
  }

  function probeLine(p) {
    let site = KB.identifySite(p.category, p.name);
    const wk = wikiFor(p, site);
    if (site.fallback && wk.e) {
      site = { ...site, title: esc(wk.e.t), npc: wk.e.npc || site.npc, short: wikiShort(wk.e),
        body: tr('Not in my built-in rules, but the <b>EVE University wiki</b> has it — details in the WIKI card.',
                 'Não está nas minhas regras, mas a <b>wiki da EVE University</b> tem — detalhes no cartão WIKI.') };
    } else if (site.fallback && wk.state) {
      site = { ...site, short: `${site.short} ${stateMsg(wk.state)}`, body: `${site.body}<p>${stateMsg(wk.state)}</p>` };
    }
    const wikiCard = wikiHtml(wk, false);
    const sig = KB.signalInfo(p.signal);
    const dist = KB.distanceInfo(p.distance);
    const cat = CATEGORIES[p.category];
    const grp = GROUPS[p.group];
    const npcLvl = NPC[site.npc].level;

    const cells = [
      { text: p.id, role: 'id' },
      { text: p.group || '—', role: 'group' },
      { text: p.category || '—', role: 'cat', empty: !p.category },
      { text: p.name || '—', role: 'name', empty: !p.name },
      { text: p.signal, role: 'sig' },
      { text: p.distance || '—', role: 'dist' },
    ];

    const notes = [
      { anchor: 0, mark: 'underline', level: 'info', tag: 'ID', title: tr('Identifier', 'Identificador'),
        html: tr(`Unique code for this signature in the system (3 letters + 3 digits). Use it to coordinate with your fleet: "going to <b>${esc(p.id)}</b>".`,
                 `Código único da assinatura neste sistema (3 letras + 3 números). Use para combinar com a frota: “vou no <b>${esc(p.id)}</b>”.`) },
    ];
    if (grp) notes.push({ anchor: 1, mark: 'underline', level: 'info', tag: tr('GROUP', 'GRUPO'), title: t(grp.title), html: t(grp.body) });
    if (cat) notes.push({ anchor: 2, mark: 'circle', level: cat.level, tag: tr('TYPE', 'TIPO'), title: t(cat.title), html: t(cat.body) });
    notes.push({
      anchor: 3, mark: 'circle', level: npcLvl, tag: 'SITE', title: p.name ? site.title : tr('Name still hidden', 'Nome ainda oculto'), big: true,
      html: p.name
        ? `${badge(site.npc)}<p>${site.body}</p>${tipsHtml(site.tips)}`
        : `${badge(site.npc)}<p>${site.short} ${tr('Without the name there\'s no telling whether it has NPCs.', 'Sem o nome não dá pra saber se há NPCs.')}</p>`,
    });
    if (site.intel) notes.push({ anchor: 3, side: 'left', mark: 'circle', level: npcLvl, tag: 'NPC', big: true,
      title: tr('NPC intel', 'Intel dos NPCs'), html: intelHtml(site.intel, false, !!(wk.e && wk.e.waves)) });
    if (wikiCard) notes.push({ anchor: 3, side: 'left', mark: 'circle', level: npcLvl, tag: 'WIKI', big: true,
      title: tr('From the EVE University wiki', 'Da wiki da EVE University'), html: wikiCard });
    if (sig) notes.push({ anchor: 4, mark: 'underline', level: sig.level, tag: tr('SIGNAL', 'SINAL'), title: sig.title, html: sig.body });
    if (dist) notes.push({ anchor: 5, mark: 'underline', level: dist.level, tag: 'DIST', title: dist.title, html: dist.body });

    const partial = sig && sig.level !== 'ok'
      ? ` <span class="dim">${tr(`Signal ${esc(p.signal)} — keep scanning.`, `Sinal ${esc(p.signal)} — continue escaneando.`)}</span>` : '';
    const compact = {
      anchors: { left: p.category ? 2 : 0, right: 3 }, mark: 'circle', level: npcLvl, tag: p.id, title: site.title,
      html: `${badge(site.npc)}<p>${site.short || ''}${partial}</p>${intelHtml(site.intel, true)}${wikiHtml(wk, true)}`,
    };
    return { kind: 'probe', cells, notes, compact, meta: { category: p.category || '?', npc: site.npc, full: sig && sig.level === 'ok' } };
  }

  /* ---------- D-Scan ---------- */
  function parseDscan(line) {
    let cols = line.split('\t').map((s) => s.trim());
    if (cols.length < 3) return null;
    if (!DIST.test(cols[cols.length - 1])) return null;
    let id = null;
    if (/^\d+$/.test(cols[0]) && cols.length >= 4) { id = +cols[0]; cols = cols.slice(1); }
    const distance = cols[cols.length - 1];
    const type = cols[cols.length - 2];
    const name = cols.slice(0, cols.length - 2).join(' ');
    return { id, name, type, distance };
  }

  /* Coluna "Name": texto livre do jogador — às vezes diz bastante coisa. */
  const AD = /(https?:\/\/|discord\.gg|\bdiscord\b|\bwts\b|\bwtb\b|for sale|selling|\bcontact\b|\brecruit|\bjoin\b|加群|招人|招募|\bqq\b)/i;
  const SCRIPTS = [
    [/[一-鿿]/, L('Chinese', 'chinês')], [/[Ѐ-ӿ]/, L('Russian/Cyrillic', 'russo/cirílico')],
    [/[぀-ヿ]/, L('Japanese', 'japonês')], [/[가-힯]/, L('Korean', 'coreano')],
  ];
  const sepRe = '\\s*[*!]*\\s*(?:[-—–:|]|\\bby\\b)\\s*';
  // Categorias que o jogador pode renomear: nave, deployable, POS, estrutura (containers são checados pelo grupo)
  const NAMEABLE = new Set([6, 22, 23, 65]);
  function nameNote(d, info) {
    const name = d.name.trim();
    const type = d.type.trim();
    if (!name) return null;
    const out = [];
    let level = 'info';
    if (info && info.npc) return null; // NPC: o nome é do próprio NPC
    const nameable = !info || info.cat == null || NAMEABLE.has(info.cat) || /Container/i.test(info.group || '');
    if (!nameable && !AD.test(name)) return null; // planeta, estação, gate…: o nome é o do objeto
    if (name === type) out.push(tr('Default name — never renamed.', 'Nome padrão — nunca foi renomeado.'));
    if (AD.test(name)) {
      level = 'warn';
      out.push(tr('<b>Advertisement / recruitment</b> written in the object\'s name. Players anchor containers and depots just to show text to everyone on D-scan. Ignore it — and be wary of "deals" that come from spam.',
        '<b>Propaganda / recrutamento</b> escrita no nome do objeto. Jogadores ancoram containers e depots só para mostrar texto a todos no D-scan. Ignore — e desconfie de "negócios" que vêm de spam.'));
    }
    const typeRe = type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pilot = name.match(new RegExp(`^${typeRe}${sepRe}(.+)$`, 'i')) || name.match(new RegExp(`^(.+?)${sepRe}${typeRe}\\W*$`, 'i'));
    const poss = name.match(/^\*?\s*([\w.\-]{3,})'s\b/);
    if (pilot && !AD.test(name)) out.push(tr(`Probably the pilot's name: <b>${esc(pilot[1])}</b> (people label ships "Ship — Pilot").`, `Provavelmente o nome do piloto: <b>${esc(pilot[1])}</b> (o pessoal rotula naves "Nave — Piloto").`));
    else if (poss) out.push(tr(`Belongs to <b>${esc(poss[1])}</b>, by the name.`, `Pertence a <b>${esc(poss[1])}</b>, pelo nome.`));
    // Nome que cita OUTRA nave: tipo é a verdade, nome é texto livre
    const words = name.replace(/[^\p{L}\p{N}' -]/gu, ' ').split(/\s+/).filter(Boolean);
    let other = null;
    for (let n = 3; n >= 1 && !other; n--) {
      for (let i = 0; i + n <= words.length; i++) {
        const w = words.slice(i, i + n).join(' ');
        if (w.length < 4 || w.toLowerCase() === type.toLowerCase() || type.toLowerCase().includes(w.toLowerCase())) continue;
        const ty = window.TypesKB && TypesKB.lookup(null, w);
        if (ty && !ty.miss && ty.cat === 6) { other = ty.name; break; }
      }
    }
    if (other) {
      level = 'warn';
      out.push(tr(`The name says <b>${esc(other)}</b>, but the ship is really a <b>${esc(type)}</b>. Names are free text — always trust the Type column.`,
        `O nome diz <b>${esc(other)}</b>, mas a nave é na verdade uma <b>${esc(type)}</b>. Nome é texto livre — confie sempre na coluna Tipo.`));
    }
    const sc = SCRIPTS.find(([re]) => re.test(name));
    if (sc) out.push(tr(`Text in ${t(sc[1])} — probably a ${t(sc[1])}-speaking player or corp.`, `Texto em ${t(sc[1])} — provavelmente jogador ou corp que fala ${t(sc[1])}.`));
    if (!out.length) out.push(tr('Custom name given by the owner. It says nothing reliable about what it is.', 'Nome personalizado dado pelo dono. Não diz nada confiável sobre o que é.'));
    return { anchor: 0, mark: 'underline', level, tag: tr('NAME', 'NOME'), title: tr('Name', 'Nome'), html: `<p>${out.join('</p><p>')}</p>`, ad: AD.test(name) };
  }

  function dscanLine(d, seen) {
    const info = SHIPS.lookup(d.type, d.id, { live });
    const threat = info ? info.threat : -1;
    const level = info ? SHIPS.THREAT_LEVEL[threat] : 'info';
    const cells = [
      { text: d.name, role: 'name' },
      { text: d.type, role: 'type' },
      { text: d.distance, role: 'dist' },
    ];
    const st = info ? null : SHIPS.status(d.type, d.id);
    const title = info ? info.cls : st === 'pending' ? tr('Looking up…', 'Consultando…') : tr('Unknown', 'Desconhecido');
    const src = info && info.src ? `<p class="dim small">${tr('Class from the official EVE data (ESI)', 'Classe pelos dados oficiais do EVE (ESI)')}${info.group ? `: ${esc(info.group)}` : ''}${info.src === 'live' ? tr(' — looked up live', ' — consultado ao vivo') : ''}.</p>` : '';
    const html = info
      ? `<span class="badge lvl-${level}">${tr('Threat', 'Ameaça')}: ${SHIPS.threatLabel(threat)}</span><p>${info.desc}</p>${src}`
      : st === 'pending' ? `<p class="wsearch">${tr('Looking it up in the official EVE data (ESI)…', 'Procurando nos dados oficiais do EVE (ESI)…')}</p>`
      : st === 'error' ? `<p>${tr('Couldn\'t reach the EVE data API (ESI) — will retry later.', 'Não consegui acessar a API de dados do EVE (ESI) — tento de novo depois.')}</p>`
      : `<p>${tr('Not even the official EVE data (ESI) knows this type.', 'Nem os dados oficiais do EVE (ESI) conhecem esse tipo.')}</p>`;
    const notes = [{ anchor: 1, mark: 'circle', level, tag: tr('TYPE', 'TIPO'), title, html, big: true }];
    const nn = nameNote(d, info);
    if (nn) notes.unshift(nn);
    const dist = KB.distanceInfo(d.distance);
    if (dist && threat >= 3) notes.push({ anchor: 2, mark: 'underline', level: dist.level, tag: 'DIST', title: dist.title, html: dist.body });
    if (d.distance === '-') notes.push({ anchor: 2, mark: 'underline', level: 'info', tag: 'DIST', title: tr('No distance', 'Sem distância'),
      html: tr('D-scan didn\'t show a distance for this object.', 'O D-scan não mostrou distância para este objeto.') });

    const first = !seen.has(d.type);
    seen.add(d.type);
    const compact = first && threat !== 0 ? { anchors: { left: 0, right: 1 }, mark: 'circle', level, tag: d.type, title, html } : null;
    return { kind: 'dscan', cells, notes, compact, meta: { type: d.type, threat, cls: title, mine: !!(info && info.mine), npc: !!(info && info.npc), ad: !!(nn && nn.ad), known: !!info, pending: st === 'pending' } };
  }

  /* ---------- Texto livre (Show Info, chat, etc.) ---------- */
  function textLine(line) {
    const hits = [];
    GLOSSARY.forEach((g, gi) => {
      const re = new RegExp(g.re.source, g.re.flags.includes('g') ? g.re.flags : g.re.flags + 'g');
      let m;
      while ((m = re.exec(line))) {
        if (!g.test || g.test(m[0])) hits.push({ start: m.index, end: m.index + m[0].length, g, gi, text: m[0] });
        if (m[0].length === 0) re.lastIndex++;
      }
    });
    hits.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start) || a.gi - b.gi);
    const chosen = [];
    let pos = 0;
    for (const h of hits) if (h.start >= pos) { chosen.push(h); pos = h.end; }

    const cells = [];
    const notes = [];
    let cur = 0;
    for (const h of chosen) {
      if (h.start > cur) cells.push({ text: line.slice(cur, h.start), role: 'plain' });
      notes.push({ anchor: cells.length, mark: h.text.length > 12 ? 'underline' : 'circle', level: h.g.level, tag: tr('TERM', 'TERMO'),
        title: t(h.g.title, h.text), html: `<p>${t(h.g.body, h.text)}</p>` });
      cells.push({ text: h.text, role: 'term' });
      cur = h.end;
    }
    if (cur < line.length) cells.push({ text: line.slice(cur), role: 'plain' });
    const n0 = notes[0];
    const compact = n0 ? { ...n0, anchors: { left: n0.anchor, right: n0.anchor } } : null;
    return { kind: 'text', cells, notes, compact, meta: { hits: notes.length } };
  }

  /* ---------- Resumo ---------- */
  const plural = (n, en1, enN, pt1, ptN) => `${n} ${n === 1 ? tr(en1, pt1) : tr(enN, ptN)}`;

  function summarize(lines) {
    const out = { chips: [], alerts: [] };
    const probes = lines.filter((l) => l.kind === 'probe');
    const dscan = lines.filter((l) => l.kind === 'dscan');
    const texts = lines.filter((l) => l.kind === 'text');

    if (probes.length) {
      out.chips.push({ label: plural(probes.length, 'signature', 'signatures', 'assinatura', 'assinaturas'), level: 'info' });
      const byCat = {};
      probes.forEach((l) => (byCat[l.meta.category] = (byCat[l.meta.category] || 0) + 1));
      Object.entries(byCat).forEach(([c, n]) => out.chips.push({
        label: `${n}× ${c === '?' ? tr('unidentified', 'não identificada') : c}`, level: CATEGORIES[c] ? CATEGORIES[c].level : 'info' }));
      const npcYes = probes.filter((l) => l.meta.npc === 'yes').length;
      const npcLater = probes.filter((l) => l.meta.npc === 'later' || l.meta.npc === 'maybe').length;
      const safe = probes.filter((l) => l.meta.npc === 'no').length;
      if (npcYes) out.chips.push({ label: tr(`${npcYes} with NPCs`, `${npcYes} com NPCs`), level: 'danger' });
      if (npcLater) out.chips.push({ label: tr(`${npcLater} with NPCs later/maybe`, `${npcLater} com NPCs depois/talvez`), level: 'warn' });
      if (safe) out.chips.push({ label: tr(`${safe} without NPCs`, `${safe} sem NPCs`), level: 'ok' });
      const partial = probes.filter((l) => !l.meta.full).length;
      if (partial) out.alerts.push({ level: 'warn', text: partial > 1
        ? tr(`${partial} signatures are not at 100% yet — keep scanning.`, `${partial} assinaturas ainda não estão a 100% — continue escaneando.`)
        : tr('1 signature is not at 100% yet — keep scanning.', '1 assinatura ainda não está a 100% — continue escaneando.') });
    }
    if (dscan.length) {
      out.chips.push({ label: plural(dscan.length, 'object on D-scan', 'objects on D-scan', 'objeto no D-scan', 'objetos no D-scan'), level: 'info' });
      const counts = {};
      dscan.forEach((l) => { if (l.meta.threat >= 3 && !l.meta.npc) counts[l.meta.type] = (counts[l.meta.type] || 0) + 1; });
      Object.entries(counts).forEach(([ty, n]) => out.chips.push({ label: `${n}× ${ty}`, level: 'danger' }));
      const npcs = dscan.filter((l) => l.meta.npc).length;
      if (npcs) out.chips.push({ label: tr(`${npcs} NPC${npcs > 1 ? 's' : ''}`, `${npcs} NPC${npcs > 1 ? 's' : ''}`), level: 'warn' });
      const max = Math.max(-1, ...dscan.filter((l) => !l.meta.npc).map((l) => l.meta.threat));
      const mining = dscan.filter((l) => l.meta.mine).length;
      if (mining) out.chips.push({ label: tr(`${mining} mining`, `${mining} mineração`), level: 'ok' });
      if (mining >= 3 && mining >= dscan.length * 0.4) out.alerts.push({ level: 'info', text: tr(
        `Looks like a mining operation (${mining} of ${dscan.length} objects are mining ships/drones). Miners are targets, not threats — watch the combat ships around them.`,
        `Parece uma operação de mineração (${mining} de ${dscan.length} objetos são naves/drones de mineração). Mineradores são alvos, não ameaças — fique de olho nas naves de combate em volta.`) });
      const ads = dscan.filter((l) => l.meta.ad).length;
      if (ads) out.chips.push({ label: tr(`${ads} ad${ads > 1 ? 's' : ''}`, `${ads} propaganda${ads > 1 ? 's' : ''}`), level: 'info' });
      const looking = dscan.filter((l) => !l.meta.known && l.meta.pending).length;
      const unknown = dscan.filter((l) => !l.meta.known && !l.meta.pending).length;
      if (looking) out.alerts.push({ level: 'info', text: tr(`Looking up ${looking} object(s) in the official EVE data (ESI)…`, `Consultando ${looking} objeto(s) nos dados oficiais do EVE (ESI)…`) });
      if (unknown) out.alerts.push({ level: 'warn', text: tr(`${unknown} object(s) I couldn't identify.`, `${unknown} objeto(s) que não consegui identificar.`) });
      if (max >= 3) out.alerts.push({ level: 'danger', text: tr('Threats detected on D-scan — stay aligned to a safe spot.', 'Ameaças detectadas no D-scan — fique alinhado para um lugar seguro.') });
      else out.alerts.push({ level: 'ok', text: tr('Nothing very dangerous on D-scan right now.', 'Nada muito perigoso no D-scan agora.') });
    }
    if (texts.length) {
      const hits = texts.reduce((a, l) => a + l.meta.hits, 0);
      out.chips.push({ label: plural(hits, 'term recognized', 'terms recognized', 'termo reconhecido', 'termos reconhecidos'), level: hits ? 'special' : 'info' });
    }
    return out;
  }

  function analyze(text, opts = {}) {
    myShip = SHIPS.findShip(opts.myShip);
    live = !!opts.live;
    const raw = text.split(/\r?\n/).filter((l) => l.trim());
    const seen = new Set();
    const lines = raw.map((line) => {
      const p = parseProbe(line);
      if (p) return probeLine(p);
      const d = parseDscan(line);
      if (d) return dscanLine(d, seen);
      return textLine(line);
    });
    return { lines, summary: summarize(lines) };
  }

  return { analyze };
})();
