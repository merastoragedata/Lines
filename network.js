/* Page for network-model.js: diagram, trip/restore, loading entry, ranking. */
(function () {
  'use strict';
  const M = window.NetModel, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
  const KEY = 'karjatLoading_v1'; // readings stay in this browser only
  let calm = !Lines.moving();
  addEventListener('lines:look', () => { calm = !Lines.moving(); wake(); });
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const f0 = n => Math.abs(Math.round(n)).toLocaleString('en-IN');

  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* unreadable: start empty */ }
  const st = { out: new Set(saved.open || []), groups: new Set(), view: 'sch', kv: 'all', depth: 1, read: saved.read || {}, open: saved.open || [], set: saved.set || {}, when: saved.when || '' };
  let prep, sim;
  const readCount = () => Object.keys(st.read).length + st.open.length, tripped = () => [...st.out].filter(id => !st.open.includes(id)), asRead = () => !tripped().length && st.open.every(id => st.out.has(id)), full = () => readCount() === M.KARJAT.length;

  // ---------- geometry
  const geo = {};
  M.BUSES.forEach(b => { // Chandrapur side is squeezed so the Karjat area keeps its scale
    const lon = b.lon > 76.6 ? 76.6 + (b.lon - 76.6) * 0.3 : b.lon;
    const twin = M.BUSES.some(o => o !== b && o.lat === b.lat && o.lon === b.lon);
    geo[b.id] = [60 + (lon - 72.9) * 335, 40 + (19.7 - b.lat) * 375 + (twin ? (b.kv === 400 ? -17 : 17) : 0)];
  });
  const pos = {}; M.BUSES.forEach(b => { pos[b.id] = [b.x, b.y]; });
  const goal = b => st.view === 'sch' ? [b.x, b.y] : geo[b.id];

  const svg = $('#net'), gL = el('g', {}, svg), gB = el('g', {}, svg), gT = el('g', { 'pointer-events': 'none' }, svg), gX = el('g', {}, svg);
  const LN = {}, BS = {};
  const shown = l => !l.group || st.groups.has(l.group);
  const replaced = l => l.replacedBy && st.groups.has(l.replacedBy);

  M.LINES.forEach(l => {
    const g = el('g', { class: 'ln v' + l.kv + (l.kind === 'ict' ? ' ict' : '') }, gL);
    const o = { l, g, base: el('path', { class: 'base' }, g), flow: el('path', { class: 'flow' }, g), hit: el('path', { class: 'hit' }, g), mw: 0, to: 0, off: 0 };
    if (l.karjat && l.kind === 'ict') { o.sym = el('g', { class: 'xf' }); g.insertBefore(o.sym, o.hit); for (const cy of [-7, 7]) el('circle', { r: 11, cy }, o.sym); }
    if (l.karjat) o.txt = el('text', { class: 'mw' }, gT);
    g.addEventListener('pointerenter', e => showTip(l, e)); g.addEventListener('pointermove', moveTip); g.addEventListener('pointerleave', hideTip);
    g.addEventListener('click', () => { if (!moved) toggle(l.id); });
    LN[l.id] = o;
  });
  M.BUSES.forEach(b => {
    const k = b.id === 'karjat4' || b.id === 'karjat2', g = el('g', { class: `bus v${b.kv}${k ? ' kar' : ''}` }, gB), w = k ? 92 : 54;
    el('rect', { x: -w / 2, y: -4.5, width: w, height: 9, rx: 2 }, g);
    const t = el('text', { y: b.id === 'karjat2' ? 26 : -11 }, g); t.textContent = b.name; BS[b.id] = { b, g, t };
    if (b.kv === 220 && !k && M.BUSES.some(o => o !== b && o.lat === b.lat && o.lon === b.lon)) g.classList.add('twin');
  });

  function points(l) {
    const a = pos[l.from], b = pos[l.to], via = l.via && st.view === 'sch' ? l.via : [];
    const pts = [a, ...via, b], gap = l.kind === 'ict' ? 26 : 11, d = (l.ckt - (l.n + 1) / 2) * gap;
    if (!d) return pts;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len * d, ny = (b[0] - a[0]) / len * d;
    return pts.map(p => [p[0] + nx, p[1] + ny]);
  }
  function layout() {
    for (const id in LN) {
      const o = LN[id], p = points(o.l), d = 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
      o.base.setAttribute('d', d); o.flow.setAttribute('d', d); o.hit.setAttribute('d', d);
      const i = Math.max(0, Math.floor((p.length - 2) / 2)), a = p[i], b = p[i + 1];
      const t = o.l.n > 1 ? (o.l.ckt === 1 ? 0.4 : 0.6) : 0.5; o.mid = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      if (o.l.kind === 'ict') o.mid = [(a[0] + b[0]) / 2 + (o.l.ckt === 1 ? 32 : -32), (a[1] + b[1]) / 2];
      if (o.sym) o.sym.setAttribute('transform', `translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2})`);
      if (o.txt) { o.txt.setAttribute('x', o.mid[0]); o.txt.setAttribute('y', o.mid[1] + 4); }
    }
    M.BUSES.forEach(b => BS[b.id].g.setAttribute('transform', `translate(${pos[b.id][0]} ${pos[b.id][1]})`));
  }

  // ---------- pan and zoom
  const FIT = { sch: [10, 0, 1620, 1070], geo: [0, -70, 1640, 1050] }, KAR = { sch: [560, 20, 760, 740], geo: [440, 200, 620, 460] };
  let vb = FIT.sch.slice(), vbTo = null, moved = false; const ptr = new Map();
  // labels grow as the picture shrinks, so they stay readable
  const setVb = () => { svg.setAttribute('viewBox', vb.join(' ')); const s = Math.min(svg.clientWidth / vb[2], svg.clientHeight / vb[3]); svg.style.setProperty('--lab', Math.min(1.4, Math.max(1, 0.78 / (s || 1))).toFixed(2)); };
  addEventListener('resize', () => setVb());
  function look(v) { vbTo = v.slice(); if (calm) { vb = vbTo; vbTo = null; setVb(); } wake(); }
  function zoom(f, cx, cy) {
    const w = Math.min(3200, Math.max(220, vb[2] * f)), k = w / vb[2]; vbTo = null;
    vb = [cx - (cx - vb[0]) * k, cy - (cy - vb[1]) * k, w, vb[3] * k]; setVb();
  }
  const at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.13 : 0.885, ...at(e)); }, { passive: false });
  svg.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = false; });
  addEventListener('pointermove', e => {
    const q = ptr.get(e.pointerId); if (!q) return;
    const dx = e.clientX - q[0], dy = e.clientY - q[1];
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; vbTo = null; svg.classList.add('drag'); hideTip();
    const s = 1 / svg.getScreenCTM().a;
    if (ptr.size === 2) {
      const other = [...ptr].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(q[0] - other[0], q[1] - other[1]), d1 = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
      zoom(d0 / (d1 || 1), ...at({ clientX: (e.clientX + other[0]) / 2, clientY: (e.clientY + other[1]) / 2 }));
    } else { vb[0] -= dx * s; vb[1] -= dy * s; setVb(); }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => { ptr.delete(e.pointerId); if (!ptr.size) svg.classList.remove('drag'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // ---------- animation loop
  let last = 0, running = false;
  function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(t) {
    const dt = Math.min(60, t - last) / 1000; last = t; const e = calm ? 1 : 1 - Math.exp(-dt * 5); let busy = false, shift = false;
    M.BUSES.forEach(b => { const g = goal(b), p = pos[b.id]; if (Math.abs(g[0] - p[0]) + Math.abs(g[1] - p[1]) > 0.3) { p[0] += (g[0] - p[0]) * e; p[1] += (g[1] - p[1]) * e; shift = true; } });
    if (shift) layout();
    if (vbTo) { let d = 0; vb = vb.map((v, i) => { d += Math.abs(vbTo[i] - v); return v + (vbTo[i] - v) * e; }); if (d < 0.5) vbTo = null; setVb(); }
    for (const id in LN) {
      const o = LN[id];
      if (Math.abs(o.to - o.mw) > 0.3) { o.mw += (o.to - o.mw) * e; busy = true; label(o); }
      if (!calm && Math.abs(o.mw) > 1) { o.off -= Math.sign(o.mw) * (10 + Math.min(110, Math.abs(o.mw) / o.cap * 110)) * dt; o.flow.setAttribute('stroke-dashoffset', o.off.toFixed(1)); }
    }
    if ((calm && !busy && !shift && !vbTo) || document.hidden) { running = false; return; }
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  function label(o) { if (o.txt) o.txt.textContent = o.g.classList.contains('out') ? (st.open.includes(o.l.id) ? 'OUT' : 'TRIPPED') : f0(o.mw); }

  // ---------- study
  function calibrate() { prep = M.prepare(st.read, st.open); }
  const cls = p => p > 100 ? 'ov' : p >= 70 ? 'wa' : 'ok';
  const pct = (id, mw) => M.loading(M.byId[id], mw, st.set);
  function confidence(id) {
    const r = sim.res[id], l = M.byId[id]; if (r.after === undefined) return '';
    return l.karjat && !l.group && full() && !st.open.includes(id) && !st.groups.size && (r.hi - r.lo) / M.rating(l, st.set) < 0.12 ? 'Likely' : 'Guessing';
  }
  function update() {
    // a tripped element that is no longer part of the network cannot stay on the list
    [...st.out].forEach(id => { const l = M.byId[id]; if (!shown(l) || replaced(l)) st.out.delete(id); });
    sim = M.scenario(prep, [...st.groups], [...st.out]);
    const dark = new Set(sim.dark);
    for (const id in LN) {
      const o = LN[id], l = o.l, r = sim.res[id], out = st.out.has(id), plan = !shown(l); o.cap = M.rating(l, st.set);
      const p = r.after === undefined ? 0 : pct(id, r.after), fade = st.kv !== 'all' && l.kind !== 'ict' && String(l.kv) !== st.kv;
      o.g.setAttribute('class', ['ln', 'v' + l.kv, l.kind === 'ict' && 'ict', out && 'out', plan && 'plan', replaced(l) && 'gone', fade && 'fade', !out && !plan && cls(p), !out && Math.abs(r.after || 0) < 1 && 'dead'].filter(Boolean).join(' '));
      o.to = r.after || 0; if (o.txt) { o.txt.style.display = plan || replaced(l) || fade ? 'none' : ''; } label(o);
    }
    M.BUSES.forEach(b => { const c = BS[b.id].g.classList; c.toggle('dark', dark.has(b.id)); c.toggle('plan', b.planned && !st.groups.has(b.id)); c.toggle('fade', st.kv !== 'all' && String(b.kv) !== st.kv); });
    const s = $('#source');
    s.className = 'mx-src' + (full() ? '' : ' warn');
    const say = full() ? `Karjat readings of ${Lines.esc(st.when || 'an unknown time')}. They hold for that moment only, not as usual loading. Far-end flows are estimates.`
      : readCount() ? `Using ${readCount()} of ${M.KARJAT.length} Karjat readings. The rest are made-up example values.`
        : 'Example loading, not real. Enter Karjat readings under Loading before you trust any number here.';
    s.innerHTML = Lines.icon(full() ? 'check' : 'alert') + `<span>${say}</span>`;
    outPanel(); rankPanel(); wake();
  }
  function toggle(id) {
    const l = M.byId[id]; if (!shown(l)) { flash(`${l.name} is ${M.GROUPS.find(g => g.id === l.group).open ? 'generally open. Close it under "Normally open".' : 'not charged yet. Switch it on under "Not charged yet".'}`); tab('out'); return; }
    if (st.out.has(id)) st.out.delete(id); else { st.out.add(id); spark(id); }
    update();
  }
  function spark(id) {
    const [x, y] = LN[id].mid, g = el('g', { transform: `translate(${x} ${y})` }, gX);
    if (calm) { g.remove(); return; }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, r = 20 + (i % 3) * 12, p = el('path', { class: 'zap', d: `M0 0L${Math.cos(a + 0.3) * r * 0.5} ${Math.sin(a + 0.3) * r * 0.5}L${Math.cos(a) * r} ${Math.sin(a) * r}` }, g);
      p.animate([{ opacity: 1, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.3)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.8)' }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
    }
    setTimeout(() => g.remove(), 700);
  }

  // ---------- tooltip
  const tip = $('#tip');
  const dirText = (l, mw) => { const a = M.BUSES[M.busIx[l.from]], b = M.BUSES[M.busIx[l.to]]; return l.kind === 'ict' ? (mw >= 0 ? '400 → 220 kV' : '220 → 400 kV') : `${(mw >= 0 ? a : b).name} → ${(mw >= 0 ? b : a).name}`; };
  const SRC = { both: 'Diagram and map agree', diagram: 'Your diagram only', map: 'Power map only', sldc: 'SLDC screen', sheet: '220 kV sheet of 31.07.2024', equiv: 'Simplified, not a surveyed element' };
  function showTip(l, e) {
    const r = sim.res[l.id], lines = [];
    if (!shown(l)) lines.push(M.GROUPS.find(g => g.id === l.group).open ? 'Generally open' : 'Not charged yet');
    else if (st.out.has(l.id) && st.open.includes(l.id)) lines.push('Was out of service at the reading. Tap to close it.');
    else if (st.out.has(l.id)) lines.push('Tripped. Tap to restore.');
    else {
      lines.push(`${f0(r.after)} MW, ${Math.round(pct(l.id, r.after))} % loaded`, dirText(l, r.after));
      if (l.kind === 'line' && Math.abs(r.after) > M.COND[l.cond].sil) lines.push('Above surge impedance loading: pulls voltage down');
    }
    if (l.kind === 'line') lines.push(`${l.km} km (${l.kmSrc}), ${M.COND[l.cond].label}`);
    lines.push(SRC[l.src]); if (l.note) lines.push(l.note);
    tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: l.name }), ...lines.map(x => Object.assign(document.createElement('span'), { textContent: x, style: 'display:block' })));
    tip.hidden = false; moveTip(e);
  }
  function moveTip(e) { const r = $('.stage').getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(r.width - w - 6, e.clientX - r.left + 14)) + 'px'; tip.style.top = Math.max(6, Math.min(r.height - h - 6, e.clientY - r.top + 14)) + 'px'; }
  function hideTip() { tip.hidden = true; }

  // ---------- panels (all text comes from network-model.js or numbers)
  let msg = '';
  function flash(t) { msg = t; outPanel(); msg = ''; }
  const short = id => M.byId[id].name.replace(/^\d+ kV /, '');
  function rowHtml(id) {
    const r = sim.res[id], l = M.byId[id], out = st.out.has(id), p = out ? 0 : pct(id, r.after), b = r.before === undefined ? null : pct(id, r.before);
    const range = !out && Math.round(r.hi - r.lo) > 5 ? `, range ${Math.round(Math.min(Math.abs(r.lo), Math.abs(r.hi)))} to ${Math.round(Math.max(Math.abs(r.lo), Math.abs(r.hi)))}` : '';
    const crosses = !out && r.lo < 0 && r.hi > 0, rev = !out && r.before !== undefined && Math.abs(r.before) > 5 && Math.abs(r.after) > 5 && r.before * r.after < 0;
    return `<button class="el" data-trip="${id}" aria-pressed="${out}"><span class="t"><span class="nm">${short(id)}</span><span class="v ${out ? 'ov' : cls(p)}">${out ? (st.open.includes(id) ? 'OUT' : 'TRIPPED') : f0(r.after) + ' MW · ' + Math.round(p) + ' %'}</span></span>
      <span class="meter ${cls(p)}" style="display:block"><i style="width:${Math.min(100, p)}%"></i>${b === null ? '' : `<u style="left:${Math.min(99, b)}%"></u>`}</span>
      <small>${out ? (st.open.includes(id) ? 'Out of service at the reading. Tap to see it closed' : 'Tap to restore') : `${dirText(l, r.after)}${!asRead() || st.groups.size ? (r.before === undefined ? '' : `, was ${f0(r.before)} MW`) : ''}${crosses ? ', direction uncertain' : range}${rev ? ', direction reversed' : ''} [${confidence(id)}]`}</small></button>`;
  }
  function outPanel() {
    const act = M.inService([...st.groups], []).filter(l => l.karjat).map(l => l.id);
    const live = act.filter(id => !st.out.has(id)), over = live.filter(id => pct(id, sim.res[id].after) > 100), near = live.filter(id => { const p = pct(id, sim.res[id].after); return p >= 70 && p <= 100; });
    const far = M.LINES.filter(l => !l.karjat && l.src !== 'equiv' && sim.res[l.id].after !== undefined && pct(l.id, sim.res[l.id].after) > 100);
    const moved = tripped().length ? live.map(id => ({ id, d: Math.abs(sim.res[id].after) - Math.abs(sim.res[id].before || 0) })).sort((a, b) => b.d - a.d)[0] : null;
    const darkN = sim.dark.map(id => M.BUSES[M.busIx[id]].name);
    let k = 'ok', h, t;
    if (darkN.length) { k = 'ov'; h = `${darkN.join(', ')} loses supply`; t = `About ${f0(sim.lost)} MW of assumed load is cut off.`; }
    else if (over.length) { k = 'ov'; h = `${over.length} Karjat element${over.length > 1 ? 's' : ''} overloaded`; t = over.map(short).join(', '); }
    else if (near.length) { k = 'wa'; h = 'Within rating, but tight'; t = near.map(short).join(', ') + ' above 70 %.'; }
    else { h = !asRead() ? 'No Karjat element overloads' : st.open.length ? 'As at the reading' : 'All elements in service'; t = !asRead() ? 'Remaining elements stay under 70 %.' : 'Trip something to see the shift.'; }
    if (moved && moved.d > 1) t += ` Biggest pick-up: ${short(moved.id)}, +${f0(moved.d)} MW.`;
    if (far.length) t += ` Beyond Karjat, ${far.length} line${far.length > 1 ? 's' : ''} may also exceed rating [Guessing].`;
    const P = [['Girawali 1', ['karjat4-girawali4-1']], ['Both Girawali', ['karjat4-girawali4-1', 'karjat4-girawali4-2']], ['Both Lonikand', ['karjat4-lonikand2-1', 'karjat4-lonikand2-2']], ['ICT 1', ['ict-karjat4-1']], ['Both ICTs', ['ict-karjat4-1', 'ict-karjat4-2']], ['Both Jeur', ['karjat2-jeur-1', 'karjat2-jeur-2']]]
      .filter(([, ids]) => ids.every(id => act.includes(id) && !st.open.includes(id)));
    const focus = document.activeElement && document.activeElement.dataset, keep = focus && (focus.trip ? `[data-trip="${focus.trip}"]` : focus.group ? `[data-group="${focus.group}"]` : '');
    const other = tripped().filter(id => !M.byId[id].karjat);
    $('#p-out').innerHTML = `${msg ? `<p class="bal" role="status">${msg}</p>` : ''}<div class="verdict ${k}" aria-live="polite"><b>${h}</b><span>${t}</span></div>
      <div class="chips">${P.map(([n, ids]) => `<button class="btn sm ${ids.length === tripped().length && ids.every(i => st.out.has(i)) ? 'on' : ''}" data-set="${ids.join(',')}">${n}</button>`).join('')}${asRead() ? '' : '<button class="btn sm pri" data-clear>Back to the reading</button>'}</div>
      ${other.length ? `<h2>Tripped elsewhere</h2>${other.map(id => `<button class="el" data-trip="${id}"><span class="t"><span class="nm">${short(id)}</span><span class="v ov">TRIPPED</span></span><small>Tap to restore</small></button>`).join('')}` : ''}
      <h2>Karjat elements</h2><p>Bar is loading now. The upright mark is before the trip.</p>${act.map(rowHtml).join('')}
      ${[['Not charged yet', false], ['Normally open', true]].map(([h, o]) => `<h2>${h}</h2>${M.GROUPS.filter(g => !!g.open === o).map(g => `<label class="sw"><input type="checkbox" data-group="${g.id}" ${st.groups.has(g.id) ? 'checked' : ''}><span>${g.name}<small>${g.note}</small></span></label>`).join('')}`).join('')}`;
    if (keep) { const e = $('#p-out ' + keep); if (e) e.focus({ preventScroll: true }); }
  }
  $('#p-out').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.trip) toggle(b.dataset.trip);
    else if (b.dataset.set) apply(b.dataset.set.split(','));
    else if ('clear' in b.dataset) { st.out = new Set(st.open); update(); }
  });
  $('#p-out').addEventListener('change', e => { const g = e.target.dataset.group; if (!g) return; if (e.target.checked) st.groups.add(g); else st.groups.delete(g); update(); });
  for (const n of ['pointerover', 'pointerout']) $('#p-out').addEventListener(n, e => { const b = e.target.closest('[data-trip]'); if (b) LN[b.dataset.trip].g.classList.toggle('hot', n === 'pointerover'); });
  function apply(ids) { st.out = new Set([...st.open, ...ids]); ids.forEach(spark); update(); look(KAR[st.view]); }

  function loadPanel() {
    const f = id => {
      const l = M.byId[id], v = st.read[id], ictL = l.kind === 'ict', has = v !== undefined, off = st.open.includes(id);
      // model sign: + leaves Karjat (lines) or 400 -> 220 (ICT). Most 400 kV readings are imports, 220 kV exports.
      const fwd = has ? v >= 0 : ictL || l.kv === 220 || l.to === 'lonikand2';
      return `<div class="fld"><label for="r-${id}">${short(id)}</label><input type="number" id="r-${id}" data-id="${id}" min="0" step="any" inputmode="decimal" placeholder="MW" value="${has ? Math.abs(v) : ''}" ${off ? 'disabled' : ''}>
        <select id="d-${id}" aria-label="Direction, ${short(id)}"><option value="1" ${fwd && !off ? 'selected' : ''}>${ictL ? '400 → 220' : 'from Karjat'}</option><option value="-1" ${fwd || off ? '' : 'selected'}>${ictL ? '220 → 400' : 'into Karjat'}</option><option value="0" ${off ? 'selected' : ''}>out of service</option></select></div>`;
    };
    const s = (k, n, d) => `<div class="fld two"><label for="s-${k}">${n}</label><input type="number" id="s-${k}" data-set="${k}" min="0" step="any" value="${st.set[k] || ''}" placeholder="${d}"></div>`;
    $('#p-load').innerHTML = `<h2>Karjat readings</h2><p>One moment only: take every reading at the same time. They are saved in this browser and never uploaded.</p>
      <div class="acts" style="margin:0 0 10px"><button class="btn sm" id="openFile">Open a reading file</button><button class="btn sm" id="saveFile" ${readCount() ? '' : 'disabled'}>Save as a file</button><input type="file" id="file" accept=".json,application/json" hidden></div>
      <div class="fld two"><label for="when">Time of reading</label><input type="text" id="when" value="${Lines.esc(st.when)}" placeholder="now"></div>
      ${M.KARJAT.map(f).join('')}<div id="bal" class="bal" role="status"></div>
      <h2>Voltage and ratings</h2><p>Leave blank to use the typical value shown.</p>
      ${s('v400', '400 kV bus voltage (kV)', 400)}${s('v220', '220 kV bus voltage (kV)', 220)}${s('pf', 'Power factor', 0.98)}${s('l400', '400 kV line rating (MVA)', 874)}${s('l220', '220 kV line rating (MVA)', 213)}${s('ict', 'ICT rating (MVA)', 501)}
      <div class="acts"><button class="btn pri" id="save">Use these readings</button><button class="btn" id="wipe">Clear readings</button></div>`;
    balance();
  }
  function formRead() {
    const r = {}; $('#p-load').querySelectorAll('[data-id]').forEach(i => { const v = parseFloat(i.value); if ($('#d-' + CSS.escape(i.dataset.id)).value === '0') return; if (i.value !== '' && Number.isFinite(v)) r[i.dataset.id] = Math.abs(v) * +$('#d-' + CSS.escape(i.dataset.id)).value; }); return r;
  }
  const formOpen = () => M.KARJAT.filter(id => $('#d-' + CSS.escape(id)).value === '0');
  function balance() {
    M.KARJAT.forEach(id => { $('#r-' + CSS.escape(id)).disabled = $('#d-' + CSS.escape(id)).value === '0'; });
    const r = formRead(), s = p => M.KARJAT.filter(p), b = $('#bal'), l = id => M.byId[id];
    const n4 = s(id => l(id).kv === 400 && l(id).kind === 'line'), nT = s(id => l(id).kind === 'ict'), n2 = s(id => l(id).kv === 220);
    formOpen().forEach(id => { r[id] = 0; });
    const all = a => a.every(id => r[id] !== undefined), sum = a => a.reduce((t, id) => t + r[id], 0);
    if (!all([...n4, ...nT, ...n2])) { b.textContent = `${Object.keys(r).length} of ${M.KARJAT.length} entered. The balance check runs once all are in.`; b.className = 'bal'; return; }
    const e4 = sum(n4) + sum(nT), e2 = sum(n2) - sum(nT), bad = Math.max(Math.abs(e4), Math.abs(e2)) > 25;
    b.textContent = bad ? `Readings do not balance: 400 kV bus off by ${f0(e4)} MW, 220 kV bus off by ${f0(e2)} MW. Check a direction or a value.` : `Balanced: 400 kV bus within ${f0(e4)} MW, 220 kV bus within ${f0(e2)} MW.`;
    b.className = 'bal ' + (bad ? 'wa' : 'ok');
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify({ read: st.read, open: st.open, set: st.set, when: st.when })); return true; } catch (e) { return false; } }
  $('#p-load').addEventListener('input', e => { if (e.target.id !== 'file' && e.target.id !== 'when') { if (e.target.dataset.id && $('#when').value === st.when) $('#when').value = ''; balance(); } }); // a changed value is a new reading, so the old time goes
  // a reading file holds real loading: it is opened from the user's own disk and never sent anywhere
  $('#p-load').addEventListener('change', async e => {
    if (e.target.id !== 'file' || !e.target.files[0]) return;
    try {
      const j = JSON.parse(await e.target.files[0].text()), ok = M.KARJAT, num = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => Number.isFinite(v)));
      if (j.kind !== 'karjat-reading') throw 0;
      const read = num(j.read); st.open = ok.filter(id => (j.open || []).includes(id)); st.read = Object.fromEntries(Object.entries(read).filter(([id]) => ok.includes(id) && !st.open.includes(id)));
      st.set = Object.fromEntries(Object.entries(num(j.set)).filter(([k, v]) => ['v400', 'v220', 'pf', 'l400', 'l220', 'ict'].includes(k) && v > 0)); st.when = String(j.when || '').slice(0, 60); st.out = new Set(st.open);
      store(); calibrate(); loadPanel(); update(); Lines.toast(`Reading of ${st.when || 'an unknown time'} is in use.`);
    } catch (x) { $('#bal').textContent = 'This is not a Karjat reading file.'; $('#bal').className = 'bal ov'; }
  });
  $('#p-load').addEventListener('click', e => {
    if (e.target.id === 'openFile') $('#file').click();
    if (e.target.id === 'saveFile') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'karjat-reading', when: st.when, read: st.read, open: st.open, set: st.set }, null, 1)], { type: 'application/json' })); a.download = `karjat-reading ${(st.when || 'undated').replace(/[^\w .-]/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
    if (e.target.id === 'save') {
      const bad = [...$('#p-load').querySelectorAll('[data-set]')].find(i => i.value !== '' && !(parseFloat(i.value) > 0) || (i.dataset.set === 'pf' && parseFloat(i.value) > 1));
      if (bad) { $('#bal').textContent = 'Voltage and ratings must be above zero, and power factor no more than 1.'; $('#bal').className = 'bal ov'; bad.focus(); return; }
      st.read = formRead(); st.open = formOpen(); st.out = new Set(st.open); st.set = {}; $('#p-load').querySelectorAll('[data-set]').forEach(i => { if (i.value !== '') st.set[i.dataset.set] = parseFloat(i.value); });
      const at = $('#when').value.trim(); st.when = at || new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); const ok = store();
      calibrate(); loadPanel(); update(); tab('out'); if (!ok) flash('Readings are in use, but this browser would not save them.');
    }
    if (e.target.id === 'wipe') { st.read = {}; st.open = []; st.out = new Set(); st.set = {}; st.when = ''; try { localStorage.removeItem(KEY); } catch (x) { /* nothing stored */ } calibrate(); loadPanel(); update(); }
  });

  function rankPanel() {
    const c = M.rank(prep, [...st.groups], st.depth, st.set).slice(0, st.depth === 1 ? 20 : 15);
    $('#p-rank').innerHTML = `<div class="seg" role="group" aria-label="Outage size"><button data-depth="1" aria-pressed="${st.depth === 1}">One element</button><button data-depth="2" aria-pressed="${st.depth === 2}">Two elements</button></div>
      <p>Ranked by the highest loading left on any Karjat element${full() ? '' : ', using example loading'}. Tap a case to see it.</p>
      ${c.map(x => `<button class="el" data-case="${x.out.join(',')}"><span class="t"><span class="nm">${x.out.map(short).join(' + ')}</span><span class="v ${cls(x.worst.pc)}">${Math.round(x.worst.pc)} %</span></span>
      <small>Then highest: ${short(x.worst.id)}, ${f0(x.worst.mw)} MW${x.over > 1 ? `. ${x.over} overloaded` : ''}${x.dark.length ? `. ${x.dark.map(d => M.BUSES[M.busIx[d]].name).join(', ')} loses supply` : ''}</small></button>`).join('')}`;
  }
  $('#p-rank').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.depth) { st.depth = +b.dataset.depth; rankPanel(); $(`#p-rank [data-depth="${st.depth}"]`).focus(); } else { apply(b.dataset.case.split(',')); tab('out'); } });

  function checkPanel() {
    const uniq = s => { const seen = new Set(); return M.LINES.filter(l => l.src === s && l.kind === 'line' && !seen.has(l.from + l.to) && seen.add(l.from + l.to)); };
    const item = l => `<div class="chk">${l.name.replace(/ ckt \d| \(loop\)/g, '')}${l.n > 1 ? ` (${l.n} ckt)` : ''}${l.group ? ', not charged' : ''}${l.note ? `<span>${l.note}</span>` : ''}</div>`;
    $('#p-chk').innerHTML = `<p>Your diagrams compared with the MSETCL power map dated 25.09.2025. The SLDC screens and the 220 kV sheet of 31.07.2024 settle most differences, and the study now follows them.</p>
      <h2>Corrected from the SLDC screens</h2>${uniq('sldc').map(item).join('')}
      <h2>Corrected from the 220 kV sheet</h2>${uniq('sheet').map(item).join('')}
      <h2>On your diagram, not confirmed by the map</h2>${uniq('diagram').map(item).join('')}
      <h2>On the map, missing from your diagram</h2>${uniq('map').map(item).join('')}
      <h2>Locations moved</h2><p>These pins on the Lines portal were far from their map position. The new pins are read off the map and may be 10 to 20 km out.</p>
      ${[['Kumbhargaon', 219], ['Babhaleshwar', 150], ['Jeur Khandke', 124], ['K-IV (Koyna)', 58], ['Patoda', 44], ['Bothe', 41], ['Malinagar', 35], ['Karkambh', 24], ['Bhalwani', 24]].map(([n, k]) => `<div class="chk">${n}<span>Was about ${k} km out</span></div>`).join('')}
      <h2>Please confirm</h2><div class="chk">Pune East<span>Your pin is about 50 km west of where the map draws it. Your pin is kept.</span></div><div class="chk">Karjat – Shirsuphal length<span>Your register says 19.84 km, but the pins are 23.5 km apart.</span></div>`;
  }

  // ---------- tabs and toolbar
  const TABS = ['out', 'load', 'rank', 'chk'];
  function tab(n, focus) { TABS.forEach(t => { const b = $('#t-' + t), on = t === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#p-' + t).hidden = !on; if (on && focus) b.focus(); }); }
  TABS.forEach((t, i) => { const b = $('#t-' + t); b.onclick = () => tab(t); b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) tab(TABS[(i + d + 4) % 4], true); }; });
  const press = (ids, on) => ids.forEach(i => $('#' + i).setAttribute('aria-pressed', i === on));
  const view = v => { st.view = v; svg.classList.toggle('geo', v === 'geo'); press(['vSch', 'vGeo'], v === 'sch' ? 'vSch' : 'vGeo'); look(FIT[v]); };
  $('#vSch').onclick = () => view('sch'); $('#vGeo').onclick = () => view('geo');
  [['kAll', 'all'], ['k400', '400'], ['k220', '220']].forEach(([i, k]) => { $('#' + i).onclick = () => { st.kv = k; press(['kAll', 'k400', 'k220'], i); update(); }; });
  const mid = f => zoom(f, vb[0] + vb[2] / 2, vb[1] + vb[3] / 2);
  $('#zIn').onclick = () => mid(0.75); $('#zOut').onclick = () => mid(1.33); $('#zFit').onclick = () => look(FIT[st.view]); $('#zKar').onclick = () => look(KAR[st.view]);

  Lines.items = () => M.KARJAT.map(id => ({ ic: 'flash', label: `${st.out.has(id) ? 'Restore' : 'Trip'} ${short(id)}`, run: () => toggle(id) }));

  calibrate(); layout(); setVb(); loadPanel(); checkPanel(); update();
  // opened from a line on the Line desk: trip that line straight away
  (new URLSearchParams(location.search).get('trip') || '').split(',').forEach(id => { if (M.KARJAT.includes(id) && !st.out.has(id)) toggle(id); });
  // open on the whole network, then move in to Karjat unless the user has already started
  if (innerWidth < 700 || calm) { vb = KAR.sch.slice(); setVb(); }
  else {
    const t = setTimeout(() => look(KAR.sch), 1800), stop = () => clearTimeout(t);
    for (const n of ['pointerdown', 'wheel', 'keydown']) addEventListener(n, stop, { once: true, passive: true });
  }
})();
