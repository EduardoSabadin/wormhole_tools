'use strict';
(() => {
  const { ui, tr } = I18N;
  const EXAMPLES = {
    probe: [
      'AYP-760\tCosmic Signature\tData Site\tUnsecured Frontier Database\t100.0%\t16.60 AU',
      'QWE-112\tCosmic Signature\tWormhole\tUnstable Wormhole\t100.0%\t4.12 AU',
      'KLM-904\tCosmic Signature\tRelic Site\t\t54.3%\t9.80 AU',
      'ZZT-331\tCosmic Signature\tGas Site\tVast Frontier Reservoir\t100.0%\t2.05 AU',
      'BNM-020\tCosmic Signature\t\t\t12.1%\t22.40 AU',
      'ROP-555\tCosmic Anomaly\tCombat Site\tFrontier Barracks\t100.0%\t7.31 AU',
    ].join('\n'),
    dscan: [
      '22456\tSabre\tSabre\t2,150 km',
      '30028\tCombat Scanner Probe I\tCombat Scanner Probe I\t5.2 AU',
      '12200\tMobile Large Warp Disruptor I\tMobile Large Warp Disruptor I\t1,900 km',
      '32880\tVenture\tVenture\t-',
      '35832\tAstrahus\tAstrahus\t3.1 AU',
      '29984\tTengu\tTengu\t12.0 AU',
    ].join('\n'),
    wh: WHView.EXAMPLE,
  };

  const $ = (id) => document.getElementById(id);
  let currentText = '';
  let currentId = null;
  let mode = 'auto';

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ---------- Nave do jogador ---------- */
  const SHIP_KEY = 'eveTranslator.ship';
  const shipInput = $('myship');
  $('shiplist').innerHTML = SHIPS.shipNames().map((n) => `<option value="${n}">`).join('');
  try { shipInput.value = localStorage.getItem(SHIP_KEY) || ''; } catch (e) { /* ignora */ }
  const syncShip = () => shipInput.classList.toggle('bad', !!shipInput.value.trim() && !SHIPS.findShip(shipInput.value));
  let shipT;
  shipInput.addEventListener('input', () => {
    syncShip();
    try { localStorage.setItem(SHIP_KEY, shipInput.value.trim()); } catch (e) { /* ignora */ }
    clearTimeout(shipT); shipT = setTimeout(run, 250);
  });
  syncShip();

  /* ---------- Tradução ---------- */
  function run() {
    const has = !!currentText.trim();
    $('hero').hidden = has;
    $('stage').hidden = !has;
    if (!has) { Renderer.clear(); return; }
    const vm = Analyzer.analyze(currentText, { myShip: shipInput.value, live: true });
    const detailed = mode === 'detail' || (mode === 'auto' && vm.lines.length <= 3);
    Renderer.render(vm, detailed);
  }

  /* ---------- FSIDE + dica de wormhole ---------- */
  function translatorExtras() {
    const has = !!currentText.trim();
    const r = has ? WH.parse(currentText) : null;
    const isWh = !!(r && r.isShowInfo);
    $('wh-hint').hidden = !isWh;
    if (isWh) $('wh-hint').innerHTML = `${KB.esc(ui('whHint'))} <button type="button" id="wh-open">${KB.esc(ui('whOpen'))}</button>`;
    if (!has) { FSIDE.set([]); return; }
    const vm = Analyzer.analyze(currentText, {});
    FSIDE.set([...FSIDE.fromProbe(vm.lines), ...(isWh ? FSIDE.fromShowInfo(r) : [])]);
  }
  $('wh-hint').addEventListener('click', (e) => {
    if (!e.target.closest('#wh-open')) return;
    const text = currentText;
    location.hash = '#wormhole';
    WHView.load(text, { replace: true });
  });

  function load(text, { save = true } = {}) {
    text = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!text) { toast(ui('noText')); return; }
    currentText = text;
    currentId = save ? SearchHistory.add(text) : (SearchHistory.list().find((i) => i.text === text) || {}).id || null;
    run();
    translatorExtras();
    renderHistory();
    const stage = $('stage');
    stage.classList.remove('flash'); void stage.offsetWidth; stage.classList.add('flash');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Colar: Ctrl+V em qualquer lugar ---------- */
  document.addEventListener('paste', (e) => {
    const tgt = e.target;
    if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable)) return;
    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
    e.preventDefault();
    if ($('history-modal').open) $('history-modal').close();
    if (view === 'wormhole') {
      if (!text.trim()) { toast(ui('noText')); return; }
      WHView.load(text.replace(/\r\n?/g, '\n').trim());
      return;
    }
    load(text);
  });

  $('paste-btn').onclick = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('no api');
      load(await navigator.clipboard.readText());
    } catch (e) {
      toast(ui('clipboardDenied'));
    }
  };

  $('clear').onclick = () => { currentText = ''; currentId = null; run(); translatorExtras(); renderHistory(); };

  const ex = $('examples');
  ex.onchange = () => { if (EXAMPLES[ex.value]) load(EXAMPLES[ex.value]); ex.value = ''; ex.blur(); };

  /* ---------- Modo e idioma ---------- */
  const modeButtons = document.querySelectorAll('[data-mode]');
  modeButtons.forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.mode;
      modeButtons.forEach((x) => x.classList.toggle('on', x === b));
      run();
    };
  });
  document.querySelectorAll('[data-lang]').forEach((b) => {
    b.onclick = () => { I18N.setLang(b.dataset.lang); run(); renderHistory(); refreshView(); };
  });

  /* ---------- Histórico ---------- */
  function describe(text) {
    const vm = Analyzer.analyze(text, {});
    const lines = vm.lines;
    const first = lines[0];
    const more = lines.length > 1 ? ` +${lines.length - 1}` : '';
    let label;
    if (!first) label = '—';
    else if (first.kind === 'probe') {
      const id = first.cells[0].text, cat = first.cells[2], name = first.cells[3];
      label = `${id} · ${!name.empty ? name.text : !cat.empty ? cat.text : '?'}${more}`;
    } else if (first.kind === 'dscan' && lines.every((l) => l.kind === 'dscan')) {
      label = `D-Scan · ${lines.length} ${tr(lines.length === 1 ? 'object' : 'objects', lines.length === 1 ? 'objeto' : 'objetos')}`;
    } else {
      const s = first.cells.map((c) => c.text).join('');
      label = (s.length > 48 ? s.slice(0, 47) + '…' : s) + more;
    }
    const chips = vm.summary.chips;
    const level = chips.some((c) => c.level === 'danger') ? 'danger' : chips.some((c) => c.level === 'warn') ? 'warn' : 'ok';
    return { label, level, kind: first ? first.kind : 'text' };
  }

  function ago(ts) {
    const rtf = new Intl.RelativeTimeFormat(I18N.lang === 'pt' ? 'pt-BR' : 'en', { numeric: 'auto', style: 'short' });
    const s = Math.round((ts - Date.now()) / 1000);
    const abs = Math.abs(s);
    if (abs < 60) return rtf.format(s, 'second');
    if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    return rtf.format(Math.round(s / 86400), 'day');
  }

  const esc = KB.esc;
  const KIND_ICON = { probe: '◎', dscan: '◉', text: '¶' };

  function renderHistory() {
    const items = SearchHistory.list();
    const sec = $('history');
    sec.hidden = !items.length;
    $('history-strip').innerHTML = items.slice(0, 8).map((it) => {
      const d = describe(it.text);
      return `<button class="hchip lvl-${d.level}${it.id === currentId ? ' on' : ''}" data-id="${it.id}" title="${esc(it.text.split('\n')[0])}">
        <span class="hdot"></span><span class="hlabel">${esc(d.label)}</span><span class="htime">${esc(ago(it.ts))}</span></button>`;
    }).join('');
    $('history-all').textContent = `${ui('viewAll')} (${items.length})`;
    if ($('history-modal').open) renderModal();
  }

  function renderModal() {
    const q = $('history-filter').value.trim().toLowerCase();
    const items = SearchHistory.list().filter((it) => !q || it.text.toLowerCase().includes(q));
    const list = $('history-list');
    if (!items.length) { list.innerHTML = `<li class="hempty">${esc(ui('historyEmpty'))}</li>`; return; }
    list.innerHTML = items.map((it) => {
      const d = describe(it.text);
      const n = it.text.split('\n').length;
      return `<li class="hitem lvl-${d.level}${it.id === currentId ? ' on' : ''}" data-id="${it.id}" tabindex="0">
        <span class="hicon">${KIND_ICON[d.kind] || '¶'}</span>
        <div class="hmain">
          <div class="hlabel">${esc(d.label)}</div>
          <div class="hpreview">${esc(it.text.split('\n').slice(0, 2).join('  ⏎  '))}${n > 2 ? '  …' : ''}</div>
        </div>
        <span class="htime">${esc(ago(it.ts))}</span>
        <button class="hremove ghost icon-btn" data-remove="${it.id}" aria-label="${esc(ui('remove'))}">✕</button>
      </li>`;
    }).join('');
  }

  function pick(id) {
    const it = SearchHistory.get(id);
    if (!it) return;
    if ($('history-modal').open) $('history-modal').close();
    load(it.text, { save: false });
  }

  $('history-strip').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b) pick(b.dataset.id);
  });
  $('history-all').onclick = () => { $('history-filter').value = ''; renderModal(); $('history-modal').showModal(); $('history-filter').focus(); };
  $('history-close').onclick = () => $('history-modal').close();
  $('history-modal').addEventListener('click', (e) => { if (e.target === $('history-modal')) $('history-modal').close(); });
  $('history-filter').addEventListener('input', renderModal);
  $('history-clear').onclick = () => {
    if (!confirm(ui('confirmClear'))) return;
    SearchHistory.clear();
    renderHistory();
    renderModal();
  };
  $('history-list').addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove]');
    if (rm) { e.stopPropagation(); SearchHistory.remove(rm.dataset.remove); renderHistory(); renderModal(); return; }
    const li = e.target.closest('[data-id]');
    if (li) pick(li.dataset.id);
  });
  $('history-list').addEventListener('keydown', (e) => {
    const li = e.target.closest('[data-id]');
    if (li && e.key === 'Enter') pick(li.dataset.id);
  });
  setInterval(() => { if (!document.hidden) renderHistory(); }, 60000);

  /* ---------- Wiki: quando uma busca ao vivo termina, redesenha ---------- */
  let wikiT;
  WikiKB.onUpdate = () => { clearTimeout(wikiT); wikiT = setTimeout(() => { run(); renderHistory(); }, 150); };
  TypesKB.onUpdate = WikiKB.onUpdate; // idem para tipos consultados na ESI

  /* ---------- Abas (Tradutor / Wormhole) ---------- */
  let view = 'translate';
  function refreshView() {
    if (view === 'wormhole') WHView.run({ save: false }); else translatorExtras();
  }
  function setView() {
    const v = location.hash === '#wormhole' ? 'wormhole' : 'translate';
    const changed = v !== view;
    view = v;
    $('view-translate').hidden = v !== 'translate';
    $('view-wormhole').hidden = v !== 'wormhole';
    document.querySelector('.tb-translate').hidden = v !== 'translate';
    document.querySelectorAll('[data-view]').forEach((a) => a.classList.toggle('on', a.dataset.view === v));
    document.title = v === 'wormhole' ? 'Wormhole · Wormhole Tools' : 'Translator · Wormhole Tools';
    if (changed) refreshView();
    if (v === 'translate') Renderer.relayout();
  }
  window.addEventListener('hashchange', setView);
  document.addEventListener('keydown', (e) => { if (view === 'wormhole' && !$('history-modal').open) WHView.onKey(e); });

  const fsBtn = $('fside-toggle');
  const syncFs = () => fsBtn.classList.toggle('on', FSIDE.enabled);
  fsBtn.onclick = () => { FSIDE.setEnabled(!FSIDE.enabled); syncFs(); };
  syncFs();
  FSIDE.mount($('fside-t'));
  FSIDE.mount($('fside-w'));

  /* ---------- Início ---------- */
  I18N.applyUI();
  WHView.init();
  // Reabre a última busca, se houver
  const last = SearchHistory.list()[0];
  if (last) load(last.text, { save: false }); else run();
  renderHistory();
  setView();
})();
