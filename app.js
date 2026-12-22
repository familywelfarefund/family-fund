import { LANG, setLang } from './i18n.js';
import * as L from './logic.js';
import { authApi, dbApi, now, newId } from './fb.js';
import { ADMIN_EMAIL } from './firebase-config.js';
import { install } from './ext.js';
import { installPlus } from './plus.js';
import { installChat } from './chat.js';
import { installSecure } from './secure.js';
import { installPrefs } from './prefs.js';
import { installCouncil } from './council.js';
import { installFamily } from './familyhub.js';
import { installAssistant } from './assistant.js';
import { installCauses } from './causes.js';
import { installMirath } from './mirath.js';
import { installDeath } from './deathcase.js';
import { installContacts } from './contacts.js';
import { installTestData } from './testdata.js';
import { installReceived } from './received.js';
import { installFamConsent } from './famconsent.js';
import { installFamLoan } from './famloan.js';
import { installTerms } from './terms.js';
import { installNotices } from './notices.js';
import { installSysJobs } from './sysjobs.js';
import { installBackupX } from './backupx.js';
import { installAppUpdate } from './appupdate.js';
import { installFunders } from './funders.js';
import { installRules } from './rules.js';
import { installQuiz, ownToText, textToOwn } from './quiz.js';
import { installFundOps } from './fundops.js';
import { installReports } from './reports2.js';
import { installTour } from './tour.js';
import { installDesk } from './desk.js';
import { installStatement } from './statement.js';
import { installBooks } from './books.js';
import { icon, TAB_ICON_NAME, GROUP_ICON_NAME } from './icons.js';

/* ================= helpers ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { rs, num, OCC, TYPES, STATUSES } = L;
const today = L.todayISO;
const fdate = s => { const d = L.parseISO(s); return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''; };
const fdt = v => L.fmtDT(v);   // "21 Dec 2026, 17:33 PKT"
// a small round picture (or initials) for a user account or a person in the record
function avatar(o = {}, size = 36) {
  const img = o.uid ? (S.avatars[o.uid] || '') : o.personId ? (S.faces[o.personId] || (personById(o.personId)?.userUid ? S.avatars[personById(o.personId).userUid] : '') || '') : '';
  const nm = String(o.name || '').trim(), ini = nm.split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
  return img ? `<img class="av" src="${esc(img)}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">` : `<span class="av" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .4)}px">${esc(ini || '•')}</span>`;
}
const pcode = p => p ? 'P-' + p.id.slice(0, 6).toUpperCase() : '';
const hcode = h => h ? 'H-' + h.id.slice(0, 6).toUpperCase() : '';
const opt = (v, l, sel) => `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${esc(l)}</option>`;
const field = (id, label, input) => `<div><label for="${id}">${esc(label)}</label>${input}</div>`;
const inp = (id, val = '', attrs = '') => `<input id="${id}" value="${esc(val)}" ${attrs}>`;
// v9.3: a date as three lists (day, month, year): an old year is one tap away. The real value stays in a hidden input.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateSel = (id, val = '', fromYear = 1920) => {
  const [y, m, d] = String(val || '').slice(0, 10).split('-'), Y = new Date().getFullYear(), years = []; for (let k = Y; k >= fromYear; k--) years.push(k);
  const o = (v, t, cur) => `<option value="${v}"${String(v) === String(cur) && v !== '' ? ' selected' : ''}>${esc(t)}</option>`;
  return `<input type="hidden" id="${id}" value="${esc(String(val || '').slice(0, 10))}"><div class="dsel" data-for="${id}">
    <select data-p="d" aria-label="Day">${o('', 'Day')}${Array.from({ length: 31 }, (_, i) => o(String(i + 1).padStart(2, '0'), i + 1, d)).join('')}</select>
    <select data-p="m" aria-label="Month">${o('', 'Month')}${MONTHS.map((t, i) => o(String(i + 1).padStart(2, '0'), t, m)).join('')}</select>
    <select data-p="y" aria-label="Year">${o('', 'Year')}${years.map(k => o(k, k, y)).join('')}</select></div>`;
};
document.addEventListener('change', ev => {
  const s = ev.target, box = s?.closest?.('.dsel'); if (box) {
    const g = k => box.querySelector(`[data-p=${k}]`).value, y = g('y'), m = g('m'); let d = g('d');
    if (y && m && d) { const last = new Date(+y, +m, 0).getDate(); if (+d > last) { d = String(last).padStart(2, '0'); box.querySelector('[data-p=d]').value = d; } }
    const h = document.getElementById(box.dataset.for); if (h) h.value = y && m && d ? `${y}-${m}-${d}` : '';
    box.classList.remove('miss');
  }
  if (s?.classList?.contains('miss')) s.classList.remove('miss');
});
document.addEventListener('input', ev => { if (ev.target?.classList?.contains('miss')) ev.target.classList.remove('miss'); });
// marks every empty required field and says which ones; returns true when something is missing
function markMissing(list, err) {
  const miss = list.filter(([id]) => { const el = document.getElementById(id); return el && !String(el.value || '').trim(); });
  for (const [id] of miss) { const el = document.getElementById(id), box = document.querySelector(`.dsel[data-for="${id}"]`); (box || el).classList.add('miss'); }
  if (!miss.length) return false;
  const first = document.querySelector(`.dsel[data-for="${miss[0][0]}"] select`) || document.getElementById(miss[0][0]); first?.focus?.(); first?.scrollIntoView?.({ block: 'center' });
  if (err) err.textContent = `Please fill the marked fields: ${miss.map(x => x[1]).join(', ')}.`;
  return true;
}

let toastT;
function toast(msg) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 4500);
}
function friendly(e) {
  const c = e?.code || '';
  const m = {
    'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'This password is too weak. Use at least 10 characters with letters and numbers.',
    'auth/invalid-credential': 'Email / User ID or password is incorrect.',
    'auth/wrong-password': 'Email / User ID or password is incorrect.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'No internet connection. Please try again.',
    'auth/requires-recent-login': 'Please sign out and sign in again, then retry.',
    'permission-denied': 'You do not have permission for this.',
    'unavailable': 'No internet connection. Your change will be saved when you are back online.',
  };
  if (m[c]) return m[c];
  // v9.5: say what failed, so a problem can be found (the Chairman can send this line)
  try { console.error(e); } catch (x) {}
  const why = String(e?.message || e || '').replace(/\s+/g, ' ').slice(0, 160);
  return 'Something went wrong. Please try again.' + (c || why ? ` (${[c, why].filter(Boolean).join(': ')})` : '');
}
async function busy(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); } finally { if (btn) btn.disabled = false; }
}
function download(name, text, type) {
  const blob = text instanceof Blob ? text : new Blob([text], { type: type || 'text/plain' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ================= state ================= */
const S = {
  au: null, me: null, meLoaded: false, cfgRaw: null,
  users: [], households: [], persons: [], pA: [], pB: [], entries: [], entriesB: [], requests: [],
  payments: [], notes: [], notesAll: [], polls: [], votes: {}, chat: [], funds: [], pubDef: null, pubFund: null, pubFunds: null,
  unsub: [], dataUnsub: [], voteUnsub: {}, dataKey: null, route: 'signin', fixTries: 0, lastView: '',
  owner: null, ownerLoaded: false, avatars: {}, faces: {}, chatMeta: null, chatReads: {}, pubDir: null, dms: [], dmMsgs: {}, pubTiers: null, pubEvents: null, pubYearly: null, pubTree: null, pubQuiz: null, quizMine: [], quizAll: [], 
  cEntries: [], cRequests: [], cInfo: null, reqVotes: {}, reqRemarks: {}, meetAll: [], meetMine: [], meetCouncil: [], meetTrustees: [], expReqs: [], kafalat: [], kafNotes: {}, kafPledges: {}, recons: [], caseDocs: [], objections: [], apOpinions: {}, programs: [], emergencies: [], succession: null, board: [], backupInfo: null, pubFounders: null,
};
const cfg = () => L.cfgOf(S.cfgRaw);
const uid = () => S.au?.uid;
// The Chairman email only starts the fund. After that the Chairman ("owner") is whoever system/owner names:
// rights can be handed to a capable family member, or pass to the chosen heir (see Chairman's rights).
const emailAdmin = () => !!(S.au?.emailVerified && S.au.email && S.au.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
const realChair = () => !!S.au?.emailVerified && (S.owner ? S.owner.uid === S.au.uid : emailAdmin());
const superAdmin = () => !S.viewAs && realChair();
// v9.5: the Chairman can look at the app as a Trustee, Advisor, Verification Officer or Member. Preview only: nothing is saved.
const VIEW_AS = { trustee: 'Trustee', advisor: 'Advisor', verifier: 'Verification Officer', member: 'Member' };
const viewOverlay = (m, k) => ({ ...m, role: 'member', founder: k === 'trustee', voting: k === 'trustee' || k === 'advisor', lapsed: false, advisor: false, title: k === 'advisor' ? 'council' : '', titleSet: '', verifier: k === 'verifier' });
function setViewAs(k) {
  if (!realChair()) return; if (!S.viewAs) S.meReal = S.me;
  S.viewAs = k && VIEW_AS[k] ? k : null;
  S.me = S.viewAs ? viewOverlay(S.meReal, S.viewAs) : S.meReal;
  if (S.viewAs) { S.cEntries = S.entries; S.cRequests = S.requests; S.cInfo = { persons: S.persons, households: S.households, users: S.users }; }
  location.hash = ''; render();
}
for (const k of ['set', 'update', 'remove', 'setSub', 'add', 'nextReceipt', 'batch', 'commit']) { const f = dbApi[k]; if (typeof f === 'function') dbApi[k] = (...a) => S.viewAs ? Promise.reject(new Error('Preview only: nothing is saved while you look at the app as another role.')) : f(...a); }
// v9.5: acting Chairman. When the Chairman has not opened the app for actingDays (or marked himself away), the most senior
// Trustee who claims it holds the Chairman's office until he is back. The one-time clear, roles and titles stay his alone.
const chairAwayNow = () => { const s = S.chairSeen; if (!s) return false; const days = +(S.cfgRaw?.actingDays || 15); return Date.now() - L.toMs(s.at) > days * 864e5 || (+s.awayUntil || 0) > Date.now(); };
const actingNow = () => !S.viewAs && !!S.me?.acting && S.me?.role === 'admin';
const isAdmin = () => superAdmin() || (S.me?.role === 'admin' && S.me?.status === 'approved');
const isFounder = () => superAdmin() || !!S.me?.founder;
const canVote = () => superAdmin() || !!S.me?.founder || (!!S.me?.voting && !S.me?.lapsed);
const canSeeFund = () => isAdmin() || !!S.me?.founder || (!!S.me?.voting && !S.me?.lapsed) || !!S.me?.advisor;
// founders and voting-right holders: they see the whole fund (not CNIC, phone, address or receipt pictures)
const isCouncil = () => !!(S.me?.status === 'approved' && (S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor)) || superAdmin();
const roleLabel = u => !u ? '' : (S.owner?.uid && (u.uid || u.id) === S.owner.uid) || (!S.owner && u.uid === uid() && superAdmin()) ? L.CHAIR_TITLE.en : u.role === 'admin' ? 'Admin' : u.founder ? L.TRUSTEE_TITLE.en : u.title === 'council' ? L.VOTER_TITLE.en : (u.advisor || u.title === 'advisor') ? L.ADVISOR_TITLE.en : (u.voting && !u.lapsed) ? L.VOTER_TITLE.en : 'Member';
const myEntries = () => { const m = new Map(); for (const e of [...S.entries, ...S.entriesB]) m.set(e.id, e); return [...m.values()].sort(byDate); };
const allEntries = () => (isAdmin() ? S.entries : myEntries());
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no || 0) - (b.no || 0));
const userById = id => S.users.find(u => u.id === id || u.uid === id);
const personById = id => S.persons.find(p => p.id === id);
const hhById = id => S.households.find(h => h.id === id);
const myHouseholds = () => S.households.filter(h => h.ownerUid === uid());
const myPersons = () => S.persons.filter(p => p.ownerUid === uid() || p.userUid === uid());
// people whose personal fund and dues this user looks after: not adults who now have their own account
const fundPersons = () => myPersons().filter(p => !p.deathDate && !(p.userUid && p.userUid !== uid() && L.isAdultNow(p)));
const personLabel = p => p ? `${pcode(p)} ${p.fullName}${p.fatherHusbandName ? ' (' + p.fatherHusbandName + ')' : ''}` : '';
const findPerson = v => { const code = String(v || '').trim().split(' ')[0].toUpperCase(); return S.persons.find(p => pcode(p) === code) || null; };
const userName = id => { const u = userById(id); return u ? u.name : ''; };
// who can see this person's money: an adult with an own account, otherwise whoever manages the household
const fundOwnerUid = p => (p.userUid && L.isAdultNow(p) && !p.dependent ? p.userUid : (hhById(p.householdId)?.ownerUid || p.ownerUid || ''));
const personalOf = p => L.personDues(cfg(), p, allEntries()).personal;
const mergeP = () => { const m = new Map(); for (const p of [...S.pA, ...S.pB]) m.set(p.id, p); S.persons = [...m.values()]; };

// one place that writes a ledger entry with its split and receipt number (an explicit id makes a retry safe)
async function addEntry(d) {
  const c = cfg(), id = d.id || newId('entries'), { id: _skip, ...rest } = d;
  const data = { type: '', date: today(), amount: 0, note: '', uid: '', donorName: '', personId: '', personName: '', householdId: '', benefUid: '', occasion: '', requestId: '', paymentId: '', fundId: '', forMonths: [], override: false, cancelled: false, createdBy: uid(), createdAt: now(), ...rest };
  data.amount = Math.round(+data.amount || 0);
  if (c.closedUpTo && String(data.date) <= c.closedUpTo) throw new Error(`The books are closed up to ${fdate(c.closedUpTo)}. Date this entry after that; a correction goes in as a new entry dated today.`);
  data.year = +String(data.date).slice(0, 4);
  Object.assign(data, data.type === 'refund' && d.mirror ? d.mirror : L.split(c, data.type, data.amount)); delete data.mirror;
  if (data.personId) { const p = personById(data.personId); if (p) { data.benefUid = data.benefUid || fundOwnerUid(p); data.personName = data.personName || p.fullName; data.householdId = data.householdId || p.householdId; } }
  await dbApi.nextReceipt(String(data.year), 'entries', id, data);
  return id;
}

/* ================= auth & data wiring ================= */
let X = {};   // features from ext.js
function stopAll() { S.unsub.forEach(f => f()); S.unsub = []; stopData(); }
function stopData() {
  S.dataUnsub.forEach(f => f()); S.dataUnsub = []; Object.values(S.voteUnsub).forEach(f => f()); S.voteUnsub = {}; S.dataKey = null;
  Object.assign(S, { users: [], households: [], persons: [], pA: [], pB: [], entries: [], entriesB: [], requests: [], payments: [], notes: [], notesAll: [], polls: [], votes: {}, chat: [], funds: [], pubDef: null, pubFund: null, pubFunds: null, pubDonors: null,
    owner: null, ownerLoaded: false, avatars: {}, faces: {}, chatMeta: null, chatReads: {}, pubDir: null, dms: [], dmMsgs: {}, pubTiers: null, pubEvents: null, pubYearly: null, pubTree: null, pubQuiz: null, quizMine: [], quizAll: [], cEntries: [], cRequests: [], cInfo: null, reqVotes: {}, reqRemarks: {}, meetAll: [], meetMine: [], meetCouncil: [], meetTrustees: [], expReqs: [], kafalat: [], kafNotes: {}, kafPledges: {}, recons: [], board: [], backupInfo: null, pubFounders: null });
}
const fail = e => { console.error(e); if (e?.code === 'permission-denied') toast('Some data could not load: no permission.'); };

authApi.onChange(u => {
  stopAll(); S.au = u; S.me = null; S.meLoaded = false; S.owner = null; S.ownerLoaded = false;
  if (!u) { S.route = S.route === 'signup' || S.route === 'forgot' ? S.route : 'signin'; return render(); }
  if (!u.emailVerified) return render();
  S.unsub.push(dbApi.listenDoc('users', u.uid, d => { S.meReal = d; S.me = S.viewAs ? viewOverlay(d, S.viewAs) : d; S.meLoaded = true; afterProfile(); render(); }, e => { S.meLoaded = true; fail(e); render(); }));
  // who the Chairman is (readable by admins and by the chosen heir only; others simply get "no permission")
  S.unsub.push(dbApi.listenDoc('system', 'owner', d => { S.owner = d; S.ownerLoaded = true; afterProfile(); schedule(); }, () => { S.ownerLoaded = true; afterProfile(); schedule(); }));
  S.unsub.push(dbApi.listenDoc('system', 'chairSeen', d => { S.chairSeen = d; afterProfile(); schedule(); }, () => {}));
  S.unsub.push(dbApi.listenDoc('system', 'acting', d => { S.acting = d; afterProfile(); schedule(); }, () => {}));
  S.unsub.push(dbApi.listenDoc('system', 'actingOrder', d => { S.actOrder = d; schedule(); }, () => {}));
  X.onSignIn?.(u);
  render();
});

