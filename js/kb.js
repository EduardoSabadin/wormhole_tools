'use strict';
/* Base de conhecimento do EVE Online (EN / PT-BR). */
window.KB = (() => {
  const { t, tr } = I18N;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Veredito de NPCs ---------- */
  const NPC = {
    yes:     { label: L('NPCs: YES', 'NPCs: SIM'),                level: 'danger' },
    later:   { label: L('NPCs: ARRIVE LATER', 'NPCs: CHEGAM DEPOIS'), level: 'warn' },
    maybe:   { label: L('NPCs: MAYBE', 'NPCs: TALVEZ'),           level: 'warn' },
    no:      { label: L('NPCs: NO', 'NPCs: NÃO'),                 level: 'ok' },
    unknown: { label: L('NPCs: ?', 'NPCs: ?'),                    level: 'info' },
  };

  const FACTIONS = {
    'Angel': 'Angel Cartel', 'Blood Raider': 'Blood Raiders', 'Guristas': 'Guristas',
    'Sansha': "Sansha's Nation", 'Serpentis': 'Serpentis', 'Rogue Drone': 'Rogue Drones', 'Drone': 'Rogue Drones',
  };
  const FACTION_RE = 'Angel|Blood Raider|Guristas|Sansha|Serpentis|Rogue Drone|Drone';

  /* ---------- Colunas do Probe Scanner ---------- */
  const GROUPS = {
    'Cosmic Signature': {
      title: L('Cosmic signature', 'Assinatura cósmica'),
      body: L('Something <b>hidden</b>: only shows up with <b>Scanner Probes</b>. Needs <b>100%</b> signal before you can warp to it.',
              'Algo <b>escondido</b>: só aparece com <b>Scanner Probes</b>. Precisa chegar a <b>100%</b> de sinal para conseguir warpar.'),
    },
    'Cosmic Anomaly': {
      title: L('Cosmic anomaly', 'Anomalia cósmica'),
      body: L('<b>Visible without probes</b> and always at 100%. Anyone in the system can see it and warp straight in — expect competition.',
              '<b>Visível sem probes</b> e sempre a 100%. Qualquer piloto no sistema vê e pode warpar direto — espere concorrência.'),
    },
    'Ship': { title: L('Ship', 'Nave'), body: L('A ship found by probes (scanned with <b>Combat Scanner Probes</b>).', 'Uma nave encontrada pelos probes (scan feito com <b>Combat Scanner Probes</b>).') },
    'Structure': { title: L('Structure', 'Estrutura'), body: L('A player structure (Citadel, Engineering Complex, POS…).', 'Uma estrutura de jogador (Citadel, Engineering Complex, POS…).') },
    'Drone': { title: L('Drone', 'Drone'), body: L('Drones floating in space — someone fighting, or abandoned drones.', 'Drones soltos no espaço — alguém lutando ou drones abandonados.') },
    'Deployable': { title: L('Deployable', 'Deployable'), body: L('Player-launched object (Mobile Depot, bubble, Tractor Unit…).', 'Objeto lançado por jogador (Mobile Depot, bubble, Tractor Unit…).') },
    'Charge': { title: L('Charge', 'Carga'), body: L('Probes or ammo floating in space.', 'Probes ou munição soltos no espaço.') },
  };

  const CATEGORIES = {
    'Data Site': {
      title: L('Data Site (hacking)', 'Site de Dados (hacking)'), level: 'special', npc: 'no',
      body: L('You need a <b>Data Analyzer</b> fitted to hack the containers (minigame). Loot: datacores, decryptors, BPCs and materials.',
              'Precisa de um <b>Data Analyzer</b> fitado para hackear os containers (minigame). Loot: datacores, decryptors, BPCs e materiais.'),
    },
    'Relic Site': {
      title: L('Relic Site (hacking)', 'Site de Relíquias (hacking)'), level: 'special', npc: 'no',
      body: L('You need a <b>Relic Analyzer</b>. Loot: salvage materials and BPCs. In wormholes, Sleeper/Ancient salvage (used for T3 ships).',
              'Precisa de um <b>Relic Analyzer</b>. Loot: materiais de salvage e BPCs. Em wormholes, dá salvage Sleeper/Ancient (usado em naves T3).'),
    },
    'Gas Site': {
      title: L('Gas Site', 'Site de Gás'), level: 'warn', npc: 'maybe',
      body: L('Gas clouds to collect with a <b>Gas Cloud Harvester</b>. In k-space it becomes boosters; in wormholes, fullerenes (polymers for T3).',
              'Nuvens de gás para coletar com <b>Gas Cloud Harvester</b>. Em k-space vira boosters; em wormhole, fullerenes (polímeros para T3).'),
    },
    'Ore Site': {
      title: L('Ore Site', 'Site de Minério'), level: 'warn', npc: 'maybe',
      body: L('Asteroids to mine. May attract NPCs after a while.', 'Asteroides para minerar. Pode atrair NPCs depois de um tempo.'),
    },
    'Combat Site': {
      title: L('Combat Site', 'Site de Combate'), level: 'danger', npc: 'yes',
      body: L('Site with hostile NPCs. May have an <b>acceleration gate</b> and escalations (an extra mission with better loot).',
              'Site com NPCs hostis. Pode ter <b>acceleration gate</b> e escalations (missão extra com loot melhor).'),
    },
    'Wormhole': {
      title: L('Wormhole', 'Wormhole'), level: 'special', npc: 'no',
      body: L('A passage to <b>another system</b>. Warp to it and use <b>Show Info</b> to see destination, lifetime and mass.',
              'Uma passagem para <b>outro sistema</b>. Warpe até ele e use <b>Show Info</b> para ver destino, vida útil e massa.'),
    },
  };

  /* ---------- Wormhole (w-space) ---------- */
  const WH_TIER = {
    Perimeter: { cls: 'C1–C2', diff: L('<b>Weak</b> Sleepers. A well-fitted combat cruiser / T3 destroyer can handle them.',
                                        'Sleepers <b>fracos</b>. Um cruiser / T3 destroyer de combate bem fitado dá conta.') },
    Frontier:  { cls: 'C3–C4', diff: L('<b>Medium to strong</b> Sleepers. An exploration frigate <b>will die</b> here — bring a combat ship (BC, T3C) or clear it with friends before hacking.',
                                        'Sleepers <b>médios a fortes</b>. Uma frigate de exploração <b>morre</b> aqui — leve uma nave de combate (BC, T3C) ou limpe com amigos antes de hackear.') },
    Core:      { cls: 'C5–C6', diff: L('<b>Very strong</b> Sleepers (neuts, scrams, remote repair). Requires a fleet or a dedicated fit.',
                                        'Sleepers <b>muito fortes</b> (neut, scram, remote repair). Exige frota ou fit dedicado.') },
  };

  const WH_COMBAT = {
    'Perimeter Ambush Point': 1, 'Perimeter Camp': 1, 'Phase Catalyst Node': 1, 'The Line': 1,
    'Perimeter Checkpoint': 2, 'Perimeter Hangar': 2, 'The Ruins of Enclave Cohort 27': 2, 'Sleeper Data Sanctuary': 2,
    'Fortification Frontier Stronghold': 3, 'Outpost Frontier Stronghold': 3, 'Solar Cell': 3, 'The Oruze Construct': 3,
    'Frontier Barracks': 4, 'Frontier Command Post': 4, 'Integrated Terminus': 4, 'Sleeper Information Sanctum': 4,
    'Core Garrison': 5, 'Core Stronghold': 5, 'Oruze Osobnyk': 5, 'Quarantine Area': 5,
    'Core Citadel': 6, 'Core Bastion': 6, 'Strange Energy Readings': 6, 'The Mirror': 6,
  };

  // Códigos de wormhole (statics) → destino
  const WH_CODES = (() => {
    const map = { K162: L('The "exit" side of a wormhole opened from the other end. Its destination only shows in Show Info.',
                          'Lado de "saída" de um wormhole aberto do outro lado. O destino só aparece no Show Info.') };
    const dest = [
      [L('class 1 (C1)', 'classe 1 (C1)'), 'H121 Z647 V301 P060 Y790 Q317'],
      [L('class 2 (C2)', 'classe 2 (C2)'), 'C125 D382 I182 N766 D364 G024'],
      [L('class 3 (C3)', 'classe 3 (C3)'), 'O883 O477 N968 C247 M267 L477'],
      [L('class 4 (C4)', 'classe 4 (C4)'), 'M609 Y683 T405 X877 E175 Z457'],
      [L('class 5 (C5)', 'classe 5 (C5)'), 'L614 N062 N770 H900 H296 V911'],
      [L('class 6 (C6)', 'classe 6 (C6)'), 'S804 R474 A982 U574 V753 W237'],
      [L('highsec', 'highsec'), 'N110 B274 D845 S047 D792 B520'],
      [L('lowsec', 'lowsec'), 'J244 A239 U210 N290 C140 C391'],
      [L('nullsec', 'nullsec'), 'Z060 E545 K346 K329 Z142 C248'],
    ];
    for (const [d, codes] of dest) codes.split(' ').forEach((c) => (map[c] = () => tr(`Wormhole leading to <b>${t(d)}</b>.`, `Wormhole que leva para <b>${t(d)}</b>.`)));
    return map;
  })();

  /* ---------- Sinal e distância ---------- */
  function signalInfo(str) {
    const pct = parseFloat(String(str).replace(',', '.'));
    if (isNaN(pct)) return null;
    const s = esc(str);
    if (pct >= 100) return { level: 'ok', title: tr('Fully scanned', 'Totalmente escaneado'),
      body: tr('<b>100%</b> — ready! Right-click → <b>Warp to Within</b> and go.', '<b>100%</b> — pronto! Botão direito → <b>Warp to Within</b> e vá.') };
    if (pct >= 75) return { level: 'warn', title: tr('Almost there', 'Quase lá'),
      body: tr(`<b>${s}</b> — the name is revealed, but you <b>can't warp yet</b>. Keep scanning to 100%.`, `<b>${s}</b> — o nome já foi revelado, mas ainda <b>não dá pra warpar</b>. Continue escaneando até 100%.`) };
    if (pct >= 25) return { level: 'warn', title: tr('Type revealed', 'Tipo revelado'),
      body: tr(`<b>${s}</b> — we know the <b>type</b> (e.g. Data Site) but not the name. Shrink the probe range and scan again.`, `<b>${s}</b> — já sabemos o <b>tipo</b> (ex.: Data Site), mas não o nome. Reduza o alcance dos probes e escaneie de novo.`) };
    return { level: 'danger', title: tr('Weak signal', 'Sinal fraco'),
      body: tr(`<b>${s}</b> — all we know is that something is there. Center your probes on it and reduce the range.`, `<b>${s}</b> — só sabemos que existe algo. Centralize os probes nele e diminua o alcance.`) };
  }

  const AU_KM = 149597870.7;
  function parseDistance(str) {
    const m = String(str).trim().match(/^([\d.,\s]+)\s*(AU|km|m)$/i);
    if (!m) return null;
    let num = m[1].replace(/\s/g, '');
    const unit = m[2].toLowerCase();
    if (num.includes(',') && num.includes('.')) num = num.replace(/,/g, '');
    else if (num.includes(',')) num = unit === 'au' || !/,\d{3}$/.test(num) ? num.replace(',', '.') : num.replace(/,/g, '');
    const v = parseFloat(num);
    if (isNaN(v)) return null;
    return unit === 'au' ? v * AU_KM : unit === 'km' ? v : v / 1000;
  }
  function fmtKm(km) {
    const loc = I18N.lang === 'pt' ? 'pt-BR' : 'en-US';
    const n = (v) => v.toLocaleString(loc, { maximumFractionDigits: 1 });
    if (km >= 1e9) return tr(`${n(km / 1e9)} billion km`, `${n(km / 1e9)} bilhões de km`);
    if (km >= 1e6) return tr(`${n(km / 1e6)} million km`, `${n(km / 1e6)} milhões de km`);
    return Math.round(km).toLocaleString(loc) + ' km';
  }
  function distanceInfo(str) {
    const km = parseDistance(str);
    if (km == null) return null;
    const au = km / AU_KM;
    if (km <= 10000) return { level: 'warn', km, title: tr('Very close', 'Muito perto'),
      body: tr(`${fmtKm(km)} away — probably <b>on the same grid</b> as you (visible in the overview).`, `A ${fmtKm(km)} — provavelmente <b>no mesmo grid</b> que você (visível no overview).`) };
    const ds = au <= 14.3
      ? tr('Within <b>D-scan</b> range (max 14.3 AU): you can see who is there.', 'Dentro do alcance do <b>D-scan</b> (máx. 14,3 AU): dá pra ver quem está lá.')
      : tr('Outside <b>D-scan</b> range (max 14.3 AU): you <b>can\'t</b> see who is there.', 'Fora do alcance do <b>D-scan</b> (máx. 14,3 AU): você <b>não</b> vê quem está lá.');
    return { level: 'info', km, title: tr('Distance', 'Distância'),
      body: tr(`≈ ${fmtKm(km)} from you. It only affects warp time. ${ds}`, `≈ ${fmtKm(km)} de você. Só aumenta o tempo de warp. ${ds}`) };
  }

  /* ---------- Perfis de NPC por facção ---------- */
  const DMG = { em: L('EM', 'EM'), th: L('Thermal', 'Térmico'), ki: L('Kinetic', 'Cinético'), ex: L('Explosive', 'Explosivo') };
  const HULL = { 1: 'Frigate', 2: 'Destroyer', 3: 'Cruiser', 4: 'Battlecruiser', 5: 'Battleship' };
  const NPC_PROFILES = {
    sleepers: { name: 'Sleepers', dmg: ['em', 'th', 'ki', 'ex'], weak: null,
      ewar: L('Webs, warp scramblers and energy neutralizers — and they remote-repair each other.', 'Webs, warp scramblers e neutralizadores — e se reparam entre si.'),
      hulls: { 1: 'Emergent …', 3: 'Awakened …', 5: 'Sleepless …' } },
    guristas: { name: 'Guristas', dmg: ['ki', 'th'], weak: ['ki', 'th'],
      ewar: L('ECM (breaks your target lock).', 'ECM (quebra seu lock).'),
      hulls: { 1: 'Pithi', 2: 'Pithior', 3: 'Pithum', 4: 'Pithatis', 5: 'Pith' } },
    serpentis: { name: 'Serpentis', dmg: ['ki', 'th'], weak: ['ki', 'th'],
      ewar: L('Sensor dampeners (shorter lock range).', 'Sensor dampeners (reduzem seu alcance de lock).'),
      hulls: { 1: 'Coreli', 2: 'Corelior', 3: 'Corelum', 4: 'Corelatis', 5: 'Core' } },
    angel: { name: 'Angel Cartel', dmg: ['ex', 'ki'], weak: ['ex', 'ki'],
      ewar: L('Stasis webifiers (slow you down).', 'Webs (deixam você lento).'),
      hulls: { 1: 'Gistii', 2: 'Gistior', 3: 'Gistum', 4: 'Gistatis', 5: 'Gist' } },
    blood: { name: 'Blood Raiders', dmg: ['em', 'th'], weak: ['em', 'th'],
      ewar: L('Energy neutralizers (drain your capacitor).', 'Neutralizadores (drenam seu capacitor).'),
      hulls: { 1: 'Corpii', 2: 'Corpior', 3: 'Corpum', 4: 'Corpatis', 5: 'Corpus' } },
    sansha: { name: "Sansha's Nation", dmg: ['em', 'th'], weak: ['em', 'th'], ewar: null,
      hulls: { 1: 'Centii', 2: 'Centior', 3: 'Centum', 4: 'Centatis', 5: 'Centus' } },
    drones: { name: 'Rogue Drones', dmg: ['ex', 'ki'], weak: ['em', 'th'], ewar: null, hulls: null },
  };
  const FACTION_KEY = {
    'Angel': 'angel', 'Angel Cartel': 'angel', 'Blood': 'blood', 'Blood Raider': 'blood', 'Guristas': 'guristas', 'Gurista': 'guristas',
    'Sansha': 'sansha', "Sansha's": 'sansha', 'Serpentis': 'serpentis', 'Drone': 'drones', 'Rogue Drone': 'drones',
  };
  // Força sugerida (mesma escala do "power" das naves em ships.js)
  function reqLabel(p) {
    if (p <= 1) return 'Frigate';
    if (p <= 2) return 'Destroyer';
    if (p <= 3) return 'Cruiser';
    if (p <= 4) return 'Battlecruiser / T3C';
    if (p <= 5) return 'Battleship';
    if (p <= 6) return tr('Marauder / small gang', 'Marauder / grupo pequeno');
    return tr('Fleet / capitals', 'Frota / capitais');
  }
  const WH_REQ = { Perimeter: 2.5, Frontier: 4, Core: 7 };
  const WH_COMBAT_REQ = { 1: 3, 2: 3.5, 3: 4, 4: 5, 5: 7, 6: 7 };
  // [menor casco, maior casco, força sugerida] — estimativa
  const ANOM_TIER = {
    Hideaway: [1, 2, 1.5], Burrow: [1, 2, 1.5], Refuge: [1, 3, 2.5], Den: [1, 3, 2.5],
    Yard: [1, 4, 3.5], 'Rally Point': [1, 4, 3.5], Port: [3, 5, 4], Hub: [3, 5, 4], Haven: [3, 5, 5], Sanctum: [3, 5, 5],
  };

  /* ---------- Identificação de sites pelo nome ---------- */
  function identifySite(category, name) {
    const cat = CATEGORIES[category];
    let m;

    if (!name) {
      if (cat) return { title: t(cat.title), npc: cat.npc === 'no' ? 'unknown' : cat.npc,
        short: tr('Name still unknown — scan to 75% to reveal it.', 'Nome ainda desconhecido — escaneie até 75% para revelar.'), body: t(cat.body) };
      return { title: tr('Unidentified', 'Não identificado'), npc: 'unknown',
        short: tr('Keep scanning to find out what it is.', 'Escaneie mais para descobrir o que é.'),
        body: tr('We don\'t even know the type yet. Could be data, relic, gas, combat or a wormhole.', 'Ainda não sabemos nem o tipo. Pode ser qualquer coisa: dados, relíquia, gás, combate ou wormhole.') };
    }

    // Data/Relic de wormhole
    if ((m = name.match(/^(Unsecured|Forgotten) (Perimeter|Frontier|Core) (.+)$/))) {
      const tier = WH_TIER[m[2]];
      const data = m[1] === 'Unsecured';
      const kindEn = data ? 'Data' : 'Relic';
      const kindPt = data ? 'dados' : 'relíquias';
      return {
        title: tr(`Wormhole ${kindEn} Site (${tier.cls})`, `Site de ${kindPt} de Wormhole (${tier.cls})`), npc: 'yes',
        short: tr(`Hacking in a ${tier.cls} wormhole, guarded by Sleepers.`, `Hacking em wormhole ${tier.cls}, guardado por Sleepers.`),
        body: tr(
          `Typical ${kindEn.toLowerCase()} site of a <b>${tier.cls} wormhole</b> ("${esc(m[2])}" = difficulty tier). <b>Sleepers</b> (wormhole NPCs with aggressive AI that switches targets) are already waiting at warp-in. ${t(tier.diff)}`,
          `Site de ${kindPt} típico de <b>wormhole ${tier.cls}</b> (“${esc(m[2])}” = faixa de dificuldade). Já tem <b>Sleepers</b> (NPCs de wormhole, IA agressiva que troca de alvo) esperando no warp-in. ${t(tier.diff)}`),
        tips: [tr('Kill the Sleepers <b>before</b> hacking.', 'Mate os Sleepers <b>antes</b> de hackear.'),
               tr('Watch out for other players: wormholes have no Local chat.', 'Cuidado com outros jogadores: wormhole não tem Local.')],
        intel: { faction: 'sleepers', req: WH_REQ[m[2]] },
      };
    }
    // Ghost site
    if ((m = name.match(/^(Lesser|Standard|Improved|Superior) (.+?) Covert Research Facility$/))) {
      return {
        title: `Ghost Site (${m[1]})`, npc: 'later',
        short: tr('Rare site with a TIMER: NPCs arrive and containers explode.', 'Site raro com TIMER: NPCs chegam e containers explodem.'),
        body: tr(
          '<b>Rare</b> hacking site. A <b>timer</b> of a few minutes starts when you land: when it runs out, <b>pirate NPCs arrive</b> and the containers explode. Failing a hack also makes the container <b>explode</b> and deal damage.',
          'Site de hacking <b>raro</b>. Ao entrar começa um <b>timer</b> de poucos minutos: quando acaba, <b>NPCs piratas chegam</b> e os containers explodem. Falhar um hack também faz o container <b>explodir</b> e causar dano.'),
        tips: [tr('Hack fast and leave before the timer ends.', 'Hackeie rápido e saia antes do timer.'),
               tr('Valuable loot (booster/implant BPCs).', 'Loot valioso (BPCs de boosters/implantes).')],
        intel: FACTION_KEY[m[2]] ? { faction: FACTION_KEY[m[2]], req: null,
          note: tr('Not meant to be fought: the NPCs that arrive are strong. Hack and leave before the timer.', 'Não é pra lutar: os NPCs que chegam são fortes. Hackeie e saia antes do timer.') } : null,
      };
    }
    // Sleeper Cache
    if ((m = name.match(/^(Limited|Standard|Superior) Sleeper Cache$/))) {
      const d = {
        Limited: tr('An exploration frigate can handle it.', 'Frigate de exploração dá conta.'),
        Standard: tr('Needs more tank and care.', 'Precisa de mais tank e cuidado.'),
        Superior: tr('Hard: requires good tank and high hacking skills.', 'Difícil: exige bom tank e skills de hacking altas.'),
      }[m[1]];
      return {
        title: `Sleeper Cache (${m[1]})`, npc: 'yes',
        short: tr('Puzzle with sentry towers and traps.', 'Puzzle com torres sentinela e armadilhas.'),
        body: tr(`<b>Puzzle</b>-style site: Sleeper sentry towers shoot at you and there are traps (gas clouds, explosions). ${d}`,
                 `Site estilo <b>puzzle</b>: torres sentinela Sleeper atiram em você e há armadilhas (nuvens de gás, explosões). ${d}`),
        tips: [tr('Don\'t get close to the sentries without tank.', 'Não chegue perto das sentinelas sem tank.')],
        intel: { faction: 'sleepers', req: { Limited: 1, Standard: 2.5, Superior: 3.5 }[m[1]],
          note: tr('These are fixed sentry towers: tank matters more than damage.', 'São torres fixas: tank importa mais que dano.') },
      };
    }
    // Data/Relic k-space
    if ((m = name.match(new RegExp(`^(Local|Regional|Central|Crumbling|Decayed|Ruined) (${FACTION_RE}) (.+)$`)))) {
      const sec = { Local: 'highsec', Crumbling: 'highsec', Regional: 'lowsec', Decayed: 'lowsec', Central: 'nullsec', Ruined: 'nullsec' }[m[1]];
      const diff = {
        highsec: tr('easy, smaller loot', 'fácil, loot menor'),
        lowsec: tr('medium', 'médio'),
        nullsec: tr('harder and more profitable', 'mais difícil e mais lucrativo'),
      }[sec];
      const data = /^(Local|Regional|Central)$/.test(m[1]);
      const fac = FACTIONS[m[2]];
      return {
        title: tr(`${data ? 'Data' : 'Relic'} Site — ${fac}`, `Site de ${data ? 'dados' : 'relíquias'} — ${fac}`), npc: 'no',
        short: tr(`Relaxed hacking, no NPCs (typically ${sec}).`, `Hacking tranquilo, sem NPCs (tipicamente ${sec}).`),
        body: tr(
          `${data ? 'Data' : 'Relic'} site of the <b>${fac}</b> pirate faction. "${esc(m[1])}" tier = typically <b>${sec}</b> (${diff}). <b>No NPCs</b> — the danger is other players.`,
          `Site de ${data ? 'dados' : 'relíquias'} da facção pirata <b>${fac}</b>. Tier “${esc(m[1])}” = tipicamente <b>${sec}</b> (${diff}). <b>Sem NPCs</b> — o perigo são outros jogadores.`),
        tips: [tr('Keep an eye on D-scan / Local while hacking.', 'Fique de olho no D-scan / Local enquanto hackeia.')],
      };
    }
    // Gás de wormhole
    if ((m = name.match(/^(\w+) (Perimeter|Frontier|Core) Reservoir$/))) {
      return {
        title: tr(`Wormhole Gas (${WH_TIER[m[2]].cls})`, `Gás de Wormhole (${WH_TIER[m[2]].cls})`), npc: 'later',
        short: tr('Sleepers show up ~15–20 min after you land.', 'Sleepers chegam ~15–20 min depois que você entra.'),
        body: tr(
          'Wormhole gas (fullerenes). Empty on arrival, but <b>Sleepers show up after a while</b> (about 15–20 min after the first ship lands). Harvest fast and leave.',
          'Gás de wormhole (fullerenes). Chega vazio, mas <b>Sleepers aparecem depois de um tempo</b> (cerca de 15–20 min após a primeira nave entrar). Colete rápido e saia.'),
        intel: { faction: 'sleepers', req: { Perimeter: 3, Frontier: 4.5, Core: 7 }[m[2]],
          note: tr('Gas harvesters can\'t fight these: leave when they arrive.', 'Nave de coleta não aguenta: saia quando eles chegarem.') },
      };
    }
    // Minério de wormhole
    if ((m = name.match(/^(\w+) (Perimeter|Frontier|Core) Deposit$/))) {
      return {
        title: tr(`Wormhole Ore (${WH_TIER[m[2]].cls})`, `Minério de Wormhole (${WH_TIER[m[2]].cls})`), npc: 'later',
        short: tr('Sleepers show up after you\'ve been mining a while.', 'Sleepers aparecem depois de um tempo minerando.'),
        body: tr('Wormhole asteroids. <b>Sleepers arrive later</b> — it\'s not safe to go AFK.', 'Asteroides de wormhole. <b>Sleepers chegam depois</b> de um tempo — não é seguro ficar AFK.'),
        intel: { faction: 'sleepers', req: { Perimeter: 3, Frontier: 4.5, Core: 7 }[m[2]],
          note: tr('Mining ships can\'t fight these: warp out when they arrive.', 'Nave de mineração não aguenta: saia quando eles chegarem.') },
      };
    }
    // Combate de wormhole
    if (WH_COMBAT[name]) {
      const c = WH_COMBAT[name];
      const req = c >= 5 ? tr('This is <b>fleet/capital</b> content.', 'Coisa de <b>frota/capitais</b>.')
        : c >= 3 ? tr('Needs a solid PvE fit (T3C, BS, or a group).', 'Exige fit bom de PvE (T3C, BS, ou grupo).')
        : tr('Doable with a well-fitted cruiser/BC.', 'Dá pra fazer com cruiser/BC bem fitado.');
      return {
        title: tr(`Sleeper Combat (C${c})`, `Combate Sleeper (C${c})`), npc: 'yes',
        short: tr(`C${c} wormhole combat site: waves of Sleepers.`, `Site de combate de wormhole C${c}: ondas de Sleepers.`),
        body: tr(`Typical combat site of a <b>C${c} wormhole</b>. Sleepers come in <b>waves</b>, use remote repair and switch targets. ${req}`,
                 `Site de combate típico de <b>wormhole C${c}</b>. Sleepers chegam em <b>ondas</b>, usam remote repair e trocam de alvo. ${req}`),
        intel: { faction: 'sleepers', req: WH_COMBAT_REQ[c] },
      };
    }
    // Wormhole
    if (/wormhole/i.test(name)) {
      return {
        title: 'Wormhole', npc: 'no',
        short: tr('Passage to another system — check its Show Info.', 'Passagem para outro sistema — veja o Show Info.'),
        body: tr(
          'Passage to another system. Warp to it and open <b>Show Info</b>: it shows the type (e.g. K162, H296), destination, max ship size, lifetime and remaining mass. Paste the Show Info here and I\'ll translate it!',
          'Passagem para outro sistema. Warpe até ele e dê <b>Show Info</b>: mostra o tipo (ex.: K162, H296), destino, tamanho máximo de nave, vida útil e massa restante. Cole o Show Info aqui que eu traduzo!'),
      };
    }
    // Anomalias de ratting k-space
    if ((m = name.match(new RegExp(`^(${FACTION_RE}|Sansha's|Angel Cartel|Blood|Gurista)?\\s*(Hideaway|Refuge|Den|Yard|Rally Point|Port|Hub|Haven|Sanctum|Forsaken Hub|Forsaken Rally Point|Burrow|Hidden Hub|Forlorn Hub|Forsaken Den|Hidden Den)$`)))) {
      const fac = m[1] ? esc(m[1]) : '';
      return {
        title: tr('Ratting Anomaly', 'Anomalia de Ratting'), npc: 'yes',
        short: tr('Waves of pirate NPCs — good ISK from bounties.', 'Ondas de NPCs piratas — bom pra ganhar ISK com bounties.'),
        body: tr(
          `Combat anomaly${fac ? ` of the <b>${fac}</b> faction` : ''}. <b>Waves of NPCs</b> arrive as you kill them. Classic nullsec ratting (Havens/Sanctums are the best).`,
          `Anomalia de combate${fac ? ` da facção <b>${fac}</b>` : ''}. <b>Ondas de NPCs</b> chegam conforme você mata. Clássico de ratting em nullsec (Haven/Sanctum são as melhores).`),
        intel: (() => {
          const [lo, hi, req] = ANOM_TIER[m[2]] || [3, 5, 5];
          return { faction: FACTION_KEY[m[1]] || null, hulls: [lo, hi], req, approx: true };
        })(),
      };
    }
    // Gás k-space
    if (category === 'Gas Site' || /(Nebula|Mykoserocin|Cytoserocin)/.test(name)) {
      return {
        title: tr('Gas Site (k-space)', 'Site de Gás (k-space)'), npc: 'maybe',
        short: tr('Gas for boosters; some spawn NPCs later.', 'Gás para boosters; alguns spawnam NPCs depois.'),
        body: tr('K-space gas (used for <b>boosters</b>). Usually no NPCs at first, but some spawn NPCs after a while.',
                 'Gás de k-space (usado em <b>boosters</b>). Geralmente sem NPCs no início, mas alguns spawnam NPCs após um tempo.'),
      };
    }
    // Nome desconhecido: não herda o "sem NPCs" genérico da categoria — um site novo pode ser bem diferente.
    if (cat) return { title: t(cat.title), npc: cat.npc === 'no' ? 'unknown' : cat.npc, fallback: true,
      short: tr('Known type; this specific name isn\'t in my database.', 'Tipo conhecido, nome específico não está na minha base.'), body: t(cat.body) };
    return { title: esc(name), npc: 'unknown', fallback: true,
      short: tr('Name not in my database yet.', 'Nome não está na minha base ainda.'),
      body: tr('I don\'t know this specific site yet.', 'Não conheço esse site específico ainda.') };
  }

  /* ---------- Glossário (texto livre / Show Info) ---------- */
  const GLOSSARY = [
    // Show Info de wormhole: destino
    // Formato atual (2025+): "Destination: …", "Maximum Ship Size: …", "Lifetime: …", "Mass Stability: …"
    { re: /Class 1-3 wormhole systems/i, level: 'warn', title: L('Destination: C1–C3', 'Destino: C1–C3'),
      body: L('Leads to a <b>class 1, 2 or 3</b> wormhole — relatively calm.', 'Leva a um wormhole <b>classe 1, 2 ou 3</b> — relativamente tranquilo.') },
    { re: /Class 4-5 wormhole systems/i, level: 'danger', title: L('Destination: C4–C5', 'Destino: C4–C5'),
      body: L('Leads to a <b>class 4 or 5</b> wormhole — dangerous, big groups live there.', 'Leva a um wormhole <b>classe 4 ou 5</b> — perigoso, grupos grandes moram lá.') },
    { re: /Class 6 wormhole systems/i, level: 'danger', title: L('Destination: C6', 'Destino: C6'),
      body: L('Leads to a <b>class 6</b> wormhole — the most dangerous.', 'Leva a um wormhole <b>classe 6</b> — o mais perigoso.') },
    { re: /Drifter wormhole systems/i, level: 'danger', title: L('Destination: Drifter', 'Destino: Drifter'),
      body: L('Leads to a <b>Drifter</b> system (Barbican, Conflux, Redoubt, Sentinel, Vidette) — very strong NPCs.', 'Leva a um sistema <b>Drifter</b> (Barbican, Conflux, Redoubt, Sentinel, Vidette) — NPCs muito fortes.') },
    { re: /Destination:\s*Triglavian/i, level: 'warn', title: L('Destination: Pochven', 'Destino: Pochven'),
      body: L('Leads to <b>Pochven</b> (Triglavian space).', 'Leva para <b>Pochven</b> (espaço Triglavian).') },
    { re: /Destination:\s*Thera/i, level: 'special', title: L('Destination: Thera', 'Destino: Thera'),
      body: L('Leads to <b>Thera</b>, the big w-space hub with NPC stations.', 'Leva para <b>Thera</b>, o grande hub de w-space com estações NPC.') },
    { re: /Destination:\s*High[- ]security( systems)?/i, level: 'ok', title: L('Destination: Highsec', 'Destino: Highsec'),
      body: L('Leads to <b>highsec</b> (high security, CONCORD protects you).', 'Leva para <b>highsec</b> (segurança alta, CONCORD protege).') },
    { re: /Destination:\s*Low[- ]security( systems)?/i, level: 'warn', title: L('Destination: Lowsec', 'Destino: Lowsec'),
      body: L('Leads to <b>lowsec</b> — PvP allowed, no bubbles.', 'Leva para <b>lowsec</b> — PvP liberado, sem bubbles.') },
    { re: /Destination:\s*Null[- ]security( systems)?/i, level: 'danger', title: L('Destination: Nullsec', 'Destino: Nullsec'),
      body: L('Leads to <b>nullsec</b> — lawless, bubbles allowed.', 'Leva para <b>nullsec</b> — sem lei, bubbles permitidas.') },
    { re: /Maximum Ship Size:\s*Small/i, level: 'info', title: L('Size: Small', 'Tamanho: Pequeno'),
      body: L('Only <b>frigates, destroyers</b> or specially fit HICs.', 'Só <b>frigates, destroyers</b> ou HICs com fit especial.') },
    { re: /Maximum Ship Size:\s*Medium/i, level: 'info', title: L('Size: Medium', 'Tamanho: Médio'),
      body: L('Up to <b>battlecruisers</b> (and unplated Nestors).', 'Até <b>battlecruisers</b> (e Nestor sem plate).') },
    { re: /Maximum Ship Size:\s*(?:Extra|Very) large/i, level: 'warn', title: L('Size: Extra large', 'Tamanho: Extra grande'),
      body: L('Everything except <b>Titans and supercarriers</b> — capitals fit.', 'Tudo menos <b>Titans e supercarriers</b> — capitais passam.') },
    { re: /Maximum Ship Size:\s*Large/i, level: 'info', title: L('Size: Large', 'Tamanho: Grande'),
      body: L('Up to <b>battleships</b> and Orcas.', 'Até <b>battleships</b> e Orcas.') },
    { re: /More than 1 day remaining/i, level: 'ok', title: L('Life: > 1 day', 'Vida: > 1 dia'),
      body: L('Fresh wormhole: <b>at least another day</b>.', 'Wormhole novo: <b>pelo menos mais um dia</b>.') },
    { re: /Less than 1 day remaining/i, level: 'warn', title: L('Life: < 1 day', 'Vida: < 1 dia'),
      body: L('Decaying, but still <b>more than 4 hours</b> left.', 'Decaindo, mas ainda com <b>mais de 4 horas</b>.') },
    { re: /Less than 4 hours remaining/i, level: 'danger', title: L('Life: < 4h (EOL)', 'Vida: < 4h (EOL)'),
      body: L('<b>End Of Life</b>: less than <b>4 hours</b>. It may close with you on the other side!', '<b>End Of Life</b>: menos de <b>4 horas</b>. Pode fechar com você do outro lado!') },
    { re: /Less than 1 hour remaining/i, level: 'danger', title: L('Life: < 1h', 'Vida: < 1h'),
      body: L('Critical EOL: <b>less than an hour</b>. Only jump if you really must.', 'EOL crítico: <b>menos de uma hora</b>. Só pule se for realmente necessário.') },
    { re: /Expired, closure imminent/i, level: 'danger', title: L('Life: expired', 'Vida: expirado'),
      body: L('It can close <b>at any second</b>. Don\'t jump.', 'Pode fechar <b>a qualquer segundo</b>. Não pule.') },
    { re: /More than 50% remaining/i, level: 'ok', title: L('Mass: > 50%', 'Massa: > 50%'),
      body: L('Mass nearly intact — many ships can still pass.', 'Massa quase intacta — muitas naves ainda podem passar.') },
    { re: /Less than 50% remaining/i, level: 'warn', title: L('Mass: < 50%', 'Massa: < 50%'),
      body: L('Reduced ("first shrink"): still fine for smaller ships.', 'Reduzido ("first shrink"): ainda ok para naves menores.') },
    { re: /Less than 10% remaining/i, level: 'danger', title: L('Mass: < 10% (crit)', 'Massa: < 10% (crit)'),
      body: L('<b>Critical</b>: it may collapse with any big ship passing.', '<b>Crítico</b>: pode fechar a qualquer passagem de nave grande.') },
    // Formato antigo (prosa)
    { re: /lead into deadly unknown parts of space/i, level: 'danger', title: L('Destination: C6', 'Destino: C6'),
      body: L('Leads to a <b>class 6</b> wormhole — the most dangerous.', 'Leva a um wormhole <b>classe 6</b> — o mais perigoso.') },
    { re: /lead into dangerous unknown parts of space/i, level: 'danger', title: L('Destination: C4–C5', 'Destino: C4–C5'),
      body: L('Leads to a <b>class 4 or 5</b> wormhole — dangerous, big groups live there.', 'Leva a um wormhole <b>classe 4 ou 5</b> — perigoso, grupos grandes moram lá.') },
    { re: /lead into unknown parts of space/i, level: 'warn', title: L('Destination: C1–C3', 'Destino: C1–C3'),
      body: L('Leads to a <b>class 1, 2 or 3</b> wormhole — relatively calm.', 'Leva a um wormhole <b>classe 1, 2 ou 3</b> — relativamente tranquilo.') },
    { re: /lead into high[- ]?security space/i, level: 'ok', title: L('Destination: Highsec', 'Destino: Highsec'),
      body: L('Leads to <b>highsec</b> (high security, CONCORD protects you).', 'Leva para <b>highsec</b> (segurança alta, CONCORD protege).') },
    { re: /lead into low[- ]?security space/i, level: 'warn', title: L('Destination: Lowsec', 'Destino: Lowsec'),
      body: L('Leads to <b>lowsec</b> — PvP allowed, no bubbles.', 'Leva para <b>lowsec</b> — PvP liberado, sem bubbles.') },
    { re: /lead into null[- ]?security space|lead into .*?null.?sec/i, level: 'danger', title: L('Destination: Nullsec', 'Destino: Nullsec'),
      body: L('Leads to <b>nullsec</b> — lawless, bubbles allowed.', 'Leva para <b>nullsec</b> — sem lei, bubbles permitidas.') },
    // Vida
    { re: /has not yet begun its natural cycle of decay/i, level: 'ok', title: L('Life: > 24h', 'Vida: > 24h'),
      body: L('"Fresh" wormhole: <b>more than a day</b> of life left.', 'Wormhole “novo”: ainda tem <b>mais de um dia</b> de vida.') },
    { re: /is beginning to decay/i, level: 'warn', title: L('Life: < 24h', 'Vida: < 24h'),
      body: L('Started decaying: <b>less than 24 hours</b> left.', 'Começou a decair: <b>menos de 24 horas</b> restantes.') },
    { re: /reaching the end of its natural lifetime/i, level: 'danger', title: L('Life: < 4h (EOL)', 'Vida: < 4h (EOL)'),
      body: L('<b>End Of Life</b>: less than <b>4 hours</b>. It may close with you on the other side!', '<b>End Of Life</b>: menos de <b>4 horas</b>. Pode fechar com você do outro lado!') },
    // Massa
    { re: /not yet had its stability significantly disrupted/i, level: 'ok', title: L('Mass: > 50%', 'Massa: > 50%'),
      body: L('Mass nearly intact — many ships can still pass.', 'Massa quase intacta — muitas naves ainda podem passar.') },
    { re: /stability reduced by ships passing through it, but not to a critical degree/i, level: 'warn', title: L('Mass: 10–50%', 'Massa: 10–50%'),
      body: L('A lot has gone through; still stable, but <b>reduced</b>.', 'Já passou bastante coisa; ainda estável, mas <b>reduzido</b>.') },
    { re: /stability critically disrupted/i, level: 'danger', title: L('Mass: < 10% (crit)', 'Massa: < 10% (crit)'),
      body: L('<b>Critical</b>: it may collapse with any big ship passing.', '<b>Crítico</b>: pode fechar a qualquer passagem de nave grande.') },
    // Tamanho
    { re: /only the smallest ships can pass/i, level: 'info', title: L('Size: Frigates', 'Tamanho: Frigates'),
      body: L('Only <b>frigates and destroyers</b> can pass.', 'Só <b>frigates e destroyers</b> passam.') },
    { re: /up to medium size ships can pass/i, level: 'info', title: L('Size: Medium', 'Tamanho: Médio'),
      body: L('Up to <b>battlecruisers</b> (and industrials).', 'Até <b>battlecruisers</b> (e industriais).') },
    { re: /larger ships can pass/i, level: 'info', title: L('Size: Large', 'Tamanho: Grande'),
      body: L('Up to <b>battleships</b>.', 'Até <b>battleships</b>.') },
    { re: /very large ships can pass/i, level: 'warn', title: L('Size: Very large', 'Tamanho: Muito grande'),
      body: L('Up to <b>capitals</b> (carriers, dreads, freighters).', 'Até <b>capitais</b> (carriers, dreads, freighters).') },
    // Termos
    { re: /\bSleepers?\b/, level: 'danger', title: 'Sleepers',
      body: L('Wormhole NPCs: advanced AI, switch targets, use neuts/scrams and remote repair.', 'NPCs de wormhole: IA avançada, trocam de alvo, usam neut/scram e remote repair.') },
    { re: /\bDrifters?\b/, level: 'danger', title: 'Drifters',
      body: L('Very strong NPCs with a doomsday weapon. Avoid.', 'NPCs muito fortes, com arma de doomsday. Evite.') },
    { re: /\bTriglavian\b/, level: 'warn', title: 'Triglavian',
      body: L('NPC faction (Abyss / Pochven). Damage ramps up over time.', 'Facção de NPCs (Abyss / Pochven). Dano que aumenta com o tempo.') },
    { re: /\bCONCORD\b/i, level: 'info', title: 'CONCORD',
      body: L('Highsec police: destroys anyone who attacks illegally.', 'Polícia de highsec: destrói quem ataca ilegalmente.') },
    { re: /\bCosmic Signature\b/, level: 'info', title: GROUPS['Cosmic Signature'].title, body: GROUPS['Cosmic Signature'].body },
    { re: /\bCosmic Anomaly\b/, level: 'info', title: GROUPS['Cosmic Anomaly'].title, body: GROUPS['Cosmic Anomaly'].body },
    { re: /\b(?:Data|Relic) Analyzer\b/, level: 'info', title: 'Analyzer',
      body: L('Module used to hack containers in data/relic sites.', 'Módulo para hackear containers em sites de dados/relíquias.') },
    { re: /\b[A-Z]\d{3}\b/, test: (s) => !!WH_CODES[s], level: 'special', title: (s) => `Wormhole ${s}`, body: (s) => WH_CODES[s] },
  ];

  return { esc, NPC, NPC_PROFILES, DMG, HULL, reqLabel, GROUPS, CATEGORIES, WH_CODES, GLOSSARY, signalInfo, distanceInfo, parseDistance, identifySite };
})();
