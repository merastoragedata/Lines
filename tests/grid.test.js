// Run: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = require('../grid-data.js'), M = require('../network-model.js');
const at = (v, id, kv, state = 'on') => G.view(v).lines.filter(l => (l.a === id || l.b === id) && l.kv === kv && l.state === state).reduce((s, l) => s + l.n, 0);

test('every line joins two known substations that have that voltage', () => {
  G.lines.forEach(l => { for (const e of [l.a, l.b]) assert.ok(G.byId[e] && G.byId[e].kv.includes(l.kv), `${l.a} ${l.b} ${l.kv}`); assert.ok(l.n >= 1 && l.a !== l.b); });
});
for (const v of ['K', 'S']) test(`view ${v}: no loose substations, no line twice, no two in one place`, () => {
  const { nodes, lines } = G.view(v), used = new Set(lines.flatMap(l => [l.a, l.b])); nodes.forEach(n => assert.ok(used.has(n.id), n.id));
  const keys = lines.map(l => [l.a, l.b].sort().join() + l.kv + l.state + (l.only && l.via)); assert.equal(new Set(keys).size, keys.length);
  nodes.forEach((a, i) => nodes.slice(i + 1).forEach(b => assert.ok(Math.hypot(a[v][0] - b[v][0], a[v][1] - b[v][1]) > 0.9, `${a.id} ${b.id}`)));
});
test('Karjat has four 400 kV and six 220 kV circuits in both views, as on its SCADA screen', () => {
  for (const v of ['K', 'S']) { assert.equal(at(v, 'karjat', 400), 4); assert.equal(at(v, 'karjat', 220), 6); }
});
test('the diagram and the outage study agree on what is connected to Karjat', () => {
  const study = (kv, grp) => M.LINES.filter(l => l.karjat && l.kind === 'line' && l.kv === kv && !!l.group === grp).length;
  assert.equal(at('K', 'karjat', 400), study(400, false)); assert.equal(at('K', 'karjat', 220), study(220, false)); assert.equal(at('K', 'karjat', 400, 'plan'), study(400, true));
});
test('Kallam loop and Pune East are shown as not charged', () => {
  for (const o of ['kallam', 'puneeast']) assert.equal(G.lines.find(l => l.a === 'karjat' && l.b === o).state, 'plan');
});
test('no reading file is kept in this public repo', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  walk(path.join(__dirname, '..')).filter(f => f.endsWith('.json')).forEach(f => assert.ok(!fs.readFileSync(f, 'utf8').includes('karjat-reading'), f));
});
