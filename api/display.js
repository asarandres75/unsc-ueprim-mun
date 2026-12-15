// Conference Display: the projector screen and the Presidency control panel that drives it.
// GET without a Presidency token returns only what is meant for the projector (hidden votes stay hidden).
// GET with a Presidency token (?admin=1) returns the full state plus Formal Session items to import.
// Every POST needs a Presidency token, checked here on the server.
const L = require('./_lib');
const ROSTER = require('../public/js/roster.json');

const KEY = 'unsc:display';
const P5 = ['china', 'france', 'russia', 'uk', 'usa'];
const MODES = ['standby', 'gsl', 'mod', 'unmod', 'docs', 'approval', 'formal', 'amend', 'vote', 'outcome', 'announce', 'suspend', 'adjourn'];
const TIMERS = ['gsl', 'modTotal', 'modSpeaker', 'unmod', 'suspend'];
const CHOICES = ['for', 'against', 'abstain', 'absent'];
const DOC_STATUS = ['submitted', 'review', 'approved', 'returned'];
const AMD_KIND = ['add', 'modify', 'strike'];
const AMD_STATUS = ['pending', 'friendly', 'unfriendly', 'disallowed', 'adopted', 'rejected'];
const SUBJECTS = ['res', 'amd', 'proc'];

const str = (v, n) => String(v == null ? '' : v).replace(/\s+/g, (m) => (m.includes('\n') ? '\n' : ' ')).trim().slice(0, n);
const line = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const pick = (v, list, d) => (list.includes(v) ? v : d);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);

const defaultMembers = () => ROSTER.map((c) => ({ id: c.id, name: c.short, iso: c.iso, p5: P5.includes(c.id) }));
const timer = (sec) => ({ total: sec, left: sec, endsAt: 0 });

function defaults() {
  return {
    v: 0, at: 0, mode: 'standby',
    conf: { committee: 'United Nations Security Council', session: 'Second Mock Simulation', topic: 'Military Competition in Outer Space', edition: 'UEPRIM-MUN IV Edition 2026-2027', standbyText: 'The session will begin shortly' },
    settings: { members: defaultMembers(), thrRes: 6, thrOther: 6 },
    gsl: { speaker: '', queue: [], show: true, timer: timer(90) },
    mod: { topic: '', speaker: '', totalMin: 10, speakSec: 60, show: true, showSpeaker: true, total: timer(600), speakerT: timer(60) },
    unmod: { topic: '', show: true, timer: timer(600) },
    docs: { list: [] },
    doc: { code: '', title: '', submitters: [], cosubmitters: [], signatories: [], stage: '' },
    approval: { status: 'approved', note: '' },
    amend: { docCode: '', docTitle: '', clause: '', kind: 'modify', text: '', by: '', status: 'pending' },
    vote: { subject: 'res', code: '', title: '', votes: {}, revealed: false },
    outcome: null,
    announce: { title: '', text: '' },
    suspend: { text: '', resumes: '', show: false, timer: timer(600) },
    adjourn: { text: 'Thank you, distinguished delegates.' },
  };
}

function cleanTimer(t, d) {
  t = obj(t);
  const total = int(t.total, 0, 4 * 3600, d.total);
  const endsAt = int(t.endsAt, 0, 9e15, 0);
  return { total, left: int(t.left, 0, 4 * 3600, total), endsAt };
}
function cleanMembers(list) {
  const seen = new Set();
  const out = [];
  for (const m of arr(list).slice(0, 30)) {
    const x = obj(m);
    const id = line(x.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, '');
    const name = line(x.name, 60);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name, iso: line(x.iso, 6).toLowerCase().replace(/[^a-z-]/g, ''), p5: Boolean(x.p5) });
  }
  return out.length ? out : defaultMembers();
}
function cleanDoc(d, ids) {
  d = obj(d);
  const only = (v) => arr(v).filter((x) => ids.includes(x)).slice(0, 15);
  return { code: line(d.code, 60), title: line(d.title, 220), submitters: only(d.submitters), cosubmitters: only(d.cosubmitters), signatories: only(d.signatories), stage: line(d.stage, 120) };
}

