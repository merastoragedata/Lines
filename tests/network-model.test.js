// Run: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert');
const M = require('../network-model.js');
const V = M.VARIANTS[0], prior = Float64Array.from(M.BUSES, b => b.inj);
const near = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} ${a} vs ${b}`);
const sumAt = (bus, f) => M.LINES.reduce((s, l) => s + (f[l.id] === undefined ? 0 : l.from === bus ? f[l.id] : l.to === bus ? -f[l.id] : 0), 0);

test('line ids are unique and refer to real buses', () => {
  assert.equal(new Set(M.LINES.map(l => l.id)).size, M.LINES.length);
  M.LINES.forEach(l => assert.ok(l.from in M.busIx && l.to in M.busIx && M.reactance(l) > 0, l.id));
});
test('power balances at every bus without a boundary tie', () => {
  const { f } = M.flows(M.inService(), prior, V);
  M.BUSES.filter(b => !b.tie && !b.planned).forEach(b => near(sumAt(b.id, f), b.inj, 1e-6, b.id));
});
test('identical parallel circuits share equally', () => {
  const { f } = M.flows(M.inService(), prior, V);
  near(f['karjat4-girawali4-1'], f['karjat4-girawali4-2'], 1e-9);
});
test('outage result agrees with the independent LODF formula', () => {
  const k = 'karjat4-girawali4-1', base = M.flows(M.inService(), prior, V).f, l = M.byId[k];
  const inj = prior.slice(); inj[M.busIx[l.from]] += 100; inj[M.busIx[l.to]] -= 100;
  const s = M.flows(M.inService(), inj, V).f, post = M.flows(M.inService([], [k]), prior, V).f;
  const pk = (s[k] - base[k]) / 100;
  for (const m of M.KARJAT.filter(x => x !== k)) near(post[m], base[m] + (s[m] - base[m]) / 100 / (1 - pk) * base[k], 1e-6, m);
});
test('calibration reproduces consistent readings in every variant', () => {
  const z = { 'karjat4-girawali4-1': -400, 'karjat4-girawali4-2': -400, 'karjat4-lonikand2-1': 150, 'karjat4-lonikand2-2': 150, 'ict-karjat4-1': 250, 'ict-karjat4-2': 250,
    'karjat2-sonewadi': 120, 'karjat2-belwandi': 80, 'karjat2-shirsuphal': 70, 'karjat2-bhigwan': 90, 'karjat2-jeur-1': 70, 'karjat2-jeur-2': 70 };
  M.prepare(z).forEach(p => { const f = M.flows(M.inService(), p.inj, p.v).f; for (const id in z) near(f[id], z[id], 3, id); });
});
test('partial readings work and no readings leaves the assumptions alone', () => {
  const p = M.calibrate({ 'karjat2-bhigwan': 100 }, V); near(M.flows(M.inService(), p, V).f['karjat2-bhigwan'], 100, 3);
  assert.deepEqual([...M.calibrate({}, V)], [...prior]);
});
test('a substation cut off from every path is reported dark', () => {
  const r = M.flows(M.inService([], ['karjat2-belwandi', 'belwandi-sonewadi']), prior, V);
  assert.deepEqual(r.dark, ['belwandi']); near(r.lost, 90, 1e-9);
});
test('tripping every Karjat element solves without error', () => {
  const r = M.flows(M.inService([], M.KARJAT), prior, V);
  assert.ok(r.dark.includes('karjat4') && r.dark.includes('karjat2'));
});
test('Kallam replaces the direct Girawali circuits', () => {
  const ids = M.inService(['kallam']).map(l => l.id);
  assert.ok(!ids.includes('karjat4-girawali4-1') && ids.includes('karjat4-kallam-1') && ids.includes('kallam-girawali4-2'));
});
test('every switchable group solves alone and together', () => {
  const p = M.prepare({}), all = M.GROUPS.map(g => g.id);
  [...all.map(g => [g]), all].forEach(g => Object.values(M.scenario(p, g, []).res).forEach(r => assert.ok(r.after === undefined || Number.isFinite(r.after))));
});
test('low voltage raises percentage loading', () => {
  const l = M.byId['karjat4-girawali4-1'];
  near(M.loading(l, 700, { v400: 380 }) / M.loading(l, 700, {}), 400 / 380, 1e-9);
});
test('ranking covers all single and double Karjat outages', () => {
  const p = M.prepare({}), n = M.KARJAT.length;
  assert.equal(M.rank(p, [], 1).length, n); assert.equal(M.rank(p, [], 2).length, n * (n - 1) / 2);
});
test('an element out of service at the reading stays out of the starting network, and can be closed', () => {
  const z = { 'karjat4-girawali4-1': -400, 'karjat4-girawali4-2': -400, 'karjat4-lonikand2-1': 300, 'karjat4-lonikand2-2': 300, 'ict-karjat4-1': 100, 'ict-karjat4-2': 100,
    'karjat2-sonewadi': -10, 'karjat2-belwandi': 10, 'karjat2-shirsuphal': 150, 'karjat2-jeur-1': 25, 'karjat2-jeur-2': 25 }, off = ['karjat2-bhigwan'];
  const p = M.prepare(z, off), s = M.scenario(p, [], off).res;
  for (const id in z) near(s[id].after, z[id], 3, id);
  assert.equal(s['karjat2-bhigwan'].after, undefined);
  const c = M.scenario(p, [], []).res; assert.ok(c['karjat2-bhigwan'].after > 0 && c['karjat2-shirsuphal'].after < 150);
  assert.equal(M.rank(p, [], 1).length, M.KARJAT.length - 1);
});
test('normally open points are out until closed', () => {
  const ids = g => M.inService(g).map(l => l.id);
  assert.ok(!ids([]).includes('jeur-karkambh') && ids(['vssk']).includes('jeur-karkambh') && !ids([]).includes('pandharw-pandharpur'));
});
