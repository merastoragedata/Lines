/* Who to call for each line: starting list from data.js, edits saved in this browser,
   and in the shared Google Sheet once CONTACTS_API is set in data.js. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./data.js')); else root.Contacts = make(root.LineData, root); })(typeof self !== 'undefined' ? self : this, function (D, win) {
  'use strict';
  const KEY = 'lines.contacts.v1', copy = x => JSON.parse(JSON.stringify(x));
  const MAX = { teams: 5, members: 5 };
  const first = () => Object.fromEntries(D.REGISTER.map(l => [l.id, copy(l.teams)]));
  const digits = m => String(m || '').replace(/\D/g, '').replace(/^(0091|91)(?=\d{10}$)/, '').replace(/^0(?=[6-9]\d{9}$)/, '');
  const text = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const same = (a, b) => text(a.name) === text(b.name) && digits(a.mobile) === digits(b.mobile);

  /** Tidy one line's teams. Empty rows are dropped. Returns { teams, errors: [[team index, member index, field, message]] }. */
  function clean(teams) {
    const errors = [], out = [];
    teams.forEach((t, ti) => {
      const members = [];
      t.members.forEach((m, mi) => {
        const r = { name: text(m.name, 60), post: text(m.post, 30), mobile: digits(m.mobile) };
        if (!r.name && !r.post && !r.mobile) return;
        if (!r.name) errors.push([ti, mi, 'name', 'Enter a name']);
        if (/^[=+@-]/.test(r.name)) errors.push([ti, mi, 'name', 'A name cannot start with this sign']);
        if (/^[=+@-]/.test(r.post)) errors.push([ti, mi, 'post', 'A post cannot start with this sign']);
        if (!/^\d{10,11}$/.test(r.mobile)) errors.push([ti, mi, 'mobile', 'Enter a 10-digit mobile number']);
        members.push(r);
      });
      let name = text(t.teamName, 36).replace(/^[=+@-]+/, '') || 'Team ' + (ti + 1); const base = name; for (let n = 2; out.some(x => x.teamName === name); n++) name = `${base} (${n})`;
      if (members.length) out.push({ teamName: name, office: t.office || '', members });
    });
    return { teams: out, errors };
  }
  /** Other lines that list the same person. */
  const alsoOn = (all, id, person) => Object.keys(all).filter(k => k !== id && all[k].some(t => t.members.some(m => same(m, person))));
  /** Carry changed people over to the other lines. changes: [[person before, person after]]. */
  function spread(all, id, changes) {
    const out = copy(all);
    Object.keys(out).forEach(k => { if (k !== id) out[k].forEach(t => { t.members = t.members.map(m => { const c = changes.find(([b]) => same(b, m)); return c ? { ...c[1] } : m; }); }); });
    return out;
  }
  // keep only lines this site knows, in the shape it expects
  const accept = lines => { const base = first(); Object.keys(base).forEach(k => { if (lines && Array.isArray(lines[k])) base[k] = clean(lines[k].filter(t => t && Array.isArray(t.members)).slice(0, MAX.teams)).teams; }); return base; };

  const box = { get: () => { try { return JSON.parse(win.localStorage.getItem(KEY)); } catch { return null; } }, set: v => { try { if (v) win.localStorage.setItem(KEY, JSON.stringify(v)); else win.localStorage.removeItem(KEY); return true; } catch { return false; } } };
  const shared = /^https:\/\/script\.google\.com\//.test(D.CONTACTS_API);
  const st = { shared, lines: first(), at: null, source: 'start' };   // source: start | device | sheet | offline
  function load() {
    const b = win ? box.get() : null;
    if (b && b.lines) { st.lines = accept(b.lines); st.at = b.at; st.source = shared ? 'offline' : 'device'; }
  }
  async function call(opt, q = '') {
    const r = await win.fetch(D.CONTACTS_API + q, opt); if (!r.ok) throw new Error('The sheet did not answer (' + r.status + ').');
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'The sheet refused the change.'); return j;
  }
  const take = j => { if (j.lines && Object.keys(j.lines).length) { st.lines = accept(j.lines); st.at = j.at; box.set({ lines: st.lines, at: j.at }); } st.source = 'sheet'; };
  async function sync() { if (!shared) return false; take(await call(undefined, '?action=get')); return true; }
  /** Save all lines. With the sheet connected it needs the edit PIN and nothing changes here unless the sheet accepted it. */
  async function save(lines, pin) {
    if (shared) { take(await call({ method: 'POST', body: JSON.stringify({ action: 'save', pin, lines, was: st.at }) })); return; }
    const at = new Date().toISOString(); if (!box.set({ lines, at })) throw new Error('This browser does not allow saving. Turn off private mode and try again.');
    st.lines = copy(lines); st.at = at; st.source = 'device';
  }
  const reset = () => { box.set(null); st.lines = first(); st.at = null; st.source = 'start'; };
  const edited = id => JSON.stringify(clean(st.lines[id]).teams) !== JSON.stringify(clean(first()[id]).teams);
  /** Teams for a section of a line. Falls back to every team of the line. */
  const forOffice = (id, name) => { const t = st.lines[id].filter(x => x.office === name); return t.length ? { teams: t, exact: true } : { teams: st.lines[id], exact: false }; };
  return { MAX, st, load, sync, save, reset, clean, digits, alsoOn, spread, same, edited, forOffice, accept, first };
});
