'use strict';
/* Seção "Wormhole": o antigo parser do wormhole_tools — tipo + Show Info → atributos, massa provável, roller e bookmark. */
window.WHView = (() => {
  const { t, tr } = I18N;
  const esc = KB.esc;
  const $ = (id) => document.getElementById(id);
  const KEY = 'eveTranslator.wh.last';

  const EXAMPLE = [
    'Wormhole H296',
    'An unstable wormhole, deep in space. Wormholes of this kind usually collapse after a few days, and can lead to anywhere.',
    'Destination: Class 4-5 wormhole systems',
    'Maximum Ship Size: Extra large',
    'Lifetime: Less than 1 day remaining',
    'Mass Stability: Less than 50% remaining',
  ].join('\n');

  const fmt = WH.fmt;
  const card = (level, tag, title, body, big) => `<div class="note lvl-${level}${big ? ' big' : ''}" style="--d:0ms">
    <div class="note-head"><span class="note-tag">${tag}</span><span class="note-title">${title}</span></div><div class="note-body">${body}</div></div>`;
  const stat = (k, v, cls = '') => `<div class="wh-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;

  function describeClass(info) {
    if (!info) return '';
    if (info.type === 'K162') return tr('Generic exit (the other side was opened from somewhere else)', 'Saída genérica (o outro lado foi aberto de outro lugar)');
    return info.cls ? tr(`class ${info.cls}`, `classe ${info.cls}`) : '';
  }

  function resultHtml(r) {
    const info = r.info;
    const parts = [];

    // Cabeçalho com os atributos da tabela
    if (info) {
      const k162 = info.type === 'K162';
      const life = info.life != null ? `${info.life} h` : '—';
      const stats = k162 ? '' : `<div class="wh-stats">
          ${stat(tr('From', 'Vem de'), esc(info.from || '—'))}
          ${stat(tr('Leads to', 'Leva a'), `<b>${esc(info.to)}</b>`)}
          ${stat(tr('Total mass', 'Massa total'), `${fmt(info.total)} t <span class="dim">±10%</span>`)}
          ${stat(tr('Max per jump', 'Máx. por salto'), `${fmt(info.maxJump)} t`)}
          ${stat(tr('Max lifetime', 'Vida máx.'), life)}
          ${stat(tr('Mass regen', 'Regeneração'), info.regen ? `${fmt(info.regen)} t/${tr('day', 'dia')}` : '—')}
        </div>`;
      parts.push(`<div class="wh-head lvl-${r.dest ? WH.DEST[r.dest].level : 'special'}">
        <div class="wh-head-main"><div class="wh-sub">${esc(describeClass(info))}</div>${stats}</div>
        ${info.total ? `<a class="btn primary" href="roller.html?mass=${Math.round(info.total)}">${tr('Roll it', 'Rolar')} ›</a>` : ''}
      </div>`);
    } else if (r.unknownType) {
      parts.push(`<div class="alert lvl-warn">${tr(`<b>${esc(r.type)}</b> isn't a known wormhole type — check the code (typo?). Without it there are no mass/lifetime limits.`,
        `<b>${esc(r.type)}</b> não é um tipo de wormhole conhecido — confira o código (erro de digitação?). Sem ele não há limites de massa/vida.`)}</div>`);
    } else if (!r.empty) {
      parts.push(`<div class="alert lvl-info">${tr('Type unknown — paste the title line ("Wormhole H296") or just type the code to see mass and lifetime limits.',
        'Tipo desconhecido — cole a linha do título ("Wormhole H296") ou só digite o código para ver os limites de massa e vida.')}</div>`);
    }

    const cards = [];
    if (r.dest) {
      const d = WH.DEST[r.dest];
      let extra = '';
      if (info && info.type === 'K162') extra = `<p class="dim">${tr('K162: the destination text is all you get — the color of the hole helps too.', 'K162: o texto de destino é tudo que dá pra saber — a cor do buraco também ajuda.')}</p>`;
      cards.push(card(d.level, tr('DESTINATION', 'DESTINO'), t(d.label), `<p>${t(d.body)}</p>${extra}`));
    }
    if (r.size) {
      const s = WH.SIZE[r.size];
      const jm = info && info.maxJump ? `<p>${tr('Max mass per jump', 'Massa máx. por salto')}: <b>${fmt(info.maxJump)} t</b></p>` : '';
      const src = r.sizeFromTable ? ` <span class="dim">(${tr('from table', 'pela tabela')})</span>` : '';
      cards.push(card(s.level, tr('SHIP SIZE', 'TAMANHO'), `${t(s.label)}${src}`, `<p>${t(s.body)}</p>${jm}`));
    }
    if (r.life) {
      const l = WH.LIFE[r.life];
      const max = info && info.life ? `<p class="dim">${tr(`This type lives up to <b>${info.life} h</b> from spawn.`, `Esse tipo vive até <b>${info.life} h</b> desde que nasce.`)}</p>` : '';
      cards.push(card(l.level, tr('LIFETIME', 'VIDA'), t(l.label), `<p>${t(l.body)}</p>${max}`));
    }
    if (r.mass) {
      const m = WH.MASS[r.mass];
      const mr = WH.massRange(r);
      let est = '';
      if (mr) {
        est = `<p>${tr('Probable mass left', 'Massa provável restante')}: <b>${fmt(mr.nominal[0])} – ${fmt(mr.nominal[1])} t</b></p>
          <p class="dim small">${tr(`With the ±10% spawn variance: ${fmt(mr.lo)} – ${fmt(mr.hi)} t.`, `Com a variação de ±10% no nascimento: ${fmt(mr.lo)} – ${fmt(mr.hi)} t.`)}</p>`;
        if (info.maxJump) {
          const jumps = Math.floor(mr.nominal[0] / info.maxJump);
          est += `<p class="dim small">${jumps >= 1
            ? tr(`At least ~${jumps} jump(s) at max mass (${fmt(info.maxJump)} t) before it can collapse.`, `Pelo menos ~${jumps} salto(s) com massa máxima (${fmt(info.maxJump)} t) antes de poder fechar.`)
            : tr(`A single jump at max mass (${fmt(info.maxJump)} t) may already collapse it.`, `Um único salto com massa máxima (${fmt(info.maxJump)} t) já pode fechar.`)}</p>`;
        }
        if (info.regen) est += `<p class="dim small">${tr(`Regenerates ${fmt(info.regen)} t per day.`, `Regenera ${fmt(info.regen)} t por dia.`)}</p>`;
      }
      cards.push(card(m.level, tr('MASS', 'MASSA'), t(m.label), `<p>${t(m.body)}</p>${est}`));
    }
    if (cards.length) parts.push(`<div class="wh-cards">${cards.join('')}</div>`);
    return parts.join('');
  }

  /* ---------- Estado: cada colagem completa o que trouxer ---------- */
  const blank = () => ({ type: null, dest: null, size: null, life: null, mass: null, raw: {} });
  let st = blank();
  let note = '';      // aviso da última colagem
  let fresh = true;   // true = buraco novo (bookmark recriado do zero)

  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignora */ } }

  /** Junta um texto colado ao estado. replace = começa do zero. */
  function merge(text, { replace = false } = {}) {
    const p = WH.parse(text);
    const found = WH.FIELDS.filter((f) => p.raw[f]);
    if (!p.type && !found.length) { note = tr('Nothing recognized in what you pasted.', 'Não reconheci nada no que você colou.'); return false; }
    note = '';
    fresh = replace || (!!p.type && !!st.type && p.type !== st.type);
    if (fresh) st = blank();
    if (p.type) st.type = p.type;
    found.forEach((f) => { st[f] = p[f]; st.raw[f] = p.raw[f]; });
    save();
    return true;
  }

  const FIELD_META = {
    dest: { k: L('Destination', 'Destino'), map: () => WH.DEST },
    size: { k: L('Max ship size', 'Tamanho máx.'), map: () => WH.SIZE },
    life: { k: L('Lifetime', 'Vida'), map: () => WH.LIFE },
    mass: { k: L('Mass stability', 'Estabilidade'), map: () => WH.MASS },
  };

  function readoutHtml(r) {
    const typeLvl = r.info ? 'info' : r.type ? 'warn' : 'none';
    const typeBox = `<div class="ro-type lvl-${typeLvl}">
        <span class="ro-k">${tr('Type', 'Tipo')}</span>
        <span class="ro-code">${r.type ? esc(r.type) : '????'}</span>
        <span class="ro-sub">${r.info ? esc(r.info.to) : r.type ? tr('unknown code', 'código desconhecido') : tr('paste or type the code', 'cole ou digite o código')}</span>
      </div>`;
    const fields = WH.FIELDS.map((f) => {
      const m = FIELD_META[f];
      const key = st[f];
      if (!key) {
        const tbl = f === 'size' && r.sizeFromTable ? WH.SIZE[r.size] : null;
        return `<div class="ro-f ${tbl ? `lvl-${tbl.level} from-table` : 'lvl-none'}"><span class="ro-k">${t(m.k)}</span>
          <span class="ro-v">${tbl ? t(tbl.label) : '—'}</span><span class="ro-sub">${tbl ? tr('from the type table', 'pela tabela do tipo') : tr('waiting for the description', 'aguardando a descrição')}</span></div>`;
      }
      const d = m.map()[key];
      return `<div class="ro-f lvl-${d.level}"><span class="ro-k">${t(m.k)}</span>
        <span class="ro-v">${esc(st.raw[f] || t(d.label))}</span>${(st.raw[f] || '').toLowerCase() === t(d.label).toLowerCase() ? '' : `<span class="ro-sub">${t(d.label)}</span>`}</div>`;
    }).join('');
    return `${typeBox}<div class="ro-fields">${fields}</div>`;
  }

  function render() {
    const r = WH.enrich({ ...st, raw: { ...st.raw } });
    $('wh-readout').innerHTML = readoutHtml(r);
    $('wh-note').textContent = note;
    $('wh-note').hidden = !note;
    $('wh-result').innerHTML = r.empty ? '' : resultHtml(r);
    if (r.empty) { FSIDE.set([]); return; }
    const [auto] = FSIDE.fromShowInfo({ ...r, isShowInfo: true });
    const prev = !fresh && FSIDE.items.find((x) => x.kind === 'wh' && x.cls !== 'HOME');
    if (prev) {
      // Mantém o que o jogador editou (sig, posição, S/W, extras); atualiza o que veio do jogo
      Object.assign(prev, { life: auto.life, mass: auto.mass, size: auto.size, note: auto.note });
      if (auto.cls && (!prev.cls || prev.autoCls)) { prev.cls = auto.cls; prev.autoCls = true; }
      if (!prev.cls) prev.clsOptions = auto.clsOptions;
      if (auto.type === 'K') prev.type = 'K';
      FSIDE.set(FSIDE.items.slice());
    } else {
      if (auto.cls) auto.autoCls = true;
      FSIDE.set([auto]);
    }
    fresh = false;
  }

  function run() { render(); }

  /** Colagem (Ctrl+V global). replace=true quando vem do Tradutor (texto completo). */
  function load(text, opts = {}) {
    merge(text, opts);
    render();
  }

  /* Digitar um código (ex.: H296) com a aba aberta, sem campo nenhum */
  let buf = '', bufT;
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
    if (!/^[a-z0-9]$/i.test(e.key)) return;
    clearTimeout(bufT); bufT = setTimeout(() => (buf = ''), 1500);
    buf = (buf + e.key.toUpperCase()).slice(-4);
    if (/^[A-Z]\d{3}$/.test(buf)) { load(`Wormhole ${buf}`); buf = ''; }
  }

  function init() {
    $('wh-clear').onclick = () => { st = blank(); note = ''; fresh = true; save(); render(); };
    $('wh-example').onclick = () => load(EXAMPLE, { replace: true });
    try {
      const last = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (last && typeof last === 'object' && 'raw' in last) st = { ...blank(), ...last };
    } catch (e) { /* ignora */ }
  }

  return { init, run, load, onKey, EXAMPLE };
})();
