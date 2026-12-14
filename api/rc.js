// Formal Session for mock sessions: draft resolutions, amendments, roll call and voting.
// Each collection is a Redis hash so that delegates acting at the same time never overwrite each other.
// Delegates only receive what they are allowed to see: every draft resolution that is not returned,
// but only their own amendments, their own roll call status and their own vote.
const L = require('./_lib');
const ROSTER = require('../public/js/roster.json');

const P5 = ['china', 'france', 'russia', 'uk', 'usa'];
// Delegations get in from Monday 7 December 2026, midnight in Ecuador. The Presidency can always get in.
const OPENS_AT = Date.parse('2026-12-07T00:00:00-05:00');
const K = {
  res: 'unsc:rc:res', amd: 'unsc:rc:amd', roll: 'unsc:rc:roll', votes: 'unsc:rc:votes',
  rec: 'unsc:rc:rec', meta: 'unsc:rc:meta', counter: 'unsc:rc:counter',
};
const DEFAULT_META = { title: 'Mock Session #2: Military Competition in Outer Space', prefix: 'S/2026/M2/DRES.', threshold: 6, showHome: true, open: null };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const isCountry = (id) => ROSTER.some((c) => c.id === id);

async function hall(key) {
  const flat = (await L.kv(['HGETALL', key])) || [];
  const out = {};
  if (Array.isArray(flat)) for (let i = 0; i < flat.length; i += 2) out[flat[i]] = flat[i + 1];
  else Object.assign(out, flat);
  return out;
}
async function hallJSON(key) {
  const raw = await hall(key);
  return Object.values(raw).map((v) => { try { return JSON.parse(v); } catch { return null; } }).filter(Boolean);
}
async function hget(key, field) {
  const v = await L.kv(['HGET', key, field]);
  if (v == null) return null;
  try { return JSON.parse(v); } catch { return null; }
}
const hset = (key, field, obj) => L.kv(['HSET', key, field, JSON.stringify(obj)]);
async function getMeta() {
  const v = await L.kv(['GET', K.meta]);
  let m = {};
  if (v) { try { m = JSON.parse(v); } catch {} }
  return { ...DEFAULT_META, ...m };
}
const setMeta = (m) => L.kv(['SET', K.meta, JSON.stringify(m)]);

function cleanFile(f) {
  if (!f || typeof f !== 'object') return null;
  if (typeof f.url !== 'string' || !/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//.test(f.url)) return null;
  return { url: f.url, name: str(f.name, 140), ext: str(f.ext, 8).toLowerCase(), size: Number(f.size) || 0 };
}
function cleanLink(u) {
  u = str(u, 600);
  if (!u) return '';
  try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; }
}

