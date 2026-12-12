'use strict';
/*
 * Bookmarks no padrão FSIDE (https://wiki.fside.space/en/How-To/Bookmarks):
 *   wormhole:  [Chain#] [SIG] [Class/Destino] [S|W|K] [vida] [massa] [tamanho]   ex.: 11 NXC C3 S e / f
 *   volta:     [Chain#] [SIG] HOME                                               ex.: 11 ABC HOME
 *   sites:     [D|R|G|C] [Chain#?] [SIG-ID] [Nome]                               ex.: D 1 ELN-384 Central Sansha Survey Site
 * Chain#: posição do sistema atual + número do buraco (11, 12…) ou letra para k-space (1A, 1B…).
 * Ordem das tags: Tipo > Vida > Massa > Tamanho.
 */
window.FSIDE = (() => {
  const { tr } = I18N;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const POS_KEY = 'eveTranslator.fside.pos';
  const ON_KEY = 'eveTranslator.fside.on';

  const CLASSES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C13', 'HS', 'LS', 'NS', 'P', 'T', 'D', 'HOME'];
  const KSPACE = ['HS', 'LS', 'NS'];
  const SITE_LETTER = { 'Data Site': 'D', 'Relic Site': 'R', 'Gas Site': 'G', 'Combat Site': 'C' };
  const LIFE_TAGS = ['', 'e', 'ex', 'x'];
  const MASS_TAGS = ['', '/', 'c'];
  const SIZE_TAGS = ['', 'f', 'm'];
  const TAG_HELP = {
    e: L('EOL, ~4h left', 'EOL, ~4h restantes'), ex: L('critical EOL, ~1h left', 'EOL crítico, ~1h restante'), x: L('expired, closing', 'expirado, fechando'),
    '/': L('reduced mass', 'massa reduzida'), c: L('critical mass', 'massa crítica'),
    f: L('frigate hole', 'buraco de frigate'), m: L('medium hole', 'buraco médio'),
    S: L('static', 'static'), W: L('wandering', 'wandering (errante)'), K: 'K162',
  };

  let enabled = true;
  try { enabled = localStorage.getItem(ON_KEY) !== '0'; } catch (e) { /* ignora */ }
  let here = '';
  try { here = localStorage.getItem(POS_KEY) || ''; } catch (e) { /* ignora */ }

  let items = [];       // candidatos atuais
  let recentSigs = [];  // sigs de wormhole vistas no último probe scan (sugestões)
  let containers = [];  // onde o painel está montado
  let seq = 0;

  /* ---------- Numeração da corrente ---------- */
  const nextLetter = (c) => String.fromCharCode(c.charCodeAt(0) + 1);
  /** Posição padrão para o n-ésimo wormhole (1, 2…) ou n-ésima saída k-space (A, B…) a partir do sistema atual. */
  function autoPos(it) {
    if (it.kind === 'site') return here;
    if (it.cls === 'HOME') return here;
    const list = items.filter((x) => x.kind === 'wh' && x.cls !== 'HOME');
    const isK = KSPACE.includes(it.cls);
    const same = list.filter((x) => KSPACE.includes(x.cls) === isK);
    const idx = Math.max(0, same.indexOf(it));
    return here + (isK ? String.fromCharCode(65 + idx) : String(idx + 1));
  }
  const posOf = (it) => (it.posEdited ? it.pos : autoPos(it));

  /* ---------- Texto final ---------- */
  function text(it) {
    const pos = posOf(it).trim();
    const extra = (it.extra || '').trim();
    if (it.kind === 'site') return [it.letter, pos, it.sig, it.name, extra].filter(Boolean).join(' ');
    const sig = (it.sig || '').toUpperCase().slice(0, 3) || '???';
    if (it.cls === 'HOME') return [pos, sig, 'HOME', extra].filter(Boolean).join(' ');
    return [pos, sig, it.cls || 'C?', it.type, it.life, it.mass, it.size, extra].filter(Boolean).join(' ');
  }

  /* ---------- Fontes ---------- */
  function newWh(o) {
    return { id: ++seq, kind: 'wh', sig: '', cls: '', type: '', life: '', mass: '', size: '', extra: '', pos: '', posEdited: false, ...o };
  }

  /** A partir das linhas do Probe Scanner (view model do Analyzer). */
  function fromProbe(lines) {
    const out = [];
    const sigs = [];
    lines.filter((l) => l.kind === 'probe').forEach((l) => {
      const id = l.cells[0].text;
      const cat = l.cells[2].empty ? '' : l.cells[2].text;
      const name = l.cells[3].empty ? '' : l.cells[3].text;
      if (cat === 'Wormhole') {
        sigs.push(id.slice(0, 3));
        out.push(newWh({ sig: id.slice(0, 3), note: name }));
      } else if (SITE_LETTER[cat]) {
        out.push({ id: ++seq, kind: 'site', letter: SITE_LETTER[cat], sig: id, name, extra: '', pos: '', posEdited: false });
      }
    });
    if (sigs.length) recentSigs = sigs;
    return out;
  }

  /** A partir de um Show Info de wormhole já lido por WH.parse. */
  function fromShowInfo(r) {
    if (!r || (!r.isShowInfo && !r.type)) return [];
    const bc = WH.bookmarkClass(r);
    const it = newWh({
      sig: recentSigs.length === 1 ? recentSigs[0] : '',
      cls: bc.code, clsOptions: bc.exact ? null : bc.options,
      type: r.type === 'K162' ? 'K' : '', // S/W só o jogador sabe; em branco até ele escolher
      life: r.life ? WH.LIFE[r.life].tag : '',
      mass: r.mass ? WH.MASS[r.mass].tag : '',
      size: r.size ? WH.SIZE[r.size].tag : '',
      note: r.type ? `Wormhole ${r.type}` : '',
    });
    return [it];
  }

  function set(list) { items = list; renderAll(); }
  function add(kind) {
    items.push(kind === 'home' ? newWh({ cls: 'HOME' }) : newWh({}));
    renderAll();
  }

  /* ---------- UI ---------- */
  const seg = (field, values, cur, labelOf) => `<span class="seg fs-seg" data-field="${field}">${values.map((v) =>
    `<button type="button" data-v="${esc(v)}" class="${v === cur ? 'on' : ''}" title="${esc(v ? I18N.t(TAG_HELP[v]) : tr('none', 'nenhum'))}">${esc(labelOf ? labelOf(v) : v || '–')}</button>`).join('')}</span>`;

  function rowHtml(it) {
    const pos = posOf(it);
    const head = `<div class="fs-out"><code class="fs-text">${esc(text(it))}</code>
      <button type="button" class="primary fs-copy" data-act="copy">${tr('Copy', 'Copiar')}</button>
      <button type="button" class="ghost icon-btn fs-del" data-act="del" aria-label="${tr('Remove', 'Remover')}">✕</button></div>`;
    const posIn = `<label class="fs-f"><span>#</span><input data-field="pos" value="${esc(pos)}" size="4" spellcheck="false" title="${tr('Chain position', 'Posição na corrente')}"></label>`;
    const extraIn = `<label class="fs-f fs-extra"><span>+</span><input data-field="extra" value="${esc(it.extra)}" spellcheck="false" placeholder="${tr('extra notes…', 'infos extras…')}"></label>`;
    if (it.kind === 'site') {
      return `<div class="fs-item lvl-info" data-id="${it.id}">${head}<div class="fs-ctl">
        ${seg('letter', ['D', 'R', 'G', 'C'], it.letter)}${posIn}
        <label class="fs-f"><span>SIG</span><input data-field="sig" value="${esc(it.sig)}" size="7" spellcheck="false"></label>
        <label class="fs-f fs-name"><span>${tr('Name', 'Nome')}</span><input data-field="name" value="${esc(it.name)}" spellcheck="false"></label>
        ${extraIn}</div></div>`;
    }
    const ambiguous = !it.cls && it.clsOptions;
    const clsSel = `<label class="fs-f${!it.cls ? ' need' : ''}"><span>${tr('Dest.', 'Dest.')}</span><select data-field="cls">
      <option value="">${ambiguous ? it.clsOptions.join('/') + '?' : '?'}</option>
      ${CLASSES.map((c) => `<option${c === it.cls ? ' selected' : ''}>${c}</option>`).join('')}</select></label>`;
    const sigIn = `<label class="fs-f${it.sig ? '' : ' need'}"><span>SIG</span><input data-field="sig" value="${esc(it.sig)}" size="4" maxlength="7" spellcheck="false" list="fs-sigs" placeholder="ABC"></label>`;
    const tags = it.cls === 'HOME' ? '' : `${seg('type', ['', 'S', 'W', 'K'], it.type)}${seg('life', LIFE_TAGS, it.life)}${seg('mass', MASS_TAGS, it.mass)}${seg('size', SIZE_TAGS, it.size)}`;
    const note = it.note ? `<span class="fs-note">${esc(it.note)}</span>` : '';
    return `<div class="fs-item lvl-special" data-id="${it.id}">${head}<div class="fs-ctl">${posIn}${sigIn}${clsSel}${tags}${extraIn}${note}</div></div>`;
  }

  function render(box) {
    box.hidden = !enabled || !items.length;
    if (box.hidden) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="fs-head">
        <span class="label">FSIDE ${tr('bookmarks', 'bookmarks')}</span>
        <label class="fs-f fs-here" title="${tr('Chain position of the system you are in (blank = home)', 'Posição na corrente do sistema onde você está (vazio = home)')}">
          <span>${tr('You are in', 'Você está em')}</span><input data-here value="${esc(here)}" size="5" spellcheck="false" placeholder="home"></label>
        <span class="dim fs-hint">${tr('Order: Type › Life › Mass › Size · expire in 2 days · bookmark wormholes on grid, never from the probe window', 'Ordem: Tipo › Vida › Massa › Tamanho · expirar em 2 dias · bookmark de wormhole no grid, nunca pela janela de probe')}</span>
        <span class="fs-adds"><button type="button" class="ghost" data-add="wh">+ WH</button><button type="button" class="ghost" data-add="home">+ HOME</button>
        ${items.length > 1 ? `<button type="button" data-act="copyall">${tr('Copy all', 'Copiar tudo')}</button>` : ''}</span>
      </div>
      <datalist id="fs-sigs">${recentSigs.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>
      <div class="fs-list">${items.map(rowHtml).join('')}</div>`;
  }

  function renderAll() { containers.forEach((c) => { if (c.isConnected) render(c); }); }
  function refreshTexts(box) {
    box.querySelectorAll('.fs-item').forEach((row) => {
      const it = items.find((x) => x.id === +row.dataset.id);
      if (!it) return;
      row.querySelector('.fs-text').textContent = text(it);
      const p = row.querySelector('[data-field="pos"]');
      if (p && document.activeElement !== p) p.value = posOf(it);
    });
  }

  async function copy(str, btn) {
    try {
      await navigator.clipboard.writeText(str);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = str; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e2) { /* ignora */ }
      ta.remove();
    }
    if (btn) { const old = btn.textContent; btn.textContent = '✓'; btn.classList.add('done'); setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1200); }
  }

  function mount(box) {
    containers.push(box);
    box.addEventListener('input', (e) => {
      const tgt = e.target;
      if (tgt.matches('[data-here]')) {
        here = tgt.value.trim().toUpperCase();
        try { localStorage.setItem(POS_KEY, here); } catch (er) { /* ignora */ }
        containers.forEach((c) => { if (c !== box) render(c); else refreshTexts(c); });
        return;
      }
      const row = tgt.closest('.fs-item');
      const it = row && items.find((x) => x.id === +row.dataset.id);
      if (!it || !tgt.dataset.field) return;
      const f = tgt.dataset.field;
      if (f === 'pos') { it.pos = tgt.value.trim().toUpperCase(); it.posEdited = !!it.pos; }
      else if (f === 'sig' && it.kind === 'wh') it.sig = tgt.value.trim().toUpperCase();
      else it[f] = tgt.value;
      if (f === 'cls') { renderAll(); return; } // muda tags/numeração
      refreshTexts(box);
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.add) { add(b.dataset.add); return; }
      if (b.dataset.act === 'copyall') { copy(items.map(text).join('\n'), b); return; }
      const row = b.closest('.fs-item');
      const it = row && items.find((x) => x.id === +row.dataset.id);
      if (!it) return;
      if (b.dataset.act === 'copy') { copy(text(it), b); return; }
      if (b.dataset.act === 'del') { items = items.filter((x) => x !== it); renderAll(); return; }
      const sg = b.closest('.fs-seg');
      if (sg) {
        const f = sg.dataset.field;
        it[f] = it[f] === b.dataset.v && f !== 'letter' ? '' : b.dataset.v;
        sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === it[f]));
        refreshTexts(box);
      }
    });
  }

  function setEnabled(v) {
    enabled = !!v;
    try { localStorage.setItem(ON_KEY, enabled ? '1' : '0'); } catch (e) { /* ignora */ }
    renderAll();
  }

  return { fromProbe, fromShowInfo, set, mount, render: renderAll, setEnabled, text, get enabled() { return enabled; }, get items() { return items; } };
})();
