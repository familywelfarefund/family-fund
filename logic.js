// Pure calculations for the Family Welfare Fund. No Firebase, no DOM: easy to test.

export const OCC = { marriage: 'Marriage', medical: 'Medical emergency', death: 'Death', other: 'Other help' };

// cash: +1 money comes in from outside, -1 money goes out, 0 internal move or no money
export const TYPES = {
  monthly:         { label: 'Monthly contribution',      cash: 1, person: 1, months: 1 },
  registration:    { label: 'Registration fee',          cash: 1, person: 1 },
  founderFee:      { label: 'Trustee fee',               cash: 1, user: 1 },
  votingFee:       { label: 'Advisor yearly gift', cash: 1, user: 1 },
  donation:        { label: 'Donation',                  cash: 1 },
  endowment:       { label: 'Donation to Reserve',       cash: 1 },
  persDonate:      { label: 'Personal fund to common fund', cash: 0, person: 1 },
  persWithdraw:    { label: 'Personal fund payout',      cash: -1, person: 1, occ: 1 },
  famRepayIn:      { label: 'Family qarz repaid',        cash: 1, person: 1 },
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
  qurbaniRefund:   { label: 'Qurbani: difference returned', cash: -1, fund: 1 },
  inheritOut:      { label: 'Inheritance: to an heir',  cash: 0, person: 1 },
  inheritIn:       { label: 'Inheritance received',       cash: 0, person: 1 },
  inheritPaid:     { label: 'Inheritance paid in cash', cash: -1, person: 1 },
  loanOut:         { label: 'Qarz-e-hasna given',        cash: -1, person: 1 },
  loanRepay:       { label: 'Qarz-e-hasna instalment',   cash: 1, person: 1 },
  scholarship:     { label: 'Education scholarship',     cash: -1, person: 1 },
  loanWaive:       { label: 'Qarz-e-hasna waived (written off)', cash: 0, person: 1 },
  opening:         { label: 'Opening balance (before the app)', cash: 0, person: 1, months: 1 },
  refund:          { label: 'Refund (money paid back)',  cash: -1 },
  txFeeIn:         { label: 'Transaction fee (paid by the member)', cash: 1 },   // v9.5: kept apart in the Transaction fees head; it pays the bank and wallet charges   // v9.4: takes back the same shares the original entry added
};
// the chain of command (one place, easy to change):
// Chairman (main admin) > Trustees (founders, for life) > Advisors (vote, by yearly gift) > Advisors (opinion, by yearly gift) > Members
export const TRUSTEE_TITLE = { en: 'Trustee', ur: 'ٹرسٹی' };
export const VOTER_TITLE = { en: 'Advisor', ur: 'مشیر' };
export const ADVISOR_TITLE = { en: 'Advisor', ur: 'مشیر' };
// the title of the Chairman; it goes with the Chairman rights when they pass to someone else
export const CHAIR_TITLE = { en: 'Chairman', ur: 'چیئرمین' };

export const STATUSES = {
  child: 'Child (under 18)', student: 'Student', housewife: 'Housewife', employee: 'Employee (private job)',
  govt: 'Government employee', business: 'Business', unemployed: 'Unemployed', retired: 'Retired',
};
export const PAY_METHODS = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank transfer', cash: 'Cash to admin' };
export const PAY_KINDS = { join: 'Membership + first months', household: 'Whole household (main member + dependants)', monthly: 'Monthly contribution', donation: 'Donation to common fund', pool: 'Donation to a special fund', loan: 'Qarz-e-hasna instalment', famRepay: 'Family qarz repayment', founder: 'Trustee offer (to the common fund)', voting: 'Yearly gift (Advisor)' };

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
  founderFee: 100000,           // one-time, makes a Trustee with voting right
  bigDonation: 25000,           // a donation of at least this much is announced to every member
  voteAll: true,                // Trustees and Advisors vote first on every support that uses the common fund (only on that part)
  famScope: 'close',           // marriage/medical: family contributions from the close family ('close') or every member's personal fund ('all')
  commonForPersonal: true,      // marriage/medical: after own fund and family contributions, the common fund may cover the rest
  votingFee: 200000,            // Advisor: gives at least this much to the common fund in a year (votes)
  advisorYearly: 100000,        // Advisor: gives at least this much to the common fund in a year (sees the fund, gives opinions)
  advisorsVote: false,          // the Chairman can let Advisors vote too
  trusteeLaunch: '',            // the app's launch date for the Trustee offer (empty: the fund's start date)
  trusteeMonths: 6,             // whoever gives the Trustee amount to the common fund within this many months of the launch becomes a Trustee for life
  trusteeOfferOn: true,
  dastoorVersion: 1,            // members accept the rules (Dastoor); the Chairman raises this when the rules change
  putUpRequired: true,          // a member's support request is first put up by a Trustee or Advisor, then voted on
  quizOn: true,                 // the daily quiz for everyone (runs by itself)
  quizCount: 10,                // questions a day
  quizPrizes: [1000, 700, 500], // prizes for 1st, 2nd and 3rd (Rs), from the common fund, recorded by themselves
  quizBudget: 2500,             // the most paid in prizes in one month (Rs)
  quizMinAge: 6, quizMaxAge: 120, quizSeconds: 15, quizOwn: [],
  quizCustom: '',               // (older setting) the Chairman's own questions are now in quizOwn, with hashed answers
  cakeOn: false,                // a birthday cake for every member from the common fund (the Chairman approves each one)
  cakeAmount: 2000,             // the cake amount (Rs)
  stageDays: { verify: 3, advise: 2, review: 3, vote: 5, chair: 7 },
  councilVotes: true,          // v9.3: Trustees vote; Advisors give advice and an amount (set true to let them vote too)   // normal time for each stage; the system shortens it by the case
  marriageLeadDays: 75,         // a marriage's money should be approved about 2 to 3 months before the wedding
  opLeadDays: 3,                // an operation's money should be approved this many days before its date
  medExcluded: ['dental', 'opd', 'checkup', 'cosmetic', 'glasses', 'vitamins', 'pregnancy', 'abroad'],   // kinds of medical care the common fund does not pay for (own savings can still be used)
  verifyNeed: 1,                // Verification Officers who must verify each case (1 or 2)
  authority: { advisor: 10, council: 10, trustee: 15, chair: 20 },   // v9.5: Advisor 10%, Trustee 15%, Chairman at most 20%   // how far (in % of the system's common-fund suggestion) each rank may raise or lower it on a file; the Chairman has no limit
  emergencyLimit: 50000,        // the Chairman can release this much at once for a death or accident, without waiting for votes
  progKeepPct: 0.5,             // share of the open help pool always kept for death and medical help (loans and scholarships never touch it)
  progMonthly: 100000,          // at most this much a month for scholarships (loans follow their own 50 lakh rule)
  loanFundMin: 5000000,         // qarz-e-hasna opens only while the common fund holds at least this much, and a loan may never take it below
  loanMin: 200000, loanMax: 500000, loanMaxMonths: 24,
  scholarMax: 100000, scholarRewardMax: 10000,
  cakeDaysBefore: 3,            // the Chairman is reminded this many days before the birthday         // the Trustee offer (announcement on Home and automatic title)
  expenseFundMin: 5000000,      // gifts and expenses from the common fund start only once the common fund holds this much
  expTwoAbove: 25000,           // a claim above this needs an official's approval as well as the Chairman's
  invoiceStart: '2027-01',      // v9.3: the launch month: no invoice or monthly due for any month before it (members can sign up earlier)
  autoInvoices: true,           // an invoice appears by itself for every new family member (joining) and every month (monthly dues)
  invoiceDays: 15,              // a joining invoice is due this many days after the person is added
  closedUpTo: '',               // books closed up to this date (YYYY-MM-DD): no entry can be added or cancelled on or before it
  dueDay: 10,                   // monthly dues must be paid by this day
  maxOverdueMonths: 2,          // members with more overdue months cannot get help (admin can override)
  // --- how the common fund is used ---
  defaultInflation: 0.05,       // yearly rise in help limits when no year-specific value is set
  inflation: {},                // { "2028": 0.06, ... }
  reservePct: 0.40,             // share of every common-fund income kept in the Reserve (never spent)
  budgetPct: 0.75,              // max share of the Help Pool that can be spent in one year
  maxHelpsPerHousehold: 2,      // per calendar year
  nonMemberFactor: 0.25,
  healthLatePts: 5,              // v9.5: account health: points off for each late month in the last 12 months
  healthDonStep: 500, healthDonPts: 5,
  healthStreakPts: 5,            // v9.5: every 12 months in a row paid on time bring back 5 points   // v9.5: every Rs 500 given to the common fund brings back 5 points (dues must be paid first)
  arrearsCutPct: 0.20,          // v9.5: each month of unpaid dues cuts a member's common-fund help limit by this share
  arrearsFloorPlus: 0.10,       // v9.5: however much is unpaid, the limit stays this much above a non-member's        // family members who are not fund members get this share of the normal limits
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
  tiers: [20000, 50000, 75000, 100000, 200000],   // chat ranks by this year's gifts to the common fund: [0] Supporter (blue), [1] Patron (teal); the rest are kept for old data
  rankColors: null,             // chat name colours per rank (null: RANK_COLORS)
  chatPriv: null,               // chat privileges: the lowest rank for pictures, voice, pinning and announcements (null: CHAT_PRIV)
  backupEvery: 'weekly',        // reminder to back up: daily, weekly, monthly, off
  shareBirthdays: true,         // members see upcoming birthdays (day and month only) of the family
  outsideMax: 0,                // largest help for someone outside the family without a warning (0 = no limit, only the Help Pool)
  voteAbove: 100000,            // help from the common fund above this amount goes to the voting-right holders first (admin keeps a veto)
  shareTree: true,              // members see the family tree (names, relations and pictures only)
  goal: 10000000,               // 100-year target: the common fund should reach this much in today's rupees ...
  goalYears: 20,                // ... within this many years of the start, then keep growing with inflation
  yearCapPct: 0.30,             // at most this share of the common fund (at the start of the year + this year's income) is paid as help in one year
  yearIncomePct: 0.60,          // v9.4 yearly limit: 60% of the year's new money for the common fund ...
  savingsPct: 0.05,             // ... plus 5% of the savings it held on 1 January
  headPct: { marriage: 0.15, medical: 0.25, other: 0.20 },   // v9.4: the yearly limit is shared by the heads in this ratio (15 : 25 : 20)
  rolloverPct: 0.60,            // v9.5: 60% of each year's unspent money moves into the Reserve at the year's end
  emgObjHours: 24,
  overrideMaxPct: 0.5,          // v9.5: the Chairman's override of a child's objection takes at most half of that person's savings              // v9.5: in an emergency a child's share is used unless they object within this many hours
  carryPct: 0.40,               // v9.5: 40% of each year's unspent money is added to next year's spending limit
  caseMaxPct: 0.20,             // v9.4: no single case may take more than this share of the Help Pool, even with the Chairman's approval (the Reserve is never touched)
  emergencyRate: 0.06,          // v9.4: expected help cases a year for each 100 members is 6 (used to judge the risk of a big payment)
  protectPct: 0.20,             // this share of the Help Pool is kept only for death and serious medical help
  councilYearlyOn: true,        // titles by yearly gift (Advisor) are on; the Chairman can switch them off
  councilYearly: 100000,        // (older setting, kept for old data) now the Advisor amount is advisorYearly
};

