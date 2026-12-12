'use strict';
/*
 * Wormholes: tabela de tipos (EVE University Wiki, "Wormhole attributes", CC BY-SA) + leitura do Show Info.
 * Entende o Show Info atual (rótulos "Destination / Maximum Ship Size / Lifetime / Mass Stability")
 * e o formato antigo em prosa ("This wormhole seems to lead into…").
 */
window.WH = (() => {
  const { tr } = I18N;

  // [tipo, vem de, leva a, massa total (t), massa máx. por salto (t), regeneração (t/dia), classe, vida máx. (h)]
  const ROWS = [
    ["A009", "", "Class 13 W-Space", "500,000", "5,000", "0", "13", "4.5"],
    ["A239", "Class 2 W-Space", "Lowsec", "2,000,000", "375,000", "0", "8", "24"],
    ["A641", "Highsec", "Highsec", "2,000,000", "1,000,000", "0", "7", "16"],
    ["A982", "Class 3 W-Space", "Class 6 W-Space", "3,000,000", "375,000", "0", "6", "24"],
    ["B041", "Highsec", "Class 6 W-Space", "5,000,000", "375,000", "500,000", "6", "48"],
    ["B274", "Class 2 W-Space", "Highsec", "2,000,000", "375,000", "0", "7", "24"],
    ["B449", "Lowsec or Nullsec (0.0)", "Highsec", "2,000,000", "1,000,000", "0", "7", "16"],
    ["B520", "Class 6 W-Space", "Highsec", "5,000,000", "375,000", "500,000", "7", "24"],
    ["B735", "", "Drifter - Barbican", "750,000", "375,000", "0", "", "16"],
    ["C008", "", "Class 5 W-Space", "1,000,000", "5,000", "500,000", "5", "4.5"],
    ["C125", "Class 1 W-Space", "Class 2 W-Space", "1,000,000", "62,000", "0", "2", "16"],
    ["C140", "Class 5 or Class 6 W-Space", "Lowsec", "3,300,000", "2,000,000", "0", "8", "24"],
    ["C247", "Class 4 W-Space", "Class 3 W-Space", "2,000,000", "375,000", "0", "3", "16"],
    ["C248", "Class 6 W-Space", "Nullsec (0.0)", "3,300,000", "2,000,000", "500,000", "9", "24"],
    ["C391", "Class 6 W-Space", "Lowsec", "5,000,000", "2,000,000", "500,000", "8", "24"],
    ["C414", "", "Drifter - Conflux", "750,000", "375,000", "0", "", "16"],
    ["C729", "\"Adjacent\" systems", "Pochven", "1,000,000", "375,000", "0", "25", "16"],
    ["D364", "Class 5 W-Space", "Class 2 W-Space", "1,000,000", "375,000", "0", "2", "16"],
    ["D382", "Class 2 W-Space", "Class 2 W-Space", "2,000,000", "375,000", "0", "2", "16"],
    ["D792", "Class 5 W-Space", "Highsec", "3,000,000", "1,000,000", "0", "7", "24"],
    ["D845", "Class 3 W-Space", "Highsec", "5,000,000", "375,000", "500,000", "7", "24"],
    ["E004", "", "Class 1 W-Space", "1,000,000", "5,000", "500,000", "1", "4.5"],
    ["E175", "Class 5 W-Space", "Class 4 W-Space", "2,000,000", "375,000", "0", "4", "16"],
    ["E545", "Class 2 W-Space", "Nullsec (0.0)", "2,000,000", "375,000", "0", "9", "24"],
    ["E587", "Thera", "Nullsec (0.0)", "3,000,000", "1,000,000", "0", "9", "16"],
    ["F135", "Class 2, 3 or 5 W-Space", "Thera", "750,000", "375,000", "0", "", "16"],
    ["F216", "Class 2 to Class 6 W-Space", "Pochven", "1,000,000", "375,000", "0", "25", "16"],
    ["F353", "Class 1 W-Space", "Thera", "100,000", "62,000", "0", "", "16"],
    ["G008", "", "Class 6 W-Space", "1,000,000", "5,000", "500,000", "6", "4.5"],
    ["G024", "Class 6 W-Space", "Class 2 W-Space", "2,000,000", "375,000", "0", "2", "16"],
    ["H121", "Class 1 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["H296", "Class 5 W-Space", "Class 5 W-Space", "3,300,000", "2,000,000", "0", "5", "24"],
    ["H900", "Class 4 W-Space", "Class 5 W-Space", "3,000,000", "375,000", "0", "5", "24"],
    ["I182", "Class 3 W-Space", "Class 2 W-Space", "2,000,000", "375,000", "0", "2", "16"],
    ["J244", "Class 1 W-Space", "Lowsec", "1,000,000", "62,000", "0", "8", "24"],
    ["J377", "C1/2/3/4 (+more?)", "Turnur", "1,000,000", "62,000", "0", "8", "24"],
    ["J492", "Class 4 W-Space", "Tabbetzur", "1,000,000", "62,000", "0", "", "24"],
    ["K162", "", "Generic Exit WH", "NA", "NA", "NA", "NA", "NA"],
    ["K329", "Class 4 W-Space", "Nullsec (0.0)", "3,000,000", "375,000", "0", "9", "24"],
    ["K346", "Class 3 W-Space", "Nullsec (0.0)", "3,000,000", "375,000", "0", "9", "24"],
    ["L005", "", "Class 2 W-Space", "1,000,000", "5,000", "500,000", "2", "4.5"],
    ["L031", "Nullsec (0.0)", "Thera", "3,000,000", "1,000,000", "0", "", "16"],
    ["L477", "Class 6 W-Space", "Class 3 W-Space", "2,000,000", "375,000", "0", "3", "16"],
    ["L614", "Class 1 W-Space", "Class 5 W-Space", "1,000,000", "62,000", "0", "5", "24"],
    ["M001", "", "Class 4 W-Space", "1,000,000", "5,000", "500,000", "4", "4.5"],
    ["M164", "Lowsec", "Thera", "2,000,000", "375,000", "0", "", "16"],
    ["M267", "Class 5 W-Space", "Class 3 W-Space", "1,000,000", "375,000", "0", "3", "16"],
    ["M555", "Highsec", "Class 5 W-Space", "3,000,000", "1,000,000", "0", "5", "24"],
    ["M609", "Class 1 W-Space", "Class 4 W-Space", "1,000,000", "62,000", "0", "4", "16"],
    ["N062", "Class 2 W-Space", "Class 5 W-Space", "3,000,000", "375,000", "0", "5", "24"],
    ["N110", "Class 1 W-Space", "Highsec", "1,000,000", "62,000", "0", "7", "24"],
    ["N290", "Class 4 W-Space", "Lowsec", "3,000,000", "375,000", "0", "8", "24"],
    ["N432", "Lowsec or Nullsec (0.0)", "Class 5 W-Space", "3,300,000", "2,000,000", "0", "5", "24"],
    ["N766", "Class 4 W-Space", "Class 2 W-Space", "2,000,000", "375,000", "0", "2", "16"],
    ["N770", "Class 3 W-Space", "Class 5 W-Space", "3,000,000", "375,000", "0", "5", "24"],
    ["N944", "Lowsec or Nullsec (0.0)", "Lowsec", "3,300,000", "2,000,000", "0", "8", "24"],
    ["N968", "Class 3 W-Space", "Class 3 W-Space", "2,000,000", "375,000", "0", "3", "16"],
    ["O128", "K-space", "Class 4 W-Space", "1,000,000", "375,000", "100,000", "4", "24"],
    ["O477", "Class 2 W-Space", "Class 3 W-Space", "2,000,000", "375,000", "0", "3", "16"],
    ["O883", "Class 1 W-Space", "Class 3 W-Space", "1,000,000", "62,000", "0", "3", "16"],
    ["P060", "Class 4 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["Q003", "", "Nullsec (0.0)", "1,000,000", "5,000", "500,000", "9", "4.5"],
    ["Q063", "Thera", "Highsec", "500,000", "62,000", "0", "7", "16"],
    ["Q317", "Class 6 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["R051", "Highsec", "Lowsec", "3,000,000", "1,000,000", "0", "8", "16"],
    ["R081", "Pochven", "Class 4 W-Space", "1,000,000", "450,000", "0", "", "16"],
    ["R259", "", "Drifter - Redoubt", "750,000", "375,000", "0", "", "16"],
    ["R474", "Class 2 W-Space", "Class 6 W-Space", "3,000,000", "375,000", "0", "6", "24"],
    ["R943", "K-space", "Class 2 W-Space", "750,000", "375,000", "0", "2", "16"],
    ["S047", "Class 4 W-Space", "Highsec", "3,000,000", "375,000", "0", "7", "24"],
    ["S199", "Lowsec or Nullsec (0.0)", "Nullsec (0.0)", "3,300,000", "2,000,000", "0", "9", "24"],
    ["S804", "Class 1 W-Space", "Class 6 W-Space", "1,000,000", "62,000", "0", "6", "24"],
    ["S877", "", "Drifter - Sentinel", "750,000", "375,000", "0", "", "16"],
    ["T405", "Class 3 W-Space", "Class 4 W-Space", "2,000,000", "375,000", "0", "4", "16"],
    ["T458", "Highsec", "Thera", "500,000", "62,000", "0", "", "16"],
    ["U210", "Class 3 W-Space", "Lowsec", "3,000,000", "375,000", "0", "8", "23.5"],
    ["U319", "Lowsec or Nullsec (0.0)", "Class 6 W-Space", "3,300,000", "2,000,000", "500,000", "6", "48"],
    ["U372", "Drone Nullsec (0.0)", "Pochven", "1,000,000", "375,000", "0", "25", "16"],
    ["U574", "Class 4 W-Space", "Class 6 W-Space", "3,000,000", "375,000", "0", "6", "24"],
    ["V283", "Highsec", "Nullsec (0.0)", "3,000,000", "1,000,000", "0", "9", "24"],
    ["V301", "Class 3 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["V753", "Class 5 W-Space", "Class 6 W-Space", "3,300,000", "2,000,000", "0", "6", "24"],
    ["V898", "Thera", "Lowsec", "2,000,000", "375,000", "0", "", "16"],
    ["V911", "Class 6 W-Space", "Class 5 W-Space", "3,300,000", "2,000,000", "0", "5", "24"],
    ["V928", "", "Drifter - Vidette", "750,000", "375,000", "0", "", "16"],
    ["W237", "Class 6 W-Space", "Class 6 W-Space", "3,300,000", "2,000,000", "0", "6", "24"],
    ["X450", "Pochven", "Drone Nullsec (0.0)", "1,000,000", "375,000", "0", "", "16"],
    ["X702", "K-space", "Class 3 W-Space", "1,000,000", "375,000", "0", "3", "24"],
    ["X877", "Class 4 W-Space", "Class 4 W-Space", "2,000,000", "375,000", "0", "4", "16"],
    ["Y683", "Class 2 W-Space", "Class 4 W-Space", "2,000,000", "375,000", "0", "4", "16"],
    ["Y790", "Class 5 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["Z006", "", "Class 3 W-Space", "1,000,000", "5,000", "5,000", "3", "4.5"],
    ["Z060", "Class 1 W-Space", "Nullsec (0.0)", "1,000,000", "62,000", "0", "9", "24"],
    ["Z142", "Class 5 or Class 6 W-Space", "Nullsec (0.0)", "3,300,000", "2,000,000", "0", "9", "24"],
    ["Z457", "Class 6 W-Space", "Class 4 W-Space", "2,000,000", "375,000", "0", "4", "16"],
    ["Z647", "Class 2 W-Space", "Class 1 W-Space", "500,000", "62,000", "0", "1", "16"],
    ["Z971", "K-space", "Class 1 W-Space", "100,000", "62,000", "0", "1", "16"],
  ];
  const num = (s) => { const v = parseFloat(String(s).replace(/[^\d.]/g, '')); return isNaN(v) ? null : v; };

  /** Código curto do destino, no padrão de bookmark do FSIDE (C1–C6, HS, LS, NS, P, T, D). */
  function destCode(to) {
    let m;
    if ((m = to.match(/Class (\d+)/))) return 'C' + m[1];
    if (/Drifter/i.test(to)) return 'D';
    if (/Pochven/i.test(to)) return 'P';
    if (/Thera/i.test(to)) return 'T';
    if (/Highsec/i.test(to)) return 'HS';
    if (/Lowsec|Turnur|Tabbetzur/i.test(to)) return 'LS';
    if (/Nullsec/i.test(to)) return 'NS';
    return '';
  }

  /** Tamanho (rótulo do jogo) a partir da massa máxima por salto. */
  function sizeOf(maxJump) {
    if (maxJump == null) return null;
    if (maxJump <= 5000) return 'small';
    if (maxJump <= 62000) return 'medium';
    if (maxJump <= 450000) return 'large';
    return 'xl';
  }

  const TYPES = {};
  ROWS.forEach(([type, from, to, total, maxJump, regen, cls, life]) => {
    const t = { type, from, to, total: num(total), maxJump: num(maxJump), regen: num(regen) || 0, cls: cls || '', life: num(life) };
    t.dest = type === 'K162' ? '' : destCode(to);
    t.size = sizeOf(t.maxJump);
    TYPES[type] = t;
  });
  const CODES = Object.keys(TYPES).sort();

  /* ---------- Valores possíveis de cada campo ---------- */
  const DEST = {
    c13:  { code: 'C1–3', codes: ['C1', 'C2', 'C3'], level: 'warn', label: { en: 'Class 1–3 wormhole', pt: 'Wormhole classe 1–3' },
            body: { en: 'Relatively calm w-space (C1, C2 or C3).', pt: 'W-space relativamente tranquilo (C1, C2 ou C3).' } },
    c45:  { code: 'C4–5', codes: ['C4', 'C5'], level: 'danger', label: { en: 'Class 4–5 wormhole', pt: 'Wormhole classe 4–5' },
            body: { en: 'Dangerous w-space — big groups live there.', pt: 'W-space perigoso — grupos grandes moram lá.' } },
    c6:   { code: 'C6', codes: ['C6'], level: 'danger', label: { en: 'Class 6 wormhole', pt: 'Wormhole classe 6' },
            body: { en: 'The most dangerous w-space class.', pt: 'A classe de w-space mais perigosa.' } },
    hs:   { code: 'HS', codes: ['HS'], level: 'ok', label: { en: 'High security', pt: 'Highsec' },
            body: { en: 'Highsec: CONCORD protects you.', pt: 'Highsec: CONCORD protege.' } },
    ls:   { code: 'LS', codes: ['LS'], level: 'warn', label: { en: 'Low security', pt: 'Lowsec' },
            body: { en: 'Lowsec: PvP allowed, no bubbles.', pt: 'Lowsec: PvP liberado, sem bubbles.' } },
    ns:   { code: 'NS', codes: ['NS'], level: 'danger', label: { en: 'Null security', pt: 'Nullsec' },
            body: { en: 'Nullsec: lawless, bubbles allowed.', pt: 'Nullsec: sem lei, bubbles permitidas.' } },
    trig: { code: 'P', codes: ['P'], level: 'warn', label: { en: 'Triglavian space (Pochven)', pt: 'Espaço Triglavian (Pochven)' },
            body: { en: 'Pochven — Triglavian NPCs and EDENCOM fights.', pt: 'Pochven — NPCs Triglavian e EDENCOM.' } },
    drift: { code: 'D', codes: ['D'], level: 'danger', label: { en: 'Drifter wormhole systems', pt: 'Sistemas Drifter' },
            body: { en: 'Drifter systems (Barbican, Conflux, Redoubt, Sentinel, Vidette): very strong NPCs.', pt: 'Sistemas Drifter (Barbican, Conflux, Redoubt, Sentinel, Vidette): NPCs muito fortes.' } },
    thera: { code: 'T', codes: ['T'], level: 'special', label: { en: 'Thera', pt: 'Thera' },
            body: { en: 'Thera: the big w-space hub with NPC stations.', pt: 'Thera: o grande hub de w-space, com estações NPC.' } },
  };
  const SIZE = {
    small:  { level: 'info', label: { en: 'Small', pt: 'Pequeno' }, tag: 'f',
              body: { en: 'Only frigates, destroyers or specially fit HICs.', pt: 'Só frigates, destroyers ou HICs com fit especial.' } },
    medium: { level: 'info', label: { en: 'Medium', pt: 'Médio' }, tag: 'm',
              body: { en: 'Unplated Nestors, battlecruisers and smaller.', pt: 'Nestor sem plate, battlecruisers e menores.' } },
    large:  { level: 'info', label: { en: 'Large', pt: 'Grande' }, tag: '',
              body: { en: 'Battleships, Orcas and smaller.', pt: 'Battleships, Orcas e menores.' } },
    xl:     { level: 'warn', label: { en: 'Extra large', pt: 'Extra grande' }, tag: '',
              body: { en: 'Everything except Titans and supercarriers (capitals fit!).', pt: 'Tudo menos Titans e supercarriers (capitais passam!).' } },
  };
  const LIFE = {
    fresh: { level: 'ok', label: { en: 'More than 1 day', pt: 'Mais de 1 dia' }, tag: '', hours: [24, null],
             body: { en: 'Fresh: at least another day.', pt: 'Novo: pelo menos mais um dia.' } },
    day:   { level: 'info', label: { en: 'Less than 1 day', pt: 'Menos de 1 dia' }, tag: '', hours: [4, 24],
             body: { en: 'Decaying, but more than 4 hours left — safe to use.', pt: 'Decaindo, mas com mais de 4 horas — seguro de usar.' } },
    eol:   { level: 'warn', label: { en: 'Less than 4 hours (EOL)', pt: 'Menos de 4 horas (EOL)' }, tag: 'e', hours: [1, 4],
             body: { en: '<b>End of life</b>: may close with you on the other side. Have a way back.', pt: '<b>Fim de vida</b>: pode fechar com você do outro lado. Tenha um plano de volta.' } },
    hour:  { level: 'danger', label: { en: 'Less than 1 hour', pt: 'Menos de 1 hora' }, tag: 'ex', hours: [0, 1],
             body: { en: 'Critical EOL — only jump if you really have to.', pt: 'EOL crítico — só pule se for realmente necessário.' } },
    dead:  { level: 'danger', label: { en: 'Expired, closure imminent', pt: 'Expirado, fechando' }, tag: 'x', hours: [0, 0],
             body: { en: 'It can vanish at any second. <b>Don\'t jump.</b>', pt: 'Pode sumir a qualquer segundo. <b>Não pule.</b>' } },
  };
  const MASS = {
    fresh: { level: 'ok', label: { en: 'More than 50%', pt: 'Mais de 50%' }, tag: '', range: [0.5, 1],
             body: { en: 'Stability not significantly disrupted.', pt: 'Estabilidade praticamente intacta.' } },
    half:  { level: 'warn', label: { en: 'Less than 50% (reduced)', pt: 'Menos de 50% (reduzido)' }, tag: '/', range: [0.1, 0.5],
             body: { en: 'Reduced ("first shrink"): still fine for smaller ships.', pt: 'Reduzido ("first shrink"): ainda ok para naves menores.' } },
    crit:  { level: 'danger', label: { en: 'Less than 10% (critical)', pt: 'Menos de 10% (crítico)' }, tag: 'c', range: [0, 0.1],
             body: { en: '<b>Crit</b>: any heavy ship can collapse it — it may close behind you.', pt: '<b>Crit</b>: qualquer nave pesada pode fechar — pode fechar atrás de você.' } },
  };

  /* ---------- Leitura do Show Info ---------- */
  const RULES = {
    dest: [
      [/class\s*1\s*[-–]\s*3|lead into unknown parts of space/i, 'c13'],
      [/class\s*4\s*[-–]\s*5|lead into dangerous unknown/i, 'c45'],
      [/class\s*6|lead into deadly unknown/i, 'c6'],
      [/drifter/i, 'drift'],
      [/triglavian|pochven/i, 'trig'],
      [/thera/i, 'thera'],
      [/high[- ]?sec(urity)?/i, 'hs'],
      [/low[- ]?sec(urity)?/i, 'ls'],
      [/null[- ]?sec(urity)?/i, 'ns'],
    ],
    size: [
      [/^\s*small|only the smallest ships can pass/i, 'small'],
      [/^\s*medium|up to medium size ships can pass/i, 'medium'],
      [/^\s*(?:extra|very) large|very large ships can pass/i, 'xl'],
      [/^\s*large|larger ships can pass/i, 'large'],
    ],
    life: [
      [/expired|closure imminent|verge of dissipating/i, 'dead'],
      [/less than 1 hour/i, 'hour'],
      [/less than 4 hours|reaching the end of its natural lifetime/i, 'eol'],
      [/less than 1 day|beginning to decay/i, 'day'],
      [/more than 1 day|at least another day|not yet begun its natural cycle/i, 'fresh'],
    ],
    mass: [
      [/less than 10%|critically disrupted/i, 'crit'],
      [/less than 50%|not to a critical degree/i, 'half'],
      [/more than 50%|not yet had its stability significantly disrupted/i, 'fresh'],
    ],
  };
  // Formato atual: "Rótulo: valor" (uma linha cada). O antigo era prosa, então cai no texto inteiro.
  const LABELS = { dest: /^\s*destination\s*:\s*(.+)$/im, size: /^\s*max(?:imum)? ship size\s*:\s*(.+)$/im,
    life: /^\s*(?:reliable )?lifetime\s*:\s*(.+)$/im, mass: /^\s*mass stability\s*:\s*(.+)$/im };
  const OLD = { dest: /lead into [^.\n]+/i, size: /ships can pass through this wormhole/i, life: /(?:decay|lifetime|dissipating)[^.\n]*/i, mass: /stability[^.\n]*/i };

  const FIELDS = ['dest', 'size', 'life', 'mass'];

  /** Acha o valor de um campo: { key, raw } (raw = texto como o jogo escreveu). */
  function pick(field, text) {
    const lab = text.match(LABELS[field]);
    let raw = null;
    if (lab) raw = lab[1].trim();
    else {
      const old = text.match(OLD[field]);
      if (!old) return null;
      // frase inteira do formato antigo
      const i = old.index;
      const a = Math.max(text.lastIndexOf('.', i - 1), text.lastIndexOf('\n', i - 1)) + 1;
      const e = text.slice(i).search(/[.\n]/);
      raw = text.slice(a, e < 0 ? undefined : i + e).trim();
    }
    for (const [re, key] of RULES[field]) if (re.test(lab ? raw : text)) return { key, raw };
    return null;
  }

  /** Código do tipo ("Wormhole A641" ou uma linha só com o código). Devolve mesmo se não estiver na tabela. */
  function findType(text) {
    const m = text.match(/\bwormhole\s+([A-Z]\d{3})\b/i) || text.match(/^\s*([A-Z]\d{3})\s*$/im);
    return m ? m[1].toUpperCase() : null;
  }

  /** Completa um resultado { type, dest, size, life, mass, raw } com dados da tabela e flags. */
  function enrich(r) {
    r.raw = r.raw || {};
    r.info = r.type ? TYPES[r.type] || null : null;
    r.unknownType = !!r.type && !r.info;
    const hits = FIELDS.filter((k) => r[k]).length;
    r.isShowInfo = hits >= 2 || (hits >= 1 && !!r.info);
    r.empty = !r.type && !hits;
    r.sizeFromTable = false;
    if (!r.size && r.info && r.info.size) { r.size = r.info.size; r.sizeFromTable = true; }
    return r;
  }

  /** Lê um texto colado (Show Info inteiro, só o título, ou só a descrição). */
  function parse(text) {
    text = String(text || '');
    const r = { type: findType(text), raw: {} };
    FIELDS.forEach((f) => { const v = pick(f, text); r[f] = v ? v.key : null; if (v) r.raw[f] = v.raw; });
    return enrich(r);
  }

  /** Código de destino para bookmark: pela tabela (exato) ou pelo texto (pode ser ambíguo, ex. C1–3). */
  function bookmarkClass(r) {
    if (r.info && r.info.dest) return { code: r.info.dest, exact: true };
    if (r.dest) { const d = DEST[r.dest]; return { code: d.codes.length === 1 ? d.codes[0] : '', options: d.codes, exact: d.codes.length === 1 }; }
    return { code: '', exact: false };
  }

  const fmt = (v) => (v == null ? '—' : Math.round(v).toLocaleString(I18N.lang === 'pt' ? 'pt-BR' : 'en-US'));

  /** Faixa de massa restante (t), considerando a variação de ±10% da massa total. */
  function massRange(r) {
    if (!r.info || r.info.total == null || !r.mass) return null;
    const [lo, hi] = MASS[r.mass].range;
    const T = r.info.total;
    return { lo: T * 0.9 * lo, hi: T * 1.1 * hi, nominal: [T * lo, T * hi] };
  }

  return { TYPES, CODES, DEST, SIZE, LIFE, MASS, FIELDS, parse, enrich, bookmarkClass, massRange, destCode, fmt };
})();