// Everything that is stored passes through here, so nothing unexpected can reach the projector.
function clean(s) {
  const D = defaults();
  s = obj(s);
  const settings = obj(s.settings);
  const members = cleanMembers(settings.members);
  const ids = members.map((m) => m.id);
  const id = (v) => (ids.includes(v) ? v : '');
  const conf = obj(s.conf);
  const gsl = obj(s.gsl); const mod = obj(s.mod); const unmod = obj(s.unmod); const sus = obj(s.suspend);
  const amend = obj(s.amend); const vote = obj(s.vote);
  const votes = {};
  for (const [k, v] of Object.entries(obj(vote.votes))) if (ids.includes(k) && CHOICES.includes(v)) votes[k] = v;
  let outcome = null;
  if (s.outcome && typeof s.outcome === 'object') {
    const o = s.outcome;
    outcome = {
      result: pick(o.result, ['adopted', 'insufficient', 'veto'], 'insufficient'), subject: pick(o.subject, SUBJECTS, 'res'),
      code: line(o.code, 60), title: line(o.title, 220),
      for: int(o.for, 0, 99, 0), against: int(o.against, 0, 99, 0), abstain: int(o.abstain, 0, 99, 0), absent: int(o.absent, 0, 99, 0),
      threshold: int(o.threshold, 1, 99, 6), vetoBy: arr(o.vetoBy).filter((x) => ids.includes(x)), at: int(o.at, 0, 9e15, 0),
    };
  }
  return {
    v: int(s.v, 0, 1e12, 0), at: int(s.at, 0, 9e15, 0), mode: pick(s.mode, MODES, 'standby'),
    conf: {
      committee: line(conf.committee, 80) || D.conf.committee, session: line(conf.session, 80), topic: line(conf.topic, 140),
      edition: line(conf.edition, 80), standbyText: line(conf.standbyText, 140),
    },
    settings: { members, thrRes: int(settings.thrRes, 1, 30, 6), thrOther: int(settings.thrOther, 1, 30, 6) },
    gsl: { speaker: id(gsl.speaker), queue: arr(gsl.queue).filter((x) => ids.includes(x)).slice(0, 40), show: gsl.show !== false, timer: cleanTimer(gsl.timer, D.gsl.timer) },
    mod: {
      topic: line(mod.topic, 160), speaker: id(mod.speaker), totalMin: int(mod.totalMin, 1, 120, 10), speakSec: int(mod.speakSec, 10, 600, 60),
      show: mod.show !== false, showSpeaker: mod.showSpeaker !== false, total: cleanTimer(mod.total, D.mod.total), speakerT: cleanTimer(mod.speakerT, D.mod.speakerT),
    },
    unmod: { topic: line(unmod.topic, 160), show: unmod.show !== false, timer: cleanTimer(unmod.timer, D.unmod.timer) },
    docs: { list: arr(obj(s.docs).list).slice(0, 20).map((d) => ({ ...cleanDoc(d, ids), status: pick(obj(d).status, DOC_STATUS, 'submitted') })) },
    doc: cleanDoc(s.doc, ids),
    approval: { status: pick(obj(s.approval).status, ['approved', 'returned'], 'approved'), note: line(obj(s.approval).note, 200) },
    amend: {
      docCode: line(amend.docCode, 60), docTitle: line(amend.docTitle, 220), clause: line(amend.clause, 40), kind: pick(amend.kind, AMD_KIND, 'modify'),
      text: str(amend.text, 1500), by: id(amend.by), status: pick(amend.status, AMD_STATUS, 'pending'),
    },
    vote: { subject: pick(vote.subject, SUBJECTS, 'res'), code: line(vote.code, 60), title: line(vote.title, 220), votes, revealed: Boolean(vote.revealed) },
    outcome,
    announce: { title: line(obj(s.announce).title, 120), text: str(obj(s.announce).text, 800) },
    suspend: { text: line(sus.text, 200), resumes: line(sus.resumes, 40), show: Boolean(sus.show), timer: cleanTimer(sus.timer, D.suspend.timer) },
    adjourn: { text: line(obj(s.adjourn).text, 200) },
  };
}

async function load() {
  const raw = await L.kv(['GET', KEY]);
  if (!raw) return clean(defaults());
  try { return clean({ ...defaults(), ...JSON.parse(raw) }); } catch { return clean(defaults()); }
}
async function save(s) {
  s.v = (s.v || 0) + 1; s.at = Date.now();
  const c = clean(s);
  await L.kv(['SET', KEY, JSON.stringify(c)]);
  return c;
}

function tally(s) {
  const t = { for: 0, against: 0, abstain: 0, absent: 0 };
  for (const v of Object.values(s.vote.votes)) t[v] += 1;
  return t;
}
function result(s) {
  const t = tally(s);
  const isRes = s.vote.subject === 'res';
  const threshold = isRes ? s.settings.thrRes : s.settings.thrOther;
  // Only a vote against by a permanent member is a veto. Abstaining or being absent is not.
  const vetoBy = isRes ? s.settings.members.filter((m) => m.p5 && s.vote.votes[m.id] === 'against').map((m) => m.id) : [];
  const enough = t.for >= threshold;
  const r = enough && !vetoBy.length ? 'adopted' : enough ? 'veto' : 'insufficient';
  return { result: r, subject: s.vote.subject, code: s.vote.code, title: s.vote.title, ...t, threshold, vetoBy, at: Date.now() };
}

// What the projector receives. Hidden votes only say whether a delegation has voted.
function projection(s) {
  const out = JSON.parse(JSON.stringify(s));
  if (!s.vote.revealed) {
    const masked = {};
    for (const k of Object.keys(s.vote.votes)) masked[k] = 'recorded';
    out.vote.votes = masked;
  }
  out.vote.tally = s.vote.revealed ? tally(s) : null;
  out.vote.threshold = s.vote.subject === 'res' ? s.settings.thrRes : s.settings.thrOther;
  out.vote.veto = s.vote.subject === 'res';
  return out;
}

