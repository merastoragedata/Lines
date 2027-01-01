// Run: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = require('../grid-data.js'), M = require('../network-model.js'), B = require('../grid-bars.js');
const at = (v, id, kv, state = 'on') => G.view(v).lines.filter(l => (l.a === id || l.b === id) && l.kv === kv && l.state === state).reduce((s, l) => s + l.n, 0);

test('every line joins two known substations that have that voltage', () => {
  G.lines.forEach(l => { for (const e of [l.a, l.b]) assert.ok(G.byId[e] && G.byId[e].kv.includes(l.kv), `${l.a} ${l.b} ${l.kv}`); assert.ok(l.n >= 1 && l.a !== l.b); });
});
for (const v of ['K', 'S']) test(`view ${v}: no loose substations, no line twice, no two in one place`, () => {
  const { nodes, lines } = G.view(v), used = new Set([...lines.flatMap(l => [l.a, l.b]), ...G.LILO.map(o => o.at)]); nodes.forEach(n => assert.ok(used.has(n.id), n.id));
  const keys = lines.map(l => [l.a, l.b].sort().join() + l.kv + l.state + (l.only && l.on.length)); assert.equal(new Set(keys).size, keys.length);
  if (v === 'S') nodes.forEach((a, i) => nodes.slice(i + 1).forEach(b => assert.ok(Math.hypot(a[v][0] - b[v][0], a[v][1] - b[v][1]) > 0.9, `${a.id} ${b.id}`)));
});
test('Karjat has four 400 kV and six 220 kV circuits in both views, as on its SCADA screen', () => {
  for (const v of ['K', 'S']) { assert.equal(at(v, 'karjat', 400), 4); assert.equal(at(v, 'karjat', 220), 6); }
});
test('the diagram and the outage study agree on what is connected to Karjat', () => {
  const study = (kv, grp) => M.LINES.filter(l => l.karjat && l.kind === 'line' && l.kv === kv && !!l.group === grp).length;
  assert.equal(at('K', 'karjat', 400), study(400, false)); assert.equal(at('K', 'karjat', 220), study(220, false)); assert.equal(at('K', 'karjat', 400, 'plan'), 2, 'Pune East only: Kallam is a LILO, not a second line');
});
const segs = p => p.slice(1).map((q, i) => [p[i], q]), onSeg = (q, [a, b]) => q[0] >= Math.min(a[0], b[0]) && q[0] <= Math.max(a[0], b[0]) && q[1] >= Math.min(a[1], b[1]) && q[1] <= Math.max(a[1], b[1]);
const pair = (c, a, b) => c.a === a && c.b === b || c.a === b && c.b === a;
test('bus-bar drawing: one path for every circuit, ending on both bars and clear of every other bar', () => {
  const { nodes, lines } = G.view('K'); let n = 0;
  lines.forEach(l => { const cs = B.ckts.filter(c => c.kv === l.kv && pair(c, l.a, l.b)); n += cs.length; assert.equal(cs.length, l.n, `${l.a} ${l.b}`); });
  assert.equal(n, B.ckts.filter(c => c.b).length, 'no circuit without a line');
  nodes.forEach(x => assert.ok(B.bars.some(b => b.id === x.id), x.id)); B.bars.forEach(b => assert.ok(G.byId[b.id].K && G.byId[b.id].kv.includes(b.kv), b.id));
  for (const c of B.ckts) {
    segs(c.p).forEach(([a, b]) => assert.ok(a[0] === b[0] || a[1] === b[1], `${c.a} ${c.b} is not square`));
    for (const [id, q] of [[c.a, c.p[0]], [c.b, c.p[c.p.length - 1]]]) if (id) { const b = B.bar(id, c.kv), t = b.v ? q[1] : q[0]; assert.equal(b.v ? q[0] : q[1], b.c); assert.ok(t >= b.a && t <= b.b, `${c.a} ${c.b} misses ${id}`); }
    c.mid.forEach(m => assert.ok(segs(c.p).some(s => onSeg(m.at, s)), m.name + ' is not on its circuit'));
    for (const b of B.bars) if (b.kv === c.kv && b.id !== c.a && b.id !== c.b) segs(c.p).forEach(([p, q]) => { const r = b.v ? [b.c, b.a, b.c, b.b] : [b.a, b.c, b.b, b.c]; assert.ok(!(Math.min(p[0], q[0]) <= r[2] && Math.max(p[0], q[0]) >= r[0] && Math.min(p[1], q[1]) <= r[3] && Math.max(p[1], q[1]) >= r[1]), `${c.a} ${c.b} runs through ${b.id}`); });
  }
});
test('stations on one circuit are drawn on one circuit, with the same names in both files', () => {
  G.view('K').lines.forEach(l => { const a = l.on.flatMap(s => s.names).sort(), b = B.ckts.filter(c => c.kv === l.kv && pair(c, l.a, l.b)).flatMap(c => c.mid.map(m => m.name)).sort(); assert.deepEqual(a, b, `${l.a} ${l.b}`); });
  G.lines.forEach(l => l.on.forEach(s => assert.ok(s.c <= l.n && s.names.every(Boolean))));
});
test('a LILO not charged yet is two legs on the live line, never a second line', () => {
  for (const o of G.LILO) {
    const legs = B.ckts.filter(c => c.a === o.at && !c.b), live = B.ckts.filter(c => c.kv === o.kv && pair(c, o.a, o.b)); assert.equal(legs.length, 2); assert.ok(live.length);
    const hit = legs.map(c => live.findIndex(x => segs(x.p).some(s => onSeg(c.p[c.p.length - 1], s)))); assert.ok(hit[0] >= 0 && hit[0] === hit[1], 'both legs on the same circuit');
    assert.ok(!G.lines.some(l => pair(l, o.at, o.a) || pair(l, o.at, o.b)), o.at);
  }
  assert.equal(G.lines.find(l => l.a === 'karjat' && l.b === 'puneeast').state, 'plan');
});
test('no reading file is kept in this public repo', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  walk(path.join(__dirname, '..')).filter(f => f.endsWith('.json')).forEach(f => assert.ok(!fs.readFileSync(f, 'utf8').includes('karjat-reading'), f));
});
