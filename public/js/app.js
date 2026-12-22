/* UNSC Delegate Hub, UEPRIM-MUN IV Edition.
   Single-page app with hash routes. Content lives in content.js. */
(function () {
  'use strict';
  const S = window.SITE;
  let app = document.getElementById('app');
  let ROSTER = [];

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmtDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtTime = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const flag = (iso) => `<img class="flag" src="https://flagcdn.com/w40/${iso}.png" alt="" loading="lazy">`;
  const country = (id) => ROSTER.find((c) => c.id === id) || { short: id, name: id, iso: 'un' };
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };

  const I = {
    book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/></svg>',
    files: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 8V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h2"/></svg>',
    scale: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M5 21h14M4 7h16M7 7l-3 7a3.5 3.5 0 0 0 6 0zM17 7l-3 7a3.5 3.5 0 0 0 6 0z"/></svg>',
    cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>',
    clip: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM9 11h6M9 15h6M9 19h3"/></svg>',
    mail: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    note: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    flagship: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/><path d="M4 17 3 12h18l-2 5"/><path d="M12 12V4l5 3-5 3"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3H8v2l1 1v5l-3 3v2h5v5l1 1 1-1v-5h5v-2l-3-3V6l1-1z"/></svg>',
    menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    paperclip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>',
    arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    dl: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M6 10l6 6 6-6M4 20h16"/></svg>',
  };

  /* ---------------- session & storage ---------------- */
  let session = ls.get('unsc.session', null);
  if (session && session.user && session.user.exp && Date.now() > session.user.exp) session = null;
  const isAdmin = () => session && session.user.role === 'presidency';
  const P5 = ['china', 'france', 'russia', 'uk', 'usa'];
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function api(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (session) headers.Authorization = 'Bearer ' + session.token;
    const r = await fetch(path, { ...opts, headers: { ...headers, ...(opts.headers || {}) } });
    let j = {};
    try { j = await r.json(); } catch {}
    if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    return j;
  }

  // Data store: uses the online database when it is connected, and this browser otherwise.
  const localKey = (key) => 'unsc.local.' + (key === 'notes' ? session.user.id + '.' : 'shared.') + key;
  const store = {
    online() { return Boolean(session && session.storage); },
    async get(key, fallback) {
      if (this.online()) {
        try { const j = await api('/api/data?key=' + key); return j.value == null ? fallback : j.value; }
        catch (e) { if (e.status === 401) return logout(true); if (e.status !== 503) throw e; session.storage = false; }
      }
      return ls.get(localKey(key), fallback);
    },
    async put(key, value) {
      if (this.online()) {
        try { await api('/api/data?key=' + key, { method: 'PUT', body: JSON.stringify({ value }) }); return true; }
        catch (e) { if (e.status === 401) return logout(true); if (e.status !== 503) throw e; session.storage = false; }
      }
      ls.set(localKey(key), value); return true;
    },
  };

  function logout(expired) {
    session = null; ls.del('unsc.session');
    if (expired) toast('Your session ended, please sign in again.');
    if (location.hash && location.hash !== '#/') location.hash = '#/'; else render();
  }

  /* ---------------- shared pieces ---------------- */
  const NAV = [
    ['#/', 'Home'], ['#/documents', 'Documents'], ['#/procedure', 'Procedure'],
    ['#/sessions', 'PRE-MUN'], ['#/contacts', 'Contacts'], ['#/notes', 'My Notes'],
  ];
  function shell(inner, route) {
    const u = session.user;
    const av = u.role === 'delegate' ? `<img src="https://flagcdn.com/w80/${country(u.id).iso}.png" alt="">` : `<span class="av">D</span>`;
    const nav = NAV.filter(([h]) => !(isAdmin() && h === '#/notes')).map(([h, t]) => `<a href="${h}" class="${route === h ? 'on' : ''}">${t}</a>`).join('') +
      (isAdmin() ? `<a href="#/presidency" class="admin ${route === '#/presidency' ? 'on' : ''}">Dais</a>` : '');
    return `
      <div class="un-strip"><div class="un-strip-in"><span>United Nations</span><span>UEPRIM-MUN ${esc(S.edition)}</span></div></div>
      <header class="topbar" id="topbar"><div class="topbar-in">
        <a class="brand" href="#/"><img src="assets/unsc-logo.png" alt=""><div><div class="t1">United Nations</div><div class="t2">Security Council</div></div></a>
        <button class="menu-btn" id="menuBtn" aria-label="Open menu">${I.menu}</button>
        <nav class="nav" id="nav">${nav}
          <span class="nav-ind" aria-hidden="true"></span>
          <div class="who"><span class="chip-user">${av}<span>${esc(u.role === 'delegate' ? u.short : 'Dais')}</span></span><button class="linkbtn" id="logoutBtn">Sign out</button></div>
        </nav>
      </div></header>
      <main class="enter">${!store.online() && isAdmin() ? `<div class="banner"><div><b>The online database is not connected:</b> Changes are being saved in this browser only.</div></div>` : ''}${inner}</main>
      <footer class="site-foot"><img src="assets/ueprim-logos.png" alt="UEPRIM 50 years and UEPRIM MUN"></footer>`;
  }
  function pageHead(kicker, title, right = '') {
    return `<div class="page-head"><div>${kicker ? `<div class="k">${esc(kicker)}</div>` : ''}<h1>${esc(title)}</h1></div>${right}</div>`;
  }
  const fileType = (p) => (p.split('.').pop() || '').toUpperCase();
  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

  /* ---------------- COVER / LOGIN ---------------- */
  function skyline() {
    let flags = '';
    for (let i = 0; i < 34; i++) {
      const x = 20 + i * 41; const h = 70 + ((i * 37) % 30);
      flags += `<line x1="${x}" y1="${150 - h}" x2="${x}" y2="150" stroke="rgba(255,255,255,.45)" stroke-width="2"/>` +
        `<path class="fl" style="animation-delay:${-((i * 0.37) % 2.4).toFixed(2)}s" d="M${x} ${150 - h} l22 6 l-22 6z" fill="rgba(255,255,255,.38)"/>`;
    }
    return `<svg viewBox="0 0 1400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect x="860" y="-40" width="150" height="190" fill="rgba(255,255,255,.07)"/>
      ${Array.from({ length: 14 }, (_, i) => `<line x1="860" x2="1010" y1="${-30 + i * 13}" y2="${-30 + i * 13}" stroke="rgba(255,255,255,.05)"/>`).join('')}
      <path d="M520 150 v-38 a40 40 0 0 1 80 0 v38z" fill="rgba(255,255,255,.08)"/>
      <rect x="120" y="105" width="300" height="45" fill="rgba(255,255,255,.05)"/>
      <rect x="1000" y="95" width="300" height="55" fill="rgba(255,255,255,.05)"/>
      ${flags}</svg>`;
  }
  function viewLogin() {
    const opts = ROSTER.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
    app.innerHTML = `
      <section class="cover">
        <div class="cover-glow" aria-hidden="true"><img src="assets/emblem-light.png" alt=""></div>
        <div class="cover-inner">
          <div class="cover-left">
            <div class="edition">${esc(S.edition)}</div>
            <div class="lockup"><img src="assets/unsc-logo.png" alt="United Nations emblem"><div class="rule"></div><div><h1>SECURITY<br>COUNCIL</h1><div class="un">United Nations</div></div></div>
          </div>
          <form class="login-card" id="loginForm" autocomplete="on">
            <div class="seg" role="group" aria-label="Sign in as"><span class="seg-thumb" aria-hidden="true"></span>
              <button type="button" data-role="delegate" aria-pressed="true">Delegate</button>
              <button type="button" data-role="presidency" aria-pressed="false">Dais</button>
            </div>
            <div id="roleFields"></div>
            <div class="err" id="loginErr"></div>
            <button class="btn btn-primary btn-block" type="submit" id="loginBtn">Enter</button>
          </form>
        </div>
        <div class="skyline">${skyline()}</div>
        <div class="gold-rule un-rule"></div>
        <div class="cover-foot"><img src="assets/ueprim-logos.png" alt="UEPRIM 50 years and UEPRIM MUN"></div>
      </section>`;
    let role = 'delegate';
    const fields = () => {
      $('#roleFields').innerHTML = role === 'delegate' ? `
        <div class="field"><label class="f" for="country">Delegation</label>
          <select class="input" id="country" required><option value="">Choose the delegation</option>${opts}</select></div>
        <div class="field"><label class="f" for="pin">PIN</label>
          <input class="input" id="pin" type="password" required minlength="4" autocomplete="current-password" placeholder="Enter PIN"></div>` : `
        <div class="field"><label class="f" for="code">Code</label>
          <input class="input" id="code" type="password" required autocomplete="off" placeholder="Enter code"></div>`;
      const saved = ls.get('unsc.lastCountry', '');
      if (role === 'delegate' && saved && ROSTER.some((c) => c.id === saved)) $('#country').value = saved;
    };
    fields();
    $$('.seg button').forEach((b) => b.addEventListener('click', () => {
      role = b.dataset.role;
      $$('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $('.seg').classList.toggle('r2', role !== 'delegate');
      $('#loginErr').textContent = ''; fields();
    }));
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#loginBtn'); btn.disabled = true; btn.textContent = 'Checking...';
      const body = { role };
      if (role === 'delegate') { body.country = $('#country').value; body.pin = $('#pin').value; }
      else { body.code = $('#code').value; }
      try {
        const j = await api('/api/login', { method: 'POST', body: JSON.stringify(body) });
        session = { token: j.token, user: j.user, storage: j.storage };
        ls.set('unsc.session', session);
        if (role === 'delegate') ls.set('unsc.lastCountry', body.country);
        const target = role === 'presidency' ? '#/presidency' : '#/';
        if (location.hash === target) render(); else location.hash = target;
      } catch (err) {
        $('#loginErr').textContent = err.status ? err.message : 'Could not reach the server. Check your connection and try again.';
      } finally { btn.disabled = false; btn.textContent = 'Enter'; }
    });
  }

  /* ---------------- video player (play only: no download) ---------------- */
  const VI = {
    play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    vol: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
    mute: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="m23 9-6 6M17 9l6 6"/></svg>',
    full: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  };
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const fmtClock = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function videoPlayer(v) {
    return `<figure class="vp" id="vp" tabindex="0" aria-label="${esc(v.title || 'Video')}">
      <video id="vpVideo" src="${esc(v.src)}" ${v.poster ? `poster="${esc(v.poster)}"` : ''} preload="metadata" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback"></video>
      <button type="button" class="vp-big" id="vpBig" aria-label="Play">${VI.play}</button>
      <div class="vp-bar">
        <input type="range" class="vp-seek" id="vpSeek" min="0" max="1000" value="0" step="1" aria-label="Seek">
        <div class="vp-row">
          <button type="button" class="vp-btn" id="vpPlay" aria-label="Play">${VI.play}</button>
          <button type="button" class="vp-btn" id="vpMute" aria-label="Mute">${VI.vol}</button>
          <input type="range" class="vp-vol" id="vpVol" min="0" max="1" step="0.05" value="1" aria-label="Volume">
          <span class="vp-time" id="vpTime">0:00 / 0:00</span>
          <span class="vp-gap"></span>
          <div class="vp-speed"><button type="button" class="vp-btn vp-txt" id="vpSpeed" aria-haspopup="true" aria-label="Playback speed">1x</button>
            <div class="vp-menu" id="vpMenu" hidden>${SPEEDS.slice().reverse().map((s) => `<button type="button" data-speed="${s}" class="${s === 1 ? 'on' : ''}">${s === 1 ? 'Normal' : s + 'x'}</button>`).join('')}</div></div>
          <button type="button" class="vp-btn" id="vpFull" aria-label="Full screen">${VI.full}</button>
        </div>
      </div>
    </figure>${v.title ? `<figcaption class="vp-cap">${esc(v.title)}</figcaption>` : ''}`;
  }
  function wireVideoPlayer() {
    const box = $('#vp'); if (!box) return;
    const vid = $('#vpVideo', box), seek = $('#vpSeek', box), menu = $('#vpMenu', box);
    const sync = () => {
      const p = vid.paused;
      $('#vpPlay', box).innerHTML = p ? VI.play : VI.pause;
      $('#vpPlay', box).setAttribute('aria-label', p ? 'Play' : 'Pause');
      box.classList.toggle('playing', !p);
    };
    const toggle = () => { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); };
    const tick = () => {
      if (vid.duration) { seek.value = String(Math.round((vid.currentTime / vid.duration) * 1000)); seek.style.setProperty('--p', (vid.currentTime / vid.duration) * 100 + '%'); }
      $('#vpTime', box).textContent = fmtClock(vid.currentTime) + ' / ' + fmtClock(vid.duration);
    };
    vid.addEventListener('play', sync); vid.addEventListener('pause', sync); vid.addEventListener('ended', sync);
    vid.addEventListener('timeupdate', tick); vid.addEventListener('loadedmetadata', tick);
    vid.addEventListener('click', toggle);
    vid.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    $('#vpBig', box).onclick = toggle; $('#vpPlay', box).onclick = toggle;
    seek.addEventListener('input', () => { if (vid.duration) vid.currentTime = (seek.value / 1000) * vid.duration; });
    const vol = $('#vpVol', box);
    const syncVol = () => { $('#vpMute', box).innerHTML = vid.muted || vid.volume === 0 ? VI.mute : VI.vol; vol.value = vid.muted ? 0 : vid.volume; };
    vol.addEventListener('input', () => { vid.volume = Number(vol.value); vid.muted = vid.volume === 0; syncVol(); });
    $('#vpMute', box).onclick = () => { vid.muted = !vid.muted; if (!vid.muted && vid.volume === 0) vid.volume = 1; syncVol(); };
    $('#vpSpeed', box).onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
    $$('[data-speed]', menu).forEach((b) => b.onclick = () => {
      vid.playbackRate = Number(b.dataset.speed);
      $('#vpSpeed', box).textContent = b.dataset.speed + 'x';
      $$('[data-speed]', menu).forEach((x) => x.classList.toggle('on', x === b));
      menu.hidden = true;
    });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
    $('#vpFull', box).onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.requestFullscreen) box.requestFullscreen();
      else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
    };
    // Space pauses and plays, as on YouTube, unless the person is typing somewhere.
    const onKey = (e) => {
      if (!document.body.contains(box)) { document.removeEventListener('keydown', onKey); return; }
      const t = e.target, tag = (t && t.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) && t.type !== 'range') return;
      if (t && t.isContentEditable) return;
      if (e.code === 'Space' || e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight' && (box.contains(t) || t === document.body)) { vid.currentTime = Math.min(vid.duration || 0, vid.currentTime + 5); }
      else if (e.key === 'ArrowLeft' && (box.contains(t) || t === document.body)) { vid.currentTime = Math.max(0, vid.currentTime - 5); }
    };
    document.addEventListener('keydown', onKey);
    sync(); syncVol();
  }

  /* ---------------- HOME: events + public notes ---------------- */
  async function viewHome() {
    const u = session.user;
    const myApp = app;
    app.innerHTML = shell(`
      <section class="hero" id="hero"><div class="hero-bg" aria-hidden="true"></div>
        <div class="hero-in"><img class="hero-em" src="assets/unsc-logo.png" alt="">
          <div class="hero-tx"><div class="k">UEPRIM-MUN ${esc(S.edition)}</div><h1>Security Council</h1><div class="hero-rule"></div></div></div>
        <div class="stats">${[[ROSTER.length, 'Delegations'], [ROSTER.filter((c) => P5.includes(c.id)).length, 'Permanent members'], [2, 'Topics on the agenda']].map(([n, t]) => `<div class="stat"><b data-count="${n}">${n}</b><span>${t}</span></div>`).join('')}</div></section>
      <div id="notice"></div>
      <div id="rcCta"></div>
      <h2 class="sec-t">Events</h2>
      <div id="events" class="events"><p class="muted">Loading...</p></div>
      ${S.homeVideo ? `<section class="home-video">${videoPlayer(S.homeVideo)}</section>` : ''}
      <h2 class="sec-t">Public notes</h2>
      <form class="panel post-form" id="postForm">
        <input class="input" id="pTitle" maxlength="140" placeholder="Title">
        <textarea class="input" id="pText" rows="3" maxlength="8000" placeholder="Write a note for the whole Council"></textarea>
        <div class="post-actions">
          <label class="btn btn-ghost btn-sm file-btn">${I.paperclip} <span id="fileLbl">Attach PDF or Word</span><input type="file" id="pFile" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden></label>
          <button class="btn btn-primary btn-sm" type="submit" id="postBtn">Post</button>
        </div>
      </form>
      <div id="board" class="board-pub"><p class="muted">Loading...</p></div>`, '#/');

    wireVideoPlayer();
    // notice, events and board load in parallel
    const [notice, events, board] = await Promise.all([
      store.get('notice', null).catch(() => null),
      store.get('events', null).catch(() => null),
      loadBoard(),
    ]);
    if (app !== myApp) return;
    api('/api/rc?action=meta').then((j) => {
      const m = j.value || {};
      if (app !== myApp || !$('#rcCta') || (!isAdmin() && (m.showHome === false || m.locked))) return;
      $('#rcCta').innerHTML = `<a class="rc-cta" href="#/resolutions"><span class="ic">${I.scale}</span><span class="tx"><b>Formal Session</b></span><span class="go">${I.arrow}</span></a>`;
    }).catch(() => {});
    if (notice && notice.announcement) $('#notice').innerHTML = `<div class="banner info"><div><b>From the Dais:</b> ${esc(notice.announcement)}</div></div>`;
    const evs = Array.isArray(events) ? events : S.events;
    $('#events').innerHTML = evs.length ? evs.map((e) => `<div class="event"><div>${(e.files || []).length ? `<div class="docs-inline ev-docs">${e.files.filter((f) => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(f.url)).map((f) => `<a class="pill" href="${esc(f.url)}" target="_blank" rel="noopener">${I.dl} ${esc(f.name)}</a>`).join('')}</div>` : ''}<div class="k">${esc(e.when || '')}</div><h3>${esc(e.title)}</h3>${e.text ? `<p>${esc(e.text)}</p>` : ''}</div></div>`).join('') : '<div class="empty">No upcoming events.</div>';
    drawBoard(board);

    const fileIn = $('#pFile');
    fileIn.addEventListener('change', () => { $('#fileLbl').textContent = fileIn.files[0] ? fileIn.files[0].name : 'Attach PDF or Word'; });
    $('#postForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#postBtn'); btn.disabled = true;
      try {
        let file = null;
        const f = fileIn.files[0];
        if (f) {
          if (f.size > 4 * 1024 * 1024) throw new Error('That file is larger than 4 MB. Try compressing it first.');
          btn.textContent = 'Uploading...';
          const r = await fetch('/api/board?action=upload&name=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/octet-stream' }, body: f });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || 'Upload failed.');
          file = j.file;
        }
        btn.textContent = 'Posting...';
        await api('/api/board', { method: 'POST', body: JSON.stringify({ title: $('#pTitle').value, text: $('#pText').value, file }) });
        $('#pTitle').value = ''; $('#pText').value = ''; fileIn.value = ''; $('#fileLbl').textContent = 'Attach PDF or Word';
        drawBoard(await loadBoard());
        toast('Posted');
      } catch (err) { toast(err.message === 'storage-not-configured' ? 'Public notes need the online database.' : err.message); }
      finally { btn.disabled = false; btn.textContent = 'Post'; }
    });
  }
  async function loadBoard() {
    try { const j = await api('/api/board'); return j.value || []; } catch (e) { return null; }
  }
  function drawBoard(list) {
    const box = $('#board'); if (!box) return;
    if (list == null) { box.innerHTML = '<div class="empty">Public notes are not available right now.</div>'; return; }
    const u = session.user;
    box.innerHTML = list.length ? list.map((n) => `
      <article class="pnote ${n.role === 'presidency' ? 'pres' : ''}">
        <div class="m"><span>${n.role === 'delegate' ? flag(country(n.authorId).iso) : ''}<b>${esc(n.role === 'delegate' ? country(n.authorId).short : n.by)}</b>, ${fmtTime(n.at)}</span>
          ${isAdmin() || n.authorId === u.id ? `<button class="linkbtn danger" data-delpost="${n.id}">Delete</button>` : ''}</div>
        ${n.title ? `<h3>${esc(n.title)}</h3>` : ''}${n.text ? `<p>${esc(n.text)}</p>` : ''}
        ${n.file ? `<a class="attach" href="${esc(n.file.url)}" target="_blank" rel="noopener"><span class="ft ${esc(n.file.ext)}">${esc((n.file.ext || '').toUpperCase())}</span><span>${esc(n.file.name)}</span><small>${fmtSize(n.file.size || 0)}</small></a>` : ''}
      </article>`).join('') : '<div class="empty">No public notes yet.</div>';
    $$('[data-delpost]', box).forEach((b) => b.onclick = async () => {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm delete'; return; }
      try { await api('/api/board?id=' + encodeURIComponent(b.dataset.delpost), { method: 'DELETE' }); drawBoard(await loadBoard()); }
      catch (e) { toast(e.message); }
    });
  }

  /* ---------------- DOCUMENTS ---------------- */
  function docCard([t, p]) {
    const ft = fileType(p);
    const thumb = 'thumbs/' + p.split('/').pop().replace(/\.[^.]+$/, '') + '.jpg';
    return `<a class="doc" href="${p}" target="_blank" rel="noopener"><div class="cover-thumb"><img src="${thumb}" alt="" loading="lazy" onerror="this.remove()"><span class="ft ${ft.toLowerCase()}">${ft}</span></div><div class="body"><h3>${esc(t)}</h3></div></a>`;
  }
  // A document the Dais uploaded: no rendered thumbnail, so it gets a cover drawn in CSS.
  function libCard(d) {
    const ft = (d.ext || fileType(d.name || d.url)).toUpperCase();
    return `<div class="doc lib-doc" data-id="${esc(d.id)}"><a class="doc-hit" href="${esc(d.url)}" target="_blank" rel="noopener"><div class="cover-thumb lib-cover"><div class="lib-sheet"><img src="assets/unsc-logo.png" alt=""><b>${esc(d.title)}</b><i>${esc(d.group)}</i></div><span class="ft ${ft.toLowerCase()}">${ft}</span><span class="new-tag">${Date.now() - d.at < 7 * 864e5 ? 'New' : ''}</span></div><div class="body"><h3>${esc(d.title)}</h3><p>${d.size ? fmtSize(d.size) + ' ' : ''}Added ${fmtDate(d.at)}</p></div></a>${isAdmin() ? `<button class="doc-del" type="button" data-del="${esc(d.id)}" aria-label="Remove ${esc(d.title)}">Remove</button>` : ''}</div>`;
  }
  async function viewDocuments() {
    const myApp = app;
    const groupNames = S.documents.map((g) => g.group);
    app.innerHTML = shell(`${pageHead('Library', 'Documents', isAdmin() ? `<button class="btn btn-primary" id="addDocBtn" type="button">${I.plus} Upload document</button>` : '')}
      ${isAdmin() ? `<form class="panel up-panel" id="upPanel" hidden>
        <h2>Upload to the library</h2><p class="sub">Every delegation sees it in Documents right away. PDF, Word, PowerPoint or Excel, up to 4 MB.</p>
        <label class="drop" id="drop"><input type="file" id="upFile" accept=".pdf,.doc,.docx,.pptx,.xlsx" hidden><span class="drop-ic">${I.dl}</span><b id="dropTxt">Drop a file here or click to choose</b><span class="hint" id="dropSub">The title fills in from the file name, and you can change it.</span></label>
        <div class="up-row"><div class="field"><label class="f" for="upTitle">Title</label><input class="input" id="upTitle" maxlength="160" required placeholder="Document title"></div>
        <div class="field"><label class="f" for="upGroup">Section</label><select class="input" id="upGroup">${groupNames.map((g) => `<option>${esc(g)}</option>`).join('')}<option value="__new">New section...</option></select></div>
        <div class="field" id="upNewWrap" hidden><label class="f" for="upNew">New section name</label><input class="input" id="upNew" maxlength="80" placeholder="e.g. Official Conference"></div></div>
        <div class="err" id="upErr"></div>
        <div class="up-actions"><button class="btn btn-ghost" type="button" id="upCancel">Cancel</button><button class="btn btn-primary" type="submit" id="upBtn">Upload</button></div>
      </form>` : ''}
      <div class="search" style="max-width:460px;margin:0 0 22px">${I.search}<input id="docSearch" placeholder="Search documents"></div>
      <div id="docList"></div>`, '#/documents');
    let lib = [];
    let q = '';
    const draw = () => {
      const ql = q.toLowerCase();
      const groups = S.documents.map((g) => ({ ...g, up: [] }));
      for (const d of lib) {
        let g = groups.find((x) => x.group === d.group);
        if (!g) { g = { group: d.group, items: [], up: [] }; groups.push(g); }
        g.up.push(d);
      }
      $('#docList').innerHTML = groups.map((g) => {
        const items = g.items.filter((i) => !ql || i[0].toLowerCase().includes(ql));
        const up = g.up.filter((d) => !ql || d.title.toLowerCase().includes(ql)).sort((a, b) => b.at - a.at);
        if (!g.items.length && !g.up.length) return ql ? '' : `<section class="doc-group"><h2>${esc(g.group)}</h2></section>`;
        if (!items.length && !up.length) return '';
        return `<section class="doc-group${g.current ? ' current' : ''}">${g.current ? '<span class="now-tag">Happening now</span>' : ''}<h2>${esc(g.group)}</h2><div class="docs">${up.map(libCard).join('')}${items.map(docCard).join('')}</div></section>`;
      }).join('') || '<div class="empty">Nothing matches that search.</div>';
      if (ready) reveal(false);
    };
    let ready = false;
    draw();
    $('#docSearch').addEventListener('input', (e) => { q = e.target.value; draw(); });
    lib = await store.get('library', []).catch(() => []);
    if (app !== myApp || !$('#docList')) return;
    if (lib.length) draw();
    ready = true;

    $('#docList').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-del]'); if (!b) return;
      const d = lib.find((x) => x.id === b.dataset.del); if (!d) return;
      if (!confirm('Remove "' + d.title + '" from the library? Delegations will stop seeing it.')) return;
      const card = b.closest('.lib-doc'); card.classList.add('leaving');
      lib = lib.filter((x) => x.id !== d.id);
      try { await store.put('library', lib); setTimeout(draw, 180); toast('Removed from the library'); }
      catch (err) { lib.push(d); draw(); toast(err.message); }
    });
    if (!isAdmin()) return;

    const panel = $('#upPanel');
    let file = null;
    const open = (v) => { panel.hidden = !v; if (v) { panel.classList.remove('pop'); void panel.offsetWidth; panel.classList.add('pop'); $('#upTitle').focus(); } };
    $('#addDocBtn').addEventListener('click', () => open(panel.hidden));
    $('#upCancel').addEventListener('click', () => open(false));
    $('#upGroup').addEventListener('change', (e) => { $('#upNewWrap').hidden = e.target.value !== '__new'; });
    const pick = (f) => {
      if (!f) return;
      file = f;
      $('#dropTxt').textContent = f.name;
      $('#dropSub').textContent = fmtSize(f.size) + (f.size > 4 * 1024 * 1024 ? ', too large: compress it below 4 MB first' : '');
      $('#drop').classList.add('has');
      if (!$('#upTitle').value) $('#upTitle').value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    };
    $('#upFile').addEventListener('change', (e) => pick(e.target.files[0]));
    const drop = $('#drop');
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => pick(e.dataTransfer.files[0]));
    panel.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#upErr'); err.textContent = '';
      const title = $('#upTitle').value.trim();
      const group = $('#upGroup').value === '__new' ? $('#upNew').value.trim() : $('#upGroup').value;
      if (!file) { err.textContent = 'Choose a file first.'; return; }
      if (!group) { err.textContent = 'Write a name for the new section.'; return; }
      if (file.size > 4 * 1024 * 1024) { err.textContent = 'That file is larger than 4 MB. Try compressing it first.'; return; }
      const btn = $('#upBtn'); btn.disabled = true; btn.textContent = 'Uploading...';
      try {
        const r = await fetch('/api/board?action=upload&scope=library&name=' + encodeURIComponent(file.name), { method: 'POST', headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/octet-stream' }, body: file });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Upload failed.');
        const fresh = await store.get('library', []).catch(() => lib);
        const d = { id: uid(), title, group, url: j.file.url, name: j.file.name, ext: j.file.ext, size: j.file.size, at: Date.now() };
        lib = [d, ...fresh];
        await store.put('library', lib);
        file = null; panel.reset(); $('#dropTxt').textContent = 'Drop a file here or click to choose'; $('#dropSub').textContent = 'The title fills in from the file name, and you can change it.'; $('#drop').classList.remove('has'); $('#upNewWrap').hidden = true;
        open(false); q = ''; $('#docSearch').value = ''; draw();
        const card = $(`.lib-doc[data-id="${d.id}"]`);
        if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('just'); }
        toast('Uploaded to ' + group);
      } catch (ex) { err.textContent = ex.message; }
      btn.disabled = false; btn.textContent = 'Upload';
    });
  }

  /* ---------------- PROCEDURE ---------------- */
  const wm = '<img class="wm" src="assets/unsc-logo.png" alt="">';
  const paperFoot = () => `<div class="paper-foot"><img src="assets/unsc-logo.png" alt="">UEPRIM MUN IV EDITION</div>`;
  function viewProcedure() {
    app.innerHTML = shell(`${pageHead('', 'Rules of Procedure')}
      <div class="panel">
        <div class="rop-view" aria-label="UNSC Rules of Procedure">${Array.from({ length: 9 }, (_, i) => `<img src="rop/page-${i + 1}.jpg" alt="Rules of Procedure, page ${i + 1}" loading="${i < 2 ? 'eager' : 'lazy'}" width="1105" height="1430" draggable="false">`).join('')}</div><div class="rop-foot"><a class="btn btn-ghost btn-sm" href="docs/unsc-rules-of-procedure.pdf" target="_blank" rel="noopener">${I.dl} Download PDF</a></div></div>
      <section class="doc-group"><h2>Debate references</h2><div class="docs">${docCard(['UNSC debate quick reference', 'docs/unsc-debate-reference.pdf'])}${docCard(['Full Motions and Points sheet', 'docs/motions-and-points-full.pdf'])}</div></section>`, '#/procedure');
  }

  /* ---------------- SESSIONS ---------------- */
  function viewSessions() {
    const docName = (p) => { for (const g of S.documents) for (const i of g.items) if (i[1] === p) return i[0]; return p.split('/').pop(); };
    app.innerHTML = shell(`${pageHead('', 'PRE-MUN Sessions')}
      <div class="timeline">${S.sessions.days.map((d) => `<div class="tl${d.upcoming ? ' upcoming' : ''}"><div class="d">Day ${esc(d.day)}</div><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p>
        ${d.docs ? `<div class="docs-inline">${d.docs.map((p) => `<a class="pill" href="${p}" target="_blank" rel="noopener">${I.dl} ${esc(docName(p))}</a>`).join('')}</div>` : ''}</div>`).join('')}</div>`, '#/sessions');
  }

  /* ---------------- CONTACTS ---------------- */
  function viewContacts() {
    app.innerHTML = shell(`${pageHead('', 'Contacts')}
      <div class="contacts">${S.contacts.map((d) => `<div class="contact">
        <div class="row"><span class="role">${esc(d.role)}</span></div>
        <div class="cname">${esc(d.name)}</div>
        <div class="cmail">${esc(d.email)}</div>
        <div class="cbtns"><button class="btn btn-primary" data-copy="${esc(d.email)}">Copy email</button></div>
      </div>`).join('')}</div>`, '#/contacts');
    $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); toast('Email copied'); } catch { toast(b.dataset.copy); }
    }));
  }

  /* ---------------- MY NOTES ---------------- */
  const FOLDERS = [['all', 'All notes'], ['general', 'General'], ['topicA', 'Topic A'], ['topicB', 'Topic B'], ['speech', 'Speeches'], ['clauses', 'Clauses'], ['pinned', 'Pinned']];
  const folderName = (k) => (FOLDERS.find((f) => f[0] === k) || [k, 'General'])[1];
  async function viewNotes() {
    if (isAdmin()) { location.hash = '#/presidency'; return; }
    const u = session.user;
    let notes = [];
    app.innerHTML = shell('<p>Loading your notes...</p>', '#/notes');
    const myApp = app;
    try { notes = await store.get('notes', []); } catch (e) { toast(e.message); }
    if (app !== myApp) return;
    let folder = 'all', sort = 'recent', q = '', tagFilter = '';
    const firstName = u.role === 'delegate' ? 'delegate of ' + country(u.id).short : u.name;
    app.innerHTML = shell(`
      ${!store.online() ? '<div class="banner"><div><b>Notes are saved in this browser only right now:</b></div></div>' : ''}
      <div class="notes-wrap">
        <aside class="notes-side" id="side"></aside>
        <section class="notes-main">
          <div class="notes-top"><div class="search">${I.search}<input id="nq" placeholder="Search your notes"></div>
            <button class="btn btn-ghost" id="exportBtn">${I.dl} Export</button><button class="btn btn-primary" id="newBtn">${I.plus} New Note</button></div>
          <div class="welcome"><h1>Welcome back, ${esc(firstName)}!</h1></div>
          <div class="tabs" id="ftabs"></div>
          <div class="notes-bar"><h2 id="ncount"></h2><div class="sorter"><button data-s="recent">Most recent</button><button data-s="az">A to Z</button></div></div>
          <div class="ngrid" id="ngrid"></div>
        </section>
      </div>`, '#/notes');

    const save = async () => { try { await store.put('notes', notes); return true; } catch (e) { toast('Could not save: ' + e.message); return false; } };
    const allTags = () => [...new Set(notes.flatMap((n) => n.tags || []))].slice(0, 16);
    const filtered = () => {
      let list = notes.filter((n) => folder === 'all' || (folder === 'pinned' ? n.pinned : n.folder === folder));
      if (tagFilter) list = list.filter((n) => (n.tags || []).includes(tagFilter));
      if (q) list = list.filter((n) => (n.title + ' ' + n.body + ' ' + (n.tags || []).join(' ')).toLowerCase().includes(q));
      list.sort(sort === 'az' ? (a, b) => (a.title || '').localeCompare(b.title || '') : (a, b) => b.updated - a.updated);
      return list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    };
    const draw = () => {
      const counts = (k) => k === 'all' ? notes.length : k === 'pinned' ? notes.filter((n) => n.pinned).length : notes.filter((n) => n.folder === k).length;
      $('#side').innerHTML = `<div class="sb-t" style="margin-top:0">Notebook</div>${FOLDERS.map(([k, t]) => `<button data-f="${k}" class="${folder === k ? 'on' : ''}">${t}<span class="count">${counts(k)}</span></button>`).join('')}
        ${allTags().length ? `<div class="sb-t">Your tags</div><div class="tagchips">${allTags().map((t) => `<button data-t="${esc(t)}" class="${tagFilter === t ? 'on' : ''}">#${esc(t)}</button>`).join('')}</div>` : ''}`;
      $('#ftabs').innerHTML = FOLDERS.slice(0, 6).map(([k, t]) => `<button data-f="${k}" class="${folder === k ? 'on' : ''}">${t}</button>`).join('');
      $$('.sorter button').forEach((b) => b.classList.toggle('on', b.dataset.s === sort));
      const list = filtered();
      $('#ncount').textContent = `${folder === 'all' ? 'All notes' : folderName(folder)} (${list.length})`;
      $('#ngrid').innerHTML = list.length ? list.map((n) => `
        <button class="ncard" data-id="${n.id}"><div class="prev"><b>${esc(n.title || 'Untitled note')}</b>${esc((n.body || '').slice(0, 420))}${n.pinned ? `<span class="badge" style="color:var(--gold)">${I.pin}</span>` : ''}</div>
          <div class="meta"><div class="row"><h3>${esc(n.title || 'Untitled note')}</h3><span class="ftag">${esc(folderName(n.folder))}</span></div>
          <div class="date"><span>${fmtDate(n.updated)}</span><span>${(n.body || '').trim() ? (n.body.trim().split(/\s+/).length + ' words') : 'Empty'}</span></div></div></button>`).join('')
        : `<div class="empty" style="grid-column:1/-1">${notes.length ? 'No notes match what you are looking for.' : 'You have no notes yet.'}<div style="margin-top:12px"><button class="btn btn-primary" id="emptyNew">${I.plus} New Note</button></div></div>`;
      const en = $('#emptyNew'); if (en) en.onclick = () => openEditor(null);
    };
    const openEditor = (id) => {
      let n = notes.find((x) => x.id === id);
      const isNew = !n;
      if (!n) n = { id: uid(), title: '', body: '', folder: folder !== 'all' && folder !== 'pinned' ? folder : 'general', tags: [], pinned: false, created: Date.now(), updated: Date.now() };
      const ov = document.createElement('div'); ov.className = 'overlay';
      ov.innerHTML = `<div class="drawer" role="dialog" aria-label="Edit note">
        <div class="drawer-head"><span class="saved" id="savedLbl">${isNew ? 'New note' : 'Last edited ' + fmtTime(n.updated)}</span>
          <button class="btn btn-ghost btn-sm" id="pinBtn">${n.pinned ? 'Unpin' : 'Pin'}</button>
          <button class="btn btn-danger btn-sm" id="delBtn">Delete</button>
          <button class="btn btn-primary btn-sm" id="doneBtn">Done</button></div>
        <div class="drawer-body">
          <input class="title-input" id="nt" placeholder="Note title" value="${esc(n.title)}">
          <div class="row-inline"><select class="input" id="nf" style="width:auto">${FOLDERS.filter((f) => !['all', 'pinned'].includes(f[0])).map(([k, t]) => `<option value="${k}" ${n.folder === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
            <input class="input" id="ntags" style="flex:1;min-width:180px" placeholder="Tags separated by commas, for example sources, bloc, rebuttal" value="${esc((n.tags || []).join(', '))}"></div>
          <textarea class="note-body" id="nb" placeholder="Start writing...">${esc(n.body)}</textarea>
        </div></div>`;
      document.body.appendChild(ov);
      const nt = $('#nt', ov), nb = $('#nb', ov), nf = $('#nf', ov), ntags = $('#ntags', ov);
      (isNew ? nt : nb).focus();
      let timer = null, dirty = false;
      const commit = async () => {
        n.title = nt.value.trim(); n.body = nb.value; n.folder = nf.value;
        n.tags = ntags.value.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 8);
        n.updated = Date.now();
        if (!notes.includes(n)) { if (!n.title && !n.body.trim()) return; notes.unshift(n); }
        $('#savedLbl', ov).textContent = 'Saving...';
        const ok = await save(); dirty = false;
        $('#savedLbl', ov).textContent = ok ? 'Saved ' + fmtTime(n.updated) : 'Not saved';
      };
      const schedule = () => { dirty = true; clearTimeout(timer); timer = setTimeout(commit, 900); };
      [nt, nb, ntags].forEach((el) => el.addEventListener('input', schedule)); nf.addEventListener('change', schedule);
      const close = async () => { clearTimeout(timer); if (dirty) await commit(); ov.remove(); draw(); };
      $('#doneBtn', ov).onclick = close;
      ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      $('#pinBtn', ov).onclick = async () => { n.pinned = !n.pinned; $('#pinBtn', ov).textContent = n.pinned ? 'Unpin' : 'Pin'; await commit(); };
      $('#delBtn', ov).onclick = async () => {
        if ($('#delBtn', ov).dataset.sure !== '1') { $('#delBtn', ov).dataset.sure = '1'; $('#delBtn', ov).textContent = 'Click again to delete'; return; }
        clearTimeout(timer); notes = notes.filter((x) => x.id !== n.id); await save(); ov.remove(); draw(); toast('Note deleted');
      };
    };
    // events
    app.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]'); if (f) { folder = f.dataset.f; tagFilter = ''; draw(); return; }
      const t = e.target.closest('[data-t]'); if (t) { tagFilter = tagFilter === t.dataset.t ? '' : t.dataset.t; draw(); return; }
      const s = e.target.closest('[data-s]'); if (s) { sort = s.dataset.s; draw(); return; }
      const c = e.target.closest('.ncard'); if (c) openEditor(c.dataset.id);
    });
    $('#nq').addEventListener('input', (e) => { q = e.target.value.toLowerCase(); draw(); });
    $('#newBtn').onclick = () => openEditor(null);
    $('#exportBtn').onclick = () => {
      const txt = notes.map((n) => `${n.title || 'Untitled note'}\n[${folderName(n.folder)}] ${fmtTime(n.updated)}${n.tags && n.tags.length ? '  #' + n.tags.join(' #') : ''}\n\n${n.body}\n\n${'='.repeat(40)}\n`).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
      a.download = 'my-unsc-notes.txt'; a.click();
    };
    draw();
  }

  /* ---------------- PRESIDENCY ---------------- */
  const CRITERIA = [
    ['diplomacy', 'Diplomacy', 'Clear, diplomatic and strategic delivery'],
    ['mastery', 'Mastery', 'Command of the facts and correct use of the rules'],
    ['participation', 'Participation', 'Active, appropriate and persuasive input'],
    ['presence', 'Presence', 'Posture, eye contact and purposeful body language'],
    ['negotiation', 'Negotiation', 'Builds agreement and consensus across positions'],
  ];
  async function viewPresidency(sub) {
    if (!isAdmin()) { location.hash = '#/'; return; }
    const tab = sub || 'sanctions';
    const tabs = [['sanctions', 'Sanctions'], ['internal', 'Internal notes'], ['evaluations', 'Evaluations'], ['notice', 'Events and announcement'], ['delegations', 'Delegations']];
    app.innerHTML = shell(`
      <section class="hub-head admin-head"><img class="bgem" src="assets/emblem-light.png" alt=""><h1>Dais Only</h1><div class="gold-line"></div><div class="head-links"><button type="button" class="btn btn-ghost-light btn-sm" id="copyRoster">Copy country list</button><a class="btn btn-gold btn-sm" href="https://gavelling.com/create/sessions" target="_blank" rel="noopener">Open Gavelling</a><a class="btn btn-gold btn-sm" href="#/display">Conference Display</a></div></section>
      <div class="tabs">${tabs.map(([k, t]) => `<a href="#/presidency/${k}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('')}</div>
      <div id="adm"><p>Loading...</p></div>`, '#/presidency');
    const box = $('#adm');
    $('#copyRoster').onclick = async () => {
      const list = S.gavellingList.join('\n');
      try { await navigator.clipboard.writeText(list); toast('Country list copied, paste it into Gavelling'); }
      catch { box.insertAdjacentHTML('afterbegin', `<div class="panel"><h2>Country list</h2><textarea class="input" rows="10" readonly>${esc(list)}</textarea></div>`); }
    };
    const countryOpts = ROSTER.map((c) => `<option value="${c.id}">${esc(c.short)}</option>`).join('');
    const by = session.user.name;

    if (tab === 'sanctions') {
      const drawS = async () => {
        const list = await store.get('sanctions', []);
        if (!box.isConnected) return;
        const tally = ROSTER.map((c) => {
          const mine = list.filter((s) => s.country === c.id);
          const w = mine.filter((s) => s.type === 'written').length; const f = mine.filter((s) => s.type === 'formal').length;
          const effF = f + Math.floor(w / 2);
          return `<div><span>${flag(c.iso)}${esc(c.short)}</span>${effF ? `<span class="status f">${effF} formal</span>` : w ? `<span class="status w">${w} written</span>` : '<span class="status ok">Clean</span>'}</div>`;
        }).join('');
        box.innerHTML = `<div class="panel"><h2>Apply a sanction</h2>
          <form id="sf" class="form-grid">
            <div><label class="f">Delegation</label><select class="input" id="sc" required><option value="">Choose</option>${countryOpts}</select></div>
            <div><label class="f">Type</label><select class="input" id="st"><option value="written">Written warning</option><option value="formal">Formal warning</option></select></div>
            <div><label class="f">Session or day</label><input class="input" id="sd" placeholder="Write..."></div>
            <div style="grid-column:1/-1"><label class="f">Reason</label><input class="input" id="sr" required placeholder="Write..."></div>
            <div><button class="btn btn-gold" type="submit">Record sanction</button></div></form></div>
          <div class="panel"><h2>Where every delegation stands</h2><div class="tally">${tally}</div>
          <div class="table-wrap"><table class="t"><thead><tr><th>Delegation</th><th>Type</th><th>Reason</th><th>Day</th><th>By</th><th></th></tr></thead><tbody>
          ${list.length ? list.slice().sort((a, b) => b.at - a.at).map((s) => `<tr><td>${flag(country(s.country).iso)}${esc(country(s.country).short)}</td><td><span class="status ${s.type === 'formal' ? 'f' : 'w'}">${s.type === 'formal' ? 'Formal' : 'Written'}</span></td><td>${esc(s.reason)}</td><td>${esc(s.day || '')}</td><td>${esc(s.by)}<br><small style="color:var(--ink-soft)">${fmtTime(s.at)}</small></td><td><button class="btn btn-danger btn-sm" data-del="${s.id}">Remove</button></td></tr>`).join('')
            : '<tr><td colspan="6" style="color:var(--ink-soft)">No sanctions recorded yet, which is a good sign.</td></tr>'}</tbody></table></div></div>`;
        $('#sf').onsubmit = async (e) => {
          e.preventDefault();
          const fresh = await store.get('sanctions', []);
          fresh.push({ id: uid(), country: $('#sc').value, type: $('#st').value, day: $('#sd').value.trim(), reason: $('#sr').value.trim(), by, at: Date.now() });
          await store.put('sanctions', fresh); toast('Sanction recorded'); drawS();
        };
        $$('[data-del]', box).forEach((b) => b.onclick = async () => {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm'; return; }
          const fresh = (await store.get('sanctions', [])).filter((s) => s.id !== b.dataset.del);
          await store.put('sanctions', fresh); toast('Sanction removed'); drawS();
        });
      };
      return drawS();
    }

    if (tab === 'internal') {
      const drawI = async () => {
        const list = await store.get('internal', []);
        if (!box.isConnected) return;
        box.innerHTML = `<div class="panel"><h2>Internal notes</h2>
          <form id="inf"><textarea class="input" id="intext" rows="4" required placeholder="Write a note for the Dais"></textarea><div style="margin-top:10px"><button class="btn btn-gold" type="submit">Post to the board</button></div></form></div>
          <div class="board">${list.length ? list.slice().sort((a, b) => (b.pinned - a.pinned) || (b.at - a.at)).map((n) => `<div class="item"><div class="m"><span><b>${esc(n.by)}</b>, ${fmtTime(n.at)}${n.pinned ? ' (pinned)' : ''}</span><span><button class="linkbtn" style="color:var(--navy-600)" data-pin="${n.id}">${n.pinned ? 'Unpin' : 'Pin'}</button> &nbsp; <button class="linkbtn" style="color:var(--danger)" data-del="${n.id}">Delete</button></span></div><p>${esc(n.text)}</p></div>`).join('') : '<div class="empty">The board is empty for now.</div>'}</div>`;
        $('#inf').onsubmit = async (e) => {
          e.preventDefault();
          const fresh = await store.get('internal', []);
          fresh.push({ id: uid(), text: $('#intext').value.trim(), by, at: Date.now(), pinned: false });
          await store.put('internal', fresh); drawI();
        };
        $$('[data-pin]', box).forEach((b) => b.onclick = async () => { const fresh = await store.get('internal', []); const it = fresh.find((x) => x.id === b.dataset.pin); if (it) it.pinned = !it.pinned; await store.put('internal', fresh); drawI(); });
        $$('[data-del]', box).forEach((b) => b.onclick = async () => {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm delete'; return; }
          await store.put('internal', (await store.get('internal', [])).filter((x) => x.id !== b.dataset.del)); drawI();
        });
      };
      return drawI();
    }

    if (tab === 'evaluations') {
      const drawE = async () => {
        const list = await store.get('evaluations', []);
        if (!box.isConnected) return;
        const avg = (c) => { const m = list.filter((e) => e.country === c); if (!m.length) return null; return (m.reduce((s, e) => s + e.total, 0) / m.length).toFixed(1); };
        const ranking = ROSTER.map((c) => ({ c, a: avg(c.id), n: list.filter((e) => e.country === c.id).length })).filter((x) => x.a != null).sort((a, b) => b.a - a.a);
        box.innerHTML = `<div class="panel"><h2>Delegate Evaluation</h2>
          <form id="ef"><div class="form-grid"><div><label class="f">Delegation</label><select class="input" id="ec" required><option value="">Choose</option>${countryOpts}</select></div>
            <div><label class="f">Topic</label><input class="input" id="et" placeholder="Write..."></div><div><label class="f">Day</label><input class="input" id="ed" placeholder="Write..."></div></div>
            <div style="margin:12px 0">${CRITERIA.map(([k, t, d]) => `<div class="score-row"><div><b>${t}</b><small>${d}</small></div><select class="input" data-k="${k}">${[2, 3, 4, 5, 6, 7, 8].map((v) => `<option ${v === 6 ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`).join('')}</div>
            <div class="form-grid"><div><label class="f">Voluntary initiative</label><select class="input" id="e1"><option value="I">I, independent</option><option value="P">P, prompted</option><option value="N/O">N/O, no observation</option></select></div>
            <div><label class="f">Procedural independence</label><select class="input" id="e2"><option value="I">I, independent</option><option value="P">P, prompted</option><option value="N/O">N/O, no observation</option></select></div></div>
            <div class="form-grid" style="margin-top:10px"><div><label class="f">Strengths</label><textarea class="input" id="es" rows="2"></textarea></div><div><label class="f">Weaknesses</label><textarea class="input" id="ew" rows="2"></textarea></div><div><label class="f">Action for next session</label><textarea class="input" id="ea" rows="2"></textarea></div></div>
            <div style="margin-top:12px"><button class="btn btn-gold" type="submit">Save evaluation</button></div></form></div>
          <div class="panel"><h2>Running averages</h2>
            ${ranking.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Delegation</th><th>Average out of 40</th><th>Evaluations</th></tr></thead><tbody>${ranking.map((r, i) => `<tr><td>${i + 1}</td><td>${flag(r.c.iso)}${esc(r.c.short)}</td><td><b>${r.a}</b></td><td>${r.n}</td></tr>`).join('')}</tbody></table></div>` : '<p style="color:var(--ink-soft)">No evaluations yet.</p>'}</div>
          <div class="panel"><h2>All evaluations</h2><div class="table-wrap"><table class="t"><thead><tr><th>Delegation</th><th>Day and topic</th><th>Scores</th><th>Total</th><th>Notes</th><th></th></tr></thead><tbody>
            ${list.length ? list.slice().sort((a, b) => ((parseFloat(b.day) || 0) - (parseFloat(a.day) || 0)) || (b.at - a.at)).map((e) => `<tr><td>${flag(country(e.country).iso)}${esc(country(e.country).short)}</td><td>${esc(e.day)}<br><small>${esc(e.topic)}</small></td><td><small>${CRITERIA.map(([k, t]) => t + ' ' + e.scores[k]).join(', ')}<br>Initiative ${esc(e.initiative)}, independence ${esc(e.independence)}</small></td><td><b>${e.total}</b>/40</td><td><small>${e.strengths ? '<b>Strengths:</b> ' + esc(e.strengths) + '<br>' : ''}${e.weaknesses ? '<b>Weaknesses:</b> ' + esc(e.weaknesses) + '<br>' : ''}${e.action ? '<b>Next:</b> ' + esc(e.action) : ''}<br>By ${esc(e.by)}</small></td><td><button class="btn btn-danger btn-sm" data-del="${e.id}">Remove</button></td></tr>`).join('') : '<tr><td colspan="6" style="color:var(--ink-soft)">Nothing here yet.</td></tr>'}</tbody></table></div></div>`;
        $('#ef').onsubmit = async (ev) => {
          ev.preventDefault();
          const scores = {}; $$('[data-k]', box).forEach((s) => scores[s.dataset.k] = Number(s.value));
          const total = Object.values(scores).reduce((a, b) => a + b, 0);
          const fresh = await store.get('evaluations', []);
          fresh.push({ id: uid(), country: $('#ec').value, topic: $('#et').value.trim(), day: $('#ed').value.trim(), scores, total, initiative: $('#e1').value, independence: $('#e2').value, strengths: $('#es').value.trim(), weaknesses: $('#ew').value.trim(), action: $('#ea').value.trim(), by, at: Date.now() });
          await store.put('evaluations', fresh); toast('Evaluation saved'); drawE();
        };
        $$('[data-del]', box).forEach((b) => b.onclick = async () => {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm'; return; }
          await store.put('evaluations', (await store.get('evaluations', [])).filter((x) => x.id !== b.dataset.del)); drawE();
        });
      };
      return drawE();
    }

    if (tab === 'notice') {
      const attRow = () => `<div class="att-row"><input class="input att-name" placeholder="Attachment name"><label class="attach att-file-lbl"><input type="file" class="att-file" accept=".pdf,.doc,.docx" hidden><span>Choose PDF or Word</span></label><button type="button" class="btn btn-ghost btn-sm att-del" title="Remove">Remove</button></div>`;
      const wireRows = (wrap) => {
        $$('.att-row', wrap).forEach((row) => {
          const fi = $('.att-file', row);
          fi.onchange = () => {
            const f = fi.files[0];
            $('.att-file-lbl span', row).textContent = f ? f.name : 'Choose PDF or Word';
            const nm = $('.att-name', row);
            if (f && !nm.value.trim()) nm.value = f.name.replace(/\.[^.]+$/, '');
          };
          $('.att-del', row).onclick = () => row.remove();
        });
      };
      const uploadRows = async (wrap) => {
        const out = [];
        for (const row of $$('.att-row', wrap)) {
          const f = $('.att-file', row).files[0];
          if (!f) continue;
          if (f.size > 4 * 1024 * 1024) throw new Error(f.name + ' is larger than 4 MB. Try compressing it first.');
          const r = await fetch('/api/board?action=upload&name=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/octet-stream' }, body: f });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || 'Upload failed.');
          out.push({ name: $('.att-name', row).value.trim() || f.name.replace(/\.[^.]+$/, ''), url: j.file.url, ext: j.file.ext });
        }
        return out;
      };
      const drawN = async () => {
        const [n, evRaw] = await Promise.all([store.get('notice', null), store.get('events', null)]);
        if (!box.isConnected) return;
        const evs = Array.isArray(evRaw) ? evRaw : S.events.map((e) => ({ ...e, id: uid() }));
        const fileChips = (e, i) => (e.files || []).map((f, k) => `<span class="pill">${esc(f.name)} <button type="button" class="chip-x" data-delfile="${i}:${k}" title="Remove attachment">×</button></span>`).join(' ');
        box.innerHTML = `<div class="panel"><h2>Events on Home</h2>
          <form id="evf"><div class="form-grid"><div><label class="f">Title</label><input class="input" id="et1" required placeholder="Write..."></div>
            <div><label class="f">When and where</label><input class="input" id="et2" placeholder="Write..."></div></div>
            <div class="field" style="margin-top:10px"><label class="f">Description</label><textarea class="input" id="et3" rows="3"></textarea></div>
            <div class="field" style="margin-top:10px"><label class="f">Documents</label><div id="attWrap"></div><button type="button" class="btn btn-ghost btn-sm" id="attAdd">Add a document</button></div>
            <button class="btn btn-gold" type="submit" id="evBtn" style="margin-top:12px">Add event</button></form>
          <div class="table-wrap" style="margin-top:14px"><table class="t"><thead><tr><th>Event</th><th>When</th><th></th></tr></thead><tbody>
          ${evs.length ? evs.map((e, i) => `<tr><td><b>${esc(e.title)}</b><br><small>${esc(e.text || '')}</small>
              <div class="ev-files">${fileChips(e, i)}</div>
              <div class="att-more" id="more${i}" hidden></div></td>
            <td>${esc(e.when || '')}</td>
            <td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-attach="${i}">Add document</button> ${i > 0 ? `<button class="btn btn-ghost btn-sm" data-up="${i}">Move up</button> ` : ''}<button class="btn btn-danger btn-sm" data-delev="${i}">Remove</button></td></tr>`).join('') : '<tr><td colspan="3" style="color:var(--ink-soft)">No events.</td></tr>'}</tbody></table></div></div>
          <div class="panel"><h2>Announcement</h2>
          <textarea class="input" id="na" rows="3">${esc((n && n.announcement) || '')}</textarea>
          <div style="margin-top:10px"><button class="btn btn-gold" id="nsave">Publish announcement</button>${n && n.updatedBy ? `<span class="hint" style="margin-left:10px">Last updated by ${esc(n.updatedBy)}, ${fmtTime(n.updatedAt)}</span>` : ''}</div></div>`;
        const saveEv = async (list) => { await store.put('events', list); drawN(); };
        const attWrap = $('#attWrap');
        $('#attAdd').onclick = () => { attWrap.insertAdjacentHTML('beforeend', attRow()); wireRows(attWrap); };
        $('#evf').onsubmit = async (e) => {
          e.preventDefault();
          const btn = $('#evBtn'); btn.disabled = true; btn.textContent = 'Saving...';
          try {
            const files = await uploadRows(attWrap);
            evs.push({ id: uid(), title: $('#et1').value.trim(), when: $('#et2').value.trim(), text: $('#et3').value.trim(), files });
            await saveEv(evs); toast('Event added');
          } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = 'Add event'; }
        };
        $$('[data-attach]', box).forEach((b) => b.onclick = () => {
          const i = Number(b.dataset.attach); const more = $('#more' + i);
          if (!more.hidden) { more.hidden = true; more.innerHTML = ''; return; }
          more.hidden = false;
          more.innerHTML = `<div class="att-list">${attRow()}</div><button type="button" class="btn btn-gold btn-sm att-save">Save document</button>`;
          const list = $('.att-list', more); wireRows(list);
          $('.att-save', more).onclick = async (ev) => {
            const sb = ev.currentTarget; sb.disabled = true; sb.textContent = 'Uploading...';
            try {
              const files = await uploadRows(list);
              if (!files.length) throw new Error('Choose a file first.');
              evs[i].files = (evs[i].files || []).concat(files);
              await saveEv(evs); toast('Document added');
            } catch (err) { toast(err.message); sb.disabled = false; sb.textContent = 'Save document'; }
          };
        });
        $$('[data-delfile]', box).forEach((b) => b.onclick = async () => {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Remove?'; return; }
          const [i, k] = b.dataset.delfile.split(':').map(Number);
          evs[i].files = (evs[i].files || []).filter((_, j) => j !== k);
          await saveEv(evs);
        });
        $$('[data-delev]', box).forEach((b) => b.onclick = async () => {
          if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm'; return; }
          const idx = Number(b.dataset.delev);
          await saveEv(evs.filter((_, j) => j !== idx));
        });
        $$('[data-up]', box).forEach((b) => b.onclick = async () => { const i = Number(b.dataset.up); [evs[i - 1], evs[i]] = [evs[i], evs[i - 1]]; await saveEv(evs); });
        $('#nsave').onclick = async () => {
          await store.put('notice', { announcement: $('#na').value.trim(), updatedBy: by, updatedAt: Date.now() });
          toast(store.online() ? 'Published' : 'Saved in this browser only');
        };
      };
      return drawN();
    }

    if (tab === 'delegations') {
      let has = {};
      if (store.online()) { try { has = (await api('/api/data?key=pins')).value || {}; } catch {} }
      let names = {};
      try { names = await fetch('/api/private?file=delegates.json&t=' + encodeURIComponent(session.token)).then((r) => r.ok ? r.json() : {}); } catch {}
      if (!box.isConnected) return;
      const off = store.online() ? '' : 'disabled title="Needs the online database"';
      box.innerHTML = `<div class="panel"><div class="sheet-head"><h2>Attendance</h2><a class="btn btn-ghost btn-sm" href="https://docs.google.com/spreadsheets/d/1uV5_3CABXLpHdNI2BQOSk_IAU-q03yCcTJkTxOF7iuk/edit?usp=sharing" target="_blank" rel="noopener">Open in Google Sheets</a></div>
          <div class="sheet-scroll" id="sheetBox"><div class="sheet-crop"><iframe src="https://docs.google.com/spreadsheets/d/1uV5_3CABXLpHdNI2BQOSk_IAU-q03yCcTJkTxOF7iuk/edit?usp=sharing&rm=minimal" title="Attendance sheet" loading="lazy" scrolling="no"></iframe></div><button type="button" class="sheet-shield" id="sheetShield">Click to edit the sheet</button></div></div>
        <div class="panel"><h2>Delegations and PINs</h2><p class="sub">Type a PIN and press Set PIN to give it to a delegation. A new PIN replaces the old one, and their notes are kept.</p>
        <div class="table-wrap"><table class="t"><thead><tr><th>Delegation</th><th>Delegate</th><th>Seat</th><th>PIN</th></tr></thead><tbody>
        ${ROSTER.map((c) => `<tr><td>${flag(c.iso)}<b>${esc(c.short)}</b><br><small>${esc(c.name)}</small></td><td>${esc(names[c.id] || '')}</td><td>${['china','france','russia','uk','usa'].includes(c.id) ? 'Permanent' : 'Non-permanent'}</td>
          <td style="white-space:nowrap"><span class="hint" data-state="${c.id}" style="display:inline-block;min-width:56px">${has[c.id] ? 'Set' : 'Not set'}</span><input class="input" style="width:120px;display:inline-block" data-pin="${c.id}" placeholder="New PIN" autocomplete="off" ${off}> <button class="btn btn-gold btn-sm" data-setpin="${c.id}" ${off}>Set PIN</button></td></tr>`).join('')}</tbody></table></div></div>
`;
      const shield = $('#sheetShield'), sbox = $('#sheetBox');
      shield.onclick = () => { shield.hidden = true; };
      sbox.addEventListener('mouseleave', () => { shield.hidden = false; });
      $$('[data-setpin]', box).forEach((b) => b.onclick = async () => {
        const id = b.dataset.setpin;
        const inp = $(`[data-pin="${id}"]`, box);
        const pin = inp.value.trim();
        if (pin.length < 4) { toast('A PIN needs at least 4 characters.'); return; }
        try {
          await api('/api/data?key=setpin', { method: 'POST', body: JSON.stringify({ country: id, pin }) });
          toast('PIN set for ' + country(id).short);
          inp.value = '';
          $(`[data-state="${id}"]`, box).textContent = 'Set';
        } catch (e) { toast(e.message); }
      });
      return;
    }

    if (tab === 'files') {
      box.innerHTML = S.privateFiles.map((g) => `<section class="doc-group"><h2>${esc(g.group)}</h2><div class="docs">${g.items.map(([t, f]) =>
        `<a class="doc" target="_blank" rel="noopener" href="/api/private?file=${encodeURIComponent(f)}&t=${encodeURIComponent(session.token)}"><div class="thumb" style="background:linear-gradient(135deg,#4a3a12,#0c2a5b)"><span class="ft">${fileType(f)}</span><img src="assets/unsc-logo.png" alt=""></div><div class="body"><h3>${esc(t)}</h3><p>Dais only</p></div></a>`).join('')}</div></section>`).join('');
    }
  }

  /* ---------------- FORMAL SESSION (mock sessions, temporary) ---------------- */
  const RC_ICON = {
    doc: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 9h6M9 13h6M9 17h3"/></svg>',
    amend: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M14 3v5h5"/><path d="M19 8v3"/><path d="m18.4 13.6 2 2L15 21h-2v-2z"/></svg>',
    vote: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M6 20V9h12v11"/><path d="m9 13 2 2 4-4"/></svg>',
    rec: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v4H4z"/><path d="M5 8v12h14V8"/><path d="M10 12h4"/></svg>',
  };
  const RES_STATUS = { pending: ['Awaiting approval', 'wait'], approved: ['Approved', 'ok'], returned: ['Returned', 'bad'], adopted: ['Adopted', 'ok'], failed: ['Not adopted', 'bad'] };
  const AMD_STATUS = { pending: ['Awaiting review', 'wait'], friendly: ['Friendly, accepted', 'ok'], unfriendly: ['Unfriendly, goes to a vote', 'warn'], disallowed: ['Disallowed', 'bad'], adopted: ['Adopted by vote', 'ok'], rejected: ['Rejected by vote', 'bad'] };
  const AMD_KIND = { add: 'Add a clause', modify: 'Change a clause', strike: 'Strike a clause' };
  const VOTE_LBL = { for: 'In favour', against: 'Against', abstain: 'Abstention', 'did not vote': 'Did not vote', absent: 'Absent' };
  const ROLL_LBL = { present: 'Present', voting: 'Present and voting', absent: 'Absent', '': 'Not marked yet' };
  const pillS = ([t, k]) => `<span class="rc-pill ${k}">${esc(t)}</span>`;
  const flagList = (ids) => (ids || []).map((id) => `<span class="rc-flag">${flag(country(id).iso)}${esc(country(id).short)}</span>`).join('');
  let rcAs = '';
  const rcQ = () => (rcAs ? '&as=' + encodeURIComponent(rcAs) : '');
  const rcApi = (action, body) => api('/api/rc?action=' + action + rcQ(), { method: 'POST', body: JSON.stringify(body || {}) });

  async function uploadDoc(f) {
    if (f.size > 4 * 1024 * 1024) throw new Error('That file is larger than 4 MB. Try compressing it first.');
    const r = await fetch('/api/board?action=upload&name=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/octet-stream' }, body: f });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Upload failed.');
    return j.file;
  }

  async function viewRC(sub) {
    const tab = ['drafts', 'amendments', 'voting', 'records'].includes(sub) ? sub : 'drafts';
    rcAs = isAdmin() ? ls.get('unsc.rcAs', '') : '';
    if (rcAs && !ROSTER.some((c) => c.id === rcAs)) rcAs = '';
    const admin = isAdmin() && !rcAs;
    const me = rcAs || session.user.id;
    const myApp = app;
    app.innerHTML = shell(`
      <section class="rc-head"><img class="bgem" src="assets/emblem-light.png" alt="">
        <h1>Formal Session</h1><div class="rc-sub" id="rcTitle"></div><div class="gold-line"></div></section>
      ${isAdmin() ? `<div class="rc-viewas"><label for="rcAs">Viewing as</label><select class="input" id="rcAs"><option value="">Dais</option>${ROSTER.map((c) => `<option value="${c.id}" ${c.id === rcAs ? 'selected' : ''}>${esc(c.short)}</option>`).join('')}</select>${rcAs ? `<span>You see exactly what ${esc(country(rcAs).short)} sees, and anything you do here is done as ${esc(country(rcAs).short)}.</span>` : '<span>Pick a delegation to try the delegate side before delegations can.</span>'}</div>` : ''}
      <div class="rc-card" id="rcOverview"><p class="muted" style="padding:18px">Loading...</p></div>
      <div class="tabs rc-tabs">${[['drafts', 'Draft resolutions'], ['amendments', 'Amendments'], ['voting', admin ? 'Roll call and voting' : 'Voting'], ['records', 'Voting records']].map(([k, t]) => `<a href="#/resolutions/${k}" class="${k === tab ? 'on' : ''}">${t}</a>`).join('')}</div>
      <div id="rcForm"></div><div id="rcList"></div><div id="rcSettings"></div>`, '#/resolutions');

    if ($('#rcAs')) $('#rcAs').onchange = (e) => { ls.set('unsc.rcAs', e.target.value); render(); };
    let st = null;
    const load = async () => { st = (await api('/api/rc?x=1' + rcQ())).value; return st; };
    try { await load(); } catch (e) {
      if (app !== myApp) return;
      $('#rcOverview').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return;
    }
    if (app !== myApp) return;

    const approved = () => st.resolutions.filter((r) => r.status === 'approved');
    const resLabel = (r) => r.code || 'Draft awaiting a number';
    const fixLbl = (l) => String(l || '').replace(/^([A-Z][^\s,]*\d), (.+)$/, '$2 ($1)');
    const resFull = (r) => r.title + (r.code ? ' (' + r.code + ')' : '');

    function drawOverview() {
      $('#rcTitle').textContent = st.meta.title || '';
      const visible = st.resolutions.filter((r) => r.status !== 'returned' || admin || r.by === me);
      const pend = st.amendments.filter((a) => a.status === 'pending').length;
      const row = (href, icon, title, subt, pill) => `<a class="rc-row" href="${href}"><span class="ic">${icon}</span><span class="tx"><b>${title}</b><small>${subt}</small></span>${pill}</a>`;
      $('#rcOverview').innerHTML =
        (visible.length ? visible.map((r) => row('#/resolutions/drafts', RC_ICON.doc, esc(resFull(r)), r.code ? 'Draft resolution' : 'Draft awaiting a number', pillS(RES_STATUS[r.status] || ['', '']))).join('')
          : row('#/resolutions/drafts', RC_ICON.doc, 'Draft resolutions', 'No drafts submitted yet', pillS(['Awaiting submission', 'wait']))) +
        row('#/resolutions/amendments', RC_ICON.amend, 'Amendments', admin ? 'Submitted modifications' : 'Your submitted modifications', pillS(pend ? [pend + ' awaiting review', 'wait'] : [st.amendments.length + ' submitted', 'muted'])) +
        row('#/resolutions/voting', RC_ICON.vote, admin ? 'Roll call and voting' : 'Voting', st.meta.open ? esc(fixLbl(st.meta.open.label)) : 'In favour, against or abstention', pillS(st.meta.open ? ['Voting open', 'live'] : ['No vote open', 'muted'])) +
        row('#/resolutions/records', RC_ICON.rec, 'Voting records', 'Final outcome of the Council', pillS([st.records.length + (st.records.length === 1 ? ' vote' : ' votes'), 'muted']));
    }

    /* ----- forms (drawn once, so typing is never interrupted) ----- */
    function countryChecks(name) {
      return `<div class="rc-checks">${ROSTER.map((c) => `<label><input type="checkbox" name="${name}" value="${c.id}"> ${flag(c.iso)}${esc(c.short)}</label>`).join('')}</div>`;
    }
    // each delegation can be in only one group, and submitters and co-submitters have a limit
    function wireChecks(form) {
      const LIMIT = { subs: 2, cosubs: 3, sigs: 99 };
      const sync = () => {
        const taken = {};
        $$('input[type="checkbox"]:checked', form).forEach((x) => { taken[x.value] = x.name; });
        $$('input[type="checkbox"]', form).forEach((x) => {
          const full = !x.checked && $$(`input[name="${x.name}"]:checked`, form).length >= LIMIT[x.name];
          const elsewhere = taken[x.value] && taken[x.value] !== x.name;
          x.disabled = full || Boolean(elsewhere);
          x.parentElement.classList.toggle('off', x.disabled);
        });
      };
      $$('input[type="checkbox"]', form).forEach((x) => { x.onchange = sync; });
      sync();
    }
    function drawForm() {
      const box = admin && tab === 'voting' ? $('#rcSettings') : $('#rcForm');
      if (admin) {
        if (tab === 'voting') {
          box.innerHTML = `<div class="panel"><h2>Settings</h2><div class="form-grid">
            <div><label class="f">Session name</label><input class="input" id="mTitle" value="${esc(st.meta.title)}"></div>
            <div><label class="f">Document code before the number</label><input class="input" id="mPrefix" value="${esc(st.meta.prefix)}"></div>
            <div><label class="f">Votes in favour needed to adopt</label><input class="input" id="mThr" type="number" min="1" max="${ROSTER.length}" value="${esc(st.meta.threshold)}"></div></div>
            <label class="rc-toggle"><input type="checkbox" id="mHome" ${st.meta.showHome !== false ? 'checked' : ''}> Show the Formal Session button on Home for delegates</label>
            <div class="rc-actions"><button class="btn btn-gold btn-sm" id="mSave">Save settings</button><button class="btn btn-danger btn-sm" id="mReset">Clear everything for a new mock session</button></div>
            <p class="hint">A draft resolution fails if any permanent member votes against it. Amendments have no veto.</p></div>`;
          $('#mSave').onclick = async () => {
            try { await rcApi('meta', { title: $('#mTitle').value, prefix: $('#mPrefix').value, threshold: Number($('#mThr').value), showHome: $('#mHome').checked }); toast('Settings saved'); refresh(true); } catch (e) { toast(e.message); }
          };
          $('#mReset').onclick = async (ev) => {
            const b = ev.currentTarget;
            if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'This deletes all drafts, amendments, roll call and records. Press again to confirm'; return; }
            try { await rcApi('reset', { confirm: 'CLEAR' }); toast('Formal Session cleared'); b.dataset.sure = ''; b.textContent = 'Clear everything for a new mock session'; refresh(true); } catch (e) { toast(e.message); }
          };
        } else box.innerHTML = '';
        return;
      }
      if (tab === 'drafts') {
        box.innerHTML = `<form class="panel" id="resForm"><h2>Submit a draft resolution</h2>
          <div class="field"><label class="f">Resolution Title</label><input class="input" id="rTitle" maxlength="200" required placeholder="Write..."></div>
          <div class="field" style="margin-top:10px"><label class="f">Submitters (up to 2 delegations)</label>${countryChecks('subs')}</div>
          <div class="field" style="margin-top:10px"><label class="f">Co-submitters (up to 3 delegations)</label>${countryChecks('cosubs')}</div>
          <div class="field" style="margin-top:10px"><label class="f">Signatories</label>${countryChecks('sigs')}</div>
          <div class="form-grid" style="margin-top:10px">
            <div><label class="f">Upload the document</label><label class="btn btn-ghost btn-sm file-btn">${I.paperclip} <span id="rFileLbl">Choose PDF or Word</span><input type="file" id="rFile" accept=".pdf,.doc,.docx" hidden></label></div>
            <div><label class="f">Or paste a link</label><input class="input" id="rLink" placeholder="https://docs.google.com/..."></div></div>
          <div class="field" style="margin-top:10px"><label class="f">Note for the Dais (optional)</label><input class="input" id="rNote" maxlength="600" placeholder="Write..."></div>
          <button class="btn btn-gold" type="submit" id="rBtn" style="margin-top:12px">Submit draft resolution</button></form>`;
        wireChecks($('#resForm'));
        const fi = $('#rFile');
        fi.onchange = () => { $('#rFileLbl').textContent = fi.files[0] ? fi.files[0].name : 'Choose PDF or Word'; };
        $('#resForm').onsubmit = async (e) => {
          e.preventDefault();
          const btn = $('#rBtn'); btn.disabled = true;
          try {
            let file = null;
            if (fi.files[0]) { btn.textContent = 'Uploading...'; file = await uploadDoc(fi.files[0]); }
            const link = $('#rLink').value.trim();
            if (!$$('input[name="subs"]:checked').length) throw new Error('Choose at least one submitter.');
            if (!file && !link) throw new Error('Attach the document or paste a link to it.');
            if (link && !/^https:\/\//i.test(link)) throw new Error('The link must start with https://');
            btn.textContent = 'Submitting...';
            await rcApi('submitRes', { title: $('#rTitle').value, link, file, note: $('#rNote').value,
              submitters: $$('input[name="subs"]:checked').map((x) => x.value), cosubmitters: $$('input[name="cosubs"]:checked').map((x) => x.value), signatories: $$('input[name="sigs"]:checked').map((x) => x.value) });
            $('#resForm').reset(); wireChecks($('#resForm')); $('#rFileLbl').textContent = 'Choose PDF or Word';
            toast('Draft resolution submitted'); refresh(true);
          } catch (err) { toast(err.message); }
          finally { btn.disabled = false; btn.textContent = 'Submit draft resolution'; }
        };
      } else if (tab === 'amendments') {
        const opts = approved();
        box.innerHTML = `<form class="panel" id="amdForm"><h2>Submit an amendment</h2>
          ${opts.length ? `<div class="form-grid"><div><label class="f">Draft resolution</label><select class="input" id="aRes" required>${opts.map((r) => `<option value="${r.id}">${esc(resFull(r))}</option>`).join('')}</select></div>
            <div><label class="f">Type</label><select class="input" id="aKind">${Object.entries(AMD_KIND).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
            <div><label class="f">Operative clause</label><input class="input" id="aClause" maxlength="40" placeholder="For example 3 or 4(b)"></div></div>
          <div class="field" style="margin-top:10px"><label class="f">Amendment text</label><textarea class="input" id="aText" rows="4" maxlength="3000" required placeholder="Write the new wording, or what should be removed"></textarea></div>
          <button class="btn btn-gold" type="submit" id="aBtn" style="margin-top:12px">Send to the Dais</button>`
          : '<div class="empty">Amendments open once the Dais approves a draft resolution.</div>'}</form>`;
        if (opts.length) $('#amdForm').onsubmit = async (e) => {
          e.preventDefault();
          const btn = $('#aBtn'); btn.disabled = true;
          try {
            await rcApi('submitAmend', { resId: $('#aRes').value, kind: $('#aKind').value, clause: $('#aClause').value, text: $('#aText').value });
            $('#aText').value = ''; $('#aClause').value = ''; toast('Amendment sent to the Dais'); refresh(true);
          } catch (err) { toast(err.message); }
          finally { btn.disabled = false; }
        };
      } else box.innerHTML = '';
    }

    /* ----- live lists (redrawn on every refresh) ----- */
    const docBtns = (r) => `${r.file ? `<a class="pill" href="${esc(r.file.url)}" target="_blank" rel="noopener">${I.dl} ${esc(r.file.name || 'Document')}</a>` : ''}${r.link ? `<a class="pill" href="${esc(r.link)}" target="_blank" rel="noopener">${I.arrow} Open link</a>` : ''}`;
    function listDrafts() {
      const list = st.resolutions.slice().sort((a, b) => (a.code && b.code ? a.code.localeCompare(b.code, undefined, { numeric: true }) : a.code ? -1 : b.code ? 1 : a.at - b.at));
      if (!list.length) return '<div class="empty">No draft resolutions yet.</div>';
      return list.map((r) => `<article class="panel rc-item">
        <div class="rc-item-head"><div>${r.code ? '' : `<div class="rc-code">${esc(resLabel(r))}</div>`}<h3>${esc(resFull(r))}</h3></div>${pillS(RES_STATUS[r.status] || ['', ''])}</div>
        <div class="rc-meta"><span>Submitters</span>${flagList(r.sponsors)}</div>
        ${(r.cosponsors || []).length ? `<div class="rc-meta"><span>Co-submitters</span>${flagList(r.cosponsors)}</div>` : ''}
        ${(r.signatories || []).length ? `<div class="rc-meta"><span>Signatories</span>${flagList(r.signatories)}</div>` : ''}
        <div class="docs-inline">${docBtns(r)}</div>
        ${r.note && (admin || r.by === me) ? `<p class="rc-note"><b>Note to the Dais:</b> ${esc(r.note)}</p>` : ''}
        ${r.comment && (admin || r.by === me) ? `<p class="rc-note"><b>Dais:</b> ${esc(r.comment)}</p>` : ''}
        ${admin ? `<div class="rc-actions">
            ${r.status === 'pending' || r.status === 'returned' ? `<input class="input rc-comment" data-comment="${r.id}" placeholder="Comment for the submitters (optional)"><button class="btn btn-gold btn-sm" data-rev="${r.id}" data-d="approve">Approve</button>${r.status === 'pending' ? `<button class="btn btn-ghost btn-sm" data-rev="${r.id}" data-d="return">Return to submitters</button>` : ''}` : ''}
            ${r.status === 'approved' && !st.meta.open ? `<button class="btn btn-primary btn-sm" data-open="res:${r.id}">Put to a vote</button>` : ''}
            <button class="btn btn-danger btn-sm" data-delres="${r.id}">Delete</button></div>`
          : r.by === me && r.status === 'pending' ? `<div class="rc-actions"><button class="btn btn-danger btn-sm" data-delres="${r.id}">Withdraw</button></div>` : ''}
      </article>`).join('');
    }
    function listAmendments() {
      const list = st.amendments.slice().reverse();
      if (!list.length) return `<div class="empty">${admin ? 'No amendments yet.' : 'You have not sent any amendments.'}</div>`;
      return list.map((a) => `<article class="panel rc-item">
        <div class="rc-item-head"><div><div class="rc-code">${esc(a.resTitle ? a.resTitle + (a.resCode ? ' (' + a.resCode + ')' : '') : (a.resCode || 'Draft'))}${a.clause ? ', operative clause ' + esc(a.clause) : ''}</div><h3>${esc(AMD_KIND[a.kind] || 'Amendment')}</h3></div>${pillS(AMD_STATUS[a.status] || ['', ''])}</div>
        ${admin ? `<div class="rc-meta"><span>From</span>${flagList([a.by])}</div>` : ''}
        <p class="rc-text">${esc(a.text)}</p><small class="muted">Sent ${fmtTime(a.at)}</small>
        ${admin ? `<div class="rc-actions">
            ${['pending', 'friendly', 'unfriendly', 'disallowed'].includes(a.status) ? `<button class="btn btn-gold btn-sm" data-amd="${a.id}" data-d="friendly" ${a.status === 'friendly' ? 'disabled' : ''}>Friendly</button><button class="btn btn-ghost btn-sm" data-amd="${a.id}" data-d="unfriendly" ${a.status === 'unfriendly' ? 'disabled' : ''}>Unfriendly</button><button class="btn btn-ghost btn-sm" data-amd="${a.id}" data-d="disallowed" ${a.status === 'disallowed' ? 'disabled' : ''}>Disallow</button>` : ''}
            ${a.status === 'unfriendly' && !st.meta.open ? `<button class="btn btn-primary btn-sm" data-open="amd:${a.id}">Put to a vote</button>` : ''}
            <button class="btn btn-danger btn-sm" data-delamd="${a.id}">Delete</button></div>`
          : a.status === 'pending' ? `<div class="rc-actions"><button class="btn btn-danger btn-sm" data-delamd="${a.id}">Withdraw</button></div>` : ''}
      </article>`).join('');
    }
    function listVoting() {
      const open = st.meta.open;
      if (admin) {
        const votes = st.votes || {};
        const roll = st.roll || {};
        const n = (c) => Object.values(votes).filter((v) => v === c).length;
        const rollRows = ROSTER.map((c) => `<tr><td>${flag(c.iso)}<b>${esc(c.short)}</b></td><td><div class="rc-seg">${['present', 'voting', 'absent'].map((s) => `<button type="button" class="${roll[c.id] === s ? 'on ' + s : ''}" data-roll="${c.id}" data-s="${s}">${ROLL_LBL[s]}</button>`).join('')}</div></td>${open ? `<td>${votes[c.id] ? `<span class="rc-vote ${votes[c.id]}">${VOTE_LBL[votes[c.id]]}</span>` : '<span class="muted">Waiting</span>'}</td>` : ''}</tr>`).join('');
        const items = [...approved().map((r) => ['res:' + r.id, resFull(r)]), ...st.amendments.filter((a) => a.status === 'unfriendly').map((a) => ['amd:' + a.id, 'Amendment to ' + (a.resTitle ? a.resTitle + (a.resCode ? ' (' + a.resCode + ')' : '') : (a.resCode || 'draft')) + (a.clause ? ', clause ' + a.clause : '') + ' from ' + country(a.by).short])];
        return `${open ? `<div class="panel rc-open"><div class="rc-item-head"><div><div class="rc-code">Voting open</div><h3>${esc(fixLbl(open.label))}</h3></div></div>
            <div class="rc-tally"><span><b>${n('for')}</b> in favour</span><span><b>${n('against')}</b> against</span><span><b>${n('abstain')}</b> abstentions</span><span><b>${Object.keys(votes).length}</b> of ${ROSTER.length} voted</span></div>
            <div class="rc-actions"><button class="btn btn-gold btn-sm" id="closeVote">Close the vote and record the result</button><button class="btn btn-ghost btn-sm" id="cancelVote">Cancel this vote</button></div></div>`
          : `<div class="panel"><h2>Put something to a vote</h2>${items.length ? `<div class="rc-actions">${items.map(([k, t]) => `<button class="btn btn-primary btn-sm" data-open="${k}">${esc(t)}</button>`).join('')}</div>` : '<p class="sub" style="margin:0">Approve a draft resolution, or mark an amendment as unfriendly, to put it to a vote.</p>'}</div>`}
          <div class="panel"><div class="sheet-head"><h2>Roll call</h2><div class="rc-actions" style="margin:0"><button class="btn btn-ghost btn-sm" data-rollall="present">Everyone present</button><button class="btn btn-ghost btn-sm" data-rollall="">Clear roll call</button></div></div>
          <p class="sub">Present delegations can vote in favour, against or abstain. Present and voting delegations cannot abstain. Absent delegations cannot vote.</p>
          <div class="table-wrap"><table class="t"><thead><tr><th>Delegation</th><th>Roll call</th>${open ? '<th>Vote</th>' : ''}</tr></thead><tbody>${rollRows}</tbody></table></div></div>`;
      }
      const my = (st.roll || {})[me] || '';
      const mine = (st.votes || {})[me] || '';
      const canVote = my === 'present' || my === 'voting';
      return `<div class="panel"><h2>Roll call</h2><p class="sub" style="margin:0">${esc(country(me).short)} is marked as <b>${esc(ROLL_LBL[my])}</b>.${my === 'voting' ? ' Present and voting delegations cannot abstain.' : my === 'absent' ? ' Absent delegations cannot vote.' : !my ? ' The Dais has not taken the roll call yet.' : ''}</p></div>
        ${open ? `<div class="panel rc-open"><div class="rc-item-head"><div><div class="rc-code">Voting open</div><h3>${esc(fixLbl(open.label))}</h3></div></div>
          <div class="rc-ballot">${['for', 'against', 'abstain'].map((c) => { const off = !canVote || (c === 'abstain' && my === 'voting'); return `<button type="button" class="rc-cast ${c}${mine === c ? ' on' : ''}" data-cast="${c}" ${off ? 'disabled' : ''}>${VOTE_LBL[c]}</button>`; }).join('')}</div>
          ${canVote ? '' : '<p class="hint">You can vote once the Dais marks you as present.</p>'}</div>`
          : '<div class="empty">No vote is open right now. This page updates on its own when the Dais opens one.</div>'}`;
    }
    function listRecords() {
      if (!st.records.length) return '<div class="empty">No votes have been taken yet.</div>';
      return st.records.slice().reverse().map((r) => `<article class="panel rc-item">
        <div class="rc-item-head"><div><div class="rc-code">${r.type === 'res' ? 'Draft resolution' : 'Amendment'}</div><h3>${esc(fixLbl(r.label))}</h3></div>${pillS(r.passed ? ['Adopted', 'ok'] : ['Not adopted', 'bad'])}</div>
        <div class="rc-tally"><span><b>${r.for}</b> in favour</span><span><b>${r.against}</b> against</span><span><b>${r.abstain}</b> abstentions</span><span><b>${r.notVoting}</b> not voting</span></div>
        <p class="hint" style="margin:6px 0 0">${r.veto ? 'A permanent member voted against, so the draft was not adopted. ' : ''}${r.threshold} votes in favour were needed.${!admin && r.mine ? ` Your vote: <b>${esc(VOTE_LBL[r.mine] || r.mine)}</b>.` : ''}</p>
        ${admin && r.byCountry ? `<div class="rc-breakdown">${ROSTER.map((c) => `<span>${flag(c.iso)}${esc(c.short)} <b class="rc-vote ${esc(r.byCountry[c.id] || '')}">${esc(VOTE_LBL[r.byCountry[c.id]] || r.byCountry[c.id] || '')}</b></span>`).join('')}</div>` : ''}
      </article>`).join('');
    }

    function drawList() {
      const box = $('#rcList');
      box.innerHTML = tab === 'drafts' ? listDrafts() : tab === 'amendments' ? listAmendments() : tab === 'voting' ? listVoting() : listRecords();
      const act = (fn) => async (ev) => { const b = ev.currentTarget; b.disabled = true; try { await fn(b); refresh(true); } catch (e) { toast(e.message); b.disabled = false; } };
      $$('[data-rev]', box).forEach((b) => b.onclick = act((x) => rcApi('reviewRes', { id: x.dataset.rev, decision: x.dataset.d, comment: ($(`[data-comment="${x.dataset.rev}"]`, box) || {}).value || '' })));
      $$('[data-amd]', box).forEach((b) => b.onclick = act((x) => rcApi('reviewAmend', { id: x.dataset.amd, decision: x.dataset.d })));
      $$('[data-open]', box).forEach((b) => b.onclick = act((x) => { const [type, id] = x.dataset.open.split(':'); return rcApi('openVote', { type, id }); }));
      $$('[data-roll]', box).forEach((b) => b.onclick = act((x) => rcApi('roll', { country: x.dataset.roll, status: x.classList.contains('on') ? '' : x.dataset.s })));
      $$('[data-rollall]', box).forEach((b) => b.onclick = act((x) => rcApi('roll', { country: '*', status: x.dataset.rollall })));
      $$('[data-cast]', box).forEach((b) => b.onclick = act((x) => rcApi('vote', { choice: x.dataset.cast })));
      const two = (sel, key, action, word) => $$(sel, box).forEach((b) => b.onclick = async () => {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Confirm ' + word; return; }
        try { await rcApi(action, { id: b.dataset[key] }); refresh(true); } catch (e) { toast(e.message); }
      });
      two('[data-delres]', 'delres', 'withdrawRes', admin ? 'delete' : 'withdraw');
      two('[data-delamd]', 'delamd', 'withdrawAmend', admin ? 'delete' : 'withdraw');
      if ($('#closeVote')) $('#closeVote').onclick = act(() => rcApi('closeVote'));
      if ($('#cancelVote')) $('#cancelVote').onclick = act(() => rcApi('cancelVote'));
    }

    let formKey = '';
    async function refresh(force) {
      if (app !== myApp || !document.body.contains($('#rcList'))) { clearInterval(timer); return; }
      const box = $('#rcList');
      if (!force && box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      try { await load(); } catch (e) { if (e.status === 401) { clearInterval(timer); logout(true); } return; }
      if (app !== myApp) return;
      drawOverview();
      // the forms only change when the list of approved drafts changes, so typing is never lost
      const k = tab + '|' + approved().map((r) => r.id + r.code).join(',') + '|' + (admin && tab === 'voting' ? JSON.stringify(st.meta) : '');
      if (k !== formKey && !(($('#rcForm').contains(document.activeElement) || $('#rcSettings').contains(document.activeElement)) && !force)) { formKey = k; drawForm(); }
      drawList();
    }
    const timer = setInterval(() => { if (!document.hidden) refresh(false); }, 5000);
    window.addEventListener('hashchange', () => clearInterval(timer), { once: true });
    formKey = tab + '|' + approved().map((r) => r.id + r.code).join(',') + '|' + (admin && tab === 'voting' ? JSON.stringify(st.meta) : '');
    drawOverview(); drawForm(); drawList();
  }

  /* ---------------- Conference Display control panel (Dais only) ---------------- */
  async function viewDisplay(sub) {
    if (!isAdmin()) { location.hash = '#/'; return; }
    const SCREENS = [
      ['standby', 'Standby'], ['gsl', "General Speakers' List"], ['mod', 'Moderated caucus'], ['unmod', 'Unmoderated caucus'],
      ['docs', 'Document submission'], ['approval', 'Draft resolution review'], ['formal', 'Formal session'],
      ['vote', 'Voting'], ['outcome', 'Final outcome'], ['announce', 'Announcement'],
    ];
    const NAMES = Object.fromEntries(SCREENS);
    let edit = SCREENS.some(([k]) => k === sub) || sub === 'setup' ? sub : 'standby';
    const myApp = app;
    const screenUrl = location.origin + '/display.html';
    app.innerHTML = shell(`
      <section class="hub-head admin-head"><img class="bgem" src="assets/emblem-light.png" alt=""><h1>Conference Display</h1><div class="gold-line"></div>
        <div class="head-links"><a class="btn btn-gold btn-sm" href="display.html" target="_blank" rel="noopener">Open projector screen</a><button type="button" class="btn btn-ghost-light btn-sm" id="cdCopy">Copy screen link</button><a class="btn btn-ghost-light btn-sm" href="#/presidency">Back to Dais Only</a></div></section>
      <div class="cd">
        <aside class="cd-side">
          <div class="cd-prev"><iframe id="cdFrame" src="display.html?embed=1" title="Projector preview" tabindex="-1"></iframe></div>
          <div class="cd-now">On screen: <b id="cdNow"></b></div>
          <nav class="cd-nav" id="cdNav"></nav>
          <a href="#/display/setup" class="cd-setup ${edit === 'setup' ? 'on' : ''}" data-edit="setup">Session details, voting rules and delegations</a>
        </aside>
        <section class="cd-main" id="cdMain"><p class="muted">Loading...</p></section>
      </div>`, '#/presidency');
    $('#cdCopy').onclick = async () => { try { await navigator.clipboard.writeText(screenUrl); toast('Screen link copied'); } catch { toast(screenUrl); } };

    let S = null; let offset = 0; let drafts = []; let amends = [];
    const frame = $('#cdFrame');
    const pushPreview = (preview, now) => { try { frame.contentWindow.postMessage({ unscDisplay: preview, now }, location.origin); } catch {} };
    const take = (j) => { S = j.value; if (j.now) offset = j.now - Date.now(); if (j.drafts) drafts = j.drafts; if (j.amendments) amends = j.amendments; if (j.preview) pushPreview(j.preview, j.now); };
    const load = async () => take(await api('/api/display?admin=1'));
    const post = async (action, body, redraw) => {
      try { take(await api('/api/display?action=' + action, { method: 'POST', body: JSON.stringify(body || {}) })); drawChrome(); if (redraw !== false) drawEditor(); return true; }
      catch (e) { toast(e.message); if (e.status === 401) logout(true); return false; }
    };
    const patch = (p, redraw) => post('patch', { patch: p }, redraw);
    try { await load(); } catch (e) { if (app === myApp) $('#cdMain').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (app !== myApp) return;

    const M = () => S.settings.members;
    const mName = (id) => (M().find((m) => m.id === id) || { name: id }).name;
    const mFlag = (id) => { const m = M().find((x) => x.id === id); return m && m.iso ? flag(m.iso) : ''; };
    const left = (t) => (t.endsAt ? Math.max(0, Math.ceil((t.endsAt - (Date.now() + offset)) / 1000)) : t.left);
    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const opts = (cur, empty) => (empty ? `<option value="">${empty}</option>` : '') + M().map((m) => `<option value="${esc(m.id)}" ${m.id === cur ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
    const picks = (name, sel) => `<div class="cd-picks" data-picks="${name}">${M().map((m) => `<label class="cd-pick"><input type="checkbox" value="${esc(m.id)}" ${(sel || []).includes(m.id) ? 'checked' : ''}>${mFlag(m.id)}${esc(m.name)}</label>`).join('')}</div>`;
    const picked = (name, root = $('#cdMain')) => $$(`[data-picks="${name}"] input:checked`, root).map((x) => x.value);
    const val = (id) => ($('#' + id) || {}).value || '';
    const toggle = (id, on, label) => `<label class="cd-toggle"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span>${label}</label>`;
    const timerBox = (which, t, label) => `<div class="cd-timer"><div class="cd-timer-l">${label}</div><div class="cd-clock" data-ct="${which}">${mmss(left(t))}</div>
      <div class="cd-tbtns">${t.endsAt ? `<button class="btn btn-ghost btn-sm" data-tm="${which}" data-op="pause">Pause</button>` : `<button class="btn btn-primary btn-sm" data-tm="${which}" data-op="start">Start</button>`}
      <button class="btn btn-ghost btn-sm" data-tm="${which}" data-op="reset">Reset</button><button class="btn btn-ghost btn-sm" data-tm="${which}" data-op="add" data-s="-15">-15s</button><button class="btn btn-ghost btn-sm" data-tm="${which}" data-op="add" data-s="15">+15s</button></div></div>`;
    const timerOf = (w) => ({ gsl: S.gsl.timer, modTotal: S.mod.total, modSpeaker: S.mod.speakerT, unmod: S.unmod.timer }[w]);
    const freshTimer = (sec) => ({ total: sec, left: sec, endsAt: 0 });
    const docFields = (d) => `
      ${drafts.length ? `<div class="field"><label class="f">Fill from the Formal Session</label><select class="input" id="dPick"><option value="">Choose a draft resolution</option>${drafts.map((x, i) => `<option value="${i}">${esc(x.title)}${x.code ? ' (' + esc(x.code) + ')' : ''}</option>`).join('')}</select></div>` : ''}
      <div class="form-grid cd-2"><div><label class="f">Document code</label><input class="input" id="dCode" value="${esc(d.code)}" placeholder="S/2026/M2/DRES.1"></div>
      <div><label class="f">Resolution Title</label><input class="input" id="dTitle" value="${esc(d.title)}" placeholder="Write..."></div></div>
      <div class="field"><label class="f">Submitters</label>${picks('dSubs', d.submitters)}</div>
      <div class="field"><label class="f">Co-submitters</label>${picks('dCos', d.cosubmitters)}</div>
      <div class="field"><label class="f">Signatories</label>${picks('dSigs', d.signatories)}</div>`;
    const readDoc = () => ({ code: val('dCode'), title: val('dTitle'), submitters: picked('dSubs'), cosubmitters: picked('dCos'), signatories: picked('dSigs') });
    const wireDocPick = () => {
      if (!$('#dPick')) return;
      $('#dPick').onchange = (e) => {
        const x = drafts[Number(e.target.value)]; if (!x) return;
        $('#dCode').value = x.code; $('#dTitle').value = x.title;
        [['dSubs', x.submitters], ['dCos', x.cosubmitters], ['dSigs', x.signatories]].forEach(([n, ids]) => $$(`[data-picks="${n}"] input`).forEach((c) => { c.checked = (ids || []).includes(c.value); }));
      };
    };

    const editors = {
      standby: () => ({
        html: '<p class="sub" style="margin:0">The United Nations emblem floating over the Earth, with no text. Use it before the session, during suspensions and after adjournment.</p>',
        wire() {},
      }),
      gsl: () => {
        const g = S.gsl;
        return {
          html: `<div class="form-grid cd-2"><div><label class="f">Current speaker</label><select class="input" id="gSp">${opts(g.speaker, 'Nobody speaking')}</select></div>
            <div><label class="f">Speaking time in seconds</label><input class="input" id="gSec" type="number" min="10" max="900" value="${g.timer.total}"></div></div>
            <div class="cd-row"><button class="btn btn-gold" id="save">Save</button><button class="btn btn-primary" id="gNext" ${g.queue.length ? '' : 'disabled'}>Next speaker${g.queue[0] ? ': ' + esc(mName(g.queue[0])) : ''}</button>${toggle('gShow', g.show, 'Project the countdown')}</div>
            ${timerBox('gsl', g.timer, 'Speaker time')}
            <h3 class="cd-h3">Speakers' list</h3>
            <div class="cd-queue">${g.queue.length ? g.queue.map((id, i) => `<span class="cd-q">${i + 1}. ${mFlag(id)}${esc(mName(id))}<button type="button" data-qup="${i}" ${i ? '' : 'disabled'} aria-label="Move up">&uarr;</button><button type="button" data-qdel="${i}" aria-label="Remove">&times;</button></span>`).join('') : '<span class="muted">The list is empty.</span>'}</div>
            <div class="cd-row"><select class="input" id="gAdd" style="max-width:260px">${opts('', 'Add a delegation to the list')}</select><button class="btn btn-ghost btn-sm" id="gClear">Clear the list</button></div>`,
          wire() {
            $('#save').onclick = () => patch({ gsl: { speaker: val('gSp'), show: $('#gShow').checked, timer: Number(val('gSec')) !== g.timer.total ? freshTimer(Number(val('gSec'))) : g.timer } });
            $('#gShow').onchange = (e) => patch({ gsl: { show: e.target.checked } }, false);
            $('#gNext').onclick = () => patch({ gsl: { speaker: g.queue[0], queue: g.queue.slice(1), timer: freshTimer(g.timer.total) } });
            $('#gAdd').onchange = (e) => e.target.value && patch({ gsl: { queue: [...g.queue, e.target.value] } });
            $('#gClear').onclick = () => patch({ gsl: { queue: [] } });
            $$('[data-qdel]').forEach((b) => b.onclick = () => { const q = g.queue.slice(); q.splice(Number(b.dataset.qdel), 1); patch({ gsl: { queue: q } }); });
            $$('[data-qup]').forEach((b) => b.onclick = () => { const q = g.queue.slice(); const i = Number(b.dataset.qup); [q[i - 1], q[i]] = [q[i], q[i - 1]]; patch({ gsl: { queue: q } }); });
          },
        };
      },
      mod: () => {
        const m = S.mod;
        return {
          html: `<div class="field"><label class="f">Topic of the caucus</label><input class="input" id="mTopic" value="${esc(m.topic)}" placeholder="Write..."></div>
            <div class="form-grid cd-3"><div><label class="f">Total minutes</label><input class="input" id="mMin" type="number" min="1" max="120" value="${m.totalMin}"></div>
            <div><label class="f">Seconds per speaker</label><input class="input" id="mSec" type="number" min="10" max="600" value="${m.speakSec}"></div>
            <div><label class="f">Current speaker</label><select class="input" id="mSp">${opts(m.speaker, 'Nobody speaking')}</select></div></div>
            <div class="cd-row"><button class="btn btn-gold" id="save">Save</button>${toggle('mShow', m.show, 'Project the caucus countdown')}${toggle('mShowSp', m.showSpeaker, 'Project the speaker countdown')}</div>
            <div class="cd-timers">${timerBox('modTotal', m.total, 'Caucus time')}${timerBox('modSpeaker', m.speakerT, 'Speaker time')}</div>
            <p class="hint">Changing the total minutes or the seconds per speaker resets that countdown. Choosing a new speaker gives them the full speaking time.</p>`,
          wire() {
            $('#save').onclick = () => {
              const min = Number(val('mMin')); const sec = Number(val('mSec')); const sp = val('mSp');
              const p = { topic: val('mTopic'), totalMin: min, speakSec: sec, speaker: sp, show: $('#mShow').checked, showSpeaker: $('#mShowSp').checked };
              if (min !== m.totalMin) p.total = freshTimer(min * 60);
              if (sec !== m.speakSec || sp !== m.speaker) p.speakerT = freshTimer(sec);
              patch({ mod: p });
            };
            $('#mSp').onchange = (e) => patch({ mod: { speaker: e.target.value, speakerT: freshTimer(m.speakSec) } });
            $('#mShow').onchange = (e) => patch({ mod: { show: e.target.checked } }, false);
            $('#mShowSp').onchange = (e) => patch({ mod: { showSpeaker: e.target.checked } }, false);
          },
        };
      },
      unmod: () => {
        const u = S.unmod;
        return {
          html: `<div class="form-grid cd-2"><div><label class="f">Topic (optional)</label><input class="input" id="uTopic" value="${esc(u.topic)}" placeholder="Write..."></div>
            <div><label class="f">Minutes</label><input class="input" id="uMin" type="number" min="1" max="120" value="${Math.round(u.timer.total / 60)}"></div></div>
            <div class="cd-row"><button class="btn btn-gold" id="save">Save</button>${toggle('uShow', u.show, 'Project the countdown')}</div>
            ${timerBox('unmod', u.timer, 'Caucus time')}`,
          wire() {
            $('#save').onclick = () => { const min = Number(val('uMin')); patch({ unmod: { topic: val('uTopic'), show: $('#uShow').checked, ...(min * 60 !== u.timer.total ? { timer: freshTimer(min * 60) } : {}) } }); };
            $('#uShow').onchange = (e) => patch({ unmod: { show: e.target.checked } }, false);
          },
        };
      },
      docs: () => {
        const list = S.docs.list;
        const ST = { submitted: 'Submitted', review: 'Under review', approved: 'Approved', returned: 'Returned' };
        return {
          html: `<div class="cd-row"><button class="btn btn-primary btn-sm" id="dImport" ${drafts.length ? '' : 'disabled'}>Import from the Formal Session</button><button class="btn btn-ghost btn-sm" id="dAdd">Add a document</button></div>
            <div id="dRows">${list.map((d, i) => `<div class="cd-doc" data-i="${i}">
              <div class="form-grid cd-doc-g"><div><label class="f">Document code</label><input class="input" data-k="code" value="${esc(d.code)}"></div>
              <div><label class="f">Resolution Title</label><input class="input" data-k="title" value="${esc(d.title)}"></div>
              <div><label class="f">Status</label><select class="input" data-k="status">${Object.entries(ST).map(([k, t]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
              <label class="f" style="margin-top:8px">Submitters</label>${picks('docSubs' + i, d.submitters)}
              <button class="btn btn-danger btn-sm" data-rm="${i}">Remove</button></div>`).join('') || '<div class="empty">No documents yet.</div>'}</div>
            <button class="btn btn-gold" id="save">Save</button>`,
          wire() {
            const read = () => $$('.cd-doc').map((row, i) => ({ code: $('[data-k="code"]', row).value, title: $('[data-k="title"]', row).value, status: $('[data-k="status"]', row).value, submitters: picked('docSubs' + i, row), cosubmitters: list[i] ? list[i].cosubmitters : [], signatories: list[i] ? list[i].signatories : [] }));
            $('#save').onclick = () => patch({ docs: { list: read() } });
            $('#dAdd').onclick = () => patch({ docs: { list: [...read(), { code: '', title: '', status: 'submitted', submitters: [] }] } });
            $$('[data-rm]').forEach((b) => b.onclick = () => { const l = read(); l.splice(Number(b.dataset.rm), 1); patch({ docs: { list: l } }); });
            $('#dImport').onclick = () => patch({ docs: { list: drafts.map((x) => ({ ...x, status: x.status === 'approved' || x.status === 'adopted' || x.status === 'rejected' ? 'approved' : 'submitted' })) } });
          },
        };
      },
      approval: () => ({
        html: `${docFields(S.doc)}
          <div class="form-grid cd-2"><div><label class="f">Decision</label><select class="input" id="aSt"><option value="approved" ${S.approval.status === 'approved' ? 'selected' : ''}>Approved</option><option value="returned" ${S.approval.status === 'returned' ? 'selected' : ''}>Returned to submitters</option></select></div>
          <div><label class="f">Note on screen (optional)</label><input class="input" id="aNote" value="${esc(S.approval.note)}" placeholder="Write..."></div></div>
          <button class="btn btn-gold" id="save">Save</button>`,
        wire() { wireDocPick(); $('#save').onclick = () => patch({ doc: readDoc(), approval: { status: val('aSt'), note: val('aNote') } }); },
      }),
      formal: () => ({
        html: `${docFields(S.doc)}
          <div class="field"><label class="f">Stage shown on screen (optional)</label><input class="input" id="fStage" list="fStages" value="${esc(S.doc.stage)}" placeholder="Write...">
          <datalist id="fStages"><option value="Reading of the operative clauses"><option value="Debate on the draft resolution"><option value="Closed debate"><option value="Amendments"><option value="Moving into voting procedure"></datalist></div>
          <button class="btn btn-gold" id="save">Save</button>`,
        wire() { wireDocPick(); $('#save').onclick = () => patch({ doc: { ...readDoc(), stage: val('fStage') } }); },
      }),
      vote: () => {
        const v = S.vote;
        const t = { for: 0, against: 0, abstain: 0, absent: 0 }; Object.values(v.votes).forEach((c) => { t[c] += 1; });
        const thr = v.subject === 'res' ? S.settings.thrRes : S.settings.thrOther;
        const vetoBy = v.subject === 'res' ? M().filter((m) => m.p5 && v.votes[m.id] === 'against') : [];
        const outlook = t.for >= thr ? (vetoBy.length ? `Vetoed by ${vetoBy.map((m) => m.name).join(' and ')}` : 'Adopted') : `Not adopted, ${t.for} of ${thr} votes in favour`;
        const L = { for: 'In favour', against: 'Against', abstain: 'Abstain', absent: 'Absent' };
        return {
          html: `<div class="form-grid cd-3"><div><label class="f">Vote on</label><select class="input" id="vSub"><option value="res" ${v.subject === 'res' ? 'selected' : ''}>Draft resolution</option><option value="amd" ${v.subject === 'amd' ? 'selected' : ''}>Amendment</option><option value="proc" ${v.subject === 'proc' ? 'selected' : ''}>Procedural matter</option></select></div>
            <div><label class="f">Code</label><input class="input" id="vCode" value="${esc(v.code)}"></div><div><label class="f">Title</label><input class="input" id="vTitle" value="${esc(v.title)}"></div></div>
            <div class="cd-row"><button class="btn btn-gold" id="save">Save details</button><button class="btn btn-ghost btn-sm" id="vUseDoc">Use the current document</button></div>
            <div class="cd-vhead"><div class="cd-tally"><span class="for"><b>${t.for}</b>In favour</span><span class="against"><b>${t.against}</b>Against</span><span class="abstain"><b>${t.abstain}</b>Abstentions</span><span class="absent"><b>${t.absent}</b>Absent</span></div>
              <div class="cd-outlook"><small>If confirmed now</small><b>${esc(outlook)}</b><small>${thr} needed${v.subject === 'res' ? ', veto applies' : ', no veto'}</small></div></div>
            <div class="cd-votes">${M().map((m) => `<div class="cd-vrow"><span class="cd-vn">${mFlag(m.id)}${esc(m.name)}${m.p5 ? '<em>P5</em>' : ''}</span><div class="rc-seg">${Object.entries(L).map(([k, l]) => `<button type="button" class="${v.votes[m.id] === k ? 'on ' + k : ''}" data-vc="${esc(m.id)}" data-v="${k}">${l}</button>`).join('')}</div></div>`).join('')}</div>
            <div class="cd-row"><button class="btn btn-ghost btn-sm" id="vRestAbs">Mark the rest absent</button>
              <button class="btn ${v.revealed ? 'btn-ghost' : 'btn-primary'}" id="vReveal">${v.revealed ? 'Hide results on screen' : 'Reveal results on screen'}</button>
              <button class="btn btn-gold" id="vConfirm">Confirm final outcome</button><button class="btn btn-danger btn-sm" id="vReset">Reset voting</button></div>
            <p class="hint">While results are hidden the screen only shows which delegations have voted. An abstention or absence by a permanent member is not a veto.</p>`,
          wire() {
            $('#save').onclick = () => patch({ vote: { subject: val('vSub'), code: val('vCode'), title: val('vTitle') } });
            $('#vUseDoc').onclick = () => { $('#vCode').value = S.doc.code; $('#vTitle').value = S.doc.title; $('#vSub').value = 'res'; };
            $$('[data-vc]').forEach((b) => b.onclick = () => post('vote', { country: b.dataset.vc, choice: b.classList.contains('on') ? '' : b.dataset.v }));
            $('#vRestAbs').onclick = async () => { for (const m of M()) if (!v.votes[m.id]) await post('vote', { country: m.id, choice: 'absent' }, false); drawEditor(); };
            $('#vReveal').onclick = () => patch({ vote: { revealed: !v.revealed } });
            $('#vConfirm').onclick = (e) => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to show the outcome'; return; } post('confirm', { show: true }); };
            $('#vReset').onclick = (e) => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to clear every vote'; return; } post('resetVote'); };
          },
        };
      },
      outcome: () => {
        const o = S.outcome;
        const R = { adopted: 'Adopted', insufficient: 'Not adopted: insufficient affirmative votes', veto: 'Not adopted: vetoed by a permanent member' };
        return {
          html: o ? `<div class="cd-out ${o.result}"><b>${R[o.result]}</b><span>${esc(o.title)}${o.code ? ' (' + esc(o.code) + ')' : ''}</span><span>${o.for} in favour, ${o.against} against, ${o.abstain} abstentions, ${o.absent} absent. ${o.threshold} needed.</span>${o.vetoBy.length ? `<span>Veto: ${o.vetoBy.map((id) => esc(mName(id))).join(', ')}</span>` : ''}</div>
            <button class="btn btn-danger btn-sm" id="oClear">Clear the outcome</button>`
            : '<div class="empty">No outcome yet. Confirm it from the Voting screen.</div>',
          wire() { if ($('#oClear')) $('#oClear').onclick = () => patch({ outcome: null }); },
        };
      },
      announce: () => ({
        html: `<div class="field"><label class="f">Title</label><input class="input" id="anT" value="${esc(S.announce.title)}" placeholder="Write..."></div>
          <div class="field"><label class="f">Text</label><textarea class="input" id="anX" rows="4">${esc(S.announce.text)}</textarea></div>
          <button class="btn btn-gold" id="save">Save</button>`,
        wire() { $('#save').onclick = () => patch({ announce: { title: val('anT'), text: val('anX') } }); },
      }),
      setup: () => {
        const c = S.conf; const st = S.settings;
        return {
          html: `<div class="panel"><h2>Session details</h2>
            <div class="form-grid cd-2"><div><label class="f">Committee</label><input class="input" id="cCom" value="${esc(c.committee)}"></div><div><label class="f">Session name</label><input class="input" id="cSes" value="${esc(c.session)}"></div>
            <div><label class="f">Agenda topic</label><input class="input" id="cTop" value="${esc(c.topic)}"></div><div><label class="f">Conference line</label><input class="input" id="cEd" value="${esc(c.edition)}"></div></div></div>
            <div class="panel"><h2>Voting rules</h2>
            <p class="sub">Article 54 of the Estatuto applies Article 27 of the UN Charter: nine affirmative votes out of fifteen members, and for substantive matters no vote against by a permanent member. With ten delegations that is six votes in favour. Use 9 for a full fifteen member council.</p>
            <div class="form-grid cd-2"><div><label class="f">Votes in favour to adopt a draft resolution</label><input class="input" id="thrR" type="number" min="1" max="30" value="${st.thrRes}"></div>
            <div><label class="f">Votes in favour for amendments and procedural votes</label><input class="input" id="thrO" type="number" min="1" max="30" value="${st.thrOther}"></div></div></div>
            <div class="panel"><h2>Delegations on screen</h2>
            <div id="mRows">${st.members.map((m) => `<div class="cd-mem"><input class="input" data-k="name" value="${esc(m.name)}" placeholder="Name"><input class="input" data-k="iso" value="${esc(m.iso)}" placeholder="Flag code, e.g. fr" style="max-width:150px"><input type="hidden" data-k="id" value="${esc(m.id)}"><input type="hidden" data-k="official" value="${esc(m.official || '')}"><label class="cd-pick"><input type="checkbox" data-k="p5" ${m.p5 ? 'checked' : ''}>Permanent member</label><button class="btn btn-danger btn-sm" data-mrm>Remove</button></div>`).join('')}</div>
            <div class="cd-row"><button class="btn btn-ghost btn-sm" id="mAdd">Add a delegation</button><button class="btn btn-ghost btn-sm" id="mDef">Restore the ten delegations</button></div>
            <p class="hint">Flag codes are the two letter country codes, such as gb for the United Kingdom.</p></div>
            <div class="cd-row"><button class="btn btn-gold" id="save">Save</button><button class="btn btn-danger btn-sm" id="cdReset">Clear every screen for a new session</button></div>`,
          wire() {
            const readM = () => $$('.cd-mem').map((r) => ({ id: $('[data-k="id"]', r).value || $('[data-k="name"]', r).value.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: $('[data-k="name"]', r).value, official: ($('[data-k="official"]', r) || {}).value || '', iso: $('[data-k="iso"]', r).value, p5: $('[data-k="p5"]', r).checked }));
            $('#save').onclick = () => patch({ conf: { committee: val('cCom'), session: val('cSes'), topic: val('cTop'), edition: val('cEd') }, settings: { thrRes: Number(val('thrR')), thrOther: Number(val('thrO')), members: readM() } });
            $('#mAdd').onclick = () => $('#mRows').insertAdjacentHTML('beforeend', `<div class="cd-mem"><input class="input" data-k="name" placeholder="Name"><input class="input" data-k="iso" placeholder="Flag code, e.g. fr" style="max-width:150px"><input type="hidden" data-k="id" value=""><label class="cd-pick"><input type="checkbox" data-k="p5">Permanent member</label><button class="btn btn-danger btn-sm" data-mrm>Remove</button></div>`);
            $('#mRows').onclick = (e) => { if (e.target.closest('[data-mrm]')) e.target.closest('.cd-mem').remove(); };
            $('#mDef').onclick = () => patch({ settings: { members: [] } });
            $('#cdReset').onclick = (e) => { const b = e.currentTarget; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Press again to clear every screen'; return; } post('reset', { confirm: 'RESET' }); };
          },
        };
      },
    };

    function drawChrome() {
      if (app !== myApp) return;
      $('#cdNow').textContent = NAMES[S.mode] || '';
      $('#cdNav').innerHTML = SCREENS.map(([k, t]) => `<div class="cd-item ${k === edit ? 'on' : ''}"><a href="#/display/${k}" data-edit="${k}">${t}</a>${S.mode === k ? '<span class="cd-live">On screen</span>' : `<button type="button" class="cd-show" data-show="${k}">Show</button>`}</div>`).join('');
      $$('[data-show]').forEach((b) => b.onclick = () => patch({ mode: b.dataset.show }, false));
      $('.cd-setup').classList.toggle('on', edit === 'setup');
    }
    function drawEditor() {
      if (app !== myApp) return;
      const e = editors[edit]();
      const onAir = S.mode === edit;
      $('#cdMain').innerHTML = `<div class="panel cd-ed"><div class="cd-edhead"><h2>${edit === 'setup' ? 'Setup' : NAMES[edit]}</h2>
        ${edit === 'setup' ? '' : onAir ? '<span class="cd-live big">On screen now</span>' : '<button class="btn btn-primary" id="cdProject">Show on screen</button>'}</div>${e.html}</div>`;
      if ($('#cdProject')) $('#cdProject').onclick = () => patch({ mode: edit });
      $$('[data-tm]', $('#cdMain')).forEach((b) => b.onclick = () => post('timer', { which: b.dataset.tm, op: b.dataset.op, seconds: Number(b.dataset.s || 0) }));
      e.wire();
    }
    // Picking a screen in the list opens its editor without changing what is projected,
    // and without reloading the page, so the preview keeps running.
    $('.cd-side').addEventListener('click', (e) => {
      const a = e.target.closest('[data-edit]'); if (!a) return;
      e.preventDefault(); edit = a.dataset.edit;
      history.replaceState(null, '', '#/display/' + edit);
      drawChrome(); drawEditor();
    });
    drawChrome(); drawEditor();
    const tick = setInterval(() => {
      if (app !== myApp) { clearInterval(tick); return; }
      $$('[data-ct]').forEach((el) => { el.textContent = mmss(left(timerOf(el.dataset.ct))); });
    }, 250);
    const poll = setInterval(async () => {
      if (app !== myApp) { clearInterval(poll); return; }
      if (document.hidden) return;
      const v0 = S.v;
      try { await load(); } catch (e) { if (e.status === 401) { clearInterval(poll); logout(true); } return; }
      if (S.v === v0) return;
      drawChrome();
      const typing = $('#cdMain').contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (!typing) drawEditor();
    }, 4000);
  }

  /* ---------------- router ---------------- */
  async function render() {
    if (!ROSTER.length) { try { ROSTER = await (await fetch('js/roster.json')).json(); } catch { ROSTER = []; } }
    const fresh = app.cloneNode(false); app.replaceWith(fresh); app = fresh; // drop old listeners
    if (!session) return viewLogin();
    const [, route = '', sub] = (location.hash || '#/').split('/');
    const views = { '': viewHome, documents: viewDocuments, procedure: viewProcedure, sessions: viewSessions, contacts: viewContacts, notes: viewNotes, presidency: viewPresidency, resolutions: viewRC, display: viewDisplay };
    const fn = views[route] || viewHome;
    await fn(sub);
    $('#logoutBtn') && ($('#logoutBtn').onclick = () => logout(false));
    $('#menuBtn') && ($('#menuBtn').onclick = () => $('#nav').classList.toggle('open'));
    if (route !== 'procedure') window.scrollTo(0, 0);
    alive(route);
  }

  /* ---------------- motion: reveal, nav indicator, counters, hero ---------------- */
  const REVEAL = ['documents', '', 'sessions', 'contacts', 'procedure'];
  const REVEAL_SEL = '.page-head, .stat, .doc-group, .docs > *, .timeline > .tl, #events > *, .grid-cards > *, .contacts > *, .board-pub > *, .sec-t, .post-form, .home-video, .rc-cta, .panel';
  function reveal(animate = true) {
    const els = $$(REVEAL_SEL, app).filter((e) => !e.dataset.rv);
    els.forEach((e) => { e.dataset.rv = '1'; });
    if (!animate || reduceMotion() || !('IntersectionObserver' in window)) return;
    els.forEach((e) => e.classList.add('rv'));
    const io = new IntersectionObserver((ents) => {
      let k = 0;
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target; io.unobserve(el);
        el.style.setProperty('--d', Math.min(k++, 8) * 40 + 'ms');
        el.classList.add('in');
        setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); }, 700);
      });
    }, { rootMargin: '0px 0px -30px 0px' });
    els.forEach((e) => io.observe(e));
  }
  function moveInd(a, instant) {
    const ind = $('.nav-ind'); const nav = $('#nav');
    if (!ind || !nav) return;
    if (!a || getComputedStyle(ind).display === 'none') { ind.style.opacity = '0'; return; }
    const r = a.getBoundingClientRect(); const n = nav.getBoundingClientRect();
    if (instant) ind.style.transition = 'none';
    ind.style.opacity = '1';
    ind.style.width = r.width - 16 + 'px';
    ind.style.transform = `translateX(${r.left - n.left + 8}px)`;
    if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
  }
  let lastInd = null;
  function alive(route) {
    if (REVEAL.includes(route)) reveal(true);
    // the nav underline slides from the last page's link to this one
    const on = $('#nav a.on');
    if (on) {
      if (lastInd) { const old = $(`#nav a[href="${lastInd}"]`); moveInd(old, true); requestAnimationFrame(() => moveInd(on)); } else moveInd(on, true);
      lastInd = on.getAttribute('href');
      $$('#nav > a').forEach((a) => { a.addEventListener('pointerenter', () => moveInd(a)); });
      $('#nav').addEventListener('pointerleave', () => moveInd($('#nav a.on')));
    }
    // counters
    $$('[data-count]', app).forEach((b) => {
      const n = +b.dataset.count; if (reduceMotion() || !n) return;
      const t0 = performance.now(); const dur = 700;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      b.textContent = '0'; requestAnimationFrame(step);
    });
    // the emblem leans a little toward the pointer
    const hero = $('#hero');
    if (hero && !reduceMotion() && matchMedia('(pointer: fine)').matches) {
      const em = $('.hero-em', hero);
      hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5; em.style.setProperty('--px', (x * 14).toFixed(1) + 'px'); em.style.setProperty('--py', (y * 10).toFixed(1) + 'px'); });
      hero.addEventListener('pointerleave', () => { em.style.setProperty('--px', '0px'); em.style.setProperty('--py', '0px'); });
    }
  }
  window.addEventListener('resize', () => moveInd($('#nav a.on'), true));
  window.addEventListener('scroll', () => { const t = $('#topbar'); if (t) t.classList.toggle('scrolled', window.scrollY > 34); }, { passive: true });
  // ripple that grows from the exact point that was pressed
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.btn, .card-link, .rc-cta, .doc-hit, a.doc, .nav a, .seg button, .pill, .toc a, .tabs button');
    if (!el || reduceMotion()) return;
    const r = el.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span'); s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(s); setTimeout(() => s.remove(), 600);
  });
  window.addEventListener('hashchange', render);
  render();
})();
