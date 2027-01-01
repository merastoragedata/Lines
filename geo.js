/* Where is "km 42" of a line? Distances, the pin on the drawn route, and how far off that pin can be. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./data.js')); else root.Geo = make(root.LineData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const rad = Math.PI / 180, S = D.SUBSTATIONS, at = k => [S[k].lat, S[k].lon];
  const dist = (a, b) => 12742 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) * rad / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin((b[1] - a[1]) * rad / 2) ** 2));
  const length = p => p.reduce((s, q, i) => i ? s + dist(p[i - 1], q) : 0, 0);
  /** Point at a fraction (0 to 1) of a path. */
  function along(p, frac) {
    let left = length(p) * Math.min(1, Math.max(0, frac));
    for (let i = 1; i < p.length; i++) { const d = dist(p[i - 1], p[i]); if (left <= d || i === p.length - 1) { const t = d ? Math.min(1, left / d) : 0; return [0, 1].map(j => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * t); } left -= d; }
    return p[0];
  }
  const drawn = l => l.paths.reduce((out, k) => { const p = D.LINES.find(x => x.key === k).path; return out.concat(out.length ? p.slice(1) : p); }, []);

  /** The line as stretches between known points: [{ from km, to km, path }]. A drawn route much longer than the register is not used. */
  function stretches(l) {
    if (l._st) return l._st;
    const parts = l.tee ? l.paths.map(k => D.LINES.find(x => x.key === k).path) : [drawn(l)], ends = l.tee ? [0, l.tee, l.km] : [0, l.km];
    return l._st = parts.map((p, i) => { const km = ends[i + 1] - ends[i], off = length(p) > km * 1.25; return { from: ends[i], to: ends[i + 1], path: off ? [p[0], p[p.length - 1]] : p, off }; });
  }
  const point = (l, km) => { const s = stretches(l).find(x => km <= x.to) || stretches(l).slice(-1)[0]; return along(s.path, (km - s.from) / (s.to - s.from)); };
  /** Piece of the route between two km marks, for colouring by office. */
  function piece(l, a, b) { const n = Math.max(2, Math.ceil((b - a) / 2)), out = []; for (let i = 0; i <= n; i++) out.push(point(l, a + (b - a) * i / n)); return out; }

  /** What is wrong with the register length, if anything: 'short' (below the straight line), 'straight' (equal to it), 'route' (drawn route does not fit). */
  function check(l) {
    const s = stretches(l).slice(-1)[0], km = s.to - s.from, air = dist(s.path[0], s.path[s.path.length - 1]);
    return { air, total: dist(at('karjat'), at(l.end)), kind: l.about ? 'about' : km < air * 0.995 ? 'short' : km < air * 1.01 ? 'straight' : s.off ? 'route' : 'ok' };
  }
  /* A tower d km along the line is within d km of one end and within the rest of the length of the other end.
     The overlap of those two circles is the only area it can be in. Returns its outline and the farthest it can be from the pin. */
  function limits(l, km) {
    if (check(l).kind !== 'ok' && check(l).kind !== 'route') return null;
    const s = stretches(l).find(x => km <= x.to) || stretches(l).slice(-1)[0], a = s.path[0], b = s.path[s.path.length - 1], ra = km - s.from, rb = s.to - km, pin = point(l, km);
    if (ra + rb < dist(a, b)) return null;
    const ring = (c, r) => Array.from({ length: 180 }, (_, i) => { const t = i * 2 * rad; return [c[0] + r / 111.195 * Math.cos(t), c[1] + r / (111.195 * Math.cos(c[0] * rad)) * Math.sin(t)]; });
    const pts = [...ring(a, ra).filter(p => dist(p, b) <= rb * 1.001), ...ring(b, rb).filter(p => dist(p, a) <= ra * 1.001)];
    if (pts.length < 3) return { off: Math.min(ra, rb) * 2, area: null };
    const c = [0, 1].map(j => pts.reduce((x, p) => x + p[j], 0) / pts.length);
    pts.sort((p, q) => Math.atan2(p[0] - c[0], p[1] - c[1]) - Math.atan2(q[0] - c[0], q[1] - c[1]));
    return { off: Math.max(...pts.map(p => dist(p, pin))), area: pts };
  }

  /** Office at a distance, and the neighbour to alert as well when the reading is close to a boundary. */
  function office(l, km) {
    const i = Math.max(0, l.segs.findIndex(s => km <= s[0])), i2 = km > l.km ? l.segs.length - 1 : i, from = i2 ? l.segs[i2 - 1][0] : 0, to = l.segs[i2][0], tol = l.km * 0.02;
    const near = i2 && km - from <= tol ? i2 - 1 : i2 < l.segs.length - 1 && to - km <= tol ? i2 + 1 : -1;
    return { name: l.segs[i2][1], from, to, near: near < 0 ? null : l.segs[near][1], edge: near < 0 ? null : near < i2 ? from : to, tol };
  }
  return { at, dist, length, along, drawn, stretches, point, piece, check, limits, office };
});
