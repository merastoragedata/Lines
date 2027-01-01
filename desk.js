/* Line desk: map, LMSD sections and who to call for each line. */
(function () {
  'use strict';
  const D = LineData, G = Geo, C = Contacts, { icon, esc } = Lines, $ = (s, p = document) => p.querySelector(s);
  const byId = id => D.REGISTER.find(l => l.id === id);
  const plain = k => D.SUBSTATIONS[k].name.replace(/^[\d/]+ kV /, '').replace(/ SS\b/, '').replace(' (I & II)', '');
  const kmText = l => `${l.about ? 'about ' : ''}${l.km} km`;
  const KV = { 400: '#5457E5', 765: '#5457E5', 220: '#0369A1' };
  const nameOf = l => plain(l.end), mapUrl = p => `https://www.google.com/maps?q=${p[0].toFixed(5)},${p[1].toFixed(5)}`;
  const isMobile = m => /^[6-9]\d{9}$/.test(m), nice = m => m.length === 10 ? m.slice(0, 5) + ' ' + m.slice(5) : m;

  // ---------- weather shared by all pages
  const KAR = Object.keys(D.SUBSTATIONS).filter(k => D.SUBSTATIONS[k].group === 'karjat' && !D.SUBSTATIONS[k].hidden && D.SUBSTATIONS[k].kv !== 'tee');
  const samples = l => [1, 2].map(i => ({ key: l.id + ':' + i, km: l.km * i / 3 }));
  const POINTS = [...KAR.map(k => ({ key: k, lat: D.SUBSTATIONS[k].lat, lon: D.SUBSTATIONS[k].lon })), ...D.REGISTER.flatMap(l => samples(l).map(s => { const p = G.point(l, s.km); return { key: s.key, lat: p[0], lon: p[1] }; }))];
  const wx = { data: null, error: false };
  wx.ready = Weather.load(POINTS).then(d => { wx.data = d.by; }, () => { wx.error = true; });
  const places = l => [{ key: 'karjat', km: 0 }, ...samples(l), { key: l.end, km: l.km }];
  const lineHours = l => Weather.worst(places(l).map(p => Weather.hours(wx.data[p.key])));

  // ---------- small pieces used on several pages
  const person = m => `<div class="who"><div><b>${esc(m.name)}</b><span>${esc(m.post)}</span></div><a class="tel" href="tel:${isMobile(m.mobile) ? '+91' : ''}${esc(m.mobile)}">${nice(esc(m.mobile))}</a>
    <div class="who-a"><a class="btn sm pri" href="tel:${isMobile(m.mobile) ? '+91' : ''}${esc(m.mobile)}" aria-label="Call ${esc(m.name)}">${icon('phone')}Call</a>${isMobile(m.mobile) ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/91${m.mobile}" aria-label="WhatsApp ${esc(m.name)}">${icon('chat')}WhatsApp</a>` : ''}</div></div>`;
  const miniStrip = l => `<span class="mini" aria-hidden="true">${l.segs.map((s, i) => `<i style="flex:${s[0] - (i ? l.segs[i - 1][0] : 0)};background:${D.OFFICES[s[1]]}"></i>`).join('')}</span>`;

  // ---------- state
  const st = { line: null, base: 'map', mix: 55, wide: false, office: false, wx: true };
  let map, box, layer = {}, tiles = {}, gone = null;

  const SEG = (name, items, on) => `<div class="seg" role="group" aria-label="${name}">${items.map(([v, t]) => `<button data-${name.split(' ')[0].toLowerCase()}="${v}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;

  function mount(root) {
    root.innerHTML = `<header class="top">${Lines.top('Lines from Karjat', 'Pick a line to see its route, its LMSD sections and who to call.')}</header>
    <div class="desk">
      <section class="desk-l">
        <div class="mapbox"><div id="map" aria-label="Map of the lines from 400 kV Karjat"></div>
          <div class="ctl">${SEG('Base map', [['map', 'Map'], ['hybrid', 'Hybrid'], ['sat', 'Satellite']], st.base)}<label class="mix" hidden>Satellite <input type="range" min="0" max="100" value="${st.mix}" aria-label="Satellite strength"></label></div>
          <div class="ctl low"><button class="btn sm" data-tog="wide" aria-pressed="${st.wide}">Statewide</button><button class="btn sm" data-tog="office" aria-pressed="${st.office}">LMSD colours</button><button class="btn sm" data-tog="wx" aria-pressed="${st.wx}">Weather</button><button class="btn sm" data-pdf>${icon('download')}PDF</button></div>
        </div>
        <section class="card strip" id="strip" aria-label="Route strip" hidden></section>
        <p class="note">Routes are approximate, drawn from line lengths and known points.</p>
      </section>
      <aside class="card desk-p" id="panel" aria-live="polite"></aside>
    </div>`;
    box = root; layer = {}; tiles = {}; map = null;
    if (window.L) makeMap(); else $('#map').innerHTML = '<p class="empty">The map did not load. Lines and contacts still work.</p>';
    root.addEventListener('click', onClick); $('.mix input').oninput = e => { st.mix = +e.target.value; setBase(); };
    const look = () => { if (map) { drawBase(); drawLine(false); } }; addEventListener('lines:look', look);
    gone = () => { removeEventListener('lines:look', look); root.removeEventListener('click', onClick); if (map) map.remove(); map = null; gone = null; };
    wx.ready.then(() => { if (!box.isConnected || !gone) return; drawBase(); if (!st.line) panel(); });
  }

  function makeMap() {
    map = L.map('map', { zoomControl: false, zoomSnap: .25 }); L.control.zoom({ position: 'topright' }).addTo(map); map.attributionControl.setPrefix('Leaflet');
    tiles.map = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, className: 'osm', attribution: '© OpenStreetMap' }).addTo(map);
    tiles.sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, crossOrigin: true, attribution: 'Imagery © Esri' });
    for (const k of ['wide', 'base', 'line', 'dots']) layer[k] = L.layerGroup().addTo(map);
    map.fitBounds(home(), { padding: [30, 30] }); setBase(); drawBase();
    map.on('zoomend', labels); labels();
  }
  const home = () => L.latLngBounds(st.wide ? Object.values(D.SUBSTATIONS).map(s => [s.lat, s.lon]) : KAR.map(G.at));
  function setBase() {
    if (!map) return; const s = st.base;
    if (s === 'map') tiles.sat.remove(); else tiles.sat.addTo(map).setOpacity(s === 'sat' ? 1 : st.mix / 100);
    $('.mix').hidden = s !== 'hybrid'; box.querySelectorAll('[data-base]').forEach(b => b.setAttribute('aria-pressed', b.dataset.base === s));
  }
  const labels = () => { if (!map) return; const z = map.getZoom(), c = map.getContainer().classList; c.toggle('far', z < 9.75); c.toggle('vfar', z < 8); };
  const cased = (p, color, w, o, to) => { if (!o.dashArray) L.polyline(p, { color: '#fff', weight: w + 3, opacity: .75 * (o.opacity ?? 1), interactive: false }).addTo(to); return L.polyline(p, { color, weight: w, lineCap: 'round', ...o }).addTo(to); };

  function drawBase() {
    if (!map) return; for (const k of ['wide', 'base', 'dots']) layer[k].clearLayers();
    const core = new Set(D.REGISTER.flatMap(l => l.paths)), dim = st.line ? .3 : 1;
    if (st.wide) D.LINES.filter(l => !core.has(l.key)).forEach(l => L.polyline(l.path, { color: KV[l.kv], weight: 2, opacity: .6, dashArray: l.status === 'planned' ? '5 7' : null }).addTo(layer.wide).bindTooltip(`${esc(plain(l.from))} to ${esc(plain(l.to))}, ${l.kv} kV${l.status === 'planned' ? ', planned' : ''}`, { sticky: true }));
    D.REGISTER.forEach(l => {
      const parts = st.office ? l.segs.map((s, i) => [G.piece(l, i ? l.segs[i - 1][0] : 0, s[0]), D.OFFICES[s[1]]]) : [[G.drawn(l), KV[l.kv]]];
      parts.forEach(([p, c]) => {
        const line = cased(p, c, l.kv === 400 ? 5 : 3.5, { opacity: dim, dashArray: l.planned ? '7 8' : null, className: Lines.moving() && !l.planned ? 'draw' : '' }, layer.base);
        if (l.ckts > 1 && !l.planned) L.polyline(p, { color: '#fff', weight: 1.2, opacity: dim, interactive: false }).addTo(layer.base);
        // wide invisible line on top, easy to tap
        L.polyline(p, { color: '#000', opacity: 0, weight: 22 }).addTo(layer.base).bindTooltip(`${esc(l.name)}, ${kmText(l)}`, { sticky: true }).on('click', () => go(l.id)).on('mouseover', () => line.setStyle({ weight: 8 })).on('mouseout', () => line.setStyle({ weight: l.kv === 400 ? 5 : 3.5 }));
      });
    });
    box.querySelectorAll('.leaflet-overlay-pane path.draw').forEach(p => p.setAttribute('pathLength', 1));
    Object.entries(D.SUBSTATIONS).filter(([, s]) => !s.hidden && (st.wide || s.group === 'karjat')).forEach(([k, s]) => {
      const main = s.group === 'karjat', w = wx.data && st.wx && wx.data[k], plan = s.kv === 'planned', c = s.kv === 'tee' ? '#5E6B82' : KV[s.kv] || KV[400];
      const m = L.circleMarker([s.lat, s.lon], { radius: k === 'karjat' ? 10 : main && s.kv !== 'tee' ? 7 : 5, color: plan ? c : '#fff', weight: 2.5, fillColor: plan ? '#fff' : c, fillOpacity: 1 }).addTo(layer.dots);
      m.bindTooltip(`${esc(plain(k))}${w ? ` <b>${Math.round(w.current.temperature_2m)}°</b>` : ''}`, { permanent: true, direction: { karjat: 'top', lonikand2: 'bottom', shirsuphal: 'left', belwandi: 'left', girawali: 'top', bhigwan: 'bottom' }[k] || 'right', offset: k === 'karjat' ? [0, -10] : k === 'girawali' ? [0, -6] : [0, 0], className: 'lab' + (main ? s.kv === 'tee' ? ' minor' : k === 'karjat' ? ' big' : s.kv === '400' ? ' hv' : '' : ' minor') });
      const on = D.LINES.filter(l => (l.from === k || l.to === k) && !/cut_ab/.test(l.from + l.to)).length;
      m.bindPopup(() => `<b>${esc(s.name)}</b><br>${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}${s.approx ? '<br>Approximate position' : ''}${w ? `<br>${Math.round(w.current.temperature_2m)} °C, ${Weather.text(w.current.weather_code).toLowerCase()}` : ''}${on ? `<br>${on} line route${on > 1 ? 's' : ''} on this map` : ''}<br><a href="${mapUrl([s.lat, s.lon])}" target="_blank" rel="noopener">Open in Google Maps</a>`);
    });
    layer.line.eachLayer(x => x.bringToFront && x.bringToFront()); layer.dots.eachLayer(x => x.bringToFront()); labels();
  }

  // ---------- selected line on the map
  function drawLine(move = true) {
    if (!map) return; layer.line.clearLayers(); const l = st.line; if (!l) { if (move) view(home()); return; }
    l.segs.forEach((s, i) => cased(G.piece(l, i ? l.segs[i - 1][0] : 0, s[0]), D.OFFICES[s[1]], 7, { interactive: false, dashArray: l.planned ? '9 9' : null }, layer.line));
    const whole = G.piece(l, 0, l.km); if (!l.planned) L.polyline(whole, { color: '#fff', weight: 2.5, className: 'flow', interactive: false }).addTo(layer.line);
    layer.dots.eachLayer(x => x.bringToFront()); if (move) view(L.latLngBounds(whole));
  }
  const view = b => { const o = { paddingTopLeft: [50, 70], paddingBottomRight: [50, 70], maxZoom: 11 }; if (Lines.moving()) map.flyToBounds(b, { ...o, duration: .9 }); else map.fitBounds(b, { ...o, animate: false }); };
  // ---------- panel
  function panel() {
    const p = $('#panel'), l = st.line;
    if (!l) {
      p.innerHTML = `<h2>Lines from Karjat</h2><div class="rows">${D.REGISTER.map(x => { const h = wx.data && lineHours(x), lv = h ? Math.max(...h.map(y => y.level)) : 0; return `<button class="ln" data-line="${x.id}"><span class="kvb k${x.kv}">${x.kv}</span><span class="ln-n"><b>${esc(nameOf(x))}</b><small>${kmText(x)}, ${x.planned ? 'planned' : x.ckts > 1 ? '2 circuits' : '1 circuit'}${lv ? `, <em class="lv${lv}">weather ${lv > 1 ? 'warning' : 'watch'}</em>` : ''}</small>${miniStrip(x)}</span>${icon('next')}</button>`; }).join('')}</div>
        <div class="key">${Object.entries(D.OFFICES).map(([n, c]) => `<span><i style="background:${c}"></i>${esc(n.replace(' (to be assigned)', ''))}</span>`).join('')}</div>${wx.error ? '<p class="note">Weather is not available now.</p>' : ''}`;
      return;
    }
    p.innerHTML = `<button class="btn ghost sm back" data-line="">${icon('back')}All lines</button><h2>${esc(l.name)}</h2><p class="meta">${l.kv} kV, ${l.ckts > 1 ? '2 circuits' : '1 circuit'}, ${kmText(l)}${l.planned ? ', planned' : ''}</p>
      <div id="res"></div>`; result();
  }
  const teamsOf = (l, name) => { const f = C.forOffice(l.id, name); return f.teams.length ? (f.exact ? '' : '<p class="note">No team is set for this section. All teams of the line:</p>') + f.teams.flatMap(t => t.members).map(m => person(m)).join('') : '<p class="note">No one is listed for this section yet.</p>'; };
  function result() {
    const r = $('#res'), l = st.line; if (!r || !l) return;
    r.innerHTML = `${l.segs.map((s, i) => `<section class="sec" style="--c:${D.OFFICES[s[1]]}"><h3>${esc(s[1])}<small>km ${i ? l.segs[i - 1][0] : 0} to ${s[0]}</small></h3>${teamsOf(l, s[1])}</section>`).join('')}
      <div class="acts">${l.trip.length ? `<a class="btn sm" href="network.html?trip=${l.trip.join()}">${icon('sld')}See the load shift if it trips</a>` : ''}<button class="btn sm" data-edit="${l.id}">${icon('edit')}Edit contacts</button></div>`;
  }

  // ---------- route strip
  function strip() {
    const s = $('#strip'), l = st.line; if (!s) return; s.hidden = !l; if (!l) return;
    const step = l.km > 150 ? 50 : l.km > 60 ? 20 : l.km > 30 ? 10 : 5, t = []; for (let k = step; k < l.km - step * .35; k += step) t.push(k);
      s.innerHTML = `<div class="st-h"><b>Karjat</b><span>LMSD sections, km from Karjat</span><b>${esc(nameOf(l))}</b></div><div class="st-t${Lines.moving() ? ' grow' : ''}">
        <div class="st-l">${l.segs.map((x, i) => `<span style="left:${(i ? l.segs[i - 1][0] : 0) / l.km * 100}%;width:${(x[0] - (i ? l.segs[i - 1][0] : 0)) / l.km * 100}%;--c:${D.OFFICES[x[1]]}"><em>${esc(x[1].replace(' (to be assigned)', '').replace('400 kV ', ''))}</em></span>`).join('')}</div>
        ${l.tee ? `<i class="st-tee" style="left:${l.tee / l.km * 100}%" title="LILO tee, km ${l.tee}"></i>` : ''}
        <div class="st-k">${[0, ...t, l.km].map(k => `<span style="left:${k / l.km * 100}%">${k}</span>`).join('')}</div></div>`;
  }

  // ---------- actions
  const go = id => { location.hash = id ? '#/line/' + id : '#/'; };
  function select(id) { const l = byId(id) || null; st.line = l; drawBase(); drawLine(); strip(); panel(); const p = $('#panel'); p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); if (l && innerWidth <= 860) scrollTo(0, 0); }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('line' in d) go(d.line);
    else if (d.base) { st.base = d.base; setBase(); }
    else if (d.tog) { st[d.tog] = !st[d.tog]; b.setAttribute('aria-pressed', st[d.tog]); drawBase(); if (d.tog === 'wide' && map && !st.line) view(home()); }
    else if (d.edit) Desk.edit(d.edit, () => result());
    else if ('pdf' in d) pdf(b);
  }
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  /** The map as it stands, drawn on a canvas from the map's own positions. */
  function picture() {
    map.stop(); const el = map.getContainer(), o = el.getBoundingClientRect(), c = document.createElement('canvas'), x = c.getContext('2d'), k = 2, css = n => getComputedStyle(el).getPropertyValue(n).trim() || '#fff';
    c.width = o.width * k; c.height = o.height * k; x.scale(k, k); x.fillStyle = '#E6ECF5'; x.fillRect(0, 0, o.width, o.height);
    el.querySelectorAll('.leaflet-tile-pane .leaflet-layer').forEach(g => { x.globalAlpha = +getComputedStyle(g).opacity; g.querySelectorAll('img.leaflet-tile-loaded').forEach(i => { const r = i.getBoundingClientRect(); x.drawImage(i, r.left - o.left, r.top - o.top, r.width, r.height); }); });
    const P = q => map.latLngToContainerPoint(q); x.lineJoin = x.lineCap = 'round';
    for (const n of ['wide', 'base', 'line', 'dots']) layer[n].eachLayer(l => {
      const s = l.options; if (!l.setStyle || (!s.opacity && !s.fill)) return; x.beginPath();
      if (l instanceof L.CircleMarker) { const p = P(l.getLatLng()); x.arc(p.x, p.y, s.radius, 0, 7); } else { const g = l.getLatLngs(); (Array.isArray(g[0]) ? g[0] : g).forEach((q, i) => { const p = P(q); x[i ? 'lineTo' : 'moveTo'](p.x, p.y); }); if (l instanceof L.Polygon) x.closePath(); }
      if (s.fill && s.fillColor) { x.globalAlpha = s.fillOpacity; x.fillStyle = s.fillColor; x.fill(); }
      x.globalAlpha = s.opacity; x.strokeStyle = s.color; x.lineWidth = s.weight; x.setLineDash(s.dashArray ? s.dashArray.split(' ').map(Number) : s.className === 'flow' ? [2, 14] : []); x.stroke(); x.setLineDash([]);
    });
    x.globalAlpha = 1; x.textBaseline = 'middle';
    el.querySelectorAll('.lab').forEach(l => { const r = l.getBoundingClientRect(); if (!r.width) return; x.fillStyle = css('--bg'); x.fillRect(r.left - o.left, r.top - o.top, r.width, r.height); x.fillStyle = css('--ink'); x.font = `${getComputedStyle(l).fontWeight} 15px "Fira Sans",sans-serif`; x.fillText(l.textContent, r.left - o.left + 6, r.top - o.top + r.height / 2 + 1, r.width - 12); });
    return c;
  }
  async function pdf(b) {
    b.disabled = true;
    try {
      if (!window.jspdf) await script('assets/vendor/jspdf.umd.min.js');
      const c = picture(), f = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), w = 277, h = Math.min(168, w * c.height / c.width), w2 = h * c.width / c.height;
      f.setFontSize(15); f.text(st.line ? st.line.name.replace(/–/g, '-') : 'Lines from 400 kV Karjat', 10, 14); f.setFontSize(10); f.text(`Routes are approximate. Map © OpenStreetMap${st.base === 'map' ? '' : ', imagery © Esri'}. ${new Date().toLocaleString('en-IN')}`, 10, 20);
      f.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 10, 25, w2, h); f.save(`karjat-${st.line ? st.line.id : 'lines'}.pdf`);
    } catch (e) { console.error(e); Lines.toast('The PDF could not be made. Use the browser’s Print instead.'); } finally { b.disabled = false; }
  }
  window.Desk = { mount, select, leave: () => gone && gone(), st, wx, byId, plain, nameOf, kmText, person, miniStrip, places, lineHours, mapUrl, nice, KAR, SEG };
})();