function runTimer(t, op, sec, now) {
  const left = t.endsAt ? Math.max(0, Math.round((t.endsAt - now) / 1000)) : t.left;
  if (op === 'start') return left > 0 ? { ...t, left, endsAt: now + left * 1000 } : t;
  if (op === 'pause') return { ...t, left, endsAt: 0 };
  if (op === 'reset') return { ...t, left: t.total, endsAt: 0 };
  if (op === 'set') { const n = int(sec, 0, 4 * 3600, t.total); return { total: n, left: n, endsAt: 0 }; }
  if (op === 'add') { const n = Math.max(0, left + int(sec, -3600, 3600, 0)); return t.endsAt ? { ...t, left: n, endsAt: now + n * 1000 } : { ...t, left: n }; }
  return t;
}
const timerRef = (s, which) => ({ gsl: [s.gsl, 'timer'], modTotal: [s.mod, 'total'], modSpeaker: [s.mod, 'speakerT'], unmod: [s.unmod, 'timer'], suspend: [s.suspend, 'timer'] }[which]);

async function hallJSON(key) {
  const flat = (await L.kv(['HGETALL', key])) || [];
  const vals = Array.isArray(flat) ? flat.filter((_, i) => i % 2 === 1) : Object.values(flat);
  return vals.map((v) => { try { return JSON.parse(v); } catch { return null; } }).filter(Boolean);
}

module.exports = async (req, res) => {
  if (!L.hasStorage()) return L.send(res, 503, { error: 'The Conference Display needs the online database.' });
  const user = L.userFrom(req);
  const admin = Boolean(user && user.role === 'presidency');
  try {
    if (req.method === 'GET') {
      const s = await load();
      if (req.query && req.query.admin === '1') {
        if (!admin) return L.send(res, 403, { error: 'Only the Presidency can open the control panel.' });
        const [rcRes, rcAmd] = await Promise.all([hallJSON('unsc:rc:res'), hallJSON('unsc:rc:amd')]);
        const drafts = rcRes.filter((r) => r.status !== 'returned').sort((a, b) => a.at - b.at)
          .map((r) => ({ code: r.code || '', title: r.title, submitters: r.sponsors || [], cosubmitters: r.cosponsors || [], signatories: r.signatories || [], status: r.status }));
        const amendments = rcAmd.sort((a, b) => a.at - b.at)
          .map((a) => ({ docCode: a.resCode || '', docTitle: a.resTitle || '', clause: a.clause || '', kind: a.kind, text: a.text, by: a.by, status: a.status }));
        return L.send(res, 200, { value: s, now: Date.now(), drafts, amendments, preview: projection(s) });
      }
      return L.send(res, 200, { value: projection(s), now: Date.now() });
    }
    if (req.method !== 'POST') return L.send(res, 405, { error: 'Use POST.' });
    if (!admin) return L.send(res, 403, { error: 'Only the Presidency can change the Conference Display.' });
    const b = obj(await L.readBody(req));
    const action = String((req.query && req.query.action) || '');
    const s = await load();
    const now = Date.now();

    if (action === 'patch') {
      // Shallow merge per section, then everything is cleaned again.
      const p = obj(b.patch);
      for (const [k, v] of Object.entries(p)) {
        if (k === 'mode') s.mode = v;
        else if (k === 'outcome') s.outcome = v;
        else if (k in s && k !== 'v' && k !== 'at') s[k] = { ...obj(s[k]), ...obj(v) };
      }
    } else if (action === 'timer') {
      const ref = timerRef(s, String(b.which));
      if (!ref) return L.send(res, 400, { error: 'Unknown timer.' });
      const [host, field] = ref;
      host[field] = runTimer(host[field], String(b.op), b.seconds, now);
    } else if (action === 'vote') {
      const ids = s.settings.members.map((m) => m.id);
      if (b.country === '*') {
        for (const m of ids) { if (CHOICES.includes(b.choice)) s.vote.votes[m] = b.choice; else delete s.vote.votes[m]; }
      } else {
        if (!ids.includes(b.country)) return L.send(res, 400, { error: 'Unknown delegation.' });
        if (CHOICES.includes(b.choice)) s.vote.votes[b.country] = b.choice; else delete s.vote.votes[b.country];
      }
    } else if (action === 'resetVote') {
      s.vote.votes = {}; s.vote.revealed = false; s.outcome = null;
    } else if (action === 'confirm') {
      s.outcome = result(s);
      s.vote.revealed = true;
      if (b.show !== false) s.mode = 'outcome';
    } else if (action === 'reset') {
      if (b.confirm !== 'RESET') return L.send(res, 400, { error: 'Confirmation missing.' });
      const keep = { conf: s.conf, settings: s.settings, v: s.v };
      return L.send(res, 200, { value: await save({ ...defaults(), ...keep }), now });
    } else return L.send(res, 400, { error: 'Unknown action.' });

    const saved = await save(s);
    return L.send(res, 200, { value: saved, now: Date.now(), preview: projection(saved) });
  } catch (e) {
    return L.send(res, 500, { error: 'The Conference Display could not reach the database. Try again.' });
  }
};
module.exports._test = { clean, result, projection, defaults };
