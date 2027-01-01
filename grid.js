/* Grid diagram page: routes the lines of grid-data.js at 45 and 90 degrees, places the labels clear of them, and lets
   the user pick a voltage, trace a substation's connections and see its shortest way to Karjat. */
(function () {
  'use strict';
  const G = window.GridData, $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg', esc = Lines.esc;
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const svg = $('#grid'), U = [66, 64], GAP = 6.5;
  const st = { view: 'K', kv: 'all', plan: true, sel: null };
  let vb = [0, 0, 100, 100], fit = vb, E = [], ND = {}, W = null;

  // Karjat readings typed on the Network & Outage page. They live in this browser only.
  const MODEL = { lonikand2: ['karjat4-lonikand2-1', 'karjat4-lonikand2-2'], girawali: ['karjat4-girawali4-1', 'karjat4-girawali4-2'], ahilyanagar: ['karjat2-sonewadi'], bhose: ['karjat2-belwandi'], shirsuphal: ['karjat2-shirsuphal'], bhigwan: ['karjat2-bhigwan'], jeur: ['karjat2-jeur-1', 'karjat2-jeur-2'] };
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('karjatLoading_v1')) || {}; } catch (e) { /* none */ }
  const reading = id => { const m = MODEL[id], r = saved.read || {}, off = saved.open || []; if (!m) return null; if (m.every(i => off.includes(i))) return 'out'; const on = m.filter(i => !off.includes(i)); return on.every(i => i in r) ? on.reduce((s, i) => s + r[i], 0) : null; };

  // ---------- geometry
  const px = (n, v) => [n[v][0] * U[0], n[v][1] * U[1]];
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const segs = p => p.slice(1).map((q, i) => [p[i], q]);
  // how many 20-unit steps of a-b run on top of x-y, not counting the last stretch into a substation
  function along(a, b, x, y, w, ends) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 20)), M = Math.hypot(x[0] - y[0], x[1] - y[1]) || 1;
    if (Math.abs((b[0] - a[0]) * (y[1] - x[1]) - (b[1] - a[1]) * (y[0] - x[0])) / (L * M || 1) > 0.35) return 0;
    let c = 0; for (let i = 0; i <= n; i++) { const q = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; if (segDist(q, x, y) < w && ends.every(e => Math.hypot(e[0] - q[0], e[1] - q[1]) > 26)) c++; } return c;
  }
  function routes(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.min(Math.abs(dx), Math.abs(dy)), sx = Math.sign(dx), sy = Math.sign(dy), r = [];
    if (m < 1 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1) { const L = Math.hypot(dx, dy), q = [-dy / L, dx / L], o = [[a, b]]; for (const k of [-55, -32, 32, 55]) o.push([a, [a[0] + dx / L * 55 + q[0] * k, a[1] + dy / L * 55 + q[1] * k], [b[0] - dx / L * 55 + q[0] * k, b[1] - dy / L * 55 + q[1] * k], b]); return o; }
    const long = Math.abs(dx) > Math.abs(dy) ? [dx - sx * m, 0] : [0, dy - sy * m];
    r.push([a, [a[0] + sx * m, a[1] + sy * m], b], [a, [a[0] + long[0], a[1] + long[1]], b]);
    for (const k of [0.15, 0.3, 0.5, 0.7, 0.85]) r.push([a, [a[0] + long[0] * k, a[1] + long[1] * k], [a[0] + long[0] * k + sx * m, a[1] + long[1] * k + sy * m], b]);
    for (const k of [0.15, 0.35, 0.65, 0.85]) r.push([a, [a[0] + sx * m * k, a[1] + sy * m * k], [a[0] + sx * m * k + long[0], a[1] + sy * m * k + long[1]], b]);
    r.push([a, [b[0], a[1]], b], [a, [a[0], b[1]], b], [a, b]);
    // step aside first, then run parallel
    for (const k of [-90, -60, -35, 35, 60, 90]) { const h = Math.abs(dx) > Math.abs(dy), u = Math.abs(k); r.push(h ? [a, [a[0] + sx * u, a[1] + k], [b[0] - sx * Math.abs(b[1] - a[1] - k), a[1] + k], b] : [a, [a[0] + k, a[1] + sy * u], [a[0] + k, b[1] - sy * Math.abs(b[0] - a[0] - k)], b]); }
    return r;
  }
  function plan(v) { // one route per pair of substations; short pairs first, each avoiding what is already drawn
    const { nodes, lines } = G.view(v), P = new Map();
    lines.forEach(l => { const k = [l.a, l.b].sort().join('~'); if (!P.has(k)) P.set(k, { a: l.a, b: l.b, lines: [] }); P.get(k).lines.push(l); });
    const pairs = [...P.values()]; pairs.forEach(p => { p.A = px(G.byId[p.a], v); p.B = px(G.byId[p.b], v); p.n = p.lines.reduce((s, l) => s + l.n, 0); p.len = Math.hypot(p.A[0] - p.B[0], p.A[1] - p.B[1]); });
    pairs.sort((a, b) => a.len - b.len);
    const cost = (r, p) => {
      let c = (r.length - 2) * 14; const S = segs(r);
      for (const [a, b] of S) { c += Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.5; const ang = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)); if (Math.abs(ang - Math.round(ang)) > 0.02) c += 55; }
      for (const n of nodes) if (n.id !== p.a && n.id !== p.b) { const q = px(n, v), d = Math.min(...S.map(s => segDist(q, ...s))), w = 17 + p.n * 3.3; if (d < w) c += 500; else if (d < w + 14) c += 60; }
      for (const o of pairs) if (o !== p && o.pts) for (const [x, y] of segs(o.pts)) for (const [a, b] of S) {
        if (cross(a, b, x, y)) c += 22;
        c += along(a, b, x, y, 9 + (p.n + o.n) * 3.3, [p.A, p.B]) * 45;
      }
      return c;
    };
    // place, then lift and re-place each one a few times now that the others are known
    for (let pass = 0; pass < 4; pass++) for (const p of pairs) { let best = null, bc = Infinity; for (const r of p.rs || (p.rs = (p.a === 'karjat' || p.b === 'karjat') && p.lines.some(l => l.kv === 400 && l.state === 'on') ? [[p.A, p.B]] : routes(p.A, p.B))) { const c = cost(r, p); if (c < bc) { bc = c; best = r; } } p.pts = best; }
    let over = []; pairs.forEach((p, i) => pairs.slice(i + 1).forEach(o => { const t = segs(p.pts).reduce((n, [a, b]) => n + segs(o.pts).reduce((m, [x, y]) => m + along(a, b, x, y, 8, [p.A, p.B]), 0), 0); if (t > 1) over.push(`${p.a}-${p.b}/${o.a}-${o.b}:${t}`); }));
    plan.over = over;
    return { nodes, pairs };
  }
  function shift(p, d) { // the same route, moved sideways by d
    if (!d) return p;
    const nrm = segs(p).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    return p.map((q, i) => { const m = nrm[i - 1] || nrm[i], n = nrm[i] || m, k = 1 + m[0] * n[0] + m[1] * n[1]; return [q[0] + (m[0] + n[0]) * d / k, q[1] + (m[1] + n[1]) * d / k]; });
  }
  const dOf = p => { let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 1; i < p.length; i++) { const a = p[i - 1], q = p[i], b = p[i + 1]; if (!b) { d += `L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; break; } const la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), r = Math.min(12, la / 2, lb / 2); d += `L${(q[0] + (a[0] - q[0]) * r / la).toFixed(1)} ${(q[1] + (a[1] - q[1]) * r / la).toFixed(1)}Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${(q[0] + (b[0] - q[0]) * r / lb).toFixed(1)} ${(q[1] + (b[1] - q[1]) * r / lb).toFixed(1)}`; } return d; };
  function midOf(p, f = 0.5) { const S = segs(p), L = S.map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1])); let t = L.reduce((s, x) => s + x, 0) * f; for (let i = 0; i < S.length; i++) { if (t <= L[i]) { const [a, b] = S[i], k = t / L[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } t -= L[i]; } return p[p.length - 1]; }

  // ---------- drawing
  const cv = document.createElement('canvas').getContext('2d');
  function build() {
    svg.textContent = ''; E = []; ND = {}; W = plan(st.view);
    const gE = el('g', {}, svg), gR = el('g', {}, svg), gN = el('g', {}, svg);
    for (const p of W.pairs) {
      let k = 0;
      for (const l of p.lines) {
        const g = el('g', { class: `e k${l.kv}${l.state === 'on' ? '' : ' ' + l.state}${l.ask ? ' ask' : ''}` }, gE), rev = l.a !== p.a, mine = [];
        for (let i = 0; i < l.n; i++) { const q = shift(p.pts, (k++ - (p.n - 1) / 2) * GAP); mine.push(q); const e = el('path', { class: 's', d: dOf(q) }, g); if (l.state === 'on' && !l.ask) e.style.setProperty('--len', Math.ceil(e.getTotalLength() + 2)); }
        const c = mine[(l.n - 1) >> 1]; el('path', { class: 'run', d: dOf(c) }, g);
        if (l.state === 'open') for (const q of mine) { const m = midOf(q); el('rect', { class: 'gap', x: m[0] - 6, y: m[1] - 6, width: 12, height: 12, rx: 2 }, g); }
        const hit = el('path', { class: 'hit', d: dOf(c) }, g); hit.style.strokeWidth = 12 + l.n * GAP;
        el('title', {}, hit).textContent = `${l.kv} kV ${G.byId[l.a].name} – ${G.byId[l.b].name}, ${l.n} circuit${l.n > 1 ? 's' : ''}${l.via ? '. ' + l.via : ''}${l.state === 'plan' ? '. Not charged yet' : l.state === 'open' ? '. Normally open' : ''}${l.ask ? '. Please confirm' : ''}`;
        hit.addEventListener('click', () => { if (!moved) pickLine(l); });
        const o = { l, g, rev }; E.push(o);
        const far = l.a === 'karjat' ? l.b : l.b === 'karjat' ? l.a : null;
        if (far && l.state === 'on') { const r = reading(far); if (r !== null) { o.read = r; g.classList.toggle('off', r === 'out'); const m = midOf(p.pts, 0.5); o.txt = el('text', { class: 'rd', x: m[0], y: m[1] + 5 }, gR); o.txt.textContent = r === 'out' ? 'out' : `${Math.round(Math.abs(r))} MW`; } }
      }
    }
    // labels: the free spot with the least in its way
    const boxes = [], S = W.pairs.flatMap(p => segs(p.pts).map(s => [s, p.n * GAP / 2 + 3])), hitBox = (b, c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1];
    const edgeHits = b => S.reduce((n, [[a, c], w]) => { let h = 0; for (let t = 0; t <= 1; t += 1 / Math.max(4, Math.ceil(Math.hypot(a[0] - c[0], a[1] - c[1]) / 9))) { const x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t; if (x > b[0] - w && x < b[2] + w && y > b[1] - w && y < b[3] + w) h++; } return n + h; }, 0);
    const nb = W.nodes.map(n => { const q = px(n, st.view), r = 13; return [q[0] - r, q[1] - r, q[0] + r, q[1] + r, n.id]; });
    const order = [...W.nodes].sort((a, b) => (b.id === 'karjat') - (a.id === 'karjat') || W.pairs.filter(p => p.a === b.id || p.b === b.id).length - W.pairs.filter(p => p.a === a.id || p.b === a.id).length);
    for (const n of order) {
      const [x, y] = px(n, st.view), k = n.id === 'karjat', r = k ? 17 : n.kv[0] === 400 ? 10 : 7.5, g = el('g', { class: 'nd' + (k ? ' kar' : ''), tabindex: 0, role: 'button', 'aria-label': `${n.name}, ${n.kv.join('/')} kV` }, gN);
      if (k) el('circle', { class: 'pulse', cx: x, cy: y, r: 20 }, g);
      if (n.kv[0] === 400) el('rect', { class: 'b b4', x: x - r, y: y - r, width: r * 2, height: r * 2, rx: 5 }, g); else el('circle', { class: 'b b2', cx: x, cy: y, r }, g);
      if (n.kv.length > 1) el('circle', { class: 'in', cx: x, cy: y, r: r * 0.52 }, g);
      el('circle', { cx: x, cy: y, r: 20, fill: 'transparent' }, g);
      cv.font = k ? '700 21px "Fira Sans",sans-serif' : '500 15px "Fira Sans",sans-serif'; const name = k ? '400 kV Karjat' : n.name, w = cv.measureText(name).width + 4, h = k ? 21 : 15, o = r + 6;
      const spots = [[x - w / 2, y - o - h], [x - w / 2, y + o], [x + o, y - h / 2], [x - o - w, y - h / 2], [x + o - 3, y - o - h + 4], [x + o - 3, y + o - 4], [x - o - w + 3, y - o - h + 4], [x - o - w + 3, y + o - 4], [x - w / 2, y - o - h - 13], [x - w / 2, y + o + 13], [x + o + 14, y - h / 2], [x - o - w - 14, y - h / 2]];
      let best, bc = Infinity; spots.forEach(([a, b], i) => { const bx = [a, b, a + w, b + h], c = i * 0.6 + edgeHits(bx) * 5 + boxes.filter(z => hitBox(bx, z)).length * 200 + nb.filter(z => z[4] !== n.id && hitBox(bx, z)).length * 120; if (c < bc) { bc = c; best = bx; } });
      boxes.push(best); el('text', { x: best[0] + 2, y: best[1] + h * 0.82 }, g).textContent = name;
      g.addEventListener('click', () => { if (!moved) pick(n.id); }); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.id); } if (e.key === 'Escape') pick(null); });
      ND[n.id] = g;
    }
    const bb = boxes.concat(nb).reduce((m, b) => [Math.min(m[0], b[0]), Math.min(m[1], b[1]), Math.max(m[2], b[2]), Math.max(m[3], b[3])], [1e9, 1e9, -1e9, -1e9]);
    fit = [bb[0] - 20, bb[1] - 20, bb[2] - bb[0] + 40, bb[3] - bb[1] + 40];
    W.bad = { over: plan.over, labels: boxes.reduce((n, b, i) => n + boxes.slice(i + 1).filter(c => hitBox(b, c)).length, 0) };
    $('#names').innerHTML = W.nodes.map(n => `<option value="${esc(n.name)}">`).join('');
    // lines draw outwards from Karjat
    const hop = hops('karjat'); E.forEach(o => o.g.style.setProperty('--d', Math.min(hop[o.l.a] ?? 9, hop[o.l.b] ?? 9) * 0.16 + 's')); for (const id in ND) ND[id].style.setProperty('--d', (hop[id] ?? 9) * 0.16 + 's');
    svg.classList.toggle('draw', Lines.moving()); clearTimeout(build.t); build.t = setTimeout(() => svg.classList.remove('draw'), 2600);
    home(); paint();
  }
  const visible = l => (st.kv === 'all' || +st.kv === l.kv) && (st.plan || l.state !== 'plan');
  const live = l => visible(l) && l.state === 'on';
  function hops(from) { const d = { [from]: 0 }, q = [from]; while (q.length) { const a = q.shift(); for (const { l } of E) if (live(l) && (l.a === a || l.b === a)) { const b = l.a === a ? l.b : l.a; if (!(b in d)) { d[b] = d[a] + 1; q.push(b); } } } return d; }
  function way(from) { const d = hops('karjat'); if (!(from in d)) return null; const out = [from], via = []; let a = from; while (a !== 'karjat') { const o = E.find(({ l }) => live(l) && (l.a === a && d[l.b] === d[a] - 1 || l.b === a && d[l.a] === d[a] - 1)); via.push(o); a = o.l.a === a ? o.l.b : o.l.a; out.push(a); } return { out, via }; }

  function paint() {
    const deg = {}; E.forEach(o => { const v = visible(o.l); o.g.classList.toggle('gone', !v); if (o.txt) o.txt.classList.toggle('gone', !v); if (v) { deg[o.l.a] = deg[o.l.b] = 1; } });
    W.nodes.forEach(n => ND[n.id].classList.toggle('gone', !deg[n.id] && n.id !== 'karjat'));
    if (st.sel && ND[st.sel].classList.contains('gone')) st.sel = null;
    const w = st.sel && st.sel !== 'karjat' ? way(st.sel) : null, near = new Set(w ? w.out : []); if (st.sel) near.add(st.sel);
    svg.classList.toggle('sel', !!st.sel);
    E.forEach(o => {
      const hot = !!st.sel && visible(o.l) && (o.l.a === st.sel || o.l.b === st.sel); if (hot) { near.add(o.l.a); near.add(o.l.b); }
      const c = o.g.classList, num = typeof o.read === 'number', out = num && Math.abs(o.read) > 0.5, fromK = o.l.a === 'karjat' ? o.read >= 0 : o.read < 0;
      c.toggle('hot', hot); c.toggle('way', !!w && !hot && w.via.includes(o)); c.toggle('live', out && !st.sel);
      c.toggle('back', o.rev !== (hot ? o.l.a !== st.sel : out && !fromK));
    });
    for (const id in ND) { ND[id].classList.toggle('near', near.has(id)); ND[id].classList.toggle('on', id === st.sel); }
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === st.view)); document.querySelectorAll('[data-kv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kv === st.kv));
    info(w);
  }
  const ck = n => `${n} circuit${n > 1 ? 's' : ''}`;
  function info(w) {
    const id = st.sel || 'karjat', n = G.byId[id], mine = E.map(o => o.l).filter(l => visible(l) && (l.a === id || l.b === id));
    const row = l => { const b = l.a === id ? l.b : l.a, r = id === 'karjat' && l.state === 'on' ? reading(b) : null, notes = [l.via, l.state === 'plan' && 'Not charged yet', l.state === 'open' && 'Normally open', l.ask && 'Please confirm', r === 'out' ? 'Out of service at the reading' : r !== null && `${Math.round(Math.abs(r))} MW ${r >= 0 ? 'leaving' : 'into'} Karjat`].filter(Boolean); return `<button class="gl" data-go="${b}">${esc(G.byId[b].name)}<span>${ck(l.n)}</span>${notes.length ? `<small>${esc(notes.join('. '))}</small>` : ''}</button>`; };
    const sec = kv => { const a = mine.filter(l => l.kv === kv).sort((x, y) => (x.state !== 'on') - (y.state !== 'on') || y.n - x.n), c = a.filter(l => l.state === 'on' && !(id === 'karjat' && reading(l.a === id ? l.b : l.a) === 'out')).reduce((s, l) => s + l.n, 0); return a.length ? `<h3>${kv} kV, ${ck(c)} in service</h3>${a.map(row).join('')}` : ''; };
    const any = id === 'karjat' && Object.keys(saved.read || {}).length;
    $('#info').innerHTML = `<h2>${esc(id === 'karjat' ? '400 kV Karjat' : n.name)}</h2><p>${n.kv.join('/')} kV substation${st.sel ? '' : '. Tap any substation to trace its connections.'}</p>
      ${w ? `<div class="gway"><b>Shortest way to Karjat, ${w.via.length} step${w.via.length > 1 ? 's' : ''}</b><br>${w.out.map(i => esc(G.byId[i].name)).join(', ')}</div>` : st.sel && st.sel !== 'karjat' ? '<div class="gway">No way to Karjat at the voltage shown.</div>' : ''}
      ${any ? `<div class="gway"><b>Reading of ${esc(saved.when || 'unknown time')}</b><br>One moment only, not a usual loading. Kept in this browser.</div>` : ''}
      ${sec(400)}${sec(220)}${st.sel ? '<p style="margin-top:14px"><button class="btn sm" id="clr">Show everything</button></p>' : ''}${id === 'karjat' ? '<p style="margin-top:14px"><a class="btn sm" href="network.html">What if one of these trips?</a></p>' : ''}`;
    const c = $('#clr'); if (c) c.onclick = () => pick(null);
  }
  $('#info').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) pick(b.dataset.go, true); });
  function pick(id, show) { st.sel = id === st.sel && !show ? null : id; paint(); hash(); if (st.sel && show) bring(st.sel); }
  function pickLine(l) { pick(st.sel === l.a ? l.b : l.a, false); }
  function hash() { try { history.replaceState(null, '', `#${st.view === 'K' ? 'karjat' : 'maharashtra'}${st.sel ? '/' + st.sel : ''}`); } catch (e) { /* file:// */ } }

  // ---------- pan and zoom
  const ptr = new Map(); let moved = false;
  function setVb(v) { vb = v; svg.setAttribute('viewBox', v.map(x => x.toFixed(1)).join(' ')); }
  function glide(v) { if (!Lines.moving()) return setVb(v); const a = vb, t0 = performance.now(); cancelAnimationFrame(glide.f); (function f(t) { const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - k) ** 3; setVb(a.map((x, i) => x + (v[i] - x) * e)); if (k < 1) glide.f = requestAnimationFrame(f); })(t0); }
  const around = (c, w) => { const r = (svg.clientHeight || 500) / (svg.clientWidth || 800); return [c[0] - w / 2, c[1] - w * r / 2, w, w * r]; };
  // text stays readable: open on everything only where the screen has room for it
  function home() { const c = px(G.byId.karjat, st.view), w = svg.clientWidth || 800; setVb(Math.min(w / fit[2], svg.clientHeight / fit[3]) > 0.5 ? fit : around(c, Math.min(w / 0.72, fit[2]))); }
  function bring(id) { const c = px(G.byId[id], st.view), s = Math.min(vb[2], 1100); glide(around(c, s)); }
  function zoom(f, c) { cancelAnimationFrame(glide.f); const w = Math.min(fit[2] * 1.5, Math.max(260, vb[2] * f)), k = w / vb[2]; setVb([c[0] - (c[0] - vb[0]) * k, c[1] - (c[1] - vb[1]) * k, w, vb[3] * k]); }
  const at = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.13 : 0.885, at(e.clientX, e.clientY)); }, { passive: false });
  svg.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = false; });
  addEventListener('pointermove', e => {
    const q = ptr.get(e.pointerId); if (!q) return; if (!moved && Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 5) return;
    moved = true; cancelAnimationFrame(glide.f); svg.classList.add('drag');
    if (ptr.size === 2) { const o = [...ptr].find(([i]) => i !== e.pointerId)[1]; zoom(Math.hypot(q[0] - o[0], q[1] - o[1]) / (Math.hypot(e.clientX - o[0], e.clientY - o[1]) || 1), at((e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2)); }
    else { const s = 1 / svg.getScreenCTM().a; setVb([vb[0] - (e.clientX - q[0]) * s, vb[1] - (e.clientY - q[1]) * s, vb[2], vb[3]]); }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => { ptr.delete(e.pointerId); if (!ptr.size) svg.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const mid = f => zoom(f, [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2]);
  $('#zIn').onclick = () => mid(0.75); $('#zOut').onclick = () => mid(1.33); $('#zFit').onclick = () => glide(fit);
  $('#print').onclick = () => print(); let keep = null; addEventListener('beforeprint', () => { keep = vb; svg.classList.remove('draw'); setVb(fit); }); addEventListener('afterprint', () => keep && setVb(keep));

  // ---------- controls
  function setView(v) { st.view = v; st.sel = st.sel && G.byId[st.sel][v] ? st.sel : null; $('#planBox').style.display = ''; build(); hash(); }
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => setView(b.dataset.view); });
  document.querySelectorAll('[data-kv]').forEach(b => { b.onclick = () => { st.kv = b.dataset.kv; paint(); }; });
  $('#plan').onchange = e => { st.plan = e.target.checked; paint(); };
  const find = t => G.nodes.find(n => n[st.view] && n.name.toLowerCase() === t.toLowerCase().trim());
  $('#find').addEventListener('change', e => { const n = find(e.target.value) || W.nodes.find(x => x.name.toLowerCase().includes(e.target.value.toLowerCase().trim())); if (!e.target.value.trim()) return; if (!n) return Lines.toast('No substation on this diagram has that name.'); if (st.kv !== 'all' && !n.kv.includes(+st.kv)) st.kv = 'all'; pick(n.id, true); e.target.value = ''; });
  Lines.items = () => W.nodes.map(n => ({ ic: 'grid', label: `Show ${n.name}`, run: () => { st.kv = 'all'; pick(n.id, true); } }));
  $('#notes').innerHTML = `<ul><li>400 kV: SLDC screens of 05.09.2025 and 14.11.2025. The MW on those screens belong to that moment only, so they are not shown here.</li>
    <li>220 kV: single line diagram updated 31.07.2024, with the handwritten Karjat changes. Small consumer and traction substations are named on the line they tap, not drawn.</li>
    <li>Left out to keep the drawing readable: the Mumbai city 220 kV network, the 765 kV system and the Chandrapur to Padghe HVDC line.</li>
    <li>Dotted lines were hard to read on the sheet or differ between sources. Please confirm:<br>${G.lines.filter(l => l.ask).map(l => `${l.kv} kV ${esc(G.byId[l.a].name)} to ${esc(G.byId[l.b].name)}`).join('; ')}.</li></ul>`;
  const go = () => { const [v, s] = location.hash.slice(1).split('/'); st.view = v === 'maharashtra' ? 'S' : 'K'; st.sel = G.byId[s] && G.byId[s][st.view] ? s : null; build(); if (st.sel) bring(st.sel); };
  let wd = innerWidth; addEventListener('resize', () => { if (innerWidth !== wd) { wd = innerWidth; home(); } });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
  window.GridPage = { state: st, work: () => W, edges: () => E };
})();