/* ---------------- dates ---------------- */
const pad = n => String(n).padStart(2, '0');

/* ---------------- date + 24-hour time, e.g. "21 Dec 2026, 17:33 PKT" ---------------- */
// Follows the phone's own time zone (so it changes by itself if the country's time changes),
// or always Pakistan time when the Chairman chooses that in Fund settings.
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
  const t = String(s).trim();
  // also read a date typed as day/month/year (15/04/2012, 15-04-2012, 15.04.2012)
  const dmy = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  if (dmy) return new Date(+dmy[3], +dmy[2] - 1, +dmy[1]);
  const [y, m, d] = t.slice(0, 10).split('-').map(Number);
  return y > 999 ? new Date(y, (m || 1) - 1, d || 1) : null;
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
  if (c.carryPct == null && +c.rolloverPct === 0.5) out.rolloverPct = 0.6;   // v9.5: the old 50% setting becomes 60% Reserve + 40% next year
  for (const k of Object.keys(DEFAULTS.occasions)) out.occasions[k] = { ...DEFAULTS.occasions[k], ...((c.occasions || {})[k] || {}) };
  for (const k of Object.keys(DEFAULTS.accounts)) out.accounts[k] = { ...DEFAULTS.accounts[k], ...((c.accounts || {})[k] || {}) };
  out.authority = c.authority && c.authority.chair != null ? { ...DEFAULTS.authority, ...c.authority } : { ...DEFAULTS.authority };   // older settings (no Chairman limit) take the v9.5 limits
  out.stageDays = { ...DEFAULTS.stageDays, ...(c.stageDays || {}) };
  out.reducedStatuses = Array.isArray(c.reducedStatuses) ? c.reducedStatuses : DEFAULTS.reducedStatuses;
  out.tiers = Array.isArray(c.tiers) && c.tiers.length === 5 ? c.tiers.map(Number) : DEFAULTS.tiers;
  // a colour saved before v9 that is only the old default follows the new default
  out.rankColors = RANK_COLORS.map((x, i) => (Array.isArray(c.rankColors) && /^#[0-9a-f]{6}$/i.test(c.rankColors[i] || '') && c.rankColors[i].toLowerCase() !== OLD_RANK_COLORS[i]) ? c.rankColors[i] : x);
  out.chatPriv = Object.fromEntries(Object.entries(CHAT_PRIV).map(([k, v]) => [k, Math.min(7, Math.max(0, Math.round(+(c.chatPriv || {})[k] >= 0 && (c.chatPriv || {})[k] !== null && (c.chatPriv || {})[k] !== undefined ? +(c.chatPriv || {})[k] : v)))]));
  return out;
}
export const startYear = c => +String(c.startDate).slice(0, 4);
// v9.5: the first year is a collection year. Until helpFrom the common fund gives only death help; the yearly limit,
// the heads and all other help from it start on helpFrom (by default 1 January of the second year). Personal funds are not affected.
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const helpFrom = c => (/^\d{4}-\d{2}-\d{2}$/.test(c.helpFrom || '') ? c.helpFrom : ((startYear(c) || new Date().getFullYear()) + 1) + '-01-01');
export const collecting = (c, now) => isoDay(now || new Date()) < helpFrom(c);
export const collectMsg = c => `Until ${fmtHelpFrom(c)} the common fund is only collecting money and gives only death help. This help starts on ${fmtHelpFrom(c)}. A member can still use their own personal fund for a medical emergency or a marriage.`;
const fmtHelpFrom = c => { const [y, m, d] = helpFrom(c).split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };
export { fmtHelpFrom };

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
// status "Child (under 18)" pays the reduced amount when the date of birth is missing; with a date of birth, age decides
export const isReducedAt = (c, person, ym) => { const s = statusAt(person, ym); return isChildAt(person, ym) || (s === 'child' && !parseISO(person.dob)) || c.reducedStatuses.includes(s); };
export const rateFor = (c, person, ym) => (isReducedAt(c, person, ym) ? +c.monthlyReduced : +c.monthlyStandard);
export const regFeeFor = (c, person) => { const a = ageOn(person.dob); return (a !== '' ? a < 18 : person.status === 'child') ? +c.regFeeChild : +c.regFee; };
export const isAdultNow = person => { const a = ageOn(person.dob); return a === '' || a >= 18; };

/* ---------------- money split ---------------- */
// Returns the change in: common fund (reserve+pool) and the member's personal fund
export function split(c, type, amount, extra) {
  let reserve = 0, pool = 0, personal = 0, fees = 0;
  const toCommon = v => { const r = Math.round(v * c.reservePct); reserve += r; pool += v - r; };
  switch (type) {
    case 'monthly': { const com = Math.round(amount * c.commonPct); toCommon(com); personal = amount - com; break; }
    case 'registration': case 'founderFee': case 'votingFee': case 'donation': toCommon(amount); break;
    case 'endowment': reserve = amount; break;
    case 'persDonate': personal = -amount; toCommon(amount); break;
    case 'persWithdraw': case 'inheritOut': case 'inheritPaid': personal = -amount; break;
    case 'inheritIn': case 'opening': case 'famRepayIn': personal = amount; break;
    case 'help': case 'expense': case 'loanOut': case 'scholarship': pool = -amount; break;
    case 'txFeeIn': fees = amount; break;
    case 'bankCharge': fees = -amount; break;   // v9.5: bank and wallet charges are paid from the Transaction fees head
    case 'loanRepay': pool = amount; break;
    case 'reserveTransfer': reserve = -amount; pool = amount; break;
    default: break;
  }
  return { reserve, pool, common: reserve + pool, personal, ...(fees ? { fees } : {}) };
}
export const TXFEE = { jazzcash: 35, easypaisa: 35, bank: 35, cash: 0 };
// v9.5: the charge on a payout is taken from the member's payout (SBP: Raast free; IBFT free up to Rs 25,000, above it 0.1% up to Rs 200)
export const PAYOUT_FEE = { raast: 0, jazzcash: 35, easypaisa: 35, cash: 35, ibftFree: 25000, ibftPct: 0.1, ibftCap: 200 };
export function payoutFeeFor(c, method, amount) {
  const f = { ...PAYOUT_FEE, ...(c.payoutFee || {}) }, a = Math.max(0, +amount || 0);
  if (method === 'bank') return a <= +f.ibftFree ? 0 : Math.min(+f.ibftCap, Math.round(a * +f.ibftPct / 100));
  return Math.max(0, Math.round(+(f[method] ?? 0)));
}
export const txFeeFor = (c, method) => Math.max(0, Math.round(+((c.txFee || {})[method] ?? TXFEE[method] ?? 0)));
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
    if (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening') (e.forMonths || []).forEach(m => covered.add(m));
    out.personal += e.personal || 0;
    if (e.type === 'monthly' || e.type === 'registration') { out.given += e.amount; out.commonGiven += e.common || 0; }
    if (e.type === 'persDonate') out.commonGiven += e.common || 0;
  }
  if (out.member) {
    const from = laterYm(person.memberSince ? String(person.memberSince).slice(0, 7) : cur, c.invoiceStart);
    const until = person.deathDate ? String(person.deathDate).slice(0, 7) : '';
    for (const m of monthsRange(from, cur)) {
      if (until && m > until) break;   // nothing is due after the month of death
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
  for (const e of live(entries)) if (e.personId === person.id && (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening')) (e.forMonths || []).forEach(m => covered.add(m));
  let m = laterYm(person.memberSince ? String(person.memberSince).slice(0, 7) : ymOf(now || new Date()), c.invoiceStart);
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
  let fees = 0, reserve = +c.openingReserve || 0, pool = +c.openingPool || 0, poolStart = +c.openingPool || 0, poolIn = 0, helped = 0, helpCount = 0, personal = 0, spent = 0, special = 0, commonStart = (+c.openingReserve || 0) + (+c.openingPool || 0), commonIn = 0;
  for (const e of live(entries)) {
    if (e.fundId) { special += (TYPES[e.type]?.cash ?? 1) * e.amount; continue; }
    reserve += e.reserve || 0; pool += e.pool || 0; personal += e.personal || 0; fees += e.fees || 0;
    if (e.date < jan) { poolStart += e.pool || 0; commonStart += (e.reserve || 0) + (e.pool || 0); }
    else if (yearOf(e) === Y) {
      if ((e.pool || 0) > 0) poolIn += e.pool;
      const cm = (e.reserve || 0) + (e.pool || 0); if (cm > 0) commonIn += cm;
      if (e.type === 'help') { helped += e.amount; helpCount++; }
      if (e.type === 'expense' || e.type === 'bankCharge') spent += e.amount;
    }
  }
  const ro = rollover(c, entries, now); reserve += ro.moved; pool -= ro.moved;
  const yearCap = Math.round((c.yearCapPct ?? 1) * (commonStart + commonIn));
  const protectedAmt = Math.max(0, Math.round(pool * (+c.protectPct || 0)));
  return {
    Y, reserve, pool, total: reserve + pool, personal, special, fees, held: reserve + pool + personal + special + fees, helped, helpCount, spent,
    budget: Math.max(0, Math.min(c.budgetPct * (poolStart + poolIn), yearCap) - helped), yearCap, capUsedPct: yearCap > 0 ? Math.min(100, Math.round(helped / yearCap * 100)) : 0,
    protectedAmt, openPool: Math.max(0, pool - protectedAmt), idx: indexFor(c, Y), commonStart, commonIn, rolled: ro.moved,
  };
}

/* ---------------- v9.4 fund heads: 40% Reserve, and each year's usable money split into heads ---------------- */
export const HEADS = { marriage: 'Marriage', medical: 'Medical', other: 'Others (death, help outside, expenses)' };
export const headOf = (occ, outside) => outside ? 'other' : occ === 'marriage' ? 'marriage' : occ === 'medical' ? 'medical' : 'other';
const headPcts = c => { const h = c.headPct || {}; return { marriage: +(h.marriage ?? 0.15), medical: +(h.medical ?? 0.25), other: +(h.other ?? 0.20) }; };
const spentOf = e => e.type === 'help' ? headOf(e.occasion, e.outside) : (e.type === 'expense' || (e.type === 'bankCharge' && !e.fees) || e.type === 'scholarship' || e.type === 'loanWaive') ? 'other' : '';
// money spent from the common fund in year Y, by head
function headSpent(entries, Y) { const s = { marriage: 0, medical: 0, other: 0 }; for (const e of live(entries)) { if (e.fundId || yearOf(e) !== Y) continue; const k = spentOf(e); if (k) s[k] += e.amount; } return s; }
// each year's spending limit: yearIncomePct of the year's new money for the common fund, plus savingsPct of what it held on 1 January
// (like a household that lives on its income and touches its savings only a little), so the fund keeps growing
function baseLimit(c, entries, Y) {
  let start = (+c.openingReserve || 0) + (+c.openingPool || 0), income = 0;
  for (const e of live(entries)) { if (e.fundId) continue; const y = yearOf(e), d = (e.reserve || 0) + (e.pool || 0); if (y < Y) start += d; else if (y === Y && d > 0) income += d; }
  const ip = Math.min(1, Math.max(0, +(c.yearIncomePct ?? 0.6))), sp = Math.min(0.5, Math.max(0, +(c.savingsPct ?? 0.05)));
  start = Math.max(0, start);
  return { start, income, ip, sp, base: Math.round(income * ip + start * sp) };
}
// v9.5: what each finished year left unspent: rolloverPct of it goes into the Reserve, carryPct is added to the next year's limit
function rollPcts(c) { const rp = Math.min(1, Math.max(0, +(c.rolloverPct ?? 0.6))), cp = Math.min(1 - rp, Math.max(0, +(c.carryPct ?? 0.4))); return { rp, cp }; }
function yearChain(c, entries, upTo) {
  const y0 = startYear(c) || upTo, { rp, cp } = rollPcts(c), out = []; let carry = 0;
  const hy = +helpFrom(c).slice(0, 4);
  for (let y = y0; y <= upTo; y++) {
    if (y < hy) { out.push({ y, ...baseLimit(c, entries, y), base: 0, carryIn: 0, usable: 0, spent: 0, unspent: 0, moved: 0, carryOut: 0, collecting: true }); continue; }
    const b = baseLimit(c, entries, y), usable = b.base + carry, sp = headSpent(entries, y), spent = sp.marriage + sp.medical + sp.other, unspent = Math.max(0, usable - spent);
    const toReserve = Math.round(unspent * rp), carryOut = Math.round(unspent * cp);
    out.push({ y, ...b, carryIn: carry, usable, spent, unspent, moved: toReserve, carryOut }); carry = carryOut;
  }
  return out;
}
export function yearLimit(c, entries, Y) {
  const ch = yearChain(c, entries, Y), r = ch.find(x => x.y === Y) || { ...baseLimit(c, entries, Y), carryIn: 0 };
  return { start: r.start, income: r.income, ip: r.ip, sp: r.sp, base: r.base, carry: r.carryIn || 0, limit: r.base + (r.carryIn || 0), collecting: !!r.collecting };
}
export function rollover(c, entries, now) {
  now = now || new Date(); const Y = now.getFullYear(), byYear = yearChain(c, entries, Y - 1);
  return { moved: byYear.reduce((a, x) => a + x.moved, 0), byYear };
}
// what each head may still spend this year, and the Reserve
export function fundHeads(c, entries, st, now) {
  now = now || new Date(); st = st || fundState(c, entries, now);
  const Y = st.Y, yl = yearLimit(c, entries, Y), base = yl.limit, hp = headPcts(c), sp = headSpent(entries, Y), parts = (hp.marriage + hp.medical + hp.other) || 1;
  const heads = Object.keys(HEADS).map(k => { const allow = Math.round(base * hp[k] / parts), spent = sp[k]; return { k, name: HEADS[k], pct: hp[k], allow, spent, left: Math.max(0, allow - spent) }; });
  // the heads together never go past the Help Pool, so the Reserve is never touched
  const tot = heads.reduce((a, h) => a + h.left, 0), pool = Math.max(0, st.pool);
  if (tot > pool) heads.forEach(h => { h.left = Math.floor(h.left * pool / tot / 100) * 100; });
  return { Y, base, limit: base, collecting: collecting(c, now), helpFrom: helpFrom(c), carry: yl.carry, rp: rollPcts(c).rp, cp: rollPcts(c).cp, start: yl.start, income: yl.income, ip: yl.ip, sp: yl.sp, reserve: st.reserve, reservePct: +c.reservePct || 0.4, reserveShare: st.total > 0 ? Math.round(st.reserve / st.total * 100) : 0, heads, pool: st.pool, spent: sp.marriage + sp.medical + sp.other };
}
export const headMsg = (c, entries, st, occ, outside, amt) => { if (collecting(c)) return occ === 'death' && !outside ? '' : collectMsg(c); const h = fundHeads(c, entries, st).heads.find(x => x.k === headOf(occ, outside)); return h && amt > h.left ? `The ${h.name.split(' (')[0].toLowerCase()} head has Rs ${h.left.toLocaleString('en-PK')} left this year, so this amount cannot be paid from it. The heads are in Fund settings.` : ''; };
export const headLeft = (c, entries, st, occ, outside) => collecting(c) ? (occ === 'death' && !outside ? Math.max(0, st.pool) : 0) : (fundHeads(c, entries, st).heads.find(h => h.k === headOf(occ, outside)) || { left: 0 }).left;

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
  let cap = capFor(c, st, occ, member), poolShare = Math.round(o.pct * usable * f);
  let reason = '', hs = null, onRecord = 0, dues = null, arrears = 0, arrearsFactor = 1;
  if (!person) reason = 'Choose a family member from the record.';
  else {
    hs = personHelpStats(person, entries, st.Y);
    dues = personDues(c, person, entries, now);
    const since = member && person.memberSince ? parseISO(person.memberSince) : parseISO(person.registeredOn);
    onRecord = monthsBetween(since || new Date(), now || new Date());
    if (!person.verified) reason = 'This family record is not verified by the Chairman yet.';
    else if (occ !== 'death' && person.deathDate) reason = 'This person is recorded as deceased.';
    else if (occ === 'death' && !person.deathDate) reason = 'Record the date of death in the family record first.';
    else if (member && onRecord < o.waitMonths) reason = `Member for ${onRecord} month(s); ${o.waitMonths} needed.`;
    else if (occ === 'marriage' && hs.marriages >= 1) reason = 'Marriage help has already been given to this person.';
    else if (occ === 'death' && hs.deaths >= 1) reason = 'Death help has already been given for this person.';
    else if (hs.householdThisYear >= c.maxHelpsPerHousehold) reason = `This household already received help ${hs.householdThisYear} time(s) this year (limit ${c.maxHelpsPerHousehold}).`;
    else if (usable <= 0) reason = (occ === 'death' || occ === 'medical') ? 'The Help Pool is empty.' : 'Only the protected part of the Help Pool is left (kept for death and serious medical help).';
    else if (st.budget <= 0) reason = 'This year\'s help budget is used up.';
  }
  // v9.5: unpaid dues lower the limit by itself (officials only see this), never below a non-member's limit plus a little; paid up, it is whole again
  if (member && dues && dues.overdue.length) {
    arrears = dues.overdue.length;
    const floor = Math.min(1, (+c.nonMemberFactor || 0.25) * (1 + (+c.arrearsFloorPlus ?? 0.1)));
    arrearsFactor = Math.max(floor, 1 - (+c.arrearsCutPct || 0.2) * arrears);
    cap = Math.floor(cap * arrearsFactor / 1000) * 1000; poolShare = Math.round(poolShare * arrearsFactor);
  }
  const hl = headLeft(c, entries, st, occ, false);
  if (!reason && collecting(c, now) && occ !== 'death') reason = collectMsg(c);
  if (!reason && hl <= 0) reason = `The ${HEADS[headOf(occ)].split(' (')[0].toLowerCase()} head has no money left this year.`;
  const max = reason ? 0 : Math.floor(Math.min(cap, poolShare, st.budget, caseCeiling(c, st), hl, need > 0 ? need : cap) / 1000) * 1000;
  const immediate = Math.floor(max * o.immediatePct / 1000) * 1000;
  return { ok: !reason, reason, member, cap, poolShare, max, immediate, later: max - immediate, onRecord, hs, dues, arrears, arrearsFactor, arrearsAmt: dues ? dues.overdueAmt : 0 };
}

// v9.5: account health, a simple score and a colour. Green: dues up to date. Yellow: 1-2 months overdue or a notice not
// acted on. Red: 3 or more months overdue. A family qarz with no repayment for 12 months lowers it one step.
// It is worked out by itself from the ledger, so it changes after every payment, withdrawal and repayment:
// dues regularity, what was taken out against what was put in, family qarz outstanding and how it is being repaid.
export function accountHealth(c, person, entries, opts = {}) {
  if (!person || !person.isMember || person.deathDate) return null;
  const now = opts.now || new Date(), d = personDues(c, person, entries, now), k = d.overdue.length, yearAgo = isoDate(new Date(now.getTime() - 365 * 864e5));
  let put = 0, took = 0, borrowed = 0, repaid = 0, repaid12 = 0, reps12 = 0;
  for (const e of live(entries)) {
    if (e.personId === person.id && ['monthly', 'registration', 'donation', 'persDonate', 'founderFee', 'votingFee'].includes(e.type)) put += e.amount;
    if (e.type === 'help' && e.personId === person.id) took += e.amount;
    if (e.type === 'persWithdraw' && e.personId === person.id && !e.famLoan) took += e.amount;
    if (e.type === 'persWithdraw' && e.famLoan && e.forPersonId === person.id) { took += e.amount; borrowed += e.amount; }
    if (e.type === 'famRepayIn' && e.forPersonId === person.id) { repaid += e.amount; if (e.date >= yearAgo) { repaid12 += e.amount; reps12++; } }
  }
  const owed = Math.max(0, borrowed - repaid), why = [];
  // late payments in the last 12 months: a month paid after its due date (even if paid now)
  let late = 0; const dd = String(Math.min(28, +c.dueDay || 10)).padStart(2, '0');
  for (const e of live(entries)) if (e.type === 'monthly' && e.personId === person.id && e.date >= yearAgo) for (const m of e.forMonths || []) if (e.date > `${m}-${dd}`) late++;
  let score = 100;
  const paused = person.hardship?.until && person.hardship.until >= isoDate(now);   // the Chairman's hardship pause
  const minus = (v, t) => { if (v > 0 && !(paused && /overdue|late|notice/.test(t))) { score -= v; why.push(`${t} −${v}`); } };
  if (paused) why.push(`hardship pause until ${person.hardship.until}`);
  minus(Math.min(60, k * 15), `${k} month(s) overdue`);
  minus(Math.min(30, late * (+c.healthLatePts || 5)), `${late} late payment(s)`);
  if (opts.openNotice) minus(5, 'notice not acted on');
  if (owed > 0) minus(reps12 ? 5 : 20, reps12 ? 'family qarz outstanding' : 'family qarz: no repayment in 12 months');
  if (took > 3 * Math.max(put, 1) && took > 50000) minus(10, 'took out far more than put in');
  if (reps12 >= 3 && score < 100) { score += 5; why.push('regular qarz repayments +5'); }
  // 12 months in a row paid on time bring points back too (so a gift is not the only way)
  { const paidOn = new Map(); for (const e of live(entries)) if (e.type === 'monthly' && e.personId === person.id) for (const m of e.forMonths || []) paidOn.set(m, e.date);
    let run = 0; for (const r of d.rows.slice().reverse()) { if (!r.paid) { if (r.m === ymOf(now) && !d.overdue.some(x => x.m === r.m)) continue; break; } const pd = paidOn.get(r.m); if (pd && pd <= `${r.m}-${dd}`) run++; else break; }
    const add = Math.min(100 - score, Math.floor(run / 12) * (+c.healthStreakPts || 5)); if (add > 0 && k === 0) { score += add; why.push(`${run} months on time +${add}`); } }
  // a gift to the common fund restores points (never past 100, and never while dues are unpaid)
  const don = +opts.donated || 0, step = +c.healthDonStep || 500, per = +c.healthDonPts || 5;
  if (don > 0 && k === 0 && score < 100) { const add = Math.min(100 - score, Math.floor(don / step) * per); if (add > 0) { score += add; why.push(`gifts to the common fund +${add}`); } }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const lvl = k >= 3 || score < 45 ? 2 : (score < 75 || k >= 1) ? 1 : 0;
  return { score, lvl, color: ['green', 'yellow', 'red'][lvl], label: ['Good', 'Needs attention', 'Overdue'][lvl], overdue: k, overdueAmt: d.overdueAmt, put, took, owed, repaid12, late, why };
}
function isoDate(d) { return d.toISOString().slice(0, 10); }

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
// v9.5: one generation down only. A parent's support may come from their children's personal funds, but never from a
// grandchild's: the grandchildren of the person are taken out of any family list.
export function grandchildrenOf(person, persons, households) {
  if (!person) return new Set();
  const nm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(), me = nm(person.fullName);
  const kids = new Set(), out = new Set();
  const ownH = households.filter(h => h.parentHouseholdId === person.householdId).map(h => h.id);
  for (const q of persons) {
    if (q.id === person.id) continue;
    const byName = me && (nm(q.fatherHusbandName) === me || nm(q.motherName) === me);
    const inMyH = q.householdId === person.householdId && ['Head', 'Spouse'].includes(person.relation) && ['Son', 'Daughter'].includes(q.relation);
    const branchHead = ownH.includes(q.householdId) && q.relation === 'Head';
    const elderInCare = ['Father', 'Mother'].includes(person.relation) && q.householdId === person.householdId && ['Head', 'Brother', 'Sister'].includes(q.relation);
    if (byName || inMyH || branchHead || elderInCare) kids.add(q.id);
  }
  const kidNames = new Set(persons.filter(q => kids.has(q.id)).map(q => nm(q.fullName)));
  for (const q of persons) {
    if (q.id === person.id || kids.has(q.id)) continue;
    if (kidNames.has(nm(q.fatherHusbandName)) || kidNames.has(nm(q.motherName))) out.add(q.id);
    if (['Grandson', 'Granddaughter'].includes(q.relation) && (q.householdId === person.householdId || ownH.includes(q.householdId))) out.add(q.id);
    if (ownH.includes(q.householdId) && ['Son', 'Daughter'].includes(q.relation)) out.add(q.id);
    if (['Father', 'Mother'].includes(person.relation) && q.householdId === person.householdId && ['Son', 'Daughter'].includes(q.relation)) out.add(q.id);
  }
  return out;
}
export function familyFor(c, person, persons, households) {
  const gk = grandchildrenOf(person, persons, households);
  const list = c.famScope === 'all' ? persons.filter(q => q.id !== person.id && !q.deathDate).map(q => ({ person: q, rel: 'Family' })) : immediateFamily(person, persons, households);
  return list.filter(f => !gk.has(f.person.id));
}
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
  const common = el && el.ok && left > 0 && !(usePersonal && c.commonForPersonal === false) ? Math.min(left, el.max) : 0;
  left -= common;
  return { need, own, ownBalance: person ? bal(person) : 0, family: fam, familyTotal: fam.reduce((a, f) => a + f.amount, 0), familyAvailable: pool, common, gap: left, el, usePersonal };
}

// The family's funds, household by household (for the Chairman's Family funds page and the Trustees' room)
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
// chat ranks: name colour, badge and chat privileges. Ranks 2 and 3 come from this year's gifts to the common fund
// (amounts in settings: tiers[0] and tiers[1]); the others from the person's title.
export const RANKS = [
  { k: 'new', en: 'New member', ur: 'نیا رکن', badge: '' },
  { k: 'member', en: 'Member', ur: 'رکن', badge: '' },
  { k: 'supporter', en: 'Supporter', ur: 'معاون', badge: '⭐' },
  { k: 'patron', en: 'Patron', ur: 'سرپرست', badge: '🌟' },
  { k: 'advisor', en: 'Advisor', ur: 'مشیر', badge: '💡' },
  { k: 'council', en: 'Advisor', ur: 'رکنِ شوریٰ', badge: '⚖️' },
  { k: 'trustee', en: 'Trustee', ur: 'ٹرسٹی', badge: '👑' },
  { k: 'chair', en: 'Chairman', ur: 'چیئرمین', badge: '🛡️' },
];
// each rank has a colour that cannot be mistaken for another: the Chairman red, Trustees gold, Advisors deep orange
export const RANK_COLORS = ['#7a8088', '#1f2328', '#1a73e8', '#00897b', '#7b1fa2', '#e65100', '#a67c00', '#d50000'];
const OLD_RANK_COLORS = ['#7a8088', '#1f2328', '#1a73e8', '#00897b', '#7b1fa2', '#c2185b', '#b07800', '#0b7a5e'];
export const CHAT_PRIV = { status: 2, sticker: 3, theme: 3, media: 4, voice: 4, pin: 5, video: 5, announce: 6 };   // the lowest rank that may do it (the Chairman always may)
export const PRIV_LABEL = { status: 'A status line under your name', sticker: 'Big stickers', theme: 'Chat wallpapers', media: 'Pictures', voice: 'Voice messages', video: 'Videos (shared as a link; each phone saves its own copy)', pin: 'Pin a message for everyone', announce: 'Announcements on the news strip' };
export function rankFor(c, { chair, trustee, title, gave, pays }) {
  if (chair) return 7; if (trustee) return 6; if (title === 'council') return 5; if (title === 'advisor') return 4;
  const t = c.tiers || DEFAULTS.tiers;
  if (t[1] > 0 && gave >= t[1]) return 3; if (t[0] > 0 && gave >= t[0]) return 2; return pays ? 1 : 0;
}
export const COMMON_GIFT_TYPES = ['donation', 'endowment', 'founderFee', 'votingFee', 'persDonate'];
// the Trustee offer window: [launch, launch + months)
export function trusteeWindow(c) {
  const a = String(c.trusteeLaunch || c.startDate || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(a)) return null;
  const d = new Date(a + 'T00:00:00'); const e = new Date(d); e.setMonth(e.getMonth() + Math.max(1, +c.trusteeMonths || 6));
  const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  return { from: a, to: iso(e), amount: Math.max(0, +c.founderFee || 0) };
}
// gifts to the common fund by user between two dates (from inclusive, to exclusive)
export function giftsBetween(entries, from, to, ownerOfPerson) {
  const m = new Map();
  for (const e of live(entries)) {
    if (!COMMON_GIFT_TYPES.includes(e.type)) continue; const d = String(e.date || '').slice(0, 10); if (!d || d < from || d >= to) continue;
    const u = e.uid || (e.personId && ownerOfPerson ? ownerOfPerson(e.personId) : '') || e.benefUid; if (!u) continue;
    m.set(u, (m.get(u) || 0) + e.amount);
  }
  return m;
}
// title by yearly gift: 'council' | 'advisor' | ''
export function yearTitle(c, gave) { const cm = +c.votingFee || 0; return cm > 0 && gave >= cm ? 'council' : ''; }   // v9.5: one title by yearly gift, the Advisor (gives remarks and votes)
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
  const r = { year: Y, monthly: 0, monthlyCommon: 0, fees: 0, donations: 0, helped: 0, helpCount: 0, byOcc: {}, expenses: 0, personalIn: 0, personalOut: 0, loansOut: 0, loansBack: 0, loansWaived: 0, scholarships: 0, special: { inn: 0, out: 0 }, donors: new Map() };
  for (const e of live(entries)) {
    const y = +String(e.date).slice(0, 4);
    if (e.fundId) { if (y === Y) { const k = TYPES[e.type]?.cash ?? 0; if (k > 0) r.special.inn += e.amount; else if (k < 0) r.special.out += e.amount; } continue; }
    const d = (e.reserve || 0) + (e.pool || 0);
    if (y < Y) { open += d; close += d; continue; }
    if (y > Y) continue;
    close += d;
    if (e.type === 'monthly') { r.monthly += e.amount; r.monthlyCommon += e.common || 0; r.personalIn += e.personal || 0; }
    else if (['registration', 'founderFee', 'votingFee'].includes(e.type)) r.fees += e.amount;
    else if (e.type === 'donation' || e.type === 'endowment' || e.type === 'persDonate') { r.donations += e.amount; const k = e.donorName || e.uid || e.personName || ''; if (k && e.type !== 'persDonate') r.donors.set(k, (r.donors.get(k) || 0) + e.amount); }
    else if (e.type === 'help') { r.helped += e.amount; r.helpCount++; const o = r.byOcc[e.occasion] || (r.byOcc[e.occasion] = { n: 0, amt: 0 }); o.n++; o.amt += e.amount; }
    else if (e.type === 'expense' || e.type === 'bankCharge') r.expenses += e.amount;
    else if (e.type === 'loanOut') { r.loansOut += e.amount; r.loanCount = (r.loanCount || 0) + 1; }
    else if (e.type === 'loanRepay') r.loansBack += e.amount;
    else if (e.type === 'loanWaive') { r.loansWaived += e.amount; r.waiveCount = (r.waiveCount || 0) + 1; }
    else if (e.type === 'scholarship') { r.scholarships += e.amount; r.scholarCount = (r.scholarCount || 0) + 1; }
    if (e.type === 'persWithdraw') { r.personalOut += e.amount; r.persOutCount = (r.persOutCount || 0) + 1; }
  }
  { const ro = rollover(c, entries, new Date(Y + 1, 0, 2)).byYear.find(x => x.y === Y); if (ro) { r.usable = ro.usable; r.carryIn = ro.carryIn; r.unspent = ro.unspent; r.toReserve = ro.moved; r.carryOut = ro.carryOut; } }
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

/* ---------------- optional programmes (qarz-e-hasna, scholarships): only as far as the fund allows ---------------- */
// The Reserve is never touched; part of the open help pool is always kept for death and medical help;
// on top of that a monthly ceiling. Returns what can still be given this month.
export function programRoom(c, entries, now) {
  now = now || new Date();
  const st = fundState(c, entries, now), ym = ymOf(now);
  const keep = Math.round(st.openPool * (+c.progKeepPct || 0));
  let monthUsed = 0;
  for (const e of live(entries)) if (e.type === 'scholarship' && !e.fundId && String(e.date).slice(0, 7) === ym) monthUsed += e.amount;
  const byPool = Math.max(0, st.openPool - keep), byMonth = Math.max(0, (+c.progMonthly || 0) - monthUsed);
  return { keep, byPool, byMonth, monthUsed, room: Math.min(byPool, byMonth), openPool: st.openPool, total: st.total };
}
// qarz-e-hasna: open only while the common fund (Reserve + Help Pool) is at least loanFundMin; a loan is between loanMin
// and loanMax, may not take the fund below loanFundMin, and is paid from the open help pool (never the Reserve, never the
// part kept for death and medical help).
export function loanRoom(c, entries, now) {
  const r = programRoom(c, entries, now), min = +c.loanFundMin || 0;
  const aboveMin = Math.max(0, r.total - min), most = Math.min(+c.loanMax || 0, aboveMin, r.byPool);
  const open = r.total >= min && most >= (+c.loanMin || 0);
  const why = r.total < min ? 'below' : most < (+c.loanMin || 0) ? 'short' : '';
  return { open, why, most: open ? most : 0, total: r.total, min, loanMin: +c.loanMin || 0, loanMax: +c.loanMax || 0 };
}
// a loan's position: given, repaid, left, instalments due by now
export function loanState(loan, entries, now) {
  now = now || new Date();
  let given = 0, repaid = 0, waived = 0;
  for (const e of live(entries)) { if (e.loanId !== loan.id) continue; if (e.type === 'loanOut') given += e.amount; if (e.type === 'loanRepay') repaid += e.amount; if (e.type === 'loanWaive') waived += e.amount; }
  const start = loan.startYm || '', inst = +loan.monthly || 0;
  let dueCount = 0; if (start && given) { const [y, m] = start.split('-').map(Number), n = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m) + 1; dueCount = Math.max(0, Math.min(+loan.months || 0, n)); }
  const settled = repaid + waived, dueByNow = Math.min(given, dueCount * inst);
  return { given, repaid, waived, left: Math.max(0, given - settled), dueByNow, behind: Math.max(0, Math.min(given - settled, dueByNow - settled)), done: given > 0 && settled >= given };
}

/* ---------------- authority of each rank over the common-fund amount on a file ---------------- */
// rank: 'chair' | 'trustee' | 'council' | 'advisor' | 'member'. Returns the % and the allowed range around the suggestion.
export function authorityRange(c, rank, suggestion) {
  const a = c.authority || {}, pct = Math.max(0, Math.min(100, +(a[rank] ?? (rank === 'chair' ? 20 : 0))));
  const s = Math.max(0, +suggestion || 0);
  return { pct, min: Math.ceil(s * (100 - pct) / 100), max: Math.floor(s * (100 + pct) / 100), unlimited: false };
}

/* ---------------- the time each stage of a case may take, set by the nature of the case ---------------- */
// death, or a patient in the ICU: at once, straight to the Chairman. A marriage: approved about 2 to 3 months before the
// wedding. An operation on a set date: approved a few days before it. Otherwise the normal days from Fund settings.
// When the case's own date is close, every stage is shortened in proportion.
export const STAGE_ORDER = ['verify', 'advise', 'review', 'vote', 'chair'];
export function caseTimeline(c, r, nowMs) {
  const now = nowMs || Date.now(), D = 864e5, sd = { ...DEFAULTS.stageDays, ...(c.stageDays || {}), advise: 0 };   // v9.5: no separate remarks round
  const created = Math.max(toMs(r.createdAt) || 0, toMs(r.resentAt) || 0, toMs(r.restartAt) || 0) || now;   // a file sent back starts its time again
  if (r.occasion === 'death' || (r.occasion === 'medical' && r.urgency === 'icu')) return { urgent: true, why: (r.occasion === 'death' ? 'A death' : 'Patient in the ICU') + ': one verification, then the Chairman, within 24 hours', approveBy: created + D, days: { verify: 0.5, advise: 0, review: 0, vote: 0, chair: 0.5 } };
  let approveBy = 0, why = 'Normal time limits';
  if (r.occasion === 'marriage' && r.eventDate) { approveBy = Date.parse(r.eventDate) - (+c.marriageLeadDays || 75) * D; why = `Wedding on ${r.eventDate}: money approved about ${Math.round((+c.marriageLeadDays || 75) / 30)} months before`; }
  if (r.occasion === 'medical' && r.urgency === 'op' && r.eventDate) { approveBy = Date.parse(r.eventDate) - (+c.opLeadDays || 3) * D; why = `Operation on ${r.eventDate}: money approved ${+c.opLeadDays || 3} days before`; }
  if (r.occasion === 'medical' && r.urgency === 'urgent') { why = 'Urgent treatment: one day for each stage'; return { urgent: false, why, approveBy: created + 4 * D, days: { verify: 1, advise: 1, review: 1, vote: 1, chair: 1 } }; }
  const total = STAGE_ORDER.reduce((a, k) => a + (+sd[k] || 0), 0);
  const days = { ...sd };
  if (approveBy) {
    const room = Math.max(0.25, (approveBy - created) / D);   // days available until the money must be approved
    if (room < total) for (const k of STAGE_ORDER) days[k] = Math.max(0.25, Math.round((+sd[k] || 0) * room / total * 4) / 4);
  }
  return { urgent: false, why, approveBy: approveBy || created + total * D, days };
}

export const MED_TYPES = { surgery: 'Operation / surgery', hospital: 'Hospital admission', treatment: 'Treatment of an illness', medicine: 'Costly medicines', delivery: 'Delivery or a pregnancy complication', dental: 'Dental treatment', opd: "OPD visit (doctor's clinic)", checkup: 'Routine check-up', cosmetic: 'Cosmetic or beauty treatment, hair transplant', glasses: 'Ordinary glasses or contact lenses', vitamins: 'Vitamins, supplements, diet plans', pregnancy: 'Routine pregnancy check-ups and scans', abroad: 'Treatment abroad that is available in Pakistan', other: 'Other' };
export const medExcluded = (c, r) => r.occasion === 'medical' && !!r.medType && (Array.isArray(c.medExcluded) ? c.medExcluded : DEFAULTS.medExcluded).includes(r.medType);

/* ---------------- bank-style transaction IDs ---------------- */
// Every ledger entry gets a number from the fund's receipt counter inside a database transaction, so no two entries
// can share it, and the security rules stop anyone from changing it. The transaction ID is made from that year and
// number, with a check digit (Luhn) so that a mistyped ID is caught: FWF-2026-000123-7.
const luhn = digits => { let s = 0, dbl = true; for (let i = digits.length - 1; i >= 0; i--) { let d = +digits[i]; if (dbl) { d *= 2; if (d > 9) d -= 9; } s += d; dbl = !dbl; } return (10 - s % 10) % 10; };
export function txnId(e) {
  const y = +e?.year || +String(e?.date || '').slice(0, 4), no = +e?.no || 0; if (!y || !no) return '';
  const n6 = String(no).padStart(6, '0'); return `FWF-${y}-${n6}-${luhn(`${y}${n6}`)}`;
}
export function parseTxnId(s) {
  const m = String(s || '').toUpperCase().replace(/\s+/g, '').match(/^(?:FWF-?)?(\d{4})-?(\d{1,6})-?(\d)$/); if (!m) return null;
  const y = +m[1], n6 = m[2].padStart(6, '0'); if (luhn(`${y}${n6}`) !== +m[3]) return { bad: true };
  return { year: y, no: +m[2] };
}

/* ---------------- statements and integrity ---------------- */
// one person's statement: every entry that touches their personal fund or that they paid, with a running personal balance
export function statementRows(entries, { personIds = [], uid = '', from = '', to = '' } = {}) {
  const ids = new Set(personIds), rows = []; let bal = 0, open = 0;
  const mine = live(entries).filter(e => ids.has(e.personId) || (uid && (e.uid === uid || e.benefUid === uid))).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.year - b.year) || ((a.no || 0) - (b.no || 0))));
  for (const e of mine) {
    const p = ids.has(e.personId) ? (e.personal || 0) : 0;
    if (from && e.date < from) { bal += p; open = bal; continue; }
    if (to && e.date > to) continue;
    bal += p;
    const t = TYPES[e.type] || { cash: 0 };
    rows.push({ e, inn: t.cash > 0 ? e.amount : 0, out: t.cash < 0 ? e.amount : 0, personal: p, balance: bal });
  }
  return { rows, open, close: bal };
}
// checks that the books add up: every entry's split, the counter numbers, and the people's and families' funds
export function integrityCheck(c, entries, persons, households) {
  const out = { ok: true, problems: [], checked: entries.length };
  const bad = (msg) => { out.ok = false; out.problems.push(msg); };
  const seen = new Map();
  for (const e of entries) {
    if (!(e.amount >= 0)) bad(`${e.receiptNo || e.id}: the amount is not a positive number.`);
    if (e.no && e.year) { const k = `${e.year}-${e.no}`; if (seen.has(k)) bad(`${e.receiptNo || e.id}: the number ${k} is used twice (also ${seen.get(k)}).`); else seen.set(k, e.receiptNo || e.id); }
    if (e.cancelled) continue;
    const s = split(c, e.type, e.amount);
    if (Math.round((e.reserve || 0) + (e.pool || 0)) !== Math.round(s.common) && !e.fundId && e.type !== 'monthly' && !(e.type === 'bankCharge' && Math.round((e.reserve || 0) + (e.pool || 0)) === -e.amount))   // a bank charge before v9.5 came from the Help Pool bad(`${e.receiptNo || e.id}: the common-fund share (${(e.reserve || 0) + (e.pool || 0)}) does not match its type (${s.common}).`);
    if (Math.round(e.personal || 0) !== Math.round(s.personal) && e.type !== 'monthly') bad(`${e.receiptNo || e.id}: the personal-fund share does not match its type.`);
    if (e.type === 'monthly' && Math.round((e.reserve || 0) + (e.pool || 0) + (e.personal || 0)) !== Math.round(e.amount)) bad(`${e.receiptNo || e.id}: the monthly payment is not fully split between the common and the personal fund.`);
    if (TYPES[e.type]?.person && !e.personId && !['loanOut', 'loanRepay', 'scholarship', 'loanWaive'].includes(e.type)) bad(`${e.receiptNo || e.id}: no family member on a ${TYPES[e.type].label.toLowerCase()}.`);
  }
  const byYear = new Map(); for (const e of entries) if (e.no && e.year) { const a = byYear.get(e.year) || []; a.push(+e.no); byYear.set(e.year, a); }
  for (const [y, a] of byYear) { a.sort((x, z) => x - z); const gaps = []; for (let i = 1; i < a.length; i++) if (a[i] - a[i - 1] > 1) gaps.push(`${a[i - 1] + 1}${a[i] - a[i - 1] > 2 ? '–' + (a[i] - 1) : ''}`); if (gaps.length) out.problems.push(`Note: receipt numbers ${gaps.slice(0, 5).join(', ')} of ${y} are not in the ledger (a number is taken but its entry was not saved). This is harmless if no payment is missing.`); }
  const st = fundState(c, entries), t = personTotals(entries, new Date().getFullYear());
  const sumPersons = [...t.values()].reduce((a, x) => a + x.personal, 0);
  if (Math.round(sumPersons) !== Math.round(st.personal)) bad(`The people's personal funds add up to ${num(sumPersons)}, but the ledger's personal total is ${num(st.personal)}.`);
  const fam = familyFunds(households, persons, entries, new Date().getFullYear()), sumFam = fam.reduce((a, f) => a + f.personal, 0);
  const orphan = [...t.entries()].filter(([pid]) => !persons.some(p => p.id === pid)).reduce((a, [, x]) => a + x.personal, 0);
  if (Math.round(sumFam + orphan) !== Math.round(st.personal)) bad(`The families' funds add up to ${num(sumFam)}, but the ledger's personal total is ${num(st.personal)}.`);
  if (orphan) out.problems.push(`Note: ${num(orphan)} of personal funds belongs to people no longer in the family record.`);
  out.totals = { common: st.total, reserve: st.reserve, pool: st.pool, personal: st.personal, special: st.special, held: st.held, persons: Math.round(sumPersons), families: Math.round(sumFam) };
  return out;
}


