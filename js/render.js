'use strict';
/*
 * Desenha cada linha colada como uma "faixa" de largura total:
 *   - detalhado: a linha em cima e os cartões numa grade embaixo (quantas colunas couberem);
 *   - compacto: a linha à esquerda e o cartão à direita.
 * As setas saem da marcação (círculo/sublinhado), descem até uma "lane" logo abaixo da linha,
 * correm até o vão à esquerda do cartão e entram nele — estilo trilha de circuito.
 */
window.Renderer = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const LANE = 6;        // distância entre lanes horizontais
  const GUT = 11;        // distância do vão até a borda do cartão
  const MIN_CARD = 290;  // largura mínima de um cartão na grade
  const COL_GAP = 30;    // vão entre colunas da grade (precisa casar com o CSS)
  let st = null;
  let animate = true;
  let renderedAt = 0;

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const svg = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  function render(vm, detailed) {
    const bandsEl = $('#bands');
    bandsEl.innerHTML = '';
    renderSummary(vm.summary);

    const bands = vm.lines.map((ln, i) => {
      const notes = detailed ? ln.notes : ln.compact ? [ln.compact] : [];
      const band = el('div', `band ${detailed ? 'detailed' : 'compact'} kind-${ln.kind}${notes.length ? '' : ' bare'}`);
      band.style.setProperty('--i', i);
      const row = el('div', 'row');
      const cellsWrap = el('div', 'cells');
      const cellEls = ln.cells.map((c) => cellsWrap.appendChild(el('span', `cell role-${c.role}${c.empty ? ' empty' : ''}`, c.text)));
      row.appendChild(cellsWrap);
      const cardsWrap = el('div', 'cards');
      band.append(row, cardsWrap);
      bandsEl.appendChild(band);

      const cards = notes.map((n, k) => {
        const card = makeCard(n);
        card.style.setProperty('--d', `${(i * 2 + k) * 55}ms`);
        const idx = n.anchors ? n.anchors.right : n.anchor;
        return { el: card, note: n, anchor: cellEls[idx] || cellEls[0] };
      });
      return { band, row, cardsWrap, cards, detailed };
    });

    st = { bands };
    animate = true;
    renderedAt = performance.now();
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayoutNow);
  }

  function makeCard(n) {
    const c = el('div', `note lvl-${n.level}${n.big ? ' big' : ''}`);
    const head = el('div', 'note-head');
    head.appendChild(el('span', 'note-tag', n.tag));
    const title = el('span', 'note-title');
    title.innerHTML = n.title;
    head.appendChild(title);
    c.appendChild(head);
    const body = el('div', 'note-body');
    body.innerHTML = n.html;
    c.appendChild(body);
    return c;
  }

  function renderSummary(sum) {
    const box = $('#summary');
    box.innerHTML = '';
    if (!sum.chips.length) { box.hidden = true; return; }
    box.hidden = false;
    const chips = el('div', 'chips');
    sum.chips.forEach((c) => chips.appendChild(el('span', `chip lvl-${c.level}`, c.label)));
    box.appendChild(chips);
    sum.alerts.forEach((a) => box.appendChild(el('div', `alert lvl-${a.level}`, a.text)));
  }

  /* ---------- Layout ---------- */
  function layout() {
    if (!st) return;
    const stage = $('#stage');
    const overlay = $('#overlay');
    stage.classList.toggle('noanim', !animate);

    // 1) Distribui os cartões (grade no detalhado, coluna única no compacto)
    st.bands.forEach((b) => {
      if (!b.cards.length) { b.cardsWrap.replaceChildren(); b.sorted = []; return; }
      if (b.detailed) {
        const w = b.cardsWrap.clientWidth || b.band.clientWidth;
        const C = Math.max(1, Math.min(b.cards.length, Math.floor((w + COL_GAP) / (MIN_CARD + COL_GAP))));
        // Ordena pela posição horizontal da âncora → setas quase sem cruzar
        const sorted = [...b.cards].sort((a, c) => a.anchor.getBoundingClientRect().left - c.anchor.getBoundingClientRect().left);
        const cols = Array.from({ length: C }, () => el('div', 'ccol'));
        sorted.forEach((c, i) => {
          const col = cols[Math.floor((i * C) / sorted.length)];
          c.inCol = col.children.length;
          col.appendChild(c.el);
        });
        b.cardsWrap.style.gridTemplateColumns = `repeat(${C}, minmax(0, 1fr))`;
        b.cardsWrap.replaceChildren(...cols);
        b.sorted = sorted;
      } else {
        b.cards.forEach((c) => (c.inCol = 0));
        b.cardsWrap.style.gridTemplateColumns = '';
        b.cardsWrap.replaceChildren(...b.cards.map((c) => c.el));
        b.sorted = b.cards;
      }
      // Espaço para as lanes logo abaixo da linha
      b.row.style.marginBottom = `${b.sorted.length * LANE + 14}px`;
    });

    // 2) Desenha marcações e setas
    overlay.innerHTML = '';
    const sRect = stage.getBoundingClientRect();
    const W = stage.scrollWidth, H = stage.scrollHeight;
    overlay.setAttribute('width', W);
    overlay.setAttribute('height', H);
    overlay.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const defs = svg('defs', {});
    ['info', 'ok', 'warn', 'danger', 'special'].forEach((lvl) => {
      const m = svg('marker', { id: `arrow-${lvl}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      m.appendChild(svg('path', { d: 'M0,0 L10,5 L0,10 L3,5 z', class: `mk lvl-${lvl}` }));
      defs.appendChild(m);
    });
    overlay.appendChild(defs);

    const marked = new Set();
    let seq = 0;
    st.bands.forEach((b) => {
      const rr = b.row.getBoundingClientRect();
      b.sorted.forEach((c, k) => {
        const g = svg('g', { class: `mark lvl-${c.note.level}` });
        g.style.setProperty('--d', `${seq++ * 55}ms`);
        const r = c.anchor.getBoundingClientRect();
        const x = r.left - sRect.left, y = r.top - sRect.top, w = r.width, h = r.height;
        const cx = x + w / 2, cy = y + h / 2;
        const isCircle = c.note.mark === 'circle';
        const rx = w / 2 + 10, ry = h / 2 + 6;

        if (!marked.has(c.anchor)) {
          marked.add(c.anchor);
          if (isCircle) {
            g.appendChild(svg('path', { d: ellipse(cx, cy, rx, ry), class: 'draw', pathLength: 1 }));
            g.appendChild(svg('path', { d: ellipse(cx, cy, rx + 4, ry + 4), class: 'orbit' }));
          } else {
            const uy = y + h + 3;
            g.appendChild(svg('path', { d: `M ${x - 2} ${uy} L ${x + w + 2} ${uy}`, class: 'draw', pathLength: 1 }));
            g.appendChild(svg('path', { d: `M ${x - 2} ${uy - 4} L ${x - 2} ${uy} M ${x + w + 2} ${uy - 4} L ${x + w + 2} ${uy}`, class: 'tick' }));
          }
        }

        const cr = c.el.getBoundingClientRect();
        const sx = cx;
        const sy = isCircle ? cy + ry : y + h + 3;
        const laneY = rr.bottom - sRect.top + 7 + k * LANE;
        const ex = cr.left - sRect.left - 1;
        const ey = cr.top - sRect.top + 17;
        const gx = ex - GUT - c.inCol * 5;
        g.appendChild(svg('circle', { cx: sx, cy: sy, r: 2.5, class: 'dot' }));
        g.appendChild(svg('path', {
          d: ortho([[sx, sy], [sx, laneY], [gx, laneY], [gx, ey], [ex, ey]]),
          class: 'draw arrow', pathLength: 1, 'marker-end': `url(#arrow-${c.note.level})`,
        }));
        overlay.appendChild(g);
        c.el.onmouseenter = () => g.classList.add('hot');
        c.el.onmouseleave = () => g.classList.remove('hot');
      });
    });
  }

  const ellipse = (cx, cy, rx, ry) => `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

  /** Caminho ortogonal com cantos arredondados. */
  function ortho(raw, r = 6) {
    const pts = raw.filter((p, i) => i === 0 || Math.abs(p[0] - raw[i - 1][0]) + Math.abs(p[1] - raw[i - 1][1]) > 0.5);
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      if (rr < 0.5) { d += ` L ${x1} ${y1}`; continue; }
      d += ` L ${x1 - ((x1 - x0) / l1) * rr} ${y1 - ((y1 - y0) / l1) * rr}`;
      d += ` Q ${x1} ${y1} ${x1 + ((x2 - x1) / l2) * rr} ${y1 + ((y2 - y1) / l2) * rr}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L ${last[0]} ${last[1]}`;
  }

  /* ---------- Re-layout (resize, fonte carregando…) ---------- */
  let t;
  const relayoutNow = () => { animate = performance.now() - renderedAt < 900; layout(); };
  const relayout = (delay = 120) => { clearTimeout(t); t = setTimeout(relayoutNow, delay); };
  window.addEventListener('resize', () => relayout());
  window.addEventListener('load', relayoutNow);
  if (document.fonts) document.fonts.addEventListener('loadingdone', relayoutNow);
  if (window.ResizeObserver) {
    let last = '';
    const target = document.getElementById('bands');
    new ResizeObserver(() => {
      const sig = `${target.offsetWidth}x${target.offsetHeight}`;
      if (sig === last) return;
      relayoutNow();
      last = `${target.offsetWidth}x${target.offsetHeight}`;
    }).observe(target);
  }

  function clear() {
    st = null;
    $('#bands').innerHTML = '';
    $('#overlay').innerHTML = '';
    $('#summary').hidden = true;
  }

  return { render, layout, clear, relayout: relayoutNow };
})();
