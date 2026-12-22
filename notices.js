// v9.5: formal notices, issued by themselves (no manual step), like a bank's. Firm wording: the amount, the dates and what
// to do. The Chairman's app issues any notice that is due whenever it opens; each notice has a fixed id, so none is issued twice.
//  Dues ladder: a reminder 3 days before the due date, a first notice at 15 days overdue, a second at 30, a final notice
//  at 60 days (copied to the Chairman). Only the highest step reached is issued, so an old debt does not get three at once.
//  Also: a yearly notice for an outstanding family qarz (each January), a notice when a file is returned for documents,
//  and a notice when an emergency objection window opens.
// Collection notices/{id}: { no, uid, personId, kind, step, title, body, amount, date, at, read }
export function installNotices(ctx) {
  const { L, S, VIEWS, ACT, dbApi, now, esc, rs, num, fdate, isAdmin, uid, personById, openDialog, schedule, toast, friendly } = ctx;
  const X = ctx.X, api = {};
  const day = 864e5, iso = d => d.toISOString().slice(0, 10);
  const noOf = (id, d) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `FWF/N/${d.slice(0, 4)}/${d.slice(5, 7)}${d.slice(8, 10)}-${(h % 9000 + 1000)}`; };
  const has = id => (S.notices || []).some(n => n.id === id);
  const STEP = { r: 'Payment reminder', 1: 'First notice: contribution overdue', 2: 'Second notice: contribution overdue', f: 'Final notice: contribution overdue' };
  async function issue(id, d) {
    if (has(id) || api.sent.has(id)) return; api.sent.add(id);
    const date = iso(new Date()), n = { no: noOf(id, date), date, at: now(), read: false, ...d };
    try { await dbApi.set('notices', id, n); X().notify?.(d.uid, `📨 ${d.title}`, `${n.no}: ${d.body.slice(0, 160)}`, 'info', 'nt-' + id); if (d.step === 'f' && S.owner?.uid && S.owner.uid !== d.uid) X().notify?.(S.owner.uid, `📨 Copy: ${d.title}`, `${d.personName || ''}: ${rs(d.amount || 0)}. ${n.no}`, 'info', 'ntc-' + id); } catch (e) {}
  }
  api.sent = new Set();
  api.job = async () => {
    if (!isAdmin() || S.clearing || !S.notices) return;
    const c = ctx.cfg(), E = ctx.allEntries(), today = new Date(), ymNow = L.ymOf(today);
    // monthly contributions
    for (const p of S.persons || []) {
      if (!p.isMember || p.deathDate) continue;
      if (p.hardship?.until && p.hardship.until >= iso(today)) continue;   // the Chairman paused notices (job loss, illness)
      const to = ctx.fundOwnerUid(p); if (!to) continue;
      const d = L.personDues(c, p, E, today); if (!d.unpaid.length) continue;
      const m = d.unpaid[0].m, due = new Date(`${m}-${String(Math.min(28, +c.dueDay || 10)).padStart(2, '0')}T00:00:00`), late = Math.floor((today - due) / day);
      // after the final notice, a repeat every 30 days until the whole amount is cleared
      const rep = late >= 90 ? Math.floor((late - 60) / 30) + 1 : 0;
      const step = late >= 60 ? (rep > 1 ? 'f' + rep : 'f') : late >= 30 ? '2' : late >= 15 ? '1' : (late < 0 && late >= -3 && m === ymNow) ? 'r' : '';
      if (!step) continue;
      const amt = step === 'r' ? d.unpaid[0].rate : d.overdueAmt, months = step === 'r' ? 1 : d.overdue.length;
      const body = step === 'r'
        ? `The monthly contribution of ${rs(amt)} for ${p.fullName} for ${L.fmtMonth(m)} is due on ${fdate(iso(due))}. Please pay it under Pay before the due date.`
        : `The contribution for ${p.fullName} is overdue: ${months} month(s), ${rs(amt)} in total, unpaid since ${fdate(iso(due))}. Please pay the full amount under Pay without further delay.${step === 'f' ? ' This is the final notice. A copy has been sent to the Chairman. Unpaid dues affect the assistance you can receive from the fund.' : ' Unpaid dues affect the assistance you can receive from the fund.'}`;
      await issue(`dues_${p.id}_${m}_${step}`, { uid: to, personId: p.id, personName: p.fullName, kind: 'dues', step: step[0] === 'f' ? 'f' : step, rep: rep > 1 ? rep : 0, title: rep > 1 ? `${STEP.f} (repeat ${rep - 1})` : STEP[step[0] === 'f' ? 'f' : step], body, amount: amt });
    }
    // Trustees: the yearly Rs 1 lakh to the common fund (a reminder from October, a notice in December)
    if (today.getMonth() >= 9) { const Y = today.getFullYear();
      for (const u of (S.users || []).filter(u => u.status === 'approved' && (u.founder || u.title === 'council') && u.uid !== S.owner?.uid)) {
        const need = u.founder ? (+c.founderFee || 100000) : (+c.votingFee || 200000), role = u.founder ? 'Trustee' : 'Advisor';
        const gave = X().giftsThisYear?.(u.uid, E, Y) || 0; if (gave >= need) continue; const step = today.getMonth() === 11 ? 'n' : 'r';
        await issue(`trustee_${Y}_${u.uid}_${step}`, { uid: u.uid, personId: '', personName: u.name || '', kind: 'dues', step, title: step === 'n' ? `Notice: yearly ${role} contribution ${Y}` : `Reminder: yearly ${role} contribution ${Y}`, amount: need - gave,
          body: `Your yearly ${role} contribution to the common fund for ${Y} is ${rs(need)}. Given so far: ${rs(gave)}. Still to give by 31 December ${Y}: ${rs(need - gave)}. Please pay it under Pay as a gift to the common fund.` });
      } }
    // the yearly family report: everyone is told once in January
    if (today.getMonth() === 0) { const id = `yr-${today.getFullYear() - 1}`; if (!api.sent.has(id)) { api.sent.add(id); try { if (!(await dbApi.get('notifications', id).catch(() => null))) X().notify?.('all', `📊 The ${today.getFullYear() - 1} family report is ready`, 'See how the fund did last year: money in, people helped (no names), the Reserve and growth. Open Fund report.', 'info', id); } catch (e) {} } }
    // family qarz: a yearly statement notice each January
    if (today.getMonth() === 0) for (const x of X().famLoans?.() || []) {
      if (!(x.left > 0)) continue; const b = personById(x.borrower); if (!b) continue; const to = ctx.fundOwnerUid(b); if (!to) continue;
      await issue(`qarz_${today.getFullYear()}_${x.rid}_${x.borrower}_${x.lender}`, { uid: to, personId: b.id, personName: b.fullName, kind: 'qarz', step: 'y', title: 'Yearly notice: family qarz-e-hasna outstanding', amount: x.left,
        body: `${rs(x.left)} of the qarz-e-hasna taken from the personal fund of ${x.lenderName} for ${b.fullName} is still outstanding (given ${rs(x.lent)}, repaid ${rs(x.repaid)}). It must be repaid. Part payments can be made at any time under Pay.` });
    }
    // account health for the officials (Trustees and Advisors read it from here; members never see others')
    { const map = {}; for (const p of S.persons || []) { const h = api.health(p); if (h) map[p.id] = { s: h.score, c: h.color, n: p.fullName, r: h.why }; }
      const sig = JSON.stringify(map); if (sig !== api.lastHealth) { api.lastHealth = sig; try { await dbApi.set('publicInfo', 'health', { map, at: now() }); } catch (e) {} } }
    // the payment record goes on every open file of that member, for the officials (not for other members)
    for (const r of S.requests || []) {
      if (r.status !== 'pending' || r.outside || !r.personId) continue;
      const h = api.history(r); if ((r.payHistory?.n ?? -1) === h.n && (r.payHistory?.paid ?? -1) === h.paid && r.payHistory?.health?.s === h.health?.s) continue;
      try { await dbApi.update('requests', r.id, { payHistory: h }); } catch (e) {}
    }
    // a file returned for documents or details
    for (const r of S.requests || []) {
      if (r.status !== 'pending' || r.putUp?.action !== 'return' || !r.uid) continue;
      await issue(`docs_${r.id}_${r.round || 1}`, { uid: r.uid, personId: r.personId || '', personName: r.personName || '', kind: 'docs', step: 'd', title: 'Notice: documents or details needed', amount: 0,
        body: `Your withdrawal for ${r.personName || ''} has been returned. Required: ${String(r.putUp.note || 'the documents asked for').slice(0, 300)}. The file moves again once this is provided.` });
    }
    // an emergency objection window
    for (const x of S.famConsents || []) {
      if (!x.emergency || x.status !== 'asked' || !x.uid || !(x.deadline > Date.now())) continue;
      await issue(`obj_${x.id}`, { uid: x.uid, personId: x.pid, personName: x.childName, kind: 'objection', step: 'o', title: 'Notice: emergency use of your personal fund', amount: x.amount,
        body: `In an emergency for ${x.parentName}, up to ${rs(x.amount)} will be taken from your personal fund. If you object, you must do so in the app before ${new Date(x.deadline).toLocaleString()}.` });
    }
  };
  const donatedBy = p => { const u = ctx.fundOwnerUid(p), y = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10); return u ? ctx.allEntries().filter(e => !e.cancelled && e.type === 'donation' && e.uid === u && e.date >= y).reduce((a, e) => a + e.amount, 0) : 0; };
  api.health = p => L.accountHealth(ctx.cfg(), p, ctx.allEntries(), { donated: donatedBy(p), openNotice: (S.notices || []).some(n => n.personId === p.id && !n.read && (n.kind === 'dues' || n.kind === 'qarz')) });
  // the badge: a member sees their own people's; officials see everyone's (the Chairman works it out, others read it)
  api.healthOf = pid => { const p = personById(pid); if (isAdmin() && p) { const h = api.health(p); return h ? { s: h.score, c: h.color } : null; } const x = S.pubHealth?.map?.[pid]; if (x) return x; if (p && (ctx.fundPersons?.() || []).some(q => q.id === pid)) { const h = api.health(p); return h ? { s: h.score, c: h.color } : null; } return null; };
  const HL = { green: 'Good', yellow: 'Needs attention', red: 'Overdue' };
  api.badge = (pid, r) => { const h = (isAdmin() || S.pubHealth ? api.healthOf(pid) : null) || r?.payHistory?.health || api.healthOf(pid); if (!h) return ''; const why = h.r || (isAdmin() ? api.health(personById(pid) || {})?.why : null) || []; return `<span class="hbadge h-${h.c}" title="${esc(why.join(' · ') || 'Account health')}">● ${h.s}</span>${r && why.length ? `<span class="xs mute"> ${esc(why.join(' · '))}</span>` : ''}`; };
  api.healthCard = () => {
    const ps = (ctx.fundPersons?.() || []).filter(p => p.isMember && !p.deathDate); if (!ps.length) return '';
    return `<div class="card"><h3>Account health</h3>${ps.map(p => { const h = api.health(p); if (!h) return ''; return `<div class="li"><div class="t"><b>${esc(p.fullName)}</b><div class="mute xs">${esc(HL[h.color])}${p.hardship?.until >= new Date().toISOString().slice(0, 10) ? ' · <span>paused until</span> ' + esc(fdate(p.hardship.until)) : ''}</div></div><div class="a"><span class="hbadge h-${h.color} big">${h.score}</span></div></div>`; }).join('')}${ps.some(p => (api.health(p)?.score ?? 100) < 100) ? `<div class="row" style="margin-top:8px;align-items:center;justify-content:space-between"><span class="sm">Improve your score: give to the common fund.</span><button class="sm pri" data-act="payNew" data-kind="donation">Give now</button></div>` : ''}</div>`;
  };
  api.healthDesk = () => {
    if (!isAdmin() && !(S.me?.founder || S.me?.advisor || S.me?.voting)) return '';
    const rows = isAdmin() ? (S.persons || []).filter(p => p.isMember && !p.deathDate).map(p => { const h = api.health(p); return h && { n: p.fullName, s: h.score, c: h.color, r: h.why }; }).filter(Boolean) : Object.values(S.pubHealth?.map || {});
    if (!rows.length) return ''; const cnt = { green: 0, yellow: 0, red: 0 }; rows.forEach(r => cnt[r.c]++);
    return `<details class="card"><summary><b>Account health</b> · <span class="hbadge h-green">${cnt.green}</span> <span class="hbadge h-yellow">${cnt.yellow}</span> <span class="hbadge h-red">${cnt.red}</span></summary>
      ${rows.filter(r => r.c !== 'green').sort((a, b) => a.s - b.s).map(r => `<div class="li"><div class="t">${esc(r.n)}<div class="xs mute">${esc((r.r || r.why || []).join(' · '))}</div></div><div class="a"><span class="hbadge h-${r.c}">${r.s}</span></div></div>`).join('') || '<p class="sm mute">Everyone is in good health.</p>'}</details>`;
  };
  // notices sent about this person (or to the person who files), what was paid after each, and whether it was opened
  api.history = r => {
    const p = personById(r.personId), ids = new Set([r.personId]);
    const ns = (S.notices || []).filter(n => (n.kind === 'dues' || n.kind === 'qarz') && (ids.has(n.personId))).sort((a, b) => (a.date < b.date ? -1 : 1));
    const E = ctx.allEntries().filter(e => !e.cancelled && e.personId === r.personId && (e.type === 'monthly' || e.type === 'registration'));
    const famRep = ctx.allEntries().filter(e => !e.cancelled && e.type === 'famRepayIn' && e.forPersonId === r.personId);
    const rows = ns.map((n, i) => { const until = ns[i + 1]?.date || '9999', pays = (n.kind === 'qarz' ? famRep : E).filter(e => e.date >= n.date && e.date < until);
      return { no: n.no, date: n.date, title: n.title, amount: n.amount || 0, read: !!n.read, readAt: n.readAt ? L.toMs(n.readAt) : 0, paid: pays.reduce((a, e) => a + e.amount, 0), paidOn: pays[0]?.date || '' }; });
    const due = p ? L.personDues(ctx.cfg(), p, ctx.allEntries(), new Date()) : null;
    const hh = p ? api.health(p) : null;
    return { n: rows.length, paid: rows.reduce((a, x) => a + x.paid, 0), rows: rows.slice(-12), overdueNow: due ? due.overdueAmt : 0, monthsNow: due ? due.overdue.length : 0, ...(hh ? { health: { s: hh.score, c: hh.color, r: hh.why } } : {}), at: Date.now() };
  };
  api.historyHtml = r => {
    const h = r.payHistory; if (!h) return '';
    return `<details class="payhist"${h.overdueNow ? ' open' : ''}><summary>📨 <span>Payment record</span>: ${h.n} <span>notices</span>${h.overdueNow ? ` · <b class="bad">${rs(h.overdueNow)} <span>overdue now</span> (${h.monthsNow})</b>` : ' · <span class="ok">no dues now</span>'}</summary>
      ${h.rows.length ? `<div class="scroll"><table><tr><th>Notice</th><th>Date</th><th>Due</th><th>Opened</th><th>Paid after</th></tr>${h.rows.map(x => `<tr><td>${esc(x.title)}<div class="xs mute">${esc(x.no)}</div></td><td>${esc(fdate(x.date))}</td><td class="num">${num(x.amount)}</td><td>${x.read ? '✓' : '—'}</td><td class="num">${x.paid ? num(x.paid) + `<div class="xs mute">${esc(fdate(x.paidOn))}</div>` : '<span class="bad">0</span>'}</td></tr>`).join('')}</table></div>` : '<p class="xs mute" style="margin:4px 0">No notices were needed.</p>'}</details>`;
  };
  // the member: unread notices are shown once when the app opens, and on Home
  let shown = false;
  api.mine = () => (S.notices || []).filter(n => n.uid === uid()).sort((a, b) => L.toMs(b.at) - L.toMs(a.at));
  api.card = () => {
    const un = api.mine().filter(n => !n.read); if (!un.length) return '';
    return `<div class="card notice-c"><h3>📨 ${un.length} <span>${un.length > 1 ? 'notices' : 'notice'}</span></h3>${un.slice(0, 3).map(n => `<div class="li tap" data-act="noticeOpen" data-id="${esc(n.id)}" role="button" tabindex="0"><div class="t"><b>${esc(n.title)}</b><div class="mute xs">${esc(n.no)} · ${esc(fdate(n.date))}</div></div>${n.amount ? `<div class="a num bad">${num(n.amount)}</div>` : ''}</div>`).join('')}<a href="#notices" class="sm">All notices</a></div>`;
  };
  const noticeHtml = n => `<div class="dh"><h3>📨 ${esc(n.title)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    <div class="notice-doc"><div class="row" style="justify-content:space-between"><span class="sm"><b>Family Welfare Fund</b></span><span class="xs mute">${esc(n.no)}</span></div>
     <div class="kv sm" style="color:inherit;margin:10px 0"><span>Date</span><span>${esc(fdate(n.date))}</span>${n.personName ? `<span>Member</span><span>${esc(n.personName)}</span>` : ''}${n.amount ? `<span>Amount</span><span class="num"><b>${rs(n.amount)}</b></span>` : ''}</div>
     <p class="sm" style="margin:0">${esc(n.body)}</p></div>
    <div class="row" style="margin-top:12px">${n.kind === 'dues' || n.kind === 'qarz' ? `<button class="pri" data-act="payNew" data-kind="${n.kind === 'qarz' ? 'famRepay' : 'monthly'}"${n.kind === 'dues' ? ` data-p="${esc(n.personId)}"` : ''}>Pay now</button>` : ''}<button data-act="close">Close</button></div>`;
  ACT.noticeOpen = async t => { const n = (S.notices || []).find(x => x.id === t.dataset.id); if (!n) return; openDialog(noticeHtml(n)); if (!n.read && n.uid === uid()) try { await dbApi.update('notices', n.id, { read: true, readAt: now() }); } catch (e) {} };
  VIEWS.notices = () => {
    const admin = isAdmin(), list = admin ? (S.notices || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)) : api.mine();
    const kinds = { dues: 'Contribution', qarz: 'Family qarz', docs: 'Documents', objection: 'Emergency' };
    return `<div class="head"><h2>Notices</h2></div>${admin ? `<p class="mute sm" style="margin-top:0">${list.length} <span>notices issued by themselves</span> · ${list.filter(n => !n.read).length} <span>not opened yet</span></p>` : ''}
      <div class="card">${list.map(n => `<div class="li tap" data-act="noticeOpen" data-id="${esc(n.id)}" role="button" tabindex="0"><div class="t"><b>${esc(n.title)}</b> <span class="tag">${esc(kinds[n.kind] || '')}</span>${!n.read ? ' <span class="tag acc">New</span>' : ''}<div class="mute xs">${esc(n.no)} · ${esc(fdate(n.date))}${admin && n.personName ? ' · ' + esc(n.personName) : ''}</div></div>${n.amount ? `<div class="a num">${num(n.amount)}</div>` : ''}</div>`).join('') || '<p class="mute sm">No notices.</p>'}</div>`;
  };
  const afterRender = () => {
    if (shown || isAdmin() || !S.notices) return; const un = api.mine().filter(n => !n.read && n.kind !== 'docs');
    const top = un.find(n => n.step === 'f') || un.find(n => n.step === '2') || un[0]; if (!top) return;
    shown = true; setTimeout(() => { if (!document.querySelector('#dlg')?.open) ACT.noticeOpen({ dataset: { id: top.id } }); }, 900);
  };
  return { healthBadge: api.badge, healthCard: api.healthCard, healthDesk: api.healthDesk, payHistoryHtml: api.historyHtml, noticeCard: api.card, noticesOf: pid => (S.notices || []).filter(n => n.personId === pid), afterData: () => { api.job(); }, afterRender };
}
