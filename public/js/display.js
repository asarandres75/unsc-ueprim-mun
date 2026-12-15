/* Conference Display: the projector screen. It only reads /api/display, which never sends
   evaluations, sanctions, notes or hidden votes. The Presidency drives it from the control panel. */
(function () {
  const stage = document.getElementById('stage');
  const embed = /[?&]embed=1/.test(location.search);
  if (embed) document.body.classList.add('embed');
  let st = null; let offset = 0; let lastKey = ''; let failures = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now() + offset;
  const member = (id) => (st.settings.members.find((m) => m.id === id) || { id, name: id, iso: '', p5: false });
  const flag = (id, cls = '') => {
    const m = member(id);
    return m.iso ? `<img class="fl ${cls}" src="https://flagcdn.com/w320/${esc(m.iso)}.png" alt="">`
      : `<span class="fl fl-none ${cls}">${esc(m.name.slice(0, 2).toUpperCase())}</span>`;
  };
  const left = (t) => (t.endsAt ? Math.max(0, Math.ceil((t.endsAt - now()) / 1000)) : t.left);
  const mmss = (s) => { s = Math.max(0, s); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };

  const MODE_LABEL = {
    standby: '', gsl: "General Speakers' List", mod: 'Moderated Caucus', unmod: 'Unmoderated Caucus', docs: 'Document Submission',
    approval: 'Draft Resolution Review', formal: 'Formal Session', amend: 'Amendment', vote: 'Voting Procedure', outcome: 'Final Outcome',
    announce: 'Announcement', suspend: 'Suspension', adjourn: '',
  };
  const SUBJECT = { res: 'Draft resolution', amd: 'Amendment', proc: 'Procedural vote' };
  const VOTE = { for: 'In favour', against: 'Against', abstain: 'Abstention', absent: 'Absent', recorded: 'Vote recorded' };
  const DOC_STATUS = { submitted: 'Submitted', review: 'Under review', approved: 'Approved', returned: 'Returned' };
  const AMD_KIND = { add: 'Addition', modify: 'Modification', strike: 'Deletion' };
  const AMD_STATUS = { pending: 'Under review', friendly: 'Friendly', unfriendly: 'Unfriendly', disallowed: 'Disallowed', adopted: 'Adopted', rejected: 'Rejected' };

  const ring = (key, size) => `<div class="ring" style="--size:${size}px"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="46"/><circle class="bar" data-ring="${key}" cx="50" cy="50" r="46" pathLength="100"/></svg><div class="ring-t" data-t="${key}"></div></div>`;
  const people = (label, ids) => (ids && ids.length ? `<div class="ppl"><span class="ppl-l">${label}</span><div class="ppl-list">${ids.map((id) => `<span class="chip">${flag(id)}${esc(member(id).name)}</span>`).join('')}</div></div>` : '');
  const docHead = (code, title, kicker) => `${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<h1 class="doc-title">${esc(title || 'Untitled document')}</h1>${code ? `<div class="doc-code">${esc(code)}</div>` : ''}`;

  function header() {
    const c = st.conf;
    return `<header class="bar-top">
      <div class="brand"><img src="display/un-logo.png" alt=""><div><small>United Nations</small><b>Security Council</b></div></div>
      <div class="mode-tag">${esc(MODE_LABEL[st.mode] || '')}</div>
      <div class="meta"><div class="meta-s">${esc(c.session)}</div><div class="meta-c" data-clock></div></div>
    </header>`;
  }
  function footer() {
    const c = st.conf;
    return `<footer class="bar-bot"><span class="ed">${esc(c.edition)}</span><span class="tp">${c.topic ? 'Agenda: ' + esc(c.topic) : ''}</span></footer>`;
  }

  const screens = {
    standby() {
      const c = st.conf;
      return `<div class="full standby"><div class="earth"></div>
        <div class="sb-center"><div class="sb-logo"><div class="orbit o1"></div><div class="orbit o2"></div><img src="display/un-logo.png" alt=""></div>
        <div class="sb-sub">${esc(c.committee)}</div>${c.session ? `<div class="sb-sess">${esc(c.session)}</div>` : ''}
        ${c.standbyText ? `<div class="sb-note">${esc(c.standbyText)}</div>` : ''}</div></div>`;
    },
    gsl() {
      const g = st.gsl;
      const q = g.queue.filter((x) => x !== g.speaker).slice(0, 7);
      return `<div class="split">
        <div class="speaker">${g.speaker ? `<div class="kicker">Current speaker</div>${flag(g.speaker, 'fl-xl')}<div class="sp-name">${esc(member(g.speaker).name)}</div>`
          : '<div class="kicker">General Speakers\' List</div><div class="sp-name dim">The list is open</div>'}</div>
        ${g.show ? `<div class="timer-col">${ring('gsl', 460)}<div class="t-cap">Speaking time</div></div>` : ''}
      </div>
      ${q.length ? `<div class="queue"><span class="q-l">Next speakers</span>${q.map((id, i) => `<span class="chip"><i>${i + 1}</i>${flag(id)}${esc(member(id).name)}</span>`).join('')}</div>` : ''}`;
    },
    mod() {
      const m = st.mod;
      return `<div class="kicker">Moderated caucus${m.totalMin ? `, ${m.totalMin} minutes, ${m.speakSec} seconds per speaker` : ''}</div>
      <h1 class="doc-title">${esc(m.topic || 'Topic to be announced')}</h1>
      <div class="split mod">
        <div class="speaker sm">${m.speaker ? `<div class="kicker">Current speaker</div>${flag(m.speaker, 'fl-l')}<div class="sp-name">${esc(member(m.speaker).name)}</div>` : '<div class="sp-name dim">Awaiting the next speaker</div>'}</div>
        ${m.showSpeaker && m.speaker ? `<div class="timer-col">${ring('modSpeaker', 330)}<div class="t-cap">Speaker</div></div>` : ''}
        ${m.show ? `<div class="timer-col">${ring('modTotal', 330)}<div class="t-cap">Caucus time remaining</div></div>` : ''}
      </div>`;
    },
    unmod() {
      const u = st.unmod;
      return `<div class="center-col">
        <div class="kicker">Unmoderated caucus</div>
        ${u.topic ? `<h1 class="doc-title c">${esc(u.topic)}</h1>` : ''}
        ${u.show ? `<div class="big-clock" data-t="unmod"></div><div class="prog"><span data-bar="unmod"></span></div>` : '<div class="big-word">In progress</div>'}
      </div>`;
    },
    docs() {
      const list = st.docs.list;
      return `<div class="kicker">Document submission</div><h1 class="doc-title">Draft resolutions</h1>
      ${list.length ? `<div class="dtable">${list.map((d) => `<div class="drow">
          <div class="d-code">${esc(d.code || 'Pending number')}</div>
          <div class="d-main"><div class="d-title">${esc(d.title)}</div><div class="d-subs">${d.submitters.map((id) => `<span class="chip sm">${flag(id)}${esc(member(id).name)}</span>`).join('')}</div></div>
          <div class="pill ${esc(d.status)}">${DOC_STATUS[d.status]}</div></div>`).join('')}</div>`
        : '<div class="big-word dim">No drafts submitted yet</div>'}`;
    },
    approval() {
      const d = st.doc; const a = st.approval;
      return `<div class="center-col approval">
        <div class="stamp ${a.status}">${a.status === 'approved' ? 'Approved' : 'Returned to submitters'}</div>
        ${docHead(d.code, d.title, 'Draft resolution')}
        ${a.note ? `<p class="lead">${esc(a.note)}</p>` : ''}
        <div class="ppl-wrap">${people('Submitters', d.submitters)}${people('Co-submitters', d.cosubmitters)}${people('Signatories', d.signatories)}</div>
      </div>`;
    },
    formal() {
      const d = st.doc;
      return `${docHead(d.code, d.title, 'Under consideration')}
      ${d.stage ? `<div class="stage-pill">${esc(d.stage)}</div>` : ''}
      <div class="ppl-wrap">${people('Submitters', d.submitters)}${people('Co-submitters', d.cosubmitters)}${people('Signatories', d.signatories)}</div>`;
    },
    amend() {
      const a = st.amend;
      return `<div class="kicker">Amendment to ${esc(a.docTitle || 'the draft resolution')}${a.docCode ? ` (${esc(a.docCode)})` : ''}</div>
      <div class="amd-tags"><span class="tag">${AMD_KIND[a.kind]}</span>${a.clause ? `<span class="tag">Operative clause ${esc(a.clause)}</span>` : ''}<span class="pill ${esc(a.status)}">${AMD_STATUS[a.status]}</span></div>
      <blockquote class="amd-text">${esc(a.text || 'Text to be read by the Presidency').replace(/\n/g, '<br>')}</blockquote>
      ${a.by ? `<div class="ppl-wrap">${people('Submitted by', [a.by])}</div>` : ''}`;
    },
    vote() {
      const v = st.vote; const t = v.tally;
      const ms = st.settings.members;
      const done = Object.keys(v.votes).length;
      const tile = (cls, icon, label, n) => `<div class="vt ${cls}"><span class="vt-i">${icon}</span><span class="vt-l">${label}</span><span class="vt-n">${n}</span></div>`;
      const tiles = v.revealed && t ? tile('for', '+', 'In favour', t.for) + tile('against', '&minus;', 'Against', t.against) + tile('abstain', '&#9675;', 'Abstentions', t.abstain) + tile('absent', '&#215;', 'Absent', t.absent)
        : tile('rec', '&#10003;', 'Votes recorded', `${done}<small>/${ms.length}</small>`);
      return `<div class="kicker">${SUBJECT[v.subject]}${v.code ? ' ' + esc(v.code) : ''}</div>
      <h1 class="doc-title one">${esc(v.title || 'Vote in progress')}</h1>
      <div class="vote">
        <div class="vtiles">${tiles}</div>
        <div class="vgrid">${ms.map((m) => { const c = v.votes[m.id] || ''; return `<div class="vrow ${c}">${flag(m.id)}<span class="vn">${esc(m.name)}${m.p5 ? '<em>P5</em>' : ''}</span><span class="vs"><i></i>${c ? VOTE[c] : 'Awaiting vote'}</span></div>`; }).join('')}</div>
      </div>
      <div class="vrule">Adoption requires ${v.threshold} votes in favour${v.veto ? ' and no vote against by a permanent member' : ''}.</div>`;
    },
    outcome() {
      const o = st.outcome;
      if (!o) return '<div class="center-col"><div class="big-word dim">Awaiting the result</div></div>';
      const word = o.result === 'adopted' ? 'Adopted' : 'Not adopted';
      const reason = o.result === 'veto'
        ? `Vetoed by ${o.vetoBy.length > 1 ? 'permanent members' : 'a permanent member'}<span class="veto-by">${o.vetoBy.map((id) => `<span class="chip">${flag(id)}${esc(member(id).name)}</span>`).join('')}</span>`
        : o.result === 'insufficient' ? `Insufficient affirmative votes: ${o.for} in favour, ${o.threshold} required` : `${o.for} votes in favour, ${o.threshold} required`;
      return `<div class="center-col outcome ${o.result}">
        <div class="kicker">${SUBJECT[o.subject]}${o.code ? ' ' + esc(o.code) : ''}</div>
        <h1 class="doc-title c">${esc(o.title)}</h1>
        <div class="verdict">${word}</div>
        <div class="reason">${reason}</div>
        <div class="otally"><span class="for"><b>${o.for}</b>In favour</span><span class="against"><b>${o.against}</b>Against</span><span class="abstain"><b>${o.abstain}</b>Abstentions</span><span class="absent"><b>${o.absent}</b>Absent</span></div>
      </div>`;
    },
    announce() {
      const a = st.announce;
      return `<div class="center-col"><div class="kicker">Announcement from the Presidency</div><h1 class="ann-title">${esc(a.title || 'Announcement')}</h1>${a.text ? `<p class="ann-text">${esc(a.text).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
    },
    suspend() {
      const s = st.suspend;
      return `<div class="center-col"><div class="kicker">The session is suspended</div><div class="big-word">Session suspended</div>
        ${s.text ? `<p class="lead c">${esc(s.text)}</p>` : ''}
        ${s.show ? `<div class="big-clock md" data-t="suspend"></div><div class="t-cap">Until the session resumes</div>` : s.resumes ? `<div class="resume">Resumes at <b>${esc(s.resumes)}</b></div>` : ''}</div>`;
    },
    adjourn() {
      const c = st.conf;
      return `<div class="full standby adjourn"><div class="earth"></div><div class="sb-center"><div class="sb-logo still"><img src="display/un-logo.png" alt=""></div>
        <div class="sb-sub">${esc(c.committee)}</div><div class="adj-word">Session adjourned</div>
        ${st.adjourn.text ? `<div class="sb-note">${esc(st.adjourn.text)}</div>` : ''}</div></div>`;
    },
  };

  function render() {
    const full = st.mode === 'standby' || st.mode === 'adjourn';
    const body = (screens[st.mode] || screens.standby)();
    stage.className = 'm-' + st.mode;
    stage.innerHTML = full ? body : `<div class="bg"></div>${header()}<main class="main"><div class="screen">${body}</div></main>${footer()}`;
    tick();
  }

  function timerOf(key) {
    return { gsl: st.gsl.timer, modTotal: st.mod.total, modSpeaker: st.mod.speakerT, unmod: st.unmod.timer, suspend: st.suspend.timer }[key];
  }
  function tick() {
    if (!st) return;
    stage.querySelectorAll('[data-t]').forEach((el) => {
      const t = timerOf(el.dataset.t); const s = left(t);
      const txt = mmss(s);
      if (el.textContent !== txt) el.textContent = txt;
      el.classList.toggle('low', t.total > 0 && s <= Math.min(10, t.total / 4) && s > 0);
      el.classList.toggle('zero', s === 0);
      el.classList.toggle('paused', !t.endsAt && s > 0 && s < t.total);
    });
    stage.querySelectorAll('[data-ring]').forEach((el) => {
      const t = timerOf(el.dataset.ring); const s = left(t);
      el.style.strokeDashoffset = String(100 - (t.total ? (s / t.total) * 100 : 0));
      el.classList.toggle('low', t.total > 0 && s <= Math.min(10, t.total / 4));
    });
    stage.querySelectorAll('[data-bar]').forEach((el) => {
      const t = timerOf(el.dataset.bar); el.style.width = (t.total ? (left(t) / t.total) * 100 : 0) + '%';
    });
    const clock = stage.querySelector('[data-clock]');
    if (clock) clock.textContent = new Date(now()).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function apply(value, serverNow) {
    if (serverNow) offset = serverNow - Date.now();
    st = value;
    // Only redraw when something on screen changed, so animations stay smooth.
    const key = JSON.stringify({ ...value, v: 0, at: 0 });
    if (key !== lastKey) { lastKey = key; render(); }
  }

  async function poll() {
    try {
      const r = await fetch('/api/display', { cache: 'no-store' });
      const j = await r.json();
      if (r.ok && j.value) { apply(j.value, j.now); failures = 0; }
    } catch { failures += 1; }
    setTimeout(poll, document.hidden ? 4000 : failures > 3 || embed ? 3000 : 1000);
  }
  // The control panel preview receives changes instantly.
  window.addEventListener('message', (e) => {
    if (e.origin === location.origin && e.data && e.data.unscDisplay) apply(e.data.unscDisplay, e.data.now);
  });

  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit); fit();
  setInterval(tick, 250);
  poll();

  // Fullscreen button appears when the mouse moves and hides again, along with the cursor.
  const fsBtn = document.getElementById('fsBtn');
  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));
  fsBtn.onclick = toggleFs;
  document.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') toggleFs(); });
  document.addEventListener('dblclick', toggleFs);
  let idle;
  const wake = () => { document.body.classList.add('awake'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('awake'), 2500); };
  document.addEventListener('mousemove', wake); wake();
  document.addEventListener('fullscreenchange', () => { fsBtn.querySelector('span').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
})();