/* ================= the books (v9): invoices, statements, trial balance =================
   Everything here is worked out from the ledger itself, so it can never disagree with it. */
const mon = ym => +String(ym).slice(5, 7), yr = ym => +String(ym).slice(0, 4);
const ymd = (ym, d) => `${ym}-${String(Math.min(28, Math.max(1, +d || 10))).padStart(2, '0')}`;
const addDaysISO = (iso, n) => { const d = parseISO(String(iso).slice(0, 10)) || new Date(); d.setDate(d.getDate() + n); return toISO(d); };
const isoOf = v => { const t = toMs(v); return t ? toISO(new Date(t)) : ''; };

// Invoices: one joining invoice for every family member who is not yet a fund member (registration + the first month),
// and one monthly invoice per household for every month since its first member joined. Paid as the ledger covers them.
export function invoicesFor(c, households, persons, entries, now) {
  now = now || new Date();
  const today = toISO(now), cur = ymOf(now), out = [];
  if (c.autoInvoices === false) return out;
  const st = /^\d{4}-\d{2}$/.test(c.invoiceStart || '') ? c.invoiceStart : '';
  if (st && cur < st) return out;   // v9.3: no invoice at all before the launch month
  const E = live(entries), covered = {}, regOf = {};
  for (const e of E) {
    if (!e.personId) continue;
    if (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening') for (const m of e.forMonths || []) (covered[e.personId] = covered[e.personId] || {})[m] = e;
    if (e.type === 'registration') regOf[e.personId] = e;
  }
  const hh = Object.fromEntries((households || []).map(h => [h.id, h]));
  const short = id => String(id || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase();
  const status = (paid, total, due) => paid >= total && total > 0 ? 'paid' : today > due ? 'overdue' : paid > 0 ? 'part' : 'unpaid';
  for (const p of persons) {
    if (p.deathDate || p.noInvoice) continue;
    const h = hh[p.householdId];
    if (!p.isMember) {
      const issued0 = isoOf(p.createdAt) || p.registeredOn || today, issued = st && issued0 < st + '-01' ? st + '-01' : issued0, due = addDaysISO(issued, +c.invoiceDays || 15);
      const reg = regOf[p.id] ? 0 : regFeeFor(c, p), first = rateFor(c, p, cur), lines = [{ label: `Registration: ${p.fullName}`, amount: reg, personId: p.id }, { label: `First month (${fmtMonth(cur)}): ${p.fullName}`, amount: first, personId: p.id }].filter(l => l.amount > 0);
      const total = lines.reduce((a, l) => a + l.amount, 0); if (!total) continue;
      out.push({ no: `INV-J-${short(p.id)}`, kind: 'join', personId: p.id, householdId: p.householdId, ownerUid: h?.ownerUid || p.ownerUid || '', title: `Joining: ${p.fullName}`, issued, due, lines, total, paid: 0, status: status(0, total, due), payKind: 'join' });
    } else if (regOf[p.id]) {
      const e = regOf[p.id], issued = isoOf(p.createdAt) || e.date;
      out.push({ no: `INV-J-${short(p.id)}`, kind: 'join', personId: p.id, householdId: p.householdId, ownerUid: h?.ownerUid || p.ownerUid || '', title: `Joining: ${p.fullName}`, issued, due: addDaysISO(issued, +c.invoiceDays || 15), lines: [{ label: `Registration: ${p.fullName}`, amount: e.amount, personId: p.id }], total: e.amount, paid: e.amount, status: 'paid', receipts: [e.id] });
    }
  }
  const byH = {};
  const startOf = p => laterYm(p.memberSince ? String(p.memberSince).slice(0, 7) : cur, st);   // same rule as personDues
  for (const p of persons) if (p.isMember && !p.noInvoice) (byH[p.householdId] = byH[p.householdId] || []).push(p);
  for (const [hid, ps] of Object.entries(byH)) {
    const h = hh[hid], from = ps.map(startOf).sort()[0];
    for (const m of monthsRange(from, cur)) {
      const lines = [], rec = new Set(); let paid = 0;
      for (const p of ps) {
        if (startOf(p) > m || (p.deathDate && String(p.deathDate).slice(0, 7) < m)) continue;
        const rate = rateFor(c, p, m), e = covered[p.id]?.[m];
        lines.push({ label: p.fullName, amount: rate, personId: p.id, paid: !!e, waived: e?.type === 'waiver' });
        if (e) { paid += rate; rec.add(e.id); }
      }
      if (!lines.length) continue;
      const total = lines.reduce((a, l) => a + l.amount, 0), due = ymd(m, c.dueDay);
      out.push({ no: `INV-${m.replace('-', '')}-${short(hid)}`, kind: 'monthly', ym: m, householdId: hid, ownerUid: h?.ownerUid || '', title: `Monthly dues, ${fmtMonth(m)}: ${h?.name || 'household'}`, issued: `${m}-01`, due, lines, total, paid, status: status(paid, total, due), receipts: [...rec], payKind: 'household' });
    }
  }
  return out.sort((a, b) => (b.issued < a.issued ? -1 : b.issued > a.issued ? 1 : 0));
}
// days overdue → bucket
export function ageBucket(dueISO, now) { const d = Math.floor(((now || new Date()) - (parseISO(dueISO) || new Date())) / 864e5); return d <= 0 ? 'current' : d <= 30 ? '1-30' : d <= 90 ? '31-90' : d <= 180 ? '91-180' : '180+'; }
export function arrears(invoices, now) {
  const b = { current: 0, '1-30': 0, '31-90': 0, '91-180': 0, '180+': 0 }; let total = 0;
  for (const i of invoices) { if (i.status === 'paid') continue; const left = i.total - i.paid; total += left; b[ageBucket(i.due, now)] += left; }
  return { total, buckets: b };
}

// The chart of accounts the statements use (what each ledger type means to an accountant)
export const CHART = {
  income: { monthlyShare: 'Monthly contributions: common-fund share', registration: 'Registration fees', founderFee: 'Trustee contributions', votingFee: 'Advisor yearly gifts', donation: 'Donations', endowment: 'Donations to the Reserve (endowment)', persDonate: 'Personal savings given to the common fund' },
  spend: { help: 'Family support paid', outside: 'Support outside the family', scholarship: 'Education scholarships', expense: 'Expenses', bankCharge: 'Bank and transfer charges', loanWaive: 'Loans written off' },
};
// Year Y statements. Common fund = Reserve + Help Pool + loans receivable (money lent out of the pool still belongs to it).
export function books(c, entries, Y, opt = {}) {
  const E = live(entries).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no || 0) - (b.no || 0)));
  const jan = `${Y}-01-01`, dec = `${Y}-12-31`, inY = e => e.date >= jan && e.date <= dec;
  const z = () => ({ reserve: +c.openingReserve || 0, pool: +c.openingPool || 0, recv: 0, personal: 0, special: {} });
  const bal = z(); let open = null;
  const inc = {}, spend = {}, expCat = {}, helpOcc = {}, rp = { in: {}, out: {} }, months = {}, pers = { open: 0, inn: 0, out: 0 }, specIO = {};
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  for (const e of E) {
    if (e.date > dec) break;
    if (!open && e.date >= jan) open = JSON.parse(JSON.stringify(bal));
    const t = TYPES[e.type] || {}, a = +e.amount || 0, sf = !!e.fundId;   // money of a special fund (Qurbani, an appeal) is held apart, as in fundState
    if (sf) bal.special[e.fundId] = (bal.special[e.fundId] || 0) + (t.cash ?? 1) * a;
    else { bal.reserve += e.reserve || 0; bal.pool += e.pool || 0; bal.personal += e.personal || 0; if (e.type === 'loanOut') bal.recv += a; if (e.type === 'loanRepay' || e.type === 'loanWaive') bal.recv -= a; }
    if (!inY(e)) continue;
    if (sf) { const f = e.fundId; specIO[f] = specIO[f] || { inn: 0, out: 0 }; if (t.cash > 0) specIO[f].inn += a; else if (t.cash < 0) specIO[f].out += a; }
    // income and expenditure of the common fund
    if (sf) {}
    else if (e.type === 'monthly') add(inc, 'monthlyShare', e.common || 0);
    else if (['registration', 'founderFee', 'votingFee', 'donation', 'endowment'].includes(e.type)) add(inc, e.type, a);
    else if (e.type === 'persDonate') add(inc, 'persDonate', a);
    else if (e.type === 'help') { add(spend, e.outside ? 'outside' : 'help', a); add(helpOcc, e.outside ? 'outside' : (e.occasion || 'other'), a); }
    else if (['scholarship', 'bankCharge', 'loanWaive'].includes(e.type)) add(spend, e.type, a);
    else if (e.type === 'expense') { add(spend, 'expense', a); add(expCat, e.category || 'other', a); }
    // personal savings movement
    if (!sf && e.personal > 0) pers.inn += e.personal; else if (!sf && e.personal < 0) pers.out -= e.personal;
    // receipts and payments (real cash only)
    if (t.cash > 0) add(rp.in, e.type, a); else if (t.cash < 0) add(rp.out, e.type, a);
    const m = String(e.date).slice(0, 7); months[m] = months[m] || { inn: 0, out: 0 }; if (t.cash > 0) months[m].inn += a; else if (t.cash < 0) months[m].out += a;
  }
  if (!open) open = JSON.parse(JSON.stringify(bal));
  const sum = o => Object.values(o).reduce((x, v) => x + v, 0);
  const common = b => b.reserve + b.pool + b.recv, special = b => sum(b.special);
  const income = sum(inc), expenditure = sum(spend);
  pers.open = open.personal;
  return {
    Y, open, close: bal, income: inc, spend, helpOcc, expCat, totalIncome: income, totalSpend: expenditure, surplus: income - expenditure,
    commonOpen: common(open), commonClose: common(bal), personalOpen: open.personal, personalClose: bal.personal, specialOpen: special(open), specialClose: special(bal),
    pers, specIO, rp, totalIn: sum(rp.in), totalOut: sum(rp.out), months,
    // the check an auditor does first: the common fund moved by exactly the surplus
    balanced: Math.round(common(bal) - common(open) - (income - expenditure)) === 0,
  };
}
// Trial balance: what is held (cash and every account, plus loans out) against what it belongs to (each fund)
export function trialBalance(c, entries, transfers, now) {
  const E = live(entries), open = c.openingBalances || {}, held = {}; let unlinked = 0, recv = 0;
  for (const k of Object.keys(open)) held[k] = +open[k] || 0;
  for (const e of E) {
    const t = TYPES[e.type] || {}, a = +e.amount || 0;
    if (!e.fundId) { if (e.type === 'loanOut') recv += a; if (e.type === 'loanRepay' || e.type === 'loanWaive') recv -= a; }
    if (!t.cash) continue;
    if (e.account) held[e.account] = (held[e.account] || 0) + t.cash * a; else unlinked += t.cash * a;
  }
  for (const x of transfers || []) { held[x.from] = (held[x.from] || 0) - x.amount; held[x.to] = (held[x.to] || 0) + x.amount; }
  const st = { reserve: +c.openingReserve || 0, pool: +c.openingPool || 0, personal: 0, special: 0, fees: 0 };
  for (const e of E) { const t = TYPES[e.type] || {}; if (e.fundId) { st.special += (t.cash ?? 1) * (+e.amount || 0); continue; } st.reserve += e.reserve || 0; st.pool += e.pool || 0; st.fees += e.fees || 0; st.personal += e.personal || 0; }
  const assets = Object.values(held).reduce((a, v) => a + v, 0) + unlinked + recv;
  const funds = st.reserve + st.pool + recv + st.personal + st.special + st.fees;
  return { held, unlinked, recv, assets, funds: { reserve: st.reserve, pool: st.pool, loans: recv, personal: st.personal, special: st.special, fees: st.fees, total: funds }, diff: Math.round(assets - funds) };
}

