import { say as speakOut } from './voice.js';
// The app's assistant: members can talk to it by voice or text (the phone's free speech recognition and
// speech), it answers questions about the app and their own money, reads notices, tells about family birthdays,
// shares a dua, a saying or a riddle, and helps the Chairman make changes. Every change is only a proposal:
// nothing happens until the Chairman presses Confirm. With the optional Cloud Function (Blaze plan) it can also
// give real AI answers; without it, everything here still works.
import { ASSISTANT_URL } from './firebase-config.js';
import { KB, search, HOW } from './helpdesk.js';

export function installAssistant(ctx) {
  const { L, S, ACT, $, esc, rs, num, toast, friendly, cfg, uid, isAdmin, superAdmin, isCouncil, fundPersons, allEntries, personalOf, dbApi, now, authApi, render, LANG } = ctx;
  const X = ctx.X;
  const api = {};
  const P = () => X().prefs?.() || {};
  let open = false, log = [], proposal = null, listening = false;

  /* ---------- replies in three forms: Roman Urdu, Urdu and English ---------- */
  const say = (ro, ur, en, more) => ({ ro, ur, en, ...(more || {}) });
  const tl = o => o.en;
  const myRole = () => ({ admin: isAdmin(), council: isCouncil(), verifier: !!S.me?.verifier });
  const topicAnswer = (e, others = []) => { const a = e.ans(cfg()); return say(a.ro, a.ur, a.en, { go: e.go, title: e.title, sugg: others.slice(0, 3).map(x => ({ id: x.id, title: x.title })) }); };
  // the help desk: the best topic for the question, with up to three related topics
  function helpDesk(raw, min = 2) {
    const hits = search(raw, myRole()); if (!hits.length || hits[0].s < min) return null;
    return topicAnswer(hits[0].e, hits.slice(1).filter(h => h.s >= Math.max(1.5, hits[0].s * 0.5)).map(h => h.e));
  }
  // answers from the member's own records (only what they can already see in the app)
  function personal(q) {
    const R = (S.requests || []).filter(r => r.uid === uid() && !r.outside).sort((a, b) => L.toMs(b.createdAt) - L.toMs(a.createdAt));
    if (has(q, 'meri darkhwast', 'meri request', 'mera case', 'case status', 'request status', 'file kahan', 'darkhwast kahan', 'my request', 'my case', 'میری درخواست', 'میرا کیس', 'کیس کہاں')) {
      const r = R[0]; if (!r) return say('Aap ki koi darkhwast nahi. Family support › New request se bhej sakte hain.', 'آپ کی کوئی درخواست نہیں۔ خاندانی مدد › نئی درخواست سے بھیج سکتے ہیں۔', 'You have no request. Send one from Family support › New request.', { go: 'requests' });
      const st = X().stageOf?.(r) || '', SN = { verify: ['Tasdeeq', 'تصدیق', 'Verification'], recommend: ['Zer-e-ghaur', 'زیرِ غور', 'Under review'], vote: ['Voting', 'ووٹنگ', 'Voting'], chair: ['Chairman ke paas', 'چیئرمین کے پاس', 'With the Chairman'], returned: ['Aap ko wapas (remarks ke sath)', 'آپ کو واپس (ریمارکس کے ساتھ)', 'Returned to you with remarks'], approved: ['Manzoor', 'منظور', 'Approved'], declined: ['Manzoor nahi hui', 'منظور نہیں ہوئی', 'Not approved'], cancelled: ['Mansookh', 'منسوخ', 'Cancelled'] }[st] || ['', '', ''];
      const by = L.caseTimeline(cfg(), r).approveBy, d = L.fmtDT(by, { noZone: true }).split(',')[0];
      const docs = r.verify?.status === 'docs' ? [' Dastawezat mange gaye hain: "Upload documents" dabayein.', ' دستاویزات مانگی گئی ہیں: "دستاویزات اپ لوڈ کریں" دبائیں۔', ' Documents are asked for: tap "Upload documents".'] : ['', '', ''];
      const amt = r.status === 'paid' ? [` Kul manzoor: ${rs(r.approvedAmount)}.`, ` کل منظور: ${rs(r.approvedAmount)}۔`, ` Total approved: ${rs(r.approvedAmount)}.`] : r.status === 'pending' ? [` Faisla mutawaqqa: ${d}.`, ` فیصلہ متوقع: ${d}۔`, ` Decision expected by ${d}.`] : ['', '', ''];
      return say(`Aap ki ${OCCN(r.occasion, 0)} ki darkhwast: ${SN[0]}.${amt[0]}${docs[0]}`, `آپ کی ${OCCN(r.occasion, 1)} کی درخواست: ${SN[1]}۔${amt[1]}${docs[1]}`, `Your ${OCCN(r.occasion, 2)} request: ${SN[2]}.${amt[2]}${docs[2]}`, { go: 'requests' });
    }
    if (has(q, 'mera ohda', 'mera rank', 'my rank', 'my title', 'next rank', 'agla ohda', 'agla rank', 'promotion', 'میرا عہدہ', 'اگلا عہدہ')) {
      const c = cfg(), t = ctx.roleLabel?.(S.me) || 'Member', Y = new Date().getFullYear();
      const gave = allEntries().filter(e => !e.cancelled && e.uid === uid() && L.COMMON_GIFT_TYPES.includes(e.type) && String(e.date).startsWith(String(Y))).reduce((a, e) => a + e.amount, 0);
      const next = S.me?.founder || isAdmin() ? null : t === L.VOTER_TITLE.en ? null : t === L.ADVISOR_TITLE.en ? [L.VOTER_TITLE, +c.votingFee] : [L.ADVISOR_TITLE, +c.advisorYearly];
      const left = next ? Math.max(0, next[1] - gave) : 0;
      return say(`Aap ka ohda: ${t}. Is saal mushtarka fund mein ${rs(gave)} diye.${next ? ` ${next[0].en} banne ke liye ${rs(left)} aur.` : ''}`, `آپ کا عہدہ: ${tl({ ro: t, ur: { Trustee: L.TRUSTEE_TITLE.ur, Chairman: L.CHAIR_TITLE.ur, [L.VOTER_TITLE.en]: L.VOTER_TITLE.ur, [L.ADVISOR_TITLE.en]: L.ADVISOR_TITLE.ur }[t] || 'رکن', en: t })}۔ اس سال مشترکہ فنڈ میں ${rs(gave)} دیے۔${next ? ` ${next[0].ur} بننے کے لیے ${rs(left)} اور۔` : ''}`, `Your title: ${t}. This year you gave ${rs(gave)} to the common fund.${next ? ` ${rs(left)} more to become ${next[0].en === L.ADVISOR_TITLE.en ? 'an' : 'a'} ${next[0].en}.` : ''}`, { go: 'founders' });
    }
    if (has(q, 'mera qurbani', 'meri qurbani', 'my qurbani', 'qurbani farq', 'qurbani hisaab', 'qurbani difference', 'میری قربانی', 'قربانی کا فرق')) {
      const m = X().qurbaniMine?.(); if (!m || !m.shares) return say('Is season aap ka koi hissa book nahi.', 'اس سیزن آپ کا کوئی حصہ بک نہیں۔', 'You have no share booked this season.', { go: 'qurbani' });
      const tail = m.per ? (m.due ? [`Farq ${rs(m.due)} ada karna hai.`, `${rs(m.due)} فرق ادا کرنا ہے۔`, `${rs(m.due)} difference to pay.`] : m.back ? [`${rs(m.back)} aap ko wapas milenge.`, `${rs(m.back)} آپ کو واپس ملیں گے۔`, `${rs(m.back)} comes back to you.`] : ['Hisaab barabar.', 'حساب برابر۔', 'All settled.']) : ['Asal qeemat abhi nahi nikli.', 'اصل قیمت ابھی نہیں نکلی۔', 'The real cost is not worked out yet.'];
      return say(`Aap ke ${m.shares} hisse, ada kiye ${rs(m.paid)}. ${tail[0]}`, `آپ کے ${m.shares} حصے، ادا کیے ${rs(m.paid)}۔ ${tail[1]}`, `Your ${m.shares} share(s), paid ${rs(m.paid)}. ${tail[2]}`, { go: 'qurbani' });
    }
    if (has(q, 'meri qist', 'qarz qist', 'loan qist', 'my loan', 'loan baqi', 'qarz baqi', 'instalment', 'installment', 'میری قسط', 'قرض باقی')) {
      const g = (S.programs || []).find(x => x.uid === uid() && x.kind === 'loan' && ['active', 'accepted', 'offered'].includes(x.status));
      if (!g) return say('Aap ka koi qarz nahi.', 'آپ کا کوئی قرض نہیں۔', 'You have no loan.', { go: 'programs' });
      const ls = L.loanState(g, allEntries());
      return say(`Qarz ${rs(ls.given || g.amount)}: wapas ${rs(ls.repaid)}, baqi ${rs(ls.left)}. Mahana qist ${rs(g.monthly)}${ls.behind ? `; ${rs(ls.behind)} reh gaye hain` : ''}.`, `قرض ${rs(ls.given || g.amount)}: واپس ${rs(ls.repaid)}، باقی ${rs(ls.left)}۔ ماہانہ قسط ${rs(g.monthly)}${ls.behind ? `؛ ${rs(ls.behind)} رہ گئے ہیں` : ''}۔`, `Loan ${rs(ls.given || g.amount)}: repaid ${rs(ls.repaid)}, left ${rs(ls.left)}. Monthly instalment ${rs(g.monthly)}${ls.behind ? `; ${rs(ls.behind)} is behind` : ''}.`, { go: 'pay' });
    }
    return null;
  }
  const OCCN = (o, i) => (({ marriage: ['shadi', 'شادی', 'marriage'], medical: ['ilaj', 'علاج', 'medical'], death: ['wafat', 'وفات', 'death'], other: ['madad', 'مدد', 'support'] })[o] || ['madad', 'مدد', 'support'])[i];
  const pick = r => r.en;   // the app is English only; questions may still be typed in Roman Urdu or Urdu
  const norm = s => String(s || '').toLowerCase().replace(/[؟?!.,،]/g, ' ').replace(/\s+/g, ' ').trim();
  const has = (q, ...w) => w.some(x => q.includes(x));
  const RIDDLES = [
    ['Aisi kaunsi cheez hai jo jitni barhti hai utni kam nazar aati hai?', 'Andhera', 'ایسی کون سی چیز ہے جو جتنی بڑھتی ہے اتنی کم نظر آتی ہے؟', 'اندھیرا', 'What grows bigger the less you can see?', 'Darkness'],
    ['Woh kya hai jo toot jaye to aur zyada kaam ka hota hai?', 'Anda', 'وہ کیا ہے جو ٹوٹ جائے تو زیادہ کام کا ہوتا ہے؟', 'انڈا', 'What is more useful once it is broken?', 'An egg'],
    ['Aik ghar mein do bhai, aik bolta hai doosra sunta hai. Kya hai?', 'Muh aur kaan', 'ایک گھر میں دو بھائی، ایک بولتا ہے دوسرا سنتا ہے۔ کیا ہے؟', 'منہ اور کان', 'Two brothers in one house: one speaks, one listens. What are they?', 'The mouth and the ear'],
    ['Woh kaunsa darakht hai jis par phal nahi, lekin tareekhein lagti hain?', 'Calendar', 'وہ کون سا درخت ہے جس پر پھل نہیں مگر تاریخیں لگتی ہیں؟', 'کیلنڈر', 'Which "tree" has no fruit but grows dates?', 'A calendar'],
    ['Paani mein paida hota hai, paani mein mar jata hai. Kya hai?', 'Namak', 'پانی سے پیدا ہوتا ہے، پانی میں ہی گھل جاتا ہے۔ کیا ہے؟', 'نمک', 'Born from water, it vanishes in water. What is it?', 'Salt'],
  ];
  let lastRiddle = null;

  /* ---------- what it knows: only what this user can already see ---------- */
  function myMoney() {
    const c = cfg(), ps = fundPersons().filter(p => p.isMember), E = allEntries();
    let personal = 0, overdue = 0, overdueM = 0; for (const p of ps) { const d = L.personDues(c, p, E); personal += d.personal; overdue += d.overdueAmt; overdueM += d.overdue.length; }
    return { ps, personal, overdue, overdueM, rate: ps.reduce((a, p) => a + L.rateFor(c, p, L.ymOf(new Date())), 0) };
  }
  const commonNow = () => isAdmin() ? L.fundState(cfg(), S.entries).total : (S.pubFund?.common ?? S.pubYearly?.target?.nominal ?? null);
  const NUM = s => { const m = String(s).replace(/,/g, '').match(/(\d+(?:\.\d+)?)(?:\s*(lakh|lac|hazar|hazaar|thousand|k)\b)?/i); if (!m) return null; let v = +m[1]; const u = (m[2] || '').toLowerCase(); if (u.startsWith('la')) v *= 100000; else if (u === 'k' || u.startsWith('haz') || u === 'thousand') v *= 1000; return Math.round(v); };

  /* ---------- admin proposals (applied only after Confirm) ---------- */
  const SETTING = [
    [['monthly', 'mahana', 'maahana', 'ماہانہ'], 'monthlyStandard', 'Monthly amount for earners'],
    [['reduced', 'kam wala', 'student'], 'monthlyReduced', 'Reduced monthly amount'],
    [['registration', 'registeration', 'fee rukniyat', 'رجسٹریشن'], 'regFee', 'Registration fee'],
    [['due day', 'akhri tareekh', 'aakhri tareekh'], 'dueDay', 'Due day of the month'],
    [['vote above', 'voters above', 'voting limit', 'voting ki hadd'], 'voteAbove', 'Help above this goes to the voters'],
    [['big donation', 'bara atiya'], 'bigDonation', 'Announce donations from'],
    [['yearly gift', 'saalana', 'council yearly'], 'councilYearly', 'Yearly gift for Trustees and Council Members'],
  ];
  function adminIntent(q, raw) {
    if (!isAdmin()) return null;
    if (has(q, 'announce', 'elan', 'ailan', 'sab ko paigham', 'sab ko message', 'اعلان')) {
      const text = raw.replace(/^.*?(announce|elan|ailan|sab ko paigham|sab ko message|اعلان)\s*[:：-]?\s*/i, '').trim();
      if (text.length < 3) return say('Elaan ka text bhi likhein, jaise: "elan: Jumma ko meeting hai".', 'اعلان کا متن بھی لکھیں، جیسے: "اعلان: جمعہ کو میٹنگ ہے"۔', 'Add the text, e.g. "announce: meeting on Friday".');
      proposal = { kind: 'announce', text, label: `Send to everyone: "${text}"` };
      return say('Yeh paigham sab ko bhej doon? Confirm dabayein.', 'یہ پیغام سب کو بھیج دوں؟ تصدیق دبائیں۔', 'Send this message to everyone? Press Confirm.');
    }
    if (has(q, 'reminder', 'yaad dahani', 'yad dahani', 'یاد دہانی')) { proposal = { kind: 'reminders', label: 'Send a dues reminder to everyone with unpaid dues' }; return say('Bakaya walon ko yaad-dahani bhej doon?', 'بقایا والوں کو یاد دہانی بھیج دوں؟', 'Send reminders to members with unpaid dues?'); }
    if (has(q, 'poll', 'voting shuru', 'رائے شماری')) { const qq = raw.replace(/^.*?(poll|voting shuru)\s*[:：-]?\s*/i, '').trim(); proposal = { kind: 'poll', text: qq, label: `Open a new poll${qq ? ': ' + qq : ''}` }; return say('Naya poll khol doon? Confirm par form khul jaye ga.', 'نیا پول کھول دوں؟ تصدیق پر فارم کھلے گا۔', 'Open a new poll? Confirm opens the form.'); }
    if (has(q, 'special fund', 'khaas fund', 'khas fund')) { proposal = { kind: 'fund', label: 'Open a new special fund' }; return say('Naya khaas fund kholna hai? Confirm par form khul jaye ga.', 'نیا خصوصی فنڈ کھولنا ہے؟ تصدیق پر فارم کھلے گا۔', 'Open a new special fund? Confirm opens the form.'); }
    if (has(q, 'backup')) { proposal = { kind: 'backup', label: 'Make a backup now' }; return say('Abhi backup banaun?', 'ابھی بیک اپ بناؤں؟', 'Make a backup now?'); }
    for (const [words, key, label] of SETTING) if (has(q, ...words) && /\d/.test(q) && has(q, 'karo', 'kar do', 'set', 'change', 'badlo', 'kardo', 'کر', 'rakho', 'to ', '=')) {
      const v = NUM(q); if (v === null) break;
      if (key === 'dueDay' && (v < 1 || v > 28)) return say('Aakhri tareekh 1 se 28 ke darmiyan ho.', 'آخری تاریخ 1 سے 28 کے درمیان ہو۔', 'The due day must be from 1 to 28.');
      proposal = { kind: 'setting', key, value: v, label: `${label}: ${num(cfg()[key])} → ${num(v)}` };
      return say(`${label} ${num(cfg()[key])} se ${num(v)} kar doon? Confirm dabayein.`, `${label} ${num(cfg()[key])} سے ${num(v)} کر دوں؟ تصدیق دبائیں۔`, `Change ${label.toLowerCase()} from ${num(cfg()[key])} to ${num(v)}? Press Confirm.`);
    }
    return null;
  }
  async function applyProposal() {
    const p = proposal; proposal = null; if (!p || !isAdmin()) return;
    try {
      if (p.kind === 'announce') { await X().notify('all', 'Message from the Chairman', p.text, 'info'); addBot(say('Bhej diya. Sab ko Alerts mein nazar aaye ga.', 'بھیج دیا۔ سب کو اطلاعات میں نظر آئے گا۔', 'Sent. Everyone will see it in Alerts.')); }
      else if (p.kind === 'reminders') { await ctx.ACT.sendReminders?.({}); }
      else if (p.kind === 'poll') { close(); ctx.ACT.newPoll?.({}, null, { question: p.text }); }
      else if (p.kind === 'fund') { close(); ctx.ACT.newFund?.(); }
      else if (p.kind === 'backup') { close(); location.hash = 'backup'; setTimeout(() => ctx.ACT.backupNow?.(), 300); }
      else if (p.kind === 'setting') { await dbApi.merge('config', 'main', { [p.key]: p.value, updatedAt: now(), updatedBy: uid() }); addBot(say('Ho gaya. Setting badal di.', 'ہو گیا۔ سیٹنگ بدل دی۔', 'Done. The setting is changed.')); }
    } catch (e) { addBot(say('Yeh nahi ho saka: ' + friendly(e), 'یہ نہیں ہو سکا: ' + friendly(e), 'That did not work: ' + friendly(e))); }
    draw();
  }

  /* ---------- the built-in brain ---------- */
  function answer(raw) {
    const q = norm(raw), name = (S.me?.name || '').split(' ')[0];
    if (lastRiddle && has(q, 'jawab', 'answer', 'batao', 'جواب')) { const r = lastRiddle; lastRiddle = null; return say(`Jawab: ${r[1]} 😄`, `جواب: ${r[3]} 😄`, `Answer: ${r[5]} 😄`); }
    const adm = adminIntent(q, raw); if (adm) return adm;
    const mine = personal(q); if (mine) return mine;
    if (HOW.test(raw)) { const h = helpDesk(raw, 2); if (h) return h; }
    if (has(q, 'salam', 'assalam', 'hello', 'hi ', 'aoa', 'السلام') || q === 'hi') return say(`Walaikum assalam ${name}! Main aap ka madadgar hoon. Poochein: "mera balance", "bakaya", "fund kitna hai", "birthdays", "dua", ya "paheli".`, `وعلیکم السلام ${name}! میں آپ کا مددگار ہوں۔ پوچھیں: "میرا بیلنس"، "بقایا"، "فنڈ کتنا ہے"، "سالگرہ"، "دعا" یا "پہیلی"۔`, `Wa alaikum assalam ${name}! I am your helper. Ask: "my balance", "dues", "how big is the fund", "birthdays", "dua" or "riddle".`);
    if (has(q, 'balance', 'personal fund', 'zaati', 'zati', 'mera fund', 'mere paise', 'ذاتی', 'بیلنس')) { const m = myMoney(); return m.ps.length ? say(`Aap ke zaati fund${m.ps.length > 1 ? ' (aap ki dekh-rekh walon samait)' : ''} mein ${rs(m.personal)} hain.`, `آپ کے ذاتی فنڈ میں ${rs(m.personal)} ہیں۔`, `Your personal fund${m.ps.length > 1 ? 's (with those in your care)' : ''}: ${rs(m.personal)}.`) : say('Abhi aap fund ke rukn nahi. Pay › Membership se shamil ho sakte hain.', 'ابھی آپ فنڈ کے رکن نہیں۔ ادائیگی › رکنیت سے شامل ہو سکتے ہیں۔', 'You are not a fund member yet. Join under Pay › Membership.'); }
    if (has(q, 'bakaya', 'baqaya', 'dues', 'due', 'kitna dena', 'بقایا', 'واجب')) { const m = myMoney(); if (!m.ps.length) return say('Abhi aap fund ke rukn nahi, is liye koi mahana nahi. Pay › Membership se shamil ho sakte hain.', 'ابھی آپ فنڈ کے رکن نہیں، اس لیے کوئی ماہانہ نہیں۔ ادائیگی › رکنیت سے شامل ہو سکتے ہیں۔', 'You are not a fund member yet, so nothing is due. Join under Pay › Membership.'); return m.overdue ? say(`${m.overdueM} mahine ka bakaya hai, ${rs(m.overdue)}. Pay mein ja kar ada karein.`, `${m.overdueM} مہینے کا بقایا ہے، ${rs(m.overdue)}۔ ادائیگی میں جا کر ادا کریں۔`, `${m.overdueM} month(s) overdue, ${rs(m.overdue)}. Pay under Pay.`) : say(`Aap ka koi bakaya nahi. MashaAllah! Har mahine ${rs(m.rate)}, ${cfg().dueDay} tareekh tak.`, `آپ کا کوئی بقایا نہیں۔ ماشاءاللہ! ہر مہینے ${rs(m.rate)}، ${cfg().dueDay} تاریخ تک۔`, `Nothing is overdue. MashaAllah! ${rs(m.rate)} a month, by the ${cfg().dueDay}th.`); }
    if (has(q, 'common fund', 'fund kitna', 'mushtarka', 'total fund', 'مشترکہ', 'فنڈ کتنا')) { const v = commonNow(); return v === null ? say('Fund ka khulasa Fund report mein hai.', 'فنڈ کا خلاصہ فنڈ رپورٹ میں ہے۔', 'See the Fund report page.') : say(`Mushtarka fund ${rs(v)} hai. Alhamdulillah.`, `مشترکہ فنڈ ${rs(v)} ہے۔ الحمدللہ۔`, `The common fund is ${rs(v)}. Alhamdulillah.`); }
    if (has(q, 'pay', 'payment', 'ada', 'jama', 'ادائیگی', 'jazzcash', 'easypaisa')) { const A = cfg().accounts; return say(`Raqam ${[A.jazzcash.no && 'JazzCash ' + A.jazzcash.no, A.easypaisa.no && 'Easypaisa ' + A.easypaisa.no, A.bank.account && A.bank.name + ' ' + A.bank.account].filter(Boolean).join(', ') || 'admin ke account'} par bhejein, phir Pay › Make a payment mein transaction ID aur screenshot lagayein.`, `رقم ${[A.jazzcash.no && 'JazzCash ' + A.jazzcash.no, A.easypaisa.no && 'Easypaisa ' + A.easypaisa.no].filter(Boolean).join('، ') || 'چیئرمین کے اکاؤنٹ'} پر بھیجیں، پھر ادائیگی میں ٹرانزیکشن آئی ڈی اور اسکرین شاٹ لگائیں۔`, `Send the money to ${[A.jazzcash.no && 'JazzCash ' + A.jazzcash.no, A.easypaisa.no && 'Easypaisa ' + A.easypaisa.no, A.bank.account && A.bank.name + ' ' + A.bank.account].filter(Boolean).join(', ') || "the Chairman's account"}, then add the transaction ID and screenshot under Pay › Make a payment.`); }
    if (has(q, 'madad', 'help request', 'darkhwast', 'shadi', 'medical', 'ilaj', 'مدد', 'درخواست')) return say('Requests › New request se darkhwast dein. Shadi ya medical mein pehle aap ka zaati fund, phir qareebi khandan ka, phir mushtarka fund istemal hota hai.', 'درخواستیں › نئی درخواست سے درخواست دیں۔ شادی یا طبی میں پہلے آپ کا ذاتی فنڈ، پھر قریبی خاندان کا، پھر مشترکہ فنڈ۔', 'Use Requests › New request. For marriage or medical help your own personal fund is used first, then the close family\'s, then the common fund.');
    if (has(q, 'notice', 'khabar', 'alert', 'news', 'naya kya', 'اطلاع', 'خبر')) { const n = [...S.notes, ...S.notesAll].sort((a, b) => L.toMs(b.createdAt) - L.toMs(a.createdAt)).slice(0, 3); return n.length ? say('Taaza khabrein: ' + n.map(x => `${x.title}: ${x.body}`).join(' • '), 'تازہ خبریں: ' + n.map(x => `${x.title}: ${x.body}`).join(' • '), 'Latest: ' + n.map(x => `${x.title}: ${x.body}`).join(' • ')) : say('Abhi koi nayi khabar nahi.', 'ابھی کوئی نئی خبر نہیں۔', 'No new notices.'); }
    if (has(q, 'birthday', 'salgirah', 'saalgirah', 'janam', 'سالگرہ')) { const ev = (S.pubEvents?.list || []).filter(e => e.kind === 'birthday').slice(0, 4); return ev.length ? say('Aane wali salgirah: ' + ev.map(e => `${e.name} (${e.inDays === 0 ? 'aaj' : e.inDays + ' din'})`).join(', ') + ' 🎂', 'آنے والی سالگرہ: ' + ev.map(e => `${e.name} (${e.inDays === 0 ? 'آج' : e.inDays + ' دن'})`).join('، ') + ' 🎂', 'Coming birthdays: ' + ev.map(e => `${e.name} (${e.inDays === 0 ? 'today' : 'in ' + e.inDays + ' days'})`).join(', ') + ' 🎂') : say('Agle mahine koi salgirah nahi.', 'اگلے مہینے کوئی سالگرہ نہیں۔', 'No birthdays in the next month.'); }
    if (has(q, 'dua', 'دعا')) { const d = X().dua?.(); return d ? say(`${d[0]}\n${d[1]}\nMatlab: ${d[3]}`, `${d[0]}\n${d[3]}`, `${d[0]}\n${d[1]}\n${d[2]}`) : null; }
    if (has(q, 'quote', 'qol', 'baat', 'saying', 'motivat', 'قول')) { const t = X().thought?.(); return t ? say(t[0], t[2], t[1]) : null; }
    if (has(q, 'paheli', 'riddle', 'puzzle', 'پہیلی')) { const r = RIDDLES[Math.floor(Math.random() * RIDDLES.length)]; lastRiddle = r; return say(`${r[0]} (Jawab ke liye "jawab" kahein)`, `${r[2]} (جواب کے لیے "جواب" کہیں)`, `${r[4]} (say "answer" for the answer)`); }
    if (has(q, 'weather', 'mausam', 'موسم')) { const w = X().weather?.(); return w?.now ? say(`${w.name} mein abhi ${Math.round(w.now.temperature_2m)}°C hai.`, `${w.name} میں ابھی ${Math.round(w.now.temperature_2m)}°C ہے۔`, `It is ${Math.round(w.now.temperature_2m)}°C in ${w.name} now.`) : say('Settings › Weather mein apna shehar likhein.', 'سیٹنگز › موسم میں اپنا شہر لکھیں۔', 'Set your city in Settings › Weather.'); }
    if (has(q, 'ramzan', 'ramadan', 'sehri', 'iftar', 'رمضان', 'سحری', 'افطار')) return say('Calendar mein Ramzan ki sehri aur iftar ka waqt hai: Family news › Calendar.', 'کیلنڈر میں رمضان کی سحری اور افطار کا وقت ہے: خاندانی خبریں › کیلنڈر۔', 'Sehri and iftar times are in Family news › Calendar.');
    if (has(q, 'qurbani', 'bail', 'قربانی')) return say('Qurbani tab mein bail ka hissa book karein, 7 hisse aik bail mein.', 'قربانی کے ٹیب میں بیل کا حصہ بک کریں، ایک بیل میں 7 حصے۔', 'Book bull shares on the Qurbani page: 7 shares in one bull.');
    if (has(q, 'rule', 'qaida', 'qawaid', 'policy', 'قواعد')) { location.hash = 'rules'; return say('Qawaid ka safha khol diya.', 'قواعد کا صفحہ کھول دیا۔', 'I opened the Rules page.'); }
    if (has(q, 'shukriya', 'thanks', 'thank you', 'jazakallah', 'شکریہ')) return say('Aap ka bhi shukriya! Khush rahein. 🌹', 'آپ کا بھی شکریہ! خوش رہیں۔ 🌹', 'You are welcome! Stay happy. 🌹');
    const nav = [['chat', 'chat', 'چیٹ'], ['home', 'home', 'ہوم'], ['pay', 'pay page', 'ادائیگی'], ['board', 'family news', 'خاندانی خبریں'], ['prefs', 'settings', 'سیٹنگز']].find(([, w, u]) => has(q, 'khol ' + w, 'open ' + w, w + ' kholo', u + ' کھول'));
    if (nav) { location.hash = nav[0]; return say('Khol diya.', 'کھول دیا۔', 'Opened.'); }
    return helpDesk(raw, 1.5);
  }
  async function aiAnswer(text) {
    if (!ASSISTANT_URL) return null;
    try {
      const token = await authApi.idToken?.(); const m = myMoney();
      const r = await fetch(ASSISTANT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ q: text, lang: P().asstLang || 'roman', ctx: { name: S.me?.name, role: isAdmin() ? 'admin' : isCouncil() ? 'council' : 'member', personal: m.personal, overdue: m.overdue, common: commonNow(), rules: { monthly: cfg().monthlyStandard, reduced: cfg().monthlyReduced, dueDay: cfg().dueDay } } }) });
      if (!r.ok) return null; const j = await r.json();
      if (j.proposal && isAdmin() && ['announce', 'reminders', 'poll', 'fund', 'backup', 'setting'].includes(j.proposal.kind) && (j.proposal.kind !== 'setting' || SETTING.some(s => s[1] === j.proposal.key))) proposal = { ...j.proposal, label: String(j.proposal.label || j.proposal.kind).slice(0, 200) };
      return j.reply ? { ro: j.reply, ur: j.reply, en: j.reply } : null;
    } catch (e) { return null; }
  }

  /* ---------- voice ---------- */
  function speak(text, r) {
    if (P().voice === false) return;
    // duas, verses and Arabic are never spoken (shown as text only); with no Urdu voice on the phone, the Roman Urdu answer is spoken
    try { speakOut(text, { rate: +P().voiceRate || 1 }); } catch (e) { /* speech must never stop the answer from showing */ }
  }
  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast('Speaking to the assistant is not supported in this browser. Please type.');
    const r = new SR(); r.lang = P().micLang === 'ur' ? 'ur-PK' : 'en-US'; r.interimResults = false; r.maxAlternatives = 1;
    listening = true; draw();
    r.onresult = e => { const t = e.results[0][0].transcript; listening = false; ask(t); };
    r.onerror = () => { listening = false; draw(); toast('I could not hear you. Please try again or type.'); };
    r.onend = () => { listening = false; draw(); };
    try { r.start(); } catch (e) { listening = false; draw(); }
  }

  /* ---------- the panel ---------- */
  const addBot = r => { const t = pick(r); log.push({ who: 'bot', t, go: r.go || '', title: r.title ? tl(r.title) : '', sugg: (r.sugg || []).map(s => ({ id: s.id, t: tl(s.title) })) }); speak(t, r); };
  async function ask(text) {
    text = String(text || '').trim(); if (!text) return;
    log.push({ who: 'me', t: text }); proposal = null; draw();
    let r = answer(text);
    if (!r) r = await aiAnswer(text);
    if (!r) { const top = search(text, myRole()).slice(0, 3); if (top.length) r = say('Shayad aap yeh poochna chahte hain:', 'شاید آپ یہ پوچھنا چاہتے ہیں:', 'Perhaps you mean:', { sugg: top.map(h => ({ id: h.e.id, title: h.e.title })) }); }
    if (!r) r = say('Maaf kijiye, yeh main abhi nahi samjha. Poochein: "mera balance", "bakaya", "fund", "dua", "paheli", "salgirah", "mausam".' + (isAdmin() ? ' Admin: "elan: ...", "mahana 1200 karo", "reminder bhejo", "poll: ...".' : ''), 'معاف کیجیے، یہ میں ابھی نہیں سمجھا۔ پوچھیں: "میرا بیلنس"، "بقایا"، "فنڈ"، "دعا"، "پہیلی"، "سالگرہ"، "موسم"۔', 'Sorry, I did not understand. Try: "my balance", "dues", "fund", "dua", "riddle", "birthdays", "weather".' + (isAdmin() ? ' Admin: "announce: ...", "monthly 1200 set", "send reminders", "poll: ...".' : ''));
    addBot(r); draw();
  }
  function draw() {
    let el = $('#asst'); if (!open) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'asst'; el.className = 'asst'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Assistant'); document.body.append(el); }
    if (!log.length) addBot(say(`Assalam-o-Alaikum ${(S.me?.name || '').split(' ')[0]}! Main Family Welfare Fund ka madadgar hoon. Bol kar 🎤 ya likh kar poochein.`, `السلام علیکم ${(S.me?.name || '').split(' ')[0]}! میں فیملی ویلفیئر فنڈ کا مددگار ہوں۔ بول کر 🎤 یا لکھ کر پوچھیں۔`, `Assalam-o-Alaikum ${(S.me?.name || '').split(' ')[0]}! I am the Family Welfare Fund helper. Ask by voice 🎤 or by typing.`));
    const ul = false, el3 = true;
    const chips = ul ? (isAdmin() ? ['فنڈ کتنا ہے؟', 'یاد دہانی بھیجو', 'دعا', 'پہیلی'] : ['میرا بیلنس', 'بقایا؟', 'دعا', 'پہیلی', 'سالگرہ']) : el3 ? (isAdmin() ? ['Common fund', 'Send reminder', 'Dua', 'Riddle'] : ['My balance', 'Dues?', 'Dua', 'Riddle', 'Birthdays']) : isAdmin() ? ['Fund kitna hai?', 'Reminder bhejo', 'Dua', 'Paheli'] : ['Mera balance', 'Bakaya?', 'Dua', 'Paheli', 'Salgirah'];
    el.innerHTML = `<div class="ah"><b>🤖 Assistant</b><span class="xs mute" style="flex:1">${ASSISTANT_URL ? 'AI on' : ''}</span><button type="button" data-act="asstClose" aria-label="Close">✕</button></div>
      <div class="alog" data-notr>${log.map(m => `<div class="am ${m.who}">${m.title ? `<b class="at">${esc(m.title)}</b>` : ''}${esc(m.t).replace(/\n/g, '<br>')}${m.go ? `<div class="row" style="margin-top:6px"><button type="button" class="sm pri" data-act="asstGo" data-h="${esc(m.go)}">${ul ? 'وہاں لے چلیں ←' : el3 ? 'Take me there →' : 'Wahan le chalein →'}</button></div>` : ''}${(m.sugg || []).length ? `<div class="asugg">${m.sugg.map(s => `<button type="button" class="sm" data-act="asstTopic" data-id="${esc(s.id)}">${esc(s.t)}</button>`).join('')}</div>` : ''}</div>`).join('')}
      ${proposal ? `<div class="am bot prop"><b>${ul ? 'مجوزہ تبدیلی' : 'Proposed change'}</b><div>${esc(proposal.label)}</div><div class="row" style="margin-top:6px"><button type="button" class="pri" data-act="asstYes">${ul ? 'تصدیق کریں' : 'Confirm'}</button><button type="button" data-act="asstNo">${ul ? 'منسوخ' : 'Cancel'}</button></div></div>` : ''}</div>
      <div class="achips" data-notr><button type="button" class="pri" data-act="asstGuide">${ul ? '📖 رہنمائی' : el3 ? '📖 Guide' : '📖 Guide'}</button>${chips.map(c => `<button type="button" data-act="asstChip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form class="abar" id="asstForm"><button type="button" data-act="asstMic" class="${listening ? 'pri' : ''}" aria-label="Speak">${listening ? '…' : '🎤'}</button><input id="asstIn" placeholder="Ask something" autocomplete="off" aria-label="Ask the assistant"><button class="pri" aria-label="Send">➤</button></form>`;
    const lg = el.querySelector('.alog'); lg.scrollTop = lg.scrollHeight;
    el.querySelector('#asstForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#asstIn').value; $('#asstIn').value = ''; ask(v); });
  }
  const close = () => { open = false; try { speechSynthesis.cancel(); } catch (e) {} draw(); };
  ACT.asstOpen = () => { open = true; draw(); setTimeout(() => $('#asstIn')?.focus(), 50); };
  ACT.asstClose = close;
  ACT.asstMic = () => listen();
  ACT.asstChip = t => ask(t.dataset.q);
  ACT.asstGo = t => { const h = t.dataset.h; if (h) { location.hash = h; if (window.innerWidth < 760) close(); } };
  ACT.asstTopic = t => { const e = KB.find(x => x.id === t.dataset.id); if (!e) return; log.push({ who: 'me', t: tl(e.title) }); addBot(topicAnswer(e)); draw(); };
  ACT.asstGuide = () => { log.push({ who: 'me', t: tl({ ro: 'Guide', ur: 'رہنمائی', en: 'Guide' }) }); const r = myRole(); addBot(say('Kis cheez ki rehnumai chahiye?', 'کس چیز کی رہنمائی چاہیے؟', 'What would you like help with?', { sugg: KB.filter(e => e.role === 'all' || (e.role === 'admin' && r.admin) || (e.role === 'council' && (r.council || r.admin)) || (e.role === 'verifier' && (r.verifier || r.council || r.admin))).map(e => ({ id: e.id, title: e.title })) })); draw(); };
  ACT.asstYes = () => applyProposal();
  ACT.asstNo = () => { proposal = null; addBot(say('Theek hai, kuch nahi badla.', 'ٹھیک ہے، کچھ نہیں بدلا۔', 'OK, nothing was changed.')); draw(); };
  api.afterRender = () => {
    const show = !!S.me && S.me.status === 'approved' && P().showAsst !== false;
    let b = $('#asstBtn');
    if (!show) { b?.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'asstBtn'; b.className = 'asstbtn'; b.type = 'button'; b.dataset.act = 'asstOpen'; b.setAttribute('aria-label', 'Assistant'); b.textContent = '🤖'; document.body.append(b); }
  };
  api.assistantAnswer = answer;   // for tests
  return api;
}
