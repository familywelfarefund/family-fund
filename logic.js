// Pure calculations for the Family Welfare Fund. No Firebase, no DOM: easy to test.

export const OCC = { marriage: 'Marriage', medical: 'Medical emergency', death: 'Death', other: 'Other help' };

// cash: +1 money comes in from outside, -1 money goes out, 0 internal move or no money
export const TYPES = {
  monthly:         { label: 'Monthly contribution',      cash: 1, person: 1, months: 1 },
  registration:    { label: 'Registration fee',          cash: 1, person: 1 },
  founderFee:      { label: 'Founder fee',               cash: 1, user: 1 },
  votingFee:       { label: 'Ameen fee (voting right)',  cash: 1, user: 1 },
  donation:        { label: 'Donation',                  cash: 1 },
  endowment:       { label: 'Donation to Reserve',       cash: 1 },
  persDonate:      { label: 'Personal fund to common fund', cash: 0, person: 1 },
  persWithdraw:    { label: 'Personal fund payout',      cash: -1, person: 1, occ: 1 },
  help:            { label: 'Help payment',              cash: -1, person: 1, occ: 1 },
  expense:         { label: 'Expense',                   cash: -1 },
  bankCharge:      { label: 'Bank charge',               cash: -1 },
  reserveTransfer: { label: 'Reserve to Help Pool',      cash: 0 },
  waiver:          { label: 'Monthly dues waived',       cash: 0, person: 1, months: 1 },
  poolDonation:    { label: 'Special fund donation',     cash: 1, fund: 1 },
  poolPayout:      { label: 'Special fund payout',       cash: -1, fund: 1 },
  qurbaniIn:       { label: 'Qurbani share payment',     cash: 1, fund: 1 },
  qurbaniUse:      { label: 'Qurbani share from savings', cash: 0, fund: 1 },
  qurbaniOut:      { label: 'Qurbani: bull bought',      cash: -1, fund: 1 },
  inheritOut:      { label: 'Personal fund to nominee',  cash: 0, person: 1 },
  inheritIn:       { label: 'Received as nominee',       cash: 0, person: 1 },
  inheritPaid:     { label: 'Personal fund paid to nominee', cash: -1, person: 1 },
};
// the title given to members with a voting right (one place, easy to change)
export const VOTER_TITLE = { en: 'Ameen', ur: 'امین' };
// the title of the main admin; it goes with the admin rights when they pass to someone else
export const CHAIR_TITLE = { en: 'Chairman', ur: 'چیئرمین' };

export const STATUSES = {
  child: 'Child (under 18)', student: 'Student', housewife: 'Housewife', employee: 'Employee (private job)',
  govt: 'Government employee', business: 'Business', unemployed: 'Unemployed', retired: 'Retired',
};
export const PAY_METHODS = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank transfer', cash: 'Cash to admin' };
export const PAY_KINDS = { join: 'Membership + first months', household: 'Whole household (main member + dependants)', monthly: 'Monthly contribution', donation: 'Donation to common fund', pool: 'Donation to a special fund', founder: 'Founder fee', voting: 'Ameen fee (voting right)' };

