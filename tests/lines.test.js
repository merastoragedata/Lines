// Run: node --test tests/*.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const D = require('../data.js'), G = require('../geo.js'), C = require('../contacts.js'), W = require('../weather.js'), M = require('../network-model.js');
const L = id => D.REGISTER.find(l => l.id === id);

test('register: routes, sections and outage links all exist', () => {
  D.REGISTER.forEach(l => {
    l.paths.forEach(k => assert.ok(D.LINES.some(x => x.key === k), k)); assert.ok(D.SUBSTATIONS[l.end]);
    assert.equal(l.segs[l.segs.length - 1][0], l.km); l.segs.forEach((s, i) => { assert.ok(D.OFFICES[s[1]], s[1]); if (i) assert.ok(s[0] > l.segs[i - 1][0]); });
    l.trip.forEach(id => assert.ok(M.LINES.some(x => x.id === id), id)); l.teams.forEach(t => assert.ok(D.OFFICES[t.office]));
  });
  D.LINES.forEach(l => assert.ok(D.SUBSTATIONS[l.from] && D.SUBSTATIONS[l.to] && l.path.length > 1, l.key));
});
test('km 0 is Karjat, full length is the far end, and the pin moves forward', () => {
  D.REGISTER.forEach(l => { assert.ok(G.dist(G.point(l, 0), G.at('karjat')) < 0.01); assert.ok(G.dist(G.point(l, l.km), G.at(l.end)) < 0.01, l.id); assert.ok(G.dist(G.point(l, l.km * .4), G.point(l, l.km * .6)) > l.km * .1); });
  assert.ok(G.dist(G.point(L('girawali'), 8), G.at('lilo')) < 0.01, 'tee');
});
test('office at a distance, with the neighbour near a boundary', () => {
  const g = L('girawali');
  assert.equal(G.office(g, 20).name, 'LMSD Lonikand'); assert.equal(G.office(g, 60).name, '400 kV LMSD Lamboti'); assert.equal(G.office(g, 214.6).name, 'LMSD Girwali');
  assert.equal(G.office(g, 60).near, null); assert.equal(G.office(g, 36).near, '400 kV LMSD Lamboti'); assert.equal(G.office(g, 39).near, 'LMSD Lonikand'); assert.equal(G.office(g, 86).near, 'LMSD Girwali');
  assert.equal(G.office(L('jeur'), 1).near, null);
});
test('register lengths that cannot be trusted are found', () => {
  assert.deepEqual(Object.fromEntries(D.REGISTER.map(l => [l.id, G.check(l).kind])), { girawali: 'ok', lonikand: 'straight', ahilyanagar: 'ok', belwandi: 'route', bhigwan: 'ok', shirsuphal: 'short', jeur: 'ok', puneeast: 'about' });
});
test('search limit holds every point that the length allows, and the pin', () => {
  const l = L('jeur'), km = 25, r = G.limits(l, km), pin = G.point(l, km), a = G.at('karjat'), b = G.at('jeur');
  assert.ok(G.dist(pin, a) <= km && G.dist(pin, b) <= l.km - km);
  let far = 0; for (let la = 18; la < 18.8; la += .01) for (let lo = 74.6; lo < 75.4; lo += .01) { const p = [la, lo]; if (G.dist(p, a) <= km && G.dist(p, b) <= l.km - km) far = Math.max(far, G.dist(p, pin)); }
  assert.ok(r.off >= far - 0.6 && r.off < far + 1.5, r.off + ' vs ' + far); assert.equal(G.limits(L('shirsuphal'), 5), null);
});