async function afterProfile() {
  if (!S.ownerLoaded || !S.me) { if (S.me && !S.ownerLoaded) return; }
  const sa = superAdmin();
  if (sa && S.me && (S.me.role !== 'admin' || S.me.status !== 'approved' || !S.me.founder || !S.me.voting || !S.me.adminInit) && S.fixTries < 3) {
    S.fixTries++;
    const patch = { role: 'admin', status: 'approved', memberType: 'founder', founder: true, voting: true, adminInit: true, updatedAt: now() };
    if (!S.me.adminInit && emailAdmin()) patch.name = 'Junaid Khan';
    try { await dbApi.update('users', uid(), patch); } catch (e) { fail(e); }
  }
  X.ownerTasks?.();
  const want = !S.me ? null : isAdmin() ? 'admin' : S.me.status === 'approved' ? 'member' : null;
  const key = want ? want + (S.me.founder ? 'F' : '') + (S.me.voting ? 'V' : '') + (S.me.advisor ? 'A' : '') + (S.me.lapsed ? 'L' : '') + (actingNow() ? 'X' : '') : null;
  if (key !== S.dataKey) startData(want, key);
}
function startData(role, key) {
  stopData(); S.dataKey = key; if (!role) return;
  const sub = (...a) => S.dataUnsub.push(dbApi.listen(...a));
  const me = uid();
  // v9.5: big collections are read in full once a week; in between only what changed (the free plan allows 50,000 reads a day)
  const dgen = (() => { try { return localStorage.getItem('dgen') || ''; } catch (e) { return ''; } })();
  const dsub = (key, coll, eq, fields, set, o = {}) => S.dataUnsub.push(dbApi.listenDelta ? dbApi.listenDelta(me + ':' + key, coll, eq, fields, set, fail, { gen: dgen, ...o }) : dbApi.listen(coll, eq?.[0] || null, eq?.[1] || null, set, fail));
  S.dataUnsub.push(dbApi.listenDoc('config', 'main', d => { S.cfgRaw = d; L.setTimeMode(cfg().timeMode); schedule(); }, fail));
  sub('specialFunds', null, null, d => { S.funds = d; schedule(); }, fail);
  sub('polls', null, null, d => { S.polls = d; X.watchVotes?.(); schedule(); }, fail);
  // v9.5: the last 30 messages until the chat is opened (then 150), so opening the app reads little
  { let cu = null, n = 0; const go = k => { if (k <= n) return; n = k; const old = cu; cu = dbApi.listenLast('chat', k, d => { S.chat = d.slice().reverse().filter(L.chatFresh); schedule(); }, fail); if (old) old(); };
    go(S.chatWant || 30); S.wantChat = () => { S.chatWant = 150; go(150); }; S.dataUnsub.push(() => { if (cu) cu(); cu = null; }); }
  const quiet = () => {};
  S.dataUnsub.push(dbApi.listenDoc('chatMeta', 'main', d => { S.chatMeta = d; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('chatMeta', 'mute', d => { S.chatMute = d; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('chatMeta', 'reads', d => { S.chatReads = d || {}; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'directory', d => { S.pubDir = d; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'released', d => { S.pubRel = d; schedule(); }, quiet));
  if (role !== 'admin' && (S.me?.founder || S.me?.advisor || (S.me?.voting && !S.me?.lapsed))) S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'health', d => { S.pubHealth = d; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'contacts', d => { S.pubContacts = d; schedule(); }, quiet));
  S.dataUnsub.push(dbApi.listenDoc('config', 'testMode', d => {
    S.testMode = d;
    const g = [d?.on ? 1 : 0, L.toMs(d?.at) || 0, L.toMs(d?.clearedAt) || 0, d?.clearing ? 1 : 0].join('|'); let old = '';
    try { old = localStorage.getItem('dgen') || ''; localStorage.setItem('dgen', g); } catch (e) {}
    if (old && old !== g) { dbApi.resetDelta?.(); S.dataKey = null; setTimeout(() => afterProfile(), 0); }
    schedule(); }, quiet));
  if (role === 'admin') S.dataUnsub.push(dbApi.listenDoc('system', 'launch', d => { S.launch = d; schedule(); }, quiet));
  if (dbApi.listenArr) S.dataUnsub.push(dbApi.listenArr('dms', 'members', me, d => { S.dms = d; schedule(); }, quiet));
  sub('avatars', null, null, d => { S.avatars = Object.fromEntries(d.map(x => [x.id, x.img])); schedule(); }, quiet);
  sub('board', null, null, d => { S.board = d; schedule(); }, quiet);
  // meetings: everyone's, mine (private), and the council's / Trustees' when allowed
  sub('meetings', 'aud', 'all', d => { S.meetAll = d; schedule(); }, quiet);
  if (dbApi.listenArr) S.dataUnsub.push(dbApi.listenArr('meetings', 'invitees', me, d => { S.meetMine = d; schedule(); }, quiet));
  if (role === 'admin' || S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor) { sub('meetings', 'aud', 'council', d => { S.meetCouncil = d; schedule(); }, quiet); sub('expenseRequests', null, null, d => { S.expReqs = d; schedule(); }, quiet); sub('kafalat', null, null, d => { S.kafalat = d; X.watchKafalat?.(); schedule(); }, quiet); sub('objections', null, null, d => { S.objections = d; X.watchAppeals?.(); schedule(); }, quiet); sub('programs', null, null, d => { S.programs = d; schedule(); }, quiet); sub('emergencies', null, null, d => { S.emergencies = d; schedule(); }, quiet); sub('caseDocs', null, null, d => { S.caseDocs = d; schedule(); }, quiet); }
  // v9.3: contact details published by the Chairman's app (Trustees: every member; verification officers: cases being verified)
  if (role !== 'admin' && S.me?.founder) S.dataUnsub.push(dbApi.listenDoc('contactInfo', 'trustees', d => { S.contacts = d; schedule(); }, quiet));
  if (role !== 'admin' && (S.me?.founder || S.me?.verifier)) S.dataUnsub.push(dbApi.listenDoc('contactInfo', 'verify', d => { S.vContacts = d; schedule(); }, quiet));
  if (S.me?.verifier && !(role === 'admin' || S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor)) { sub('requests', null, null, d => { S.cRequests = d; schedule(); }, quiet); sub('caseDocs', null, null, d => { S.caseDocs = d; schedule(); }, quiet); }
  if (!(role === 'admin' || S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor)) { sub('objections', 'uid', me, d => { S.objections = d; X.watchAppeals?.(); schedule(); }, quiet); if (!S.me?.verifier) sub('caseDocs', 'uid', me, d => { S.caseDocs = d; schedule(); }, quiet); sub('programs', 'uid', me, d => { S.progOwn = d; S.programs = [...d, ...(S.progGuar || []).filter(x => !d.some(y => y.id === x.id))]; schedule(); }, quiet); sub('programs', 'guarantorUid', me, d => { S.progGuar = d; S.programs = [...(S.progOwn || []), ...d.filter(x => !(S.progOwn || []).some(y => y.id === x.id))]; schedule(); }, quiet); }
  // the succession record (who confirmed the Chairman's death); it never names the successor
  S.dataUnsub.push(dbApi.listenDoc('system', 'succession', d => { S.succession = d; schedule(); }, quiet));
  if (role === 'admin' || S.me?.founder) sub('meetings', 'aud', 'trustees', d => { S.meetTrustees = d; schedule(); }, quiet);
  if (role === 'admin') sub('reconciliations', null, null, d => { S.recons = d; schedule(); }, quiet);
  sub('audits', null, null, d => { S.audits = d; schedule(); }, quiet);
  if (role === 'admin') sub('notices', null, null, d => { S.notices = d; schedule(); }, quiet); else sub('notices', 'uid', me, d => { S.notices = d; schedule(); }, quiet);
  if (role === 'admin') sub('famConsents', null, null, d => { S.famConsents = d; schedule(); }, quiet); else sub('famConsents', 'uid', me, d => { S.famConsents = d; schedule(); }, quiet);
  if (role === 'admin' || S.me?.founder) { sub('deathCases', null, null, d => { S.deaths = d; schedule(); }, quiet); sub('deathConfirms', null, null, d => { S.deathConf = d; schedule(); }, quiet); sub('deathObjections', null, null, d => { S.deathObj = d; schedule(); }, quiet); }
  else { S.dataUnsub.push(dbApi.listenArr('deathCases', 'heirUids', me, d => { S.deaths = d; schedule(); }, quiet)); sub('deathObjections', 'uid', me, d => { S.deathObj = d; schedule(); }, quiet); }
  if (role === 'admin') sub('linkRequests', null, null, d => { S.linkReqs = d; schedule(); }, quiet); else sub('linkRequests', 'uid', me, d => { S.myLinkReqs = d; schedule(); }, quiet);
  if (role === 'admin' || S.me?.founder) sub('transfers', null, null, d => { S.transfers = d; schedule(); }, quiet);
  if (role === 'admin' || S.me?.founder) sub('closings', null, null, d => { S.closings = d; schedule(); }, quiet);
  if (role === 'admin' || S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor) sub('proposals', null, null, d => { S.proposals = d; X.watchProposals?.(); schedule(); }, quiet);
  // v9.4: the Chairman's app loads this month's and last month's quiz tries only (a daily quiz makes many)
  if (role === 'admin') { const d0 = new Date(), ymA = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}`, d1 = new Date(d0.getFullYear(), d0.getMonth() - 1, 1), ymB = `${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, '0')}`, qz = { a: [], b: [] }, setQ = () => { S.quizAll = [...qz.a, ...qz.b]; S.quizMine = S.quizAll.filter(a => a.uid === me); schedule(); };
    dsub('quiz', 'quizAnswers', null, ['at'], d => { qz.a = d.filter(x => x.ym === ymA); qz.b = d.filter(x => x.ym === ymB); setQ(); }, { since: d1.getTime() - 864e5, margin: 30 * 60e3 }); }
  else sub('quizAnswers', 'uid', me, d => { S.quizMine = d; schedule(); }, quiet);
  for (const [k, id] of [['pubTiers', 'tiers'], ['pubEvents', 'events'], ['pubYearly', 'yearly'], ['pubTree', 'tree'], ['pubFounders', 'founders'], ['pubQuiz', 'quiz'], ['pubMonthly', 'monthly'], ['pubNews', 'autonews']]) S.dataUnsub.push(dbApi.listenDoc('publicInfo', id, d => { S[k] = d; schedule(); }, quiet));
  if (role === 'admin' || S.me?.founder || (S.me?.voting && !S.me?.lapsed) || S.me?.advisor) {
    // Trustees and Advisors: the whole ledger and every request (read only), plus the family summary the Chairman app publishes
    if (role !== 'admin') {
      dsub('cEntries', 'entries', null, ['createdAt', 'cancelledAt'], d => { S.cEntries = d.sort(byDate); schedule(); });
      sub('requests', null, null, d => { S.cRequests = d; X.watchReqVotes?.(); schedule(); }, fail);
      S.dataUnsub.push(dbApi.listenDoc('councilInfo', 'main', d => { S.cInfo = d; schedule(); }, quiet));
    }
  }
  if (role === 'admin') {
    sub('users', null, null, d => { S.users = d.map(x => ({ ...x, uid: x.uid || x.id })); schedule(); }, fail);
    sub('households', null, null, d => { S.households = d; schedule(); }, fail);
    sub('persons', null, null, d => { S.persons = d; schedule(); }, fail);
    dsub('entries', 'entries', null, ['createdAt', 'cancelledAt'], d => { S.entries = d.sort(byDate); schedule(); });
    sub('requests', null, null, d => { S.requests = d; X.watchReqVotes?.(); schedule(); }, fail);
    dsub('payments', 'payments', null, ['updatedAt'], d => { S.payments = d; schedule(); });
    dsub('notes', 'notifications', null, ['createdAt'], d => { S.notes = d; schedule(); });
    sub('faces', null, null, d => { S.faces = Object.fromEntries(d.map(x => [x.id, x.img])); schedule(); }, quiet);
    S.dataUnsub.push(dbApi.listenDoc('system', 'backup', d => { S.backupInfo = d; schedule(); }, quiet));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'defaulters', d => { S.pubDef = d; schedule(); }, fail));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'fund', d => { S.pubFund = d; schedule(); }, fail));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'funds', d => { S.pubFunds = d; schedule(); }, fail));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'donors', d => { S.pubDonors = d; schedule(); }, fail));
  } else {
    sub('households', 'ownerUid', me, d => { S.households = d; schedule(); }, fail);
    sub('persons', 'ownerUid', me, d => { S.pA = d; mergeP(); schedule(); }, fail);
    sub('persons', 'userUid', me, d => { S.pB = d; mergeP(); schedule(); }, fail);
    sub('entries', 'uid', me, d => { S.entries = d; schedule(); }, fail);
    sub('entries', 'benefUid', me, d => { S.entriesB = d; schedule(); }, fail);
    sub('requests', 'uid', me, d => { S.requests = d; schedule(); }, fail);
    sub('payments', 'uid', me, d => { S.payments = d; schedule(); }, fail);
    sub('notifications', 'to', me, d => { S.notes = d; schedule(); }, fail);
    dsub('notesAll', 'notifications', ['to', 'all'], ['createdAt'], d => { S.notesAll = d; schedule(); });
    if (S.me?.founder || S.me?.voting || S.me?.status === 'approved') sub('faces', null, null, d => { S.faces = Object.fromEntries(d.map(x => [x.id, x.img])); schedule(); }, quiet);
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'defaulters', d => { S.pubDef = d; schedule(); }, fail));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'funds', d => { S.pubFunds = d; schedule(); }, fail));
    S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'donors', d => { S.pubDonors = d; schedule(); }, fail));
    if (canSeeFund()) S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'fund', d => { S.pubFund = d; schedule(); }, fail));
  }
}

/* ================= render ================= */
let rq = 0; const schedule = () => { if (S.clearing) return; if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); X.afterData?.(); }); };
addEventListener('hashchange', () => { S.dirtyView = null; document.body.classList.remove('navopen'); render(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('navopen')) document.body.classList.remove('navopen'); });
const ADMIN_TABS = () => [['dashboard', 'Home'], ['desk', 'My Desk'], ['payments', 'Payments'], ['allrequests', 'Withdrawals'], ['ledger', 'Ledger'], ['received', 'Money received'], ['books', 'Books & audit'], ['invoices', 'Invoices'], ['statement', 'Statements'], ['verifytx', 'Verify transaction'], ['familyfunds', 'Family funds'], ['dues', 'Dues'], ['families', 'Families'], ['users', 'Users'], ['transfers', 'Account transfers'], ['polls', 'Polls & Funds'], ['qurbani', 'Qurbani'], ['chat', 'Chat'], ['board', 'Family news'], ['quiz', 'Daily quiz'], ['meet', 'Meetings'], ['expenses', 'Gifts & expenses'], ['reconcile', 'Reconciliation'], ['kafalat', 'Kafalat'], ['programs', 'Loans & scholarships'], ['appeals', 'Appeals'], ['founders', 'Trustees & Advisors'], ['alerts', 'Alerts'], ['reports', 'Reports'], ['rules', 'Rules'], ['terms', 'Terms & Conditions'], ['notices', 'Notices'], ['settings', 'Fund settings'], ['backup', 'Backup'], ['security', 'Security'], ...(superAdmin() ? [['rights', 'Chairman\'s rights']] : []), '|', ['council', 'Fund overview'], ['home', 'My account'], ['pay', 'Pay'], ['family', 'My family'], ['requests', 'Withdraw'], ['prefs', 'Settings']];
const memberTabs = () => [['home', 'Home'], ...(X.hasDesk?.() ? [['desk', 'My Desk']] : []), ...(isCouncil() ? [['council', 'Fund overview']] : []), ['pay', 'Pay'], ['invoices', 'My invoices'], ['statement', 'My statement'], ['verifytx', 'Verify transaction'], ['family', 'My family'], ['requests', 'Withdraw'], ['chat', 'Chat'], ['board', 'Family news'], ['quiz', 'Daily quiz'], ['meet', 'Meetings'], ...(isCouncil() ? [['kafalat', 'Kafalat'], ['expenses', 'Gifts & expenses']] : []), ['founders', 'Trustees & Advisors'], ...(S.me?.founder ? [['contacts', 'Member records']] : []), ['alerts', 'Alerts'], ['polls', 'Polls & Funds'], ['qurbani', 'Qurbani'], ['programs', 'Loans & scholarships'], ['appeals', 'Appeals'], ...(!isCouncil() ? [['fund', 'Fund report']] : []), ...(X.heirCanClaim?.() ? [['rights', 'Chairman\'s rights']] : []), ['rules', 'Rules'], ['terms', 'Terms & Conditions'], ['notices', 'Notices'], ['prefs', 'Settings']];

// The main head tabs; every section sits in a drop-down under one of them.
const NAV_GROUPS = (admin, council, founder) => admin ? [
  // v9.4 the Chairman: Home (his own account too), his desk, the money and books, the people, and Control
  ['home', 'Home', '🏡', ['dashboard', 'alerts', 'home', 'requests', 'pay', 'family']],
  ['desk', 'My Desk', '', ['desk', 'allrequests', 'payments', 'programs', 'kafalat', 'expenses', 'appeals', 'meet', 'polls']],
  ['money', 'Money', '💰', ['books', 'received', 'ledger', 'invoices', 'dues', 'familyfunds', 'statement', 'reconcile', 'reports', 'verifytx', 'qurbani']],
  ['family', 'People', '👪', ['families', 'users', 'founders', 'chat', 'board', 'quiz']],
  ['admin', 'Control', '⚙️', ['settings', 'transfers', 'council', 'rules', 'terms', 'notices', 'backup', 'security', 'rights', 'prefs']]
] : X.hasDesk?.() ? [
  // officials: My Desk holds all their work
  ['home', 'Home', '🏡', ['home', 'alerts']],
  ['desk', 'My Desk', '', ['desk', 'council', 'kafalat', 'expenses', 'meet', 'polls']],
  ['money', 'Money', '💰', ['pay', 'invoices', 'statement', 'verifytx', 'qurbani', 'fund']],
  ['help', 'Withdraw', '🤝', ['requests', 'programs', 'appeals']],
  ['family', 'Family', '👪', ['family', 'contacts', 'chat', 'board', 'quiz', 'founders']],
  ['more', 'More', '⚙️', ['notices', 'rules', 'terms', 'prefs', 'rights']]
] : [
  // members: what they do most, in plain words
  ['home', 'Home', '🏡', ['home', 'alerts']],
  ['money', 'Money', '💰', ['pay', 'invoices', 'statement', 'verifytx', 'qurbani', 'fund']],
  ['help', 'Withdraw', '🤝', ['requests', 'programs', 'appeals']],
  ['family', 'Family', '👪', ['family', 'chat', 'board', 'polls', 'meet', 'quiz', 'founders']],
  ['more', 'More', '⚙️', ['notices', 'rules', 'terms', 'prefs', 'rights']]
];
function closeGroups(except) { for (const g of document.querySelectorAll('nav.tabs .grp.open')) if (g !== except) { g.classList.remove('open'); g.querySelector('.gh')?.setAttribute('aria-expanded', 'false'); } }
addEventListener('click', e => { if (!e.target.closest?.('nav.tabs .grp')) closeGroups(); });
// Small picture for each section, so the menu is easy to scan.
const TAB_ICON = { verify: '🔎', programs: '🎓', appeals: '⚖️', quiz: '🧠', meet: '📹', expenses: '🎁', reconcile: '🧮', kafalat: '🤲', dashboard: '📊', payments: '💳', allrequests: '🤝', ledger: '📒', familyfunds: '👪', dues: '⏰', families: '🏠', users: '👤', polls: '🗳️', qurbani: '🐂', chat: '💬', board: '📰', founders: '⭐', alerts: '🔔', reports: '📈', rules: '📜', terms: '📄', notices: '📨', settings: '⚙️', backup: '💾', security: '🛡️', rights: '🔑', council: '🏛️', home: '🏡', pay: '💵', family: '👨‍👩‍👧', requests: '🤝', prefs: '🔧', fund: '📈' };
// Bring the open section into view in the tab bar (sideways on a phone, up and down in the side menu on a computer).
function showTab(a) {
  const nav = a.closest('nav.tabs'); if (!nav) return;
  // v9.4: on a sideways bar the section sits in its group's drop-down, so keep the group button in view (not the hidden link)
  if (nav.scrollWidth > nav.clientWidth + 2) { const g = a.closest('.grp') || a, r = g.getBoundingClientRect(), n = nav.getBoundingClientRect(); if (!r.width) return; if (r.left < n.left + 8 || r.right > n.right - 8) nav.scrollLeft += (r.left + r.width / 2) - (n.left + n.width / 2); }
  if (nav.scrollHeight > nav.clientHeight + 2) { const r = a.getBoundingClientRect(), n = nav.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += (r.top + r.height / 2) - (n.top + n.height / 2); }
}
// A mouse wheel over the tab bar scrolls it sideways (on a computer the bar would not move otherwise).
addEventListener('wheel', e => {
  const nav = e.target.closest?.('nav.tabs'); if (!nav || nav.scrollWidth <= nav.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault(); nav.scrollLeft += (getComputedStyle(nav).direction === 'rtl' ? -1 : 1) * e.deltaY;
}, { passive: false });
// v9.3: the announcement bar stays on top while scrolling (under the top bar)
const syncBars = () => { const t = document.querySelector('header.top'), k = document.getElementById('ticker'), st = document.documentElement.style; st.setProperty('--topH', (t ? t.offsetHeight : 0) + 'px'); st.setProperty('--tkH', (k && !k.hidden ? k.offsetHeight : 0) + 'px'); };
setInterval(syncBars, 800); addEventListener('resize', syncBars);
function render() {
  const app = $('#app');
  if (S.dirtyView && S.dirtyView === location.hash.slice(1) && $('#main') && !PATCH[S.dirtyView]) return;
  if (GAPP) return app.innerHTML = gappScreen();
  if (!S.au) return app.innerHTML = authScreen();
  if (!S.au.emailVerified) return app.innerHTML = verifyScreen();
  if (!S.meLoaded) return app.innerHTML = `<div class="auth"><p class="mute">Loading your account…</p></div>`;
  if (!S.me) return app.innerHTML = completeProfileScreen();
  if (!isAdmin() && S.me.status === 'pending') return app.innerHTML = waitScreen('Your account is waiting for approval', 'The fund admin will review your registration. You will be able to use the app as soon as it is approved.');
  if (!isAdmin() && S.me.status === 'blocked') return app.innerHTML = waitScreen('Your account is blocked', 'Please contact the fund admin.');
  const tabs = isAdmin() ? ADMIN_TABS() : memberTabs();
  const keys = tabs.filter(t => t !== '|').map(t => t[0]);
  let v = location.hash.slice(1); if (v === 'profile') v = 'prefs'; if (!keys.includes(v)) v = keys.includes(isAdmin() ? 'dashboard' : 'home') ? (isAdmin() ? 'dashboard' : 'home') : keys[0];   // everyone lands on their own dashboard, with the balance first
  if (PATCH[v] && S.lastView === v && $('#main')) { PATCH[v](); return; }     // e.g. chat: update the list only
  const prevView = S.lastView; S.lastView = v;
  document.documentElement.dataset.role = isAdmin() ? 'chair' : S.me?.founder ? 'founder' : isCouncil() ? 'ameen' : 'member';
  const c = cfg();
  document.title = c.fundName;
  const focusId = document.activeElement?.id, selStart = document.activeElement?.selectionStart;
  const nAlerts = X.alertCount ? X.alertCount() : 0, nDesk = X.deskCount ? X.deskCount() : 0, ICON = icon;
  const tickerEl = '<div class="ticker" id="ticker" role="region" aria-label="Announcements" hidden></div>';
  const header = `<header class="top"><button type="button" class="menu" data-act="navMenu" aria-label="All sections">${icon('menu', 22)}</button><img src="logo.svg" alt="" width="30" height="30" style="border-radius:8px"><span class="nm">${esc(c.fundName)}</span><a href="#prefs" class="me" aria-label="Settings">${avatar({ uid: uid(), name: S.me.name }, 30)}<span class="sm">${esc(S.me.name || '')} · ${esc(roleLabel(S.me))}</span></a><button type="button" class="lng" data-act="lang" aria-label="${LANG === 'ur' ? 'English' : 'اردو'}">${LANG === 'ur' ? 'EN' : 'اردو'}</button></header>`;
  const tabLabel = Object.fromEntries(tabs.filter(t => t !== '|').map(t => [t[0], t[1]]));
  const link = k => `<a href="#${k}" data-tab="${k}"><span class="ti" aria-hidden="true">${icon(TAB_ICON_NAME[k] || 'file', 18)}</span><span class="tl">${tabLabel[k]}</span>${k === 'alerts' && nAlerts ? ` <b class="dot">${nAlerts}</b>` : ''}${k === 'desk' && nDesk ? ` <b class="dot">${nDesk}</b>` : ''}</a>`;
  const used = new Set(), groups = NAV_GROUPS(isAdmin(), isCouncil(), !!S.me?.founder).map(([g, label, icon, ks]) => { const list = ks.filter(k => tabLabel[k] && !used.has(k) && (k !== 'rights' || X.rightsNeeded?.() !== false)); list.forEach(k => used.add(k)); return [g, label, icon, list]; });
  const rest = keys.filter(k => !used.has(k)); if (rest.length) groups[groups.length - 1][3].push(...rest);
  const navHtml = `<nav class="tabs" aria-label="Sections">${groups.filter(g => g[3].length).map(([g, label, icon, list]) => `<div class="grp${list.length === 1 ? ' single' : ''}" data-g="${g}"><button type="button" class="gh" data-act="navGroup" aria-expanded="false" aria-haspopup="true"><span class="ti" aria-hidden="true">${ICON(GROUP_ICON_NAME[g] || 'more', 18)}</span><span class="tl">${label}</span>${g === 'home' && nAlerts ? ` <b class="dot">${nAlerts}</b>` : ''}${g === 'desk' && nDesk ? ` <b class="dot">${nDesk}</b>` : ''}<span class="car" aria-hidden="true">${ICON('chevron', 14)}</span></button><div class="dd">${list.map(link).join('')}</div></div>`).join('')}</nav>`;
  const quick = isAdmin() ? ['dashboard', 'desk', 'payments', 'chat'] : X.hasDesk?.() ? ['home', 'desk', 'pay', 'chat'] : ['home', 'pay', 'requests', 'chat'];
  const tabName = k => (tabs.find(t => t !== '|' && t[0] === k) || [k, k])[1];
  const bbar = `<nav class="bbar" aria-label="Quick">${quick.filter(k => keys.includes(k)).map(k => `<a href="#${k}" data-tab="${k}"><span class="ti" aria-hidden="true">${icon(TAB_ICON_NAME[k] || 'file', 22)}</span><span>${tabName(k)}</span>${k === 'desk' && nDesk ? `<b class="dot">${nDesk}</b>` : ''}</a>`).join('')}<button type="button" data-act="navMenu" aria-label="All sections"><span class="ti" aria-hidden="true">${icon('menu', 22)}</span><span>More</span>${nAlerts ? `<b class="dot">${nAlerts}</b>` : ''}</button></nav><div class="scrim" data-act="navClose"></div>`;
  const shell = header + navHtml + bbar;
  // Keep the header and the tab bar as they are when nothing in them changed: switching tabs then only redraws
  // the page itself, which is much faster and keeps the tab bar where the user scrolled it.
  if (S.shell !== shell || !$('#main') || !$('nav.tabs')) {
    const nav0 = $('nav.tabs'), sx = nav0?.scrollLeft || 0, sy = nav0?.scrollTop || 0;
    app.innerHTML = header + tickerEl + navHtml + '<main id="main"></main>' + bbar;
    S.shell = shell;
    const nav1 = $('nav.tabs'); if (nav1) { nav1.scrollLeft = sx; nav1.scrollTop = sy; }
  }
  // v9.4: a row of tabs or chips that the user scrolled sideways keeps its place when the page redraws (no jump back)
  const m0 = $('#main'), sameView = S.lastRendered === v, keepX = [];
  if (m0 && sameView) { const all = m0.querySelectorAll('*'); for (let i = 0; i < all.length; i++) if (all[i].scrollLeft > 0 || all[i].scrollTop > 0 && all[i] !== m0 && getComputedStyle(all[i]).overflowY !== 'visible') keepX.push([i, all[i].className, all[i].scrollLeft, all[i].scrollTop]); }
  const wy = window.scrollY;
  m0.innerHTML = (VIEWS[v] || VIEWS.home)();
  if (keepX.length) { const all = m0.querySelectorAll('*'); for (const [i, cls, x, y] of keepX) { const el = all[i]; if (el && el.className === cls) { el.scrollLeft = x; el.scrollTop = y; } } }
  if (sameView && Math.abs(window.scrollY - wy) > 2) window.scrollTo(0, wy);
  S.lastRendered = v;
  for (const a of document.querySelectorAll('nav.tabs a[data-tab],nav.bbar a[data-tab]')) { if (a.dataset.tab === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const nChat = X.chatUnread ? X.chatUnread() : 0;
  for (const el of document.querySelectorAll('nav.tabs a[data-tab="chat"],nav.bbar a[data-tab="chat"]')) { let b = el.querySelector('.cdot'); if (nChat && v !== 'chat') { if (!b) { b = document.createElement('b'); b.className = 'dot cdot'; el.append(b); } b.textContent = nChat; } else b?.remove(); }
  for (const g of document.querySelectorAll('nav.tabs .grp')) g.classList.toggle('cur', !!g.querySelector(`a[data-tab="${v}"]`));
  if (prevView !== v) { closeGroups(); if (document.activeElement?.closest?.('nav.tabs')) document.activeElement.blur(); const a = $(`nav.tabs a[data-tab="${v}"]`); if (a) showTab(a); if (prevView) try { window.scrollTo(0, 0); } catch (e) {} }
  if (focusId && $('#' + focusId)) { const el = $('#' + focusId); el.focus(); try { if (selStart != null) el.setSelectionRange(selStart, selStart); } catch (e) {} }
  AFTER[v]?.();
  X.afterRender?.(v);
  { let b = document.getElementById('viewStrip');
    if (S.viewAs) { if (!b) { b = document.createElement('div'); b.id = 'viewStrip'; b.className = 'viewstrip'; document.body.prepend(b); } b.innerHTML = `👁 <span>Viewing as</span> <b>${esc(VIEW_AS[S.viewAs])}</b>: <span>preview only, nothing is saved.</span> <button type="button" class="sm" data-act="viewAs" data-k="">Back to Chairman</button>`; }
    else if (b) b.remove(); }
}


/* ================= auth screens ================= */
const brand = () => `<div class="brand"><img src="logo.svg" alt="" width="64" height="64"><div><h2>Family Welfare Fund</h2><div class="mute sm">Help for our family, built to last for generations</div></div></div>`;
const statusSel = (id, sel) => `<select id="${id}">${opt('', '— choose —', sel)}${Object.entries(STATUSES).map(([k, v]) => opt(k, v, sel)).join('')}</select>`;
const MAR_LABEL = { Widowed: 'Widow / Widower', Divorced: 'Divorced' };
const maritalSel = (id, sel) => `<select id="${id}">${opt('', '— choose —', sel)}${L.MARITAL.map(m => opt(m, MAR_LABEL[m] || m, sel)).join('')}</select>`;
const ss = k => sessionStorage.getItem(k) || '';
function authScreen() {
  if (S.route === 'signup') return `<div class="auth">${brand()}<form class="card" data-form="signup"><h3 style="margin-bottom:12px">Create your account</h3><div class="fs">
    ${field('suName', 'Full name', inp('suName', '', 'autocomplete="name" required'))}
    ${field('suUid', 'User ID (3–20 letters, numbers, _ or .)', inp('suUid', '', 'autocomplete="username" autocapitalize="none" required data-uidcheck'))}<div class="sm" id="suUidMsg" aria-live="polite" style="margin-top:-6px"></div>
    ${field('suEmail', 'Email', inp('suEmail', '', 'type="email" autocomplete="email" required'))}
    ${field('suPhone', 'Mobile number', inp('suPhone', '', 'type="tel" autocomplete="tel" placeholder="03xx-xxxxxxx"'))}
    ${field('suCnic', 'CNIC number', inp('suCnic', '', 'inputmode="numeric" placeholder="xxxxx-xxxxxxx-x" data-cnic'))}
    ${field('suStatus', 'What do you do?', statusSel('suStatus', ''))}
    ${field('suDesig', 'Designation / work (optional)', inp('suDesig', '', 'placeholder="e.g. Teacher, Shop owner"'))}
    ${field('suMarital', 'Marital status', maritalSel('suMarital', ''))}
    ${field('suPass', 'Password (at least 10 characters, letters and numbers)', inp('suPass', '', 'type="password" autocomplete="new-password" required data-pwmeter'))}<div class="pwm" id="suPassMeter" aria-live="polite"></div>
    ${field('suPass2', 'Confirm password', inp('suPass2', '', 'type="password" autocomplete="new-password" required'))}
    </div><p class="err" id="suErr"></p><button class="pri" style="width:100%">Create account</button>
    <div class="orline"><span>or</span></div><button type="button" class="gbtn" data-act="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> <span>Sign up with Google (Gmail)</span></button>
    <p class="sm" style="margin-bottom:0">Already registered? <a href="#" data-route="signin">Sign in</a></p></form></div>`;
  if (S.route === 'forgot') return `<div class="auth">${brand()}<form class="card" data-form="forgot"><h3>Reset your password</h3><p class="sm mute">Enter your email or User ID. We will send you a link to choose a new password.</p>
    ${field('fgEmail', 'Email or User ID', inp('fgEmail', '', 'autocomplete="username" autocapitalize="none" required'))}<p class="err" id="fgErr"></p>
    <button class="pri" style="width:100%">Send reset link</button><p class="sm" style="margin-bottom:0"><a href="#" data-route="signin">Back to sign in</a></p></form></div>`;
  return `<div class="auth">${brand()}<form class="card" data-form="signin"><h3 style="margin-bottom:12px">Sign in</h3>
    ${field('siEmail', 'Email or User ID', inp('siEmail', '', 'autocomplete="username" autocapitalize="none" required'))}
    <div style="margin-top:12px">${field('siPass', 'Password', inp('siPass', '', 'type="password" autocomplete="current-password" required'))}</div>
    <p class="err" id="siErr"></p><button class="pri" style="width:100%">Sign in</button>
    <div class="orline"><span>or</span></div><button type="button" class="gbtn" data-act="google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> <span>Continue with Google (Gmail)</span></button>
    <div class="row sm" style="justify-content:space-between;margin-top:14px"><a href="#" data-route="forgot">Forgot password?</a><a href="#" data-route="signup">Create account</a></div></form><p class="sm" style="text-align:center"><a href="get-app.html">📲 Get the app for Android or iPhone</a></p></div>`;
}
function verifyScreen() {
  return `<div class="auth">${brand()}<div class="card"><h3>Verify your email</h3><p class="sm">We sent a verification link to <b>${esc(S.au.email)}</b>. Open it (check spam too), then press the button below.</p>
  <p class="err" id="vErr"></p><div class="grid"><button class="pri" data-act="verified">I have verified</button><button data-act="resend">Send the link again</button><button data-act="signout">Sign out</button></div></div></div>`;
}
function completeProfileScreen() {
  return `<div class="auth">${brand()}<form class="card" data-form="profile"><h3>Complete your registration</h3><p class="sm mute">Signed in as ${esc(S.au.email)}</p><div class="fs">
    ${field('cpName', 'Full name', inp('cpName', superAdmin() ? 'Junaid Khan' : (ss('suName') || S.au.displayName || ''), 'required'))}
    ${field('cpUid', 'User ID (3–20 letters, numbers, _ or .)', inp('cpUid', ss('suUid'), 'autocapitalize="none" required data-uidcheck'))}<div class="sm" id="cpUidMsg" aria-live="polite" style="margin-top:-6px"></div>
    ${field('cpPhone', 'Mobile number', inp('cpPhone', ss('suPhone'), 'type="tel"'))}
    ${field('cpCnic', 'CNIC number', inp('cpCnic', ss('suCnic'), 'inputmode="numeric" placeholder="xxxxx-xxxxxxx-x" data-cnic'))}
    ${field('cpStatus', 'What do you do?', statusSel('cpStatus', ss('suStatus')))}
    ${field('cpDesig', 'Designation / work (optional)', inp('cpDesig', ss('suDesig')))}
    ${field('cpMarital', 'Marital status', maritalSel('cpMarital', ss('suMarital')))}
    </div><p class="err" id="cpErr"></p><button class="pri" style="width:100%">Submit for approval</button><p class="sm"><a href="#" data-act="signout">Sign out</a></p></form></div>`;
}
const waitScreen = (t, p) => `<div class="auth">${brand()}<div class="card"><h3>${esc(t)}</h3><p class="sm">${esc(p)}</p><button data-act="signout">Sign out</button></div></div>`;

async function doSignup(f) {
  const err = $('#suErr'); err.textContent = '';
  const name = $('#suName').value.trim(), uidv = $('#suUid').value.trim().toLowerCase(), email = $('#suEmail').value.trim(), phone = $('#suPhone').value.trim(), cnic = L.formatCnic($('#suCnic').value), p1 = $('#suPass').value, p2 = $('#suPass2').value;
  if (!name) return err.textContent = 'Please enter your full name.';
  if (!L.userIdOk(uidv)) return err.textContent = 'User ID must be 3–20 characters: letters, numbers, _ or .';
  if (cnic && !L.cnicOk(cnic)) return err.textContent = 'CNIC must be 13 digits, like 12345-1234567-1.';
  if (!$('#suStatus').value) return err.textContent = 'Please choose what you do.';
  const chk = L.passwordCheck(p1, { email, name }); if (!chk.ok) return err.textContent = chk.msgs.join(' ');
  if (p1 !== p2) return err.textContent = 'The two passwords do not match.';
  Object.entries({ suName: name, suUid: uidv, suPhone: phone, suCnic: cnic, suStatus: $('#suStatus').value, suDesig: $('#suDesig').value.trim(), suMarital: $('#suMarital').value }).forEach(([k, v]) => sessionStorage.setItem(k, v));
  const taken = await dbApi.get('usernames', uidv).catch(() => null);
  if (taken) return err.textContent = 'This User ID is already taken. Please choose another.';
  try {
    const cred = await authApi.signUp(email, p1);
    try { await dbApi.set('usernames', uidv, { uid: cred.user.uid, email: email.toLowerCase() }); } catch (e) { sessionStorage.setItem('suUid', ''); }   // lost a race: the user will pick another ID on the next screen
    await authApi.verify();
  } catch (e) { err.textContent = friendly(e); }
}
async function doProfile() {
  const err = $('#cpErr'); err.textContent = '';
  const name = superAdmin() ? 'Junaid Khan' : $('#cpName').value.trim(), uidv = $('#cpUid').value.trim().toLowerCase(), phone = $('#cpPhone').value.trim(), cnic = L.formatCnic($('#cpCnic').value);
  if (!name) return err.textContent = 'Please enter your full name.';
  if (!L.userIdOk(uidv)) return err.textContent = 'User ID must be 3–20 characters: letters, numbers, _ or .';
  if (cnic && !L.cnicOk(cnic)) return err.textContent = 'CNIC must be 13 digits, like 12345-1234567-1.';
  if (!$('#cpStatus').value) return err.textContent = 'Please choose what you do.';
  const taken = await dbApi.get('usernames', uidv).catch(() => null);
  if (taken && taken.uid !== uid()) return err.textContent = 'This User ID is taken. Please choose another.';
  try {
    await dbApi.batch([
      ...(taken ? [] : [{ op: 'set', coll: 'usernames', id: uidv, data: { uid: uid(), email: S.au.email.toLowerCase() } }]),
      { op: 'set', coll: 'users', id: uid(), data: { uid: uid(), userId: uidv, name, email: S.au.email, phone, cnic, address: '', city: '', designation: $('#cpDesig').value.trim(), maritalStatus: $('#cpMarital').value, occStatus: $('#cpStatus').value, role: 'member', status: 'pending', memberType: 'family', createdAt: now() } },
    ]);
    ['suName', 'suUid', 'suPhone', 'suCnic', 'suStatus', 'suDesig', 'suMarital'].forEach(k => sessionStorage.removeItem(k));
  } catch (e) { err.textContent = e?.code === 'permission-denied' ? 'This User ID is taken. Please choose another.' : friendly(e); }
}

/* ================= member views ================= */
const VIEWS = {}, AFTER = {}, PATCH = {}, ACT = {}, FORM = {};
// v9.3: Google sign-in. In the Android app Google does not allow its sign-in inside the app's own page, so the app opens
// the phone's browser; there the member signs in with Google and taps "Back to the app". Google's one-time pass travels
// back locked with a key that only the app holds, and the app signs in with it.
ACT.google = async () => {
  const e1 = $('#siErr') || $('#suErr'); if (e1) e1.textContent = '';
  if (window.FFNative?.googleSignIn) { window.FFNative.googleSignIn(); return; }
  try { await authApi.google(); } catch (e) { if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') { if (e1) e1.textContent = friendly(e); else toast(friendly(e)); } }
};
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const gAppKey = async k => crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
// in the phone's browser, opened by the app: ?gapp=1#k=KEY&s=STATE
const GAPP = (() => { try { if (!new URLSearchParams(location.search).has('gapp')) return null; const h = new URLSearchParams(location.hash.slice(1)); const k = h.get('k'), s = h.get('s'); if (!/^[\w-]{43}$/.test(k || '') || !/^[\w-]{16,64}$/.test(s || '')) return null; history.replaceState(null, '', location.pathname + '?gapp=1'); return { k, s }; } catch (e) { return null; } })();
function gappScreen() {
  return `<div class="auth">${brand()}<div class="card"><h3>Sign in with Google for the app</h3><p class="sm">Choose your Google account. Then tap <b>Back to the app</b>.</p>
    <p class="err" id="gaErr"></p><div id="gaBox">${GAPP.back ? `<a class="btn pri" style="width:100%;display:block;text-align:center" href="${esc(GAPP.back)}">Back to the app</a><p class="xs mute">This link works for a few minutes only.</p>` : `<button type="button" class="gbtn" data-act="gappGo"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> <span>Continue with Google (Gmail)</span></button>`}</div></div></div>`;
}
ACT.gappGo = async () => {
  try { const tok = await authApi.googleIdToken(); if (!tok) throw new Error('No pass from Google');
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await gAppKey(GAPP.k), new TextEncoder().encode(tok));
    const back = `fwfauth://done?s=${encodeURIComponent(GAPP.s)}&d=${b64u(iv)}.${b64u(ct)}`;
    GAPP.back = back; render();
    authApi.signOut().catch(() => {});   // the browser does not stay signed in; only the app does
  } catch (e) { $('#gaErr').textContent = friendly(e); }
};
// in the Android app: the phone's browser hands back the locked pass
window.__fwfGoogleBack = async (k, d) => {
  try { const [iv, ct] = String(d).split('.'); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await gAppKey(k), unb64u(ct));
    await authApi.withGoogleIdToken(new TextDecoder().decode(pt)); } catch (e) { toast('Google sign-in did not finish. Please try again. ' + friendly(e)); }
};

function entryRow(e) {
  const t = TYPES[e.type] || { label: e.type, cash: 0 };
  const mine = !isAdmin();
  const who = e.type === 'help' || e.type === 'persWithdraw' ? (personById(e.personId)?.fullName || e.personName || '') : (e.personName || userName(e.uid) || e.donorName || (e.uid === uid() ? S.me.name : ''));
  const received = (e.type === 'help' || e.type === 'persWithdraw') && mine;
  const sign = received ? '' : t.cash < 0 ? '−' : t.cash > 0 ? '+' : '';
  const cls = received ? 'ok' : t.cash < 0 ? 'bad' : t.cash > 0 ? 'ok' : '';
  return `<div class="li tap${e.cancelled ? ' mute' : ''}" data-receipt="${esc(e.id)}" tabindex="0" role="button"><div class="t"><b>${esc(received ? (e.type === 'help' ? 'Help received' : 'Paid from personal fund') : t.label)}</b>${e.occasion ? `<span class="tag">${esc(OCC[e.occasion])}</span>` : ''}${e.cancelled ? '<span class="tag bad">Cancelled</span>' : ''}<div class="mute sm">${esc(fdate(e.date))} · ${esc(who)}${L.txnId(e) ? ' · <span class="txid">' + esc(L.txnId(e)) + '</span>' : (e.receiptNo ? ' · #' + esc(e.receiptNo) : '')}</div></div><div class="a num ${cls}">${sign}${num(e.amount)}</div></div>`;
}


VIEWS.family = () => {
  const hs = myHouseholds();
  const lr = (S.myLinkReqs || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 3), LRS = { pending: ['Waiting for the Chairman', 'acc'], done: ['Linked', 'ok'], declined: ['Not approved', 'bad'] };
  const lrCard = `<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">👪 Account links</h3><button class="sm" data-act="linkReq">Ask the Chairman</button></div>${lr.map(x => `<div class="li"><div class="t"><b>${esc(LINK_KIND[x.kind] || '')}</b>: <span data-notr>${esc(x.who || '')}</span>${x.reply ? `<div class="xs mute" data-notr>${esc(x.reply)}</div>` : ''}</div><span class="tag ${LRS[x.status]?.[1] || ''}">${esc(LRS[x.status]?.[0] || x.status)}</span></div>`).join('')}</div>`;
  if (!hs.length) return `<div class="card"><h2>My family record</h2><p>Add your household and every member: spouse, children with their B-Form numbers, and parents who live with you. Help from the fund is only for people in this record, and members get the most help.</p><button class="pri" data-act="newHousehold">Create my family record</button></div>${lrCard}`;
  return `<div class="head"><h2>My family record</h2><button data-act="newHousehold">+ Another household</button></div>${lrCard}${X.deathRcpts?.() || ''}
  <p class="mute sm" style="margin-top:0">When a son or daughter is marked as married, they move to their own household automatically, still linked to yours. New or changed details are checked by the Chairman. Elderly mother or father can be added to any child's household with "+ Mother / father". To make someone a fund member, open <a href="#pay">Pay</a> and choose "Membership".</p>
  ${hs.map(householdCard).join('')}`;
};
function householdCard(h, admin) {
  const ps = S.persons.filter(p => p.householdId === h.id).sort((a, b) => (L.RELATIONS.indexOf(a.relation) - L.RELATIONS.indexOf(b.relation)) || ((a.dob || '') < (b.dob || '') ? -1 : 1));
  const parent = hhById(h.parentHouseholdId), kids = S.households.filter(x => x.parentHouseholdId === h.id);
  return `<div class="card"><div class="head" style="margin-bottom:6px"><h3>${esc(h.name)} <span class="tag">${hcode(h)}</span></h3><button data-act="addPerson" data-h="${esc(h.id)}">+ Add member</button><button data-act="addParent" data-h="${esc(h.id)}">+ Mother / father</button><button data-act="editHousehold" data-h="${esc(h.id)}">Edit</button></div>
  <div class="mute sm">${esc([h.address, h.city, h.phone].filter(Boolean).join(' · '))}${admin ? ` · Managed by ${esc(userName(h.ownerUid) || 'no user')}` : ''}</div>
  ${h.parentHouseholdId ? `<div class="sm" style="margin-top:6px">Branched from ${parent ? (admin ? `<a href="#" data-hh="${esc(parent.id)}">${esc(parent.name)}</a>` : esc(parent.name)) : 'H-' + esc(h.parentHouseholdId.slice(0, 6).toUpperCase())}</div>` : ''}
  ${kids.length ? `<div class="sm" style="margin-top:6px">Married-out households: ${kids.map(k => admin ? `<a href="#" data-hh="${esc(k.id)}">${esc(k.name)}</a>` : esc(k.name)).join(', ')}</div>` : ''}
  <div style="margin-top:8px">${ps.map(p => personRow(p, admin)).join('') || '<p class="mute sm">No members yet. Add yourself first as Head.</p>'}</div></div>`;
}
function personRow(p, admin) {
  const age = L.ageOn(p.dob, L.parseISO(p.deathDate) || new Date());
  const st = p.status || (age !== '' && age < 18 ? 'child' : '');
  return `<div class="li tap" data-person="${esc(p.id)}" tabindex="0" role="button">${avatar({ personId: p.id, name: p.fullName }, 40)}<div class="t"><b>${esc(p.fullName)}</b><span class="tag">${esc(p.relation || '')}</span>${p.isMember ? '<span class="tag ok">Fund member</span>' : '<span class="tag">Not a member</span>'}${p.dependent ? '<span class="tag">Dependent</span>' : ''}${p.deathDate ? '<span class="tag">Deceased</span>' : ''}${p.verified ? '<span class="tag ok">Verified</span>' : '<span class="tag acc">Not verified</span>'}
   <div class="mute sm">${esc([age !== '' ? age + ' yrs' : '', p.gender, p.maritalStatus, STATUSES[st] || '', p.idNumber ? (p.idType || 'ID') + ' ' + (admin || p.ownerUid === uid() ? p.idNumber : L.maskId(p.idNumber)) : 'No ID', pcode(p)].filter(Boolean).join(' · '))}</div></div></div>`;
}

VIEWS.requests = () => {
  const rs_ = S.requests.filter(r => r.uid === uid()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  return `<div class="head"><h2>My withdrawals</h2><button class="pri" data-act="newRequest">+ New withdrawal</button></div>
  <div class="card">${rs_.map(r => requestRow(r, false)).join('') || '<p class="mute">You have not made any withdrawal yet.</p>'}</div>`;
};
const STATUS_TAG = { pending: '<span class="tag acc">Pending</span>', paid: '<span class="tag ok">Approved & paid</span>', rejected: '<span class="tag bad">Not approved</span>', cancelled: '<span class="tag">Cancelled</span>', approved: '<span class="tag ok">Approved</span>' };
function requestRow(r, admin) {
  const p = personById(r.personId);
  const who = r.outside ? (r.outsider?.name || r.personName || '') : (p?.fullName || r.personName || '');
  const vt = r.vote && admin ? X.voteTag?.(r) || '' : '';
  return `<div class="li${admin ? ' tap' : ''}" ${admin ? `data-review="${esc(r.id)}" tabindex="0" role="button"` : ''}><div class="t"><b>${esc(OCC[r.occasion] || r.occasion)}</b> <span>for</span> ${esc(who)}${r.outside ? '<span class="tag acc">Outside the family</span>' : ''}${r.raisedFor ? '<span class="tag">Raised for them</span>' : ''}${r.chairDecision ? '<span class="tag acc">Chairman\'s decision</span>' : ''}${STATUS_TAG[r.status] || ''}${vt}
   <div class="sm"><span>Asked</span> <b class="num">${rs(r.amountNeeded || 0)}</b>${admin && r.suggested && r.status === 'pending' && !X.ownCase?.(r) ? ` · 🤖 <span>Common fund can add</span> <b class="num">${rs(r.suggested.common)}</b>` : ''}${r.approvedAmount ? ` · <span>Approved</span> <b class="num ok">${rs(r.approvedAmount)}</b>` : ''}</div>
   <div class="mute sm"><span class="dt">${esc(fdt(r.createdAt))}</span>${admin ? ' · <span>by</span> ' + esc(userName(r.uid)) : ''}${r.details ? ' · ' + esc(r.details.slice(0, 80)) : ''}</div>
   ${r.decidedAt ? `<div class="mute xs"><span>${r.status === 'rejected' ? 'Decided' : 'Approved'}</span>: <span class="dt">${esc(fdt(r.decidedAt))}</span>${r.decidedByVoters ? ' · <span>by the voters</span>' : ''}</div>` : ''}
   ${r.adminNote && admin ? `<div class="sm">Chairman: ${esc(r.adminNote)}</div>` : ''}${r.status === 'paid' ? (r.receivedAt ? `<div class="xs ok">✅ <span>Money received, confirmed by the member</span> <span class="dt">${esc(fdt(r.receivedAt))}</span></div>` : !admin && r.uid === uid() ? `<div><button class="sm pri" data-act="receivedOk" data-r="${esc(r.id)}">✅ I received the money</button></div>` : `<div class="xs mute">⏳ <span>Waiting for the member to confirm the money arrived</span></div>`) : ''}${!admin ? (X.memberStatus?.(r) || '') : ''}${!admin && r.uid === uid() && ['paid', 'rejected', 'approved', 'declined'].includes(r.status) ? `<div><button class="sm" data-act="apNew" data-about="${esc(r.id)}">⚖️ Object to this decision</button></div>` : ''}</div>
   <div class="a num">${num(r.amountNeeded)}${r.approvedAmount ? `<div class="ok sm">paid ${num(r.approvedAmount)}</div>` : ''}${!admin && r.status === 'pending' ? `<div><button class="sm" style="min-height:36px;padding:4px 10px;margin-top:4px" data-act="cancelRequest" data-r="${esc(r.id)}">Cancel</button></div>` : ''}</div></div>`;
}

VIEWS.profile = () => {
  const m = S.me;
  return `<h2 style="margin-bottom:12px">My profile</h2>
  <form class="card" data-form="myprofile"><div class="fs">
   ${field('pName', 'Full name', inp('pName', m.name, superAdmin() ? 'disabled' : ''))}
   <div><label>User ID</label><input value="${esc(m.userId)}" disabled></div>
   <div><label>Email</label><input value="${esc(m.email)}" disabled></div>
   ${field('pPhone', 'Mobile number', inp('pPhone', m.phone, 'type="tel"'))}
   ${field('pCnic', 'CNIC number', inp('pCnic', m.cnic, 'inputmode="numeric" data-cnic'))}
   ${field('pStatus', 'What do you do?', statusSel('pStatus', m.occStatus))}
   ${field('pDesig', 'Designation / work', inp('pDesig', m.designation))}
   ${field('pMarital', 'Marital status', maritalSel('pMarital', m.maritalStatus))}
   ${field('pCity', 'City', inp('pCity', m.city))}
   ${field('pAddr', 'House address', inp('pAddr', m.address))}
   <div><label>Role</label><input value="${esc(roleLabel(m))}" disabled></div>
   ${m.founder || m.voting ? field('pRel', 'Your place in the family (shown on Trustees)', inp('pRel', m.familyRelation || '', 'placeholder="e.g. Eldest daughter of Abdul Khan"')) + field('pBio', 'A line about you (shown on Trustees)', inp('pBio', m.bio || '', 'maxlength="200"')) : ''}
  </div><p class="err" id="pErr"></p><button class="pri">Save profile</button></form>
  <form class="card" data-form="password"><h3 style="margin-bottom:12px">Change password</h3><div class="fs">
   ${field('pwOld', 'Current password', inp('pwOld', '', 'type="password" autocomplete="current-password"'))}
   ${field('pwNew', 'New password (10+ characters, letters and numbers)', inp('pwNew', '', 'type="password" autocomplete="new-password" data-pwmeter'))}<div class="pwm" id="pwNewMeter" aria-live="polite"></div>
  </div><p class="err" id="pwErr"></p><button>Change password</button></form>`;
};

/* ================= person / household forms ================= */
// v9.5: a window closes with its ✕ (always visible at the top), a tap outside it, Esc on a laptop, or the phone's back button
function openDialog(html, onMount) {
  const d = $('#dlg'); $('#dlgBody').innerHTML = html;
  if (!d.open) { d.showModal(); window.__dlgAt = Date.now(); try { history.pushState({ dlg: 1 }, '', location.href); } catch (e) {} }
  d.scrollTop = 0; onMount?.(d);
}
const closeDialog = () => { const d = $('#dlg'); if (d.open) d.close(); };
{ const d = document.getElementById('dlg');
  d?.addEventListener('click', e => { if (e.target === d) closeDialog(); });
  d?.addEventListener('close', () => { if (history.state?.dlg) { try { history.back(); } catch (e) {} } });
  addEventListener('popstate', () => { const x = document.getElementById('dlg'); if (x?.open && Date.now() - (window.__dlgAt || 0) > 500) x.close(); }); }


function householdForm(h) {
  const isNew = !h; h = h || { name: S.me.name ? S.me.name + ' Family' : '', address: S.me.address || '', city: S.me.city || '', phone: S.me.phone || '' };
  openDialog(`<form data-form="household" data-h="${esc(isNew ? '' : h.id)}" class="dlg" style="padding:0"><div class="dh"><h3>${isNew ? 'New household' : 'Edit household'}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><div class="fs">
   ${field('hName', 'Household name *', inp('hName', h.name, 'required'))}${field('hPhone', 'Phone', inp('hPhone', h.phone, 'type="tel"'))}
   ${field('hCity', 'City *', inp('hCity', h.city))}${field('hAddr', 'Address', inp('hAddr', h.address))}
   ${isAdmin() ? field('hOwner', 'Managed by (user)', `<select id="hOwner">${opt('', '— none —', h.ownerUid)}${S.users.filter(u => u.status === 'approved').map(u => opt(u.uid, u.name + ' (' + u.userId + ')', h.ownerUid ?? uid())).join('')}</select>`) : ''}
  </div><p class="err" id="hErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Save</button></div></form>`);
}
async function saveHousehold(form) {
  const id = form.dataset.h, err = $('#hErr'), isNew = !id, hid = id || newId('households');
  const old = hhById(id) || {};
  const owner = isAdmin() ? ($('#hOwner')?.value || '') : (old.ownerUid || uid());
  const data = { ...old, name: $('#hName').value.trim(), phone: $('#hPhone').value.trim(), city: $('#hCity').value.trim(), address: $('#hAddr').value.trim(), ownerUid: isNew && !isAdmin() ? uid() : owner, updatedAt: now() };
  delete data.id;
  if (markMissing([['hName', 'Household name'], ['hCity', 'City']], err)) return;
  if (isNew) Object.assign(data, { createdAt: now(), createdBy: uid(), parentHouseholdId: '', headPersonId: '' });
  const ops = [{ op: 'set', coll: 'households', id: hid, data }];
  if (!isNew && old.ownerUid !== data.ownerUid) for (const p of S.persons.filter(p => p.householdId === hid)) ops.push({ op: 'update', coll: 'persons', id: p.id, data: { ownerUid: data.ownerUid } });
  try { await dbApi.batch(ops); closeDialog(); toast('Household saved.'); if (isNew) setTimeout(() => personForm(null, hid, true), 300); } catch (e) { err.textContent = friendly(e); }
}


/* ================= v9.4 account transfers =================
   - A member asks to look after a parent's fund (only for a parent named in their own record), or a young person who has
     turned 18 asks for their own record. The Chairman approves and links in Account transfers.
   - Before it, the Chairman can release an account: an elder's own login is set aside, or a child at 18 is marked ready.
   - Everything stays: personal fund, receipts and history move with the record, and every step can be reversed. */
const LINK_KIND = { father: 'Look after my father\'s fund', mother: 'Look after my mother\'s fund', self: 'My own record (I am 18 or older)' };
// v9.5: only a record the Chairman has released can be asked for: an elder's account, or a child who has turned 18
const relList = k => (S.pubRel?.list || []).filter(x => k === 'self' ? x.kind === 'child' : x.kind === 'elder');
ACT.linkReq = () => openDialog(`<form data-form="linkReq" class="dlg" style="padding:0"><div class="dh"><h3>Ask the Chairman to link an account</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
  ${field('lkK', 'What do you need?', `<select id="lkK">${Object.entries(LINK_KIND).map(([k, l]) => opt(k, l)).join('')}</select>`)}
  ${field('lkN', 'Whose account', '<select id="lkN"></select>')}<div class="info keep" id="lkNone">No account has been released for this yet. The Chairman releases it first; then you can ask here.</div>
  ${field('lkI', 'CNIC or B-Form number (if you know it)', inp('lkI', '', 'maxlength="20" inputmode="numeric"'))}
  ${field('lkT', 'Note for the Chairman', '<textarea id="lkT" maxlength="300" rows="2"></textarea>')}
  <p class="err" id="lkErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" id="lkGo">Send</button></div></form>`, () => {
  const fill = () => { const L2 = relList($('#lkK').value); $('#lkN').innerHTML = L2.map(x => opt(x.id, x.name)).join(''); $('#lkN').parentElement.classList.toggle('hidden', !L2.length); $('#lkNone').classList.toggle('hidden', !!L2.length); $('#lkGo').disabled = !L2.length; };
  $('#lkK').addEventListener('change', fill); fill(); });
FORM.linkReq = async () => {
  const k = $('#lkK').value, rp = relList(k).find(x => x.id === $('#lkN').value), n = rp?.name || '', err = $('#lkErr');
  if (!LINK_KIND[k]) return; if (!rp) return err.textContent = 'This account has not been released yet. Ask the Chairman to release it first.';
  if ((S.myLinkReqs || []).some(x => x.status === 'pending' && x.kind === k)) return err.textContent = 'You already have this request waiting.';
  try { await dbApi.set('linkRequests', newId('linkRequests'), { uid: uid(), name: S.me?.name || '', kind: k, who: n.slice(0, 80), personId: rp.id, idNo: $('#lkI').value.replace(/[^0-9-]/g, '').slice(0, 20), note: $('#lkT').value.trim().slice(0, 300), status: 'pending', at: now() });
    if (S.owner?.uid) X.notify?.(S.owner.uid, '👪 An account link request', `${S.me?.name || ''}: ${LINK_KIND[k]} (${n}). See Account transfers.`, 'info');
    closeDialog(); toast('Sent to the Chairman.'); render(); } catch (e) { err.textContent = friendly(e); }
};
// the Chairman's tab for all of this
const normName = s => String(s || '').toLowerCase().replace(/[^a-z\u0600-\u06ff ]/g, ' ').replace(/\s+/g, ' ').trim();
const candidatesFor = r => {
  const n = normName(r.who), mine = S.persons.find(p => p.userUid === r.uid);
  if (r.personId) { const p = S.persons.find(x => x.id === r.personId); if (p) { const why = linkBlock(r, p, mine); return [{ p, why, named: normName(r.kind === 'mother' ? mine?.motherName : r.kind === 'father' ? mine?.fatherHusbandName : '') === normName(p.fullName) && r.kind !== 'self', ok: !why }]; } }
  const par = r.kind === 'father' ? normName(mine?.fatherHusbandName) : r.kind === 'mother' ? normName(mine?.motherName) : '';
  return S.persons.filter(p => !p.deathDate && ((r.idNo && p.idNumber && p.idNumber.replace(/\D/g, '') === r.idNo.replace(/\D/g, '')) || (n && (normName(p.fullName) === n || normName(p.fullName).includes(n) || n.includes(normName(p.fullName)))))
    && (r.kind === 'self' ? !p.userUid || p.userUid === r.uid : p.userUid !== r.uid)).slice(0, 5)
    .map(p => { const why = linkBlock(r, p, mine); return { p, why, named: !!par && normName(p.fullName) === par, ok: !why }; });
};
// v9.5: a record is only separated or linked after the Chairman has released it; a child also has to be 18
const linkBlock = (r, p, mine) => {
  if (r.kind === 'self') { const a = L.ageOn(p.dob); if (a === '') return 'Add the date of birth to this record first.'; if (a < 18) return 'Under 18: the account can be separated only at 18.'; if (p.userUid !== r.uid && !p.released) return 'Release this record first (below, under "Turned 18").'; return ''; }
  if (!mine || p.id === mine.id) return 'This member has no record of their own yet.';
  if (p.userUid && !p.released) return 'Release this account first (below, under "Release an account").';
  return '';
};
const careHousehold = u => S.households.find(h => h.ownerUid === u) || hhById(S.persons.find(p => p.userUid === u)?.householdId);
VIEWS.transfers = () => {
  if (!isAdmin()) return '<p class="mute">Only the Chairman manages account transfers.</p>';
  const reqs = (S.linkReqs || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)), pend = reqs.filter(r => r.status === 'pending');
  const own = S.persons.filter(p => p.userUid && !p.dependent && L.isAdultNow(p) && !p.deathDate && p.userUid !== S.owner?.uid);
  const grown = S.persons.filter(p => p.isMember && !p.userUid && !p.deathDate && ['Son', 'Daughter'].includes(p.relation) && L.ageOn(p.dob) !== '' && L.ageOn(p.dob) >= 18);
  const cared = S.persons.filter(p => p.dependent && p.handedOver);
  const reqRow = r => { const cs = candidatesFor(r), mine = S.persons.find(p => p.userUid === r.uid);
    return `<div class="card"><div class="row" style="justify-content:space-between"><b data-notr>${esc(r.name || userName(r.uid))}</b><span class="xs mute dt">${esc(fdt(r.at))}</span></div>
      <div class="sm">${esc(LINK_KIND[r.kind] || '')}: <b data-notr>${esc(r.who || '')}</b>${r.idNo ? ` · <span class="num">${esc(r.idNo)}</span>` : ''}</div>${r.note ? `<div class="sm mute" data-notr>${esc(r.note)}</div>` : ''}
      ${r.kind !== 'self' && !mine ? '<div class="sm bad">This member has no record of their own yet, so they cannot look after a parent.</div>' : ''}
      ${cs.map(({ p, named, ok, why }) => `<div class="li"><div class="t"><b data-notr>${esc(p.fullName)}</b> <span class="xs mute">${esc(pcode(p))} · ${esc(hhById(p.householdId)?.name || '')}${p.userUid ? ' · <span>has own login</span>' : ''}</span>${named ? ` <span class="tag ok">${r.kind === 'mother' ? 'Named as mother in their record' : 'Named as father in their record'}</span>` : ''}${why ? `<div class="sm bad">${esc(why)}</div>` : ''}</div>${ok ? `<button class="sm pri" data-act="lkOk" data-r="${esc(r.id)}" data-p="${esc(p.id)}">Approve and link</button>` : ''}</div>`).join('') || '<p class="sm mute">No matching record found. Check the name, or decline with a note.</p>'}
      <div class="row" style="margin-top:6px"><button class="sm danger" data-act="lkNo" data-r="${esc(r.id)}">Decline</button></div></div>`; };
  return `<div class="head"><h2>Account transfers</h2></div>
    <h3 style="margin:6px 0 8px">Requests ${pend.length ? `<span class="tag acc">${pend.length}</span>` : ''}</h3>${pend.map(reqRow).join('') || '<div class="card"><p class="mute sm" style="margin:0">No requests waiting.</p></div>'}
    <h3 style="margin:18px 0 8px">Death cases: Shariah shares</h3><div class="card">${X.deathAdmin?.() || ''}
      <p class="sm keep" style="margin:8px 0 0">1. Record the death with the certificate. 2. Two Trustees confirm. 3. Make the share table and show it to the heirs. 4. After ${30} days with no objection it divides by itself: heirs with their own fund get it in their personal fund, others in cash. Every heir gets the full receipt. Only the personal fund is divided; the common fund stays with the fund.</p></div>
    <h3 style="margin:18px 0 8px">Looked after by a son or daughter</h3><div class="card">${cared.map(p => `<div class="li"><div class="t"><b data-notr>${esc(p.fullName)}</b> <span class="xs mute">${esc(hhById(p.householdId)?.name || '')} · ${rs(personalOf(p))}</span></div><button class="sm" data-act="handBack" data-p="${esc(p.id)}">↩️ Give back</button></div>`).join('') || '<p class="mute sm" style="margin:0">Nobody yet.</p>'}</div>
    <h3 style="margin:18px 0 8px">Release an account</h3><div class="card">${own.map(p => `<div class="li"><div class="t"><b data-notr>${esc(p.fullName)}</b> <span class="xs mute">${esc(userName(p.userUid) || '')} · ${rs(personalOf(p))}</span>${p.released ? ' <span class="tag warn">Released: waiting for a son or daughter</span>' : ''}</div>${p.released ? `<button class="sm" data-act="lkUnrel" data-p="${esc(p.id)}">Undo</button>` : `<button class="sm" data-act="lkRel" data-p="${esc(p.id)}">Release</button>`}</div>`).join('') || '<p class="mute sm" style="margin:0">No adult with their own login.</p>'}</div>
    <h3 style="margin:18px 0 8px">Turned 18: ready for their own account</h3><div class="card">${grown.map(p => `<div class="li"><div class="t"><b data-notr>${esc(p.fullName)}</b> <span class="xs mute">${L.ageOn(p.dob)} <span>years</span> · ${esc(hhById(p.householdId)?.name || '')} · ${rs(personalOf(p))}</span>${p.released ? ' <span class="tag warn">Released: waiting for their new account</span>' : ''}</div>${p.released ? `<button class="sm" data-act="lkUnrel" data-p="${esc(p.id)}">Undo</button>` : `<button class="sm" data-act="lkRel" data-p="${esc(p.id)}">Release from guardian</button>`}</div>`).join('') || '<p class="mute sm" style="margin:0">Nobody has turned 18 without an account.</p>'}</div>
    ${reqs.filter(r => r.status !== 'pending').length ? `<h3 style="margin:18px 0 8px">Decided</h3><div class="card">${reqs.filter(r => r.status !== 'pending').slice(0, 10).map(r => `<div class="li"><div class="t"><b data-notr>${esc(r.name || '')}</b> <span class="xs mute">${esc(LINK_KIND[r.kind] || '')}: <span data-notr>${esc(r.who || '')}</span></span></div><span class="tag ${r.status === 'done' ? 'ok' : 'bad'}">${r.status === 'done' ? 'Linked' : 'Declined'}</span></div>`).join('')}</div>` : ''}`;
};
ACT.lkRel = async t => { try { await dbApi.update('persons', t.dataset.p, { released: { at: Date.now(), by: uid() }, updatedAt: now() }); toast('Released.'); } catch (e) { toast(friendly(e)); } };
ACT.lkUnrel = async t => { try { await dbApi.update('persons', t.dataset.p, { released: null, updatedAt: now() }); toast('Release undone.'); } catch (e) { toast(friendly(e)); } };
ACT.lkNo = async t => { const r = (S.linkReqs || []).find(x => x.id === t.dataset.r); if (!r) return; const why = window.prompt('A short reason for the member (optional)', '') ?? null; if (why === null) return;
  try { await dbApi.update('linkRequests', r.id, { status: 'declined', reply: why.slice(0, 200), decidedAt: now(), decidedBy: uid() }); X.notify?.(r.uid, 'Your account link request', why || 'The Chairman could not approve it. You can ask again with the right name.', 'info'); toast('Declined.'); } catch (e) { toast(friendly(e)); } };
ACT.lkOk = async t => {
  const r = (S.linkReqs || []).find(x => x.id === t.dataset.r), p = S.persons.find(x => x.id === t.dataset.p); if (!r || !p) return;
  try {
    const why = linkBlock(r, p, S.persons.find(x => x.userUid === r.uid)); if (why) return toast(why);
    if (r.kind === 'self') {
      if (S.persons.some(x => x.userUid === r.uid && x.id !== p.id)) return toast('This account is already linked to another record. Unlink it in Users first.');
      if (!window.confirm(`Link ${p.fullName}'s record, personal fund (${rs(personalOf(p))}) and history to ${r.name}'s account?`)) return;
      await dbApi.update('persons', p.id, { userUid: r.uid, dependent: false, released: null, linkedAt: Date.now(), updatedAt: now(), updatedBy: uid() });
    } else {
      const h = careHousehold(r.uid); if (!h) return toast('This member has no household yet. Ask them to create their family record first.');
      if (!window.confirm(`${r.name} will look after ${p.fullName}'s fund (${rs(personalOf(p))}) in ${h.name || 'their household'}. Their own login is set aside and can be given back. Continue?`)) return;
      await dbApi.update('persons', p.id, { householdId: h.id, ownerUid: h.ownerUid || r.uid, relation: r.kind === 'mother' ? 'Mother' : 'Father', dependent: true, released: null, userUid: '',
        handedOver: { fromHh: p.householdId, fromRel: p.relation || '', fromOwner: p.ownerUid || '', releasedUid: p.userUid || '', at: Date.now(), by: uid(), req: r.id }, updatedAt: now(), updatedBy: uid() });
      if (p.userUid) X.notify?.(p.userUid, '👪 Your account is looked after by your family', `${r.name} now looks after your record and personal fund. Nothing is lost: your savings and receipts stay yours.`, 'info');
    }
    await dbApi.update('linkRequests', r.id, { status: 'done', personId: p.id, decidedAt: now(), decidedBy: uid() });
    X.notify?.(r.uid, '👪 Account linked', r.kind === 'self' ? `Your own record is now yours: ${p.fullName}. Your personal fund and receipts are under Money.` : `You now look after ${p.fullName}'s fund. It shows in My family and under Money.`, 'info');
    toast('Approved and linked. The fund records move in a moment.');
  } catch (e) { toast(friendly(e)); }
};
// v9.4: an elder who ran their own account is put in a son's or daughter's care (Dependent). Their personal fund, receipts
// and history stay theirs; only who looks after it changes, and the fund records follow by themselves. It can be reversed.
ACT.handOver = t => {
  const p = S.persons.find(x => x.id === t.dataset.p); if (!p || !isAdmin()) return;
  const others = S.households.filter(h => h.id !== p.householdId).sort((a, b) => (a.name || '') < (b.name || '') ? -1 : 1);
  openDialog(`<form data-form="handOver" data-p="${esc(p.id)}" class="dlg" style="padding:0"><div class="dh"><h3>Hand over to a son or daughter</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    <p class="sm" style="margin-top:0"><b>${esc(p.fullName)}</b>: <span>personal fund</span> <b>${rs(personalOf(p))}</b></p>
    ${field('hoH', 'Household that will look after them', `<select id="hoH">${opt('', '— choose —')}${others.map(h => opt(h.id, h.name || h.id)).join('')}</select>`)}
    ${field('hoR', 'Their relation in that household', `<select id="hoR">${['Father', 'Mother', 'Father-in-law', 'Mother-in-law', 'Other'].map(r => opt(r, r, p.gender === 'Female' ? 'Mother' : 'Father')).join('')}</select>`)}
    <p class="err" id="hoErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Hand over</button></div></form>`);
};
FORM.handOver = async f => {
  const p = S.persons.find(x => x.id === f.dataset.p), h = hhById($('#hoH').value), err = $('#hoErr');
  if (!p || !isAdmin()) return; if (!h) return err.textContent = 'Choose the household.';
  try {
    await dbApi.update('persons', p.id, { householdId: h.id, ownerUid: h.ownerUid || p.ownerUid, relation: $('#hoR').value, dependent: true, handedOver: { fromHh: p.householdId, fromRel: p.relation || '', fromOwner: p.ownerUid || '', at: Date.now(), by: uid() }, updatedAt: now(), updatedBy: uid() });
    const o = h.ownerUid; if (o) X.notify?.(o, '👪 A family elder is now in your care', `${p.fullName}'s record and personal fund (${rs(personalOf(p))}) are now looked after by you. Their dues and receipts show in your family.`, 'info');
    if (p.userUid && p.userUid !== o) X.notify?.(p.userUid, '👪 Your account is looked after by your family', `${h.name || ''} now looks after your record and personal fund. Nothing is lost: your savings and receipts stay yours.`, 'info');
    closeDialog(); toast('Handed over. The fund records move to the new household in a moment.');
  } catch (e) { err.textContent = friendly(e); }
};
ACT.handBack = async t => {
  const p = S.persons.find(x => x.id === t.dataset.p); if (!p || !isAdmin() || !p.handedOver) return;
  const back = hhById(p.handedOver.fromHh), rel = p.handedOver.fromRel || 'Head';
  if (back && rel === 'Head' && S.persons.some(x => x.householdId === back.id && x.relation === 'Head' && !x.deathDate && x.id !== p.id)) return toast(`${back.name} has another Head now. Open the record and choose the relation there.`);
  if (!window.confirm(`Give ${p.fullName} back their own account${back ? ' in ' + (back.name || '') : ''}?`)) return;
  try {
    await dbApi.update('persons', p.id, { dependent: false, ...(p.handedOver.releasedUid ? { userUid: p.handedOver.releasedUid } : {}), ...(back ? { householdId: back.id, relation: rel, ownerUid: back.ownerUid || p.handedOver.fromOwner || p.ownerUid } : {}), handedOver: null, updatedAt: now(), updatedBy: uid() });
    closeDialog(); toast('Done. The fund records move back in a moment.');
  } catch (e) { toast(friendly(e)); }
};
function personForm(p, hid, asHead, pre) {
  const isNew = !p; const admin = isAdmin();
  p = p || { ...(pre || {}), relation: asHead ? 'Head' : '', fullName: asHead ? S.me.name : '', idType: 'CNIC', idNumber: asHead ? S.me.cnic : '', phone: asHead ? S.me.phone : '', maritalStatus: asHead ? (S.me.maritalStatus || 'Single') : 'Single', status: asHead ? (S.me.occStatus || '') : '', occupation: asHead ? (S.me.designation || '') : '', registeredOn: today() };
  hid = hid || p.householdId;
  const h = hhById(hid);
  const cc = cfg(), curYm = L.ymOf(new Date());
  const linkable = S.users.filter(u => u.status === 'approved');
  openDialog(`<form data-form="person" data-p="${esc(isNew ? '' : p.id)}" data-h="${esc(hid)}" class="dlg" style="padding:0"><div class="dh"><h3>${isNew ? 'Add family member' : esc(p.fullName)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
   <div class="mute sm">${esc(h?.name || '')} ${hcode(h)}${isNew ? '' : ' · ' + pcode(p)}</div>
   ${isNew ? '<p class="sm mute" style="margin:0">You can add a picture after saving.</p>' : `<div class="row">${avatar({ personId: p.id, name: p.fullName }, 64)}<label class="btn sm" style="cursor:pointer">Change picture<input type="file" accept="image/*" hidden data-facefor="${esc(p.id)}"></label>${S.faces[p.id] ? `<button type="button" class="sm" data-act="faceDel" data-p="${esc(p.id)}">Remove picture</button>` : ''}</div>`}<div class="fs">
   ${field('psName', 'Full name *', inp('psName', p.fullName, 'required'))}
   ${field('psRel', 'Relation to head *', `<select id="psRel">${opt('', '')}${L.RELATIONS.map(r => opt(r, r, p.relation)).join('')}</select>`)}
   ${field('psGender', 'Gender *', `<select id="psGender">${opt('', '')}${['Male', 'Female'].map(g => opt(g, g, p.gender)).join('')}</select>`)}
   ${field('psDob', 'Date of birth *', dateSel('psDob', p.dob))}
   ${field('psIdType', 'ID document', `<select id="psIdType">${['CNIC', 'B-Form', 'None'].map(g => opt(g, g === 'None' ? 'Not issued yet' : g + ' number', p.idType || 'CNIC')).join('')}</select>`)}
   ${field('psId', 'CNIC / B-Form number', inp('psId', p.idNumber, 'inputmode="numeric" placeholder="xxxxx-xxxxxxx-x" data-cnic'))}
   ${field('psFather', "Father's name *", inp('psFather', p.fatherHusbandName))}
   ${field('psMother', "Mother's name *", inp('psMother', p.motherName))}
   ${field('psMarital', 'Marital status', `<select id="psMarital">${L.MARITAL.map(m => opt(m, MAR_LABEL[m] || m, p.maritalStatus || 'Single')).join('')}</select>`)}
   ${field('psMarried', 'Date of marriage', inp('psMarried', p.marriedOn, 'type="date"'))}
   ${field('psSpouse', 'Spouse name', inp('psSpouse', p.spouseName))}
   ${field('psPhone', 'Mobile number', inp('psPhone', p.phone, 'type="tel"'))}
   ${field('psStatus', 'Status (decides the monthly amount) *', `<select id="psStatus">${opt('', '— choose —', p.status)}${Object.entries(STATUSES).map(([k, v]) => opt(k, v, p.status)).join('')}</select>`)}
   ${field('psEdu', 'Designation / education / work', inp('psEdu', p.occupation))}
   ${field('psDeath', 'Date of death (if deceased)', inp('psDeath', p.deathDate, 'type="date"'))}
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="psDep"${p.dependent ? ' checked' : ''}> Dependent: this person cannot manage their own account (for example an elderly mother or father), so their fund is kept and managed with this household, like a child's fund until 18. The monthly amount follows the status: with no income of their own choose "Unemployed" (reduced amount); with a pension or other income choose "Retired".</label></div>
   ${admin ? field('psReg', 'On record since', inp('psReg', p.registeredOn || today(), 'type="date"')) : ''}
   </div>
   ${field('psNotes', 'Notes', `<textarea id="psNotes">${esc(p.notes || '')}</textarea>`)}
   ${isNew ? '' : `<div class="info">${p.isMember ? `<b class="ok">Fund member</b> since ${esc(fdate(p.memberSince))}. Personal fund: <b>${rs(personalOf(p))}</b>.` : `<b>Not a fund member yet.</b> To join: <a href="#pay" data-act="close">Pay › Membership</a> (registration ${rs(L.regFeeFor(cc, p))}, then ${rs(L.rateFor(cc, p, curYm))} per month).`}${p.userUid ? `<br>Linked to account: ${esc(userName(p.userUid) || p.userUid)}` : ''}</div>`}
   ${admin ? (() => { const ageNow = L.ageOn(p.dob), minor = ageNow !== '' && ageNow < 18, showLink = !!p.userUid || !minor;
      return `<div class="info memsec"><b class="sm">Fund membership (only the Chairman sees this)</b>
      <label class="chk" style="margin-top:6px"><input type="checkbox" id="psMem"${p.isMember ? ' checked' : ''}> Fund member (pays monthly and has a personal fund)</label>
      <div class="fs ms-dep" style="margin-top:8px">${field('psSince', 'Member since (the first month they pay for)', inp('psSince', p.memberSince || today(), 'type="date"'))}</div>
      ${showLink ? `<div class="fs" style="margin-top:8px">${field('psLink', 'Their own login (only for an adult who has signed up in the app)', `<select id="psLink">${opt('', '— none —', p.userUid || '')}${linkable.map(u => opt(u.uid, `${u.name} (${u.userId})`, p.userUid || '')).join('')}</select>`)}<p class="xs mute" style="margin:4px 0 0">Choosing their login gives them this record and its personal fund. Nothing is moved: the money already belongs to this person.</p></div>`
        : `<input type="hidden" id="psLink" value=""><p class="xs mute" style="margin:8px 0 0">Under 18: the family head looks after this record. At 18 they can sign up in the app; then choose their login here and the record and personal fund become theirs.</p>`}
      ${isNew ? '' : !p.dependent && L.isAdultNow(p) ? `<div class="row" style="margin-top:8px"><button type="button" class="sm" data-act="handOver" data-p="${esc(p.id)}">👪 Hand over to a son or daughter</button></div>` : p.dependent && p.handedOver ? `<div class="row" style="margin-top:8px"><span class="sm">👪 <span>Looked after by</span> <b>${esc(hhById(p.householdId)?.name || '')}</b></span><button type="button" class="sm" data-act="handBack" data-p="${esc(p.id)}">↩️ Give back their own account</button></div>` : ''}
      ${isNew ? '' : `<div class="fs" style="margin-top:8px">${field('psHH', 'Household that looks after this person', `<select id="psHH">${S.households.map(x => opt(x.id, x.name || x.id, p.householdId)).join('')}</select>`)}<p class="xs mute" style="margin:4px 0 0">To put an elder in a son's or daughter's care: choose that household, set their relation (for example Father), tick Dependent and choose "— none —" as their login. Their personal fund stays theirs (for help and for mirath); only who looks after it changes.</p></div>`}</div>`; })() : ''}
   ${admin ? `<label class="chk"><input type="checkbox" id="psVer"${p.verified || isNew ? ' checked' : ''}> Record verified by admin</label>` : '<p class="sm mute" style="margin:0">After you save, the Chairman will verify these details.</p>'}
   <div class="info hidden" id="psInfo"></div>
   ${!isNew ? personHistory(p) : ''}
   ${!isNew && p.isMember ? X.nomineeBox?.(p) || '' : ''}
   <p class="err" id="psErr"></p>
   <div class="row"><button type="button" data-act="close">Cancel</button>${!isNew && admin ? `<button type="button" class="danger" data-act="delPerson" data-p="${esc(p.id)}">Delete</button><button type="button" data-act="calcFor" data-p="${esc(p.id)}">Help calculator</button>` : ''}<button class="pri">Save</button></div></form>`,
  () => {
    const upd = () => {
      const married = $('#psMarital').value === 'Married', rel = $('#psRel').value;
      const willSplit = married && p.maritalStatus !== 'Married' && !['Head', 'Spouse', 'Father', 'Mother', 'Daughter-in-law', 'Son-in-law'].includes(rel);
      $('#psInfo').classList.toggle('hidden', !willSplit);
      $('#psInfo').textContent = willSplit ? 'When you save, this person will move to a new household of their own, linked to this one. Add their husband or wife there; the spouse joins the fund from the new household.' : '';
      $('#psId').placeholder = $('#psIdType').value === 'None' ? 'Not issued yet' : 'xxxxx-xxxxxxx-x';
    };
    ['#psMarital', '#psRel', '#psIdType'].forEach(s => $(s).addEventListener('change', upd)); upd();
  });
}
function personHistory(p) {
  const hs = allEntries().filter(e => (e.type === 'help' || e.type === 'persWithdraw') && e.personId === p.id && !e.cancelled);
  if (!hs.length) return '';
  return `<div class="info"><b>Help received</b> · ${rs(hs.reduce((a, e) => a + e.amount, 0))}<br>${hs.map(e => `${esc(fdate(e.date))} — ${esc(e.type === 'help' ? (OCC[e.occasion] || '') : 'Own fund, ' + (OCC[e.occasion] || ''))} — ${rs(e.amount)}`).join('<br>')}</div>`;
}

async function savePerson(form) {
  const err = $('#psErr'); err.textContent = '';
  const pid0 = form.dataset.p, hid = form.dataset.h, old = personById(pid0) || null, h = hhById(hid), admin = isAdmin();
  const idType = $('#psIdType').value, idNumber = idType === 'None' ? '' : L.formatCnic($('#psId').value);
  const d = {
    fullName: $('#psName').value.trim(), relation: $('#psRel').value, gender: $('#psGender').value, dob: $('#psDob').value,
    idType, idNumber, fatherHusbandName: $('#psFather').value.trim(), motherName: $('#psMother').value.trim(), maritalStatus: $('#psMarital').value, marriedOn: $('#psMarried').value,
    spouseName: $('#psSpouse').value.trim(), phone: $('#psPhone').value.trim(), status: $('#psStatus').value, dependent: $('#psDep').checked, occupation: $('#psEdu').value.trim(), deathDate: $('#psDeath').value, notes: $('#psNotes').value.trim(),
  };
  // v9.3: nothing is saved until every required field is filled; the missing ones are marked
  if (markMissing([['psName', 'Full name'], ['psRel', 'Relation'], ['psGender', 'Gender'], ['psDob', 'Date of birth'], ['psFather', "Father's name"], ['psMother', "Mother's name"], ['psStatus', 'Status']], err)) return;
  if (idType !== 'None' && !/^\d{5}-\d{7}-\d$/.test(idNumber)) { $('#psId').classList.add('miss'); $('#psId').focus(); return err.textContent = 'Write the CNIC / B-Form number as xxxxx-xxxxxxx-x, or choose "Not issued yet".'; }
  if (d.idType !== 'None' && !idNumber && markMissing([['psId', idType + ' number']], err)) return;
  if (!d.status && L.isAdultNow({ dob: d.dob })) return err.textContent = 'Please choose the status (it decides the monthly amount).';
  if (d.dob && !L.parseISO(d.dob)) return err.textContent = 'Please write the date of birth as day/month/year, for example 15/04/2012.';
  if (d.status === 'child' && !d.dob) return err.textContent = 'Please add the date of birth for a child under 18.';
  if (d.status === 'child' && L.isAdultNow({ dob: d.dob })) return err.textContent = 'This date of birth is 18 or older. Please choose another status, for example Student.';
  // the head of every household is its male member (husband or father). Only where the household has no living adult man
  // (for example a widow's household) can a woman be its head: the eldest adult woman by default, or whoever the Chairman sets.
  if (d.relation === 'Head' && d.gender === 'Female' && !d.deathDate) {
    const man = S.persons.find(x => x.householdId === hid && x.id !== pid0 && x.gender === 'Male' && !x.deathDate && L.isAdultNow(x) && x.dob);
    if (man) return err.textContent = `The head of the family is its male member. Make ${man.fullName} the Head, and choose "Spouse" or another relation here.`;
  }
  if (d.relation === 'Head') { const other = S.persons.find(x => x.householdId === hid && x.id !== pid0 && x.relation === 'Head' && !x.deathDate); if (other && !(d.gender === 'Male' && other.gender === 'Female')) return err.textContent = `${other.fullName} is already the Head of this household.`; }
  if (idNumber && !L.cnicOk(idNumber)) return err.textContent = `${idType} number must be 13 digits, like 12345-1234567-1.`;
  if (admin && idNumber) { const dup = S.persons.find(x => x.idNumber === idNumber && x.id !== pid0); if (dup) return err.textContent = `This ${idType} number is already on record for ${dup.fullName} (${pcode(dup)}).`; }
  const pid = pid0 || newId('persons');
  const base = { ...(old || {}), ...d, householdId: hid, ownerUid: old ? old.ownerUid : (h?.ownerUid || uid()), updatedAt: now(), updatedBy: uid() };
  delete base.id;
  const curYm = L.ymOf(new Date());
  if (!old) Object.assign(base, { createdAt: now(), createdBy: uid(), registeredOn: today(), originHouseholdId: '', isMember: false, memberSince: '', userUid: '', statusHistory: d.status ? [{ from: curYm, status: d.status }] : [] });
  else if ((old.status || '') !== d.status && d.status) base.statusHistory = [...(old.statusHistory || (old.status ? [{ from: curYm, status: old.status }] : [])), { from: curYm, status: d.status }];
  if ($('#nomWrap')) { const nm = X.readNominees?.(); if (nm) base.nominee = nm.nominee || null; }
  if (admin) {
    base.verified = $('#psVer').checked; if (base.verified && (!old || !old.verified)) { base.verifiedBy = uid(); base.verifiedAt = today(); } base.registeredOn = $('#psReg').value || base.registeredOn;
    base.isMember = $('#psMem').checked; base.memberSince = base.isMember ? ($('#psSince').value || base.memberSince || today()) : '';
    base.userUid = $('#psLink').value || '';
    const mv = $('#psHH')?.value;
    if (old && mv && mv !== hid) {
      const nh = hhById(mv); if (!nh) return err.textContent = 'This household was not found.';
      if (base.relation === 'Head' && S.persons.some(x => x.householdId === mv && x.relation === 'Head' && !x.deathDate && x.id !== pid0)) return err.textContent = `${nh.name} already has a Head. Choose this person's relation there (for example Father or Mother).`;
      base.householdId = mv; base.ownerUid = nh.ownerUid || base.ownerUid;
    }
  } else base.verified = false;
  const ops = [];
  let msg = 'Saved.';
  if (L.needsSeparation(old, base)) {
    const nh = newId('households');
    ops.push({ op: 'set', coll: 'households', id: nh, data: { name: `${base.fullName} Family`, headPersonId: pid, ownerUid: base.ownerUid, parentHouseholdId: hid, originPersonId: pid, address: h?.address || '', city: h?.city || '', phone: base.phone || '', createdAt: now(), createdBy: uid(), updatedAt: now() } });
    Object.assign(base, { householdId: nh, relation: 'Head', originHouseholdId: hid, originRelation: d.relation });
    msg = `${base.fullName} is married and now has a separate household, linked to ${h?.name || 'the family'}.`;
  }
  ops.push({ op: 'set', coll: 'persons', id: pid, data: base });
  if (base.relation === 'Head' && base.householdId === hid && h && h.headPersonId !== pid) ops.push({ op: 'update', coll: 'households', id: hid, data: { headPersonId: pid, updatedAt: now() } });
  try { await dbApi.batch(ops); closeDialog(); toast(msg); } catch (e) { err.textContent = friendly(e); }
}

/* ================= help requests ================= */
function requestForm() {
  const ps = fundPersons().sort((a, b) => a.fullName < b.fullName ? -1 : 1);
  if (!ps.length) { toast('First add your family record. Help is only for people in the record.'); location.hash = 'family'; return; }
  openDialog(`<form data-form="request" class="dlg" style="padding:0"><div class="dh"><h3>Withdraw money</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
   ${field('rqP', 'For whom', `<select id="rqP">${opt('', '')}${ps.map(p => opt(p.id, `${p.fullName} — ${p.relation}${p.isMember ? '' : ' (not a fund member)'}${p.verified ? '' : ' (not verified yet)'}`)).join('')}</select>`)}
   ${field('rqO', 'Occasion', `<select id="rqO">${opt('', '')}${Object.entries(OCC).map(([k, v]) => opt(k, v)).join('')}</select>`)}
   ${field('rqA', 'Total amount needed (Rs)', inp('rqA', '', 'type="number" inputmode="numeric" min="1"'))}
   <div id="rqPW" class="hidden">${field('rqPA', 'Part to take from my own personal fund (Rs)', inp('rqPA', '', 'type="number" inputmode="numeric" min="0"'))}<p class="sm mute" id="rqPI" style="margin:4px 0 0"></p></div>
   ${field('rqD', 'Details (hospital, date of marriage, what happened)', '<textarea id="rqD"></textarea>')}
   <p class="sm mute" style="margin:0">The Chairman reviews every request. Only verified family records can receive help. Your own personal fund can be used for serious medical emergencies and marriage; death help comes from the common fund.</p>
   <p class="err" id="rqErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send</button></div></form>`,
  () => {
    const f = () => {
      const p = personById($('#rqP').value), occ = $('#rqO').value, ok = p && p.isMember && L.PERSONAL_OCC.includes(occ);
      $('#rqPW').classList.toggle('hidden', !ok);
      if (ok) $('#rqPI').textContent = `Available in the personal fund of ${p.fullName}: ${rs(personalOf(p))}`;
    };
    ['#rqP', '#rqO'].forEach(s => $(s).addEventListener('change', f));
  });
}
async function saveRequest() {
  const err = $('#rqErr'), p = personById($('#rqP').value), occ = $('#rqO').value, amt = Math.round(+$('#rqA').value || 0), det = $('#rqD').value.trim();
  const pers = $('#rqPW').classList.contains('hidden') ? 0 : Math.round(+$('#rqPA').value || 0);
  if (!p) return err.textContent = 'Choose the family member.'; if (!occ) return err.textContent = 'Choose the occasion.'; if (!(amt > 0)) return err.textContent = 'Enter the amount needed.';
  if (pers < 0 || pers > amt) return err.textContent = 'The personal-fund part cannot be more than the total amount.';
  if (pers > personalOf(p)) return err.textContent = `The personal fund has only ${rs(personalOf(p))}.`;
  try {
    await dbApi.set('requests', newId('requests'), { uid: uid(), householdId: p.householdId, personId: p.id, personName: p.fullName, occasion: occ, amountNeeded: amt, personalAmount: pers, details: det, status: 'pending', createdAt: now(), updatedAt: now() });
    closeDialog(); toast('Withdrawal sent for approval.');
  } catch (e) { err.textContent = friendly(e); }
}

/* ================= receipt ================= */
function receiptLines(e) {
  const t = TYPES[e.type] || { label: e.type }, L2 = [['Transaction ID', L.txnId(e) || ''], ['Receipt no', e.receiptNo || ''], ['Date', fdate(e.date)], ['Type', t.label]];
  if (e.createdAt) L2.push(['Recorded', fdt(e.createdAt)]);
  if (e.type === 'help' && e.outside) { L2.push(['Paid to', e.outsiderName || e.personName || '']); L2.push(['Outside the family', 'Yes']); L2.push(['Occasion', OCC[e.occasion] || '']); }
  else if (e.type === 'help' || e.type === 'persWithdraw') { const p = personById(e.personId), h = hhById(e.householdId); L2.push([e.forPersonId && e.forPersonId !== e.personId ? 'From the personal fund of' : 'Paid to', p ? p.fullName : (e.personName || '')]); if (e.forPersonId && e.forPersonId !== e.personId) L2.push(['Paid for', e.forPersonName || personById(e.forPersonId)?.fullName || '']); if (h) L2.push(['Household', h.name]); L2.push(['Occasion', OCC[e.occasion] || '']); }
  else if (t.person) { L2.push(['Member', personById(e.personId)?.fullName || e.personName || '']); }
  { const rq = e.requestId ? S.requests.find(x => x.id === e.requestId) : null, av = e.agreeV || rq?.agree?.v, at = e.agreeAt || (rq?.agree?.at ? L.toMs(rq.agree.at) : 0); if (av) L2.push(['Terms and Conditions', `Agreed to version ${av}${at ? ' on ' + fdate(new Date(at).toISOString().slice(0, 10)) : ''}`]); }
  if (e.payFee) { L2.push(['Payout (gross)', rs(e.amount)]); L2.push(['Transfer charge, taken from the payout', rs(e.payFee)]); L2.push(['Paid to the member (net)', rs(e.amount - e.payFee)]); }
  if ((e.forMonths || []).length) L2.push(['Months', e.forMonths.length > 3 ? `${L.fmtMonth(e.forMonths[0])} – ${L.fmtMonth(e.forMonths[e.forMonths.length - 1])} (${e.forMonths.length})` : e.forMonths.map(L.fmtMonth).join(', ')]);
  if (e.type === 'monthly') { L2.push(['To common fund', rs(e.common)]); L2.push(['To personal fund', rs(e.personal)]); }
  if (e.fundId) { const f = S.funds.find(x => x.id === e.fundId); if (f) L2.push(['Special fund', f.title]); }
  if (!t.person && (e.uid || e.donorName)) L2.push([t.user ? 'Member' : 'Donor', userName(e.uid) || (e.uid === uid() ? S.me.name : '') || e.donorName || '']);
  for (const x of X.receiptExtra?.(e) || []) L2.push(x);
  if (e.note) L2.push(['Note', e.note]);
  const c = cfg(); if (c.treasurer) L2.push(['Treasurer', c.treasurer]);
  return L2;
}
function openReceipt(id) {
  const e = allEntries().find(x => x.id === id); if (!e) return;
  const c = cfg(), t = TYPES[e.type] || {}, special = X.receiptTitle?.(e), kind = special ? special.h : t.cash < 0 ? (e.type === 'help' ? 'HELP PAYMENT VOUCHER' : 'PAYMENT VOUCHER') : 'RECEIPT';
  openDialog(`<div class="dh"><h3>${special ? esc(special.short) : kind === 'RECEIPT' ? 'Receipt' : 'Voucher'}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
   <div class="receipt print-area"><div class="rh"><div style="font-weight:700;font-size:18px">${esc(c.fundName.toUpperCase())}</div><div style="color:#5b5f66;font-size:13px">${kind}</div>${e.cancelled ? `<div style="color:#b3261e;font-weight:700">CANCELLED — ${esc(e.cancelReason || '')}</div>` : ''}</div>
   <div class="kv">${receiptLines(e).map(([k, v]) => `<span>${esc(k)}</span><span>${esc(v)}</span>`).join('')}</div>
   <div style="margin-top:12px;color:#5b5f66;font-size:13px">Amount</div><div class="amt num">${rs(e.amount)}</div><div style="font-style:italic;font-size:14px">${esc(L.words(e.amount))}</div>
   <div style="display:flex;justify-content:space-between;margin-top:28px;font-size:12px;color:#5b5f66"><span>______________<br>Treasurer</span><span>______________<br>${t.cash >= 0 ? 'Paid by' : 'Received by'}</span></div></div>
   <div class="row"><button class="pri" data-act="print">Print / PDF</button><button data-act="shareReceipt" data-e="${esc(e.id)}">Share</button><button data-act="pngReceipt" data-e="${esc(e.id)}">Save image</button>
   ${isAdmin() && !e.cancelled ? `${t.cash > 0 && e.type !== 'refund' ? `<button data-act="refundEntry" data-e="${esc(e.id)}">↩️ Refund</button><button data-act="fixEntry" data-e="${esc(e.id)}">✏️ Correct amount</button>` : ''}<button class="danger" data-act="cancelEntry" data-e="${esc(e.id)}">Cancel entry</button>` : ''}</div>
   ${isAdmin() ? `<p class="xs mute" style="margin:6px 0 0">Nothing in the ledger is changed or deleted. A refund or a correction goes in as a new entry with your reason, so the history stays complete.</p>` : ''}`);
}
function receiptText(e) { return [cfg().fundName, X.receiptTitle?.(e)?.h || '', ...receiptLines(e).map(([k, v]) => `${k}: ${v}`), `Amount: ${rs(e.amount)}`, L.words(e.amount), e.cancelled ? 'CANCELLED' : ''].filter(Boolean).join('\n'); }
async function receiptPng(e) {
  const c = cfg(), lines = receiptLines(e), W = 900, H = 260 + lines.length * 48 + 220, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#111214'; x.fillRect(0, 0, W, 120);
  x.fillStyle = '#fff'; x.font = '600 36px Geist, sans-serif'; x.textAlign = 'center'; x.fillText(c.fundName.toUpperCase().slice(0, 40), W / 2, 60);
  const t = TYPES[e.type] || {}; x.fillStyle = '#ff4f00'; x.font = '500 22px Geist, sans-serif'; x.fillText(X.receiptTitle?.(e)?.h || (t.cash < 0 ? 'PAYMENT VOUCHER' : 'RECEIPT'), W / 2, 98);
  x.textAlign = 'left'; let y = 180;
  for (const [k, v] of lines) { x.fillStyle = '#5b5f66'; x.font = '400 24px Geist, sans-serif'; x.fillText(k, 50, y); x.fillStyle = '#111214'; x.font = '500 26px Geist, sans-serif'; x.fillText(String(v).slice(0, 44), 330, y); y += 48; }
  y += 20; x.fillStyle = '#ff4f00'; x.font = '700 58px Geist, sans-serif'; x.fillText(rs(e.amount), 50, y + 40);
  x.fillStyle = '#111214'; x.font = 'italic 400 22px Geist, sans-serif'; x.fillText(L.words(e.amount).slice(0, 72), 50, y + 86);
  if (e.cancelled) { x.fillStyle = '#b3261e'; x.font = '700 30px Geist, sans-serif'; x.fillText('CANCELLED', 50, y + 130); }
  x.strokeStyle = '#111214'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  download(`receipt-${e.receiptNo || e.id}.png`, blob);
}


/* ================= admin: dashboard ================= */
function fund() { const c = cfg(); return { c, st: L.fundState(c, S.entries) }; }
ACT.viewAs = t => setViewAs(t.dataset.k || null);
const viewAsCard = () => realChair() && !S.viewAs ? `<div class="card"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><h3 style="margin:0">👁 See the app as</h3><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(VIEW_AS).map(([k, l]) => `<button class="sm" data-act="viewAs" data-k="${k}">${esc(l)}</button>`).join('')}</div></div><p class="xs mute keep" style="margin:6px 0 0">A preview of each role's screens. Nothing you do there is saved.</p></div>` : '';
VIEWS.dashboard = () => {
  const { c, st } = fund();
  const pendU = S.users.filter(u => u.status === 'pending'), pendR = S.requests.filter(r => r.status === 'pending'), pendP = S.payments.filter(p => p.status === 'pending'), unv = S.persons.filter(p => !p.verified);
  const ids = new Map(), dups = []; for (const p of S.persons) if (p.idNumber) { if (ids.has(p.idNumber)) dups.push([ids.get(p.idNumber), p]); else ids.set(p.idNumber, p); }
  const t = Math.max(1, st.reserve + st.pool);
  const members = S.persons.filter(p => p.isMember && !p.deathDate);
  const defs = L.defaulterList(c, S.persons, S.entries);
  const grown = S.persons.filter(p => p.isMember && !p.userUid && ['Son', 'Daughter'].includes(p.relation) && L.ageOn(p.dob) !== '' && L.ageOn(p.dob) >= 18 && L.ageOn(p.dob) <= 22);
  const founders = S.users.filter(u => u.status === 'approved' && u.founder);
  const myHh = myHouseholds().length;
  const qa = [
    [myHh ? '#family' : '', myHh ? '' : 'newHousehold', '👨‍👩‍👧', myHh ? 'My family' : 'Add my family', myHh ? 'Add or edit your own people' : 'Start with your own household'],
    ['', 'newHousehold', '🏠', 'Add a family', 'A new household for a relative'],
    ['', 'invite', '📲', 'Invite to the app', 'Send the link on WhatsApp'],
    ['#users', '', '✅', 'Approve members', pendU.length ? pendU.length + ' waiting' : 'Nobody waiting'],
    ['#payments', '', '💳', 'Verify payments', pendP.length ? pendP.length + ' waiting' : 'Nothing waiting'],
    ['#allrequests', '', '🤝', 'Withdrawals', pendR.length ? pendR.length + ' waiting' : 'Nothing waiting']
  ];
  return `${X.xlsCard?.() || ''}<div class="hero"><div><div class="hx">Assalam-o-Alaikum, ${esc((S.me?.name || '').split(' ')[0])}</div><div class="hs">${esc(L.fmtDT(Date.now(), { noZone: true }))}</div></div><div class="hv"><span>Common fund</span><b class="num">${rs(st.total)}</b></div></div>${viewAsCard()}${realChair() && !S.viewAs && !S.launch?.cleared ? `<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">🧪 Test data</h3><button class="sm" data-act="testData">${X.testOn?.() ? 'Clear the test data' : 'Load or clear test data'}</button></div></div>` : ''}${L.collecting(c) ? `<div class="banner"><b>Collection year.</b> <span>${esc(L.collectMsg(c))}</span></div>` : ''}${X.trusteeCard?.(true) || ''}${X.deathCard?.() || ''}${X.cakeCard?.() || ''}
  <div class="qa">${qa.map(([href, act, ic, t, sub]) => {
    const inner = `<span class="qi" aria-hidden="true">${ic}</span><span class="qt"><b>${t}</b><small>${sub}</small></span>`;
    return href ? `<a class="qc" href="${href}">${inner}</a>` : `<button type="button" class="qc" data-act="${act}">${inner}</button>`;
  }).join('')}</div>
  ${!S.cfgRaw ? '<div class="banner">Welcome! Start in <a href="#settings">Fund settings</a>: check the fees and the payment accounts. Then add your family with "Add my family" above and invite the others.</div>' : ''}
  <div class="card"><div class="mute sm">Common fund (available for help)</div><div class="big num">${rs(st.total)}</div>
   <div class="scale"><i style="width:${Math.max(0, st.reserve / t * 100)}%;background:var(--dark)"></i><i style="width:${Math.max(0, st.pool / t * 100)}%;background:var(--acc)"></i></div>
   <div class="kpis"><div><span>Reserve (never spent)</span><b class="num">${num(st.reserve)}</b></div><div><span>Help Pool</span><b class="num">${num(st.pool)}</b></div><div><span>${st.Y} help budget left</span><b class="num">${num(st.budget)}</b></div><div><span>Help given in ${st.Y}</span><b class="num">${num(st.helped)}</b></div></div></div>
  ${X.headsCard?.() || ''}
  <div class="kpis" style="margin-bottom:16px"><div class="card" style="margin:0"><span class="mute sm">Members' personal funds</span><b class="num" style="font-size:24px;display:block">${rs(st.personal)}</b><span class="mute xs">belongs to members, not part of the common fund</span></div>
   <div class="card" style="margin:0"><span class="mute sm">Special pool funds</span><b class="num" style="font-size:24px;display:block">${rs(st.special)}</b><span class="mute xs">${S.funds.filter(f => f.status === 'collecting').length} collecting now</span></div>
   <div class="card" style="margin:0"><span class="mute sm">Total money held</span><b class="num" style="font-size:24px;display:block">${rs(st.held)}</b><span class="mute xs">should match bank + wallets + cash</span></div>
   <div class="card" style="margin:0"><span class="mute sm">Fund members</span><b class="num" style="font-size:24px;display:block">${members.length}</b><span class="mute xs">${defs.length} with overdue dues</span></div></div>
  <div class="grid">
   <div class="card"><h3>Needs your attention</h3>
    <div class="li"><div class="t">Payments to verify</div><div class="a"><a href="#payments">${pendP.length}</a></div></div>
    <div class="li"><div class="t">New registrations</div><div class="a"><a href="#users">${pendU.length}</a></div></div>
    <div class="li"><div class="t">Withdrawals</div><div class="a"><a href="#allrequests">${pendR.length}</a></div></div>
    <div class="li"><div class="t">Family records to verify</div><div class="a"><a href="#families">${unv.length}</a></div></div>
    <div class="li"><div class="t">Duplicate CNIC / B-Form numbers</div><div class="a ${dups.length ? 'bad' : ''}">${dups.length}</div></div>
    ${dups.slice(0, 5).map(([a, b]) => `<div class="sm bad">${esc(a.idNumber)}: ${esc(a.fullName)} & ${esc(b.fullName)}</div>`).join('')}
    ${grown.length ? `<div class="li"><div class="t">Members now 18+ still without their own login<div class="mute xs">${grown.slice(0, 4).map(p => esc(p.fullName)).join(', ')}. Ask them to sign up, then link the account in their family record: their fund moves to them automatically.</div></div><div class="a">${grown.length}</div></div>` : ''}</div>
   <div class="card"><h3>Overdue dues</h3>${defs.slice(0, 8).map(d => `<div class="li"><div class="t"><b>${esc(d.name)}</b><div class="mute sm">${d.months} month(s) since ${esc(L.fmtMonth(d.since))}</div></div><div class="a num bad">${num(d.amount)}</div></div>`).join('') || '<p class="mute sm">Everybody is up to date.</p>'}${defs.length > 8 ? '<a href="#dues">See all</a>' : ''}</div>
   <div class="card"><h3>Trustees</h3>${founders.map(u => `<div class="li"><div class="t"><b>${esc(u.name)}</b>${u.role === 'admin' ? '<span class="tag acc">Admin</span>' : ''}${u.voting ? '<span class="tag ok">Votes</span>' : ''}</div><div class="a num">${num(S.entries.filter(e => !e.cancelled && e.uid === u.uid && ['founderFee', 'votingFee', 'donation', 'endowment'].includes(e.type)).reduce((a, e) => a + e.amount, 0))}</div></div>`).join('') || '<p class="mute sm">Make users Trustees in Users.</p>'}</div>
   <div class="card"><h3>Maximum help today</h3>${Object.keys(OCC).map(k => { const cap = L.capFor(c, st, k), mx = Math.max(0, Math.floor(Math.min(cap, c.occasions[k].pct * st.pool, st.budget) / 1000) * 1000); return `<div class="li"><div class="t">${OCC[k]}<div class="mute sm">limit ${num(cap)} · non-members ${num(L.capFor(c, st, k, false))}</div></div><div class="a num">${num(mx)}</div></div>`; }).join('')}<p class="mute xs">Inflation index ${st.idx.toFixed(2)}. The limit also shrinks automatically if the pool or the yearly budget is small.</p></div>
  </div>`;
};

/* ================= admin: ledger ================= */
const LS = { year: String(new Date().getFullYear()), type: '', q: '' };
VIEWS.ledger = () => {
  const years = [...new Set([String(new Date().getFullYear()), ...S.entries.map(e => String(e.date).slice(0, 4))])].sort().reverse();
  const q = LS.q.toLowerCase();
  const list = S.entries.filter(e => (!LS.year || String(e.date).startsWith(LS.year)) && (!LS.type || e.type === LS.type) && (!q || [e.receiptNo, userName(e.uid), e.donorName, e.personName, personById(e.personId)?.fullName, e.note].join(' ').toLowerCase().includes(q))).slice().reverse();
  let inn = 0, out = 0; for (const e of list) { if (e.cancelled) continue; const t = TYPES[e.type] || {}; if (t.cash > 0) inn += e.amount; if (t.cash < 0) out += e.amount; }
  return `<div class="head"><h2>Ledger</h2><button class="pri" data-act="newEntry">+ New entry</button></div>
  <div class="fs" style="margin-bottom:12px"><select id="lgYear" aria-label="Year">${opt('', 'All years', LS.year)}${years.map(y => opt(y, y, LS.year)).join('')}</select>
   <select id="lgType" aria-label="Type">${opt('', 'All types', LS.type)}${Object.entries(TYPES).map(([k, v]) => opt(k, v.label, LS.type)).join('')}</select>
   <input id="lgQ" placeholder="Search name, receipt or note" value="${esc(LS.q)}" aria-label="Search"></div>
  <div class="card"><div class="sm mute">${list.length} entries · money in ${rs(inn)} · money out ${rs(out)}</div>${list.map(entryRow).join('') || '<p class="mute">No entries.</p>'}</div>`;
};
AFTER.ledger = () => {
  $('#lgYear').addEventListener('change', e => { LS.year = e.target.value; render(); });
  $('#lgType').addEventListener('change', e => { LS.type = e.target.value; render(); });
  $('#lgQ').addEventListener('input', e => { LS.q = e.target.value; schedule(); });
};

function personDatalist() { return `<datalist id="personDL">${S.persons.slice().sort((a, b) => a.fullName < b.fullName ? -1 : 1).map(p => `<option value="${esc(personLabel(p))}">`).join('')}</datalist>`; }
const NEEDS_USER = t => t === 'founderFee' || t === 'votingFee';
const NEEDS_DONOR = t => ['donation', 'endowment', 'poolDonation'].includes(t);
function entryForm(pre = {}) {
  const users = S.users.filter(u => u.status === 'approved').sort((a, b) => a.name < b.name ? -1 : 1);
  openDialog(`<form data-form="entry" data-req="${esc(pre.requestId || '')}" class="dlg" style="padding:0"><div class="dh"><h3>New entry</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>${personDatalist()}
   <p class="sm mute" style="margin:0">Money that members send through the app is recorded from <a href="#payments" data-act="close">Payments</a> after you verify it. Use this form for cash, expenses and corrections.</p>
   <div class="fs">${field('enType', 'Type', `<select id="enType">${Object.entries(TYPES).map(([k, v]) => opt(k, v.label, pre.type || 'monthly')).join('')}</select>`)}
   ${field('enDate', 'Date', inp('enDate', pre.date || today(), 'type="date"'))}</div>
   <div id="enUserW">${field('enUser', 'Member (user account)', `<select id="enUser">${opt('', '')}${users.map(u => opt(u.uid, `${u.name} (${u.userId}) — ${roleLabel(u)}`, pre.uid)).join('')}</select>`)}</div>
   <div id="enDonorW">${field('enDonor', 'Donor name (if not a registered user)', inp('enDonor', pre.donorName || ''))}</div>
   <div id="enPersonW">${field('enPerson', 'Family member (from the record)', inp('enPerson', pre.personId ? personLabel(personById(pre.personId)) : '', 'list="personDL" autocomplete="off" placeholder="Type a name or P- code"'))}</div>
   <div id="enMonthsW" class="fs">${field('enMonth', 'First month', inp('enMonth', L.ymOf(new Date()), 'type="month"'))}${field('enCount', 'How many months', inp('enCount', 1, 'type="number" min="1" max="60"'))}</div>
   <div id="enOccW">${field('enOcc', 'Occasion', `<select id="enOcc">${opt('', '')}${Object.entries(OCC).map(([k, v]) => opt(k, v, pre.occasion)).join('')}</select>`)}</div>
   <div id="enFundW">${field('enFund', 'Special pool fund', `<select id="enFund">${opt('', '')}${S.funds.map(f => opt(f.id, f.title + (f.status === 'collecting' ? '' : ' (closed)'), pre.fundId)).join('')}</select>`)}</div>
   ${field('enAmt', 'Amount (Rs)', inp('enAmt', pre.amount || '', 'type="number" inputmode="numeric" min="1"'))}
   ${field('enNote', 'Note', inp('enNote', pre.note || '', 'placeholder="Bank reference, hospital name, what the expense was for…"'))}
   <div class="info hidden" id="enInfo"></div>
   <label class="chk hidden" id="enOvW"><input type="checkbox" id="enOv"> All Trustees specially approved going above the limit</label>
   <p class="err" id="enErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" id="enSave">Save & make receipt</button></div></form>`,
  () => { const f = ev => entryFields(ev); ['#enType', '#enUser', '#enOcc', '#enDate', '#enMonth', '#enCount', '#enFund'].forEach(s => $(s).addEventListener('change', f)); ['#enPerson', '#enAmt', '#enCount'].forEach(s => $(s).addEventListener('input', f)); $('#enAmt').addEventListener('input', () => { $('#enAmt').dataset.mine = '1'; }); entryFields(); });
}
const monthsFromForm = () => { const s = $('#enMonth').value, n = Math.max(1, Math.min(60, +$('#enCount').value || 1)); return s ? L.monthsRange(s, L.addMonths(s, n - 1)) : []; };
function entryFields() {
  const type = $('#enType').value, t = TYPES[type] || {}, { c, st } = fund();
  $('#enUserW').classList.toggle('hidden', !(NEEDS_USER(type) || NEEDS_DONOR(type)));
  $('#enDonorW').classList.toggle('hidden', !NEEDS_DONOR(type));
  $('#enPersonW').classList.toggle('hidden', !t.person); $('#enOccW').classList.toggle('hidden', !t.occ);
  $('#enMonthsW').classList.toggle('hidden', !t.months); $('#enFundW').classList.toggle('hidden', !t.fund);
  let info = ''; $('#enOvW').classList.add('hidden');
  const p = t.person ? findPerson($('#enPerson').value) : null;
  if (type === 'help') {
    const occ = $('#enOcc').value;
    if (p && occ) { const r = L.eligibility(c, st, p, occ, 0, S.entries); info = r.ok ? `${r.member ? 'Member' : 'Not a member (reduced limits)'} · maximum <b>${rs(r.max)}</b> · can be paid at once ${rs(r.immediate)} · Help Pool ${rs(st.pool)}` : `<span class="bad">${esc(r.reason)}</span>`; $('#enOvW').classList.remove('hidden'); }
    else info = 'Choose the person and the occasion.';
  } else if (type === 'persWithdraw' || type === 'persDonate') {
    info = p ? `Personal fund of ${esc(p.fullName)}: <b>${rs(personalOf(p))}</b>${type === 'persWithdraw' ? ' · only for medical emergency or marriage' : ''}` : 'Choose the member.';
  } else if (t.months) {
    if (p) {
      const ms = monthsFromForm(), total = ms.reduce((a, m) => a + L.rateFor(c, p, m), 0), d = L.personDues(c, p, S.entries);
      info = p.isMember ? `${ms.length} month(s) × ${num(L.rateFor(c, p, ms[0] || L.ymOf(new Date())))} = <b>${rs(total)}</b> · unpaid so far: ${d.unpaid.length} month(s)` : `<span class="bad">${esc(p.fullName)} is not a fund member yet. Record the registration fee first.</span>`;
      if (!$('#enAmt').dataset.mine && type === 'monthly') $('#enAmt').value = total || '';
      if (!$('#enAmt').dataset.mine && type === 'waiver') $('#enAmt').value = total || '';
    } else info = 'Choose the member.';
  } else if (type === 'registration') {
    if (p) { info = p.isMember ? `<span class="bad">Already a member since ${esc(fdate(p.memberSince))}.</span>` : `Registration fee ${rs(L.regFeeFor(c, p))}. The person becomes a fund member from the date of this entry.`; if (!$('#enAmt').dataset.mine) $('#enAmt').value = L.regFeeFor(c, p) || ''; } else info = 'Choose the person.';
  } else if (type === 'founderFee') { info = `Trustee fee ${rs(c.founderFee)}. The user becomes a Trustee.`; if (!$('#enAmt').dataset.mine) $('#enAmt').value = c.founderFee; }
  else if (type === 'votingFee') { info = `Yearly gift to the common fund. ${rs(c.advisorYearly)} in a year: ${L.ADVISOR_TITLE.en}. ${rs(c.votingFee)} in a year: ${L.VOTER_TITLE.en}. The title comes by itself.`; if (!$('#enAmt').dataset.mine) $('#enAmt').value = c.votingFee; }
  else if (type === 'poolDonation' || type === 'poolPayout') { const f = S.funds.find(x => x.id === $('#enFund').value); if (f) { const b = L.specialBalance(S.entries, f.id); info = `${esc(f.title)}: collected ${rs(b.collected)} · paid out ${rs(b.paidOut)} · balance ${rs(b.balance)}`; } else info = 'Choose the special fund.'; }
  else if (type === 'reserveTransfer') { info = `Reserve ${rs(st.reserve)}. Only in a serious emergency, with all Trustees' approval.`; $('#enOvW').classList.remove('hidden'); }
  else if (type === 'expense' || type === 'bankCharge') info = `Help Pool ${rs(st.pool)}. This reduces the common fund.`;
  else if (type === 'endowment') info = 'The whole amount goes to the Reserve and is never spent.';
  else if (type === 'donation') info = 'The whole amount goes to the common fund (30% Reserve, 70% Help Pool).';
  $('#enInfo').innerHTML = info; $('#enInfo').classList.toggle('hidden', !info);
}
async function saveEntry(form, btn) {
  const err = $('#enErr'); err.textContent = '';
  const { c, st } = fund(); const type = $('#enType').value, t = TYPES[type], date = $('#enDate').value, amount = Math.round(+$('#enAmt').value || 0), ov = $('#enOv').checked;
  if (!date) return err.textContent = 'Choose the date.'; if (!(amount > 0)) return err.textContent = 'Enter the amount.';
  const data = { type, date, amount, note: $('#enNote').value.trim(), requestId: form.dataset.req || '', override: ov };
  const after = [];
  if (NEEDS_USER(type) || NEEDS_DONOR(type)) data.uid = $('#enUser').value;
  if (NEEDS_USER(type) && !data.uid) return err.textContent = 'Choose the member.';
  if (NEEDS_DONOR(type)) { data.donorName = $('#enDonor').value.trim(); if (!data.uid && !data.donorName) return err.textContent = 'Choose a member or write the donor\'s name.'; }
  let p = null;
  if (t.person) { p = findPerson($('#enPerson').value); if (!p) return err.textContent = 'Choose the person from the family record.'; Object.assign(data, { personId: p.id, personName: p.fullName, householdId: p.householdId }); }
  if (t.occ) { data.occasion = $('#enOcc').value; if (!data.occasion) return err.textContent = 'Choose the occasion.'; }
  if (t.fund) { data.fundId = $('#enFund').value; if (!data.fundId) return err.textContent = 'Choose the special fund.'; }
  if (type === 'help') {
    if (L.collecting(c) && data.occasion !== 'death') return err.textContent = L.collectMsg(c);
    const r = L.eligibility(c, st, p, data.occasion, 0, S.entries);
    if (amount > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    if (!ov && (!r.ok || amount > r.max)) return err.textContent = r.ok ? `The maximum is ${rs(r.max)}. Tick the special approval box to go above it.` : `${r.reason} Tick the special approval box only if all Trustees agreed.`;
  }
  if (type === 'persWithdraw' || type === 'persDonate') {
    if (!p.isMember) return err.textContent = 'Only fund members have a personal fund.';
    if (amount > personalOf(p)) return err.textContent = `The personal fund has only ${rs(personalOf(p))}.`;
    if (type === 'persWithdraw' && !L.PERSONAL_OCC.includes(data.occasion)) return err.textContent = 'The personal fund can be used only for a medical emergency or marriage.';
  }
  if (t.months) {
    if (!p.isMember) return err.textContent = `${p.fullName} is not a fund member yet. Record the registration fee first.`;
    data.forMonths = monthsFromForm(); const d = L.personDues(c, p, S.entries);
    const already = data.forMonths.filter(m => d.rows.find(r => r.m === m && r.paid) || S.entries.some(e => !e.cancelled && e.personId === p.id && (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening') && (e.forMonths || []).includes(m)));
    if (already.length) return err.textContent = `Already paid or waived: ${already.map(L.fmtMonth).join(', ')}.`;
    const need = data.forMonths.reduce((a, m) => a + L.rateFor(c, p, m), 0);
    if (type === 'monthly' && amount < need) return err.textContent = `${data.forMonths.length} month(s) need at least ${rs(need)}.`;
  }
  if (type === 'registration') { if (p.isMember) return err.textContent = 'This person is already a fund member.'; after.push({ op: 'update', coll: 'persons', id: p.id, data: { isMember: true, memberSince: date.slice(0, 7) + '-01', updatedAt: now() } }); }
  if (type === 'founderFee') after.push({ op: 'update', coll: 'users', id: data.uid, data: { founder: true, voting: true, updatedAt: now() } });
  // titles by yearly gift are given by the background job in a few seconds
  if (type === 'poolPayout') { const b = L.specialBalance(S.entries, data.fundId); if (amount > b.balance) return err.textContent = `The special fund has only ${rs(b.balance)}.`; }
  if ((type === 'expense' || type === 'bankCharge') && amount > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
  if (type === 'reserveTransfer') { if (!ov) return err.textContent = 'Tick the box to confirm all Trustees approved.'; if (amount > st.reserve) return err.textContent = `The Reserve has only ${rs(st.reserve)}.`; }
  await busy(btn, async () => {
    try {
      const id = await addEntry(data);
      if (after.length) await dbApi.batch(after);
      if (data.requestId) await dbApi.update('requests', data.requestId, { status: 'paid', approvedAmount: amount, entryId: id, decidedAt: now(), decidedBy: uid(), updatedAt: now() });
      closeDialog(); toast('Saved. Receipt created.'); setTimeout(() => openReceipt(id), 400);
    } catch (e) { err.textContent = friendly(e); }
  });
}


/* ================= admin: requests ================= */
VIEWS.allrequests = () => {
  const order = { pending: 0, paid: 1, rejected: 2, cancelled: 3 };
  const list = S.requests.filter(r => !X.fileFilter || X.fileFilter(r)).sort((a, b) => (order[a.status] - order[b.status]) || ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
  return `<div class="head"><h2>Withdrawals</h2><button class="pri" data-act="newRequest">+ New withdrawal for a family member</button></div>${X.folderBar?.() || ''}<div class="card">${list.map(r => requestRow(r, true)).join('') || '<p class="mute">No withdrawals yet.</p>'}</div>`;
};
function reviewRequest(id) {
  const r = S.requests.find(x => x.id === id); if (!r) return;
  const p = personById(r.personId), h = hhById(r.householdId), { c, st } = fund();
  const persWanted = r.personalAmount || 0;
  const el = p ? L.eligibility(c, st, p, r.occasion, Math.max(0, r.amountNeeded - persWanted), S.entries) : null;
  const bal = p ? personalOf(p) : 0, persOk = !!(p && p.isMember && L.PERSONAL_OCC.includes(r.occasion));
  const sugP = persOk ? Math.min(persWanted, bal) : 0, sugC = el?.ok ? Math.min(el.max, Math.max(0, r.amountNeeded - sugP)) : 0;
  openDialog(`<div class="dh"><h3>${esc(OCC[r.occasion] || '')} request</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
   <div class="kv sm" style="color:inherit"><span>For</span><span>${esc(p?.fullName || r.personName || '')} ${p ? pcode(p) : ''}</span><span>Fund member</span><span>${p?.isMember ? 'Yes' : 'No (reduced limits)'}</span><span>Household</span><span>${esc(h?.name || '')}</span><span>Requested by</span><span>${esc(userName(r.uid))}</span><span>Total needed</span><span>${rs(r.amountNeeded)}</span><span>Wants from own fund</span><span>${rs(persWanted)}</span><span>Personal fund balance</span><span>${rs(bal)}</span><span>Status</span><span>${esc(r.status)}</span></div>
   ${r.details ? `<div class="info">${esc(r.details)}</div>` : ''}
   ${el ? `<div class="info"><b class="${el.ok ? 'ok' : 'bad'}">${el.ok ? 'Eligible for common-fund help' : 'Not eligible for common-fund help: ' + esc(el.reason)}</b><br>Maximum ${rs(el.max)} · at once ${rs(el.immediate)} · rest after Trustees' vote ${rs(el.later)}<br><span class="mute">Limit ${num(el.cap)} · ${Math.round(c.occasions[r.occasion].pct * 100)}% of Help Pool ${num(el.poolShare)} · budget left ${num(st.budget)} · member for ${el.onRecord} months · overdue months ${el.dues?.overdue.length || 0} · help received before ${num(el.hs.total)}</span></div>` : '<div class="info bad">This person is no longer in the record.</div>'}
   ${r.status === 'pending' ? `<div class="fs">${field('rvPers', 'Pay from the member\'s own personal fund (Rs)', inp('rvPers', sugP || '', 'type="number" inputmode="numeric" min="0"' + (persOk ? '' : ' disabled')))}${field('rvAmt', 'Pay from the common fund (Rs)', inp('rvAmt', sugC || '', 'type="number" inputmode="numeric" min="0"'))}${field('rvNote', 'Note to the member', inp('rvNote', ''))}</div>
   <label class="chk"><input type="checkbox" id="rvOv"> All Trustees specially approved going above the limit</label>
   <div class="row"><button class="pri" data-act="approveReq" data-r="${esc(r.id)}">Approve & record payment</button><button class="danger" data-act="rejectReq" data-r="${esc(r.id)}">Not approve</button></div>` : ''}
   <p class="err" id="rvErr"></p>`);
}
async function approveReq(id, btn) {
  const r = S.requests.find(x => x.id === id), err = $('#rvErr'); err.textContent = '';
  const p = personById(r.personId), { c, st } = fund();
  const pers = Math.round(+$('#rvPers').value || 0), com = Math.round(+$('#rvAmt').value || 0), note = $('#rvNote').value.trim(), ov = $('#rvOv').checked;
  if (!p) return err.textContent = 'This person is no longer in the record.';
  if (!(pers + com > 0)) return err.textContent = 'Enter the amount to pay.';
  if (pers > 0) {
    if (!p.isMember || !L.PERSONAL_OCC.includes(r.occasion)) return err.textContent = 'The personal fund can be used only by a member, for a medical emergency or marriage.';
    if (pers > personalOf(p)) return err.textContent = `The personal fund has only ${rs(personalOf(p))}.`;
  }
  if (com > 0) {
    const el = L.eligibility(c, st, p, r.occasion, 0, S.entries);
    if (com > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    { const hm = L.headMsg(c, S.entries, st, r.occasion, r.outside, com); if (hm) return err.textContent = hm; }
    if (com > L.caseCeiling(c, st)) return err.textContent = `No single case can take more than ${rs(L.caseCeiling(c, st))} (${Math.round((c.caseMaxPct ?? 0.2) * 100)}% of the Help Pool), so the fund can still meet the next emergency. The % is in Fund settings.`;
    if (!ov && (!el.ok || com > el.max)) return err.textContent = el.ok ? `The maximum from the common fund is ${rs(el.max)}. Tick the special approval box to go above it.` : `${el.reason} Tick the special approval box only if all Trustees agreed.`;
  }
  await busy(btn, async () => {
    try {
      const ids = [], code = id.slice(0, 6).toUpperCase();
      if (pers > 0) ids.push(await addEntry({ id: id + '-p', type: 'persWithdraw', date: today(), amount: pers, personId: p.id, occasion: r.occasion, requestId: id, note: `Request ${code}: from own fund` }));
      if (com > 0) ids.push(await addEntry({ id: id + '-h', type: 'help', date: today(), amount: com, personId: p.id, occasion: r.occasion, requestId: id, override: ov, note: `Request ${code}` }));
      await dbApi.update('requests', id, { status: 'paid', approvedAmount: pers + com, entryIds: ids, adminNote: note, decidedAt: now(), decidedBy: uid(), updatedAt: now() });
      await X.autoRaise?.(r, p, pers + com);
      X.notify?.(r.uid, 'Your withdrawal was approved', `${OCC[r.occasion] || ''} for ${p.fullName}: ${rs(pers + com)} paid${pers && com ? ` (${rs(pers)} from the personal fund, ${rs(com)} from the common fund)` : ''}.`, 'request');
      closeDialog(); toast('Payment recorded. Receipt created.'); setTimeout(() => openReceipt(ids[ids.length - 1]), 400);
    } catch (e) { err.textContent = friendly(e); }
  });
}
async function rejectReq(id) {
  const note = $('#rvNote').value.trim(); if (!note) return $('#rvErr').textContent = 'Write a short reason in the note.';
  try { const r = S.requests.find(x => x.id === id); await dbApi.update('requests', id, { status: 'rejected', adminNote: note, decidedAt: now(), decidedBy: uid(), updatedAt: now() }); X.notify?.(r.uid, 'Your withdrawal was not approved', note, 'request'); closeDialog(); toast('Withdrawal marked as not approved.'); } catch (e) { $('#rvErr').textContent = friendly(e); }
}


/* ================= admin: families ================= */
const FS = { q: '', only: '' };
// v9.3: the Trustees' read-only list of every member's phone and address (no CNIC), published by the Chairman's app
VIEWS.contacts = () => {
  if (!S.me?.founder || isAdmin()) return '<div class="card"><p class="mute">Only the Trustees see this list.</p></div>';
  const q = (S.ctQ || '').toLowerCase(), all = S.contacts?.list || [];
  const list = all.filter(c => !q || [c.name, c.household, c.phone, c.city, c.address].join(' ').toLowerCase().includes(q));
  const Y = String(new Date().getFullYear()), giv = c => { let tot = 0, yr = 0, n = 0; for (const e of ctRows(c)) { if (e.amount <= 0 || !GIVE_T.includes(e.type)) continue; tot += e.amount; n++; if (String(e.date).startsWith(Y)) yr += e.amount; } return { tot, yr, n }; };
  return `<div class="card"><h2>Member records</h2><p class="mute sm">Phone, address and what each member has given, for the Trustees only (read only). To change a detail, ask the Chairman or the member.</p>
    <input id="ctQ" type="search" placeholder="Search by name, phone or city" aria-label="Search contacts" value="${esc(S.ctQ || '')}"></div>
   <div class="card" id="ctList">${list.map(c => `<div class="li"><div class="t"><b>${esc(c.name)}</b>${c.relation ? ` <span class="mute xs">${esc(c.relation)}</span>` : ''}${c.household ? `<div class="mute xs">${esc(c.household)}</div>` : ''}<div class="sm">🏠 ${esc([c.address, c.city].filter(Boolean).join(', ') || '—')}</div>${(g => g.n ? `<div class="sm">💚 <span>Given</span> ${rs(g.tot)} · <span>this year</span> ${rs(g.yr)} <button type="button" class="sm" data-act="ctRec" data-id="${esc(c.id)}">📄 <span>Record</span></button></div>` : '<div class="xs mute">Nothing given yet</div>')(giv(c))}</div><div class="a">${c.phone ? `<a class="btn sm" href="tel:${esc(c.phone.replace(/[^0-9+]/g, ''))}">📞 ${esc(c.phone)}</a>` : '<span class="mute xs">No phone</span>'}</div></div>`).join('') || `<p class="mute">${all.length ? 'Nobody matches.' : 'The list will appear here after the Chairman opens the app.'}</p>`}</div>`;
};
// what a member has given: their own entries (by person) and gifts in their own name (by user)
const GIVE_T = ['monthly', 'registration', 'founderFee', 'votingFee', 'donation', 'endowment', 'persDonate', 'opening'];
const ctRows = c => (S.cEntries || []).filter(e => !e.cancelled && (e.personId === c.id || (c.uid && e.uid === c.uid && !e.personId)));
ACT.ctRec = t => { const c = (S.contacts?.list || []).find(x => x.id === t.dataset.id); if (!c) return;
  const rows = ctRows(c).filter(e => GIVE_T.includes(e.type) && e.amount > 0).sort((a, b) => (a.date < b.date ? 1 : -1));
  openDialog(`<div class="dh"><h3>${esc(c.name)}: <span>what they gave</span></h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    ${rows.map(e => `<div class="li"><div class="t">${esc(L.TYPES[e.type]?.label || e.type)}<div class="mute xs">${esc(fdate(e.date))}${e.receiptNo ? ' · ' + esc(e.receiptNo) : ''}${(e.forMonths || []).length ? ' · ' + esc(e.forMonths.join(', ')) : ''}</div></div><div class="a num">${num(e.amount)}</div></div>`).join('') || '<p class="mute">Nothing yet.</p>'}
    <p class="sm"><b><span>Total</span>: ${rs(rows.reduce((a, e) => a + e.amount, 0))}</b></p>`); };
AFTER.contacts = () => { $('#ctQ')?.addEventListener('input', e => { S.ctQ = e.target.value; const p = e.target.selectionStart; S.lastView = ''; render(); const n = $('#ctQ'); n?.focus(); try { n?.setSelectionRange(p, p); } catch (x) {} }); };
VIEWS.families = () => {
  const q = FS.q.toLowerCase();
  const match = p => !q || [p.fullName, p.fatherHusbandName, p.idNumber, pcode(p), p.phone].join(' ').toLowerCase().includes(q);
  let hs = S.households.slice();
  if (q || FS.only) hs = hs.filter(h => { const ps = S.persons.filter(p => p.householdId === h.id); return (!q || h.name.toLowerCase().includes(q) || hcode(h).toLowerCase().includes(q) || ps.some(match)) && (!FS.only || ps.some(p => !p.verified)); });
  const roots = q || FS.only ? hs : hs.filter(h => !h.parentHouseholdId || !hhById(h.parentHouseholdId));
  const tree = h => `<div>${familyRow(h)}${q || FS.only ? '' : `<div class="tree">${S.households.filter(k => k.parentHouseholdId === h.id).map(tree).join('')}</div>`}</div>`;
  const alive = S.persons.filter(p => !p.deathDate).length;
  // households whose head should be the male member (husband or father)
  const headFix = S.households.map(h => { const ps = S.persons.filter(x => x.householdId === h.id && !x.deathDate), head = ps.filter(x => x.relation === 'Head'), man = ps.filter(x => x.gender === 'Male' && L.isAdultNow(x) && x.dob).sort((a, b) => a.dob < b.dob ? -1 : 1)[0];
    return (head.length !== 1 || (head[0].gender === 'Female' && man)) ? { h, man, head } : null; }).filter(Boolean);
  const headNote = headFix.length ? `<div class="banner"><b>Family head:</b> <span>the head of each family is its male member. Please check:</span> ${headFix.slice(0, 6).map(x => `<span data-notr>${esc(x.h.name)}</span>${x.man ? ` (<span>make</span> <span data-notr>${esc(x.man.fullName)}</span> <span>the Head</span>)` : ''}`).join(', ')}. <span>Where there is no adult man, the eldest woman stays the head.</span></div>` : '';
  return headNote + `<div class="head"><h2>Family record</h2><button class="pri" data-act="newHousehold">+ Household</button><button data-act="exportFamily">Export (CSV)</button></div>
  <p class="mute sm" style="margin-top:0">${S.households.length} households · ${S.persons.length} people (${alive} living) · ${S.persons.filter(p => !p.verified).length} not verified. Married children branch into their own households, shown under their parents.</p>
  <div class="fs" style="margin-bottom:12px"><input id="fmQ" placeholder="Search name, CNIC, B-Form, code" value="${esc(FS.q)}" aria-label="Search family"><label class="chk" style="margin:0"><input type="checkbox" id="fmOnly"${FS.only ? ' checked' : ''}> Only households with unverified records</label></div>
  <div class="card">${roots.map(tree).join('') || '<p class="mute">No households yet.</p>'}</div>`;
};
AFTER.families = () => { $('#fmQ').addEventListener('input', e => { FS.q = e.target.value; schedule(); }); $('#fmOnly').addEventListener('change', e => { FS.only = e.target.checked ? '1' : ''; render(); }); };
function familyRow(h) {
  const ps = S.persons.filter(p => p.householdId === h.id), unv = ps.filter(p => !p.verified).length;
  return `<div class="li tap" data-hh="${esc(h.id)}" tabindex="0" role="button"><div class="t"><b>${esc(h.name)}</b><span class="tag">${hcode(h)}</span>${unv ? `<span class="tag acc">${unv} to verify</span>` : ''}<div class="mute sm">${ps.length} people · managed by ${esc(userName(h.ownerUid) || 'no user')}${h.city ? ' · ' + esc(h.city) : ''}</div></div></div>`;
}
function openHousehold(id) {
  const h = hhById(id); if (!h) return;
  openDialog(`<div class="dh"><h3>Household</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>${householdCard(h, true)}
   <div class="row"><button data-act="verifyAll" data-h="${esc(h.id)}">Verify all members</button><button class="danger" data-act="delHousehold" data-h="${esc(h.id)}">Delete household</button></div>`);
}

/* ================= admin: users ================= */
const US = { tab: 'pending' };
VIEWS.users = () => {
  const counts = { pending: 0, approved: 0, blocked: 0 }; for (const u of S.users) counts[u.status] = (counts[u.status] || 0) + 1;
  const list = S.users.filter(u => u.status === US.tab).sort((a, b) => a.name < b.name ? -1 : 1);
  const given = u => S.entries.filter(e => !e.cancelled && e.uid === u.uid && L.TYPES[e.type]?.cash > 0).reduce((a, e) => a + e.amount, 0);
  return `<h2 style="margin-bottom:12px">Users</h2><div class="row" style="margin-bottom:12px">${['pending', 'approved', 'blocked'].map(k => `<button data-act="userTab" data-t="${k}" ${US.tab === k ? 'class="pri"' : ''}>${k[0].toUpperCase() + k.slice(1)} (${counts[k] || 0})</button>`).join('')}</div>
  <div class="card">${list.map(u => `<div class="li tap" data-user="${esc(u.uid)}" tabindex="0" role="button"><div class="t"><b>${esc(u.name)}</b><span class="tag">${esc(u.userId)}</span><span class="tag ${u.role === 'admin' ? 'acc' : ''}">${esc(roleLabel(u))}</span>${u.verifier ? '<span class="tag acc">Verification Officer</span>' : ''}<div class="mute sm">${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}${u.occStatus ? ' · ' + esc(STATUSES[u.occStatus] || '') : ''}</div></div><div class="a num">${num(given(u))}<div class="mute xs">paid in</div></div></div>`).join('') || '<p class="mute">Nobody here.</p>'}</div>`;
};
function openUser(id) {
  const u = S.users.find(x => x.uid === id); if (!u) return;
  const hs = S.households.filter(h => h.ownerUid === u.uid), mine = S.persons.find(p => p.userUid === u.uid);
  const sugg = !mine && u.cnic ? S.persons.find(p => !p.userUid && p.idNumber === u.cnic) : null;
  const paid = S.entries.filter(e => !e.cancelled && e.uid === u.uid && L.TYPES[e.type]?.cash > 0).reduce((a, e) => a + e.amount, 0);
  openDialog(`<form data-form="user" data-u="${esc(u.uid)}" class="dlg" style="padding:0"><div class="dh"><h3>${esc(u.name)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
   <div class="kv sm" style="color:inherit"><span>User ID</span><span>${esc(u.userId)}</span><span>Email</span><span>${esc(u.email)}</span><span>Mobile</span><span>${esc(u.phone || '')}</span><span>CNIC</span><span>${esc(u.cnic || '')}</span><span>Does</span><span>${esc(STATUSES[u.occStatus] || '')}${u.designation ? ' · ' + esc(u.designation) : ''}</span><span>Marital status</span><span>${esc(u.maritalStatus || '')}</span><span>Households</span><span>${hs.map(h => esc(h.name)).join(', ') || '—'}</span><span>Paid into the fund</span><span>${rs(paid)}</span></div>
   <div class="fs">${field('uStatus', 'Status', `<select id="uStatus">${['pending', 'approved', 'blocked'].map(k => opt(k, k[0].toUpperCase() + k.slice(1), u.status)).join('')}</select>`)}
   ${field('uRole', 'Role', `<select id="uRole">${opt('member', 'Member', u.role)}${opt('admin', 'Admin (full control)', u.role)}</select>`)}
   ${field('uLink', 'This user\'s own family record', `<select id="uLink">${opt('', '— none —', mine?.id || '')}${S.persons.filter(p => !p.userUid || p.userUid === u.uid).sort((a, b) => a.fullName < b.fullName ? -1 : 1).map(p => opt(p.id, `${p.fullName} ${pcode(p)}${p.idNumber ? ' · ' + p.idNumber : ''}`, mine?.id || '')).join('')}</select>`)}</div>
   ${sugg ? `<div class="info">Same CNIC as <b>${esc(sugg.fullName)}</b> ${pcode(sugg)}. <button type="button" data-act="pickLink" data-p="${esc(sugg.id)}">Link to this record</button></div>` : ''}
   <label class="chk"><input type="checkbox" id="uFounder"${u.founder ? ' checked' : ''}> Founder Trustee (sees the fund, votes always)</label>
   <label class="chk"><input type="checkbox" id="uVer"${u.verifier ? ' checked' : ''}> 🔎 Verification Officer (checks each case's documents and amount before it is put up)</label>
   ${field('uTitle', 'Title by yearly gift', `<select id="uTitle">${opt('auto', 'Automatic, by gifts to the common fund' + (u.title ? ' (now: ' + (u.title === 'council' ? L.VOTER_TITLE.en : L.ADVISOR_TITLE.en) + ')' : ''), u.titleSet || 'auto')}${opt('council', L.VOTER_TITLE.en + ' (set by the Chairman)', u.titleSet === 'advisor' ? 'council' : u.titleSet)}${opt('none', 'No title (set by the Chairman)', u.titleSet)}</select>`)}
   <p class="sm mute" style="margin:0">Titles come by themselves from gifts to the common fund. Use these only to correct a record; the app updates the title within a few seconds.</p>
   <p class="err" id="uErr"></p><div class="row"><button type="button" data-act="close">Cancel</button>${u.status === 'pending' ? `<button type="button" data-act="startVote" data-u="${esc(u.uid)}">Put to a vote</button>` : ''}<button class="pri">Save</button></div></form>`);
}
async function saveUser(form) {
  const id = form.dataset.u, err = $('#uErr'), u = S.users.find(x => x.uid === id);
  if (id === uid() && $('#uRole').value !== 'admin' && !superAdmin()) { if (!confirmLocal('You are removing your own admin role.')) return; }
  const founder = $('#uFounder').checked, titleSet = $('#uTitle').value;
  if (S.me?.acting && !superAdmin()) return toast('An acting Chairman cannot change roles or titles. The Chairman does this when he is back.');
  const ops = [{ op: 'update', coll: 'users', id, data: { status: $('#uStatus').value, role: $('#uRole').value, founder, titleSet, verifier: !!$('#uVer')?.checked, ...(founder ? { voting: true } : {}), memberType: founder ? 'founder' : 'member', updatedAt: now() } }];
  const want = $('#uLink').value, cur = S.persons.find(p => p.userUid === id);
  if ((cur?.id || '') !== want) {
    if (cur) ops.push({ op: 'update', coll: 'persons', id: cur.id, data: { userUid: '', updatedAt: now() } });
    const p = personById(want);
    if (p) {
      ops.push({ op: 'update', coll: 'persons', id: p.id, data: { userUid: id, updatedAt: now() } });
      const hh = hhById(p.householdId);
      if (hh && p.relation === 'Head' && hh.parentHouseholdId && hh.ownerUid !== id && L.isAdultNow(p)) {   // a married child's own household moves to their own account
        ops.push({ op: 'update', coll: 'households', id: hh.id, data: { ownerUid: id, updatedAt: now() } });
        for (const q of S.persons.filter(q => q.householdId === hh.id)) ops.push({ op: 'update', coll: 'persons', id: q.id, data: { ownerUid: id } });
      }
    }
  }
  try { await dbApi.batch(ops); if (u.status !== 'approved' && $('#uStatus').value === 'approved') X.notify?.(id, 'Welcome', 'Your account is approved. Add your family record, then pay the registration fee under Pay › Membership.', 'info'); closeDialog(); toast('User updated.'); } catch (e) { err.textContent = friendly(e); }
}
const confirmLocal = msg => window.confirm(msg + ' Continue?');


/* ================= admin: reports ================= */
const RS = { year: String(new Date().getFullYear()) };
VIEWS.reports = () => {
  const { c, st } = fund(), y0 = L.startYear(c), E = L.live(S.entries).filter(e => !e.fundId), Y = +RS.year;
  const years = []; for (let y = Math.max(st.Y, y0); y >= y0; y--) years.push(String(y));
  const gr = []; let res = +c.openingReserve || 0, pool = +c.openingPool || 0, i = 0;
  for (let y = y0; y <= st.Y; y++) { let helped = 0; while (i < E.length && +String(E[i].date).slice(0, 4) <= y) { const e = E[i++]; res += e.reserve || 0; pool += e.pool || 0; if (e.type === 'help' && +String(e.date).slice(0, 4) === y) helped += e.amount; } gr.push({ y, total: res + pool, helped }); }
  const mx = Math.max(1, ...gr.map(g => g.total));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let run = (+c.openingReserve || 0) + (+c.openingPool || 0); for (const e of E) if (+String(e.date).slice(0, 4) < Y) run += (e.reserve || 0) + (e.pool || 0);
  const T = [0, 0, 0, 0, 0];
  const mrows = months.map((m, k) => {
    let a = 0, f = 0, d = 0, h = 0, ex = 0;
    for (const e of E) { if (+String(e.date).slice(0, 4) !== Y || +String(e.date).slice(5, 7) !== k + 1) continue; run += (e.reserve || 0) + (e.pool || 0);
      if (e.type === 'monthly') a += e.amount; else if (['registration', 'founderFee', 'votingFee'].includes(e.type)) f += e.amount; else if (e.type === 'donation' || e.type === 'endowment') d += e.amount; else if (e.type === 'help') h += e.amount; else if (e.type === 'expense' || e.type === 'bankCharge') ex += e.amount; }
    [a, f, d, h, ex].forEach((v, j) => T[j] += v); const fut = new Date(Y, k, 1) > new Date();
    return `<tr><td>${m}</td><td>${num(a)}</td><td>${num(f)}</td><td>${num(d)}</td><td>${num(h)}</td><td>${num(ex)}</td><td>${fut ? '' : num(run)}</td></tr>`;
  }).join('');
  const mem = S.persons.filter(p => p.isMember).sort((a, b) => a.fullName < b.fullName ? -1 : 1);
  return `<div class="head"><h2>Reports</h2><select id="rpYear" aria-label="Year" style="max-width:140px">${years.map(y => opt(y, y, RS.year)).join('')}</select></div>
  <div class="card"><h3>Common fund growth, year by year</h3><div style="margin-top:10px">${gr.map(g => `<div class="yb"><span>${g.y}</span><div class="bx"><i style="width:${Math.max(0, g.total / mx * 100)}%"></i></div><span class="num">${num(g.total)}</span></div>`).join('')}</div><p class="mute xs">Reserve + Help Pool at the end of each year. Personal funds and special funds are not included.</p></div>
  <div class="card"><h3>Month by month — ${Y}</h3><div class="scroll"><table><tr><th>Month</th><th>Monthly</th><th>Fees</th><th>Donations</th><th>Help paid</th><th>Expenses</th><th>Common fund at month end</th></tr>${mrows}<tr><th>Total</th>${T.map(v => `<th>${num(v)}</th>`).join('')}<th></th></tr></table></div><p class="mute xs">"Monthly" is the full amount members pay; 30% of it joins the common fund and 70% stays in the member's personal fund.</p></div>
  <div class="card"><h3>Members: dues and personal funds</h3><div class="scroll"><table><tr><th>Member</th><th>Monthly</th><th>Months paid</th><th>Overdue months</th><th>Overdue (Rs)</th><th>Given to common</th><th>Personal fund</th></tr>${mem.map(p => { const d = L.personDues(c, p, S.entries); return `<tr><td>${esc(p.fullName)}</td><td>${num(L.rateFor(c, p, L.ymOf(new Date())))}</td><td>${d.paidMonths}</td><td class="${d.overdue.length ? 'r' : ''}">${d.overdue.length}</td><td class="${d.overdueAmt ? 'r' : ''}">${num(d.overdueAmt)}</td><td>${num(d.commonGiven)}</td><td>${num(d.personal)}</td></tr>`; }).join('') || '<tr><td colspan="7">No members yet.</td></tr>'}</table></div></div>
  <div class="card"><h3>Help by occasion</h3><div class="scroll"><table><tr><th>Occasion</th><th>Cases ${Y}</th><th>Amount ${Y}</th><th>Cases (all)</th><th>Amount (all)</th></tr>${Object.keys(OCC).map(k => { let a = 0, b = 0, ca = 0, ba = 0; for (const e of E) if (e.type === 'help' && e.occasion === k) { ca++; ba += e.amount; if (+String(e.date).slice(0, 4) === Y) { a++; b += e.amount; } } return `<tr><td>${OCC[k]}</td><td>${a}</td><td>${num(b)}</td><td>${ca}</td><td>${num(ba)}</td></tr>`; }).join('')}</table></div></div>
  ${X.yearReportCard ? X.yearReportCard(Y, S.entries, true) : ''}
  <div class="card"><h3>Export</h3><p class="sm mute">Spreadsheet files for your own records. The full backup and restore are under <a href="#backup">Backup</a>.</p>
   <div class="row"><button data-act="exportLedger">Ledger (CSV)</button><button data-act="exportFamily">Family record (CSV)</button><button data-act="exportFamilyFunds">Family funds (CSV)</button></div></div>`;
};
AFTER.reports = () => {
  $('#rpYear').addEventListener('change', e => { RS.year = e.target.value; render(); });
};
const csvRow = r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',');
function exportLedger() {
  const rows = [['Transaction ID', 'Receipt', 'Date', 'Type', 'Member / donor', 'Person', 'Household', 'Occasion', 'Months', 'Amount', 'To common', 'To personal', 'Reserve', 'Help Pool', 'Special fund', 'Note', 'Cancelled']];
  for (const e of S.entries) rows.push([L.txnId(e), e.receiptNo, e.date, TYPES[e.type]?.label, userName(e.uid) || e.donorName, personById(e.personId)?.fullName || e.personName, hhById(e.householdId)?.name, OCC[e.occasion] || '', (e.forMonths || []).join(' '), e.amount, e.common, e.personal, e.reserve, e.pool, S.funds.find(f => f.id === e.fundId)?.title || '', e.note, e.cancelled ? 'Yes' : '']);
  download(`ledger-${today()}.csv`, '\ufeff' + rows.map(csvRow).join('\r\n'), 'text/csv');
}
function exportFamily() {
  const rows = [['Person code', 'Full name', 'Relation', 'Gender', 'Date of birth', 'ID type', 'ID number', 'Father/husband', 'Marital status', 'Married on', 'Spouse', 'Mobile', 'Status', 'Designation', 'Fund member', 'Member since', 'Date of death', 'Verified', 'On record since', 'Household code', 'Household', 'Branched from', 'Managed by']];
  for (const p of S.persons) { const h = hhById(p.householdId), par = hhById(h?.parentHouseholdId); rows.push([pcode(p), p.fullName, p.relation, p.gender, p.dob, p.idType, p.idNumber, p.fatherHusbandName, p.maritalStatus, p.marriedOn, p.spouseName, p.phone, STATUSES[p.status] || '', p.occupation, p.isMember ? 'Yes' : 'No', p.memberSince, p.deathDate, p.verified ? 'Yes' : 'No', p.registeredOn, hcode(h), h?.name, par?.name || '', userName(h?.ownerUid)]); }
  download(`family-record-${today()}.csv`, '\ufeff' + rows.map(csvRow).join('\r\n'), 'text/csv');
}
const plain = o => JSON.parse(JSON.stringify(o, (k, v) => (v && typeof v === 'object' && typeof v.toDate === 'function') ? { __ts: v.toDate().toISOString() } : v));
const revive = o => JSON.parse(JSON.stringify(o), (k, v) => (v && typeof v === 'object' && v.__ts) ? new Date(v.__ts) : v);
async function backup() {
  const counters = await dbApi.get('counters', 'receipts').catch(() => null);
  const usernames = await dbApi.all('usernames').catch(() => []);
  const data = { app: 'family-welfare-fund', version: 2, at: new Date().toISOString(), config: S.cfgRaw, counters, users: S.users, usernames, households: S.households, persons: S.persons, entries: S.entries, requests: S.requests, payments: S.payments, notifications: S.notes, polls: S.polls, specialFunds: S.funds };
  download(`fund-backup-${today()}.json`, JSON.stringify(plain(data), null, 1), 'application/json');
}
async function restore(file) {
  const msg = $('#bkMsg'); let o;
  try { o = revive(JSON.parse(await file.text())); } catch (e) { msg.textContent = 'This is not a valid backup file.'; return; }
  if (o.app !== 'family-welfare-fund') { msg.textContent = 'This backup is not from this app.'; return; }
  const typed = window.prompt(`Restore ${o.users?.length || 0} users, ${o.persons?.length || 0} people and ${o.entries?.length || 0} entries from ${o.at?.slice(0, 10)}? Type RESTORE to continue.`);
  if (typed !== 'RESTORE') { msg.textContent = 'Restore cancelled.'; return; }
  const ops = [];
  const put = (coll, list) => (list || []).forEach(x => { const { id, ...d } = x; ops.push({ op: 'set', coll, id: id || d.uid, data: d }); });
  if (o.config) { const { id, ...d } = o.config; ops.push({ op: 'set', coll: 'config', id: 'main', data: d }); }
  if (o.counters) { const { id, ...d } = o.counters; ops.push({ op: 'set', coll: 'counters', id: 'receipts', data: d }); }
  put('users', o.users); put('usernames', o.usernames); put('households', o.households); put('persons', o.persons); put('entries', o.entries); put('requests', o.requests); put('payments', o.payments); put('notifications', o.notifications); put('polls', o.polls); put('specialFunds', o.specialFunds);
  msg.textContent = 'Restoring…';
  try { await dbApi.batch(ops); msg.textContent = `Restored ${ops.length} records.`; } catch (e) { msg.textContent = friendly(e); }
}

/* ================= admin: settings ================= */
VIEWS.settings = () => {
  const c = cfg(), y0 = L.startYear(c), Y = new Date().getFullYear(), A = c.accounts;
  let infl = ''; for (let y = y0 + 1; y <= Math.max(Y, y0) + 5; y++) { const v = c.inflation[y]; infl += `<tr><td>${y}</td><td><input id="si_${y}" type="number" step="0.1" placeholder="${+(c.defaultInflation * 100).toFixed(2)}" value="${v === undefined || v === null || v === '' ? '' : +(v * 100).toFixed(2)}" style="min-height:38px;padding:6px 8px"></td><td>${L.indexFor(c, y).toFixed(2)}</td></tr>`; }
  return `<h2 style="margin-bottom:12px">Settings</h2><form class="card" data-form="settings">
   <h3 style="margin-bottom:8px">Fund</h3><div class="fs">${field('sName', 'Fund name', inp('sName', c.fundName))}${field('sStart', 'Fund start date', inp('sStart', c.startDate, 'type="date"'))}
   ${field('sChair', 'Chair', inp('sChair', c.chair))}${field('sTreas', 'Treasurer (printed on receipts)', inp('sTreas', c.treasurer))}${field('sAud', 'Auditor', inp('sAud', c.auditor))}</div>
   <h3 style="margin:20px 0 8px">What members pay</h3><div class="fs">
   ${field('sMS', 'Monthly: adult with income (Rs)', inp('sMS', c.monthlyStandard, 'type="number"'))}${field('sMR', 'Monthly: under 18, student, housewife, unemployed (Rs)', inp('sMR', c.monthlyReduced, 'type="number"'))}
   ${field('sRF', 'Registration fee, adult (Rs)', inp('sRF', c.regFee, 'type="number"'))}${field('sRFC', 'Registration fee, under 18 (Rs)', inp('sRFC', c.regFeeChild, 'type="number"'))}
   ${field('sCP', 'Share of each monthly payment that goes to the common fund (%)', inp('sCP', Math.round(c.commonPct * 100), 'type="number"'))}${field('sDD', 'Dues must be paid by day of the month', inp('sDD', c.dueDay, 'type="number" min="1" max="28"'))}
   ${field('sFF', 'Trustee amount: given to the common fund within the offer window, or as a Trustee fee (Rs)', inp('sFF', c.founderFee, 'type="number"'))}${field('sBD', 'Announce donations of at least (Rs)', inp('sBD', c.bigDonation, 'type="number"'))}
   ${field('sHStreak', 'Account health: points back for every 12 months on time', inp('sHStreak', c.healthStreakPts ?? 5, 'type="number" min="0" max="50"'))}${field('sHLate', 'Account health: points off for each late month', inp('sHLate', c.healthLatePts ?? 5, 'type="number" min="0" max="50"'))}${field('sHDon', 'Account health: Rs given to the common fund for 5 points back', inp('sHDon', c.healthDonStep ?? 500, 'type="number" min="100"'))}${field('sACut', 'Each month of unpaid dues lowers the help limit by (%)', inp('sACut', Math.round((c.arrearsCutPct ?? 0.2) * 100), 'type="number" min="0" max="100"'))}${field('sAFloor', 'The limit always stays above a non-member\'s by (%)', inp('sAFloor', Math.round((c.arrearsFloorPlus ?? 0.1) * 100), 'type="number" min="0" max="100"'))}</div>
   <p class="sm mute" style="margin:10px 0 4px">Pay the reduced monthly amount if the person's status is:</p><div class="row">${Object.entries(STATUSES).filter(([k]) => k !== 'child').map(([k, v]) => `<label class="chk" style="margin-right:12px"><input type="checkbox" data-red="${k}"${c.reducedStatuses.includes(k) ? ' checked' : ''}> ${esc(v)}</label>`).join('')}</div><p class="sm mute" style="margin:4px 0 0">Anyone under 18 always pays the reduced amount.</p>
   <h3 style="margin:20px 0 8px">How the common fund is used</h3><div class="fs">
   ${field('sYI', 'Yearly limit: share of the year\'s new money (%)', inp('sYI', Math.round((c.yearIncomePct ?? 0.6) * 100), 'type="number" min="0" max="100"'))}${field('sSV', 'Yearly limit: share of earlier savings (%)', inp('sSV', Math.round((c.savingsPct ?? 0.05) * 100), 'type="number" min="0" max="50"'))}
   ${field('sHM', 'Marriage head (parts of the yearly limit)', inp('sHM', Math.round((c.headPct?.marriage ?? 0.15) * 100), 'type="number" min="0" max="100"'))}${field('sHD', 'Medical head (parts)', inp('sHD', Math.round((c.headPct?.medical ?? 0.25) * 100), 'type="number" min="0" max="100"'))}
   ${field('sHO', 'Others head: death, help outside, expenses (parts)', inp('sHO', Math.round((c.headPct?.other ?? 0.20) * 100), 'type="number" min="0" max="100"'))}${field('sRes', 'Reserve: share of every gift to the common fund, never spent (%)', inp('sRes', Math.round((c.reservePct ?? 0.4) * 100), 'type="number" min="40" max="90"'))}
   ${field('sRoll', 'Unspent money moved to the Reserve at the year\'s end (%)', inp('sRoll', Math.round((c.rolloverPct ?? 0.6) * 100), 'type="number" min="0" max="100"'))}${field('sCarry', 'Unspent money added to next year\'s limit (%)', inp('sCarry', Math.round((c.carryPct ?? 0.4) * 100), 'type="number" min="0" max="100"'))}${field('sOvMax', 'Medical emergency override: most of a person\'s savings that can be used (%)', inp('sOvMax', Math.round((c.overrideMaxPct ?? 0.5) * 100), 'type="number" min="0" max="100"'))}${field('sActD', 'Acting Chairman: days the Chairman is away before the senior Trustee takes over', inp('sActD', c.actingDays ?? 15, 'type="number" min="3" max="90"'))}${field('sAway', 'I am away until (the senior Trustee acts until then)', inp('sAway', S.owner?.awayUntil > Date.now() ? new Date(S.owner.awayUntil).toISOString().slice(0, 10) : '', 'type="date"'))}${field('sDual', 'Payouts above this need a Trustee\'s second approval (Rs)', inp('sDual', c.dualAbove ?? 50000, 'type="number" min="0"'))}${field('sEmgObj', 'Emergency: hours a child has to object before their share is used', inp('sEmgObj', c.emgObjHours ?? 24, 'type="number" min="1" max="168"'))}${field('sHelpFrom', 'Common fund help (other than death) starts on', inp('sHelpFrom', L.helpFrom(c), 'type="date"'))}${[['raast', 'Raast'], ['jazzcash', 'JazzCash'], ['easypaisa', 'Easypaisa'], ['cash', 'Cash withdrawal'], ['ibftFree', 'Bank IBFT: free up to'], ['ibftPct', 'Bank IBFT: % above that'], ['ibftCap', 'Bank IBFT: at most']].map(([k, l]) => field('sPf_' + k, `Payout charge: ${l} (Rs${k === 'ibftPct' ? ', %' : ''})`, inp('sPf_' + k, ({ ...L.PAYOUT_FEE, ...(c.payoutFee || {}) })[k], 'type="number" min="0" step="any"'))).join('')}${['jazzcash', 'easypaisa', 'bank', 'cash'].map(k => field('sTx_' + k, `Transaction fee: ${({ jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank', cash: 'Cash' })[k]} (Rs)`, inp('sTx_' + k, L.txFeeFor(c, k), 'type="number" min="0" max="1000"'))).join('')}${field('sBud', 'Yearly help budget (% of Help Pool)', inp('sBud', Math.round(c.budgetPct * 100), 'type="number"'))}
   ${field('sMax', 'Help per household per year (times)', inp('sMax', c.maxHelpsPerHousehold, 'type="number"'))}${field('sNM', 'Family who are not fund members get this share of the limits (%)', inp('sNM', Math.round(c.nonMemberFactor * 100), 'type="number"'))}
   ${field('sInfl', 'Yearly rise of help limits, default (%)', inp('sInfl', +(c.defaultInflation * 100).toFixed(2), 'type="number" step="0.1"'))}
   ${field('sOR', 'Opening Reserve (money already held)', inp('sOR', c.openingReserve, 'type="number"'))}${field('sOP', 'Opening Help Pool', inp('sOP', c.openingPool, 'type="number"'))}</div>
   <h3 style="margin:20px 0 8px">Help limits (first-year rupees, they grow every year)</h3><div class="scroll"><table><tr><th>Occasion</th><th>Months as member</th><th>% of Help Pool</th><th>Limit (Rs)</th><th>Paid at once (%)</th></tr>${Object.keys(OCC).map(k => { const o = c.occasions[k]; const n = (id, v) => `<input id="${id}" type="number" value="${v}" style="min-height:38px;padding:6px 8px;max-width:120px">`; return `<tr><td>${OCC[k]}</td><td>${n('ow_' + k, o.waitMonths)}</td><td>${n('op_' + k, Math.round(o.pct * 100))}</td><td>${n('oc_' + k, o.cap)}</td><td>${n('oi_' + k, Math.round(o.immediatePct * 100))}</td></tr>`; }).join('')}</table></div>
   <h3 style="margin:20px 0 8px">Rise year by year</h3><p class="sm mute" style="margin-top:0">Change only coming years. Empty = default.</p>
   <div class="scroll"><table><tr><th>Year</th><th>Rise %</th><th>Index</th></tr><tr><td>${y0}</td><td>—</td><td>1.00</td></tr>${infl}</table></div>
   <h3 style="margin:20px 0 8px">Marriage and medical support</h3><div class="fs">
   ${field('sFS', 'Family contribution comes from', `<select id="sFS">${opt('close', 'Close family (husband or wife, parents, children, brothers and sisters)', c.famScope)}${opt('all', 'Every family member who has a personal fund', c.famScope)}</select>`)}
   <label class="chk"><input type="checkbox" id="sCFP"${c.commonForPersonal !== false ? ' checked' : ''}> If own fund and family contribution are not enough, the common fund adds the rest (within the limits)</label></div>
   <p class="sm mute">Order: the person first withdraws from their own personal fund, then the family contributes from their personal funds, shared by how much each one has saved.</p>
   <h3 style="margin:20px 0 8px">Safeguards for 100 years</h3><div class="fs">
   ${field('sCap', 'Yearly limit: help paid in one year at most (% of the common fund)', inp('sCap', Math.round((c.yearCapPct ?? 0.3) * 100), 'type="number" min="1" max="100"'))}
   ${field('sProt', 'Protected part of the Help Pool, only for death and serious medical help (%)', inp('sProt', Math.round((c.protectPct ?? 0.2) * 100), 'type="number" min="0" max="90"'))}
   ${field('sCaseMax', 'Most one case can take from the Help Pool (%), even with the Chairman\'s approval', inp('sCaseMax', Math.round((c.caseMaxPct ?? 0.2) * 100), 'type="number" min="5" max="50"'))}
   ${field('sEmRate', 'Expected help cases a year for each 100 members (for the risk warning)', inp('sEmRate', Math.round((c.emergencyRate ?? 0.06) * 100), 'type="number" min="1" max="50"'))}
   <label class="chk"><input type="checkbox" id="sVA"${c.voteAll !== false ? ' checked' : ''}> Trustees and Advisors vote first on every support that uses the common fund (only on the common fund part)</label>
   ${field('sVote', 'If the box above is off: only common fund support above this amount goes to the voters (Rs)', inp('sVote', c.voteAbove, 'type="number" min="0"'))}
   ${field('sOut', 'Help for someone outside the family: warn above (Rs, 0 = no warning)', inp('sOut', c.outsideMax, 'type="number" min="0"'))}
   ${field('sGoal', '100-year target: the common fund should reach (Rs, today\'s value)', inp('sGoal', c.goal, 'type="number" min="0"'))}
   ${field('sGoalY', '... within this many years of the start', inp('sGoalY', c.goalYears, 'type="number" min="1" max="100"'))}</div>
   <h3 style="margin:20px 0 8px">Titles: the chain of command</h3>
   <p class="sm mute" style="margin-top:0">Chairman (custodian of the fund, final approval and veto) › Trustees (founders) › Advisors (remarks and vote) › Members. The Advisor title comes by itself from what a person gave to the common fund this year or last year, whichever is higher.</p><div class="fs">
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sCYon"${c.councilYearlyOn !== false ? ' checked' : ''}> Titles by yearly gift are on</label></div>
   ${field('sVF', 'Advisor: gives to the common fund in a year (Rs)', inp('sVF', c.votingFee, 'type="number" min="0"'))}
   <input type="hidden" id="sAY" value="${c.advisorYearly}"><input type="checkbox" id="sAV" hidden checked><input type="checkbox" id="sCV" hidden checked></div>
   <h3 style="margin:20px 0 8px">🔎 Verification</h3>
   ${(X.verifierCount?.() || 0) < 2 ? `<div class="banner sm">⚠️ <span>There should be at least 2 Verification Officers; now there are</span> ${X.verifierCount?.() || 0}. <span>Tick "Verification Officer" for a person under Users.</span></div>` : ''}
   <div class="fs">${field('sVN', 'Officers who must verify each case', `<select id="sVN">${opt('1', 'One officer is enough', String(c.verifyNeed || 1))}${opt('2', 'Two officers', String(c.verifyNeed || 1))}</select>`)}</div>
   <h3 style="margin:16px 0 8px">🦷 Not paid from the common fund</h3><div class="row" style="flex-wrap:wrap;gap:10px">${Object.entries(L.MED_TYPES).map(([k, v]) => `<label class="chk"><input type="checkbox" data-mx="${k}"${(c.medExcluded || []).includes(k) ? ' checked' : ''}> ${esc(v)}</label>`).join('')}</div><p class="sm mute" style="margin-top:4px">Ticked kinds of medical care are paid only from the member's own savings. You, as Chairman, can still decide otherwise on a file.</p>
   <h3 style="margin:16px 0 8px">⏰ Time for each stage (days)</h3><p class="sm mute" style="margin-top:0">When a stage's time is up, the file moves on by itself. A death or a patient in the ICU goes straight to the Chairman; a wedding or an operation date shortens these days.</p><div class="fs">
   ${field('sSdV', 'Verification', inp('sSdV', c.stageDays.verify, 'type="number" min="0.25" step="0.25"'))}<input type="hidden" id="sSdA" value="${c.stageDays.advise ?? 2}">${field('sSdR', 'Advisors\' advice', inp('sSdR', c.stageDays.review, 'type="number" min="0.25" step="0.25"'))}${field('sSdO', 'Voting', inp('sSdO', c.stageDays.vote, 'type="number" min="0.25" step="0.25"'))}${field('sSdC', "Chairman's decision", inp('sSdC', c.stageDays.chair, 'type="number" min="0.25" step="0.25"'))}
   ${field('sMLd', 'Marriage: approve this many days before the wedding', inp('sMLd', c.marriageLeadDays, 'type="number" min="0"'))}${field('sOLd', 'Operation: approve this many days before', inp('sOLd', c.opLeadDays, 'type="number" min="0"'))}</div>
   <p class="sm mute" style="margin-top:0">Verification Officers check each case first. If none is free of a conflict, an Advisor verifies, then an Advisor, then a Trustee.</p>
   <h3 style="margin:20px 0 8px">🔑 Authority of each rank on a file</h3>
   <p class="sm mute keep" style="margin-top:0">How far each rank may raise or lower the system's common-fund amount, in % either side of the suggestion (or the voters' decision). The heads and the Reserve limits still apply on top.</p><div class="fs">
   ${field('sAuA', 'Advisor (%)', inp('sAuA', c.authority.advisor, 'type="number" min="0" max="100"'))}${field('sAuT', 'Trustee (%)', inp('sAuT', c.authority.trustee, 'type="number" min="0" max="100"'))}${field('sAuCh', 'Chairman, at most (%)', inp('sAuCh', c.authority.chair ?? 20, 'type="number" min="0" max="100"'))}</div>
   <h3 style="margin:20px 0 8px">🎓 Loans, scholarships and emergencies</h3><div class="fs">
   ${field('sLFM', 'Qarz-e-hasna opens only when the common fund holds at least (Rs)', inp('sLFM', c.loanFundMin, 'type="number" min="0"'))}${field('sLMin', 'Smallest loan (Rs)', inp('sLMin', c.loanMin, 'type="number" min="0"'))}${field('sLMax', 'Largest loan (Rs)', inp('sLMax', c.loanMax, 'type="number" min="0"'))}${field('sLMo', 'Most instalments (months)', inp('sLMo', c.loanMaxMonths, 'type="number" min="1" max="120"'))}
   ${field('sScM', 'Largest scholarship a year (Rs)', inp('sScM', c.scholarMax, 'type="number" min="0"'))}${field('sScR', 'Largest result reward (Rs)', inp('sScR', c.scholarRewardMax, 'type="number" min="0"'))}${field('sPgM', 'Scholarships at most a month (Rs)', inp('sPgM', c.progMonthly, 'type="number" min="0"'))}${field('sPgK', 'Kept for death and medical help (% of the help pool)', inp('sPgK', Math.round(c.progKeepPct * 100), 'type="number" min="0" max="100"'))}
   ${field('sEmL', 'Usual emergency release (Rs; above it the Chairman is only warned)', inp('sEmL', c.emergencyLimit, 'type="number" min="0"'))}</div>
   <h3 style="margin:20px 0 8px">Gifts and expenses</h3><div class="fs">${field('sExM', 'Start only once the common fund holds (Rs)', inp('sExM', c.expenseFundMin ?? 5000000, 'type="number" min="0"'))}${field('sExT', 'A claim above this needs an official\'s approval too (Rs)', inp('sExT', c.expTwoAbove ?? 25000, 'type="number" min="0"'))}</div>
   <h3 style="margin:20px 0 8px">Invoices</h3><div class="fs"><div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sInv"${c.autoInvoices !== false ? ' checked' : ''}> Make invoices automatically (joining and monthly)</label></div>${field('sInD', 'A joining invoice is due after (days)', inp('sInD', c.invoiceDays ?? 15, 'type="number" min="1" max="90"'))}${field('sInS', 'Invoices and monthly dues start from (launch month)', inp('sInS', c.invoiceStart || '', 'type="month"'))}</div>
   <h3 style="margin:20px 0 8px">Trustee offer at the start</h3><div class="fs">
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sTO"${c.trusteeOfferOn !== false ? ' checked' : ''}> Trustee offer is on (announcement on Home and the news strip)</label></div>
   ${field('sTL', 'Launch date of the offer', inp('sTL', c.trusteeLaunch || c.startDate, 'type="date"'))}
   ${field('sTMo', 'Months the offer is open', inp('sTMo', c.trusteeMonths, 'type="number" min="1" max="60"'))}</div>
   <p class="sm mute" style="margin:6px 0 0">Whoever gives the Trustee amount above to the common fund in total, from the launch date until the end of the offer, becomes a Trustee by themselves.</p>
   <h3 style="margin:20px 0 8px">File route and daily quiz</h3><div class="fs">
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sPU"${c.putUpRequired !== false ? ' checked' : ''}> A member's support request is first put up by a Trustee or Advisor</label></div>
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sQz"${c.quizOn !== false ? ' checked' : ''}> Daily quiz for everyone is on (runs by itself)</label></div>
   ${field('sQzN', 'Questions a day', inp('sQzN', c.quizCount, 'type="number" min="3" max="20"'))}
   ${field('sQzA', 'Youngest age who can play', inp('sQzA', String(c.quizMinAge || 6), 'type="number" min="3" max="18"'))}</div>
   ${field('sQzS', 'Seconds for each question', inp('sQzS', c.quizSeconds || 15, 'type="number" min="8" max="60"'))}
   ${field('sQzC', 'Your own questions, for news and current affairs (optional), one a line: Question | A | B | C | D | right option number (1 to 4) | date (YYYY-MM-DD, optional: asked only that day). Saved answers show as * and are kept hidden.', `<textarea id="sQzC" rows="3" data-notr>${esc(ownToText(c))}</textarea>`)}
   <div class="fs" hidden></div>
   <h3 style="margin:20px 0 8px">Time, family and chat</h3><div class="fs">
   ${field('sTM', 'Times shown in the app', `<select id="sTM">${opt('device', 'Follow each phone\'s own clock and time zone', c.timeMode)}${opt('pkt', 'Always Pakistan time (PKT)', c.timeMode)}</select>`)}
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sBday"${c.shareBirthdays ? ' checked' : ''}> Show upcoming birthdays (day and month only) to members</label></div>
   <div><label class="chk" style="margin-top:22px"><input type="checkbox" id="sTree"${c.shareTree ? ' checked' : ''}> Show the family tree (names, relations, pictures) to members</label></div></div>
   <h3 style="margin:20px 0 8px">Chat ranks</h3><p class="sm mute" style="margin-top:0">Each rank gets a name colour, a badge and a few chat features, as the family's thank-you for gifts to the common fund. Supporter and Patron come from this year's gifts (donations and fees, not the monthly amount); the higher ranks come from the titles.</p>
   <div class="fs">${field('sTier0', L.RANKS[2].badge + ' ' + L.RANKS[2].en + ' from (Rs a year)', inp('sTier0', c.tiers[0], 'type="number" min="0"'))}${field('sTier1', L.RANKS[3].badge + ' ' + L.RANKS[3].en + ' from (Rs a year)', inp('sTier1', c.tiers[1], 'type="number" min="0"'))}</div>
   <div class="fs">${L.RANKS.map((R, i) => field('sRC' + i, (R.badge ? R.badge + ' ' : '') + (i === 7 ? L.CHAIR_TITLE.en : R.en) + ': name colour', `<input id="sRC${i}" type="color" value="${esc(c.rankColors[i])}" style="min-height:40px;padding:2px">`)).join('')}</div>
   <div class="fs">${Object.keys(L.CHAT_PRIV).map(k => field('sCP_' + k, L.PRIV_LABEL[k] + ': from', `<select id="sCP_${k}">${L.RANKS.map((R, i) => opt(String(i), (R.badge ? R.badge + ' ' : '') + (i === 7 ? L.CHAIR_TITLE.en + ' only' : R.en), String(c.chatPriv[k]))).join('')}</select>`)).join('')}</div>
   <h3 style="margin:20px 0 8px">Where members send money</h3><p class="sm mute" style="margin-top:0">Members see these details on the Pay page. Money goes straight to your own accounts; you verify each payment before it is counted.</p><div class="fs">
   ${field('aJN', 'JazzCash number', inp('aJN', A.jazzcash.no, 'type="tel"'))}${field('aJT', 'JazzCash account title', inp('aJT', A.jazzcash.title))}
   ${field('aEN', 'Easypaisa number', inp('aEN', A.easypaisa.no, 'type="tel"'))}${field('aET', 'Easypaisa account title', inp('aET', A.easypaisa.title))}
   ${field('aBN', 'Bank name', inp('aBN', A.bank.name))}${field('aBT', 'Bank account title', inp('aBT', A.bank.title))}${field('aBA', 'Bank account / IBAN', inp('aBA', A.bank.account))}</div>
   <p class="err" id="sErr"></p><button class="pri" style="margin-top:12px">Save settings</button></form>`;
};
async function saveSettings() {
  const c = cfg(), n = (id, d) => { const v = $('#' + id).value; return v === '' ? d : +v; }, pct = (id, d) => Math.min(100, Math.max(0, n(id, d))) / 100;
  if ($('#sHM') && !(pct('sHM', 15) + pct('sHD', 25) + pct('sHO', 20) > 0)) return $('#sErr').textContent = 'Give at least one head a share.';
  if ($('#sRes') && n('sRes', 40) < 40) return $('#sErr').textContent = 'The Reserve must be at least 40%.';
  if ($('#sAway') && superAdmin()) { const v = $('#sAway').value, ms = v ? new Date(v + 'T23:59:00').getTime() : 0; if ((+S.owner?.awayUntil || 0) !== ms) { try { await dbApi.update('system', 'owner', { awayUntil: ms > Date.now() ? ms : 0 }); } catch (e) {} } }
  const o = { fundName: $('#sName').value.trim() || 'Family Welfare Fund', startDate: $('#sStart').value || c.startDate, chair: $('#sChair').value.trim(), treasurer: $('#sTreas').value.trim(), auditor: $('#sAud').value.trim(),
    monthlyStandard: Math.max(0, n('sMS', 1000)), monthlyReduced: Math.max(0, n('sMR', 500)), regFee: Math.max(0, n('sRF', 3000)), regFeeChild: Math.max(0, n('sRFC', 0)), commonPct: pct('sCP', 30), dueDay: Math.min(28, Math.max(1, n('sDD', 10))),
    founderFee: Math.max(0, n('sFF', 100000)), votingFee: Math.max(0, n('sVF', 200000)), bigDonation: Math.max(0, n('sBD', 25000)), healthStreakPts: Math.max(0, Math.round(+$('#sHStreak').value || 0)), healthLatePts: Math.max(0, Math.round(+$('#sHLate').value || 0)), healthDonStep: Math.max(100, Math.round(+$('#sHDon').value || 500)), arrearsCutPct: Math.min(1, Math.max(0, (+$('#sACut').value || 0) / 100)), arrearsFloorPlus: Math.min(1, Math.max(0, (+$('#sAFloor').value || 0) / 100)), reducedStatuses: $$('[data-red]').filter(i => i.checked).map(i => i.dataset.red),
    defaultInflation: n('sInfl', c.defaultInflation * 100) / 100, headPct: { marriage: pct('sHM', 15), medical: pct('sHD', 25), other: pct('sHO', 20) }, reservePct: Math.max(0.4, pct('sRes', 40)), yearIncomePct: pct('sYI', 60), savingsPct: Math.min(0.5, pct('sSV', 5)), overrideMaxPct: Math.min(1, Math.max(0, (+$('#sOvMax').value || 50) / 100)), actingDays: Math.min(90, Math.max(3, Math.round(+$('#sActD').value || 15))), dualAbove: Math.max(0, Math.round(+$('#sDual').value || 0)), emgObjHours: Math.min(168, Math.max(1, Math.round(+$('#sEmgObj').value || 24))), helpFrom: /^\d{4}-\d{2}-\d{2}$/.test($('#sHelpFrom').value) ? $('#sHelpFrom').value : '', payoutFee: Object.fromEntries(['raast', 'jazzcash', 'easypaisa', 'cash', 'ibftFree', 'ibftPct', 'ibftCap'].map(k => [k, Math.max(0, +$('#sPf_' + k).value || 0)])), txFee: Object.fromEntries(['jazzcash', 'easypaisa', 'bank', 'cash'].map(k => [k, Math.max(0, Math.min(1000, Math.round(+$('#sTx_' + k).value || 0)))])), rolloverPct: pct('sRoll', 60), carryPct: Math.min(1 - pct('sRoll', 60), pct('sCarry', 40)), budgetPct: pct('sBud', 75), maxHelpsPerHousehold: Math.max(1, n('sMax', 2)), nonMemberFactor: pct('sNM', 25),
    openingReserve: n('sOR', 0), openingPool: n('sOP', 0), inflation: { ...c.inflation }, occasions: {}, updatedAt: now(), updatedBy: uid(),
    yearCapPct: pct('sCap', 30), protectPct: Math.min(0.9, pct('sProt', 20)), caseMaxPct: Math.min(0.5, Math.max(0.05, pct('sCaseMax', 20))), emergencyRate: Math.min(0.5, Math.max(0.01, pct('sEmRate', 6))), voteAbove: Math.max(0, n('sVote', 100000)), outsideMax: Math.max(0, n('sOut', 0)), councilYearly: c.councilYearly, councilYearlyOn: $('#sCYon').checked, advisorYearly: Math.max(0, n('sAY', 100000)), advisorsVote: $('#sAV').checked, councilVotes: $('#sCV').checked, putUpRequired: $('#sPU').checked, quizOn: $('#sQz').checked, quizCount: Math.min(20, Math.max(3, n('sQzN', 10))), quizPrizes: [], quizBudget: 0,
    quizMinAge: Math.min(18, Math.max(3, +($('#sQzA').value.split(/[,،]/)[0] || 6) || 6)), quizMaxAge: 120, quizOwn: textToOwn($('#sQzC').value, c), quizCustom: '', quizSeconds: Math.min(60, Math.max(8, n('sQzS', 15))),
    verifyNeed: +($('#sVN')?.value || 1) === 2 ? 2 : 1, medExcluded: $$('[data-mx]').filter(x => x.checked).map(x => x.dataset.mx),
    stageDays: { verify: Math.max(0.25, n('sSdV', 3)), advise: Math.max(0.25, n('sSdA', 2)), review: Math.max(0.25, n('sSdR', 3)), vote: Math.max(0.25, n('sSdO', 5)), chair: Math.max(0.25, n('sSdC', 7)) }, marriageLeadDays: Math.max(0, n('sMLd', 75)), opLeadDays: Math.max(0, n('sOLd', 3)),
    authority: { advisor: Math.min(100, Math.max(0, n('sAuA', 10))), council: Math.min(100, Math.max(0, n('sAuA', 10))), trustee: Math.min(100, Math.max(0, n('sAuT', 15))), chair: Math.min(100, Math.max(0, n('sAuCh', 20))) },
    loanFundMin: Math.max(0, n('sLFM', 5000000)), loanMin: Math.max(0, n('sLMin', 200000)), loanMax: Math.max(n('sLMin', 200000), n('sLMax', 500000)), loanMaxMonths: Math.min(120, Math.max(1, n('sLMo', 24))),
    scholarMax: Math.max(0, n('sScM', 100000)), scholarRewardMax: Math.max(0, n('sScR', 10000)), progMonthly: Math.max(0, n('sPgM', 100000)), progKeepPct: pct('sPgK', 50), emergencyLimit: Math.max(0, n('sEmL', 50000)), invoiceStart: /^\d{4}-\d{2}$/.test($('#sInS')?.value || '') ? $('#sInS').value : '', autoInvoices: $('#sInv') ? $('#sInv').checked : true, expenseFundMin: Math.max(0, n('sExM', 5000000)), expTwoAbove: Math.max(0, n('sExT', 25000)), invoiceDays: Math.min(90, Math.max(1, n('sInD', 15))),
    cakeOn: false,
    trusteeOfferOn: $('#sTO').checked, trusteeLaunch: /^\d{4}-\d{2}-\d{2}$/.test($('#sTL').value) ? $('#sTL').value : '', trusteeMonths: Math.min(60, Math.max(1, n('sTMo', 6))),
    rankColors: L.RANKS.map((x, i) => /^#[0-9a-f]{6}$/i.test($('#sRC' + i).value) ? $('#sRC' + i).value : c.rankColors[i]), chatPriv: Object.fromEntries(Object.keys(L.CHAT_PRIV).map(k => [k, Math.min(7, Math.max(0, +$('#sCP_' + k).value || 0))])), voteAll: $('#sVA').checked, famScope: $('#sFS').value === 'all' ? 'all' : 'close', commonForPersonal: $('#sCFP').checked,
    goal: Math.max(1, n('sGoal', 10000000)), goalYears: Math.min(100, Math.max(1, n('sGoalY', 20))), timeMode: $('#sTM').value === 'pkt' ? 'pkt' : 'device', shareBirthdays: $('#sBday').checked, shareTree: $('#sTree').checked,
    tiers: [Math.max(0, n('sTier0', c.tiers[0])), Math.max(0, n('sTier1', c.tiers[1])), c.tiers[2], c.tiers[3], c.tiers[4]].map((v, i, a) => i ? Math.max(v, a[i - 1]) : v), backupEvery: c.backupEvery, lastBackup: c.lastBackup || null,
    accounts: { jazzcash: { no: $('#aJN').value.trim(), title: $('#aJT').value.trim() }, easypaisa: { no: $('#aEN').value.trim(), title: $('#aET').value.trim() }, bank: { name: $('#aBN').value.trim(), title: $('#aBT').value.trim(), account: $('#aBA').value.trim() } } };
  for (const k of Object.keys(OCC)) o.occasions[k] = { waitMonths: n('ow_' + k, 0), pct: n('op_' + k, 0) / 100, cap: n('oc_' + k, 0), immediatePct: Math.min(100, n('oi_' + k, 0)) / 100 };
  $$('[id^=si_]').forEach(i => { const y = i.id.slice(3); if (i.value === '') delete o.inflation[y]; else o.inflation[y] = +i.value / 100; });
  const { id: _id, sig: _sig, ...keep } = S.cfgRaw || {};
  try { await dbApi.set('config', 'main', { ...keep, ...o }); toast('Settings saved.'); } catch (e) { $('#sErr').textContent = friendly(e); }
}


/* ================= events ================= */
document.addEventListener('submit', async ev => {
  const f = ev.target.closest('form[data-form]'); if (!f) return; ev.preventDefault();
  const btn = f.querySelector('button.pri') || f.querySelector('button:not([type=button])');
  const kind = f.dataset.form;
  if (f.closest('#main')) S.dirtyView = null;
  await busy(btn, async () => {
    if (kind === 'signin') {
      $('#siErr').textContent = '';
      const g = X.loginGuard?.check(); if (g) return $('#siErr').textContent = g;
      try { const em = await emailFor($('#siEmail').value); if (!em) return $('#siErr').textContent = 'No account found with this User ID.'; await authApi.signIn(em, $('#siPass').value); X.loginGuard?.ok(); }
      catch (e) { const g2 = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(e?.code) ? X.loginGuard?.failed() : ''; $('#siErr').textContent = friendly(e) + (g2 ? ' ' + g2 : ''); }
    }
    else if (kind === 'signup') await doSignup(f);
    else if (kind === 'forgot') { try { const em = await emailFor($('#fgEmail').value); if (!em) return $('#fgErr').textContent = 'No account found with this User ID.'; await authApi.reset(em); $('#fgErr').classList.remove('err'); $('#fgErr').textContent = 'If an account exists for this email, a reset link has been sent. Check your inbox and spam.'; } catch (e) { $('#fgErr').textContent = friendly(e); } }
    else if (kind === 'profile') await doProfile();
    else if (kind === 'myprofile') {
      const cn = L.formatCnic($('#pCnic').value); if (cn && !L.cnicOk(cn)) return $('#pErr').textContent = 'CNIC must be 13 digits.';
      const patch = { phone: $('#pPhone').value.trim(), cnic: cn, city: $('#pCity').value.trim(), address: $('#pAddr').value.trim(), designation: $('#pDesig').value.trim(), maritalStatus: $('#pMarital').value, occStatus: $('#pStatus').value, updatedAt: now() };
      if ($('#pBio')) { patch.bio = $('#pBio').value.trim().slice(0, 200); patch.familyRelation = $('#pRel').value.trim().slice(0, 80); }
      if (!superAdmin()) patch.name = $('#pName').value.trim() || S.me.name;
      try { await dbApi.update('users', uid(), patch); toast('Profile saved.'); } catch (e) { $('#pErr').textContent = friendly(e); }
    }
    else if (kind === 'password') { const nw = $('#pwNew').value, chk = L.passwordCheck(nw, { email: S.au.email, name: S.me?.name }); if (!chk.ok) return $('#pwErr').textContent = chk.msgs.join(' '); try { await authApi.changePassword($('#pwOld').value, nw); f.reset(); toast('Password changed.'); } catch (e) { $('#pwErr').textContent = friendly(e); } }
    else if (kind === 'household') await saveHousehold(f);
    else if (kind === 'person') await savePerson(f);
    else if (kind === 'request') await (X.saveRequest ? X.saveRequest(f) : saveRequest());
    else if (kind === 'entry') await saveEntry(f, null);
    else if (kind === 'user') await saveUser(f);
    else if (kind === 'settings') await saveSettings();
    else if (FORM[kind]) await FORM[kind](f, btn);
  });
});

document.addEventListener('click', async ev => {
  const r = ev.target.closest('[data-route]'); if (r) { ev.preventDefault(); S.route = r.dataset.route; return render(); }
  const t = ev.target.closest('[data-act],[data-receipt],[data-person],[data-hh],[data-user],[data-review]'); if (!t) return;
  if (t.dataset.receipt) return openReceipt(t.dataset.receipt);
  if (t.dataset.person) return personForm(personById(t.dataset.person));
  if (t.dataset.hh && !t.dataset.act) { ev.preventDefault(); return openHousehold(t.dataset.hh); }
  if (t.dataset.user) return openUser(t.dataset.user);
  if (t.dataset.review) return X.reviewRequest ? X.reviewRequest(t.dataset.review) : reviewRequest(t.dataset.review);
  const a = t.dataset.act;
  try {
    if (a === 'close') { if (t.tagName === 'A') { /* let the link navigate */ } return closeDialog(); }
    if (a === 'signout') { ev.preventDefault(); closeDialog(); location.hash = ''; return X.signOut ? X.signOut() : authApi.signOut(); }
    if (a === 'resend') { await authApi.verify(); $('#vErr').classList.remove('err'); return $('#vErr').textContent = 'A new link has been sent.'; }
    if (a === 'verified') { const u = await authApi.reload(); if (u?.emailVerified) location.reload(); else $('#vErr').textContent = 'Not verified yet. Open the link in the email first.'; return; }
    if (a === 'newHousehold') return householdForm(null);
    if (a === 'navMenu') { document.body.classList.toggle('navopen'); if (document.body.classList.contains('navopen')) { const cur = $('nav.tabs a[aria-current]') || $('nav.tabs a'); cur?.focus(); } return; }
    if (a === 'navClose') { document.body.classList.remove('navopen'); return; }
    if (a === 'navGroup' && t.closest('.grp')?.classList.contains('single')) { location.hash = t.closest('.grp').querySelector('a[data-tab]').dataset.tab; return; }
    if (a === 'navGroup') { const g = t.closest('.grp'); const open = !g.classList.contains('open'); closeGroups(g); g.classList.toggle('open', open); t.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if (a === 'invite') {
      const link = location.origin + location.pathname, text = `Assalam-o-Alaikum! Hamare khandan ka ${cfg().fundName} app: ${link}\nIs link par "Create account" kar ke register karein. Admin approve karega.`;
      if (navigator.share) { navigator.share({ title: cfg().fundName, text }).catch(() => {}); return; }
      window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); return;
    }
    if (a === 'editHousehold') return householdForm(hhById(t.dataset.h));
    if (a === 'addPerson') { const h = hhById(t.dataset.h); const hasHead = S.persons.some(p => p.householdId === h.id && p.relation === 'Head'); return personForm(null, h.id, !hasHead && h.ownerUid === uid()); }
    if (a === 'addParent') { const h = hhById(t.dataset.h); return personForm(null, h.id, false, { relation: 'Father', dependent: true, idType: 'CNIC', maritalStatus: 'Married', status: '', registeredOn: today() }); }
    if (a === 'lang') return setLang(LANG === 'ur' ? 'en' : 'ur');
    if (a === 'newRequest') return X.requestForm ? X.requestForm() : requestForm();
    if (a === 'receivedOk') { if (!confirmLocal('Confirm that the money has reached you?')) return; await dbApi.update('requests', t.dataset.r, { receivedAt: now(), updatedAt: now() }); return toast('JazakAllah. The Chairman can see that it arrived.'); }
    if (a === 'cancelRequest') { await dbApi.update('requests', t.dataset.r, { status: 'cancelled', updatedAt: now() }); return toast('Withdrawal cancelled.'); }
    if (a === 'print') return window.print();
    if (a === 'shareReceipt') { const e = allEntries().find(x => x.id === t.dataset.e); const text = receiptText(e); if (navigator.share) { try { await navigator.share({ title: 'Receipt', text }); } catch (x) {} } else { await navigator.clipboard.writeText(text); toast('Copied. Paste it in WhatsApp.'); } return; }
    if (a === 'pngReceipt') return receiptPng(allEntries().find(x => x.id === t.dataset.e));
    if (a === 'cancelEntry') { const ce = allEntries().find(x => x.id === t.dataset.e), cu = cfg().closedUpTo; if (ce && cu && String(ce.date) <= cu) return toast(`This entry is in a closed period (up to ${fdate(cu)}). Put it right with a correcting entry dated today.`); const why = window.prompt('Reason for cancelling this entry? (It stays in the ledger, marked cancelled.)'); if (!why) return; await dbApi.update('entries', t.dataset.e, { cancelled: true, cancelReason: why, cancelledBy: uid(), cancelledAt: now() }); closeDialog(); return toast('Entry cancelled.'); }
    // v9.4: pay money back, or correct a wrong amount: always new entries with a reason, never an edit
    if (a === 'refundEntry' || a === 'fixEntry') {
      const e = allEntries().find(x => x.id === t.dataset.e); if (!e || e.cancelled) return;
      const back = L.live(allEntries()).filter(x => x.type === 'refund' && x.refundOf === e.id).reduce((s, x) => s + x.amount, 0), max = e.amount - back;
      if (a === 'refundEntry') {
        if (max <= 0) return toast('This entry has already been refunded in full.');
        const amt = Math.round(+String(window.prompt(`Refund how much? (up to ${rs(max)})`, String(max)) || '').replace(/[^0-9.]/g, '') || 0); if (!amt) return; if (amt > max) return toast(`You can refund at most ${rs(max)}.`);
        const why = (window.prompt('Reason for the refund (kept on the record):') || '').trim(); if (!why) return toast('A reason is needed.');
        if (!(await X.askPassword?.(`Refunding ${rs(amt)} to ${e.personName || userName(e.uid) || e.donorName || 'the payer'}. Please confirm it is you.`) ?? true)) return;
        const f = amt / e.amount, neg = v => -Math.round((v || 0) * f);
        try { await addEntry({ type: 'refund', amount: amt, refundOf: e.id, uid: e.uid || '', personId: e.personId || '', donorName: e.donorName || '', account: e.account || '', note: `Refund of ${e.receiptNo || e.id}: ${why.slice(0, 300)}`, mirror: { reserve: neg(e.reserve), pool: neg(e.pool), personal: neg(e.personal), common: neg(e.reserve) + neg(e.pool) } }); closeDialog(); toast('Refund recorded.'); } catch (x) { toast(friendly(x)); }
        return;
      }
      if (back > 0) return toast('Part of this entry was refunded. Record a new entry instead.');
      const amt = Math.round(+String(window.prompt(`Correct amount for this entry (now ${rs(e.amount)}):`, String(e.amount)) || '').replace(/[^0-9.]/g, '') || 0); if (!amt || amt === e.amount) return;
      const why = (window.prompt('Reason for the correction (kept on the record):') || '').trim(); if (!why) return toast('A reason is needed.');
      const cu = cfg().closedUpTo, date = cu && String(e.date) <= cu ? today() : e.date;
      if (!(await X.askPassword?.(`Correcting ${rs(e.amount)} to ${rs(amt)}. Please confirm it is you.`) ?? true)) return;
      try {
        const { id, receiptNo, no, reserve, pool, common, personal, createdAt, cancelled, ...keep } = e;
        const nid = await addEntry({ ...keep, date, amount: amt, correctsId: e.id, note: `Correction of ${e.receiptNo || e.id} (was ${rs(e.amount)}): ${why.slice(0, 300)}` });
        if (date === e.date) await dbApi.update('entries', e.id, { cancelled: true, cancelReason: `Corrected to ${rs(amt)} (new entry): ${why.slice(0, 200)}`, cancelledBy: uid(), cancelledAt: now() });
        else await addEntry({ type: 'refund', amount: e.amount, refundOf: e.id, uid: e.uid || '', personId: e.personId || '', note: `Reversal of ${e.receiptNo || e.id} for a correction (closed period): ${why.slice(0, 200)}`, mirror: { reserve: -(e.reserve || 0), pool: -(e.pool || 0), personal: -(e.personal || 0), common: -(e.reserve || 0) - (e.pool || 0) } });
        closeDialog(); toast('Corrected: the old entry is marked and a new one is recorded.'); openReceipt(nid);
      } catch (x) { toast(friendly(x)); }
      return;
    }
    if (a === 'newEntry') return entryForm();
    if (a === 'approveReq') return approveReq(t.dataset.r, t);
    if (a === 'rejectReq') return rejectReq(t.dataset.r);
    if (a === 'userTab') { US.tab = t.dataset.t; return render(); }
    if (a === 'pickLink') { $('#uLink').value = t.dataset.p; return; }
    if (a === 'calcFor') { const p = personById(t.dataset.p); closeDialog(); return calcDialog(p); }
    if (a === 'verifyAll') { const ps = S.persons.filter(p => p.householdId === t.dataset.h && !p.verified); await dbApi.batch(ps.map(p => ({ op: 'update', coll: 'persons', id: p.id, data: { verified: true, verifiedBy: uid(), verifiedAt: today() } }))); closeDialog(); return toast(`${ps.length} record(s) verified.`); }
    if (a === 'delPerson') { if (!window.confirm('Delete this person from the record? Their past help stays in the ledger.')) return; await dbApi.remove('persons', t.dataset.p); closeDialog(); return toast('Deleted.'); }
    if (a === 'delHousehold') { const ps = S.persons.filter(p => p.householdId === t.dataset.h); if (ps.length) return toast('Move or delete its members first.'); if (!window.confirm('Delete this empty household?')) return; await dbApi.remove('households', t.dataset.h); closeDialog(); return toast('Deleted.'); }
    if (a === 'exportLedger') return exportLedger();
    if (a === 'exportFamily') return exportFamily();
    if (a === 'backup') return backup();
    if (ACT[a]) return ACT[a](t, ev);
  } catch (e) { toast(friendly(e)); }
});
document.addEventListener('input', e => { const f = e.target.closest('#main form[data-form]'); if (f) S.dirtyView = location.hash.slice(1) || null; });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); } });
// sign in with either an email or a User ID
async function emailFor(v) {
  v = String(v || '').trim(); if (v.includes('@')) return v;
  const d = await dbApi.get('usernames', v.toLowerCase()).catch(() => null); return d?.email || '';
}
// tell the person at once whether the User ID they type is free
let uidT;
document.addEventListener('input', e => {
  const el = e.target.closest('[data-uidcheck]'); if (!el) return;
  const msg = $('#' + el.id + 'Msg'), v = el.value.trim().toLowerCase(); clearTimeout(uidT);
  if (!v) { msg.textContent = ''; return; }
  if (!L.userIdOk(v)) { msg.className = 'sm bad'; msg.textContent = '3–20 characters: small letters, numbers, _ or .'; return; }
  msg.className = 'sm mute'; msg.textContent = 'Checking…';
  uidT = setTimeout(async () => {
    const d = await dbApi.get('usernames', v).catch(() => undefined);
    if ($('#' + el.id)?.value.trim().toLowerCase() !== v) return;
    if (d === undefined) { msg.textContent = ''; return; }
    const mineAlready = d && d.uid === uid();
    msg.className = 'sm ' + (d && !mineAlready ? 'bad' : 'ok'); msg.textContent = d && !mineAlready ? 'This User ID is already taken.' : 'This User ID is available.';
  }, 350);
});
document.addEventListener('input', e => { if (e.target.matches('[data-cnic]')) { const v = L.formatCnic(e.target.value); if (v !== e.target.value) e.target.value = v; } });

function calcDialog(p) {
  const { c, st } = fund();
  openDialog(`<div class="dh"><h3>Help calculator</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><div class="mute sm">${esc(personLabel(p))} · ${p.isMember ? 'fund member' : 'not a fund member'}</div>
  <div class="scroll"><table><tr><th>Occasion</th><th>Eligible</th><th>Maximum</th><th>At once</th></tr>${Object.keys(OCC).map(k => { const r = L.eligibility(c, st, p, k, 0, S.entries); return `<tr><td>${OCC[k]}</td><td class="${r.ok ? '' : 'r'}" style="white-space:normal;text-align:left">${r.ok ? 'Yes' : esc(r.reason)}</td><td>${num(r.max)}</td><td>${num(r.immediate)}</td></tr>`; }).join('')}</table></div>
  <button class="pri" data-act="newEntryFor" data-p="${esc(p.id)}">Record a help payment</button>`);
  $('[data-act=newEntryFor]').addEventListener('click', () => entryForm({ type: 'help', personId: p.id }));
}

/* ================= features: payments, dues, alerts, polls, special funds, chat ================= */
X = install({
  L, S, VIEWS, AFTER, PATCH, ACT, FORM, dbApi, now, newId,
  $, $$, esc, rs, num, opt, field, inp, fdate, toast, friendly, busy, download, today, openDialog, closeDialog,
  cfg, uid, isAdmin, superAdmin, isFounder, canVote, canSeeFund, roleLabel, userById, userName, personById, hhById, personLabel, pcode, fundPersons, myPersons, allEntries,
  fund, addEntry, personalOf, entryRow, openReceipt, render, schedule, statusSel, entryForm, X: () => X,
});
{
  const ctx = {
    L, S, VIEWS, AFTER, PATCH, ACT, FORM, dbApi, authApi, now, newId, LANG, setLang, ADMIN_EMAIL,
    $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, download, today, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, emailAdmin, isFounder, canVote, canSeeFund, isCouncil, roleLabel, userById, userName, personById, hhById, personLabel, pcode, hcode,
    actingNow, chairAwayNow, fundPersons, myPersons, myHouseholds, allEntries, myEntries, byDate, fund, addEntry, personalOf, entryRow, openReceipt, render, schedule, statusSel, entryForm,
    householdCard, personRow, requestRow, receiptLines, csvRow, plain, revive, confirmLocal, findPerson, personDatalist, fundOwnerUid, X: () => X,
  };
  const afters = [X.afterData].filter(Boolean), renders = [];
  for (const inst of [installSecure, installPrefs, installPlus, installCouncil, installFamily, installCauses, installMirath, installDeath, installContacts, installTestData, installReceived, installFamConsent, installFamLoan, installTerms, installNotices, installSysJobs, installBackupX, installAppUpdate, installFunders, installRules, installChat, installQuiz, installFundOps, installReports, installTour, installStatement, installDesk, installBooks, installAssistant]) {
    const api = inst(ctx) || {};
    if (api.afterData) afters.push(api.afterData);
    if (api.afterRender) renders.push(api.afterRender);
    const { afterData, afterRender, ...rest } = api; Object.assign(X, rest);
  }
  X.afterData = () => afters.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  X.afterRender = v => renders.forEach(f => { try { f(v); } catch (e) { console.error(e); } });
}

render();
