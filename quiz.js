// Daily quiz for everyone (v9.4; was the kids' monthly quiz): runs by itself. Every month a new set of questions opens (from the built-in question bank, plus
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
export function ownQuestions(c) { return (Array.isArray(c.quizOwn) ? c.quizOwn : []).filter(q => q && q.en && Array.isArray(q.oe) && q.oe.length === 4 && q.h).map(q => ({ id: q.id, lv: 2, cat: 'custom', en: q.en, ur: q.en, oe: q.oe, ou: q.oe, h: q.h, day: /^\d{4}-\d{2}-\d{2}$/.test(q.day || '') ? q.day : '' })); }
export function hashOwn(id, opt) { return fnv(`${SALT}|${id}|${opt}`); }
// settings text <-> own questions. A line: Question | A | B | C | D | right option number (1-4). "*" keeps the saved answer.
export function ownToText(c) { return ownQuestions(c).map(q => [q.en, ...q.oe, '*', ...(q.day ? [q.day] : [])].join(' | ')).join('\n'); }
export function textToOwn(text, c) {
  const old = ownQuestions(c), out = [];
  for (const line of String(text || '').split('\n')) {
    const p = line.split('|').map(x => x.trim()); if (p.length < 6 || !p[0] || !p.slice(1, 5).every(Boolean)) continue;
    const id = 'c' + fnv(p[0] + '|' + p.slice(1, 5).join('|')).slice(0, 6), day = /^\d{4}-\d{2}-\d{2}$/.test(p[6] || '') ? p[6] : '';
    if (p[5] === '*') { const o = old.find(q => q.en === p[0] && q.oe.join('|') === p.slice(1, 5).join('|')); if (o) out.push({ id: o.id, en: o.en, oe: o.oe, h: o.h, ...(day ? { day } : {}) }); continue; }
    if (!/^[1-4]$/.test(p[5])) continue;
    out.push({ id, en: p[0], oe: p.slice(1, 5), h: hashOwn(id, p[+p[5]]), ...(day ? { day } : {}) });
  }
  return out.slice(0, 60);
}
// v9.4: a new quiz every day for everyone. The day's set: the Chairman's own questions for that date (news and current
// affairs) and one or two of his undated ones, then easy, medium and hard questions in turn from the bank. Each level is
// read in a fixed shuffled order, a few questions a day, so a question comes back only after the whole level has been used
// (several weeks). Old monthly keys ("YYYY-MM") still work for scoring old tries.
const dayNo = k => Math.floor(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +(k.slice(8, 10) || 1)) / 864e5);
const take = (arr, from, n) => { const out = []; for (let i = 0; i < n && arr.length; i++) out.push(arr[(from + i) % arr.length]); return out; };
export function quizFor(key, c) {
  const n = Math.min(20, Math.max(3, +c.quizCount || 10)), own = ownQuestions(c), dn = dayNo(key);
  const dated = own.filter(q => q.day === key), undated = own.filter(q => !q.day);
  const mine = dated.concat(take(undated, dn * 2, Math.min(2, undated.length))).slice(0, Math.min(5, n));
  const lv = l => shuffle(Q.filter(q => q.lv === l), seeded(seedOf('lv' + l)));
  const left = n - mine.length, nh = Math.max(1, Math.round(left * 0.2)), nm = Math.round(left * 0.4), ne = left - nh - nm;
  return mine.concat(take(lv(1), dn * ne, ne), take(lv(2), dn * nm, nm), take(lv(3), dn * nh, nh)).slice(0, n);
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
  // v9.4: everyone in my family record can play (from the youngest age in settings); a person without a date of birth too
  const ageOk = p => { const a = L.ageOn(p.dob), c = cfg(); return !p.deathDate && (a === '' || !p.dob || a >= (+c.quizMinAge || 6)); };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const yday = () => dayKey(new Date(Date.now() - 864e5));
  const dayName = k => { try { return new Date(k + 'T12:00:00').toLocaleDateString(ur ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'long' }); } catch (e) { return k; } };
  const kidsOf = list => list.filter(ageOk);
  const daysLeft = () => { const d = new Date(), e = new Date(d.getFullYear(), d.getMonth() + 1, 1); return Math.max(1, Math.ceil((e - d) / 864e5)); };
  const hoursLeft = () => { const d = new Date(), e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return Math.max(1, Math.ceil((e - d) / 3600e3)); };
  const secs = () => Math.min(60, Math.max(8, +cfg().quizSeconds || 15));
  let qzTab = 'day';
  let pick = { child: '' }, play = null, tick = 0;
  api.quizInfo = () => { const c = cfg(); if (c.quizOn === false) return null; return { month: dayKey(), daysLeft: daysLeft(), pub: S.pubQuiz || null }; };
  const stopTimer = () => { clearInterval(tick); tick = 0; };
  function questionHtml() {
    const { lay, i, left } = play, { q, opts } = lay[i];
    return `<div class="qzplay"><div class="row" style="justify-content:space-between"><b><span>Question</span> ${i + 1} / ${lay.length}</b><span class="qzt${left <= 5 ? ' low' : ''}" id="qzT">⏱ <b class="num">${left}</b></span></div>
      <div class="bar" style="margin:8px 0"><i id="qzBar" style="width:${Math.round(100 * left / secs())}%"></i></div>
      <h3 class="qzq" data-notr>${esc(ur ? q.ur : q.en)}</h3>
      <div class="qzo">${opts.map(j => `<button type="button" class="qzb" data-act="qzPick" data-j="${j}" data-notr>${esc((ur ? q.ou : q.oe)[j])}</button>`).join('')}</div>
      <p class="xs mute">One try only. There is no going back. Leaving this screen skips the question.</p></div>`;
  }
  const rankRows = (list, val) => list.length ? list.map((x, i) => `<div class="li qzrow${i < 3 ? ' top' : ''}"><span class="qzpos" aria-hidden="true">${['🥇', '🥈', '🥉'][i] || (i + 1)}</span><div class="t"><span data-notr>${esc(x.name)}</span></div><div class="a num">${val(x)}</div></div>`).join('') : '<p class="mute sm">Nobody has played yet. Be the first!</p>';
  VIEWS.quiz = () => {
    const c = cfg(), m = dayKey(), mine = (S.quizMine || []).filter(a => a.month === m), kids = kidsOf(myPersons());
    if (c.quizOn === false) return `<h2>🧠 Daily quiz</h2><p class="mute">The daily quiz is switched off.</p>`;
    const pub = S.pubQuiz || {}, n = quizFor(m, c).length;
    const child = kids.find(p => p.id === pick.child), done = child && mine.find(a => a.personId === child.id);
    let body;
    if (play && play.child === pick.child) body = questionHtml();
    else if (!kids.length) body = `<p class="sm">Add yourself and your family under "My family" to play.</p>`;
    else body = `<div class="row" style="flex-wrap:wrap;gap:6px">${kids.map(p => { const d = mine.find(a => a.personId === p.id); return `<button type="button" class="${pick.child === p.id ? 'pri' : ''}" data-act="qzKid" data-p="${esc(p.id)}">${d ? '✅' : '🙂'} <span data-notr>${esc(p.fullName)}</span></button>`; }).join('')}</div>
        ${!child ? '<p class="mute sm">Choose who is playing.</p>' : done ? `<div class="banner">🎉 <b data-notr>${esc(child.fullName)}</b> <span>has played today. Score:</span> <b class="num">${scoreAnswer(done, c)}</b> / ${(done.qids || []).length}. <span>Come back tomorrow for new questions.</span></div>`
        : `<div class="qzrules"><b>📋 <span>Before you start</span></b><ul class="sm"><li>${n} <span>questions</span>: <span>easy, medium and hard</span>. ${secs()} <span>seconds for each</span></li><li><span>One question at a time; no going back</span></li><li><span>One try a day for each person</span></li><li><span>Play yourself, without help from anyone or Google</span></li></ul><button class="pri" style="width:100%" data-act="qzStart">▶️ <span>Start today's quiz</span></button></div>`}`;
    const T = pub.today?.day === m ? pub.today : null, Y = pub.yesterday, M = pub.month;
    const tabs = [['day', 'Today'], ['yday', 'Yesterday'], ['month', 'This month'], ['all', 'All-time']];
    const pane = qzTab === 'yday' ? (Y ? `<p class="sm mute" style="margin-top:0">${esc(dayName(Y.day))} · ${Y.players || 0} <span>played</span></p>${rankRows(Y.top || [], x => `${x.score} / ${x.n}`)}` : '<p class="mute sm">No results yet.</p>')
      : qzTab === 'month' ? (M ? `<p class="sm mute" style="margin-top:0">${esc(monthName(M.ym))} · <span>points from every day added up</span></p>${rankRows(M.top || [], x => `${x.points} <span class="xs mute">(${x.days} <span>days</span>)</span>`)}` : '<p class="mute sm">No results yet.</p>')
      : qzTab === 'all' ? `${pub.last ? `<p class="sm" style="margin-top:0"><b>${esc(monthName(pub.last.month))}</b>: ${(pub.last.winners || []).map((w, i) => `${['🥇', '🥈', '🥉'][i]} <span data-notr>${esc(w.name)}</span>`).join(' ')}</p>` : ''}${(pub.board || []).length ? rankRows(pub.board.slice(0, 20), x => `${'⭐'.repeat(Math.min(5, x.wins))} <span class="xs">${x.wins}</span>`) : '<p class="mute sm">The first monthly champion is named when this month ends.</p>'}`
      : (T ? `<p class="sm mute" style="margin-top:0">${T.players || 0} <span>played so far</span></p>${rankRows(T.top || [], x => `${x.score} / ${x.n}`)}` : '<p class="mute sm">Today\'s ranking appears here as people play.</p>');
    return `<div class="hero kids"><div><div class="hx">🧠 <span>Daily quiz</span>: ${esc(dayName(m))}</div><div class="hs">${n} <span>questions</span> · ${secs()} <span>seconds each</span> · ${hoursLeft()} <span>hours left today</span></div></div><div class="hv"><span>Played today</span><b class="num">${(S.pubQuiz?.today?.day === dayKey() ? S.pubQuiz.today.players : 0) || 0}</b></div></div>
      <div class="grid"><div class="card"><h3>Play</h3>${body}</div>
       <div class="card"><h3>🏆 Leaderboard</h3><div class="seg" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${qzTab === k}" class="${qzTab === k ? 'on' : ''}" data-act="qzTab" data-k="${k}">${l}</button>`).join('')}</div>${pane}
        <p class="xs mute">A new quiz opens every day at midnight. The best score wins; if scores are equal, the faster one wins. Every day's points add up for the monthly ranking. There is no prize from the fund: winners are honoured here and in the chat.</p></div></div>`;
  };
  ACT.qzTab = t => { qzTab = t.dataset.k; render(); };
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
    const c = cfg(), m = dayKey(), child = kidsOf(myPersons()).find(p => p.id === pick.child); if (!child || play) return;
    if (!window.confirm(`Start today's quiz for ${child.fullName}? One try a day: ${secs()} seconds for each question.`)) return;
    const lay = layoutFor(m, c, child.id), docId = `${m}_${uid()}_${child.id}`;
    try { await dbApi.set('quizAnswers', docId, { month: m, ym: m.slice(0, 7), uid: uid(), personId: child.id, childName: child.fullName, qids: lay.map(x => x.q.id), picks: [], done: false, at: now() }); }
    catch (e) { return toast(friendly(e)); }
    play = { child: child.id, month: m, docId, lay, i: 0, picks: [], ms: 0, busy: false };
    render(); startTimer();
  };
  // leaving the quiz page ends the try (the answers given so far count)
  api.afterRender = v => { if (play && v !== 'quiz') { const p = play; play = null; stopTimer(); dbApi.update('quizAnswers', p.docId, { picks: p.picks, done: true, ms: p.ms + 60000 }).catch(() => {}); } };
  // the Chairman's app: today's and yesterday's rankings, this month's points, and the monthly champion when a month ends
  const rank = (list, c) => list.map(a => ({ ...a, score: scoreAnswer(a, c), ms: +a.ms || 9e9, n: (a.qids || []).length })).sort((a, b) => (b.score - a.score) || (a.ms - b.ms) || (L.toMs(a.at) - L.toMs(b.at)));
  const top = (list, k = 20) => list.slice(0, k).map(a => ({ name: a.childName || ctx.personById(a.personId)?.fullName || '', personId: a.personId, uid: a.uid, score: a.score, n: a.n }));
  const monthPoints = (list, c) => { const m = new Map(); for (const a of rank(list.filter(a => (a.month || '').length === 10), c)) { const x = m.get(a.personId) || { name: a.childName || '', personId: a.personId, uid: a.uid, points: 0, days: 0, ms: 0 }; x.points += a.score; x.days++; x.ms += a.ms; m.set(a.personId, x); } return [...m.values()].sort((a, b) => (b.points - a.points) || (a.ms - b.ms)); };
  api.quizJob = async () => {
    const c = cfg(); if (c.quizOn === false || !isAdmin()) return;
    const all = S.quizAll || [], pub = S.pubQuiz || {}, td = dayKey(), yd = yday(), ym = td.slice(0, 7), pm = prevMonth();
    const T = rank(all.filter(a => a.month === td), c), Yd = rank(all.filter(a => a.month === yd && a.done !== false || a.month === yd), c);
    const out = { ...pub, today: { day: td, players: T.length, top: top(T) }, yesterday: { day: yd, players: Yd.length, top: top(Yd) }, month: { ym, top: monthPoints(all.filter(a => (a.ym || String(a.month).slice(0, 7)) === ym), c).slice(0, 30).map(({ ms, ...x }) => x) } };
    // yesterday's top three are told once
    if (pub.yesterday?.day !== yd) top(Yd, 3).filter(w => w.score > 0).forEach((w, i) => X().notify?.(w.uid, `🏆 ${w.name}: ${['1st', '2nd', '3rd'][i]} in yesterday's quiz`, `${w.score} / ${w.n}. Mubarak! See the leaderboard.`, 'info', `qzd-${yd}-${w.personId}`));
    // a month has ended: the champion of the month
    let post = '';
    if (pub.last?.month !== pm) {
      const mp = monthPoints(all.filter(a => (a.ym || String(a.month).slice(0, 7)) === pm), c).filter(x => x.points > 0).slice(0, 3);
      if (mp.length || !pub.last) {
        out.last = { month: pm, players: mp.length, winners: mp.map(x => ({ name: x.name, personId: x.personId, uid: x.uid, score: x.points })) };
        const wins = new Map((pub.board || []).map(b => [b.personId, { ...b }]));
        if (mp[0]) { const b = wins.get(mp[0].personId) || { personId: mp[0].personId, name: mp[0].name, wins: 0 }; b.wins++; b.name = mp[0].name; wins.set(mp[0].personId, b); }
        out.board = [...wins.values()].sort((a, b) => b.wins - a.wins).slice(0, 30);
        mp.forEach((w, i) => X().notify?.(w.uid, `🏆 ${w.name}: ${['1st', '2nd', '3rd'][i]} in the quiz for ${monthName(pm)}`, `${w.points} points. Mubarak!`, 'info', `qzm-${pm}-${w.personId}`));
        if (mp.length) post = `🏆 Quiz of ${monthName(pm)}: ${mp.map((w, i) => ['🥇', '🥈', '🥉'][i] + ' ' + w.name).join('  ')}. Mubarak ho! A new quiz opens every day.`;
      }
    }
    const sig = JSON.stringify([out.today, out.yesterday, out.month, out.last, out.board]);
    if (sig === pub.sigQ) return;
    await dbApi.set('publicInfo', 'quiz', { ...out, sigQ: sig, updatedAt: now() });
    if (post) await dbApi.set('chat', ctx.newId('chat'), { uid: uid(), name: S.me.name, kind: 'text', text: post, createdAt: now(), ...(dbApi.expireIn ? { expireAt: dbApi.expireIn(7) } : {}) }).catch(() => {});
  };
  return api;
}
