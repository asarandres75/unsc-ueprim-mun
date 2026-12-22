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
  const frame = (head, itemA, itemB, body, foot) => `<div class="board">
    <div class="b-head"><span>${head}</span><span>${dateStr()}</span><span data-clock></span></div>
    ${itemA || itemB ? `<div class="b-item"><span>${itemA}</span><span class="b-title">${itemB}</span></div>` : ''}
    <div class="b-main">${body}</div>
    ${foot ? `<div class="b-foot">${foot}</div>` : ''}</div>`;
  const dateStr = () => today().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' });

  const screens = {
    // The slate UN Web TV and the meeting rooms show between meetings: the emblem on UN blue.
    standby() {
      return `<div class="sb"><div class="sb-sweep"></div><div class="sb-ring"></div><img class="sb-logo" src="assets/un-emblem-white.svg" alt=""></div>`;
    },
    // Every screen below shares the frame of the General Assembly voting board:
    // lavender header with the date and clock, a dark item line, the body, and a footer of boxes.
    gsl() {
      const g = st.gsl;
      const q = g.queue.filter((x) => x !== g.speaker).slice(0, 5);
      const m = g.speaker ? member(g.speaker) : null;
      return frame("General Speakers' List", m ? 'Speaker' : 'The list is open', m ? esc(m.official || m.name) : '',
        `<div class="g-body">
          <div class="g-spk">${m ? flag(g.speaker, 'fl-xl') : '<span class="fl fl-xl fl-none"></span>'}<div class="g-name">${m ? esc(m.name) : 'Awaiting a speaker'}</div></div>
          ${g.show ? `<div class="g-timer"><div class="g-tl">Speaking time</div><div class="clk-d" data-t="gsl"></div><div class="prog"><span data-bar="gsl"></span></div></div>` : ''}
        </div>`,
        q.length ? `<span class="b-lbl">Next</span>${q.map((id, i) => `<div class="tot rec"><span class="mk">${i + 1}</span>${esc(member(id).name)}</div>`).join('')}` : '<span class="b-lbl">No more delegations on the list</span>');
    },
    docs() {
      const list = st.docs.list;
      const counts = { submitted: 0, review: 0, approved: 0, returned: 0 }; list.forEach((d) => { counts[d.status] += 1; });
      return frame('Document submission', 'Draft resolutions', `${list.length} ${list.length === 1 ? 'document' : 'documents'}`,
        list.length ? `<div class="d-tbl"><div class="d-tr d-th"><span>Document</span><span>Title</span><span>Submitters</span><span>Status</span></div>
          ${list.map((d) => `<div class="d-tr"><span class="code">${esc(d.code || 'Pending')}</span><span class="t">${esc(d.title)}</span><span class="subs">${d.submitters.map((id) => esc(member(id).name)).join(', ')}</span><span class="st ${esc(d.status)}"><i></i>${DOC_STATUS[d.status]}</span></div>`).join('')}</div>`
          : '<div class="b-empty">No drafts submitted yet</div>',
        `<div class="tot for"><span class="mk">+</span>Approved: <b>${counts.approved}</b></div><div class="tot abstain"><span class="mk">R</span>Under review: <b>${counts.review + counts.submitted}</b></div><div class="tot against"><span class="mk">&minus;</span>Returned: <b>${counts.returned}</b></div>`);
    },
    approval() {
      const d = st.doc; const a = st.approval; const ok = a.status === 'approved';
      const row = (label, ids) => (ids && ids.length ? `<div class="p-row"><span class="p-l">${label}</span><span class="p-n">${ids.map((id) => esc(member(id).name)).join(', ')}</span></div>` : '');
      return frame('Draft resolution review', d.code ? esc(d.code) : 'Draft resolution', esc(d.title || 'Untitled draft'),
        `<div class="a-body"><div class="a-title">${esc(d.title || 'Untitled draft')}</div>${a.note ? `<div class="a-note">${esc(a.note)}</div>` : ''}
          <div class="p-tbl">${row('Submitters', d.submitters)}${row('Co-submitters', d.cosubmitters)}${row('Signatories', d.signatories)}</div></div>`,
        `<div class="tot ${ok ? 'for' : 'against'} big"><span class="mk">${ok ? '+' : '&minus;'}</span>${ok ? 'Approved for debate' : 'Returned to the submitters'}</div>`);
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
      if (!o) return frame('Voting result', '', '', '<div class="b-empty">Awaiting the result</div>', '');
      const reason = o.result === 'veto' ? `Vetoed by ${o.vetoBy.map((id) => esc(member(id).official || member(id).name)).join(' and ')}`
        : o.result === 'insufficient' ? `Insufficient affirmative votes, ${o.threshold} required` : `${o.threshold} affirmative votes required`;
      return frame('Voting result', `${SUBJECT[o.subject]}${o.code ? ' ' + esc(o.code) : ''}`, esc(o.title), `<div class="res-main">
          <div class="res-tbl"><div class="res-h">Voting Result:</div>
            <div class="res-r"><span>In favour</span><b>${o.for}</b></div><div class="res-r"><span>Against</span><b>${o.against}</b></div>
            <div class="res-r"><span>Abstention</span><b>${o.abstain}</b></div><div class="res-r"><span>Absent</span><b>${o.absent}</b></div></div>
          <div class="res-v ${o.result === 'adopted' ? 'ok' : 'no'}"><div class="verdict">${o.result === 'adopted' ? 'Adopted' : 'Not adopted'}</div><div class="why">${reason}</div></div>
        </div>`, '');
    },
    announce() {
      const a = st.announce;
      return frame('Announcement', '', '', `<div class="n-body"><div class="n-title">${esc(a.title || 'Announcement')}</div>${a.text ? `<div class="n-text">${esc(a.text).replace(/\n/g, '<br>')}</div>` : ''}</div>`, '');
    },
  };

  // Corner mark like the meeting room feeds: emblem, body, live clock. Boards keep the plain GA look.
  const bug = () => `<div class="bug"><img src="assets/un-emblem-white.svg" alt=""><div><small>United Nations</small><b>Security Council</b></div></div><div class="bug-r" data-clock></div>`;
  function render() {
    const body = (screens[st.mode] || screens.standby)();
    stage.className = 'm-' + st.mode;
    stage.innerHTML = st.mode === 'standby' ? body : `<div class="screen board-screen">${body}</div>`;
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