export const RELATIONS = ['Head', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Father-in-law', 'Mother-in-law', 'Brother', 'Sister', 'Grandson', 'Granddaughter', 'Daughter-in-law', 'Son-in-law', 'Other'];
export const MARITAL = ['Single', 'Married', 'Widowed', 'Divorced'];

export const DEFAULTS = {
  fundName: 'Family Welfare Fund',
  startDate: '2027-01-01',
  chair: '', treasurer: '', auditor: '',
  // --- what members pay ---
  monthlyStandard: 1000,        // adult with income (per person, per month)
  monthlyReduced: 500,          // under 18, student, housewife, unemployed
  reducedStatuses: ['student', 'housewife', 'unemployed'],
  regFee: 3000,                 // one-time registration, adults
  regFeeChild: 0,               // one-time registration, under 18
  commonPct: 0.30,              // share of every monthly payment that goes to the common fund; the rest stays in the member's own (personal) fund
  founderFee: 100000,           // one-time, makes a founder with voting right
  bigDonation: 25000,           // a donation of at least this much is announced to every member
  votingFee: 200000,            // one-time, to the common fund: makes a non-founder an Ameen (voting right)
  dueDay: 10,                   // monthly dues must be paid by this day
  maxOverdueMonths: 2,          // members with more overdue months cannot get help (admin can override)
  // --- how the common fund is used ---
  defaultInflation: 0.05,       // yearly rise in help limits when no year-specific value is set
  inflation: {},                // { "2028": 0.06, ... }
  reservePct: 0.30,             // share of every common-fund income kept in the Reserve (never spent)
  budgetPct: 0.75,              // max share of the Help Pool that can be spent in one year
  maxHelpsPerHousehold: 2,      // per calendar year
  nonMemberFactor: 0.25,        // family members who are not fund members get this share of the normal limits
  openingReserve: 0,
  openingPool: 0,
  occasions: {
    marriage: { waitMonths: 6, pct: 0.40, cap: 150000, immediatePct: 0 },
    medical:  { waitMonths: 0, pct: 0.60, cap: 300000, immediatePct: 0.5 },
    death:    { waitMonths: 0, pct: 0.25, cap: 75000,  immediatePct: 1 },
    other:    { waitMonths: 6, pct: 0.15, cap: 50000,  immediatePct: 0 },
  },
  accounts: { jazzcash: { no: '', title: '' }, easypaisa: { no: '', title: '' }, bank: { name: '', title: '', account: '' } },
  // --- added Dec 2026 ---
  timeMode: 'device',           // 'device': follow the phone's clock and time zone; 'pkt': always Pakistan time
  tiers: [20000, 50000, 75000, 100000, 200000],   // chat name colours by this year's gifts to the common fund: blue, purple, ruby, gold, gold + crown
  backupEvery: 'weekly',        // reminder to back up: daily, weekly, monthly, off
  shareBirthdays: true,         // members see upcoming birthdays (day and month only) of the family
  outsideMax: 0,                // largest help for someone outside the family without a warning (0 = no limit, only the Help Pool)
  voteAbove: 100000,            // help from the common fund above this amount goes to the voting-right holders first (admin keeps a veto)
  shareTree: true,              // members see the family tree (names, relations and pictures only)
  goal: 10000000,               // 100-year target: the common fund should reach this much in today's rupees ...
  goalYears: 20,                // ... within this many years of the start, then keep growing with inflation
  yearCapPct: 0.30,             // at most this share of the common fund (at the start of the year + this year's income) is paid as help in one year
  protectPct: 0.20,             // this share of the Help Pool is kept only for death and serious medical help
  councilYearlyOn: true,        // the yearly condition for Ameens can be switched off by the admin
  councilYearly: 100000,        // Ameens give at least this much to the common fund every year, or see the normal member screens (founders keep their rights always; they get a reminder)
};

/* ---------------- dates ---------------- */
const pad = n => String(n).padStart(2, '0');

/* ---------------- date + 24-hour time, e.g. "21 Dec 2026, 17:33 PKT" ---------------- */
// Follows the phone's own time zone (so it changes by itself if the country's time changes),
// or always Pakistan time when the admin chooses that in Fund settings.
let TIME_MODE = 'device';
export const setTimeMode = m => { TIME_MODE = m === 'pkt' ? 'pkt' : 'device'; };
export const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
export const activeZone = () => (TIME_MODE === 'pkt' ? 'Asia/Karachi' : deviceZone());
export function zoneLabel(tz, d) {
  tz = tz || activeZone();
  if (tz === 'Asia/Karachi') return 'PKT';
  try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'short' }).formatToParts(d || new Date()).find(x => x.type === 'timeZoneName'); return p ? p.value : tz; } catch (e) { return tz; }
}
// accepts a Firestore timestamp, a Date, milliseconds or an ISO string
export function toMs(v) {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (v instanceof Date) return v.getTime();
  if (typeof v.toDate === 'function') return v.toDate().getTime();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  const t = Date.parse(v); return isNaN(t) ? 0 : t;
}
export function fmtDT(v, opts = {}) {
  const ms = toMs(v); if (!ms) return '';
  const d = new Date(ms), tz = activeZone();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  const time = `${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
  if (opts.timeOnly) return time;
  const date = opts.short ? `${p.day} ${p.month}` : `${p.day} ${p.month} ${p.year}`;
  return `${date}, ${time}${opts.noZone ? '' : ' ' + zoneLabel(tz, d)}`;
}
// the calendar day (YYYY-MM-DD) of a moment in the active time zone, for "Today" / "Yesterday" separators
export function dayKey(v) {
  const ms = toMs(v); if (!ms) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: activeZone(), day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export const toISO = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const todayISO = () => toISO(new Date());
export function parseISO(s) {
  if (!s) return null;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1) : null;
}
export function monthsBetween(a, b) {
  if (!a || !b) return 0;
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0));
}
export function ageOn(dob, on) {
  const a = parseISO(dob); if (!a) return '';
  return Math.floor(monthsBetween(a, on || new Date()) / 12);
}

/* ---------------- months ---------------- */
export const ymOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
export function monthsRange(a, b) {
  const out = []; if (!a || !b) return out;
  let [y, m] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(y + '-' + pad(m)); m++; if (m > 12) { m = 1; y++; } }
  return out;
}
export function addMonths(ym, n) { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + pad(m); }
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtMonth = ym => { const [y, m] = String(ym).split('-'); return (MN[+m - 1] || '') + ' ' + y; };

/* ---------------- config ---------------- */
export function cfgOf(raw) {
  const c = raw || {};
  const out = { ...DEFAULTS, ...c, inflation: { ...(c.inflation || {}) }, occasions: {}, accounts: {} };
  for (const k of Object.keys(DEFAULTS.occasions)) out.occasions[k] = { ...DEFAULTS.occasions[k], ...((c.occasions || {})[k] || {}) };
  for (const k of Object.keys(DEFAULTS.accounts)) out.accounts[k] = { ...DEFAULTS.accounts[k], ...((c.accounts || {})[k] || {}) };
  out.reducedStatuses = Array.isArray(c.reducedStatuses) ? c.reducedStatuses : DEFAULTS.reducedStatuses;
  out.tiers = Array.isArray(c.tiers) && c.tiers.length === 5 ? c.tiers.map(Number) : DEFAULTS.tiers;
  return out;
}
export const startYear = c => +String(c.startDate).slice(0, 4);

// How much the help limits have grown with inflation since the fund started (1.00 in the first year)
export function indexFor(c, y) {
  let v = 1;
  for (let k = startYear(c) + 1; k <= y; k++) {
    const p = c.inflation[k];
    v *= 1 + ((p === undefined || p === null || p === '') ? +c.defaultInflation : +p);
  }
  return v;
}

/* ---------------- what a person pays ---------------- */
export function statusAt(person, ym) {
  const h = (person.statusHistory || []).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
  let s = person.status || '';
  if (h.length) { s = h[0].status; for (const x of h) if (x.from <= ym) s = x.status; }
  return s;
}
export function isChildAt(person, ym) {
  if (!person.dob) return false;
  const [y, m] = ym.split('-').map(Number);
  const a = ageOn(person.dob, new Date(y, m, 0));
  return a !== '' && a < 18;
}
export const isReducedAt = (c, person, ym) => isChildAt(person, ym) || c.reducedStatuses.includes(statusAt(person, ym));
export const rateFor = (c, person, ym) => (isReducedAt(c, person, ym) ? +c.monthlyReduced : +c.monthlyStandard);
export const regFeeFor = (c, person) => { const a = ageOn(person.dob); return a !== '' && a < 18 ? +c.regFeeChild : +c.regFee; };
export const isAdultNow = person => { const a = ageOn(person.dob); return a === '' || a >= 18; };

/* ---------------- money split ---------------- */
// Returns the change in: common fund (reserve+pool) and the member's personal fund
export function split(c, type, amount, extra) {
  let reserve = 0, pool = 0, personal = 0;
  const toCommon = v => { const r = Math.round(v * c.reservePct); reserve += r; pool += v - r; };
  switch (type) {
    case 'monthly': { const com = Math.round(amount * c.commonPct); toCommon(com); personal = amount - com; break; }
    case 'registration': case 'founderFee': case 'votingFee': case 'donation': toCommon(amount); break;
    case 'endowment': reserve = amount; break;
    case 'persDonate': personal = -amount; toCommon(amount); break;
    case 'persWithdraw': case 'inheritOut': case 'inheritPaid': personal = -amount; break;
    case 'inheritIn': personal = amount; break;
    case 'help': case 'expense': case 'bankCharge': pool = -amount; break;
    case 'reserveTransfer': reserve = -amount; pool = amount; break;
    default: break;
  }
  return { reserve, pool, common: reserve + pool, personal };
}
export const live = entries => entries.filter(e => !e.cancelled);
const yearOf = e => +String(e.date).slice(0, 4);

/* ---------------- a person's monthly dues and personal fund ---------------- */
export function personDues(c, person, entries, now) {
  now = now || new Date();
  const cur = ymOf(now), day = now.getDate();
  const out = { member: !!person.isMember, rows: [], unpaid: [], overdue: [], pendingNow: [], unpaidAmt: 0, overdueAmt: 0, personal: 0, given: 0, commonGiven: 0, paidMonths: 0 };
  const covered = new Set();
  for (const e of live(entries)) {
    if (e.personId !== person.id) continue;
    if (e.type === 'monthly' || e.type === 'waiver') (e.forMonths || []).forEach(m => covered.add(m));
    out.personal += e.personal || 0;
    if (e.type === 'monthly' || e.type === 'registration') { out.given += e.amount; out.commonGiven += e.common || 0; }
    if (e.type === 'persDonate') out.commonGiven += e.common || 0;
  }
  if (out.member) {
    const from = person.memberSince ? String(person.memberSince).slice(0, 7) : cur;
    for (const m of monthsRange(from, cur)) {
      const rate = rateFor(c, person, m), paid = covered.has(m);
      out.rows.push({ m, rate, paid });
      if (paid) { out.paidMonths++; continue; }
      out.unpaid.push({ m, rate }); out.unpaidAmt += rate;
      if (m < cur || day > +c.dueDay) { out.overdue.push({ m, rate }); out.overdueAmt += rate; } else out.pendingNow.push({ m, rate });
    }
  }
  return out;
}

// The next unpaid months a person could pay for (after what is already covered), including future months
export function nextMonthsToPay(c, person, entries, count, now) {
  const dues = personDues(c, person, entries, now);
  const covered = new Set(dues.rows.filter(r => r.paid).map(r => r.m));
  for (const e of live(entries)) if (e.personId === person.id && (e.type === 'monthly' || e.type === 'waiver')) (e.forMonths || []).forEach(m => covered.add(m));
  let m = person.memberSince ? String(person.memberSince).slice(0, 7) : ymOf(now || new Date());
  const out = [];
  while (out.length < count && out.length < 600) { if (!covered.has(m)) out.push({ m, rate: rateFor(c, person, m) }); m = addMonths(m, 1); }
  return out;
}

// Public list of members who have not paid on time
export function defaulterList(c, persons, entries, now) {
  const out = [];
  for (const p of persons) {
    if (!p.isMember || p.deathDate) continue;
    const d = personDues(c, p, entries, now);
    if (d.overdue.length) out.push({ name: p.fullName, months: d.overdue.length, amount: d.overdueAmt, since: d.overdue[0].m });
  }
  return out.sort((a, b) => b.months - a.months || (a.name < b.name ? -1 : 1));
}

/* ---------------- whole fund ---------------- */
export function fundState(c, entries, now) {
  now = now || new Date();
  const Y = now.getFullYear(), jan = Y + '-01-01';
  let reserve = +c.openingReserve || 0, pool = +c.openingPool || 0, poolStart = +c.openingPool || 0, poolIn = 0, helped = 0, helpCount = 0, personal = 0, spent = 0, special = 0, commonStart = (+c.openingReserve || 0) + (+c.openingPool || 0), commonIn = 0;
  for (const e of live(entries)) {
    if (e.fundId) { special += (TYPES[e.type]?.cash ?? 1) * e.amount; continue; }
    reserve += e.reserve || 0; pool += e.pool || 0; personal += e.personal || 0;
    if (e.date < jan) { poolStart += e.pool || 0; commonStart += (e.reserve || 0) + (e.pool || 0); }
    else if (yearOf(e) === Y) {
      if ((e.pool || 0) > 0) poolIn += e.pool;
      const cm = (e.reserve || 0) + (e.pool || 0); if (cm > 0) commonIn += cm;
      if (e.type === 'help') { helped += e.amount; helpCount++; }
      if (e.type === 'expense' || e.type === 'bankCharge') spent += e.amount;
    }
  }
  const yearCap = Math.round((c.yearCapPct ?? 1) * (commonStart + commonIn));
  const protectedAmt = Math.max(0, Math.round(pool * (+c.protectPct || 0)));
  return {
    Y, reserve, pool, total: reserve + pool, personal, special, held: reserve + pool + personal + special, helped, helpCount, spent,
    budget: Math.max(0, Math.min(c.budgetPct * (poolStart + poolIn), yearCap) - helped), yearCap, capUsedPct: yearCap > 0 ? Math.min(100, Math.round(helped / yearCap * 100)) : 0,
    protectedAmt, openPool: Math.max(0, pool - protectedAmt), idx: indexFor(c, Y),
  };
}

export function capFor(c, st, occ, member = true) {
  const o = c.occasions[occ];
  const v = Math.round(o.cap * st.idx * (member ? 1 : +c.nonMemberFactor) / 1000) * 1000;
  return v;
}

/* ---------------- special (pool) funds: collected for one purpose, kept apart from the common fund ---------------- */
export function specialBalance(entries, fundId) {
  let inn = 0, out = 0, donors = new Set(), n = 0;
  for (const e of live(entries)) {
    if (e.fundId !== fundId) continue;
    if (e.type === 'poolDonation') { inn += e.amount; n++; donors.add(e.uid || e.donorName || e.personName || e.id); }
    else if (e.type === 'poolPayout') out += e.amount;
  }
  return { collected: inn, paidOut: out, balance: inn - out, donors: donors.size, count: n };
}

/* ---------------- a person's eligibility for help from the common fund ---------------- */
export function personHelpStats(person, entries, Y) {
  let total = 0, marriages = 0, deaths = 0, householdThisYear = 0; const history = [];
  for (const e of live(entries)) {
    if (e.type !== 'help') continue;
    if (e.personId === person.id) { total += e.amount; if (e.occasion === 'marriage') marriages++; if (e.occasion === 'death') deaths++; history.push(e); }
    if (e.householdId && e.householdId === person.householdId && yearOf(e) === Y) householdThisYear++;
  }
  return { total, marriages, deaths, householdThisYear, history };
}

export function eligibility(c, st, person, occ, need, entries, now) {
  const o = c.occasions[occ];
  const member = !!person?.isMember, f = member ? 1 : +c.nonMemberFactor;
  // marriage and other help cannot touch the protected part of the Help Pool (kept for death and serious medical help)
  const usable = (occ === 'death' || occ === 'medical') ? st.pool : (st.openPool ?? st.pool);
  const cap = capFor(c, st, occ, member), poolShare = Math.round(o.pct * usable * f);
  let reason = '', hs = null, onRecord = 0, dues = null;
  if (!person) reason = 'Choose a family member from the record.';
  else {
    hs = personHelpStats(person, entries, st.Y);
    dues = personDues(c, person, entries, now);
    const since = member && person.memberSince ? parseISO(person.memberSince) : parseISO(person.registeredOn);
    onRecord = monthsBetween(since || new Date(), now || new Date());
    if (!person.verified) reason = 'This family record is not verified by the admin yet.';
    else if (occ !== 'death' && person.deathDate) reason = 'This person is recorded as deceased.';
    else if (occ === 'death' && !person.deathDate) reason = 'Record the date of death in the family record first.';
    else if (member && onRecord < o.waitMonths) reason = `Member for ${onRecord} month(s); ${o.waitMonths} needed.`;
    else if (occ === 'marriage' && hs.marriages >= 1) reason = 'Marriage help has already been given to this person.';
    else if (occ === 'death' && hs.deaths >= 1) reason = 'Death help has already been given for this person.';
    else if (hs.householdThisYear >= c.maxHelpsPerHousehold) reason = `This household already received help ${hs.householdThisYear} time(s) this year (limit ${c.maxHelpsPerHousehold}).`;
    else if (member && dues.overdue.length > +c.maxOverdueMonths) reason = `${dues.overdue.length} months of dues are overdue (limit ${c.maxOverdueMonths}).`;
    else if (usable <= 0) reason = (occ === 'death' || occ === 'medical') ? 'The Help Pool is empty.' : 'Only the protected part of the Help Pool is left (kept for death and serious medical help).';
    else if (st.budget <= 0) reason = 'This year\'s help budget is used up.';
  }
  const max = reason ? 0 : Math.floor(Math.min(cap, poolShare, st.budget, need > 0 ? need : cap) / 1000) * 1000;
  const immediate = Math.floor(max * o.immediatePct / 1000) * 1000;
  return { ok: !reason, reason, member, cap, poolShare, max, immediate, later: max - immediate, onRecord, hs, dues };
}

// Own personal fund may be used only for these occasions
export const PERSONAL_OCC = ['medical', 'marriage'];

/* ---------------- marriage: split a married child into a new household ---------------- */
export function needsSeparation(before, after) {
  const child = ['Son', 'Daughter', 'Brother', 'Sister', 'Grandson', 'Granddaughter', 'Other'].includes(after.relation);
  const nowMarried = after.maritalStatus === 'Married' && (!before || before.maritalStatus !== 'Married');
  return child && nowMarried;
}

/* ---------------- money per person, family and household ---------------- */
// One pass over the ledger: personal fund, what went to the common fund, months paid, by person
export function personTotals(entries, Y) {
  const m = new Map();
  const get = id => m.get(id) || m.set(id, { personal: 0, commonGiven: 0, commonYear: 0, monthlyPaid: 0, helpReceived: 0, usedOwn: 0 }).get(id);
  for (const e of live(entries)) {
    if (!e.personId) continue;
    const t = get(e.personId);
    t.personal += e.personal || 0;
    if (e.type === 'monthly' || e.type === 'registration' || e.type === 'persDonate') { t.commonGiven += e.common || 0; if (yearOf(e) === Y) t.commonYear += e.common || 0; }
    if (e.type === 'monthly') t.monthlyPaid += e.amount;
    if (e.type === 'help') t.helpReceived += e.amount;
    if (e.type === 'persWithdraw') t.usedOwn += e.amount;
  }
  return m;
}

// Close family of a person, worked out from the family record:
// husband/wife, mother/father, sons/daughters and brothers/sisters.
// Married children have their own household that points back to the parents' household (parentHouseholdId).
export function immediateFamily(person, persons, households) {
  if (!person) return [];
  const hh = id => households.find(h => h.id === id);
  const inH = (hid, rels) => persons.filter(p => p.householdId === hid && p.id !== person.id && rels.includes(p.relation));
  const headOf = hid => persons.find(p => p.householdId === hid && p.relation === 'Head');
  const branchHeads = hid => households.filter(h => h.parentHouseholdId === hid).map(h => persons.find(p => p.id === h.originPersonId) || headOf(h.id)).filter(Boolean);
  const out = new Map();
  const add = (list, rel) => list.forEach(p => { if (p && p.id !== person.id && !out.has(p.id)) out.set(p.id, { person: p, rel }); });
  const H = person.householdId, h = hh(H), r = person.relation;
  if (r === 'Head') {
    add(inH(H, ['Spouse']), 'Spouse');
    add([...inH(H, ['Son', 'Daughter']), ...branchHeads(H)], 'Child');
    add(inH(H, ['Father', 'Mother']), 'Parent');
    add(inH(H, ['Brother', 'Sister']), 'Sibling');
    if (h?.parentHouseholdId) {
      const P = h.parentHouseholdId;
      add(inH(P, ['Head', 'Spouse', 'Father', 'Mother'].filter(x => x === 'Head' || x === 'Spouse')), 'Parent');
      add([...inH(P, ['Son', 'Daughter']), ...branchHeads(P)], 'Sibling');
    }
  } else if (r === 'Spouse') {
    add(inH(H, ['Head']), 'Spouse');
    add([...inH(H, ['Son', 'Daughter']), ...branchHeads(H)], 'Child');
    add(inH(H, ['Father-in-law', 'Mother-in-law']), 'Parent');
  } else if (r === 'Son' || r === 'Daughter') {
    add(inH(H, ['Head', 'Spouse']), 'Parent');
    add([...inH(H, ['Son', 'Daughter']), ...branchHeads(H)], 'Sibling');
  } else if (r === 'Father' || r === 'Mother') {
    add(inH(H, [r === 'Father' ? 'Mother' : 'Father']), 'Spouse');
    add(inH(H, ['Head', 'Brother', 'Sister']), 'Child');
    if (h?.parentHouseholdId) add([...inH(h.parentHouseholdId, ['Son', 'Daughter']), ...branchHeads(h.parentHouseholdId)], 'Child');
  } else if (r === 'Brother' || r === 'Sister') {
    add(inH(H, ['Head', 'Brother', 'Sister']), 'Sibling');
    add(inH(H, ['Father', 'Mother']), 'Parent');
  }
  const order = { Spouse: 0, Parent: 1, Child: 2, Sibling: 3 };
  return [...out.values()].filter(x => !x.person.deathDate).sort((a, b) => order[a.rel] - order[b.rel] || (a.person.fullName < b.person.fullName ? -1 : 1));
}

// Automatic plan for a help request (marriage / medical emergency):
// 1) the person's own personal fund, 2) the personal funds of the close family (shared in proportion
// to what each has), 3) the common fund, up to what the rules allow. Death and other help come from the common fund only.
export function helpPlan(c, st, person, occ, need, entries, family, opts = {}) {
  need = Math.max(0, Math.round(+need || 0));
  const totals = opts.totals || personTotals(entries, st.Y);
  const bal = p => Math.max(0, Math.round((totals.get(p.id) || {}).personal || 0));
  const usePersonal = PERSONAL_OCC.includes(occ);
  const skip = new Set(opts.skip || []);
  let left = need;
  const own = usePersonal && person?.isMember ? Math.min(left, bal(person)) : 0; left -= own;
  const fam = (family || []).filter(f => f.person.isMember && !skip.has(f.person.id)).map(f => ({ ...f, balance: usePersonal ? bal(f.person) : 0, amount: 0 }));
  const pool = fam.reduce((a, f) => a + f.balance, 0);
  if (usePersonal && left > 0 && pool > 0) {
    const take = Math.min(left, pool);
    let given = 0;
    for (const f of fam) { f.amount = Math.floor(take * f.balance / pool); given += f.amount; }
    for (const f of fam.slice().sort((a, b) => (b.balance - b.amount) - (a.balance - a.amount))) { if (given >= take) break; const add = Math.min(take - given, f.balance - f.amount); f.amount += add; given += add; }
    left -= given;
  }
  const el = person ? eligibility(c, st, person, occ, 0, entries, opts.now) : null;
  const common = el && el.ok && left > 0 ? Math.min(left, el.max) : 0;
  left -= common;
  return { need, own, ownBalance: person ? bal(person) : 0, family: fam, familyTotal: fam.reduce((a, f) => a + f.amount, 0), familyAvailable: pool, common, gap: left, el, usePersonal };
}

// The family's funds, household by household (for the admin's Family funds page and the Founders' room)
export function familyFunds(households, persons, entries, Y) {
  const t = personTotals(entries, Y);
  return households.map(h => {
    const ps = persons.filter(p => p.householdId === h.id).map(p => ({ p, t: t.get(p.id) || { personal: 0, commonGiven: 0, commonYear: 0, monthlyPaid: 0, helpReceived: 0, usedOwn: 0 } }));
    const sum = k => ps.reduce((a, x) => a + (x.t[k] || 0), 0);
    return { h, people: ps, personal: sum('personal'), commonGiven: sum('commonGiven'), commonYear: sum('commonYear'), helpReceived: sum('helpReceived'), members: ps.filter(x => x.p.isMember && !x.p.deathDate).length };
  });
}

/* ---------------- chat name colours: what each user gave to the common fund this year ---------------- */
export const TIER_KEYS = ['', 'blue', 'purple', 'ruby', 'gold', 'crown'];
export const COMMON_GIFT_TYPES = ['donation', 'endowment', 'founderFee', 'votingFee', 'persDonate'];
export function giftsByUser(entries, Y, ownerOfPerson) {
  const m = new Map();
  for (const e of live(entries)) {
    if (!COMMON_GIFT_TYPES.includes(e.type) || yearOf(e) !== Y) continue;
    const u = e.uid || (e.personId && ownerOfPerson ? ownerOfPerson(e.personId) : '') || e.benefUid; if (!u) continue;
    m.set(u, (m.get(u) || 0) + e.amount);
  }
  return m;
}
export function tierFor(c, amount) { let t = 0; (c.tiers || DEFAULTS.tiers).forEach((min, i) => { if (amount >= min && min > 0) t = i + 1; }); return t; }

/* ---------------- money in and out, month by month (last 12 months) ---------------- */
export function last12(entries, now) {
  now = now || new Date();
  const out = [];
  for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); out.push({ ym: ymOf(d), inn: 0, out: 0 }); }
  const idx = new Map(out.map((x, i) => [x.ym, i]));
  for (const e of live(entries)) {
    const i = idx.get(String(e.date).slice(0, 7)); if (i === undefined) continue;
    const t = TYPES[e.type]; if (!t) continue;
    if (t.cash > 0) out[i].inn += e.amount; else if (t.cash < 0) out[i].out += e.amount;
  }
  return out;
}

/* ---------------- birthdays and wedding anniversaries in the next days ---------------- */
export function upcomingEvents(persons, days = 30, now) {
  now = now || new Date(); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const out = [];
  const next = iso => { const d = parseISO(iso); if (!d) return null; let n = new Date(t0.getFullYear(), d.getMonth(), d.getDate()); if (n < t0) n = new Date(t0.getFullYear() + 1, d.getMonth(), d.getDate()); return n; };
  for (const p of persons) {
    if (p.deathDate) continue;
    const b = next(p.dob); if (b && (b - t0) / 864e5 <= days) out.push({ kind: 'birthday', name: p.fullName, personId: p.id, md: toISO(b).slice(5), inDays: Math.round((b - t0) / 864e5), age: b.getFullYear() - parseISO(p.dob).getFullYear() });
    if (p.relation === 'Head' && p.marriedOn && p.maritalStatus === 'Married') { const a = next(p.marriedOn); if (a && (a - t0) / 864e5 <= days) out.push({ kind: 'anniversary', name: p.fullName + (p.spouseName ? ' & ' + p.spouseName : ''), personId: p.id, md: toISO(a).slice(5), inDays: Math.round((a - t0) / 864e5), years: a.getFullYear() - parseISO(p.marriedOn).getFullYear() }); }
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

/* ---------------- Islamic (Hijri) calendar, Umm al-Qura: approximate, moon sighting can move a date by a day ---------------- */
export function hijri(d) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d).map(x => [x.type, x.value]));
    return { y: parseInt(p.year), m: +p.month, d: +p.day };
  } catch (e) { return null; }
}
// Gregorian dates (YYYY-MM-DD) in a Gregorian year that fall on a given Hijri month/day
export function hijriDatesIn(gYear, hm, hd) {
  const out = [];
  for (let t = new Date(gYear, 0, 1); t.getFullYear() === gYear; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) { const h = hijri(t); if (h && h.m === hm && h.d === hd) out.push(toISO(t)); }
  return out;
}
export function ramadanDays(gYear, shift = 0) {
  const out = [];
  for (let t = new Date(gYear, 0, 1); t.getFullYear() === gYear; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) { const h = hijri(t); if (h && h.m === 9) { const x = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (+shift || 0)); out.push({ date: toISO(x), day: h.d, hy: h.y }); } }
  return out;
}
const FIXED_HOLIDAYS = [['02-05', 'Kashmir Solidarity Day'], ['03-23', 'Pakistan Day'], ['05-01', 'Labour Day'], ['05-28', 'Youm-e-Takbeer'], ['08-14', 'Independence Day'], ['11-09', 'Iqbal Day'], ['12-25', 'Quaid-e-Azam Day']];
const ISLAMIC_HOLIDAYS = [[10, 1, 'Eid ul Fitr', 3], [12, 10, 'Eid ul Adha', 3], [1, 9, 'Ashura', 2], [3, 12, 'Eid Milad un Nabi', 1]];
// Pakistan public holidays of a year: fixed dates plus Islamic dates (approximate); `extra` = admin's own list [{date, name}], `off` = dates to drop
export function pakHolidays(gYear, extra = [], off = []) {
  const out = FIXED_HOLIDAYS.map(([md, name]) => ({ date: `${gYear}-${md}`, name, islamic: false }));
  for (const [m, d, name, days] of ISLAMIC_HOLIDAYS) for (const iso of hijriDatesIn(gYear, m, d)) for (let k = 0; k < days; k++) { const t = parseISO(iso); t.setDate(t.getDate() + k); out.push({ date: toISO(t), name: days > 1 ? `${name} (day ${k + 1})` : name, islamic: true }); }
  for (const x of extra || []) if (String(x.date).startsWith(String(gYear))) out.push({ date: x.date, name: x.name, islamic: false, added: true });
  return out.filter(x => !(off || []).includes(x.date)).sort((a, b) => (a.date < b.date ? -1 : 1));
}
export function eidUlAdha(gYear) { const d = hijriDatesIn(gYear, 12, 10)[0]; return d ? { date: d, hy: hijri(parseISO(d)).y } : null; }

/* ---------------- sehri and iftar (Fajr at 18°, Maghrib at sunset), for a place ---------------- */
// Standard solar formulas (as used by most prayer-time tables); Hanafi/Karachi Fajr angle 18°. Times are approximate (a minute or two).
export function sunTimes(dateISO, lat, lng, tz) {
  const d = parseISO(dateISO), rad = Math.PI / 180;
  const jd = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * jd) % 360, q = (280.459 + 0.98564736 * jd) % 360;
  const Lm = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360, e = 23.439 - 0.00000036 * jd;
  const RA = Math.atan2(Math.cos(e * rad) * Math.sin(Lm * rad), Math.cos(Lm * rad)) / rad / 15;
  const dec = Math.asin(Math.sin(e * rad) * Math.sin(Lm * rad)) / rad;
  const EqT = q / 15 - ((RA % 24) + 24) % 24;
  const noon = 12 - (lng / 15) - EqT;   // UTC hours
  const ha = ang => Math.acos((-Math.sin(ang * rad) - Math.sin(lat * rad) * Math.sin(dec * rad)) / (Math.cos(lat * rad) * Math.cos(dec * rad))) / rad / 15;
  const fajr = noon - ha(18), sunset = noon + ha(0.833), sunrise = noon - ha(0.833);
  const fmt = h => { const ms = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + h * 3600e3; return new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)); };
  return { sehri: fmt(fajr), iftar: fmt(sunset), sunrise: fmt(sunrise) };
}

/* ---------------- 100-year target ---------------- */
// The fund should reach `goal` (in first-year rupees) by start + goalYears, growing steadily, and then keep pace
// with inflation for the rest of the 100 years. Everything is compared in today's rupees using the inflation index.
export function targetMeter(c, st, firstYearTotal) {
  const y0 = startYear(c), Y = st.Y, n = Math.max(1, +c.goalYears || 20), goal = Math.max(1, +c.goal || 1);
  const base = Math.max(1, firstYearTotal || 1), k = Math.min(n, Math.max(0, Y - y0 + 1));
  const realTarget = Y - y0 + 1 >= n ? goal : Math.round(base * Math.pow(goal / base, k / n));
  const idx = st.idx || indexFor(c, Y), target = Math.round(realTarget * idx), real = Math.round(st.total / idx);
  return { year: Y, yearNo: Y - y0 + 1, yearsLeft: Math.max(0, y0 + 99 - Y), target, realTarget, real, nominal: st.total, pct: Math.min(100, Math.round(st.total / Math.max(1, target) * 100)), onTrack: st.total >= target, sustainable: Math.round(real * 0.04), goal, goalYear: y0 + n - 1, idx };
}

/* ---------------- yearly report ---------------- */
export function yearReport(c, entries, Y) {
  const E = live(entries).filter(e => !e.fundId);
  let open = (+c.openingReserve || 0) + (+c.openingPool || 0), close = open;
  const r = { year: Y, monthly: 0, monthlyCommon: 0, fees: 0, donations: 0, helped: 0, helpCount: 0, byOcc: {}, expenses: 0, personalIn: 0, personalOut: 0, special: { inn: 0, out: 0 }, donors: new Map() };
  for (const e of live(entries)) {
    const y = +String(e.date).slice(0, 4);
    if (e.fundId) { if (y === Y) { if (e.type === 'poolDonation') r.special.inn += e.amount; else r.special.out += e.amount; } continue; }
    const d = (e.reserve || 0) + (e.pool || 0);
    if (y < Y) { open += d; close += d; continue; }
    if (y > Y) continue;
    close += d;
    if (e.type === 'monthly') { r.monthly += e.amount; r.monthlyCommon += e.common || 0; r.personalIn += e.personal || 0; }
    else if (['registration', 'founderFee', 'votingFee'].includes(e.type)) r.fees += e.amount;
    else if (e.type === 'donation' || e.type === 'endowment' || e.type === 'persDonate') { r.donations += e.amount; const k = e.donorName || e.uid || e.personName || ''; if (k && e.type !== 'persDonate') r.donors.set(k, (r.donors.get(k) || 0) + e.amount); }
    else if (e.type === 'help') { r.helped += e.amount; r.helpCount++; const o = r.byOcc[e.occasion] || (r.byOcc[e.occasion] = { n: 0, amt: 0 }); o.n++; o.amt += e.amount; }
    else if (e.type === 'expense' || e.type === 'bankCharge') r.expenses += e.amount;
    if (e.type === 'persWithdraw') r.personalOut += e.amount;
  }
  r.open = Math.round(open); r.close = Math.round(close); r.growth = open > 0 ? Math.round((close - open) / open * 1000) / 10 : null;
  r.donors = [...r.donors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  void E;
  return r;
}

/* ---------------- password strength ---------------- */
const COMMON_PW = ['password', 'password1', '12345678', '123456789', '1234567890', 'qwerty123', 'pakistan', 'pakistan123', 'iloveyou', 'abc12345', '11111111', '00000000', 'admin123', 'welcome1', 'bismillah', 'allah786', 'pakistan786', '786786786'];
export function passwordCheck(pw, ctx = {}) {
  pw = String(pw || ''); const low = pw.toLowerCase(), msgs = [];
  if (pw.length < 10) msgs.push('At least 10 characters.');
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) msgs.push('Use letters and numbers.');
  if (COMMON_PW.some(x => low.includes(x))) msgs.push('Too common. Choose something harder to guess.');
  const parts = [String(ctx.email || '').split('@')[0], ...String(ctx.name || '').split(/\s+/)].map(x => x.toLowerCase()).filter(x => x.length >= 4);
  if (parts.some(x => low.includes(x))) msgs.push('Do not use your name or email in the password.');
  let score = 0; if (pw.length >= 10) score++; if (pw.length >= 14) score++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++; if (/[^A-Za-z0-9]/.test(pw)) score++; if (msgs.length) score = Math.min(score, 1);
  return { ok: !msgs.length, score, msgs };
}

/* ---------------- amount in words (Pakistani system) ---------------- */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const w2 = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
function wordsRaw(v) {
  const parts = [];
  const cr = Math.floor(v / 1e7), l = Math.floor(v % 1e7 / 1e5), t = Math.floor(v % 1e5 / 1e3), h = Math.floor(v % 1e3 / 100), r = v % 100;
  if (cr) parts.push((cr < 100 ? w2(cr) : wordsRaw(cr)) + ' Crore');
  if (l) parts.push(w2(l) + ' Lakh'); if (t) parts.push(w2(t) + ' Thousand'); if (h) parts.push(ONES[h] + ' Hundred'); if (r) parts.push(w2(r));
  return parts.join(' ');
}
export function words(v) { v = Math.round(+v || 0); return v ? wordsRaw(v) + ' Rupees Only' : ''; }

/* ---------------- formatting & checks ---------------- */
const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const num = v => NF.format(Math.round(+v || 0));
export const rs = v => 'Rs ' + num(v);
export const cnicOk = s => /^\d{5}-\d{7}-\d$/.test(String(s || '').trim());
export function formatCnic(s) {
  const d = String(s || '').replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return d.slice(0, 5) + '-' + d.slice(5);
  return d.slice(0, 5) + '-' + d.slice(5, 12) + '-' + d.slice(12);
}
export const maskId = s => { const v = String(s || ''); return v.length > 4 ? '•••••-•••••' + v.slice(-4) : v; };
export const userIdOk = s => /^[a-z0-9_.]{3,20}$/.test(String(s || ''));