const person = { name: 'A B', post: 'AE', mobile: '9876543210' };
test('contacts: numbers tidied, mistakes reported, empty rows dropped', () => {
  for (const m of ['+91 98765 43210', '098765-43210', '919876543210', '9876543210']) assert.equal(C.digits(m), '9876543210');
  const r = C.clean([{ teamName: '', office: 'x', members: [{ ...person, mobile: '+91 98765 43210' }, { name: '', post: '', mobile: '' }] }, { teamName: 'T', members: [{}] }]);
  assert.deepEqual(r, { teams: [{ teamName: 'Team 1', office: 'x', members: [person] }], errors: [] });
  assert.deepEqual(C.clean([{ members: [{ name: '', post: '', mobile: '123' }, { name: '=HYPERLINK()', mobile: '9876543210' }] }]).errors.map(e => e.slice(0, 3)), [[0, 0, 'name'], [0, 0, 'mobile'], [0, 1, 'name']]);
});
test('contacts: one change can follow the person to other lines', () => {
  const all = C.first(), mali = all.bhigwan[0].members[0];
  assert.deepEqual(C.alsoOn(all, 'bhigwan', mali), ['shirsuphal', 'jeur']);
  const n = C.spread(all, 'bhigwan', [[mali, person]]); assert.deepEqual(n.jeur[0].members[0], person); assert.deepEqual(n.bhigwan, all.bhigwan); assert.equal(all.jeur[0].members[0].name, 'Mali');
});
test('weather: watch levels, hours from now, worst along a line', () => {
  const ok = { code: 1, gust: 20, rain: 0, rh: 60 };
  assert.equal(W.watch(ok).level, 0); assert.equal(W.watch({ ...ok, code: 95 }).level, 2); assert.equal(W.watch({ ...ok, gust: 55 }).level, 1); assert.equal(W.watch({ ...ok, rh: 97 }).level, 1); assert.equal(W.watch({ ...ok, rh: 97, rain: 2 }).level, 0);
  const n = 48, f = v => Array(n).fill(v), w = { current: { time: '2027-01-01T14:45' }, hourly: { time: Array.from({ length: n }, (_, i) => `2027-01-0${1 + (i / 24 | 0)}T${String(i % 24).padStart(2, '0')}:00`), temperature_2m: f(20), weather_code: f(1), precipitation_probability: f(0), precipitation: f(0), wind_gusts_10m: f(10), relative_humidity_2m: f(50) } };
  const h = W.hours(w); assert.equal(h[0].time, '2027-01-01T14:00'); assert.equal(h.length, 24);
  assert.equal(W.worst([h, h.map((x, i) => ({ ...x, level: i === 3 ? 2 : 0 }))])[3].level, 2);
});

// ---- the Google script, run against a small stand-in for Google's services
function google(pin) {
  const props = { EDIT_PIN: pin }, cache = {}, sheets = {};
  const sheet = () => { let d = []; return { clear() { d = []; }, setName() {}, setFrozenRows() {}, getLastRow: () => d.length, getDataRange: () => ({ getValues: () => d.length ? d.map(r => [...r]) : [['']] }), getRange: (r, c, h, w) => { const o = { setNumberFormat: () => o, setValues: v => { assert.equal(v.length, h); v.forEach((x, i) => { assert.equal(x.length, w); d[r - 1 + i] = [...x]; }); return o; } }; return o; } }; };
  const ss = { getId: () => 'id', getSheets: () => [sheets.Contacts = sheets.Contacts || sheet()], getSheetByName: n => sheets[n] || null, insertSheet: n => sheets[n] = sheet() };
  const ctx = { PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) }, CacheService: { getScriptCache: () => ({ get: k => cache[k], put: (k, v) => { cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, SpreadsheetApp: { create: () => ss, openById: () => ss }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../code.gs'), 'utf8'), ctx);
  return { get: () => ctx.doGet({ parameter: { action: 'init' } }), post: b => ctx.doPost({ postData: { contents: JSON.stringify({ action: 'save', ...b }) } }), sheets };
}
test('sheet: saving needs the PIN and gives back exactly what was saved', () => {
  const g = google('secret1'), lines = C.first(); assert.deepEqual(g.get().lines, {});
  assert.match(g.post({ pin: 'no', lines }).error, /Wrong PIN/); assert.deepEqual(g.get().lines, {});
  const r = g.post({ pin: 'secret1', lines, was: null }); assert.equal(r.ok, true, r.error); assert.deepEqual(r.lines, lines); assert.deepEqual(C.accept(g.get().lines), lines);
  assert.match(g.post({ pin: 'secret1', lines, was: 'older' }).error, /Someone else/);
  assert.equal(g.post({ pin: 'secret1', lines, was: r.at }).ok, true); assert.ok(g.sheets.History.getLastRow() > 5);
});
test('sheet: bad content, guessing and a missing PIN are refused', () => {
  const g = google('secret1'), bad = C.first(); bad.jeur[0].members[0].name = '=IMPORTXML("x")'; assert.match(g.post({ pin: 'secret1', lines: bad }).error, /not allowed/);
  for (let i = 0; i < 10; i++) g.post({ pin: i }); assert.match(g.post({ pin: 'secret1', lines: C.first() }).error, /Too many wrong/);
  assert.match(google(undefined).post({ pin: undefined, lines: C.first() }).error, /EDIT_PIN/);
});
