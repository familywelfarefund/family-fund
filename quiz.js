// Kids' monthly quiz: runs by itself. Every month a new set of questions opens (from the built-in question bank, plus
// any questions the Chairman adds in Fund settings). Everyone can see it; only children under 18 can play, through a
// parent's account (or their own), once a month. Against cheating: one question at a time with a short timer, no going
// back, questions and options in a different order for every child, one try only (the server refuses a second try and
// any answer after the time limit), and the right answers are kept only as hashes, never as plain text.
// When the month ends, the Chairman's app scores the answers, picks the winners, publishes the leaderboard and the news
// strip line. There is no prize or reward from the fund: the winners are honoured on the leaderboard and in the chat.
import { BANK, SALT } from './quiz-bank.js';

export const fnv = s => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const Q = BANK.map(([id, lv, cat, en, ur, oe, ou, h]) => ({ id, lv, cat, en, ur, oe, ou, h }));
export const QUIZ_BANK_SIZE = Q.length;
function seeded(seed) { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const seedOf = s => parseInt(fnv(s), 16);
const shuffle = (arr, rnd) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
// the Chairman's own questions, kept in settings with a hashed answer: [{ id, en, oe: [4], h }]
export function ownQuestions(c) { return (Array.isArray(c.quizOwn) ? c.quizOwn : []).filter(q => q && q.en && Array.isArray(q.oe) && q.oe.length === 4 && q.h).map(q => ({ id: q.id, lv: 3, cat: 'custom', en: q.en, ur: q.en, oe: q.oe, ou: q.oe, h: q.h })); }
export function hashOwn(id, opt) { return fnv(`${SALT}|${id}|${opt}`); }
// settings text <-> own questions. A line: Question | A | B | C | D | right option number (1-4). "*" keeps the saved answer.
export function ownToText(c) { return ownQuestions(c).map(q => [q.en, ...q.oe, '*'].join(' | ')).join('\n'); }
export function textToOwn(text, c) {
  const old = ownQuestions(c), out = [];
  for (const line of String(text || '').split('\n')) {
    const p = line.split('|').map(x => x.trim()); if (p.length < 6 || !p[0] || !p.slice(1, 5).every(Boolean)) continue;
    const id = 'c' + fnv(p[0] + '|' + p.slice(1, 5).join('|')).slice(0, 6);
    if (p[5] === '*') { const o = old.find(q => q.en === p[0] && q.oe.join('|') === p.slice(1, 5).join('|')); if (o) out.push({ id: o.id, en: o.en, oe: o.oe, h: o.h }); continue; }
    if (!/^[1-4]$/.test(p[5])) continue;
    out.push({ id, en: p[0], oe: p.slice(1, 5), h: hashOwn(id, p[+p[5]]) });
  }
  return out.slice(0, 20);
}
// this month's questions: the Chairman's own first, then mostly hard ones from the bank (same set for everyone this month)
export function quizFor(month, c) {
  const n = Math.min(20, Math.max(3, +c.quizCount || 10)), own = ownQuestions(c).slice(0, n), rnd = seeded(seedOf('m' + month));
  const hard = shuffle(Q.filter(q => q.lv === 3), rnd), other = shuffle(Q.filter(q => q.lv < 3), rnd);
  const nHard = Math.round((n - own.length) * 0.7);
  return own.concat(hard.slice(0, nHard), other.slice(0, n - own.length - nHard)).slice(0, n);
}
// the order of questions and of each question's options for one child (so children cannot copy from each other)
export function layoutFor(month, c, personId) {
  const qs = quizFor(month, c), rnd = seeded(seedOf(month + '|' + personId));
  return shuffle(qs, rnd).map(q => ({ q, opts: shuffle([0, 1, 2, 3], rnd) }));
}
export const isRight = (q, i) => i >= 0 && i < 4 && fnv(`${SALT}|${q.id}|${q.oe[i]}`) === q.h;
const byId = (month, c) => { const m = new Map(quizFor(month, c).map(q => [q.id, q])); Q.forEach(q => { if (!m.has(q.id)) m.set(q.id, q); }); ownQuestions(c).forEach(q => { if (!m.has(q.id)) m.set(q.id, q); }); return m; };
// score from saved picks: picks[i] is the original option index chosen for question qids[i] (-1: no answer in time)
export function scoreAnswer(a, c) { const m = byId(a.month, c); return (a.qids || []).reduce((s, id, i) => s + (m.get(id) && isRight(m.get(id), (a.picks || [])[i]) ? 1 : 0), 0); }

export function installQuiz(ctx) {
  const { L, S, VIEWS, ACT, dbApi, now, $, esc, rs, cfg, uid, isAdmin, toast, friendly, render, LANG, myPersons } = ctx;
  const X = ctx.X, api = {};
  const ur = LANG === 'ur';
  const monthKey = d => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const prevMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return monthKey(d); };
  const monthName = m => { const d = new Date(m + '-01T12:00:00'); try { return d.toLocaleDateString(ur ? 'ur-PK' : 'en-GB', { month: 'long', year: 'numeric' }); } catch (e) { return m; } };
  const ageOk = p => { const a = L.ageOn(p.dob), c = cfg(); return !p.deathDate && p.dob && a !== '' && a >= (+c.quizMinAge || 5) && a <= Math.min(17, +c.quizMaxAge || 17); };
  const kidsOf = list => list.filter(ageOk);
  const daysLeft = () => { const d = new Date(), e = new Date(d.getFullYear(), d.getMonth() + 1, 1); return Math.max(1, Math.ceil((e - d) / 864e5)); };
  const secs = () => Math.min(60, Math.max(8, +cfg().quizSeconds || 20));
  let pick = { child: '' }, play = null, tick = 0;
  api.quizInfo = () => { const c = cfg(); if (c.quizOn === false) return null; return { month: monthKey(), daysLeft: daysLeft(), pub: S.pubQuiz || null }; };
  const stopTimer = () => { clearInterval(tick); tick = 0; };
  function questionHtml() {
    const { lay, i, left } = play, { q, opts } = lay[i];
    return `<div class="qzplay"><div class="row" style="justify-content:space-between"><b><span>Question</span> ${i + 1} / ${lay.length}</b><span class="qzt${left <= 5 ? ' low' : ''}" id="qzT">⏱ <b class="num">${left}</b></span></div>
      <div class="bar" style="margin:8px 0"><i id="qzBar" style="width:${Math.round(100 * left / secs())}%"></i></div>
      <h3 class="qzq" data-notr>${esc(ur ? q.ur : q.en)}</h3>
      <div class="qzo">${opts.map(j => `<button type="button" class="qzb" data-act="qzPick" data-j="${j}" data-notr>${esc((ur ? q.ou : q.oe)[j])}</button>`).join('')}</div>
      <p class="xs mute">One try only. There is no going back. Leaving this screen skips the question.</p></div>`;
  }
  VIEWS.quiz = () => {
    const c = cfg(), m = monthKey(), mine = (S.quizMine || []).filter(a => a.month === m), kids = kidsOf(myPersons());
    if (c.quizOn === false) return `<h2>🧒 Kids quiz</h2><p class="mute">The kids quiz is switched off.</p>`;
    const pub = S.pubQuiz || {}, last = pub.last, board = pub.board || [];
    const n = quizFor(m, c).length;
    const child = kids.find(p => p.id === pick.child), done = child && mine.find(a => a.personId === child.id);
    let body;
    if (play && play.child === pick.child) body = questionHtml();
    else if (!kids.length) body = `<p class="sm">${ur ? `یہ کوئز سب دیکھ سکتے ہیں، کھیل صرف 18 سال سے کم عمر بچے سکتے ہیں (${+c.quizMinAge || 5} سے 17 سال)۔ "میرا خاندان" میں اپنے بچوں کو تاریخِ پیدائش کے ساتھ شامل کریں۔` : `Everyone can see the quiz; only children under 18 can play (${+c.quizMinAge || 5} to 17 years). Add your children with their dates of birth under My family.`}</p>`;
    else body = `<div class="row" style="flex-wrap:wrap;gap:6px">${kids.map(p => { const d = mine.find(a => a.personId === p.id); return `<button type="button" class="${pick.child === p.id ? 'pri' : ''}" data-act="qzKid" data-p="${esc(p.id)}">${d ? '✅' : '🧒'} <span data-notr>${esc(p.fullName)}</span></button>`; }).join('')}</div>
        ${!child ? '<p class="mute sm">Choose who is playing.</p>' : done ? `<div class="banner">🎉 <b data-notr>${esc(child.fullName)}</b> <span>has played this month. Score:</span> <b class="num">${scoreAnswer(done, c)}</b> / ${(done.qids || []).length}. <span>Winners are announced on the 1st of next month.</span></div>`
        : `<div class="qzrules"><b>📋 <span>Before you start</span></b><ul class="sm"><li>${n} <span>questions</span>, ${secs()} <span>seconds for each</span></li><li><span>One question at a time; no going back</span></li><li><span>One try only this month</span></li><li><span>Play yourself, without help from anyone, Google or AI</span></li><li><span>Leaving the screen during a question skips it</span></li></ul><button class="pri" data-act="qzStart">▶️ Start the quiz</button></div>`}`;
    return `<div class="hero kids"><div><div class="hx">🧒 <span>Kids quiz</span>: ${esc(monthName(m))}</div><div class="hs">${n} <span>questions</span> · ${daysLeft()} <span>days left</span></div></div><div class="hv"><span>For</span><b>fun and learning</b></div></div>
      <div class="grid"><div class="card"><h3>Play</h3>${body}</div>
       <div class="card"><h3>🏆 Leaderboard</h3>${last ? `<p class="sm" style="margin-top:0"><b>${esc(monthName(last.month))}</b> · ${last.players || 0} <span>played</span></p>${(last.winners || []).map((w, i) => `<div class="li"><span aria-hidden="true" style="font-size:22px">${['🥇', '🥈', '🥉'][i] || '🎖️'}</span><div class="t"><b data-notr>${esc(w.name)}</b><div class="mute xs">${w.score} / ${last.n} · </div></div></div>`).join('') || '<p class="mute sm">No one played that month.</p>'}` : '<p class="mute sm">The first winners are announced on the 1st of next month.</p>'}
        ${board.length ? `<h4 style="margin:12px 0 4px">All-time stars</h4>${board.slice(0, 10).map(b => `<div class="li"><div class="t"><span data-notr>${esc(b.name)}</span></div><div class="a">${'⭐'.repeat(Math.min(5, b.wins))} <span class="num xs">${b.wins}</span></div></div>`).join('')}` : ''}
        <p class="xs mute">A new quiz opens by itself every month. The best score wins; if scores are equal, the faster one wins. Prizes come from the common fund and go to the child's family.</p></div></div>`;
  };
  ACT.qzKid = t => { if (play) return; pick.child = t.dataset.p; render(); };
  const save = async (data) => { try { await dbApi.update('quizAnswers', play.docId, data); } catch (e) { toast(friendly(e)); } };
  function startTimer() {
    stopTimer(); play.left = secs(); play.qStart = Date.now();
    tick = setInterval(() => {
      if (!play) return stopTimer();
      play.left = Math.max(0, secs() - Math.floor((Date.now() - play.qStart) / 1000));
      const t = $('#qzT b'), b = $('#qzBar'); if (t) t.textContent = play.left; if (b) b.style.width = Math.round(100 * play.left / secs()) + '%'; $('#qzT')?.classList.toggle('low', play.left <= 5);
      if (play.left <= 0) answer(-1);
    }, 250);
  }
  async function answer(j) {
    if (!play || play.busy) return; play.busy = true; stopTimer();
    play.picks.push(j); play.ms += Date.now() - play.qStart; play.i++;
    const last = play.i >= play.lay.length;
    await save({ picks: play.picks, ...(last ? { done: true, ms: play.ms } : {}) });
    if (last) { const c = cfg(), n = play.lay.length, sc = scoreAnswer({ month: play.month, qids: play.lay.map(x => x.q.id), picks: play.picks }, c); play = null; toast(ur ? `اسکور: ${sc} / ${n}۔ شاباش!` : `Score: ${sc} / ${n}. Well done!`); render(); return; }
    play.busy = false; render(); startTimer();
  }
  ACT.qzPick = t => answer(+t.dataset.j);
  // switching to another app or tab during a question (to look it up) skips that question
  document.addEventListener('visibilitychange', () => { if (play && document.hidden && !play.busy) { answer(-1); toast(ur ? 'کوئز چھوڑنے پر سوال چھوٹ گیا۔' : 'You left the quiz, so that question was skipped.'); } });
  ACT.qzStart = async () => {
    const c = cfg(), m = monthKey(), child = kidsOf(myPersons()).find(p => p.id === pick.child); if (!child || play) return;
    if (!window.confirm(`Start the quiz for ${child.fullName}? One try only: ${secs()} seconds for each question.`)) return;
    const lay = layoutFor(m, c, child.id), docId = `${m}_${uid()}_${child.id}`;
    try { await dbApi.set('quizAnswers', docId, { month: m, uid: uid(), personId: child.id, childName: child.fullName, qids: lay.map(x => x.q.id), picks: [], done: false, at: now() }); }
    catch (e) { return toast(friendly(e)); }
    play = { child: child.id, month: m, docId, lay, i: 0, picks: [], ms: 0, busy: false };
    render(); startTimer();
  };
  // leaving the quiz page ends the try (the answers given so far count)
  api.afterRender = v => { if (play && v !== 'quiz') { const p = play; play = null; stopTimer(); dbApi.update('quizAnswers', p.docId, { picks: p.picks, done: true, ms: p.ms + 60000 }).catch(() => {}); } };
  // the Chairman's app: close last month, pick the winners and publish the leaderboard
  api.quizJob = async () => {
    const c = cfg(); if (c.quizOn === false || !isAdmin()) return;
    const pm = prevMonth(), pub = S.pubQuiz || {};
    if (pub.last?.month === pm) return;
    const n = quizFor(pm, c).length;
    const ans = (S.quizAll || []).filter(a => a.month === pm).map(a => ({ ...a, score: scoreAnswer(a, c), ms: +a.ms || 9e9 }))
      .sort((a, b) => (b.score - a.score) || (a.ms - b.ms) || (L.toMs(a.at) - L.toMs(b.at)));
    const places = 3;   // the top three are honoured; nothing is paid from the fund
    const winners = [];
    for (const a of ans.filter(a => a.score > 0).slice(0, places)) {
      const i = winners.length;
      const p = ctx.personById(a.personId); winners.push({ name: a.childName || p?.fullName || '', personId: a.personId, uid: a.uid, score: a.score });
      const id = `quiz-${pm}-${a.personId}`;
      X().notify?.(a.uid, `🏆 ${a.childName} won the kids quiz!`, `${['1st', '2nd', '3rd'][i] || ''} place in ${monthName(pm)} with ${a.score} / ${n}. Mubarak! Their name is on the leaderboard.`, 'info', `qzw-${pm}-${a.personId}`);
    }
    const wins = new Map((pub.board || []).map(b => [b.personId, { ...b }]));
    winners.forEach((w, i) => { if (i === 0) { const b = wins.get(w.personId) || { personId: w.personId, name: w.name, wins: 0 }; b.wins++; b.name = w.name; wins.set(w.personId, b); } });
    await dbApi.set('publicInfo', 'quiz', { last: { month: pm, n, players: ans.length, winners }, board: [...wins.values()].sort((a, b) => b.wins - a.wins).slice(0, 30), updatedAt: now() });
    if (winners.length) await dbApi.set('chat', ctx.newId('chat'), { uid: uid(), name: S.me.name, kind: 'text', text: `🏆 Kids quiz, ${monthName(pm)}: ${winners.map((w, i) => ['🥇', '🥈', '🥉'][i] + ' ' + w.name).join('  ')}. Mubarak ho! A new quiz is open now.`, createdAt: now(), ...(dbApi.expireIn ? { expireAt: dbApi.expireIn(7) } : {}) }).catch(() => {});
  };
  return api;
}
