/* Contacts (with editing), Weather, Substations, and the switch between pages. */
(function () {
  'use strict';
  const D = LineData, G = Geo, C = Contacts, W = Weather, { icon, esc } = Lines, K = Desk, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const root = $('#root'), head = (t, s) => `<header class="top">${Lines.top(t, s)}</header>`;
  const save = (name, type, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const csv = rows => '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join()).join('\r\n');
  const stamp = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  // ---------- edit one line's contacts
  K.edit = function (id, done) {
    const l = K.byId(id), rows = C.st.lines[id].map(t => ({ teamName: t.teamName, office: t.office, members: t.members.map(m => ({ ...m, was: m })) })), offices = [...new Set(l.segs.map(s => s[1]))];
    const blank = () => ({ name: '', post: '', mobile: '' });
    if (!rows.length) rows.push({ teamName: 'Team 1', office: offices[0], members: [blank()] });
    Lines.modal('<div class="ed"></div>', 'Edit contacts', (m, close) => {
      m.classList.add('ed-m'); const el = $('.ed', m); let all = true;
      const changes = () => rows.flatMap(t => t.members).filter(x => x.was && (x.name !== x.was.name || x.post !== x.was.post || C.digits(x.mobile) !== C.digits(x.was.mobile)));
      const others = () => [...new Set(changes().flatMap(x => C.alsoOn(C.st.lines, id, x.was)))];
      const also = () => { const o = others(), a = $('.also', el); a.hidden = !o.length; $('span', a).textContent = `Make the same change on ${o.map(k => K.nameOf(K.byId(k))).join(', ')}`; };
      const draw = () => {
        el.innerHTML = `<h2>Contacts for ${esc(l.name)}</h2><p class="note">${C.st.shared ? 'Everyone who opens this site will see the change.' : 'Changes are saved in this browser only. Other people keep seeing the starting list until the shared sheet is connected.'}</p>
        ${rows.map((t, ti) => `<fieldset><legend class="vh">Team ${ti + 1}</legend><div class="ed-t"><label>Team<input data-t="${ti}" data-f="teamName" value="${esc(t.teamName)}" maxlength="40"></label><label>LMSD section<select data-t="${ti}" data-f="office">${offices.map(o => `<option${o === t.office ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label><button type="button" class="btn ghost sm" data-delt="${ti}">Remove team</button></div>
          ${t.members.map((x, mi) => `<div class="ed-r">${[['name', 'Name', 60], ['post', 'Post', 30], ['mobile', 'Mobile', 16]].map(([f, n, max]) => `<label>${n}<input data-t="${ti}" data-m="${mi}" data-f="${f}" value="${esc(x[f])}" maxlength="${max}"${f === 'mobile' ? ' inputmode="tel"' : ''}><small class="err"></small></label>`).join('')}<button type="button" class="btn ghost sm" data-delm="${ti},${mi}" aria-label="Remove ${esc(x.name) || 'this person'}">${icon('x')}</button></div>`).join('')}
          ${t.members.length < C.MAX.members ? `<button type="button" class="btn sm" data-addm="${ti}">${icon('plus')}Add person</button>` : ''}</fieldset>`).join('')}
        ${rows.length < C.MAX.teams ? `<button type="button" class="btn sm" data-addt>${icon('plus')}Add team</button>` : ''}
        <label class="also" hidden><input type="checkbox"${all ? ' checked' : ''}><span></span></label>${C.st.shared ? '<label class="pin">Edit PIN<input type="password" id="pin" autocomplete="current-password"></label>' : ''}<div class="err big" role="alert"></div>
        <div class="row end"><button type="button" class="btn" data-close>Cancel</button><button type="button" class="btn pri" data-save>Save contacts</button></div>`; also();
      };
      draw();
      el.addEventListener('input', e => { const d = e.target.dataset; if (e.target.type === 'checkbox') { all = e.target.checked; return; } if (!d.f) return; const t = rows[d.t]; if (d.m === undefined) t[d.f] = e.target.value; else { t.members[d.m][d.f] = e.target.value; const s = e.target.nextElementSibling; if (s) s.textContent = ''; } also(); });
      el.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset, pin = $('#pin', el) && $('#pin', el).value;
        const foc = s => { draw(); if ($('#pin', el)) $('#pin', el).value = pin; const f = $(s, el); if (f) f.focus(); };
        if ('addt' in d) { rows.push({ teamName: 'Team ' + (rows.length + 1), office: offices[Math.min(rows.length, offices.length - 1)], members: [blank()] }); foc(`[data-t="${rows.length - 1}"][data-m="0"]`); }
        else if (d.addm) { rows[d.addm].members.push(blank()); foc(`[data-t="${d.addm}"][data-m="${rows[d.addm].members.length - 1}"]`); }
        else if (d.delt) { rows.splice(d.delt, 1); foc('[data-addt]'); }
        else if (d.delm) { const [t, x] = d.delm.split(','); rows[t].members.splice(x, 1); foc(`[data-addm="${t}"]`); }
        else if ('save' in d) {
          const r = C.clean(rows), big = $('.err.big', el); $$('.ed-r .err', el).forEach(x => { x.textContent = ''; }); big.textContent = '';
          if (r.errors.length) { r.errors.forEach(([t, x, f, msg]) => { $(`[data-t="${t}"][data-m="${x}"][data-f="${f}"]`, el).nextElementSibling.textContent = msg; }); const [t, x, f] = r.errors[0]; $(`[data-t="${t}"][data-m="${x}"][data-f="${f}"]`, el).focus(); return; }
          let lines = { ...C.st.lines, [id]: r.teams };
          if (all) lines = C.spread(lines, id, changes().map(x => [x.was, { name: x.name.replace(/\s+/g, ' ').trim(), post: x.post.trim(), mobile: C.digits(x.mobile) }]));
          b.disabled = true; b.textContent = 'Saving…';
          try { await C.save(lines, pin); close(); Lines.toast(C.st.shared ? 'Contacts saved for everyone' : 'Contacts saved in this browser'); if (done) done(); } catch (err) { big.textContent = err.message; b.disabled = false; b.textContent = 'Save contacts'; }
        }
      });
    });
  };

  // ---------- contacts
  const ct = { by: 'line', q: '' };
  function contacts() {
    root.innerHTML = `${head('Who maintains each line', 'Call, message or edit the LMSD contacts.')}<div id="src"></div>
      <div class="lbar"><label class="find">${icon('search')}<input id="cq" type="search" placeholder="Name, line, LMSD or number" aria-label="Search contacts" value="${esc(ct.q)}"></label>${K.SEG('By', [['line', 'By line'], ['person', 'By person']], ct.by)}<span class="sp"></span><button class="btn sm" id="ccsv">${icon('download')}Excel (CSV)</button></div><div id="clist" class="clist"></div>`;
    const src = () => {
      const s = C.st, n = D.REGISTER.filter(l => C.edited(l.id)).length;
      $('#src').innerHTML = s.source === 'sheet' ? `<div class="mx-src">${icon('check')}<span>Shared list${s.at ? ', last changed ' + stamp(s.at) : ''}. Editing needs the PIN.</span></div>` : s.shared ? `<div class="mx-src need">${icon('alert')}<span>The shared list could not be reached. Showing the last copy on this device.</span></div>` : n ? `<div class="mx-src need">${icon('info')}<span>${n} line${n > 1 ? 's' : ''} edited in this browser, ${stamp(s.at)}. Other people still see the starting list.</span><button class="btn sm" id="creset">Undo all edits</button></div>` : '';
      const r = $('#creset'); if (r) r.onclick = () => { if (confirm('Remove every contact edit made in this browser and go back to the starting list?')) { C.reset(); draw(); } };
    };
    const draw = () => {
      src(); const q = ct.q.toLowerCase().trim(), hit = s => !q || s.toLowerCase().includes(q) || (q.replace(/\D/g, '').length > 3 && s.replace(/\s/g, '').includes(q.replace(/\D/g, '')));
      let html;
      if (ct.by === 'line') html = D.REGISTER.filter(l => hit([l.name, ...l.segs.map(s => s[1]), ...C.st.lines[l.id].flatMap(t => t.members.flatMap(m => [m.name, m.post, m.mobile]))].join(' | '))).map(l => {
        const teams = C.st.lines[l.id];
        return `<article class="card cl"><div class="cl-h"><span class="kvb k${l.kv}">${l.kv}</span><div><h2><a href="#/line/${l.id}">${esc(l.name)}</a></h2><p class="meta">${K.kmText(l)}${l.planned ? ', planned' : ''}${C.edited(l.id) ? ', edited' : ''}</p></div><button class="btn sm" data-edit="${l.id}" aria-label="Edit contacts for ${esc(l.name)}">${icon('edit')}Edit</button></div>${K.miniStrip(l)}
          ${l.segs.map((s, i) => { const t = teams.filter(x => x.office === s[1]); return `<section class="sec" style="--c:${D.OFFICES[s[1]]}"><h3>${esc(s[1])}<small>km ${i ? l.segs[i - 1][0] : 0} to ${s[0]}</small></h3>${t.flatMap(x => x.members).map(m => K.person(m)).join('') || '<p class="note">No one is listed yet.</p>'}</section>`; }).join('')}${l.byOrder && !C.edited(l.id) ? '<p class="note">Names were matched to these sections by their order in the register. Edit if one is wrong.</p>' : ''}</article>`;
      }).join('');
      else {
        const ppl = new Map(); D.REGISTER.forEach(l => C.st.lines[l.id].forEach(t => t.members.forEach(m => { const k = m.name + m.mobile, p = ppl.get(k) || { m, on: [] }; p.on.push([l, t.office]); ppl.set(k, p); })));
        html = [...ppl.values()].filter(p => hit([p.m.name, p.m.post, p.m.mobile, ...p.on.flatMap(([l, o]) => [l.name, o])].join(' | '))).sort((a, b) => a.m.name.localeCompare(b.m.name)).map(p => `<article class="card cl">${K.person(p.m)}<div class="ppl">${p.on.map(([l, o]) => `<a href="#/line/${l.id}" style="--c:${D.OFFICES[o] || '#64748B'}">${esc(K.nameOf(l))}</a>`).join('')}</div><button class="btn sm" data-edit="${p.on[0][0].id}" aria-label="Edit ${esc(p.m.name)}">${icon('edit')}Edit</button></article>`).join('');
      }
      $('#clist').innerHTML = html || '<p class="empty">No contact matches this search.</p>';
    };
    $('#cq').oninput = e => { ct.q = e.target.value; draw(); };
    $$('[data-by]').forEach(b => { b.onclick = () => { ct.by = b.dataset.by; $$('[data-by]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; });
    $('#clist').onclick = e => { const b = e.target.closest('[data-edit]'); if (b) K.edit(b.dataset.edit, draw); };
    $('#ccsv').onclick = () => save('karjat-line-contacts.csv', 'text/csv', csv([['Line', 'Length km', 'Team', 'LMSD', 'Name', 'Post', 'Mobile'], ...D.REGISTER.flatMap(l => C.st.lines[l.id].flatMap(t => t.members.map(m => [l.name, l.km, t.teamName, t.office, m.name, m.post, m.mobile])))]));
    draw(); redraw = () => { if ($('#clist') && !$('.modal')) draw(); };
  }

  // ---------- weather
  const GL = { sun: '<circle class="g-sun" cx="16" cy="16" r="6"/><g class="g-ray"><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M7 25l3-3M22 10l3-3"/></g>', cloud: '<path class="g-c" d="M9 23a6 6 0 0 1 0-12 8 8 0 0 1 15 3 4.500 4.500 0 0 1-1 9z"/>', rain: '<path class="g-c" d="M9 19a5 5 0 0 1 0-11 8 8 0 0 1 15 2 4.500 4.500 0 0 1-1 9z"/><path class="g-d" d="M11 22l-1.500 5M16.500 22L15 27M22 22l-1.500 5"/>', fog: '<path class="g-c" d="M9 17a5 5 0 0 1 0-10 8 8 0 0 1 15 2 4 4 0 0 1-1 8z"/><path class="g-f" d="M5 21h22M8 25h17"/>', storm: '<path class="g-c" d="M9 18a5 5 0 0 1 0-11 8 8 0 0 1 15 2 4.500 4.500 0 0 1-1 9z"/><path class="g-b" d="M17 15l-4 7h4l-2 6 6-8h-4l2-5z"/>' };
  const glyph = (c, big) => `<svg class="wg${big ? ' big' : ''}" viewBox="0 0 32 32" role="img" aria-label="${W.text(c)}">${GL[W.look(c)]}</svg>`;
  const hh = t => t.slice(11, 16), day = t => new Date(t + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  let spot = 'karjat';
  async function weather() {
    root.innerHTML = `${head('Weather on the lines', 'Next 24 hours along each route, then 16 days for each substation.')}<div id="wx"><div class="skeleton" style="height:330px"></div></div>`;
    await K.wx.ready; const el = $('#wx'); if (!el) return;
    if (K.wx.error) { el.innerHTML = '<p class="card empty">The weather service did not answer. Check the connection and reload the page.</p>'; return; }
    const rows = D.REGISTER.map(l => ({ l, h: K.lineHours(l) })), bad = rows.map(r => ({ ...r, x: r.h.filter(h => h.level) })).filter(r => r.x.length).sort((a, b) => Math.max(...b.x.map(x => x.level)) - Math.max(...a.x.map(x => x.level)));
    el.innerHTML = `<section class="card wx-t"><h2>${bad.length ? `${bad.length} of ${rows.length} lines need watching in the next 24 hours` : 'No weather warning on any line in the next 24 hours'}</h2>
      ${bad.length ? `<ul class="wx-l">${bad.map(r => { const top = r.x.reduce((a, b) => b.level > a.level ? b : a); return `<li><a href="#/line/${r.l.id}">${esc(K.nameOf(r.l))}</a> <em class="lv${top.level}">${esc(top.why[0])}</em> from ${hh(r.x[0].time)}, ${r.x.length} hour${r.x.length > 1 ? 's' : ''} in all</li>`; }).join('')}</ul>` : ''}
      <div class="wmx" tabindex="0" role="region" aria-label="Hour by hour for each line"><table><thead><tr><th>Line</th>${rows[0].h.map((h, i) => `<th>${i % 3 ? '' : hh(h.time).slice(0, 2)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th><a href="#/line/${r.l.id}">${esc(K.nameOf(r.l))}</a></th>${r.h.map((h, i) => `<td><i class="c lv${h.level}" style="--i:${i}" title="${hh(h.time)}: ${esc(h.why.join(', ') || W.text(h.code).toLowerCase())}">${h.level > 1 ? '!' : h.level ? '·' : ''}</i></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="key"><span><i class="c lv0"></i>clear of limits</span><span><i class="c lv1">·</i>watch: gusts 50 km/h, rain 7 mm/h, fog or humidity 95 %</span><span><i class="c lv2">!</i>warning: thunderstorm, gusts 70 km/h, rain 15 mm/h</span></div><p class="note">These limits are this site’s own choice, not MSETCL limits. Each line is checked at four points.</p></section>
      <div class="lbar">${K.SEG('Spot', K.KAR.map(k => [k, esc(K.plain(k))]), spot)}</div><section class="card wx-s" id="ws"></section>`;
    const one = () => {
      const w = K.wx.data[spot], c = w.current, h = W.hours(w), d = w.daily, lo = Math.min(...d.temperature_2m_min), hi = Math.max(...d.temperature_2m_max), y = v => (v - lo) / (hi - lo || 1) * 100;
      $('#ws').innerHTML = `<div class="now">${glyph(c.weather_code, 1)}<div><b>${Math.round(c.temperature_2m)} °C</b><span>${W.text(c.weather_code)} at ${esc(K.plain(spot))}</span></div><dl><div><dt>Wind</dt><dd>${Math.round(c.wind_speed_10m)} km/h</dd></div><div><dt>Gusts</dt><dd>${Math.round(c.wind_gusts_10m)} km/h</dd></div><div><dt>Humidity</dt><dd>${Math.round(c.relative_humidity_2m)} %</dd></div></dl></div>
        <h3>Next 24 hours</h3><div class="hrs" tabindex="0" role="region" aria-label="Next 24 hours">${h.map(x => `<div><span>${hh(x.time).slice(0, 2)}h</span>${glyph(x.code)}<b>${Math.round(x.temp)}°</b><span>${x.chance ?? 0} %</span></div>`).join('')}</div>
        <h3>Next 16 days</h3><div class="days">${d.time.map((t, i) => `<div><span>${i ? day(t) : 'Today'}</span>${glyph(d.weather_code[i])}<span class="pr">${d.precipitation_probability_max[i] ?? '–'} %</span><b>${Math.round(d.temperature_2m_min[i])}°</b><span class="rng"><i style="left:${y(d.temperature_2m_min[i])}%;right:${100 - y(d.temperature_2m_max[i])}%"></i></span><b>${Math.round(d.temperature_2m_max[i])}°</b></div>`).join('')}</div><p class="note">The percentage is the chance of rain. Forecast by Open-Meteo.</p>`;
    };
    $$('[data-spot]').forEach(b => { b.onclick = () => { spot = b.dataset.spot; $$('[data-spot]').forEach(x => x.setAttribute('aria-pressed', x === b)); one(); }; }); one();
  }

  // ---------- substations
  const sb = { q: '', g: 'all', s: 'km', d: 1 };
  function substations() {
    const list = Object.entries(D.SUBSTATIONS).filter(([, s]) => !s.hidden && s.kv !== 'tee').map(([k, s]) => ({ k, s, name: K.plain(k), kv: s.kv === 'planned' ? 'planned' : s.kv, km: G.dist(G.at('karjat'), [s.lat, s.lon]) }));
    root.innerHTML = `${head('Substation positions', 'Coordinates and straight-line distance from Karjat.')}
      <div class="lbar"><label class="find">${icon('search')}<input id="sq" type="search" placeholder="Substation name" aria-label="Search substations" value="${esc(sb.q)}"></label>${K.SEG('Group', [['all', 'All'], ['karjat', 'Connected to Karjat'], ['state400', 'Wider 400 kV'], ['state220', 'Wider 220 kV']], sb.g)}<span class="sp"></span><button class="btn sm" id="scsv">${icon('download')}Excel (CSV)</button><button class="btn sm" id="skml">${icon('download')}Google Earth (KML)</button></div>
      <div class="card tb"><table class="tbl"><thead><tr>${[['name', 'Substation'], ['kv', 'kV'], ['km', 'From Karjat']].map(([k, t]) => `<th data-th="${k}"><button data-s="${k}">${t}</button></th>`).join('')}<th>Coordinates</th><th></th></tr></thead><tbody></tbody></table></div>`;
    const rows = () => list.filter(r => (sb.g === 'all' || r.s.group === sb.g) && r.s.name.toLowerCase().includes(sb.q.toLowerCase().trim())).sort((a, b) => (sb.s === 'name' ? a.name.localeCompare(b.name) : sb.s === 'km' ? a.km - b.km : (parseInt(b.kv) || 0) - (parseInt(a.kv) || 0) || a.km - b.km) * sb.d);
    const draw = () => {
      $('.tb tbody').innerHTML = rows().map(r => `<tr><td><b>${esc(r.name)}</b>${r.s.approx ? ' <span class="apx">approximate</span>' : ''}</td><td>${r.kv}${r.kv === 'planned' ? '' : '<span class="u"> kV</span>'}</td><td class="mono">${r.km < .1 ? '–' : r.km.toFixed(1) + ' km'}</td><td class="mono">${r.s.lat.toFixed(5)}, ${r.s.lon.toFixed(5)}</td><td class="ta"><button class="btn sm" data-cp="${r.s.lat},${r.s.lon}" aria-label="Copy coordinates of ${esc(r.name)}">${icon('copy')}Copy</button><a class="btn sm" href="${K.mapUrl([r.s.lat, r.s.lon])}" target="_blank" rel="noopener" aria-label="Open ${esc(r.name)} in Google Maps">${icon('pin')}Map</a></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No substation matches this search.</td></tr>';
      $$('[data-th]').forEach(t => { if (t.dataset.th === sb.s) t.setAttribute('aria-sort', sb.d > 0 ? 'ascending' : 'descending'); else t.removeAttribute('aria-sort'); });
    };
    $('#sq').oninput = e => { sb.q = e.target.value; draw(); };
    root.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.group) { sb.g = d.group; $$('[data-group]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }
      if (d.s) { sb.d = sb.s === d.s ? -sb.d : 1; sb.s = d.s; draw(); }
      if (d.cp) { try { await navigator.clipboard.writeText(d.cp); Lines.toast('Coordinates copied'); } catch { Lines.toast(d.cp); } }
    };
    $('#scsv').onclick = () => save('karjat-substations.csv', 'text/csv', csv([['Substation', 'kV', 'Latitude', 'Longitude', 'km from Karjat', 'Position'], ...rows().map(r => [r.name, r.kv, r.s.lat, r.s.lon, r.km.toFixed(1), r.s.approx ? 'approximate' : ''])]));
    $('#skml').onclick = () => save('karjat-lines.kml', 'application/vnd.google-earth.kml+xml', `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>400 kV Karjat lines (approximate routes)</name>${list.map(r => `<Placemark><name>${esc(r.s.name)}</name><Point><coordinates>${r.s.lon},${r.s.lat}</coordinates></Point></Placemark>`).join('')}${D.REGISTER.map(l => `<Placemark><name>${esc(l.name)}</name><LineString><tessellate>1</tessellate><coordinates>${G.drawn(l).map(p => p[1] + ',' + p[0]).join(' ')}</coordinates></LineString></Placemark>`).join('')}</Document></kml>`);
    draw();
  }

  // ---------- pages
  const PAGES = { contacts, weather, substations }, OLD = { lmsd: ['', 'office'], statewide: ['', 'wide'], maintenance: ['contacts'], teams: ['contacts'], coordinates: ['substations'] };
  let now = null, redraw = null;
  function route() {
    const [a, id, km] = location.hash.replace(/^#\/?/, '').split('/');
    if (OLD[a]) { if (OLD[a][1]) K.st[OLD[a][1]] = true; location.replace('#/' + OLD[a][0]); return; }
    const page = PAGES[a] ? a : 'desk';
    if (page !== now) {
      K.leave(); root.onclick = null; redraw = null; now = page; if (page === 'desk') K.mount(root); else PAGES[page]();
      root.className = ''; void root.offsetWidth; root.className = 'enter'; scrollTo(0, 0);
      const t = { desk: 'Line desk', contacts: 'Contacts', weather: 'Weather', substations: 'Substations' }[page]; document.title = t + ' · 400 kV Karjat lines';
    }
    if (page === 'desk') K.select(a === 'line' ? id : null, km);
  }
  Lines.items = () => [...D.REGISTER.map(l => ({ ic: 'pin', label: l.name, run: () => { location.hash = '#/line/' + l.id; } })),
    ...[...new Map(D.REGISTER.flatMap(l => C.st.lines[l.id].flatMap(t => t.members.map(m => [m.name + m.mobile, m])))).values()].map(m => ({ ic: 'phone', label: `${m.name}, ${m.post}, ${K.nice(m.mobile)}`, run: () => { ct.q = m.name; ct.by = 'person'; if (now === 'contacts') contacts(); else location.hash = '#/contacts'; } }))];
  C.load(); addEventListener('hashchange', route); route();
  C.sync().catch(() => {}).then(() => { if (redraw) redraw(); });
})();
