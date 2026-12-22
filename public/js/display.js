/* Conference Display: the projector screen. It only reads /api/display, which never sends
   evaluations, sanctions, notes or hidden votes. The Dais drives it from the control panel. */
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

  const SUBJECT = { res: 'Draft resolution', amd: 'Amendment', proc: 'Procedural vote' };
  const DOC_STATUS = { submitted: 'Submitted', review: 'Under review', approved: 'Approved', returned: 'Returned' };
  const MARK = { for: '+', against: '&minus;', abstain: 'A', absent: '', recorded: '' };

  const names = (ids) => ids.map((id) => `<span class="nm">${flag(id)}${esc(member(id).name)}</span>`).join('');
  const people = (label, ids) => (ids && ids.length ? `<div class="ppl"><span class="lbl">${label}</span><div class="ppl-list">${names(ids)}</div></div>` : '');
  const sponsors = (d) => `<div class="ppl-wrap">${people('Submitters', d.submitters)}${people('Co-submitters', d.cosubmitters)}${people('Signatories', d.signatories)}</div>`;
  const clock = (key, label, cls = '') => `<div class="clk ${cls}"><div class="clk-d" data-t="${key}"></div>${label ? `<div class="lbl">${label}</div>` : ''}</div>`;
  const today = () => new Date(now());
  const dateStr = () => today().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' });

  const screens = {
    // The slate UN Web TV and the meeting rooms show between meetings: the emblem on UN blue.
    standby() {
      return `<div class="sb"><div class="sb-sweep"></div><div class="sb-ring"></div><img class="sb-logo" src="assets/un-emblem-white.svg" alt=""></div>`;
    },
    gsl() {
      const g = st.gsl;
      const q = g.queue.filter((x) => x !== g.speaker).slice(0, 6);
      const m = g.speaker ? member(g.speaker) : null;
      return `<div class="gsl">
        <div class="spk-card">${m ? `<div class="spk-flag">${flag(g.speaker, 'fl-xl')}</div>` : '<div class="spk-flag empty"><img src="assets/un-emblem-white.svg" alt=""></div>'}</div>
        ${g.show ? `<div class="timer-box"><div class="lbl">Speaking time</div>${clock('gsl', '', 'xl')}<div class="prog"><span data-bar="gsl"></span></div></div>` : ''}
      </div>
      <div class="l3"><div class="l3-name">${m ? esc(m.official || m.name) : 'The list is open'}</div><div class="l3-role">${m ? 'Representative of ' + esc(m.name) + ', General Speakers\' List' : 'General Speakers\' List'}</div></div>
      ${q.length ? `<div class="ticker"><span class="tk-l">Next speakers</span>${q.map((id, i) => `<span class="nm"><b>${i + 1}</b>${flag(id)}${esc(member(id).name)}</span>`).join('')}</div>` : ''}`;
    },
    docs() {
      const list = st.docs.list;
      return `<div class="kick">Document submission</div><h1 class="ttl sm">Draft resolutions</h1>
      ${list.length ? `<div class="tbl"><div class="tr th"><span>Document</span><span>Title</span><span>Submitters</span><span>Status</span></div>
        ${list.map((d) => `<div class="tr"><span class="code">${esc(d.code || 'Pending')}</span><span class="t">${esc(d.title)}</span><span class="subs">${names(d.submitters)}</span><span class="st ${esc(d.status)}">${DOC_STATUS[d.status]}</span></div>`).join('')}</div>`
        : '<div class="word dim">No drafts submitted yet</div>'}`;
    },
    approval() {
      const d = st.doc; const a = st.approval;
      return `<div class="kick">Draft resolution review</div>
      <h1 class="ttl">${esc(d.title || 'Untitled draft')}</h1>${d.code ? `<div class="code big">${esc(d.code)}</div>` : ''}
      <div class="decision ${a.status === 'approved' ? 'ok' : 'no'}">${a.status === 'approved' ? 'Approved for debate' : 'Returned to the submitters'}</div>
      ${a.note ? `<p class="txt">${esc(a.note)}</p>` : ''}${sponsors(d)}`;
    },
    vote() {
      const v = st.vote; const t = v.tally; const ms = st.settings.members;
      const done = Object.keys(v.votes).length;
      const half = Math.ceil(ms.length / 2);
      const col = (list) => `<div class="b-col">${list.map((m) => { const c = v.votes[m.id] || ''; return `<div class="b-row ${c}"><span class="mk">${MARK[c] || ''}</span><span class="b-n">${esc(m.name)}</span>${m.p5 ? '<span class="p5">P5</span>' : ''}${c === 'absent' ? '<span class="b-s">Absent</span>' : ''}</div>`; }).join('')}</div>`;
      const box = (cls, label, n, mk) => `<div class="tot ${cls}"><span class="mk">${mk}</span>${label}: <b>${n}</b></div>`;
      return `<div class="board">
        <div class="b-head"><span>${v.revealed ? 'Voting results' : 'Voting in progress'}</span><span>${dateStr()}</span><span data-clock></span></div>
        <div class="b-item"><span>${SUBJECT[v.subject]}${v.code ? ' ' + esc(v.code) : ''}</span><span class="b-title">${esc(v.title)}</span></div>
        <div class="b-body">${col(ms.slice(0, half))}${col(ms.slice(half))}</div>
        <div class="b-foot">${v.revealed && t ? box('for', 'In favour', t.for, '+') + box('against', 'Against', t.against, '&minus;') + box('abstain', 'Abstention', t.abstain, 'A') + box('absent', 'Absent', t.absent, '')
          : box('rec', 'Votes recorded', `${done} of ${ms.length}`, '')}</div>
      </div>`;
    },
    outcome() {
      const o = st.outcome;
      if (!o) return '<div class="center"><div class="word dim">Awaiting the result</div></div>';
      const reason = o.result === 'veto' ? `Vetoed by ${o.vetoBy.map((id) => esc(member(id).official || member(id).name)).join(' and ')}`
        : o.result === 'insufficient' ? `Insufficient affirmative votes, ${o.threshold} required` : `${o.threshold} affirmative votes required`;
      return `<div class="res">
        <div class="res-item"><span>${SUBJECT[o.subject]}${o.code ? ' ' + esc(o.code) : ''}</span>${esc(o.title)}</div>
        <div class="res-main">
          <div class="res-tbl"><div class="res-h">Voting Result:</div>
            <div class="res-r"><span>In favour</span><b>${o.for}</b></div><div class="res-r"><span>Against</span><b>${o.against}</b></div>
            <div class="res-r"><span>Abstention</span><b>${o.abstain}</b></div><div class="res-r"><span>Absent</span><b>${o.absent}</b></div></div>
          <div class="res-v ${o.result === 'adopted' ? 'ok' : 'no'}"><div class="verdict">${o.result === 'adopted' ? 'Adopted' : 'Not adopted'}</div><div class="why">${reason}</div>
            </div>
        </div></div>`;
    },
    announce() {
      const a = st.announce;
      return `<div class="center"><div class="kick">Announcement</div><h1 class="ttl c big">${esc(a.title || 'Announcement')}</h1>${a.text ? `<p class="txt c">${esc(a.text).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
    },
  };

  // Corner mark like the meeting room feeds: emblem, body, live clock. Boards keep the plain GA look.
  const bug = () => `<div class="bug"><img src="assets/un-emblem-white.svg" alt=""><div><small>United Nations</small><b>Security Council</b></div></div><div class="bug-r" data-clock></div>`;
  function render() {
    const body = (screens[st.mode] || screens.standby)();
    stage.className = 'm-' + st.mode;
    const board = st.mode === 'vote' || st.mode === 'outcome';
    stage.innerHTML = st.mode === 'standby' ? body : `<div class="screen${board ? ' board-screen' : ' feed'}">${board ? '' : bug()}${body}</div>`;
    tick();
  }

  function timerOf(key) {
    return { gsl: st.gsl.timer }[key];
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
    stage.querySelectorAll('[data-bar]').forEach((el) => {
      const t = timerOf(el.dataset.bar); el.style.width = (t.total ? (left(t) / t.total) * 100 : 0) + '%';
    });
    stage.querySelectorAll('[data-clock]').forEach((clock) => { clock.textContent = new Date(now()).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); });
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
