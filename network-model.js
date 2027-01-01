/* Network data + DC load-flow engine for the "Network & Outage" page.
   Works in the browser (window.NetModel) and in Node (require) for tests.

   src on every line says where the connection comes from:
     both    = prepared connectivity diagram AND MSETCL power map (25.09.2025) agree
     diagram = prepared diagram only, the map differs, shows nothing, or is too crowded to trace
     map     = power map only, missing from the prepared diagram
     equiv   = simplification made here, not a real single line
   No real loading is stored in this file. Injections below are illustrative. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NetModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BASE = 100; // MVA

  // Typical values, editable on the page. x in ohm/km.
  const COND = {
    m2: { label: 'Twin ACSR Moose (typical)', kv: 400, x: 0.332, mva: 874, sil: 515 },
    z1: { label: 'Single ACSR Zebra (typical)', kv: 220, x: 0.398, mva: 213, sil: 132 }
  };

  // id: [label, kV, x, y, lat, lon, illustrative injection MW (+gen / -load), boundary tie x pu (0 = none), planned?]
  const B = {
    kalwa:      ['Kalwa', 400, 70, 160, 19.167, 72.994, -700, 0.010],
    kharghar:   ['Kharghar', 400, 190, 80, 19.038, 73.062, -500, 0.015],
    punepg:     ['Pune PG', 400, 260, 200, 18.795, 73.697, -200, 0.010],
    chakan:     ['Chakan', 400, 390, 110, 18.740, 73.841, -400, 0],
    lonikand1:  ['Lonikand I', 400, 500, 220, 18.637, 74.020, -750, 0.020],
    lonikand2:  ['Lonikand II', 400, 640, 220, 18.640, 74.060, -500, 0],
    karjat4:    ['400 kV KARJAT', 400, 900, 330, 18.449, 74.746, 0, 0],
    girawali4:  ['Girawali', 400, 1240, 310, 18.747, 76.458, 0, 0],
    parlipg:    ['Parli PG', 400, 1330, 130, 18.800, 76.300, 900, 0.006],
    kumbhargaon:['Kumbhargaon', 400, 1420, 330, 19.221, 77.167, -250, 0],
    chandrapur1:['Chandrapur I', 400, 1470, 150, 19.960, 79.290, 900, 0],
    chandrapur2:['Chandrapur II', 400, 1570, 250, 20.030, 79.270, 1400, 0.012],
    jejuri4:    ['Jejuri', 400, 430, 400, 18.283, 74.138, 0, 0],
    kiv:        ['K-IV (Koyna)', 400, 130, 480, 17.460, 73.612, 600, 0.015],
    karad4:     ['Karad', 400, 200, 650, 17.303, 74.140, 0, 0.012],
    lamboti4:   ['Lamboti', 400, 1000, 890, 17.777, 75.735, 0, 0],
    solapurpg:  ['Solapur PG', 400, 1160, 890, 17.770, 75.935, 200, 0.006],
    bblr4:      ['Babhaleshwar', 400, 910, 20, 19.525, 74.461, -200, 0.010],
    puneeast:   ['Pune East 765/400', 400, 1030, 185, 18.729, 75.020, 0, 0.010, 1],
    kallam:     ['Kallam PS', 400, 1070, 405, 18.570, 75.960, 0, 0, 1],

    karjat2:    ['220 kV KARJAT', 220, 900, 470, 18.449, 74.746, 0, 0],
    sonewadi:   ['Sonewadi (Ahilyanagar)', 220, 740, 60, 19.050, 74.700, -210, 0],
    belwandi:   ['Bhose (Belwandi)', 220, 720, 340, 18.685, 74.626, -90, 0],
    supamidc:   ['Supa MIDC', 220, 610, 120, 18.953, 74.520, -80, 0, 1],
    bblr2:      ['Babhaleshwar', 220, 910, 110, 19.525, 74.461, -250, 0],
    jeurkhandke:['Jeur Khandke', 220, 825, 170, 19.060, 74.774, 40, 0],
    patoda:     ['Patoda', 220, 1120, 110, 18.764, 75.417, 40, 0],
    beed:       ['Beed', 220, 1140, 210, 18.923, 75.697, -120, 0],
    girawali2:  ['Girawali / Parli group', 220, 1240, 430, 18.747, 76.458, 150, 0],
    shirsuphal: ['Shirsuphal', 220, 770, 545, 18.320, 74.570, -30, 0],
    bhigwan:    ['Bhigwan', 220, 800, 640, 18.305, 74.758, -60, 0],
    kurkumbh:   ['Kurkumbh', 220, 660, 510, 18.400, 74.500, -70, 0],
    baramati:   ['Baramati', 220, 600, 610, 18.152, 74.582, -90, 0],
    jejuri2:    ['Jejuri', 220, 430, 520, 18.283, 74.138, -120, 0],
    jejuri1:    ['Jejuri I', 220, 525, 490, 18.279, 74.175, -80, 0],
    lonand:     ['Lonand', 220, 400, 680, 17.930, 74.150, -110, 0],
    walchand:   ['Walchandnagar', 220, 700, 730, 18.027, 74.772, -60, 0],
    phaltan:    ['Phaltan', 220, 530, 740, 18.014, 74.333, -90, 0],
    bothe:      ['Bothe', 220, 430, 870, 17.720, 74.560, 60, 0],
    jeur:       ['Jeur', 220, 990, 610, 18.263, 75.151, -140, 0],
    paranda:    ['Paranda', 220, 1090, 560, 18.270, 75.450, -60, 0],
    barshi:     ['Barshi', 220, 1190, 530, 18.250, 75.701, -90, 0],
    osmanabad:  ['Osmanabad', 220, 1290, 590, 18.137, 76.068, -100, 0],
    tuljapur:   ['Tuljapur', 220, 1230, 700, 17.953, 76.026, -60, 0],
    solapurs2:  ['Solapur S2 (Bale)', 220, 1130, 780, 17.707, 75.879, -190, 0],
    lamboti2:   ['Lamboti', 220, 1000, 780, 17.777, 75.735, -60, 0],
    karkambh:   ['Karkambh', 220, 985, 695, 17.895, 75.330, -40, 0],
    tembhurni:  ['Tembhurni', 220, 885, 675, 18.039, 75.169, -60, 0],
    malinagar:  ['Malinagar', 220, 850, 755, 17.903, 75.074, -50, 0],
    bhalwani:   ['Bhalwani', 220, 770, 840, 17.761, 75.272, -40, 0],
    pandharpur: ['Pandharpur I & II', 220, 885, 850, 17.655, 75.325, -80, 0],
    karad2:     ['Karad', 220, 200, 780, 17.303, 74.140, -200, 0]
  };
  const BUSES = Object.entries(B).map(([id, a]) => ({ id, name: a[0], kv: a[1], x: a[2], y: a[3], lat: a[4], lon: a[5], inj: a[6], tie: a[7], planned: !!a[8] }));

  const km = (a, b) => {
    const p = Math.PI / 180, q = B[a], r = B[b];
    const h = Math.sin(p * (r[4] - q[4]) / 2) ** 2 + Math.cos(p * q[4]) * Math.cos(p * r[4]) * Math.sin(p * (r[5] - q[5]) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const LINES = [];
  function ln(from, to, n, src, o) {
    o = o || {};
    const c = B[from][1] === 400 ? 'm2' : 'z1';
    const len = o.km || Math.max(2, Math.round(km(from, to) * 1.15));
    for (let i = 1; i <= n; i++) LINES.push({
      id: from + '-' + to + (n > 1 ? '-' + i : ''), from, to, ckt: i, n, kind: 'line', cond: c, kv: B[from][1], km: len, kmSrc: o.km ? 'your data' : 'estimated',
      src, group: o.group || null, replacedBy: o.replacedBy || null, via: o.via || null, karjat: !!o.label, note: o.note || '',
      name: o.label ? o.label + (n > 1 ? ' ckt ' + i : '') : B[from][1] + ' kV ' + B[from][0] + ' – ' + B[to][0] + (n > 1 ? ' ckt ' + i : '')
    });
  }
  function ict(from, to, n, pct, mva, known) {
    for (let i = 1; i <= n; i++) LINES.push({
      id: 'ict-' + from + '-' + i, from, to, ckt: i, n, kind: 'ict', kv: 400, pct, mva, src: known ? 'both' : 'equiv', karjat: !!known, km: 0, group: null, replacedBy: null, via: null,
      note: known ? 'Nameplate: 3 × 167 MVA, measured HV-IV impedance 12.70 %' : 'Assumed 2 × 500 MVA, 12.5 %',
      name: known ? 'Karjat ICT ' + i : B[from][0] + ' ICT ' + i + ' (assumed)'
    });
  }
  // ---- Karjat's own elements
  ln('karjat4', 'lonikand2', 2, 'both', { km: 85.4, label: '400 kV Karjat – Lonikand II' });
  ln('karjat4', 'girawali4', 2, 'both', { km: 214.6, label: '400 kV Karjat – Girawali', replacedBy: 'kallam' });
  ict('karjat4', 'karjat2', 2, 12.70, 501, true);
  ln('karjat2', 'sonewadi', 1, 'both', { km: 79.6, label: '220 kV Karjat – Ahilyanagar (Sonewadi)' });
  ln('karjat2', 'belwandi', 1, 'both', { km: 40.7, label: '220 kV Karjat – Bhose (Belwandi)' });
  ln('karjat2', 'shirsuphal', 1, 'both', { km: 27, label: '220 kV Karjat – Shirsuphal', note: 'Your register lists 19.84 km, but the two pins are 23.5 km apart. 27 km is an estimate.' });
  LINES[LINES.length - 1].kmSrc = 'estimated';
  ln('karjat2', 'bhigwan', 1, 'both', { km: 19.84, label: '220 kV Karjat – Bhigwan' });
  ln('karjat2', 'jeur', 2, 'both', { km: 50.69, label: '220 kV Karjat – Jeur' });
  // ---- 400 kV
  ln('lonikand1', 'lonikand2', 2, 'both');
  const dense = { note: 'The map is too crowded here to trace this line.' };
  ln('lonikand1', 'chakan', 1, 'diagram', dense); ln('chakan', 'punepg', 1, 'diagram', dense); ln('lonikand1', 'punepg', 1, 'diagram', dense);
  ln('punepg', 'kharghar', 1, 'diagram', dense); ln('punepg', 'kalwa', 1, 'diagram', dense); ln('kharghar', 'kalwa', 1, 'diagram', dense);
  ln('lonikand1', 'kiv', 1, 'both');
  ln('lonikand1', 'jejuri4', 1, 'both'); ln('jejuri4', 'kiv', 1, 'both');
  ln('lonikand1', 'karad4', 1, 'diagram', { replacedBy: 'jejuri', note: 'The map already shows this line looped into Jejuri; your diagram shows that loop as planned.' });
  ln('girawali4', 'kumbhargaon', 2, 'both'); ln('girawali4', 'chandrapur1', 1, 'both');
  ln('kumbhargaon', 'chandrapur2', 2, 'both'); ln('chandrapur1', 'chandrapur2', 2, 'both');
  ln('girawali4', 'parlipg', 2, 'map');
  ln('girawali4', 'lamboti4', 1, 'map', { via: [[1350, 480], [1350, 960], [1000, 960]], note: 'Parallel path to Karjat, missing from the prepared 400 kV diagram.' });
  ln('lamboti4', 'solapurpg', 1, 'map');
  ln('solapurpg', 'karad4', 1, 'map', { via: [[1160, 1000], [80, 1000], [80, 650]] });
  // ---- transformers elsewhere (assumed)
  ict('girawali4', 'girawali2', 2, 12.5, 500); ict('jejuri4', 'jejuri2', 2, 12.5, 500); ict('lamboti4', 'lamboti2', 2, 12.5, 500);
  ict('karad4', 'karad2', 2, 12.5, 500); ict('bblr4', 'bblr2', 2, 12.5, 500);
  // ---- 220 kV
  ln('belwandi', 'sonewadi', 1, 'both', { replacedBy: 'supamidc' });
  ln('sonewadi', 'bblr2', 1, 'both'); ln('sonewadi', 'jeurkhandke', 1, 'diagram', { note: 'The map connects Jeur Khandke to Bhenda instead.' });
  ln('jeurkhandke', 'bblr2', 1, 'diagram', { note: 'The map connects Jeur Khandke to Bhenda instead.' });
  ln('patoda', 'beed', 2, 'both'); ln('beed', 'girawali2', 2, 'both');
  ln('shirsuphal', 'kurkumbh', 1, 'both'); ln('kurkumbh', 'baramati', 1, 'both');
  ln('bhigwan', 'baramati', 1, 'both', { note: 'The map shows Baramati Agro looped into this line.' });
  ln('bhigwan', 'walchand', 2, 'both');
  ln('baramati', 'jejuri2', 1, 'both'); ln('baramati', 'lonand', 1, 'diagram', { note: 'The map shows this circuit ending at Jejuri I, not Lonand.' });
  ln('jejuri2', 'jejuri1', 2, 'both'); ln('jejuri1', 'lonand', 2, 'map');
  ln('walchand', 'phaltan', 1, 'both'); ln('walchand', 'bothe', 1, 'diagram', { note: 'The map shows this as a second Walchandnagar – Phaltan circuit.' });
  ln('phaltan', 'lonand', 1, 'both'); ln('phaltan', 'bothe', 1, 'both'); ln('lonand', 'bothe', 1, 'map');
  ln('jeur', 'karkambh', 1, 'both'); ln('karkambh', 'lamboti2', 1, 'both');
  ln('jeur', 'tembhurni', 1, 'both'); ln('tembhurni', 'malinagar', 1, 'both'); ln('malinagar', 'bhalwani', 1, 'both');
  ln('bhalwani', 'pandharpur', 1, 'both'); ln('pandharpur', 'lamboti2', 1, 'map');
  ln('bhalwani', 'karad2', 1, 'equiv', { note: 'Stands in for the 220 kV chain towards Karad.' });
  ln('paranda', 'barshi', 1, 'both'); ln('paranda', 'osmanabad', 1, 'both'); ln('barshi', 'osmanabad', 1, 'both');
  ln('osmanabad', 'girawali2', 1, 'both'); ln('osmanabad', 'solapurs2', 1, 'both');
  ln('tuljapur', 'lamboti2', 2, 'both'); ln('tuljapur', 'solapurs2', 1, 'both'); ln('tuljapur', 'girawali2', 1, 'map');
  ln('lamboti2', 'solapurs2', 1, 'map'); ict('solapurpg', 'solapurs2', 2, 12.5, 500);
  // ---- not charged yet (switchable)
  ln('karjat4', 'kallam', 2, 'both', { km: 140, group: 'kallam', label: '400 kV Karjat – Kallam' });
  ln('kallam', 'girawali4', 2, 'both', { km: 75, group: 'kallam' });
  LINES.filter(l => l.group === 'kallam').forEach(l => { l.kmSrc = 'estimated'; });
  ln('karjat4', 'puneeast', 2, 'both', { km: 50, group: 'puneeast', label: '400 kV Karjat – Pune East' });
  ln('puneeast', 'lonikand2', 2, 'both', { group: 'puneeast' });
  ln('belwandi', 'supamidc', 1, 'both', { group: 'supamidc' }); ln('supamidc', 'sonewadi', 1, 'both', { group: 'supamidc' });
  ln('sonewadi', 'patoda', 2, 'diagram', { group: 'patoda' });
  ln('jeur', 'paranda', 2, 'both', { group: 'paranda' });
  ln('lonikand1', 'jejuri4', 1, 'map', { group: 'jejuri' }); ln('jejuri4', 'karad4', 1, 'map', { group: 'jejuri' });
  LINES.filter(l => l.group === 'jejuri' && l.from === 'lonikand1').forEach(l => { l.id += '-loop'; l.name += ' (loop)'; l.ckt = 2; l.n = 2; });
  LINES.forEach(l => { if (l.id === 'lonikand1-jejuri4') l.n = 2; });

  const GROUPS = [
    { id: 'kallam', name: 'Kallam PS loop-in', note: 'Loops both Karjat – Girawali circuits' },
    { id: 'puneeast', name: 'Pune East 765/400 kV', note: 'D/C to Karjat and Lonikand II' },
    { id: 'paranda', name: 'Jeur – Paranda D/C', note: '220 kV' },
    { id: 'supamidc', name: 'Supa MIDC loop-in', note: '220 kV, on Bhose – Sonewadi' },
    { id: 'patoda', name: 'Sonewadi – Patoda D/C', note: '220 kV, not on the map' },
    { id: 'jejuri', name: 'Karad line loop at Jejuri', note: 'Map shows it in service; your diagram shows it planned' }
  ];

  const KARJAT = LINES.filter(l => l.karjat && !l.group).map(l => l.id);
  const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
  const busIx = Object.fromEntries(BUSES.map((b, i) => [b.id, i]));

  function reactance(l, scale) {
    if (l.kind === 'ict') return (l.pct / 100) * BASE / l.mva;
    const s = l.kmSrc === 'your data' ? 1 : (scale || 1);
    return COND[l.cond].x * l.km * s * BASE / (l.kv * l.kv);
  }
  function rating(l, set) {
    set = set || {};
    const r = l.kind === 'ict' ? (set.ict && l.karjat ? set.ict : l.mva) : l.kv === 400 ? (set.l400 || COND.m2.mva) : (set.l220 || COND.z1.mva);
    // thermal limit is a current limit, so MVA capability falls with voltage
    const v = l.kv === 400 ? (set.v400 || 400) / 400 : (set.v220 || 220) / 220;
    return r * Math.min(v, 1.1);
  }
  const loading = (l, mw, set) => Math.abs(mw) / ((set && set.pf) || 0.98) / rating(l, set) * 100;

  // Lines in service for a set of energised planned groups and tripped ids
  function inService(groups, out) {
    groups = new Set(groups || []); out = new Set(out || []);
    return LINES.filter(l => !out.has(l.id) && (l.group ? groups.has(l.group) : !(l.replacedBy && groups.has(l.replacedBy))));
  }

  function solveLinear(A, rhsList) { // Gauss elimination, partial pivoting, several right-hand sides
    const n = A.length, m = rhsList.length;
    const M = A.map((r, i) => { const row = new Float64Array(n + m); row.set(r); for (let k = 0; k < m; k++) row[n + k] = rhsList[k][i]; return row; });
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) throw new Error('singular matrix');
      const t = M[c]; M[c] = M[p]; M[p] = t;
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < n + m; k++) M[r][k] -= f * M[c][k]; }
    }
    const X = rhsList.map(() => new Float64Array(n));
    for (let k = 0; k < m; k++) for (let r = n - 1; r >= 0; r--) { let s = M[r][n + k]; for (let c = r + 1; c < n; c++) s -= M[r][c] * X[k][c]; X[k][r] = s / M[r][r]; }
    return X;
  }

  // Buses still connected to the rest of the grid through any boundary tie
  function liveBuses(lines) {
    const adj = BUSES.map(() => []);
    lines.forEach(l => { const a = busIx[l.from], b = busIx[l.to]; adj[a].push(b); adj[b].push(a); });
    const live = new Uint8Array(BUSES.length), q = [];
    BUSES.forEach((b, i) => { if (b.tie && (!b.planned || adj[i].length)) { live[i] = 1; q.push(i); } });
    while (q.length) for (const j of adj[q.pop()]) if (!live[j]) { live[j] = 1; q.push(j); }
    return live;
  }
  function buildB(lines, v) {
    const live = liveBuses(lines), ix = new Int16Array(BUSES.length).fill(-1); let n = 0;
    live.forEach((on, i) => { if (on) ix[i] = n++; });
    const M = Array.from({ length: n }, () => new Float64Array(n));
    BUSES.forEach((b, i) => { if (live[i] && b.tie) M[ix[i]][ix[i]] += 1 / (b.tie * v.tie); });
    lines.forEach(l => {
      const a = ix[busIx[l.from]], b = ix[busIx[l.to]]; if (a < 0 || b < 0) return;
      const y = 1 / reactance(l, v.len); M[a][a] += y; M[b][b] += y; M[a][b] -= y; M[b][a] -= y;
    });
    return { M, ix, n, live };
  }
  function flows(lines, inj, v) {
    const S = buildB(lines, v), p = new Float64Array(S.n);
    BUSES.forEach((b, i) => { if (S.ix[i] >= 0) p[S.ix[i]] = inj[i] / BASE; });
    const th = solveLinear(S.M, [p])[0], f = {};
    lines.forEach(l => { const a = S.ix[busIx[l.from]], b = S.ix[busIx[l.to]]; f[l.id] = a < 0 || b < 0 ? 0 : (th[a] - th[b]) / reactance(l, v.len) * BASE; });
    const dark = BUSES.filter((b, i) => !S.live[i] && !b.planned).map(b => b.id);
    return { f, dark, lost: dark.reduce((s, id) => s + Math.max(0, -inj[busIx[id]]), 0) };
  }

  /* Smallest weighted change to the assumed injections that reproduces the
     readings (generalised least squares). readings: {lineId: MW, + = from -> to} */
  function calibrate(readings, v) {
    const inj = Float64Array.from(BUSES, b => b.inj);
    const ids = Object.keys(readings || {}).filter(id => byId[id] && Number.isFinite(readings[id]));
    if (!ids.length) return inj;
    const lines = inService([], []), S = buildB(lines, v), base = flows(lines, inj, v).f;
    // sensitivity of each measured flow to each injection (B is symmetric)
    const rhs = ids.map(id => { const l = byId[id], r = new Float64Array(S.n); r[S.ix[busIx[l.from]]] = 1; r[S.ix[busIx[l.to]]] -= 1; return r; });
    const H = solveLinear(S.M, rhs).map((x, k) => x.map(q => q / reactance(byId[ids[k]], v.len)));
    const w = new Float64Array(S.n);
    BUSES.forEach((b, i) => { if (S.ix[i] >= 0) { const sd = b.tie ? 800 : b.id === 'karjat4' || b.id === 'karjat2' ? 2 : Math.max(40, Math.abs(b.inj) * 0.5); w[S.ix[i]] = sd * sd; } });
    const R = ids.map((_, a) => ids.map((__, b) => H[a].reduce((s, h, k) => s + h * w[k] * H[b][k], 0) + (a === b ? 1 : 0)));
    const lam = solveLinear(R, [ids.map(id => readings[id] - base[id])])[0];
    BUSES.forEach((b, i) => { const k = S.ix[i]; if (k >= 0) inj[i] += w[k] * H.reduce((s, h, a) => s + h[k] * lam[a], 0); });
    return inj;
  }

  // Assumption sets: strength of the unseen grid, and length of lines we only estimated
  const VARIANTS = [{ tie: 1, len: 1 }, { tie: 0.4, len: 1 }, { tie: 2.5, len: 1 }, { tie: 1, len: 0.85 }, { tie: 1, len: 1.2 }];

  function prepare(readings) { return VARIANTS.map(v => ({ v, inj: calibrate(readings, v) })); }
  /* Before = today's network. After = same injections, with switched and tripped elements. */
  function scenario(prep, groups, out) {
    const before = inService([], []), after = inService(groups, out);
    const runs = prep.map(p => ({ b: flows(before, p.inj, p.v), a: flows(after, p.inj, p.v) }));
    const res = {};
    LINES.forEach(l => {
      const a = runs.map(r => r.a.f[l.id]), on = a[0] !== undefined;
      res[l.id] = { before: runs[0].b.f[l.id], after: on ? a[0] : undefined, lo: on ? Math.min(...a) : undefined, hi: on ? Math.max(...a) : undefined };
    });
    return { res, dark: runs[0].a.dark, lost: runs[0].a.lost };
  }
  function rank(prep, groups, depth, set) {
    const act = inService(groups, []).filter(l => l.karjat).map(l => l.id), cases = [];
    act.forEach((a, i) => { if (depth === 1) cases.push([a]); else for (let j = i + 1; j < act.length; j++) cases.push([a, act[j]]); });
    const p = prep[0];
    return cases.map(out => {
      const r = flows(inService(groups, out), p.inj, p.v);
      let worst = null, over = 0;
      act.forEach(id => { if (out.includes(id)) return; const pc = loading(byId[id], r.f[id], set); if (pc > 100) over++; if (!worst || pc > worst.pc) worst = { id, pc, mw: r.f[id] }; });
      return { out, worst, over, lost: r.lost, dark: r.dark };
    }).sort((a, b) => b.worst.pc + b.lost / 5 - a.worst.pc - a.lost / 5);
  }
  return { BUSES, LINES, GROUPS, KARJAT, COND, VARIANTS, byId, busIx, reactance, rating, loading, inService, flows, calibrate, prepare, scenario, rank };
});
