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

  const SUBJECT = { res: 'Draft resolution', amd: 'Amendment', proc: 'Procedural vote' };
  const DOC_STATUS = { submitted: 'Submitted', review: 'Under review', approved: 'Approved', returned: 'Returned' };
  const AMD_KIND = { add: 'Addition', modify: 'Modification', strike: 'Deletion' };
  const AMD_STATUS = { pending: 'Under review', friendly: 'Friendly', unfriendly: 'Unfriendly', disallowed: 'Disallowed', adopted: 'Adopted', rejected: 'Rejected' };
  const MARK = { for: '+', against: '&minus;', abstain: 'A', absent: '', recorded: '' };

  const names = (ids) => ids.map((id) => `<span class="nm">${flag(id)}${esc(member(id).name)}</span>`).join('');
  const people = (label, ids) => (ids && ids.length ? `<div class="ppl"><span class="lbl">${label}</span><div class="ppl-list">${names(ids)}</div></div>` : '');
  const sponsors = (d) => `<div class="ppl-wrap">${people('Submitters', d.submitters)}${people('Co-submitters', d.cosubmitters)}${people('Signatories', d.signatories)}</div>`;
  const clock = (key, label, cls = '') => `<div class="clk ${cls}"><div class="clk-d" data-t="${key}"></div>${label ? `<div class="lbl">${label}</div>` : ''}</div>`;
  const today = () => new Date(now());
  const dateStr = () => today().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' });

  const screens = {
    standby() {
      return `<div class="sb"><div class="sb-earth"></div>
        <svg class="spark s1" viewBox="0 0 10 10"><path d="M5 0C5.3 3.5 6.5 4.7 10 5 6.5 5.3 5.3 6.5 5 10 4.7 6.5 3.5 5.3 0 5 3.5 4.7 4.7 3.5 5 0z"/></svg>
        <svg class="spark s2" viewBox="0 0 10 10"><path d="M5 0C5.3 3.5 6.5 4.7 10 5 6.5 5.3 5.3 6.5 5 10 4.7 6.5 3.5 5.3 0 5 3.5 4.7 4.7 3.5 5 0z"/></svg>
        <i class="dot d1"></i><i class="dot d2"></i><i class="dot d3"></i><i class="dot d4"></i><i class="dot d5"></i><i class="dot d6"></i>
        <img class="sb-logo" src="display/un-logo.png" alt=""></div>`;
    },
    gsl() {
      const g = st.gsl;
      const q = g.queue.filter((x) => x !== g.speaker).slice(0, 8);
      return `<div class="kick">General Speakers' List</div>
      <div class="row-main">
        <div class="spk">${g.speaker ? `${flag(g.speaker, 'fl-xl')}<div class="spk-n">${esc(member(g.speaker).name)}</div>` : '<div class="spk-n dim">The list is open</div>'}</div>
        ${g.show ? clock('gsl', 'Speaking time', 'xl') : ''}
      </div>
      ${q.length ? `<div class="queue"><span class="lbl">Next speakers</span>${q.map((id, i) => `<span class="nm"><b>${i + 1}</b>${flag(id)}${esc(member(id).name)}</span>`).join('')}</div>` : ''}`;
    },
    mod() {
      const m = st.mod;
      return `<div class="kick">Moderated caucus</div>
      <h1 class="ttl">${esc(m.topic || 'Topic to be announced')}</h1>
      <div class="sub">${m.totalMin} minutes, ${m.speakSec} seconds per speaker</div>
      <div class="row-main">
        <div class="spk">${m.speaker ? `${flag(m.speaker, 'fl-l')}<div class="spk-n md">${esc(member(m.speaker).name)}</div>` : '<div class="spk-n md dim">Awaiting the next speaker</div>'}</div>
        <div class="clks">${m.showSpeaker && m.speaker ? clock('modSpeaker', 'Speaker') : ''}${m.show ? clock('modTotal', 'Time remaining') : ''}</div>
      </div>`;
    },
    unmod() {
      const u = st.unmod;
      return `<div class="center"><div class="kick">Unmoderated caucus</div>
        ${u.topic ? `<h1 class="ttl c">${esc(u.topic)}</h1>` : ''}
        ${u.show ? `<div class="clk-d huge" data-t="unmod"></div><div class="prog"><span data-bar="unmod"></span></div>` : '<div class="word">In progress</div>'}</div>`;
    },
    docs() {
      const list = st.docs.list;
      return `<div class="kick">Document submission</div><h1 class="ttl">Draft resolutions</h1>
      ${list.length ? `<div class="tbl"><div class="tr th"><span>Document</span><span>Title</span><span>Submitters</span><span>Status</span></div>
        ${list.map((d) => `<div class="tr"><span class="code">${esc(d.code || 'Pending')}</span><span class="t">${esc(d.title)}</span><span class="subs">${names(d.submitters)}</span><span class="st ${esc(d.status)}">${DOC_STATUS[d.status]}</span></div>`).join('')}</div>`
        : '<div class="word dim">No drafts submitted yet</div>'}`;
    },
    approval() {
      const d = st.doc; const a = st.approval;
      return `<div class="kick">Draft resolution</div>
      <div class="verdict sm ${a.status === 'approved' ? 'ok' : 'no'}">${a.status === 'approved' ? 'Approved' : 'Returned to submitters'}</div>
      <h1 class="ttl">${esc(d.title || 'Untitled draft')}</h1>${d.code ? `<div class="code big">${esc(d.code)}</div>` : ''}
      ${a.note ? `<p class="txt">${esc(a.note)}</p>` : ''}${sponsors(d)}`;
    },
    formal() {
      const d = st.doc;
      return `<div class="kick">Formal session</div><div class="lbl gap">Under consideration</div>
      <h1 class="ttl">${esc(d.title || 'Untitled draft')}</h1>${d.code ? `<div class="code big">${esc(d.code)}</div>` : ''}
      ${d.stage ? `<div class="stage">${esc(d.stage)}</div>` : ''}${sponsors(d)}`;
    },
    amend() {
      const a = st.amend;
      return `<div class="kick">Amendment</div>
      <h1 class="ttl sm">${esc(a.docTitle || 'Draft resolution')}${a.docCode ? ` <span class="code">${esc(a.docCode)}</span>` : ''}</h1>
      <div class="tags"><span>${AMD_KIND[a.kind]}</span>${a.clause ? `<span>Operative clause ${esc(a.clause)}</span>` : ''}<span class="st ${esc(a.status)}">${AMD_STATUS[a.status]}</span></div>
      <div class="quote">${esc(a.text || 'Text to be read by the Presidency').replace(/\n/g, '<br>')}</div>
      ${a.by ? `<div class="ppl-wrap">${people('Submitted by', [a.by])}</div>` : ''}`;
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
      </div>
      <div class="rule">Adoption requires ${v.threshold} votes in favour${v.veto ? ' and no vote against by a permanent member' : ''}.</div>`;
    },
    outcome() {
      const o = st.outcome;
      if (!o) return '<div class="center"><div class="word dim">Awaiting the result</div></div>';
      const reason = o.result === 'veto' ? `Vetoed by ${o.vetoBy.map((id) => esc(member(id).name)).join(' and ')}`
        : o.result === 'insufficient' ? `Insufficient affirmative votes, ${o.threshold} required` : `${o.threshold} affirmative votes required`;
      return `<div class="res">
        <div class="res-item"><span>${SUBJECT[o.subject]}${o.code ? ' ' + esc(o.code) : ''}</span>${esc(o.title)}</div>
        <div class="res-main">
          <div class="res-tbl"><div class="res-h">Voting Result:</div>
            <div class="res-r"><span>In favour</span><b>${o.for}</b></div><div class="res-r"><span>Against</span><b>${o.against}</b></div>
            <div class="res-r"><span>Abstention</span><b>${o.abstain}</b></div><div class="res-r"><span>Absent</span><b>${o.absent}</b></div></div>
          <div class="res-v ${o.result === 'adopted' ? 'ok' : 'no'}"><div class="verdict">${o.result === 'adopted' ? 'Adopted' : 'Not adopted'}</div><div class="why">${reason}</div>
            ${o.result === 'veto' && o.vetoBy.length ? `<div class="ppl-list c">${names(o.vetoBy)}</div>` : ''}</div>
        </div></div>`;
    },
    announce() {
      const a = st.announce;
      return `<div class="center"><div class="kick">Announcement</div><h1 class="ttl c big">${esc(a.title || 'Announcement')}</h1>${a.text ? `<p class="txt c">${esc(a.text).replace(/\n/g, '<br>')}</p>` : ''}</div>`;
    },
  };

  function render() {
    const body = (screens[st.mode] || screens.standby)();
    stage.className = 'm-' + st.mode;
    stage.innerHTML = st.mode === 'standby' ? body : `<div class="screen">${body}</div>`;
    tick();
  }

  function timerOf(key) {
    return { gsl: st.gsl.timer, modTotal: st.mod.total, modSpeaker: st.mod.speakerT, unmod: st.unmod.timer }[key];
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
    const clock = stage.querySelector('[data-clock]');
    if (clock) clock.textContent = new Date(now()).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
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