module.exports = async (req, res) => {
  const user = L.userFrom(req);
  if (!user) return L.send(res, 401, { error: 'Please sign in again.' });
  if (!L.hasStorage()) return L.send(res, 503, { error: 'The Formal Session needs the online database.' });
  // The Presidency can act as a delegation to try the delegate side ("Viewing as").
  const asC = String((req.query && req.query.as) || '');
  const preview = user.role === 'presidency' && isCountry(asC);
  const admin = user.role === 'presidency' && !preview;
  const me = preview ? asC : user.id;
  const action = String((req.query && req.query.action) || '');
  const locked = Date.now() < OPENS_AT;

  try {
    if (req.method === 'GET' && action === 'meta') {
      const m = await getMeta();
      return L.send(res, 200, { value: { title: m.title, showHome: m.showHome, voting: Boolean(m.open), locked } });
    }
    if (locked && user.role !== 'presidency') return L.send(res, 403, { error: 'The Formal Session opens for delegations on Monday, December 7.' });

    if (req.method === 'GET') {
      const [meta, resAll, amdAll, roll, votes, recAll] = await Promise.all([
        getMeta(), hallJSON(K.res), hallJSON(K.amd), hall(K.roll), hall(K.votes), hallJSON(K.rec),
      ]);
      resAll.sort((a, b) => a.at - b.at); amdAll.sort((a, b) => a.at - b.at); recAll.sort((a, b) => a.at - b.at);
      if (admin) return L.send(res, 200, { value: { meta, resolutions: resAll, amendments: amdAll, roll, votes, records: recAll, admin: true } });
      // Delegate view: their own private items only.
      const resolutions = resAll.filter((r) => r.status !== 'returned' || r.by === me).map((r) => (r.by === me ? r : { ...r, comment: '' }));
      const amendments = amdAll.filter((a) => a.by === me);
      const records = recAll.map(({ byCountry, ...r }) => ({ ...r, mine: byCountry ? byCountry[me] || null : null }));
      const { open } = meta;
      return L.send(res, 200, { value: {
        meta: { title: meta.title, prefix: meta.prefix, threshold: meta.threshold, open },
        resolutions, amendments, roll: { [me]: roll[me] || '' }, votes: { [me]: votes[me] || '' }, records, admin: false,
      } });
    }

    if (req.method !== 'POST') return L.send(res, 405, { error: 'Use POST.' });
    const b = await L.readBody(req);

    /* ---------- draft resolutions ---------- */
    if (action === 'submitRes') {
      if (admin) return L.send(res, 403, { error: 'Draft resolutions are submitted by delegations.' });
      const title = str(b.title, 200);
      const file = cleanFile(b.file); const link = cleanLink(b.link);
      if (!title) return L.send(res, 400, { error: 'Give the draft resolution a title.' });
      if (!file && !link) return L.send(res, 400, { error: 'Attach the document or paste a link to it (it must start with https://).' });
      const pick = (v) => [...new Set((Array.isArray(v) ? v : []).filter(isCountry))];
      const sponsors = pick(b.submitters);
      const cosponsors = pick(b.cosubmitters).filter((c) => !sponsors.includes(c));
      const signatories = pick(b.signatories).filter((c) => !sponsors.includes(c) && !cosponsors.includes(c));
      if (!sponsors.length) return L.send(res, 400, { error: 'Choose at least one submitter.' });
      if (sponsors.length > 2) return L.send(res, 400, { error: 'A draft can have at most 2 submitters.' });
      if (cosponsors.length > 3) return L.send(res, 400, { error: 'A draft can have at most 3 co-submitters.' });
      const r = { id: uid(), title, sponsors, cosponsors, signatories, file, link, note: str(b.note, 600), by: me, status: 'pending', code: '', comment: '', at: Date.now() };
      await hset(K.res, r.id, r);
      return L.send(res, 200, { ok: true, value: r });
    }
    if (action === 'withdrawRes') {
      const r = await hget(K.res, str(b.id, 40));
      if (!r) return L.send(res, 404, { error: 'That draft no longer exists.' });
      if (!admin && (r.by !== me || r.status !== 'pending')) return L.send(res, 403, { error: 'You can only withdraw your own draft while it is waiting for review.' });
      await L.kv(['HDEL', K.res, r.id]);
      return L.send(res, 200, { ok: true });
    }
    if (action === 'reviewRes') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency can review drafts.' });
      const r = await hget(K.res, str(b.id, 40));
      if (!r) return L.send(res, 404, { error: 'That draft no longer exists.' });
      const d = String(b.decision || '');
      if (d === 'approve') {
        if (!r.code) { const meta = await getMeta(); const n = await L.kv(['INCR', K.counter]); r.code = meta.prefix + n; }
        r.status = 'approved';
      } else if (d === 'return') r.status = 'returned';
      else if (d === 'pending') r.status = 'pending';
      else return L.send(res, 400, { error: 'Unknown decision.' });
      r.comment = str(b.comment, 600); r.reviewedAt = Date.now();
      await hset(K.res, r.id, r);
      return L.send(res, 200, { ok: true, value: r });
    }

    /* ---------- amendments ---------- */
    if (action === 'submitAmend') {
      if (admin) return L.send(res, 403, { error: 'Amendments are submitted by delegations.' });
      const r = await hget(K.res, str(b.resId, 40));
      if (!r || r.status !== 'approved') return L.send(res, 400, { error: 'Amendments can only be made to an approved draft resolution.' });
      const kind = ['add', 'modify', 'strike'].includes(b.kind) ? b.kind : 'modify';
      const text = str(b.text, 3000);
      if (!text) return L.send(res, 400, { error: 'Write the amendment first.' });
      const a = { id: uid(), resId: r.id, resCode: r.code, resTitle: r.title, clause: str(b.clause, 40), kind, text, by: me, status: 'pending', at: Date.now() };
      await hset(K.amd, a.id, a);
      return L.send(res, 200, { ok: true, value: a });
    }
    if (action === 'withdrawAmend') {
      const a = await hget(K.amd, str(b.id, 40));
      if (!a) return L.send(res, 404, { error: 'That amendment no longer exists.' });
      if (!admin && (a.by !== me || a.status !== 'pending')) return L.send(res, 403, { error: 'You can only withdraw your own amendment while it is waiting for review.' });
      await L.kv(['HDEL', K.amd, a.id]);
      return L.send(res, 200, { ok: true });
    }
    if (action === 'reviewAmend') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency can review amendments.' });
      const a = await hget(K.amd, str(b.id, 40));
      if (!a) return L.send(res, 404, { error: 'That amendment no longer exists.' });
      const d = String(b.decision || '');
      if (!['friendly', 'unfriendly', 'disallowed', 'pending'].includes(d)) return L.send(res, 400, { error: 'Unknown decision.' });
      a.status = d; a.reviewedAt = Date.now();
      await hset(K.amd, a.id, a);
      return L.send(res, 200, { ok: true, value: a });
    }

    /* ---------- roll call ---------- */
    if (action === 'roll') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency takes the roll call.' });
      const s = String(b.status || '');
      if (!['present', 'voting', 'absent', ''].includes(s)) return L.send(res, 400, { error: 'Unknown roll call status.' });
      const ids = b.country === '*' ? ROSTER.map((c) => c.id) : [b.country].filter(isCountry);
      if (!ids.length) return L.send(res, 400, { error: 'Unknown delegation.' });
      for (const id of ids) {
        if (s) await L.kv(['HSET', K.roll, id, s]); else await L.kv(['HDEL', K.roll, id]);
      }
      return L.send(res, 200, { ok: true });
    }

    /* ---------- voting ---------- */
    if (action === 'openVote') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency opens a vote.' });
      const meta = await getMeta();
      if (meta.open) return L.send(res, 409, { error: 'Close the current vote first.' });
      let label = '';
      if (b.type === 'res') {
        const r = await hget(K.res, str(b.id, 40));
        if (!r || r.status !== 'approved') return L.send(res, 400, { error: 'Only an approved draft resolution can be put to a vote.' });
        label = r.title + (r.code ? ' (' + r.code + ')' : '');
      } else if (b.type === 'amd') {
        const a = await hget(K.amd, str(b.id, 40));
        if (!a || a.status !== 'unfriendly') return L.send(res, 400, { error: 'Only an unfriendly amendment goes to a vote.' });
        label = 'Amendment to ' + a.resTitle + (a.resCode ? ' (' + a.resCode + ')' : '') + (a.clause ? ', clause ' + a.clause : '');
      } else return L.send(res, 400, { error: 'Choose what to vote on.' });
      await L.kv(['DEL', K.votes]);
      meta.open = { type: b.type, id: str(b.id, 40), label, openedAt: Date.now() };
      await setMeta(meta);
      return L.send(res, 200, { ok: true });
    }
    if (action === 'vote') {
      if (admin) return L.send(res, 403, { error: 'Delegations vote, the Presidency does not.' });
      const meta = await getMeta();
      if (!meta.open) return L.send(res, 409, { error: 'There is no vote open right now.' });
      const status = await L.kv(['HGET', K.roll, me]);
      if (status !== 'present' && status !== 'voting') return L.send(res, 403, { error: 'The delegation is not on the roll call as present, so it cannot vote. Tell the Presidency.' });
      const c = String(b.choice || '');
      if (!['for', 'against', 'abstain'].includes(c)) return L.send(res, 400, { error: 'Pick in favour, against or abstention.' });
      if (c === 'abstain' && status === 'voting') return L.send(res, 403, { error: 'The delegation is present and voting, so it cannot abstain.' });
      await L.kv(['HSET', K.votes, me, c]);
      return L.send(res, 200, { ok: true });
    }
    if (action === 'closeVote' || action === 'cancelVote') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency closes a vote.' });
      const meta = await getMeta();
      if (!meta.open) return L.send(res, 409, { error: 'There is no vote open.' });
      if (action === 'closeVote') {
        const votes = await hall(K.votes);
        const roll = await hall(K.roll);
        const count = (c) => Object.values(votes).filter((v) => v === c).length;
        const tally = { for: count('for'), against: count('against'), abstain: count('abstain') };
        tally.notVoting = ROSTER.length - tally.for - tally.against - tally.abstain;
        const veto = P5.some((p) => votes[p] === 'against');
        const isRes = meta.open.type === 'res';
        const passed = tally.for >= meta.threshold && !(isRes && veto);
        const byCountry = {};
        for (const c of ROSTER) byCountry[c.id] = votes[c.id] || (roll[c.id] === 'present' || roll[c.id] === 'voting' ? 'did not vote' : 'absent');
        const rec = { id: uid(), type: meta.open.type, itemId: meta.open.id, label: meta.open.label, ...tally, threshold: meta.threshold, veto: isRes && veto, passed, byCountry, at: Date.now() };
        await hset(K.rec, rec.id, rec);
        const key = isRes ? K.res : K.amd;
        const item = await hget(key, meta.open.id);
        if (item) { item.status = isRes ? (passed ? 'adopted' : 'failed') : (passed ? 'adopted' : 'rejected'); await hset(key, item.id, item); }
      }
      meta.open = null;
      await setMeta(meta);
      await L.kv(['DEL', K.votes]);
      return L.send(res, 200, { ok: true });
    }

    /* ---------- settings ---------- */
    if (action === 'meta') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency changes settings.' });
      const meta = await getMeta();
      if (b.title != null) meta.title = str(b.title, 160) || DEFAULT_META.title;
      if (b.prefix != null) meta.prefix = str(b.prefix, 40) || DEFAULT_META.prefix;
      if (b.threshold != null) meta.threshold = Math.max(1, Math.min(ROSTER.length, Number(b.threshold) || DEFAULT_META.threshold));
      if (b.showHome != null) meta.showHome = Boolean(b.showHome);
      await setMeta(meta);
      return L.send(res, 200, { ok: true });
    }
    if (action === 'reset') {
      if (!admin) return L.send(res, 403, { error: 'Only the Presidency can clear the Formal Session.' });
      if (b.confirm !== 'CLEAR') return L.send(res, 400, { error: 'Confirm first.' });
      const meta = await getMeta();
      for (const k of [K.res, K.amd, K.roll, K.votes, K.rec, K.counter]) await L.kv(['DEL', k]);
      meta.open = null;
      await setMeta(meta);
      return L.send(res, 200, { ok: true });
    }

    return L.send(res, 400, { error: 'Unknown request.' });
  } catch (e) {
    return L.send(res, 500, { error: 'The server could not do that right now: ' + e.message });
  }
};
