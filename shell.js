/* Frame shared by every Lines page: side menu, phone tab bar, top bar, day/dark switch, animations, search.
   Look and behaviour follow the Karjat Energy Audit portal (assets/css/app.css and v3.css are its style sheets). */
(function () {
  'use strict';
  const root = document.documentElement, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = {
    sld: '<path d="M3 5h18M3 19h18"/><path d="M7 5v4m0 6v4M17 5v14"/><rect x="5.5" y="9" width="3" height="3" rx=".5"/><circle cx="7" cy="14" r="1.2"/><path d="M17 10l2 2"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    report: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
    grid: '<path d="M3 7h7M14 7h7M8 17h9"/><path d="M6 7v4h5v6M18 7v4h-4v6"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    flash: '<path d="M7 2v11h3v9l7-12h-4l4-8z"/>',
    map: '<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.500v-13L15 6.500z"/><path d="M9 4v13M15 6.500v13"/>',
    pin: '<path d="M12 21s7-6.2 7-11.500a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    zone: '<path d="M4 8 10 3l9 4 1 9-8 5-8-4z"/><path d="M10 3l2 18M4 8l16 8"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 10.500a3.8 3.8 0 0 1-.5 7.500z"/>',
    phone: '<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
    chat: '<path d="M4 20l1.500-4.500A8 8 0 1 1 8.500 18.500z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14"/>',
    gauge2: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 14 4-5"/><circle cx="12" cy="14" r="1.4"/>',
  };
  const icon = (n, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: lasts for this page only */ } } };

  const NAV = [
    { sec: 'Lines' },
    { id: 'home', href: 'index.html#/', label: 'Line desk', ic: 'pin' },
    { id: 'contacts', href: 'index.html#/contacts', label: 'Contacts', ic: 'users' },
    { id: 'weather', href: 'index.html#/weather', label: 'Weather', ic: 'cloud' },
    { id: 'substations', href: 'index.html#/substations', label: 'Substations', ic: 'map' },
    { sec: 'Network study' },
    { id: 'grid', href: 'grid.html', label: 'Grid diagram', ic: 'grid' },
    { id: 'network', href: 'network.html', label: 'Network & Outage', ic: 'sld' },
    { id: 'diagnostic', href: 'https://merastoragedata.github.io/trial/?signin=1', label: 'Diagnostic Portal', ic: 'gauge2', other: true },
    { id: 'energy', href: 'https://merastoragedata.github.io/energy-audit/?signin=1', label: 'Energy Audit', ic: 'bolt', other: true },
  ];
  const pages = NAV.filter(n => n.id), others = NAV.filter(n => n.other), TABS = [['home', 'Line desk'], ['grid', 'Grid'], ['network', 'Outage'], ['contacts', 'Contacts']];
  const here = () => { const f = location.pathname.match(/(network|grid)\.html$/); if (f) return f[1]; const h = location.hash.replace(/^#\/?/, '').split('/')[0]; return pages.some(p => p.id === h) ? h : 'home'; };
  const link = n => `<a href="${n.href}" data-id="${n.id}">${icon(n.ic)}<span>${esc(n.label)}</span></a>`;

  // ---------- day / dark and animations. Own keys: the other portals on this address must not change the look here.
  const dark = () => root.dataset.theme === 'dark', moving = () => root.dataset.motion !== 'off';
  function paint() {
    $$('[data-act=theme]').forEach(b => { b.innerHTML = icon(dark() ? 'sun' : 'moon') + (b.dataset.long ? ` ${dark() ? 'Day view' : 'Dark view'}` : ''); b.title = dark() ? 'Day view' : 'Dark view'; b.setAttribute('aria-pressed', dark()); });
    $$('[data-act=motion]').forEach(b => { b.innerHTML = icon('spark') + (b.dataset.long ? ` Animations: ${moving() ? 'on' : 'off'}` : ''); b.title = 'Animations ' + (moving() ? 'on' : 'off'); b.setAttribute('aria-pressed', moving()); });
    const m = $('meta[name=theme-color]'); if (m) m.content = dark() ? '#0B1220' : '#F4F7FB';
  }
  const ACT = {
    theme() { root.dataset.theme = dark() ? 'light' : 'dark'; store.set('lines.theme', root.dataset.theme); paint(); dispatchEvent(new Event('lines:look')); },
    motion() { root.dataset.motion = moving() ? 'off' : 'on'; store.set('lines.motion', root.dataset.motion); paint(); toast(moving() ? 'Animations on.' : 'Animations off.'); dispatchEvent(new Event('lines:look')); },
    find: palette, more: moreSheet,
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); ACT[b.dataset.act](); } });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('.modal')) palette(); } });

  /** Top bar of a page, as HTML. */
  function top(title, sub) {
    return `<span class="menu-btn" hidden></span><div class="tt"><h1>${esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div><div class="sp"></div>
      <button class="btn sm" data-act="find" id="ask" aria-label="Find a page, line or person" title="Find a page or line (Ctrl+K)">${icon('search')}<span>Find</span><span class="kbd">Ctrl K</span></button>
      <button class="btn ghost sm" data-act="theme" id="theme" aria-label="Dark view on or off" title="${dark() ? 'Day view' : 'Dark view'}" aria-pressed="${dark()}">${icon(dark() ? 'sun' : 'moon')}</button>
      <button class="btn ghost sm" data-act="motion" id="motion" aria-label="Animations on or off" title="Animations ${moving() ? 'on' : 'off'}" aria-pressed="${moving()}">${icon('spark')}</button>`;
  }

  function toast(msg) {
    let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icon('info') + `<span>${esc(msg)}</span>`; box.append(t); setTimeout(() => t.remove(), 3600);
  }
  function modal(html, label, mount) {
    const m = document.createElement('div'), prev = document.activeElement; m.className = 'modal'; m.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${html}</div>`;
    const close = () => { m.remove(); document.removeEventListener('keydown', key); if (prev && prev.isConnected) prev.focus(); };
    const key = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { const f = $$('a,button:not([disabled]),input,select', m).filter(x => x.offsetParent), a = f[0], z = f[f.length - 1]; if (!f.length) return; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', key); document.body.append(m); mount(m, close); ($('input,a,button', m) || m.firstElementChild).focus(); return close;
  }
  function moreSheet() {
    modal(`<div class="sheet"><div class="grab" aria-hidden="true"></div><h3>Other pages</h3><div class="sheet-g two">${others.map(n => link(n).replace('<a ', '<a data-close ')).join('')}</div><h3>All pages</h3><div class="sheet-g">${pages.filter(n => !n.other).map(n => link(n).replace('<a ', '<a data-close ')).join('')}</div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn" style="flex:1" data-act="theme" data-long="1"></button><button class="btn" style="flex:1" data-act="motion" data-long="1"></button></div></div>`, 'All pages', m => m.classList.add('as-sheet'));
    paint();
  }
  function palette() {
    modal(`<div class="cmdk"><input id="q" placeholder="Go to a page${here() === 'network' ? ', or trip a line… e.g. “Jeur”' : ', line or person… e.g. “Jeur”'}" aria-label="Find" autocomplete="off"><div id="opts" style="padding:8px 0;max-height:50vh;overflow:auto"></div></div>`, 'Find', (m, close) => {
      const q = $('#q', m), box = $('#opts', m); let opts = [], on = 0;
      const mark = () => $$('.opt', box).forEach((o, i) => { o.classList.toggle('on', i === on); if (i === on) o.scrollIntoView({ block: 'nearest' }); });
      const run = i => { const o = opts[i]; if (o) { close(); o.run(); } };
      const draw = () => {
        const t = q.value.toLowerCase().trim();
        opts = [...pages.filter(n => n.label.toLowerCase().includes(t)).map(n => ({ ic: n.ic, label: `Go to ${n.label}`, run: () => { location.href = n.href; } })),
          ...(t && Lines.items ? Lines.items().filter(o => o.label.toLowerCase().includes(t)) : [])].slice(0, 14);
        on = 0; box.innerHTML = opts.map((o, i) => `<div class="opt" data-i="${i}">${icon(o.ic)}${esc(o.label)}</div>`).join('') || '<div class="muted small" style="padding:8px">Nothing has this name.</div>'; mark();
      };
      q.oninput = draw; draw();
      q.onkeydown = e => { const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (d && opts.length) { e.preventDefault(); on = (on + d + opts.length) % opts.length; mark(); } if (e.key === 'Enter') run(on); };
      box.onclick = e => { const o = e.target.closest('[data-i]'); if (o) run(+o.dataset.i); };
    });
  }

  // ---------- frame
  $('#side').innerHTML = `<div class="side-in"><div class="brand"><div class="logo">${icon('bolt')}</div><div><b>Karjat 400 kV</b><small>Lines</small></div></div>
    <nav class="nav" aria-label="Pages"><span class="ind" aria-hidden="true"></span>${NAV.filter(n => !n.other).map(n => n.sec ? `<div class="sec">${n.sec}</div>` : link(n)).join('')}</nav>
    <nav class="others" aria-label="Other pages"><div class="sec">Other pages</div>${others.map(link).join('')}</nav></div>`;
  $('#tabbar').innerHTML = TABS.map(([id, label]) => link({ ...pages.find(p => p.id === id), label })).join('') + `<a href="#" role="button" data-act="more" data-id="more">${icon('menu')}<span>More</span></a>`;
  function mark() {
    const id = here(), tab = TABS.some(t => t[0] === id) ? id : 'more'; document.body.dataset.page = id;
    const set = (a, on) => { a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
    $$('.nav a').forEach(a => set(a, a.dataset.id === id)); $$('.tabbar a').forEach(a => set(a, a.dataset.id === tab));
    const ind = $('.nav .ind'), on = $('.nav a.on'); ind.style.height = on.offsetHeight + 'px'; ind.style.transform = `translateY(${on.offsetTop}px)`; ind.style.opacity = 1;
  }
  const Lines = window.Lines = { icon, esc, top, toast, modal, moving: () => moving() && !matchMedia('(prefers-reduced-motion: reduce)').matches, items: null };
  $$('[data-top]').forEach(h => { h.innerHTML = top(h.dataset.top, h.dataset.sub); });
  addEventListener('hashchange', mark); addEventListener('resize', mark); mark(); paint();
  if (document.fonts) document.fonts.ready.then(mark);
  if (Lines.moving() && matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('.card,.btn'); if (!t) return; const r = t.getBoundingClientRect(); t.style.setProperty('--mx', e.clientX - r.left + 'px'); t.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });
})();
