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
    ['#/sessions', 'PRE-MUN'], ['#/contacts', 'Contacts'], ['#/notes', 'Redactions'],
  ];
  function shell(inner, route) {
    const u = session.user;
    const av = u.role === 'delegate' ? `<img src="https://flagcdn.com/w80/${country(u.id).iso}.png" alt="">` : '';
    const nav = NAV.filter(([h]) => !(isAdmin() && h === '#/notes')).map(([h, t]) => `<a href="${h}" class="${route === h ? 'on' : ''}">${t}</a>`).join('') +
      (isAdmin() ? `<a href="#/presidency" class="admin ${route === '#/presidency' ? 'on' : ''}">Dais</a>` : '');
    return `
      <div class="un-strip"><div class="un-strip-in"><span>United Nations</span><span>UEPRIM-MUN ${esc(S.edition)}</span></div></div>
      <header class="topbar" id="topbar"><div class="topbar-in">
        <a class="brand" href="#/" aria-label="United Nations Security Council, home"><img class="brand-em" src="assets/un-emblem.svg" alt=""><span class="brand-un">United<br>Nations</span><span class="brand-rule"></span><span class="brand-sc">Security<br>Council</span></a>
        <button class="menu-btn" id="menuBtn" aria-label="Open menu">${I.menu}</button>
        <nav class="nav" id="nav">${nav}
          <span class="nav-ind" aria-hidden="true"></span>
          <div class="who"><span class="chip-user">${av}<span>${esc(u.role === 'delegate' ? u.short : 'Dais')}</span></span><button class="linkbtn" id="logoutBtn">Sign out</button></div>
        </nav>
      </div></header>
      <main class="enter">${!store.online() && isAdmin() ? `<div class="banner"><div><b>The online database is not connected:</b> Changes are being saved in this browser only.</div></div>` : ''}${inner}</main>
      ${siteFooter()}`;
  }
  // Footer after the Security Council site: link columns on light grey, then a dark bar with a UN blue edge.
  const HANDBOOK = 'docs/unsc-handbook.pdf';
  function siteFooter() {
    const col = (h, links) => `<div class="uf-col"><h4>${h}</h4><ul>${links.map(([t, href, ext]) => `<li><a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a></li>`).join('')}</ul></div>`;
    return `<footer class="un-foot">
      <div class="uf-top"><div class="uf-in">
        <a class="uf-logo" href="#/"><img src="assets/unsc-logo-square.png" alt="United Nations Security Council"></a>
        ${col('Topics on the agenda', (S.topics || []).map((t) => [`Topic ${t.code}: ${t.title}`, `${HANDBOOK}#page=${t.page}`, true]))}
        ${col('The Council', [['Security Council Handbook', HANDBOOK, true], ['Rules of Procedure', '#/procedure'], ['Documents', '#/documents'], ['PRE-MUN Sessions', '#/sessions']])}
        ${col('Contact', [['Chair, Co-Chair and Secretary', '#/contacts']])}
      </div></div>
      <div class="uf-bot"><div class="uf-in"><nav><a href="${HANDBOOK}" target="_blank" rel="noopener">Handbook</a><a href="docs/estatuto-general-oficial.pdf" target="_blank" rel="noopener">Estatuto General</a></nav><img src="assets/ueprim-logos-white.png" alt="UEPRIM 50 years and UEPRIM MUN"></div></div>
    </footer>`;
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
        <div class="cover-glow" aria-hidden="true"><img src="assets/un-emblem-white.svg" alt=""></div>
        <div class="cover-inner">
          <div class="cover-left">
            <div class="edition">${esc(S.edition)}</div>
            <div class="lockup"><img src="assets/un-emblem-white.svg" alt="United Nations emblem"><div class="rule"></div><div><h1>SECURITY<br>COUNCIL</h1><div class="un">United Nations</div></div></div>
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

  /* ---------------- HOME: topics, today's PRE-MUN session, events ---------------- */
  async function viewHome() {
    const myApp = app;
    const days = S.sessions.days.filter((d) => !d.upcoming);
    const today = days[days.length - 1];
    const docName = (p) => { for (const g of S.documents) for (const i of g.items) if (i[1] === p) return i[0]; return p.split('/').pop(); };
    app.innerHTML = shell(`
      <section class="hero" id="hero"><div class="hero-bg" aria-hidden="true"></div>
        <div class="hero-in"><img class="hero-em" src="assets/un-emblem-white.svg" alt="">
          <div class="hero-tx"><div class="k">UEPRIM-MUN ${esc(S.edition)}</div><h1>Security Council</h1><div class="hero-rule"></div></div>
          <div class="cdown" id="cdown" aria-label="Countdown to the UEPRIM-MUN conference"><div class="cd-k">UEPRIM-MUN conference, 13 January 2027</div>
            <div class="cd-row">${['Days', 'Hours', 'Minutes', 'Seconds'].map((t) => `<div class="cd-u"><b data-u="${t}">00</b><span>${t}</span></div>`).join('')}</div></div></div>
      </section>
      <div id="notice"></div>
      <h2 class="sec-t">Topics on the agenda</h2>
      <div class="topics">${(S.topics || []).map((t) => `<a class="topic" href="${HANDBOOK}#page=${t.page}" target="_blank" rel="noopener"><span class="tp-code">${t.code}</span><span class="tp-tx"><small>Topic ${t.code}</small><b>${esc(t.title)}</b><span class="tp-go">Read in the handbook ${I.arrow}</span></span></a>`).join('')}</div>
      ${today ? `<h2 class="sec-t">Today in PRE-MUN</h2>
      <article class="today"><div class="td-day"><small>Day</small><b>${esc(today.day)}</b></div><div class="td-body"><h3>${esc(today.title)}</h3><p>${esc(today.text)}</p>
        <div class="td-foot">${(today.docs || []).map((p) => `<a class="pill" href="${p}" target="_blank" rel="noopener">${I.dl} ${esc(docName(p))}</a>`).join('')}<a class="td-all" href="#/sessions">Full PRE-MUN calendar ${I.arrow}</a></div></div></article>` : ''}
      <h2 class="sec-t">Events</h2>
      <div id="events" class="events"><p class="muted">Loading...</p></div>`, '#/');

    const [notice, events] = await Promise.all([
      store.get('notice', null).catch(() => null),
      store.get('events', null).catch(() => null),
    ]);
    if (app !== myApp) return;
    if (notice && notice.announcement) $('#notice').innerHTML = `<div class="banner info"><div><b>From the Dais:</b> ${esc(notice.announcement)}</div></div>`;
    const evs = Array.isArray(events) ? events : S.events;
    $('#events').innerHTML = evs.length ? evs.map((e) => `<div class="event"><div>${(e.files || []).length ? `<div class="docs-inline ev-docs">${e.files.filter((f) => /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(f.url)).map((f) => `<a class="pill" href="${esc(f.url)}" target="_blank" rel="noopener">${I.dl} ${esc(f.name)}</a>`).join('')}</div>` : ''}<div class="k">${esc(e.when || '')}</div><h3>${esc(e.title)}</h3>${e.text ? `<p>${esc(e.text)}</p>` : ''}</div></div>`).join('') : '<div class="empty">No upcoming events.</div>';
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
    return `<div class="doc lib-doc" data-id="${esc(d.id)}"><a class="doc-hit" href="${esc(d.url)}" target="_blank" rel="noopener"><div class="cover-thumb lib-cover"><div class="lib-sheet"><img src="assets/un-emblem.svg" alt=""><b>${esc(d.title)}</b><i>${esc(d.group)}</i></div><span class="ft ${ft.toLowerCase()}">${ft}</span><span class="new-tag">${Date.now() - d.at < 7 * 864e5 ? 'New' : ''}</span></div><div class="body"><h3>${esc(d.title)}</h3><p>${d.size ? fmtSize(d.size) + ' ' : ''}Added ${fmtDate(d.at)}</p></div></a>${isAdmin() ? `<button class="doc-del" type="button" data-del="${esc(d.id)}" aria-label="Remove ${esc(d.title)}">Remove</button>` : ''}</div>`;
  }
  async function viewDocuments() {
    const myApp = app;
    const groupNames = S.documents.map((g) => g.group);
    app.innerHTML = shell(`${pageHead('', 'Documents', isAdmin() ? `<button class="btn btn-primary" id="addDocBtn" type="button">${I.plus} Upload document</button>` : '')}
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
  const wm = '<img class="wm" src="assets/un-emblem.svg" alt="">';
  const paperFoot = () => `<div class="paper-foot"><img src="assets/un-emblem.svg" alt="">UEPRIM MUN IV EDITION</div>`;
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

  /* ---------------- REDACTIONS: short texts a delegate prepares to read out or submit ---------------- */
  // Each kind has a length limit and, for spoken ones, a target time. Reading pace is about 130 words a minute.
  const KINDS = {
    intervention: { t: 'Intervention', max: 900, spoken: true, hint: 'A short speech for a moderated caucus or the speakers\' list.' },
    point: { t: 'Point or motion', max: 300, spoken: true, hint: 'Exactly what the delegation will say when it raises its placard.' },
    question: { t: 'Question', max: 400, spoken: true, hint: 'A question to another delegation after its speech.' },
    amendment: { t: 'Amendment', max: 700, spoken: false, hint: 'A change to one clause of a draft resolution.' },
    clause: { t: 'Clause', max: 700, spoken: false, hint: 'A preambulatory or operative clause for a working paper or draft resolution.' },
    note: { t: 'Note', max: 1500, spoken: false, hint: 'Anything else worth keeping close during debate.' },
  };
  const AMD_ACT = { add: 'add', modify: 'modify', strike: 'strike' };
  const PHRASES = {
    point: ['Point of Order', 'Point of Personal Privilege', 'Point of Parliamentary Inquiry', 'Point of Information', 'Motion to Open the Speakers\' List', 'Motion for a Moderated Caucus', 'Motion for an Unmoderated Caucus', 'Motion to Close Debate', 'Motion to Move into Voting Procedure'],
    clause: ['Recalling', 'Reaffirming', 'Deeply concerned', 'Recognizing', 'Emphasizing', 'Calls upon', 'Urges', 'Requests', 'Encourages', 'Decides', 'Demands', 'Further requests'],
  };
  const words = (t) => ((t || '').trim().match(/\S+/g) || []).length;
  const secs = (t) => Math.round(words(t) / 130 * 60);
  function amendText(r, who) {
    const f = r.fields || {};
    const clause = f.clause ? `${f.part === 'pre' ? 'preambulatory' : 'operative'} clause ${f.clause}` : 'a clause';
    const doc = f.doc ? ` of ${f.doc}` : '';
    const body = (r.body || '').trim();
    if (f.act === 'add') return `The delegation of ${who} proposes to add a new ${f.part === 'pre' ? 'preambulatory' : 'operative'} clause${f.clause ? ' after clause ' + f.clause : ''}${doc}, to read: "${body}"`;
    if (f.act === 'strike') return `The delegation of ${who} proposes to strike ${clause}${doc}${body ? ', because ' + body : '.'}`;
    return `The delegation of ${who} proposes to modify ${clause}${doc} to read: "${body}"`;
  }
  async function viewNotes() {
    if (isAdmin()) { location.hash = '#/presidency'; return; }
    const u = session.user;
    const who = country(u.id).short;
    let notes = [];
    app.innerHTML = shell('<p>Loading...</p>', '#/notes');
    const myApp = app;
    try { notes = await store.get('notes', []); } catch (e) { toast(e.message); }
    if (app !== myApp) return;
    notes.forEach((n) => { if (!KINDS[n.kind]) n.kind = 'note'; });
    let kind = 'all', q = '';
    app.innerHTML = shell(`${pageHead('', 'Redactions', `<button class="btn btn-primary" id="newBtn" type="button">${I.plus} New redaction</button>`)}
      ${!store.online() ? '<div class="banner"><div><b>Redactions are saved in this browser only right now:</b> They will not appear on another device.</div></div>' : ''}
      <div class="rd-new" id="rdNew" hidden>${Object.entries(KINDS).map(([k, x]) => `<button type="button" class="rd-kind k-${k}" data-new="${k}"><b>${x.t}</b><span>${x.hint}</span></button>`).join('')}</div>
      <div class="rd-bar"><div class="tabs" id="rdTabs"></div><div class="search">${I.search}<input id="nq" placeholder="Search redactions"></div></div>
      <div class="rd-grid" id="rdGrid"></div>`, '#/notes');

    const save = async () => { try { await store.put('notes', notes); return true; } catch (e) { toast('Could not save: ' + e.message); return false; } };
    const textOf = (n) => (n.kind === 'amendment' ? amendText(n, who) : n.body || '');
    const draw = (anim) => {
      const counts = (k) => (k === 'all' ? notes.length : notes.filter((n) => n.kind === k).length);
      $('#rdTabs').innerHTML = [['all', 'All'], ...Object.entries(KINDS).map(([k, x]) => [k, x.t])].filter(([k]) => k === 'all' || counts(k)).map(([k, t]) => `<button type="button" data-k="${k}" class="${kind === k ? 'on' : ''}">${t} <small>${counts(k)}</small></button>`).join('');
      const list = notes.filter((n) => (kind === 'all' || n.kind === kind) && (!q || (n.title + ' ' + textOf(n)).toLowerCase().includes(q)))
        .sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || y.updated - x.updated);
      $('#rdGrid').innerHTML = list.length ? list.map((n, i) => {
        const k = KINDS[n.kind]; const tx = textOf(n);
        return `<article class="rd k-${n.kind}${anim ? ' pop' : ''}" style="--i:${Math.min(i, 10)}" data-id="${n.id}" tabindex="0">
          <div class="rd-top"><span class="rd-chip">${k.t}</span>${n.pinned ? `<span class="rd-pin">${I.pin}</span>` : ''}${k.spoken ? `<span class="rd-time">${secs(tx)} s</span>` : ''}</div>
          <h3>${esc(n.title || (n.kind === 'amendment' && n.fields && n.fields.clause ? 'Clause ' + n.fields.clause : (n.body || '').trim().split(/\s+/).slice(0, 6).join(' ') || 'Untitled'))}</h3>
          <p>${esc(tx.slice(0, 260))}${tx.length > 260 ? '...' : ''}</p>
          <div class="rd-foot"><span>${fmtDate(n.updated)}</span><button type="button" class="rd-copy" data-copy="${n.id}">Copy</button></div></article>`;
      }).join('') : `<div class="empty" style="grid-column:1/-1">${notes.length ? 'Nothing matches that search.' : 'No redactions yet. Prepare an intervention, a point or an amendment before the session starts.'}</div>`;
    };
    const copy = async (n, btn) => {
      try { await navigator.clipboard.writeText(textOf(n)); } catch { toast('Copy did not work in this browser'); return; }
      if (btn) { btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1400); } else toast('Copied');
    };

    const openEditor = (id, newKind, origin) => {
      let n = notes.find((x) => x.id === id);
      const isNew = !n;
      if (!n) n = { id: uid(), kind: newKind, title: '', body: '', fields: newKind === 'amendment' ? { doc: '', part: 'op', clause: '', act: 'modify' } : {}, pinned: false, created: Date.now(), updated: Date.now() };
      const k = KINDS[n.kind]; const f = n.fields || (n.fields = {});
      const ov = document.createElement('div'); ov.className = 'overlay rd-ov';
      ov.innerHTML = `<div class="rd-sheet k-${n.kind}" role="dialog" aria-label="${k.t}">
        <div class="rd-sh-head"><span class="rd-chip">${k.t}</span><span class="saved" id="savedLbl">${isNew ? 'New' : 'Edited ' + fmtTime(n.updated)}</span>
          <button class="btn btn-ghost btn-sm" id="pinBtn">${n.pinned ? 'Unpin' : 'Pin'}</button><button class="btn btn-danger btn-sm" id="delBtn">Delete</button><button class="btn btn-primary btn-sm" id="doneBtn">Done</button></div>
        <div class="rd-sh-body">
          <input class="title-input" id="nt" maxlength="120" placeholder="${n.kind === 'amendment' ? 'Short name, e.g. Funding clause' : 'Title'}" value="${esc(n.title)}">
          ${n.kind === 'amendment' ? `<div class="rd-fields">
            <div><label class="f">Draft resolution</label><input class="input" id="fDoc" maxlength="60" placeholder="S/2026/DRES.1" value="${esc(f.doc || '')}"></div>
            <div><label class="f">Clause</label><div class="rd-seg">${[['op', 'Operative'], ['pre', 'Preambulatory']].map(([v, t]) => `<button type="button" data-part="${v}" class="${(f.part || 'op') === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>
            <div><label class="f">Number</label><input class="input" id="fCl" maxlength="10" placeholder="3" value="${esc(f.clause || '')}"></div>
            <div><label class="f">Action</label><div class="rd-seg">${Object.keys(AMD_ACT).map((v) => `<button type="button" data-act="${v}" class="${(f.act || 'modify') === v ? 'on' : ''}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div></div>` : ''}
          ${PHRASES[n.kind] ? `<div class="rd-phrases">${PHRASES[n.kind].map((p) => `<button type="button" data-ph="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
          <textarea class="note-body rd-body" id="nb" maxlength="${k.max}" placeholder="${n.kind === 'amendment' ? 'The new text of the clause' : 'Write...'}">${esc(n.body)}</textarea>
          <div class="rd-meter"><div class="rd-track"><span id="mBar"></span></div><span id="mTxt"></span></div>
          ${n.kind === 'amendment' ? '<div class="rd-out"><label class="f">As it will be submitted</label><p id="aOut"></p></div>' : ''}
          <div class="rd-actions"><button class="btn btn-ghost" id="copyBtn">Copy text</button></div>
        </div></div>`;
      document.body.appendChild(ov);
      const sheet = $('.rd-sheet', ov);
      if (origin) { const r = origin.getBoundingClientRect(); const sr = sheet.getBoundingClientRect(); sheet.style.transformOrigin = `${r.left + r.width / 2 - sr.left}px ${r.top + r.height / 2 - sr.top}px`; }
      const nt = $('#nt', ov), nb = $('#nb', ov);
      (isNew && n.kind !== 'amendment' ? nb : nt).focus();
      const meter = () => {
        const len = nb.value.length; const p = Math.min(1, len / k.max);
        $('#mBar', ov).style.width = p * 100 + '%';
        $('#mBar', ov).className = p > 0.9 ? 'hot' : p > 0.7 ? 'warm' : '';
        $('#mTxt', ov).textContent = `${len} of ${k.max} characters${k.spoken ? `, about ${secs(nb.value)} seconds to read aloud` : ''}`;
        if ($('#aOut', ov)) $('#aOut', ov).textContent = amendText({ ...n, body: nb.value }, who);
      };
      let timer = null, dirty = false;
      const commit = async () => {
        n.title = nt.value.trim(); n.body = nb.value;
        if ($('#fDoc', ov)) { f.doc = $('#fDoc', ov).value.trim(); f.clause = $('#fCl', ov).value.trim(); }
        n.updated = Date.now();
        if (!notes.includes(n)) { if (!n.title && !n.body.trim()) return; notes.unshift(n); }
        $('#savedLbl', ov).textContent = 'Saving...';
        const ok = await save(); dirty = false;
        $('#savedLbl', ov).textContent = ok ? 'Saved' : 'Not saved';
      };
      const readFields = () => { if ($('#fDoc', ov)) { f.doc = $('#fDoc', ov).value.trim(); f.clause = $('#fCl', ov).value.trim(); } };
      const schedule = () => { dirty = true; readFields(); meter(); clearTimeout(timer); timer = setTimeout(commit, 800); };
      $$('input, textarea', ov).forEach((el) => el.addEventListener('input', schedule));
      ov.addEventListener('click', (e) => {
        const ph = e.target.closest('[data-ph]');
        if (ph) { const add = n.kind === 'point' ? ph.dataset.ph + ': ' : ph.dataset.ph + ' '; nb.value = (nb.value && !nb.value.endsWith(' ') && !nb.value.endsWith('\n') ? nb.value + '\n' : nb.value) + add; nb.focus(); schedule(); return; }
        const pt = e.target.closest('[data-part]'); if (pt) { f.part = pt.dataset.part; $$('[data-part]', ov).forEach((b) => b.classList.toggle('on', b === pt)); schedule(); return; }
        const ac = e.target.closest('[data-act]'); if (ac) { f.act = ac.dataset.act; $$('[data-act]', ov).forEach((b) => b.classList.toggle('on', b === ac)); schedule(); return; }
        if (e.target === ov) close();
      });
      const close = async () => { clearTimeout(timer); if (dirty) await commit(); sheet.classList.add('out'); setTimeout(() => { ov.remove(); draw(false); }, 160); };
      $('#doneBtn', ov).onclick = close;
      ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      $('#copyBtn', ov).onclick = (e) => copy({ ...n, title: nt.value, body: nb.value }, e.currentTarget);
      $('#pinBtn', ov).onclick = async () => { n.pinned = !n.pinned; $('#pinBtn', ov).textContent = n.pinned ? 'Unpin' : 'Pin'; await commit(); };
      $('#delBtn', ov).onclick = async () => {
        if ($('#delBtn', ov).dataset.sure !== '1') { $('#delBtn', ov).dataset.sure = '1'; $('#delBtn', ov).textContent = 'Click again to delete'; return; }
        clearTimeout(timer); notes = notes.filter((x) => x.id !== n.id); await save(); ov.remove(); draw(false); toast('Deleted');
      };
      meter();
    };

    app.addEventListener('click', (e) => {
      const nw = e.target.closest('[data-new]'); if (nw) { $('#rdNew').hidden = true; openEditor(null, nw.dataset.new, nw); return; }
      const tb = e.target.closest('[data-k]'); if (tb) { kind = tb.dataset.k; draw(true); return; }
      const cp = e.target.closest('[data-copy]'); if (cp) { const n = notes.find((x) => x.id === cp.dataset.copy); if (n) copy(n, cp); return; }
      const c = e.target.closest('.rd'); if (c) openEditor(c.dataset.id, null, c);
    });
    app.addEventListener('keydown', (e) => { const c = e.target.closest && e.target.closest('.rd'); if (c && e.key === 'Enter') openEditor(c.dataset.id, null, c); });
    $('#nq').addEventListener('input', (e) => { q = e.target.value.toLowerCase(); draw(false); });
    $('#newBtn').onclick = () => { const p = $('#rdNew'); p.hidden = !p.hidden; if (!p.hidden) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } };
    draw(true);
  }

  /* ---------------- PRESIDENCY ---------------- */
  // older records were signed "Presidency"; the dais is now called the Dais
  const who = (b) => String(b || '').replace(/Presidency/g, 'Dais');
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
      <section class="hub-head admin-head"><img class="bgem" src="assets/un-emblem-white.svg" alt=""><h1>Dais Only</h1><div class="gold-line"></div><div class="head-links"><button type="button" class="btn btn-ghost-light btn-sm" id="copyRoster">Copy country list</button><a class="btn btn-gold btn-sm" href="https://gavelling.com/create/sessions" target="_blank" rel="noopener">Open Gavelling</a><a class="btn btn-gold btn-sm" href="#/display">Conference Display</a></div></section>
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
          ${list.length ? list.slice().sort((a, b) => b.at - a.at).map((s) => `<tr><td>${flag(country(s.country).iso)}${esc(country(s.country).short)}</td><td><span class="status ${s.type === 'formal' ? 'f' : 'w'}">${s.type === 'formal' ? 'Formal' : 'Written'}</span></td><td>${esc(s.reason)}</td><td>${esc(s.day || '')}</td><td>${esc(who(s.by))}<br><small style="color:var(--ink-soft)">${fmtTime(s.at)}</small></td><td><button class="btn btn-danger btn-sm" data-del="${s.id}">Remove</button></td></tr>`).join('')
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
          <div class="board">${list.length ? list.slice().sort((a, b) => (b.pinned - a.pinned) || (b.at - a.at)).map((n) => `<div class="item"><div class="m"><span><b>${esc(who(n.by))}</b>, ${fmtTime(n.at)}${n.pinned ? ' (pinned)' : ''}</span><span><button class="linkbtn" style="color:var(--navy-600)" data-pin="${n.id}">${n.pinned ? 'Unpin' : 'Pin'}</button> &nbsp; <button class="linkbtn" style="color:var(--danger)" data-del="${n.id}">Delete</button></span></div><p>${esc(n.text)}</p></div>`).join('') : '<div class="empty">The board is empty for now.</div>'}</div>`;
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
            ${list.length ? list.slice().sort((a, b) => ((parseFloat(b.day) || 0) - (parseFloat(a.day) || 0)) || (b.at - a.at)).map((e) => `<tr><td>${flag(country(e.country).iso)}${esc(country(e.country).short)}</td><td>${esc(e.day)}<br><small>${esc(e.topic)}</small></td><td><small>${CRITERIA.map(([k, t]) => t + ' ' + e.scores[k]).join(', ')}<br>Initiative ${esc(e.initiative)}, independence ${esc(e.independence)}</small></td><td><b>${e.total}</b>/40</td><td><small>${e.strengths ? '<b>Strengths:</b> ' + esc(e.strengths) + '<br>' : ''}${e.weaknesses ? '<b>Weaknesses:</b> ' + esc(e.weaknesses) + '<br>' : ''}${e.action ? '<b>Next:</b> ' + esc(e.action) : ''}<br>By ${esc(who(e.by))}</small></td><td><button class="btn btn-danger btn-sm" data-del="${e.id}">Remove</button></td></tr>`).join('') : '<tr><td colspan="6" style="color:var(--ink-soft)">Nothing here yet.</td></tr>'}</tbody></table></div></div>`;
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
          <div style="margin-top:10px"><button class="btn btn-gold" id="nsave">Publish announcement</button>${n && n.updatedBy ? `<span class="hint" style="margin-left:10px">Last updated by ${esc(who(n.updatedBy))}, ${fmtTime(n.updatedAt)}</span>` : ''}</div></div>`;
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
        `<a class="doc" target="_blank" rel="noopener" href="/api/private?file=${encodeURIComponent(f)}&t=${encodeURIComponent(session.token)}"><div class="thumb" style="background:linear-gradient(135deg,#4a3a12,#0c2a5b)"><span class="ft">${fileType(f)}</span><img src="assets/un-emblem-white.svg" alt=""></div><div class="body"><h3>${esc(t)}</h3><p>Dais only</p></div></a>`).join('')}</div></section>`).join('');
    }
  }

  /* ---------------- Conference Display control panel (Dais only) ---------------- */
  async function viewDisplay(sub) {
    if (!isAdmin()) { location.hash = '#/'; return; }
    const SCREENS = [
      ['standby', 'Standby'], ['gsl', "General Speakers' List"],
      ['docs', 'Document submission'], ['approval', 'Draft resolution review'],
      ['vote', 'Voting'], ['outcome', 'Final outcome'], ['announce', 'Announcement'],
    ];
    const NAMES = Object.fromEntries(SCREENS);
    let edit = SCREENS.some(([k]) => k === sub) || sub === 'setup' ? sub : 'standby';
    const myApp = app;
    const screenUrl = location.origin + '/display.html';
    app.innerHTML = shell(`
      <section class="hub-head admin-head"><img class="bgem" src="assets/un-emblem-white.svg" alt=""><h1>Conference Display</h1><div class="gold-line"></div>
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

    let S = null; let offset = 0;
    const frame = $('#cdFrame');
    const pushPreview = (preview, now) => { try { frame.contentWindow.postMessage({ unscDisplay: preview, now }, location.origin); } catch {} };
    const take = (j) => { S = j.value; if (j.now) offset = j.now - Date.now(); if (j.preview) pushPreview(j.preview, j.now); };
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
    const timerOf = (w) => ({ gsl: S.gsl.timer }[w]);
    const freshTimer = (sec) => ({ total: sec, left: sec, endsAt: 0 });
    const docFields = (d) => `
      <div class="form-grid cd-2"><div><label class="f">Document code</label><input class="input" id="dCode" value="${esc(d.code)}" placeholder="S/2026/DRES.1"></div>
      <div><label class="f">Resolution Title</label><input class="input" id="dTitle" value="${esc(d.title)}" placeholder="Write..."></div></div>
      <div class="field"><label class="f">Submitters</label>${picks('dSubs', d.submitters)}</div>
      <div class="field"><label class="f">Co-submitters</label>${picks('dCos', d.cosubmitters)}</div>
      <div class="field"><label class="f">Signatories</label>${picks('dSigs', d.signatories)}</div>`;
    const readDoc = () => ({ code: val('dCode'), title: val('dTitle'), submitters: picked('dSubs'), cosubmitters: picked('dCos'), signatories: picked('dSigs') });
    const editors = {
      standby: () => ({
        html: '<p class="sub" style="margin:0">The United Nations emblem on UN blue, with no text. Use it before the session, during suspensions and after adjournment.</p>',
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
      docs: () => {
        const list = S.docs.list;
        const ST = { submitted: 'Submitted', review: 'Under review', approved: 'Approved', returned: 'Returned' };
        return {
          html: `<div class="cd-row"><button class="btn btn-ghost btn-sm" id="dAdd">Add a document</button></div>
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
          },
        };
      },
      approval: () => ({
        html: `${docFields(S.doc)}
          <div class="form-grid cd-2"><div><label class="f">Decision</label><select class="input" id="aSt"><option value="approved" ${S.approval.status === 'approved' ? 'selected' : ''}>Approved</option><option value="returned" ${S.approval.status === 'returned' ? 'selected' : ''}>Returned to submitters</option></select></div>
          <div><label class="f">Note on screen (optional)</label><input class="input" id="aNote" value="${esc(S.approval.note)}" placeholder="Write..."></div></div>
          <button class="btn btn-gold" id="save">Save</button>`,
        wire() { $('#save').onclick = () => patch({ doc: readDoc(), approval: { status: val('aSt'), note: val('aNote') } }); },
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
    const views = { '': viewHome, documents: viewDocuments, procedure: viewProcedure, sessions: viewSessions, contacts: viewContacts, notes: viewNotes, presidency: viewPresidency, display: viewDisplay };
    const fn = views[route] || viewHome;
    await fn(sub);
    $('#logoutBtn') && ($('#logoutBtn').onclick = () => logout(false));
    $('#menuBtn') && ($('#menuBtn').onclick = () => $('#nav').classList.toggle('open'));
    if (route !== 'procedure') window.scrollTo(0, 0);
    alive(route);
  }

  /* ---------------- motion: reveal, nav indicator, counters, hero ---------------- */
  const REVEAL = ['documents', '', 'sessions', 'contacts', 'procedure', 'presidency'];
  const REVEAL_SEL = '.topic, .today, .stat, .doc-group, .docs > *, .timeline > .tl, #events > *, .grid-cards > *, .contacts > *, .board-pub > *, .sec-t, .post-form, .home-video, .rc-cta, .panel';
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
    // countdown to the official conference (13 January 2027, Ecuador time)
    clearInterval(window.__cd);
    const cd = $('#cdown', app);
    if (cd) {
      const target = new Date('2027-01-13T00:00:00-05:00').getTime();
      const tick = () => {
        if (!document.body.contains(cd)) return clearInterval(window.__cd);
        const r = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const v = { Days: Math.floor(r / 86400), Hours: Math.floor(r / 3600) % 24, Minutes: Math.floor(r / 60) % 60, Seconds: r % 60 };
        for (const [k, n] of Object.entries(v)) { const b = $(`[data-u="${k}"]`, cd); if (b) b.textContent = String(n).padStart(2, '0'); }
        if (r === 0) { $('.cd-k', cd).textContent = 'The UEPRIM-MUN conference has begun'; clearInterval(window.__cd); }
      };
      tick(); window.__cd = setInterval(tick, 1000);
    }
    $$('[data-count]', app).forEach((b) => {
      const n = +b.dataset.count; if (reduceMotion() || !n) return;
      const t0 = performance.now(); const dur = 700;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      b.textContent = '0'; requestAnimationFrame(step);
    });
  }
  window.addEventListener('resize', () => moveInd($('#nav a.on'), true));
  window.addEventListener('scroll', () => { const t = $('#topbar'); if (t) t.classList.toggle('scrolled', window.scrollY > 34); }, { passive: true });
  // ripple that grows from the exact point that was pressed
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.btn, .card-link, .topic, .doc-hit, a.doc, .nav a, .seg button, .pill, .toc a, .tabs button, .rd-kind');
    if (!el || reduceMotion()) return;
    const r = el.getBoundingClientRect(); const d = Math.max(r.width, r.height) * 2.2;
    const s = document.createElement('span'); s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(s); setTimeout(() => s.remove(), 600);
  });
  window.addEventListener('hashchange', render);
  render();
})();
