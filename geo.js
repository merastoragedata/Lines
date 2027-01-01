/* Distances and points along the drawn route of a line, for the map, the LMSD sections and the weather. */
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

  return { at, dist, length, along, drawn, stretches, point, piece };
});