// What every member may see of a year: totals only, and a total that covers fewer than 3 payouts is kept private,
// because in a family everyone knows whose wedding or illness it was. Who received how much is for the officials only.
export const PRIVACY_MIN = 3;
export function publicYear(r) {
  const o = JSON.parse(JSON.stringify(r)), priv = {};
  o.byOcc = Object.fromEntries(Object.entries(r.byOcc || {}).map(([k, v]) => [k, { n: v.n }]));
  const hide = (k, n) => { if (n > 0 && n < PRIVACY_MIN) { o[k] = null; priv[k] = true; } };
  hide('helped', r.helpCount); hide('loansOut', r.loanCount || 0); hide('loansWaived', r.waiveCount || 0); hide('scholarships', r.scholarCount || 0); hide('personalOut', r.persOutCount || 0);
  o.priv = priv; return o;
}

// v9.3: chat messages are kept for 7 days (a message still being sent has no time yet and stays)
export const chatFresh = m => { const t = toMs(m?.createdAt); return !t || Date.now() - t < 7 * 864e5; };

// v9.3: the later of a month and the launch month (invoiceStart, "YYYY-MM"); an empty launch month changes nothing
export function laterYm(m, start) { return /^\d{4}-\d{2}$/.test(start || '') && String(m) < start ? start : m; }

