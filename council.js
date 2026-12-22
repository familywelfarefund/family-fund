// The council: Trustees' room (gold) and the Council room (voting-right holders). A manager-style dashboard:
// decisions waiting for them with one-tap approve / decline, fund health, the 100-year target, the yearly limit,
// 12 months of money in and out, dues, families' funds, the full ledger, every request (read only) and their voting history.
// Large help requests are decided here: if every voter approves, the Chairman app records it by itself; the Chairman keeps a veto.
export function installCouncil(ctx) {
  const { L, S, VIEWS, AFTER, ACT, dbApi, now, $, $$, esc, rs, num, opt, fdate, fdt, toast, friendly, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, canVote, isCouncil, userName, personById, render, schedule } = ctx;
  const X = ctx.X, OCC = L.OCC, VT = L.VOTER_TITLE.en;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;

  /* ---------- data: live for the Chairman, the published council summary for Trustees and Advisors ---------- */
  const D = () => {
    if (isAdmin() || S.viewAs) return { entries: S.entries, requests: S.requests, persons: S.persons, households: S.households, users: S.users.filter(u => u.status === 'approved') };
    const ci = S.cInfo || {};
    return { entries: S.cEntries, requests: S.cRequests, persons: ci.persons || [], households: ci.households || [], users: ci.users || [] };
  };
  const nameOf = id => userName(id) || (D().users.find(u => u.uid === id)?.name) || '';

  /* ---------- votes on large help requests ---------- */
  const watching = {};
  api.watchReqVotes = () => {
    if (!(isAdmin() || isCouncil())) return;
    api.watchRemarks?.();
    const reqs = isAdmin() ? S.requests : S.cRequests;
    for (const r of reqs) {
      if (!r.vote || watching[r.id]) continue;
      if (r.vote.status !== 'open' && L.toMs(r.vote.openedAt) < Date.now() - 400 * 864e5) continue;
      watching[r.id] = dbApi.listenSub('requests', r.id, 'votes', d => { S.reqVotes[r.id] = d; tally(r.id); schedule(); }, () => {});
    }
  };
  // only the votes of the current round count (a vote given before the Chairman sent the file back is kept on the noting sheet)
  const votesOf = id => { const r = (S.requests || []).find(x => x.id === id) || (S.cRequests || []).find(x => x.id === id), t = L.toMs(r?.vote?.openedAt) || 0; return (S.reqVotes[id] || []).filter(v => !t || !v.at || (L.toMs(v.at) || 0) >= t - 2000); };
  api.councilWaiting = () => {
    try { const d = D(); const ov = d.requests.filter(r => r.status === 'pending' && r.vote && r.vote.status === 'open' && ((r.vote.voters || []).includes(uid()) || (!!S.me?.advisor && !canVote())) && !votesOf(r.id).some(v => v.uid === uid())).length;
      return ov + (X().putUpInbox?.() || []).length + S.polls.filter(p => p.status === 'open' && canVote() && !(S.votes[p.id] || []).some(v => v.uid === uid())).length; } catch (e) { return 0; }
  };
  api.voteTag = r => {
    const v = r.vote; if (!v) return '';
    const vs = votesOf(r.id), yes = vs.filter(x => x.choice === 'yes').length, no = vs.filter(x => x.choice === 'no').length, n = (v.voters || []).length;
    const lbl = { open: `Voting: ${yes} yes, ${no} no of ${n}`, decided: v.decided?.com > 0 ? `Voters decided ${rs(v.decided.com)} · waiting for the Chairman` : 'Voters said no · waiting for the Chairman', admin: 'Waiting for the Chairman', approved: 'Approved', overruled: 'Decided by the Chairman', vetoed: 'Declined by the Chairman', cancelled: 'Vote cancelled' }[v.status] || '';
    return lbl ? tag(lbl, v.status === 'approved' ? 'ok' : v.status === 'vetoed' ? 'bad' : 'acc') : '';
  };
  api.voteBox = r => {
    if (!r.vote) return '';
    const vs = votesOf(r.id), n = (r.vote.voters || []).length;
    const dec = r.vote.decided;
    return `<div class="vwin"><div class="row" style="justify-content:space-between"><b>🗳️ Voting window</b>${api.voteTag(r)}</div>
      <div class="xs mute"><span>Opened</span> <span class="dt">${esc(fdt(r.vote.openedAt))}</span> · 🤖 <span>System suggestion from the common fund</span> <b class="num">${rs(r.vote.com || 0)}</b></div>
      ${(r.vote.voters || []).map(u => { const v = vs.find(x => x.uid === u); return `<div class="vv"><span>${v ? (v.choice === 'yes' ? '✅' : '❌') : '⏳'}</span><div style="flex:1"><b>${esc(nameOf(u))}</b>${v ? ` · ${v.choice === 'yes' ? `<span>proposes</span> <b class="num">${rs(v.amount ?? r.vote.com)}</b>` : '<span>says no</span>'} · <span class="dt xs">${esc(fdt(v.at))}</span>${v.comment ? `<div class="sm vc" data-notr>“${esc(v.comment)}”</div>` : ''}` : ' · <span class="mute">not voted yet</span>'}</div></div>`; }).join('')}
      ${n ? '' : '<div class="xs bad">There are no voters.</div>'}
      ${vs.filter(v => v.choice === 'opinion').map(v => `<div class="vv adv"><span>💡</span><div style="flex:1"><b>${esc(nameOf(v.uid))}</b> · <span>${esc(L.ADVISOR_TITLE.en)}</span>${v.amount ? ` · <span>suggests</span> <b class="num">${rs(v.amount)}</b>` : ''} · <span class="dt xs">${esc(fdt(v.at))}</span>${v.comment ? `<div class="sm vc" data-notr>“${esc(v.comment)}”</div>` : ''}</div></div>`).join('')}
      ${dec ? `<div class="vdec">${dec.com > 0 ? `<span>Decided by the voters</span>: <b class="num">${rs(dec.com)}</b> <span>from the common fund</span>` : '<span>The voters did not agree to pay from the common fund.</span>'} <span class="xs mute">(${dec.yes} <span>yes</span>, ${dec.no} <span>no</span>)</span><div class="xs mute">Now with the Chairman for final approval.</div></div>` : ''}
      ${isAdmin() && r.vote.status === 'open' && vs.length ? '<button type="button" class="sm" data-act="closeVote" data-id="' + esc(r.id) + '">Close voting now and count the votes</button>' : ''}</div>`;
  };
  api.openVote = async (r, amounts, opt = {}) => {
    const voters = S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed)) && u.uid !== (S.owner?.uid || uid()) && !caseOf(r, u.uid)).map(u => u.uid);
    if (!voters.length) { if (!opt.quiet) toast('There are no voters. Decide yourself.'); return; }
    try {
      await dbApi.update('requests', r.id, { inVote: true, vote: { status: 'open', own: amounts.own || 0, fam: amounts.fam || 0, com: amounts.com || 0, skip: amounts.skip || [], voters, openedAt: now(), openedBy: uid() }, updatedAt: now() });
      for (const v of voters) X().notify?.(v, `Your vote is needed: ${OCC[r.occasion] || 'help'} for ${r.personName || ''}`, `Vote on ${rs(amounts.com)} from the common fund (total need ${rs(r.amountNeeded)}; the own withdrawal needs no vote). Open ${S.users.find(u => u.uid === v)?.founder ? 'the Trustees\' room' : 'the Council room'} to approve or decline.`, 'poll', `vote-${r.id}-${v}`);
      if (false) for (const a of S.users.filter(u => u.status === 'approved' && u.advisor && !voters.includes(u.uid) && !caseOf(r, u.uid)).map(u => u.uid)) X().notify?.(a, `Your opinion is welcome: ${OCC[r.occasion] || 'help'} for ${r.personName || ''}`, `The voters decide on ${rs(amounts.com)} from the common fund. As an ${L.ADVISOR_TITLE.en} you can give your opinion and a suggested amount in the Council room.`, 'poll', `op-${r.id}-${a}`);
      if (!opt.quiet) toast('Sent to the voters. Everyone was notified.');
    } catch (e) { toast(friendly(e)); }
  };
  // the Chairman app counts the votes. When everyone has voted (or the Chairman closes the window), the decided amount
  // is the middle (median) of the amounts the "yes" voters proposed, if most voters said yes; otherwise nothing from the
  // common fund. The decision then waits for the Chairman's final approval: nothing is paid by itself.
  const doing = new Set();
  const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2)) : 0; };
  async function decide(r, force) {
    const vs = votesOf(r.id), voters = r.vote.voters || [], mine = vs.filter(v => voters.includes(v.uid));
    const yes = mine.filter(v => v.choice === 'yes'), no = mine.filter(v => v.choice === 'no').length;
    if (!force && mine.length < voters.length) { if ((r.vote.yes || 0) !== yes.length || (r.vote.no || 0) !== no) dbApi.update('requests', r.id, { 'vote.yes': yes.length, 'vote.no': no, updatedAt: now() }).catch(() => {}); return; }
    const com = yes.length > no ? Math.round(median(yes.map(v => +(v.amount ?? r.vote.com) || 0)) / 100) * 100 : 0;
    await dbApi.update('requests', r.id, { 'vote.status': 'decided', 'vote.yes': yes.length, 'vote.no': no, 'vote.decided': { com, yes: yes.length, no, at: Date.now() }, updatedAt: now() });
    X().notify?.(S.owner?.uid || uid(), 'Voting finished: your approval is needed', `${r.personName}: ${com > 0 ? rs(com) + ' from the common fund decided by the voters' : 'the voters did not agree'} (${yes.length} yes, ${no} no). Open Support requests to approve or decline.`, 'request');
  }
  async function tally(id) {
    if (!isAdmin()) return;
    const r = S.requests.find(x => x.id === id); if (!r?.vote || r.status !== 'pending' || r.vote.status !== 'open' || doing.has(id)) return;
    doing.add(id); try { await decide(r, false); } catch (e) { console.error(e); } finally { doing.delete(id); }
  }
  ACT.closeVote = async t => {
    const r = S.requests.find(x => x.id === t.dataset.id); if (!r?.vote || r.vote.status !== 'open') return;
    if (!window.confirm('Close the voting window now and count the votes given so far?')) return;
    try { await decide(r, true); X().reviewRequest?.(r.id); } catch (e) { toast(friendly(e)); }
  };
  ACT.reqVote = async t => {
    const id = t.dataset.id, choice = t.dataset.c, r = D().requests.find(x => x.id === id);
    if (!r || r.vote?.status !== 'open') return toast('This decision is closed.');
    const amt = Math.max(0, Math.round(+($(`#va-${id}`)?.value ?? r.vote.com) || 0)), comment = ($(`#vc-${id}`)?.value || '').trim().slice(0, 500);
    if (choice === 'yes' && !(amt > 0)) return toast('Write the amount you agree to from the common fund.');
    if (choice !== 'no' && amt) { const bad = api.authCheck(r, amt); if (bad) return toast(bad); }
    if (choice === 'opinion') {
      if (!comment && !amt) return toast('Write your opinion or a suggested amount.');
      if (!window.confirm(`Your opinion on support for ${r.personName} goes to the voters and the Chairman. You cannot change it later.`)) return;
      try { await dbApi.setSub('requests', id, 'votes', uid(), { uid: uid(), name: S.me.name, choice: 'opinion', amount: amt, comment, at: now() }); toast('Your opinion is shared.'); } catch (e) { toast(friendly(e)); }
      return;
    }
    if (!window.confirm(choice === 'yes' ? `Your vote: yes, ${rs(amt)} from the common fund for ${r.personName}. You cannot change it later.` : `Your vote: no common fund support for ${r.personName}. You cannot change it later.`)) return;
    try { await dbApi.setSub('requests', id, 'votes', uid(), { uid: uid(), name: S.me.name, choice, amount: choice === 'yes' ? amt : 0, comment, at: now() }); toast('Your vote is recorded.'); } catch (e) { toast(friendly(e)); }
  };

  /* ---------- the dashboard ---------- */
  const CS = { tab: 'desk', q: '', year: String(new Date().getFullYear()) };
  function bars(months) {
    const mx = Math.max(1, ...months.map(m => Math.max(m.inn, m.out))), W = 600, H = 170, bw = W / months.length;
    return `<svg viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="Money in and out, last 12 months" style="width:100%;height:auto">${months.map((m, i) => { const hi = m.inn / mx * H, ho = m.out / mx * H, x = i * bw; return `<rect x="${x + bw * .14}" y="${H - hi}" width="${bw * .33}" height="${hi}" rx="3" fill="var(--ok)"><title>${L.fmtMonth(m.ym)} · Money in ${num(m.inn)}</title></rect><rect x="${x + bw * .5}" y="${H - ho}" width="${bw * .33}" height="${ho}" rx="3" fill="var(--bad)"><title>${L.fmtMonth(m.ym)} · Money out ${num(m.out)}</title></rect><text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${L.fmtMonth(m.ym).slice(0, 3)}</text>`; }).join('')}</svg>
     <div class="row xs"><span><i class="lg" style="background:var(--ok)"></i> Money in</span><span><i class="lg" style="background:var(--bad)"></i> Money out</span></div>`;
  }
  VIEWS.council = () => {
    const c = cfg(), d = D(), st = L.fundState(c, d.entries), founder = !!S.me?.founder || superAdmin(), adv = !founder && !canVote() && !!S.me?.advisor, title = superAdmin() ? 'Council room' : 'Fund overview';   // the tab's own name; the role shows under it
    const openVotes = d.requests.filter(r => r.status === 'pending' && r.vote && ['open', 'admin', 'decided'].includes(r.vote.status));
    const myTurn = openVotes.filter(r => r.vote.status === 'open' && ((r.vote.voters || []).includes(uid()) || adv) && !votesOf(r.id).some(v => v.uid === uid()));
    const polls = S.polls.filter(p => p.status === 'open'), pollTurn = polls.filter(p => canVote() && !(S.votes[p.id] || []).some(v => v.uid === uid()));
    const tabs = [['desk', 'Overview'], ['funds', 'Family funds'], ['ledger', 'Ledger'], ['report', 'Yearly report'], ['history', 'My votes']];   // files, votes and polls are worked on My Desk
    const head = `<div class="council ${founder ? 'gold' : 'ameen'}"><div class="crest" aria-hidden="true">${superAdmin() ? '🛡️' : founder ? '👑' : adv ? '💡' : '⚖️'}</div><div style="flex:1"><div class="xs" style="opacity:.85;letter-spacing:.08em;text-transform:uppercase">${esc(superAdmin() ? L.CHAIR_TITLE.en : founder ? L.TRUSTEE_TITLE.en : adv ? L.ADVISOR_TITLE.en : L.VOTER_TITLE.en)}</div><h2>${esc(title)}</h2>
      <div class="sm" style="opacity:.9">${superAdmin() ? 'Chairman: custodian of the fund. Final approval and veto on every support.' : founder ? 'You are a Trustee. You see the whole fund and vote on support from the common fund.' : adv ? `As an ${L.ADVISOR_TITLE.en} you see the whole fund and give your opinion on support requests.` : `As a ${VT} you guard the fund: you see everything and vote on support from the common fund.`}</div></div>
      <div class="ctr"><b class="num">${myTurn.length + pollTurn.length + (X().putUpInbox?.() || []).length}</b><span class="xs">waiting for you</span></div></div>
      <nav class="subnav" aria-label="Council">${tabs.map(([k, l]) => `<button data-act="cTab" data-t="${k}"${CS.tab === k ? ' aria-current="page" class="pri"' : ''}>${esc(l)}</button>`).join('')}</nav>`;
    const waitNote = !isAdmin() && !S.cInfo ? '<div class="banner">The family summary (people, dues, family funds) is prepared by the Chairman\'s app. It appears here after the Chairman opens the app.</div>' : '';
    return head + waitNote + (PANE[CS.tab] || PANE.desk)({ c, d, st, myTurn, openVotes, polls, pollTurn, adv });
  };
  ACT.cTab = t => { CS.tab = t.dataset.t; render(); };
  // the work of a file (in-tray, polls to vote on, all files): shown on My Desk, where the work is done
  api.workCards = () => {
    const tray = api.inTray(), inProg = api.filesInProgress(tray);
    const pollTurn = (S.polls || []).filter(p => p.status === 'open' && canVote() && !(S.votes[p.id] || []).some(v => v.uid === uid()));
    return `<div class="card office"><div class="head" style="margin-bottom:6px"><h3>📥 In-tray: files waiting for your action</h3><button data-act="newRequest">+ Offer support to a family member</button></div>
        ${tray.length ? `<div class="scroll"><table class="ftable"><tr><th>File no.</th><th>Subject</th><th>Received</th><th>Stage</th><th></th></tr>${tray.map(({ r, why }) => `<tr><td class="num">${esc(api.fileNo(r))}</td><td><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> ${esc(r.personName || '')}<div class="xs mute">${esc(why)}</div></td><td class="xs"><span class="dt">${esc(fdt(r.createdAt))}</span></td><td>${api.stagePill(r)}</td><td><button class="pri sm" data-act="openFile" data-id="${esc(r.id)}">Open file</button></td></tr>`).join('')}</table></div>` : '<p class="ok sm" style="margin:6px 0 0">Your in-tray is clear. JazakAllah.</p>'}
        ${pollTurn.map(p => `<div class="li"><div class="t"><b>${esc(p.question)}</b><div class="mute sm">Poll${p.closesOn ? ' · <span>closes</span> ' + esc(fdate(p.closesOn)) : ''}</div></div><div class="a">${p.options.map((o, i) => `<button ${i === 0 ? 'class="pri"' : ''} data-act="vote" data-id="${esc(p.id)}" data-i="${i}">${esc(o)}</button>`).join(' ')}</div></div>`).join('')}</div>
       ${true ? `<div class="card office"><div class="head" style="margin-bottom:6px"><h3>📂 All files</h3><div class="row" style="gap:4px">${[['open', 'Pending'], ['paid', 'Approved'], ['rejected', 'Declined'], ['all', 'All']].map(([f, l]) => `<button class="sm ${AF.f === f ? 'pri' : ''}" data-act="afFilter" data-f="${f}">${l}</button>`).join('')}</div></div>${api.stageCounts()}<p class="xs mute" style="margin:0 0 6px">Every family's request. Open a file to read the noting sheet and the system's reasons, and give your opinion; the Chairman gives the final decision.</p>${!inProg.length ? '<p class="mute sm">No files here.</p>' : ''}<div class="scroll"><table class="ftable"><tr><th>File no.</th><th>Subject</th><th>Stage</th><th></th></tr>${inProg.map(r => `<tr><td class="num">${esc(api.fileNo(r))}</td><td><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> ${esc(r.personName || '')}${ownCase(r) ? ' <span class="tag acc">Your own case</span>' : ''}</td><td>${api.stagePill(r)}</td><td>${ownCase(r) || api.canOpen(r) ? `<button class="sm" data-act="openFile" data-id="${esc(r.id)}">Open file</button>` : '<span class="xs mute">🔒 Not at your desk yet</span>'}</td></tr>`).join('')}</table></div></div>` : ''}`;
  };
  const PANE = {
    desk: ({ c, d, st, myTurn, openVotes, polls, pollTurn, adv }) => {
      const tg = X().targetFromPub?.() || null, m12 = L.last12(d.entries);
      const mem = d.persons.filter(p => p.isMember && !p.deathDate);
      const dues = isAdmin() ? mem.map(p => ({ p, o: L.personDues(c, p, d.entries).overdue.length })) : mem.map(p => ({ p, o: p.overdue || 0 }));
      const upto = dues.filter(x => !x.o).length, health = mem.length ? Math.round(upto / mem.length * 100) : 100;
      const fam = familyRows(d).sort((a, b) => b.commonYear - a.commonYear).slice(0, 5);
      return `
       <div class="kpis tiles">
        <div class="card"><span>Common fund</span><b class="num">${num(st.total)}</b><span class="xs">Reserve ${num(st.reserve)} · Help Pool ${num(st.pool)}</span></div>
        <div class="card"><span>Protected for death & medical</span><b class="num">${num(st.protectedAmt)}</b><span class="xs">${Math.round((c.protectPct || 0) * 100)}% <span>of the Help Pool</span></span></div>
        <div class="card"><span>Yearly limit used</span><b class="num">${st.capUsedPct}%</b><div class="bar"><i style="width:${st.capUsedPct}%;background:${st.capUsedPct > 85 ? 'var(--bad)' : 'var(--ok)'}"></i></div><span class="xs">${num(st.helped)} <span>of</span> ${num(st.yearCap)}</span></div>
        <div class="card"><span>Dues health</span><b class="num">${health}%</b><div class="bar"><i style="width:${health}%"></i></div><span class="xs">${upto} <span>of</span> ${mem.length} <span>members up to date</span></span></div>
        <div class="card"><span>Personal funds</span><b class="num">${num(st.personal)}</b><span class="xs">belongs to members</span></div>
        <div class="card"><span>Special & Qurbani funds</span><b class="num">${num(st.special)}</b><span class="xs">kept apart</span></div>
       </div>
       ${tg ? X().targetCard(tg) : ''}
       ${X().holdingsCard?.() || ''}
       <div class="card"><h3>Money in and out, last 12 months</h3>${bars(m12)}</div>
       <div class="grid">
        <div class="card"><h3>Top families this year</h3><p class="mute xs" style="margin:2px 0 6px">By what they gave to the common fund in ${new Date().getFullYear()}.</p>${fam.map((f, i) => `<div class="li"><div class="t"><b>${i + 1}. ${esc(f.name)}</b></div><div class="a num ok">${num(f.commonYear)}</div></div>`).join('') || '<p class="mute sm">No data yet.</p>'}</div>
        <div class="card"><h3>Help by occasion, ${new Date().getFullYear()}</h3>${Object.keys(OCC).map(k => { let n = 0, a = 0; for (const e of L.live(d.entries)) if (e.type === 'help' && e.occasion === k && String(e.date).startsWith(String(new Date().getFullYear()))) { n++; a += e.amount; } return `<div class="li"><div class="t">${OCC[k]}<div class="mute xs">${n} <span>cases</span></div></div><div class="a num">${num(a)}</div></div>`; }).join('')}</div>
        <div class="card"><h3>Overdue dues</h3>${dues.filter(x => x.o).sort((a, b) => b.o - a.o).slice(0, 8).map(x => `<div class="li"><div class="t">${esc(x.p.fullName)}</div><div class="a bad">${x.o} <span>month(s)</span></div></div>`).join('') || '<p class="ok sm">Everybody is up to date.</p>'}</div>
       </div>
       ${!isAdmin() && S.cInfo?.updatedAt ? `<p class="mute xs">Family summary updated <span class="dt">${esc(fdt(S.cInfo.updatedAt))}</span>. CNIC, phone, address and receipt pictures are seen only by the Chairman.</p>` : ''}`;
    },
    funds: ({ d }) => {
      const rows = familyRows(d).sort((a, b) => b.personal - a.personal);
      return `<div class="card"><input id="cQ" placeholder="Search a family or a name" value="${esc(CS.q)}" aria-label="Search"></div>${rows.filter(r => !CS.q || (r.name + ' ' + r.people.map(p => p.fullName).join(' ')).toLowerCase().includes(CS.q.toLowerCase())).map(r => `<div class="card"><div class="head" style="margin-bottom:4px"><h3>${esc(r.name)}</h3><b class="num">${num(r.personal)}</b></div><div class="mute xs"><span>to the common fund</span> ${num(r.commonGiven)} · <span>this year</span> ${num(r.commonYear)}</div>
        ${r.people.map(p => `<div class="li"><div class="t"><span class="row" style="gap:8px;flex-wrap:nowrap">${avatar({ personId: p.id, name: p.fullName }, 28)}<span>${esc(p.fullName)} <span class="mute xs">${esc(p.relation || '')}</span>${p.isMember ? '' : ' <span class="xs mute">· not a member</span>'}</span></span></div><div class="a num">${num(p.personal)}<div class="mute xs">${num(p.commonGiven)} <span>common</span></div></div></div>`).join('')}</div>`).join('') || '<div class="card"><p class="mute">The family summary will appear here after the Chairman opens the app.</p></div>'}`;
    },
    ledger: ({ d }) => {
      const q = CS.q.toLowerCase(), list = d.entries.filter(e => String(e.date).startsWith(CS.year) && (!q || [e.receiptNo, nameOf(e.uid), e.donorName, e.personName, e.note].join(' ').toLowerCase().includes(q))).slice().reverse();
      const years = [...new Set(d.entries.map(e => String(e.date).slice(0, 4)).concat(CS.year))].sort().reverse();
      return `<div class="card"><div class="fs"><select id="cYear" aria-label="Year">${years.map(y => opt(y, y, CS.year)).join('')}</select><input id="cQ" placeholder="Search name, receipt or note" value="${esc(CS.q)}" aria-label="Search"></div></div>
       <div class="card">${list.slice(0, 400).map(e => { const t = L.TYPES[e.type] || { label: e.type }; return `<div class="li"><div class="t"><b>${esc(t.label)}</b>${e.occasion ? tag(OCC[e.occasion] || '') : ''}${e.cancelled ? tag('Cancelled', 'bad') : ''}<div class="mute sm">${esc(fdate(e.date))} · ${esc(e.personName || nameOf(e.uid) || e.donorName || '')}${e.receiptNo ? ' · #' + esc(e.receiptNo) : ''}</div></div><div class="a num ${t.cash < 0 ? 'bad' : t.cash > 0 ? 'ok' : ''}">${t.cash < 0 ? '−' : t.cash > 0 ? '+' : ''}${num(e.amount)}</div></div>`; }).join('') || '<p class="mute">No entries.</p>'}</div>`;
    },
    requests: ({ d }) => `<div class="card">${d.requests.slice().sort((a, b) => L.toMs(b.createdAt) - L.toMs(a.createdAt)).map(r => `<div class="li"><div class="t"><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> ${esc(r.personName || '')}${r.outside ? tag('Outside the family', 'acc') : ''} ${tag(r.status, r.status === 'paid' ? 'ok' : r.status === 'rejected' ? 'bad' : 'acc')}${api.voteTag(r)}<div class="mute xs"><span class="dt">${esc(fdt(r.createdAt))}</span> · <span>by</span> ${esc(nameOf(r.uid))}${r.decidedAt ? ' · <span>decided</span> <span class="dt">' + esc(fdt(r.decidedAt)) + '</span>' : ''}</div>${r.details ? `<div class="xs">${esc(r.details.slice(0, 140))}</div>` : ''}</div><div class="a num">${num(r.amountNeeded)}${r.approvedAmount ? `<div class="ok xs">${num(r.approvedAmount)}</div>` : ''}</div></div>`).join('') || '<p class="mute">No withdrawals yet.</p>'}</div>`,
    report: ({ d }) => X().yearReportCard ? X().yearReportCard(+CS.year, d.entries, false) + `<div class="card"><select id="cYear" aria-label="Year">${[...new Set(d.entries.map(e => String(e.date).slice(0, 4)).concat(String(new Date().getFullYear())))].sort().reverse().map(y => opt(y, y, CS.year)).join('')}</select></div>` : '',
    history: ({ d }) => {
      const hv = d.requests.filter(r => votesOf(r.id).some(v => v.uid === uid())).map(r => ({ r, v: votesOf(r.id).find(v => v.uid === uid()) }));
      const pv = S.polls.map(p => ({ p, v: (S.votes[p.id] || []).find(v => v.uid === uid()) })).filter(x => x.v);
      const gave = X().giftsThisYear?.(uid(), isAdmin() ? S.entries : ctx.allEntries()) || 0, min = cfg().councilYearlyOn === false ? 0 : cfg().councilYearly;
      return `<div class="card"><h3>My yearly gift</h3><p class="sm">${rs(gave)} <span>given to the common fund this year</span>${min ? ` · <span>needed</span> ${rs(min)}` : ''}</p>${min && !superAdmin() ? `<div class="bar"><i style="width:${Math.min(100, gave / min * 100)}%"></i></div>` : ''}</div>
       <div class="card"><h3>My votes on help</h3>${hv.map(({ r, v }) => `<div class="li"><div class="t">${v.choice === 'yes' ? '✅' : '❌'} ${esc(OCC[r.occasion] || '')} <span>for</span> ${esc(r.personName || '')}<div class="mute xs"><span class="dt">${esc(fdt(v.at))}</span></div></div><div class="a">${api.voteTag(r)}</div></div>`).join('') || '<p class="mute sm">No votes yet.</p>'}</div>
       <div class="card"><h3>My votes in polls</h3>${pv.map(({ p, v }) => `<div class="li"><div class="t">${esc(p.question)}<div class="mute xs">${esc(p.options[v.choice] || '')} · <span class="dt">${esc(fdt(v.at))}</span></div></div></div>`).join('') || '<p class="mute sm">No votes yet.</p>'}</div>`;
    },
  };
  AFTER.council = () => {
    $('#cQ')?.addEventListener('input', e => { CS.q = e.target.value; clearTimeout(api._qt); api._qt = setTimeout(() => { render(); const el = $('#cQ'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 300); });
    $('#cYear')?.addEventListener('change', e => { CS.year = e.target.value; render(); });
  };
  function familyRows(d) {
    const live = isAdmin(), Y = new Date().getFullYear();
    if (live) return L.familyFunds(d.households, d.persons, d.entries, Y).map(r => ({ name: r.h.name, personal: r.personal, commonGiven: r.commonGiven, commonYear: r.commonYear, people: r.people.map(x => ({ ...x.p, personal: Math.round(x.t.personal), commonGiven: Math.round(x.t.commonGiven) })) }));
    return d.households.map(h => { const ps = d.persons.filter(p => p.householdId === h.id); const s = k => ps.reduce((a, p) => a + (p[k] || 0), 0); return { name: h.name, personal: s('personal'), commonGiven: s('commonGiven'), commonYear: s('commonYear'), people: ps }; });
  }
  /* ---------- the office: files, seals, the noting sheet and each officer's action panel ---------- */
  const watchingRm = {};
  function medianOf(a) { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2 / 500) * 500) : 0; }
  // conflict of interest: an official's own case, or their own household's, is treated like any member's: status only, no vote
  const caseOfFamily = (r, u) => !!u && ((r.uid === u && !r.raisedFor) || (!!r.householdId && (S.households || []).some(h => h.id === r.householdId && h.ownerUid === u)) || (!!r.personId && ctx.personById(r.personId)?.userUid === u));
  // v9.3: an official who put a case up, for themselves or for someone else, also has no say on it (status only)
  // v9.4: the Chairman's app also writes the family's accounts on each file (excl), since officials cannot see other households
  const caseOf = (r, u) => !!u && (r.uid === u || (r.excl || []).includes(u) || caseOfFamily(r, u));
  const ownCase = r => !superAdmin() && caseOf(r, uid());
  api.caseOf = caseOf; api.ownCase = ownCase;
  // v9.4: someone looking at their own case sees it like any member, with no system suggestion or other office details
  api.ownCaseDialog = r => ctx.openDialog(`<div class="dh"><h3>Your own case</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><p class="sm mute">This is your own or your family's case, or a case you put up, so you see it like any member: where it is now and who has it, and the final decision. You give no remarks or vote on it.</p>${X().memberStatus?.(r) || ''}`);
  // the system suggestion is office information: only officials at the review stages see it, never on their own case
  const seeSug = r => myAuth() !== 'member' && !ownCase(r);
  api.seeSug = r => seeSug(r);
  // the Chairman may approve his own and his family's cases; such files are always marked so that the Trustees see it
  api.isChairCase = r => { const ch = S.owner?.uid || (superAdmin() ? uid() : ''); return !!ch && caseOfFamily(r, ch); };
  api.isChairFamily = p => { const ch = S.owner?.uid || (superAdmin() ? uid() : ''); if (!ch || !p) return false; return p.userUid === ch || (S.households || []).some(h => h.id === p.householdId && h.ownerUid === ch); };
  api.watchRemarks = () => {
    if (!(isAdmin() || isCouncil())) return;
    const reqs = isAdmin() ? S.requests : S.cRequests;
    for (const r of reqs) {
      if (watchingRm[r.id] || r.outside || ownCase(r)) continue;
      if (r.status !== 'pending' && L.toMs(r.createdAt) < Date.now() - 400 * 864e5) continue;
      watchingRm[r.id] = dbApi.listenSub('requests', r.id, 'remarks', d => { S.reqRemarks[r.id] = d; schedule(); }, () => {});
      // the officials' part of the file (system reasons, earlier votes, the Chairman's full record): never readable by the member
      dbApi.listenSub('requests', r.id, 'desk', d => { (S.reqDesk = S.reqDesk || {})[r.id] = Object.fromEntries(d.map(x => [x.id, x])); schedule(); }, () => {});
    }
  };
  const remarksOf = id => (S.reqRemarks || {})[id] || [];
  api.fileNo = r => `FWF/${String(r.createdAt?.toDate ? r.createdAt.toDate().getFullYear() : new Date(L.toMs(r.createdAt) || Date.now()).getFullYear())}/${String(r.id).slice(-5).toUpperCase()}`;
  const myOffice = () => superAdmin() ? 'chair' : S.me?.founder ? 'trustee' : (S.me?.voting && !S.me?.lapsed) ? 'council' : S.me?.advisor ? 'advisor' : 'member';
  const OFF = { chair: ['🛡️', L.CHAIR_TITLE.en, 'Office of the Chairman'], trustee: ['👑', L.TRUSTEE_TITLE.en, 'Desk of a Trustee'], council: ['⚖️', L.VOTER_TITLE.en, 'Desk of an Advisor'], advisor: ['💡', L.ADVISOR_TITLE.en, 'Desk of an Advisor'], member: ['👤', 'Member', 'Member'] };
  api.seal = (k = myOffice()) => { const [ic, t] = OFF[k] || OFF.member; return `<div class="seal s-${k}" aria-hidden="true"><span class="si">${ic}</span><span class="sn">${esc(t)}</span><span class="sf">${esc(cfg().fundName)}</span></div>`; };
  api.stageOf = r => {
    if (r.status === 'paid') return 'approved'; if (r.status === 'rejected') return 'declined'; if (r.status === 'cancelled') return 'cancelled';
    if (r.putUp?.action === 'return') return 'returned';
    if (r.toChair && r.vote?.status !== 'open') return 'chair';   // v9.5: a desk's time ran out, so the file went to the Chairman
    if (!r.outside && L.caseTimeline(cfg(), r).urgent && r.vote?.status !== 'open') return r.verify?.status === 'ok' ? 'chair' : 'verify';   // v9.5 fast track: one verification, then the Chairman
    if (r.vote?.status === 'open') return 'vote';
    // v9.3: every case, the Chairman's own too, goes through the office; the Chairman can still decide at any stage
    if (!r.outside && r.verify?.status !== 'ok' && !r.putUp) return 'verify';   // v9.5: every case is verified first; only the Chairman can decide before that
    if (!r.outside && (!r.putUp || r.putUp.action === 'back')) return api.adviseOpen(r) ? 'advise' : 'recommend';
    return 'chair';
  };
  // who sits at each desk for this case (never the Chairman, never anyone with a conflict of interest)
  // the Chairman's app reads the members' records; everyone else reads the published directory
  const dirList = () => isAdmin() && (S.users || []).length ? S.users.filter(u => u.status === 'approved').map(u => ({ uid: u.uid, role: u.founder ? L.TRUSTEE_TITLE.en : (u.voting && !u.lapsed) ? L.VOTER_TITLE.en : u.advisor ? L.ADVISOR_TITLE.en : '' })) : (S.pubDir?.list || []);
  api.deskPeople = (r, role) => dirList().filter(u => u.role === role && u.uid !== (S.owner?.uid || '') && !caseOf(r, u.uid)).map(u => u.uid);
  api.advisorsOf = r => api.deskPeople(r, L.ADVISOR_TITLE.en);
  api.councilOf = r => api.deskPeople(r, L.VOTER_TITLE.en);
  // a round starts after verification, or when the Chairman sends the file back
  api.roundStart = r => r.putUp?.action === 'back' ? L.toMs(r.putUp.at) : (L.toMs(r.verify?.at) || L.toMs(r.createdAt));
  const givenBy = (r, uids, actions, extra) => { const t = api.roundStart(r) - 1000, rm = [...remarksOf(r.id), ...(extra || [])]; return uids.filter(u => rm.some(x => x.uid === u && actions.includes(x.action) && (L.toMs(x.at) || Date.now()) >= t)); };
  api.adviseDone = r => givenBy(r, api.advisorsOf(r), ['advise', 'comment', 'recommend', 'return']);
  api.councilDone = (r, extra) => givenBy(r, api.councilOf(r), ['recommend', 'return'], extra);
  api.adviseOpen = r => {
    return false;   // v9.5: one Advisor stage (remarks, an amount within their limit, and a vote); no separate remarks round
    if (r.putUp?.action === 'back') return false;   // sent back by the Chairman: straight to the Advisors
    const adv = api.advisorsOf(r); if (!adv.length) return false;
    if (api.adviseDone(r).length >= adv.length) return false;
    return Date.now() < api.roundStart(r) + (+L.caseTimeline(cfg(), r).days.advise || 0) * 864e5;
  };
  // the amount the Advisors advise: the middle of their amounts (or the system's, if none gave one)
  api.councilAmount = (r, extra) => { const t = api.roundStart(r) - 1000, ids = new Set(api.councilOf(r)); const a = [...remarksOf(r.id), ...(extra || [])].filter(x => ids.has(x.uid) && x.action === 'recommend' && (L.toMs(x.at) || Date.now()) >= t && +x.amount > 0).map(x => +x.amount); return a.length ? medianOf(a) : (r.suggested?.common || 0); };
  // my turn at the desk (for the counters)
  api.myDeskTurns = () => (isAdmin() ? [] : D().requests).filter(r => r.status === 'pending' && !r.outside && !ownCase(r) && ((api.stageOf(r) === 'advise' && api.advisorsOf(r).includes(uid()) && !api.adviseDone(r).includes(uid())) || (api.stageOf(r) === 'recommend' && api.councilOf(r).includes(uid()) && !api.councilDone(r).includes(uid()))));
  const STAGE = { verify: ['Verification', 'acc'], vofficer: ['Verification', 'acc'], advise: ['With the Advisors', 'acc'], recommend: ['With the Advisors', 'acc'], vote: ['With the Trustees and Advisors for the vote', 'acc'], chair: ['With the Chairman', 'warn'], returned: ['Returned to the member', ''], approved: ['Approved', 'ok'], declined: ['Declined', 'bad'], cancelled: ['Cancelled', ''] };
  api.stagePill = r => { const [t, k] = STAGE[api.stageOf(r)] || ['', '']; return `<span class="tag ${k}">${esc(t)}</span>`; };
  const official = () => !isAdmin() && isCouncil();
  const isVoterOn = r => (r.vote?.voters || []).includes(uid()) && !ownCase(r);
  const voted = r => votesOf(r.id).some(v => v.uid === uid());
  const AF = { f: 'open' };
  ACT.afFilter = t => { AF.f = t.dataset.f; ctx.render(); };
  // verification: an Advisor checks the case if one is available, else an Advisor, else a Trustee (never on their own case)
  const tierOf = u => u.role === 'Trustee' || u.role === L.TRUSTEE_TITLE.en ? 'trustee' : u.role === L.VOTER_TITLE.en ? 'council' : u.role === L.ADVISOR_TITLE.en ? 'advisor' : '';
  // Verification Officers (named by the Chairman) come first; then Advisor, Advisor, Trustee
  api.verifyTier = r => { const done = r.verify?.by || [], dir = (S.pubDir?.list || []).filter(u => u.uid !== (S.owner?.uid || '') && !caseOf(r, u.uid) && !done.includes(u.uid)); if (dir.some(u => u.verifier)) return 'officer'; for (const t of ['advisor', 'council', 'trustee']) if (dir.some(u => tierOf(u) === t)) return t; return 'trustee'; };
  const myTier = t => S.me?.verifier && t === 'officer' ? 'officer' : S.me?.founder ? 'trustee' : canVote() ? 'council' : S.me?.advisor ? 'advisor' : '';
  // v9.3: on the case file the Trustees see the phone of the person the case is for, and of whoever put it up
  const trusteeContact = r => { if (!S.me?.founder || isAdmin()) return ''; const L2 = S.contacts?.list || [];
    const tel = n => n ? `<a href="tel:${esc(n.replace(/[^0-9+]/g, ''))}">${esc(n)}</a>` : '<span>No phone</span>';
    const p = L2.find(c => c.id === r.personId) || L2.find(c => c.hid && c.hid === r.householdId && c.relation === 'Head'), by = L2.find(c => c.uid && c.uid === r.uid);
    if (!p && !by) return '';
    return `<div class="note sm">📞 ${p ? `<b data-notr>${esc(p.name)}</b> ${tel(p.phone)}${p.address || p.city ? ` · 🏠 <span data-notr>${esc([p.address, p.city].filter(Boolean).join(', '))}</span>` : ''}` : ''}${by && (!p || by.id !== p.id) ? `${p ? '<br>' : ''}<span>Put up by</span> <b data-notr>${esc(by.name)}</b> ${tel(by.phone)}` : ''}</div>`; };
  api.canVerify = r => (official() || !!S.me?.verifier) && !ownCase(r) && (myTier(api.verifyTier(r)) === api.verifyTier(r) || !!r.escalate?.verify) && !((r.verify?.by || []).includes(uid()));
  api.docsOf = id => (S.caseDocs || []).filter(d => d.rid === id).sort((a, b) => L.toMs(a.at) - L.toMs(b.at));
  api.docsHtml = r => { const ds = api.docsOf(r.id); return `<div class="docs"><b class="sm">📎 <span>Documents</span> (${ds.length})</b>${ds.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${ds.map(d => `<a href="#" data-act="docView" data-id="${esc(d.id)}" class="doc"><img src="${esc(d.img)}" alt="${esc(d.name || 'Document')}" style="width:72px;height:72px;object-fit:cover;border-radius:8px"></a>`).join('')}</div>` : '<p class="xs mute" style="margin:2px 0 0">No documents yet.</p>'}</div>`; };
  ACT.docView = (t, ev) => { ev?.preventDefault(); const d = (S.caseDocs || []).find(x => x.id === t.dataset.id); if (!d) return; if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(String(d.img || ''))) return toast('This picture cannot be shown.'); const w = window.open(''); if (w) { w.document.title = String(d.name || 'Document'); const im = w.document.createElement('img'); im.src = d.img; im.style.maxWidth = '100%'; w.document.body.appendChild(im); } };
  api.inTray = () => {
    const d = D(), out = [];
    for (const r of d.requests.filter(x => x.status === 'pending' && !x.outside && !ownCase(x))) {
      const st = api.stageOf(r);
      if (isAdmin()) { if (st === 'chair') out.push({ r, why: r.vote?.status === 'decided' ? 'The voters have decided: your final decision is needed' : 'Waiting for your final decision' }); else if (st === 'advise') out.push({ r, why: 'With the Advisors (you can decide directly)', low: true }); else if (st === 'recommend') out.push({ r, why: 'With the Advisors (you can decide directly)' }); else if (st === 'verify') out.push({ r, why: 'Being verified (in an emergency you can approve directly)', low: true }); else if (st === 'vote') out.push({ r, why: 'With the voters (you can decide now)', low: true }); continue; }
      if (!official()) continue;
      if (st === 'verify' && api.canVerify(r)) out.push({ r, why: r.verify?.status === 'docs' ? 'Documents asked: check them when they come' : r.verify?.status === 'partial' ? 'One officer verified: the second verification is needed' : 'Verify the case: documents and amount' });
      else if (st === 'advise' && api.advisorsOf(r).includes(uid()) && !api.adviseDone(r).includes(uid())) out.push({ r, why: 'Your remarks are needed (Advisors)' });
      else if (st === 'recommend' && api.councilOf(r).includes(uid()) && !api.councilDone(r).includes(uid())) out.push({ r, why: r.putUp?.action === 'back' ? 'Sent back by the Chairman: your advice and amount again' : 'Your advice and amount are needed' });
      else if (st === 'vote' && isVoterOn(r) && !voted(r)) out.push({ r, why: 'Your vote is needed' });
    }
    return out.sort((a, b) => L.toMs(a.r.createdAt) - L.toMs(b.r.createdAt));
  };
  // v9.5: how many files are at each desk, at a glance; a tap shows those files
  api.stageCounts = () => {
    const rs_ = D().requests.filter(r => !r.outside || S.me?.founder), pend = rs_.filter(r => r.status === 'pending'), n = st => pend.filter(r => api.stageOf(r) === st).length;
    const chips = [['st:verify', '🔎', 'In verification', n('verify')], ['st:recommend', '🗂️', 'With the Advisors', n('recommend') + n('advise')], ['st:vote', '🗳️', 'With the Trustees (vote)', n('vote')], ['st:chair', '🛡️', 'With the Chairman', n('chair')], ['st:returned', '↩️', 'Sent back to the member', n('returned')], ['paid', '✅', 'Approved', rs_.filter(r => r.status === 'paid').length], ['rejected', '❌', 'Declined', rs_.filter(r => r.status === 'rejected').length]];
    return `<div class="stcounts">${chips.map(([f, ic, l, c]) => `<button type="button" class="stc ${AF.f === f ? 'on' : ''}" data-act="afFilter" data-f="${f}"><span aria-hidden="true">${ic}</span><b class="num">${c}</b><small>${esc(l)}</small></button>`).join('')}</div>`;
  };
  api.fileFilter = r => AF.f === 'all' || (AF.f === 'open' ? r.status === 'pending' : AF.f === 'paid' ? r.status === 'paid' : AF.f === 'rejected' ? r.status === 'rejected' : AF.f.startsWith('st:') ? (r.status === 'pending' && api.stageOf(r) === AF.f.slice(3)) : r.status !== 'pending');
  api.folderBar = () => `<div class="row" style="gap:4px;margin-bottom:6px">${[['open', 'Pending'], ['paid', 'Approved'], ['rejected', 'Declined'], ['all', 'All']].map(([f, l]) => `<button class="sm ${AF.f === f ? 'pri' : ''}" data-act="afFilter" data-f="${f}">${l}</button>`).join('')}</div>${api.stageCounts()}`;
  api.filesInProgress = tray => { const ids = new Set((tray || []).map(x => x.r.id)); return D().requests.filter(r => (!r.outside || S.me?.founder) && !ids.has(r.id) && (AF.f === 'all' || (AF.f === 'open' ? r.status === 'pending' : AF.f === 'paid' ? r.status === 'paid' : AF.f === 'rejected' ? r.status === 'rejected' : AF.f.startsWith('st:') ? (r.status === 'pending' && api.stageOf(r) === AF.f.slice(3)) : r.status !== 'pending'))).sort((a, b) => L.toMs(b.createdAt) - L.toMs(a.createdAt)).slice(0, 60); };
  const ACTN = { verified: 'Verified', docs: 'Documents asked', request: 'Request submitted', raised: 'Support raised', recommend: 'Recommended and put up', return: 'Returned with remarks', comment: 'Remarks', back: 'Sent back for review', approve: 'Approved', decline: 'Declined', yes: 'Voted yes', no: 'Voted no', opinion: 'Opinion', decided: 'Voting closed' };
  api.notingSheet = r => {
    const rows = [], title = u => { const x = (S.pubDir?.list || []).find(y => y.uid === u)?.role; return x || ''; };
    rows.push({ at: L.toMs(r.createdAt), name: r.raisedFor ? (r.raisedByName || nameOf(r.uid)) : (nameOf(r.uid) || ''), title: title(r.uid), a: r.raisedFor ? 'raised' : 'request', note: r.details || '', amount: r.amountNeeded });
    const rm = remarksOf(r.id);
    if (r.putUp && !rm.some(x => x.uid === r.putUp.by && ['recommend', 'return'].includes(x.action))) rows.push({ at: L.toMs(r.putUp.at), name: r.putUp.name || nameOf(r.putUp.by), nameX: r.putUp.name, title: r.putUp.title, a: r.putUp.action === 'return' ? 'return' : r.putUp.action === 'back' ? 'back' : 'recommend', note: r.putUp.note, amount: r.putUp.amount });
    for (const x of rm) rows.push({ at: L.toMs(x.at), name: x.name, title: x.title, a: x.action, note: x.note, amount: x.amount });
    for (const v of [...(r.pastVotes || []), ...((S.reqDesk || {})[r.id]?.past?.votes || []), ...votesOf(r.id)]) rows.push({ at: L.toMs(v.at), name: v.name || nameOf(v.uid), title: title(v.uid), a: v.choice, note: v.comment || '', amount: v.choice === 'no' ? 0 : v.amount });
    if (r.vote?.decided) rows.push({ at: +r.vote.decided.at || 0, name: 'System', title: '', a: 'decided', note: `${r.vote.decided.yes} yes, ${r.vote.decided.no} no`, amount: r.vote.decided.com });
    if (!rm.some(x => ['approve', 'decline'].includes(x.action))) {
      if (r.status === 'paid') rows.push({ at: L.toMs(r.decidedAt || r.updatedAt), name: nameOf(r.decidedBy) || L.CHAIR_TITLE.en, title: L.CHAIR_TITLE.en, a: 'approve', note: (S.reqDesk || {})[r.id]?.chair?.note || r.chairDecision?.note || r.adminNote || '', amount: r.approvedAmount });
      if (r.status === 'rejected') rows.push({ at: L.toMs(r.decidedAt), name: nameOf(r.decidedBy) || L.CHAIR_TITLE.en, title: L.CHAIR_TITLE.en, a: 'decline', note: r.adminNote || '', amount: 0 });
    }
    rows.sort((a, b) => a.at - b.at);
    return `<div class="noting"><div class="nh">📝 <span>Noting sheet</span> <span class="xs mute">· <span>every remark and recommendation, in order</span></span></div>
      <div class="scroll"><table class="ftable nt"><tr><th>No.</th><th>Date</th><th>Officer</th><th>Action</th><th>Remarks</th><th>Amount</th></tr>${rows.map((x, i) => `<tr class="a-${x.a}"><td class="num">${i + 1}</td><td class="xs"><span class="dt">${esc(x.at ? fdt(x.at) : '')}</span></td><td><b data-notr>${esc(x.name || '')}</b>${x.title ? `<div class="xs mute">${esc(x.title)}</div>` : ''}</td><td><span class="act">${esc(ACTN[x.a] || x.a)}</span></td><td class="sm" data-notr>${esc(x.note || '')}</td><td class="num">${x.amount ? rs(x.amount) : ''}</td></tr>`).join('')}</table></div></div>`;
  };
  // each rank's authority over the common-fund amount on a file (the Chairman has no limit)
  const myAuth = () => superAdmin() ? 'chair' : S.me?.founder || isAdmin() ? 'trustee' : canVote() ? 'council' : S.me?.advisor ? 'advisor' : 'member';
  const AUTH_NAME = { chair: L.CHAIR_TITLE.en, trustee: L.TRUSTEE_TITLE.en, council: L.VOTER_TITLE.en, advisor: L.ADVISOR_TITLE.en };
  const baseOf = r => +(r.vote?.com ?? r.suggested?.common ?? 0) || 0;
  api.authRange = r => L.authorityRange(cfg(), myAuth(), baseOf(r));
  api.authCheck = (r, amount) => { const a = api.authRange(r); if (a.unlimited || !amount || !(r.suggested || r.vote)) return ''; return amount < a.min || amount > a.max ? `As ${AUTH_NAME[myAuth()] || 'an official'} you can set between ${rs(a.min)} and ${rs(a.max)} (${a.pct}% either side of the system's ${rs(baseOf(r))}). For more, write your remarks: the Chairman can decide any amount.` : ''; };
  const authLine = r => { const k = myAuth(); if (k === 'member' || !(r.suggested || r.vote)) return ''; const a = api.authRange(r); return `<div class="auth xs">🔑 <b>Your authority</b>: ${a.unlimited ? '<span>as Chairman you can approve any amount.</span>' : `<span>as</span> ${esc(AUTH_NAME[k])} <span>you can raise or lower the common-fund amount by up to</span> ${a.pct}%: ${rs(a.min)} – ${rs(a.max)}.`}</div>`; };
  // v9.5: a warning and advice as soon as an amount comes near or goes past the person's limit, a head or the case cap
  api.limitHint = (r, amount) => {
    const c = cfg(), k = myAuth(), base = baseOf(r), out = []; if (!(amount > 0) || k === 'member') return out;
    if (base > 0) { const a = L.authorityRange(c, k, base), nm = AUTH_NAME[k] || 'an official';
      if (amount < a.min || amount > a.max) out.push(['bad', `Outside your limit. As ${nm} you can set ${rs(a.min)} to ${rs(a.max)} (${a.pct}% either side of ${rs(base)}). Advice: stay within it${k === 'chair' ? '' : ' and write in your remarks why more is needed; the Chairman can raise it within his limit'}.`]);
      else if (amount > base + (a.max - base) * 0.8 || amount < base - (base - a.min) * 0.8) out.push(['warn', `Close to your limit (${rs(a.min)} to ${rs(a.max)}).`]);
      else out.push(['ok', `Within your limit (${rs(a.min)} to ${rs(a.max)}).`]); }
    const ents = isAdmin() ? S.entries : (S.cEntries || []);
    if (ents.length) { const st = L.fundState(c, ents), hm = L.headMsg(c, ents, st, r.occasion, r.outside, amount), cc = L.caseCeiling(c, st), left = L.headLeft(c, ents, st, r.occasion, r.outside);
      if (hm) out.push(['bad', hm]); else if (left > 0 && amount > left * 0.8) out.push(['warn', `This would use most of what this head has left this year (${rs(left)}). The next case of this kind may get less.`]);
      if (amount > cc) out.push(['bad', `No single case can take more than ${rs(cc)} (${Math.round((c.caseMaxPct ?? 0.2) * 100)}% of the Help Pool), so the fund can still meet the next emergency.`]); }
    return out;
  };
  document.addEventListener('input', e => {
    const t = e.target; if (!(t instanceof HTMLInputElement) || t.type !== 'number') return;
    let rid = /^(va|pa)-(.+)$/.exec(t.id || '')?.[2] || '';
    if (!rid && ['rvAmt', 'fAmt', 'fVAmt'].includes(t.id)) rid = t.closest('form, .dlg, #dlgBody, .card, dialog')?.querySelector('[data-r], [data-id]')?.dataset.r || t.closest('form, .dlg, #dlgBody, .card, dialog')?.querySelector('[data-r], [data-id]')?.dataset.id || '';
    if (!rid) return; const r = (D().requests || []).find(x => x.id === rid) || (S.requests || []).find(x => x.id === rid); if (!r) return;
    let box = document.getElementById('lim-' + t.id); if (!box) { box = document.createElement('div'); box.id = 'lim-' + t.id; box.className = 'limhint xs'; (t.closest('.field, label, div') || t).insertAdjacentElement('afterend', box); }
    box.innerHTML = api.limitHint(r, Math.round(+t.value || 0)).map(([k, m]) => `<div class="${k === 'bad' ? 'bad' : k === 'warn' ? 'warn' : 'ok'}">${k === 'bad' ? '⛔' : k === 'warn' ? '⚠️' : '✅'} ${esc(m)}</div>`).join('');
  });
  // the system's suggestion with its reasons, in plain words
  api.reasonBox = r => { const sg = r.suggested; if (!sg) return ''; const why = (S.reqDesk || {})[r.id]?.reasons?.why || sg.why || []; return `<details class="sugg" ${why.length ? 'open' : ''}><summary><b>🤖 System suggestion: ${rs(sg.common)} from the common fund</b></summary>${why.length ? `<ol class="sm" style="margin:6px 0 0;padding-inline-start:20px">${why.map(w => `<li>${esc(w)}</li>`).join('')}</ol>` : '<p class="xs mute">The reasons appear after the Chairman\'s app has checked this file.</p>'}<p class="xs mute" style="margin:6px 0 0">This is advice. Officials give their opinion within their authority; the Chairman decides.</p></details>`; };
  // v9.4: the fund's yearly rule in plain words, with this year's numbers (shown when officials vote or decide)
  api.ruleText = fh => `This year the fund can spend ${rs(fh.limit)}: ${Math.round(fh.ip * 100)}% of the ${rs(fh.income)} that came in this year, plus ${Math.round(fh.sp * 100)}% of the ${rs(fh.start)} saved before${fh.carry ? `, plus ${rs(fh.carry)} left over from last year` : ''}. It is shared by the heads (marriage, medical, others). The Reserve, now ${fh.reserveShare}% of the fund, is never spent. Of what is left unspent at the year's end, ${Math.round((fh.rp ?? 0.6) * 100)}% goes into the Reserve and ${Math.round((fh.cp ?? 0.4) * 100)}% is added to next year's limit. This is so the fund can help every year and keeps growing for the next emergency.`;
  // v9.4: the fund's heads this year (Reserve, marriage, medical, others), for the officials and the Chairman only
  api.headsCard = () => {
    if (!(isAdmin() || isCouncil() || S.me?.advisor || S.me?.verifier)) return '';
    const c = cfg(), ents = isAdmin() ? S.entries : (S.cEntries || []); if (!ents.length) return '';
    const st = L.fundState(c, ents), fh = L.fundHeads(c, ents, st);
    const row = h => { const pct = h.allow ? Math.min(100, Math.round(h.left / h.allow * 100)) : 0, low = h.allow && h.left < h.allow * 0.2;
      return `<div class="hd-row"><div class="hd-t"><b>${esc(h.name.split(' (')[0])}</b> <span class="xs mute">${Math.round(h.pct * 100)}%</span></div><div class="bar"><i style="width:${pct}%"${low ? ' class="lowb"' : ''}></i></div><div class="hd-n"><b class="num ${low ? 'bad' : ''}">${rs(h.left)}</b> <span class="xs mute">of ${rs(h.allow)}</span></div></div>`; };
    if (fh.collecting) return `<div class="card heads"><h3 style="margin:0 0 6px">Fund heads ${fh.Y}: collection year</h3><div class="hd-row res"><div class="hd-t"><b>Reserve</b> <span class="xs mute">never spent</span></div><div></div><div class="hd-n"><b class="num">${rs(fh.reserve)}</b></div></div><div class="hd-row"><div class="hd-t"><b>Help Pool</b> <span class="xs mute">death help only</span></div><div></div><div class="hd-n"><b class="num">${rs(fh.pool)}</b></div></div><p class="sm keep" style="margin:8px 0 0">${esc(L.collectMsg(c))} The yearly limit and the heads (marriage, medical, others) start then. A death case still cannot take more than ${rs(L.caseCeiling(c, st))}.</p></div>`;
    return `<div class="card heads"><div class="row" style="justify-content:space-between;align-items:baseline"><h3 style="margin:0">Fund heads ${fh.Y}</h3><span class="xs mute">Money available now</span></div>
      <div class="hd-row res"><div class="hd-t"><b>Reserve</b> <span class="xs mute">never spent</span></div><div></div><div class="hd-n"><b class="num">${rs(fh.reserve)}</b></div></div>
      ${fh.heads.map(row).join('')}<p class="sm keep" style="margin:8px 0 0">${esc(api.ruleText(fh))}</p>${st.rolled ? `<p class="xs mute" style="margin:6px 0 0">${rs(st.rolled)} <span>of past years' unspent money has moved to the Reserve.</span></p>` : ''}</div>`;
  };
  // v9.4: the fund's risk check for this case, for the officials and the Chairman only (never members).
  // The fund has two aims: help the family now, and keep growing for the next emergency.
  api.riskBox = (r, amt) => {
    if (r.status !== 'pending' || r.outside && !isAdmin()) return '';
    const c = cfg(), ents = isAdmin() ? S.entries : (S.cEntries || []), st = L.fundState(c, ents);
    const members = (S.persons || []).filter(p => p.isMember && !p.deathDate).length || +S.pubTiers?.members || 0;
    amt = Math.round(+(amt ?? r.vote?.decided?.com ?? (+r.putUp?.amount > 0 ? r.putUp.amount : null) ?? r.vote?.com ?? r.suggested?.common ?? r.amountNeeded ?? 0) || 0);
    if (!(amt > 0)) return '';
    const fhs = L.fundHeads(c, ents, st), k = L.caseRisk(c, st, ents, members, amt), hd = fhs.heads.find(h => h.k === L.headOf(r.occasion, r.outside));
    if (hd && amt > hd.left) { k.warn.unshift(`More than the ${hd.name.split(' (')[0].toLowerCase()} head holds this year (${rs(hd.left)} left).`); k.level = 'red'; }
    const col = { red: 'bad', amber: 'warn', green: 'ok' }[k.level];
    const head = { red: '🔴 High risk for the fund', amber: '🟠 Take care', green: '🟢 Safe for the fund' }[k.level];
    return `<details class="risk ${col}" open><summary><b>${head}</b> <span class="xs mute">· <span>common fund</span> ${rs(amt)} <span>on this case</span></span></summary>
      <div class="kv sm" style="color:inherit;margin-top:6px">${hd ? `<span>${esc(hd.name.split(' (')[0])} head left this year</span><span class="num">${rs(hd.left)}</span>` : ''}<span>Help Pool now</span><span class="num">${rs(k.pool)}</span><span>After this case</span><span class="num">${rs(k.after)}</span>
      <span>Share of the Help Pool</span><span>${k.share}%</span><span>Most for one case</span><span class="num">${rs(k.ceiling)}</span>
      <span>Reserve (never spent)</span><span class="num">${rs(k.reserve)}</span><span>Members</span><span>${k.members}</span>
      <span>Cases expected in a year</span><span>${k.expected}</span><span>Typical case</span><span class="num">${rs(k.typical)}</span><span>Typical cases still covered after this</span><span>${k.coverAfter}</span></div>
      ${k.warn.length ? `<ul class="sm" style="margin:6px 0 0;padding-inline-start:20px">${k.warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      <p class="sm keep" style="margin:8px 0 0"><b>Fund rule.</b> ${esc(api.ruleText(fhs))}</p></details>`;
  };
  // each stage's deadline, from the nature of the case
  const SK = { verify: 'verify', advise: 'advise', recommend: 'review', vote: 'vote', chair: 'chair' };
  api.stageDue = r => {
    const st = api.stageOf(r), k = SK[st]; if (!k || r.status !== 'pending') return null;
    const t = L.caseTimeline(cfg(), r), start = k === 'verify' ? Math.max(L.toMs(r.createdAt) || 0, L.toMs(r.restartAt) || 0, L.toMs(r.resentAt) || 0) : k === 'advise' ? api.roundStart(r) : k === 'review' ? (r.putUp?.action === 'back' || !api.advisorsOf(r).length ? api.roundStart(r) : Math.min(api.roundStart(r) + (+t.days.advise || 0) * 864e5, Math.max(api.roundStart(r), ...remarksOf(r.id).filter(x => api.advisorsOf(r).includes(x.uid)).map(x => L.toMs(x.at) || 0)))) : k === 'vote' ? L.toMs(r.vote?.openedAt) : (r.vote?.decided?.at || L.toMs(r.putUp?.at) || L.toMs(r.verify?.at) || L.toMs(r.createdAt));
    const due = (start || Date.now()) + (+t.days[k] || 0) * 864e5;
    return { k, st, due, over: Date.now() > due, t };
  };
  const dueLine = r => { const d = api.stageDue(r); if (!d) return ''; return `<div class="xs ${d.over ? 'bad' : 'mute'}">${d.t.urgent ? '⚡' : '⏰'} ${esc(d.t.why)} · <span>this stage is due by</span> <span class="dt">${esc(fdt(d.due))}</span>${d.over ? ' · <b>time is up</b>' : ''}</div>`; };
  api.dueLine = dueLine;
  api.decideVote = (r, force) => decide(r, force);
  // v9.5: every file says plainly who has it now and whose approval it waits for
  api.whereNow = (r, member) => {
    const st = api.stageOf(r), v = r.vote, cnt = (a, b) => member ? '' : ` (${a} of ${b} done)`;
    if (st === 'verify') return r.verify?.status === 'docs' ? ['The member', 'Documents from the member, then verification'] : ['Verification', 'Verification of the case' + (member ? '' : '. Only the Chairman can decide before it is verified')];
    if (st === 'advise' || st === 'recommend') { const all = api.councilOf(r), dn = api.councilDone(r); return ['The Advisors', 'The Advisors\' remarks and amount' + cnt(dn.length, all.length)]; }
    if (st === 'vote') { const n = (v?.voters || []).length, d = Math.min(n, +(v?.done ?? ((v?.yes || 0) + (v?.no || 0))) || 0); return ['The Trustees and Advisors', 'Their votes' + cnt(d, n)]; }
    if (st === 'chair') return ['The Chairman', r.toChair && !member ? `The Chairman's decision (the time at the ${r.toChair.from} desk ran out)` : 'The Chairman\'s approval'];
    if (st === 'returned') return ['The member', 'The member to correct the request and send it again'];
    return ['Closed', st === 'approved' ? 'Nothing: approved' : st === 'declined' ? 'Nothing: declined' : 'Nothing'];
  };
  api.whereHtml = (r, member) => { const [w, f] = api.whereNow(r, member); return `<div class="wherenow sm"><div>📍 <span>With</span>: <b>${esc(w)}</b></div><div>⏳ <span>Waiting for</span>: <b>${esc(f)}</b></div></div>`; };
  ACT.dual2 = async t => {
    const r = (S.cRequests || S.requests || []).find(x => x.id === t.dataset.r); if (!r?.dual) return; const ok = t.dataset.v === '1';
    const note = ok ? '' : (window.prompt('Why do you refuse? (kept on the file)', '') || '').trim(); if (!ok && note.length < 4) return ctx.toast('Write the reason.');
    if (ok && !window.confirm(`Give the second approval for ${rs(r.dual.own + r.dual.fam + r.dual.com)}? The money is then released.`)) return;
    try { await dbApi.update('requests', r.id, { second: { by: ctx.uid(), name: S.me?.name || '', ok, note: note.slice(0, 300), at: now() }, updatedAt: now() }); ctx.toast(ok ? 'Second approval given. The money is released when the Chairman\'s app runs.' : 'Refused. The Chairman is told.'); } catch (e) { ctx.toast(ctx.friendly(e)); }
  };
  api.fileCover = r => {
    const sg = seeSug(r) ? r.suggested : null, st = api.stageOf(r);
    return `<div class="fcover">${api.whereHtml(r)}<div class="fc-top"><div><div class="xs mute">File no.</div><b class="num">${esc(api.fileNo(r))}</b></div><div>${api.stagePill(r)}${r.chairOwn || api.isChairCase(r) ? ' <span class="tag warn">Chairman\'s own case</span>' : ''}${r.chairDirect ? ' <span class="tag acc">Direct approval by the Chairman</span>' : ''}</div></div>
      <div class="fc-sub"><span class="xs mute">Subject</span><div><b>${esc(OCC[r.occasion] || '')}</b> <span>support for</span> <b data-notr>${esc(r.personName || '')}</b></div></div>
      <div class="fc-grid"><div><span>Received</span><b class="dt">${esc(fdt(r.createdAt))}</b></div><div><span>Asked</span><b class="num">${rs(r.amountNeeded)}</b></div>
      ${sg ? `<div><span>Own withdrawal</span><b class="num">${rs(sg.own)}</b></div><div><span>Family contribution</span><b class="num">${rs(sg.family)}</b></div><div><span>🤖 Common fund can add</span><b class="num">${rs(sg.common)}</b></div>` : ''}
      ${r.vote?.decided ? `<div><span>Voters decided</span><b class="num">${rs(r.vote.decided.com)}</b></div>` : ''}${r.approvedAmount ? `<div><span>Approved</span><b class="num ok">${rs(r.approvedAmount)}</b></div>` : ''}</div>
      ${r.details ? `<div class="sm" style="margin-top:6px" data-notr>${esc(r.details)}</div>` : ''}${dueLine(r)}${r.dual && !r.second && r.status === 'pending' ? `<div class="banner sm keep">✍️ <span>The Chairman approved</span> <b>${rs(r.dual.own + r.dual.fam + r.dual.com)}</b>. <span>One Trustee's second approval releases it.</span>${S.me?.founder && !isAdmin() && !(r.excl || []).includes(ctx.uid()) && r.uid !== ctx.uid() ? `<div class="row" style="margin-top:6px"><button class="sm pri" data-act="dual2" data-r="${esc(r.id)}" data-v="1">Give second approval</button><button class="sm danger" data-act="dual2" data-r="${esc(r.id)}" data-v="0">Refuse</button></div>` : ''}</div>` : r.dual && r.second ? `<div class="xs ${r.second.ok ? 'ok' : 'bad'}">✍️ <span>Second approval</span>: ${esc(r.second.name || '')} ${r.second.ok ? '✓' : '✗'}</div>` : ''}${ctx.X().healthBadge?.(r.personId, r) ? `<div class="xs" style="margin-top:6px"><span>Account health</span> ${ctx.X().healthBadge(r.personId, r)}</div>` : ''}${ctx.X().payHistoryHtml?.(r) || ''}${(() => { const el = ctx.X().planFor?.(r)?.el; return el?.arrears ? `<div class="banner sm keep">⚠️ <span>Unpaid dues</span>: ${el.arrears} <span>month(s)</span>, ${rs(el.arrearsAmt)}. <span>The common-fund limit is lowered by itself to</span> ${Math.round(el.arrearsFactor * 100)}% (${rs(el.cap)}).</div>` : ''; })()}${seeSug(r) ? api.reasonBox(r) + api.riskBox(r) + authLine(r) : ''}${st === 'returned' ? `<div class="banner sm">↩️ <span>Returned to the member with remarks.</span></div>` : ''}</div>`;
  };
  const NEXT = { advise: 'Your remarks go on the file for the Advisors. When every Advisor has given remarks, or the time is up, the file goes to the Advisors.', up: 'When every Advisor has given advice, the file goes to the Trustees for the vote, with the middle of your amounts.', return: 'The member gets your remarks and can send a corrected request.', comment: 'Your remarks are added to the noting sheet for the voters and the Chairman.', vote: 'When everyone has voted, the decided amount goes to the Chairman for the final decision.', opinion: 'Your opinion is shown to the voters and the Chairman.' };
  // how far the desks have got: Advisors' remarks and Advisors' advice in this round
  function progress(r) {
    const a = api.advisorsOf(r), c = api.councilOf(r), ad = api.adviseDone(r).length, cd = api.councilDone(r).length, back = r.putUp?.action === 'back';
    return `<div class="xs mute" style="margin-bottom:6px">${a.length && !back ? `💡 <span>Advisors' remarks</span>: <b>${ad}</b> <span>of</span> <b>${a.length}</b> · ` : ''}⚖️ <span>Advisors' advice</span>: <b>${cd}</b> <span>of</span> <b>${c.length}</b></div>`;
  }
  function actionPanel(r) {
    if (ownCase(r)) return `<div class="yact"><p class="sm mute" style="margin:0">This is your own or your family's case, or a case you put up: you see its status only, with no remarks or vote.</p></div>`;
    const st = api.stageOf(r), sg = r.suggested, mine = remarksOf(r.id).some(x => x.uid === uid());
    const amt = (id, label, v) => ctx.field(id, label, ctx.inp(id, v ?? '', 'type="number" min="0" step="500"'));
    const rem = (id, label) => ctx.field(id, label, `<textarea id="${id}" maxlength="1000" rows="3"></textarea>`);
    let inner = '';
    const vcLine = vcHtml(r);
    if (st === 'verify') inner = api.canVerify(r) ? `${vcLine}${api.docsHtml(r)}${r.verify?.status === 'docs' ? `<p class="xs">📨 <span>You asked for</span>: <span data-notr>${esc(r.verify.note || '')}</span></p>` : ''}<div class="fs">${amt('fVAmt', 'Amount checked against the documents (Rs)', r.amountNeeded)}${rem('fVRem', 'What you checked, or which documents are needed')}</div>
      <div class="row"><button class="pri" data-act="verAct" data-id="${esc(r.id)}" data-a="ok">✅ Verified: documents and amount checked</button><button data-act="verAct" data-id="${esc(r.id)}" data-a="docs">📎 Ask the member for documents</button></div>
      <p class="xs mute">After verification the file goes to the desk to be put up. The member sees only that it is under verification.</p>` : `${api.docsHtml(r)}<p class="sm mute" style="margin:0">This case is being verified by the ${esc({ advisor: L.ADVISOR_TITLE.en + 's', council: L.VOTER_TITLE.en + 's', trustee: L.TRUSTEE_TITLE.en + 's' }[api.verifyTier(r)])}.</p>`;
    else if (st === 'advise' && api.advisorsOf(r).includes(uid()) && !api.adviseDone(r).includes(uid())) inner = `${progress(r)}<div class="fs">${amt('fAmt', 'Amount you suggest from the common fund (Rs, optional)', '')}${rem('fRem', 'Your remarks (required)')}</div>
      <div class="row"><button class="pri" data-act="fileAct" data-id="${esc(r.id)}" data-a="advise">📝 Give my remarks</button></div><p class="xs mute">${esc(NEXT.advise)}</p>`;
    else if (st === 'recommend' && api.councilOf(r).includes(uid()) && !api.councilDone(r).includes(uid())) inner = `${progress(r)}<div class="fs">${amt('fAmt', 'Amount you advise from the common fund (Rs)', sg ? sg.common : '')}${rem('fRem', 'Your advice and remarks (required)')}</div>
      <div class="row"><button class="pri" data-act="fileAct" data-id="${esc(r.id)}" data-a="up">✅ Give my advice and amount</button><button data-act="fileAct" data-id="${esc(r.id)}" data-a="return">↩️ Return to the member</button></div>
      <p class="xs mute">✅ ${esc(NEXT.up)}<br>↩️ ${esc(NEXT.return)}</p>`;
    else if (st === 'vote' && isVoterOn(r) && !voted(r)) inner = `<div class="vamt">🗳️ <span>Your vote is on the amount from the common fund.</span> 🤖 <span>System suggestion</span>: <b class="num">${rs(r.vote.com)}</b></div>
      <div class="fs">${amt('va-' + r.id, 'Amount you agree to from the common fund (Rs)', r.vote.com)}${rem('vc-' + r.id, 'Your remarks')}</div>
      <div class="row"><button class="pri" data-act="reqVote" data-id="${esc(r.id)}" data-c="yes">✅ Yes, with this amount</button><button class="danger" data-act="reqVote" data-id="${esc(r.id)}" data-c="no">❌ No</button></div><p class="xs mute">${esc(NEXT.vote)}</p>`;
    else inner = `${['advise', 'recommend'].includes(st) ? progress(r) : ''}<p class="sm mute" style="margin:0">${st === 'approved' || st === 'declined' ? 'This file is closed.' : st === 'returned' ? 'The file is with the member.' : 'No action is needed from you now. You will be told when the Chairman decides.'}</p>`;
    // v9.5: a Trustee can send a verified file back to the Advisors, or for verification again (the same people may check it again)
    if (S.me?.founder && !superAdmin() && r.status === 'pending' && r.verify?.status === 'ok' && ['recommend', 'vote', 'chair'].includes(st) && !ownCase(r) && !(r.sentBack && !r.sentBack.done))
      inner += `<details class="sendback" style="margin-top:10px"><summary class="sm"><b>↩️ Send this file back</b></summary>${rem('tb-' + r.id, 'What should be looked at again (required)')}
        <div class="row"><button data-act="tsBack" data-id="${esc(r.id)}" data-to="advisors">To the Advisors</button><button data-act="tsBack" data-id="${esc(r.id)}" data-to="verify">For verification again</button></div></details>`;
    if (r.sentBack && !r.sentBack.done) inner += `<p class="xs warn" style="margin:8px 0 0">↩️ <span>Being sent back by</span> <b data-notr>${esc(r.sentBack.name || '')}</b>.</p>`;
    return `<div class="yact"><div class="ya-h">✍️ <span>Your action</span> <span class="xs mute">· ${esc((OFF[myOffice()] || OFF.member)[1])}</span></div>${inner}</div>`;
  }
  ACT.tsBack = async t => {
    const r = D().requests.find(x => x.id === t.dataset.id), to = t.dataset.to === 'verify' ? 'verify' : 'advisors', note = ($('#tb-' + t.dataset.id)?.value || '').trim().slice(0, 500);
    if (!r) return; if (note.length < 5) return toast('Write what should be looked at again.');
    if (!window.confirm(to === 'verify' ? 'Send this file for verification again, with your remarks?' : 'Send this file back to the Advisors, with your remarks?')) return;
    try { await dbApi.update('requests', r.id, { sentBack: { by: uid(), name: S.me?.name || '', to, note, at: now() }, updatedAt: now() }); toast('Sent back. It moves within a few seconds.'); render(); } catch (e) { toast(friendly(e)); }
  };
  // v9.5: desk order. Before verification only its verifiers (and the Chairman) open the file; then the Advisors;
  // the Trustees only once it reaches the vote. Everyone who worked on it can still read a decided file.
  api.canOpen = r => {
    if (superAdmin() || isAdmin()) return true;
    const st = api.stageOf(r), me = uid(), took = (r.verify?.by || []).includes(me) || remarksOf(r.id).some(x => x.uid === me) || (r.vote?.voters || []).includes(me);
    if (st === 'verify') return (api.verifiersFor?.(r) || []).includes(me) || (r.verify?.by || []).includes(me);
    if (st === 'advise' || st === 'recommend') return api.councilOf(r).includes(me) || took;
    if (st === 'vote') return (r.vote?.voters || []).includes(me) || api.councilOf(r).includes(me) || took;
    if (st === 'chair') return took || (!!r.vote && !S.me?.verifier);
    return took || !!S.me?.founder || api.councilOf(r).includes(me);
  };
  ACT.openFile = t => {
    const id = t.dataset.id;
    if (superAdmin()) return X().reviewRequest?.(id);
    const r = D().requests.find(x => x.id === id); if (!r) return;
    if (ownCase(r)) return api.ownCaseDialog(r);
    if (!api.canOpen(r)) return toast(api.stageOf(r) === 'verify' ? 'This file is being verified. It opens for you once it reaches your desk.' : 'This file has not reached your desk yet.');
    if (false) return ctx.openDialog(`<div class="dh"><h3>Your own case</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><p class="sm mute">This is your own or your family's case, or a case you put up, so you see it like any member: where it is now and who has it, and the final decision. You give no remarks or vote on it.</p>${X().memberStatus?.(r) || ''}`);
    if (isAdmin()) return X().reviewRequest?.(id);
    const [ic, , desk] = OFF[myOffice()] || OFF.member;
    ctx.openDialog(`<div class="dh office-h"><div class="row" style="gap:12px;align-items:center">${api.seal()}<div><div class="xs mute" style="letter-spacing:.08em;text-transform:uppercase">${esc(desk)}</div><h3 style="margin:0" data-notr>${esc(S.me?.name || '')}</h3></div></div><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${api.fileCover(r)}${trusteeContact(r)}${r.verify?.status === 'ok' ? `<div class="xs ok">✅ <span>Verified</span>${r.verify.amount ? ` · ${rs(r.verify.amount)}` : ''}</div>` : ''}${api.stageOf(r) !== 'verify' ? api.docsHtml(r) : ''}${api.notingSheet(r)}${r.vote ? api.voteBox(r) : ''}${actionPanel(r)}`);
  };
  // the Verification desk: for Verification Officers (and officials when it is their turn); only what verification needs
  VIEWS.verify = () => {
    const list = (D().requests || []).filter(r => r.status === 'pending' && !r.outside && api.stageOf(r) === 'verify');
    const mine = list.filter(r => api.canVerify(r)), need = Math.max(1, Math.min(2, +cfg().verifyNeed || 1));
    return `<div class="card office"><h3>🔎 Verification desk</h3><p class="sm mute" style="margin-top:0">Check each case's documents and amount before it is put up. ${need > 1 ? 'Two officers verify each case.' : 'One officer\'s verification is enough.'} Your own or your family's case never comes to you.</p>
      ${mine.length ? `<div class="scroll"><table class="ftable"><tr><th>File no.</th><th>Subject</th><th>Asked</th><th>Documents</th><th></th></tr>${mine.map(r => `<tr><td class="num">${esc(api.fileNo(r))}</td><td><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> <span data-notr>${esc(r.personName || '')}</span>${r.verify?.status === 'docs' ? ' <span class="tag warn">Documents asked</span>' : r.verify?.status === 'partial' ? ' <span class="tag acc">1 of 2 verified</span>' : ''}</td><td class="num">${rs(r.amountNeeded)}</td><td class="num">${api.docsOf(r.id).length}</td><td><button class="sm pri" data-act="verOpen" data-id="${esc(r.id)}">Open</button></td></tr>`).join('')}</table></div>` : '<p class="mute sm">Nothing to verify. JazakAllah.</p>'}</div>`;
  };
  const vcHtml = r => { const vc = S.vContacts?.cases?.[r.id]; return vc ? `<div class="note sm">📞 <span>Contact for verification</span>: <b data-notr>${esc(vc.name || '')}</b> · ${vc.phone ? `<a href="tel:${esc(vc.phone.replace(/[^0-9+]/g, ''))}">${esc(vc.phone)}</a>` : '<span>No phone</span>'} · 🏠 <span data-notr>${esc([vc.address, vc.city].filter(Boolean).join(', ') || '—')}</span>${vc.by ? `<br><span>Put up by</span> <span data-notr>${esc(vc.by)}</span>${vc.byPhone ? ` · <a href="tel:${esc(vc.byPhone.replace(/[^0-9+]/g, ''))}">${esc(vc.byPhone)}</a>` : ''}` : ''}</div>` : ''; };
  ACT.verOpen = t => {
    const r = (D().requests || []).find(x => x.id === t.dataset.id); if (!r || !api.canVerify(r)) return;
    const amt = (id, label, v) => ctx.field(id, label, ctx.inp(id, v ?? '', 'type="number" min="0" step="500"')), rem = (id, label) => ctx.field(id, label, `<textarea id="${id}" maxlength="500" rows="3"></textarea>`);
    ctx.openDialog(`<div class="dh"><h3>🔎 ${esc(api.fileNo(r))}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="sm"><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> <b data-notr>${esc(r.personName || '')}</b> · <span>asked</span> <b class="num">${rs(r.amountNeeded)}</b></div>${r.details ? `<div class="sm" style="margin:6px 0" data-notr>${esc(r.details)}</div>` : ''}
      ${vcHtml(r)}${api.docsHtml(r)}${r.verify?.status === 'docs' ? `<p class="xs">📨 <span>Asked for</span>: <span data-notr>${esc(r.verify.note || '')}</span></p>` : ''}
      <div class="fs">${amt('fVAmt', 'Amount checked against the documents (Rs)', r.amountNeeded)}${rem('fVRem', 'What you checked, or which documents are needed')}</div>
      <div class="row"><button class="pri" data-act="verAct" data-id="${esc(r.id)}" data-a="ok">✅ Verified</button><button data-act="verAct" data-id="${esc(r.id)}" data-a="docs">📎 Ask for documents</button></div>`);
  };
  api.verifiersFor = r => { const t = api.verifyTier(r), done = r.verify?.by || [], ok = u => u.status === 'approved' && u.uid !== (S.owner?.uid || uid()) && !caseOf(r, u.uid) && !done.includes(u.uid);
    const of = { officer: u => !!u.verifier, advisor: u => !u.founder && (u.advisor || u.title === 'advisor'), council: u => !u.founder && (u.title === 'council' || (u.voting && !u.lapsed && !u.advisor)), trustee: u => !!u.founder }[t] || (() => false);
    return (S.users || []).filter(u => ok(u) && (r.escalate?.verify ? (u.verifier || u.founder || u.advisor || (u.voting && !u.lapsed)) : of(u))).map(u => u.uid); };
  api.verifierCount = () => (S.users || []).filter(u => u.status === 'approved' && u.verifier).length;
  ACT.verAct = async t => {
    const id = t.dataset.id, a = t.dataset.a, r = D().requests.find(x => x.id === id); if (!r || !api.canVerify(r)) return toast('This case is not yours to verify.');
    const note = ($('#fVRem')?.value || '').trim().slice(0, 500), amount = Math.max(0, Math.round(+($('#fVAmt')?.value || 0)));
    if (!note) return toast(a === 'docs' ? 'Write which documents are needed.' : 'Write what you checked.');
    if (a === 'ok' && !api.docsOf(id).length && !window.confirm('No documents are uploaded. Verify anyway?')) return;
    try {
      const need = L.caseTimeline(cfg(), r).urgent ? 1 : Math.max(1, Math.min(2, +cfg().verifyNeed || 1)), by = [...new Set([...(r.verify?.by || []), uid()])];
      const done = a === 'ok' && by.length >= need;
      await dbApi.update('requests', id, { verify: { status: a === 'ok' ? (done ? 'ok' : 'partial') : 'docs', note: a === 'docs' ? note : '', amount: a === 'ok' ? amount : (r.verify?.amount || 0), by: a === 'ok' ? by : (r.verify?.by || []), at: now() }, updatedAt: now() });
      await dbApi.setSub('requests', id, 'remarks', ctx.newId('remarks'), { uid: uid(), name: S.me?.name || '', title: ctx.roleLabel(S.me), action: a === 'ok' ? 'verified' : 'docs', note, amount: a === 'ok' ? amount : 0, at: now() });
      ctx.closeDialog(); toast(a !== 'ok' ? 'The member is asked for documents.' : done ? 'Verified. The file goes to the desk.' : 'Your verification is recorded. A second officer verifies too.');
    } catch (e) { toast(friendly(e)); }
  };
  ACT.fileAct = async t => {
    const id = t.dataset.id, a = t.dataset.a, r = D().requests.find(x => x.id === id); if (!r) return;
    const note = ($('#fRem')?.value || '').trim().slice(0, 1000), amount = Math.max(0, Math.round(+($('#fAmt')?.value || 0)));
    if (!note) return toast(a === 'return' ? 'Write your remarks for the member.' : 'Write your remarks.');
    if (ownCase(r)) return toast('This is your own case, or one you put up: you see its status only.');
    const st = api.stageOf(r);
    if (a === 'advise' && !(st === 'advise' && api.advisorsOf(r).includes(uid()))) return toast('This file has already moved on.');
    if ((a === 'up' || a === 'return') && !(st === 'recommend' && api.councilOf(r).includes(uid()))) return toast('This file has already moved on.');
    if (a === 'comment') return toast('Remarks are given at your own stage of the file.');
    if (a !== 'return' && amount) { const bad = api.authCheck(r, amount); if (bad) return toast(bad); }
    if (!window.confirm(a === 'up' ? `Give your advice${amount ? ' of ' + rs(amount) : ''} on the file ${api.fileNo(r)}?` : a === 'return' ? `Return the file ${api.fileNo(r)} to the member with your remarks?` : `Give your remarks on the file ${api.fileNo(r)}?`)) return;
    const title = ctx.roleLabel(S.me), who = { by: uid(), name: S.me?.name || '', title };
    try {
      // the noting sheet keeps every remark; the member's own record gets only a return note
      const mine = { uid: uid(), name: who.name, title, action: a === 'up' ? 'recommend' : a === 'advise' ? 'comment' : a, note, amount, at: now() };
      await dbApi.setSub('requests', id, 'remarks', ctx.newId('remarks'), mine);
      let msg = a === 'return' ? 'Returned with your remarks.' : 'Your remarks are on the file.';
      if (a === 'return') await dbApi.update('requests', id, { putUp: { by: uid(), name: '', title: '', note: note.slice(0, 500), amount: 0, at: now(), action: 'return' }, updatedAt: now() });
      else if (a === 'up') {
        // when every Advisor has given advice, the file goes up to the Trustees with the middle of their amounts
        const extra = [{ ...mine, at: null }], all = api.councilOf(r), done = api.councilDone(r, extra);
        if (done.length >= all.length) {
          await dbApi.update('requests', id, { putUp: { by: uid(), name: '', title: '', note: '', amount: api.councilAmount(r, extra), at: now(), action: 'up' }, updatedAt: now() });
          msg = 'Every Advisor has advised: the file goes to the Trustees for the vote.';
        } else msg = `Your advice is on the file. ${done.length} of ${all.length} Advisors have advised.`;
      }
      ctx.closeDialog(); toast(msg); render();
    } catch (e) { toast(friendly(e)); }
  };

  return api;
}