// v9.3: fund health. At the pace of the last 12 months (money into the common fund against help and costs paid out of it),
// how long would the common fund last? null years = it keeps growing.
// v9.4: the most one case may take from the Help Pool (the Reserve is never spent), for everyone including the Chairman
export function caseCeiling(c, st) {
  const pct = Math.min(0.5, Math.max(0.05, +(c.caseMaxPct ?? 0.20) || 0.20));
  return Math.max(0, Math.floor((+st.pool || 0) * pct / 1000) * 1000);
}
// v9.4: the risk of paying an amount on one case, judged from the common fund and the number of members.
// Shown to the officials and the Chairman only. Aims: help the family now, and keep the fund growing for later.
export function caseRisk(c, st, entries, members, amount, now) {
  now = now || new Date(); amount = Math.max(0, Math.round(+amount || 0));
  const pool = Math.max(0, +st.pool || 0), ceiling = caseCeiling(c, st), from = toISO(new Date(now.getTime() - 365 * 864e5));
  let n = 0, sum = 0;
  for (const e of live(entries)) if (e.type === 'help' && String(e.date || '') >= from) { n++; sum += e.amount; }
  const all = live(entries).filter(e => e.type === 'help'), avgAll = all.length ? all.reduce((a, e) => a + e.amount, 0) / all.length : 0;
  const expected = Math.max(1, n, Math.ceil(Math.max(0, +members || 0) * (+c.emergencyRate || 0.06)));
  const typical = Math.max(10000, Math.round(n ? sum / n : avgAll || Math.min(50000, pool / Math.max(1, expected))));
  const after = pool - amount, share = pool > 0 ? Math.round(amount / pool * 100) : 100;
  const coverAfter = Math.max(0, Math.floor(after / typical)), rw = fundRunway(c, entries, now);
  const warn = [];
  if (amount > ceiling) warn.push(`Above the most one case can take: ${share}% of the Help Pool, the limit is ${Math.round((+(c.caseMaxPct ?? 0.2)) * 100)}% (Rs ${ceiling.toLocaleString('en-PK')}).`);
  if (after < (+st.protectedAmt || 0)) warn.push('It would dip into the part kept for deaths and serious medical cases.');
  if (coverAfter < expected) warn.push(`After this, the Help Pool covers about ${coverAfter} more typical case(s); about ${expected} are expected in a year for ${members || 0} members.`);
  if (rw.years !== null && rw.years < 3) warn.push(`More money went out than came in over the last 12 months; at this rate the common fund lasts about ${rw.years} year(s).`);
  if (amount > Math.max(0, +st.budget || 0)) warn.push('It is more than what is left of this year\'s help budget.');
  const level = amount > ceiling || after < (+st.protectedAmt || 0) ? 'red' : warn.length ? 'amber' : 'green';
  return { pool, ceiling, amount, after, share, expected, typical, coverAfter, members: +members || 0, reserve: +st.reserve || 0, runway: rw, warn, level };
}

export function fundRunway(c, entries, now) {
  now = now || new Date(); const from = toISO(new Date(now.getTime() - 365 * 864e5));
  let inn = 0, out = 0, total = 0;
  for (const e of live(entries)) { if (e.fundId) continue; const d = (e.reserve || 0) + (e.pool || 0); total += d; if (String(e.date || '') < from) continue; if (d > 0) inn += d; else out -= d; }
  total += (+c.openingReserve || 0) + (+c.openingPool || 0);
  const net = inn - out, years = net >= 0 ? null : Math.floor(Math.max(0, total) / -net);
  return { inn: Math.round(inn), out: Math.round(out), net: Math.round(net), years, months: 12 };
}
