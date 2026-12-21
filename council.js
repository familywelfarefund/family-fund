// The council: Founders' room (gold) and the Ameen office (voting-right holders). A manager-style dashboard:
// decisions waiting for them with one-tap approve / decline, fund health, the 100-year target, the yearly limit,
// 12 months of money in and out, dues, families' funds, the full ledger, every request (read only) and their voting history.
// Large help requests are decided here: if every voter approves, the admin app records it by itself; the admin keeps a veto.
export function installCouncil(ctx) {
  const { L, S, VIEWS, AFTER, ACT, dbApi, now, $, $$, esc, rs, num, opt, fdate, fdt, toast, friendly, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, canVote, isCouncil, userName, personById, render, schedule } = ctx;
  const X = ctx.X, OCC = L.OCC, VT = L.VOTER_TITLE.en;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;

  /* ---------- data: live for the admin, the published council summary for founders and voters ---------- */
  const D = () => {
    if (isAdmin()) return { entries: S.entries, requests: S.requests, persons: S.persons, households: S.households, users: S.users.filter(u => u.status === 'approved') };
    const ci = S.cInfo || {};
    return { entries: S.cEntries, requests: S.cRequests, persons: ci.persons || [], households: ci.households || [], users: ci.users || [] };
  };
  const nameOf = id => userName(id) || (D().users.find(u => u.uid === id)?.name) || '';

  /* ---------- votes on large help requests ---------- */
  const watching = {};
  api.watchReqVotes = () => {
    if (!(isAdmin() || isCouncil())) return;
    const reqs = isAdmin() ? S.requests : S.cRequests;
    for (const r of reqs) {
      if (!r.vote || watching[r.id]) continue;
      if (r.vote.status !== 'open' && L.toMs(r.vote.openedAt) < Date.now() - 400 * 864e5) continue;
      watching[r.id] = dbApi.listenSub('requests', r.id, 'votes', d => { S.reqVotes[r.id] = d; tally(r.id); schedule(); }, () => {});
    }
  };
  const votesOf = id => S.reqVotes[id] || [];
  api.voteTag = r => {
    const v = r.vote; if (!v) return '';
    const vs = votesOf(r.id), yes = vs.filter(x => x.choice === 'yes').length, no = vs.filter(x => x.choice === 'no').length, n = (v.voters || []).length;
    const lbl = { open: `Voters: ${yes} yes, ${no} no of ${n}`, admin: 'Waiting for the admin', approved: 'Approved by the voters', overruled: 'Decided by the admin', vetoed: 'Declined by the admin', cancelled: 'Vote cancelled' }[v.status] || '';
    return lbl ? tag(lbl, v.status === 'approved' ? 'ok' : v.status === 'vetoed' ? 'bad' : 'acc') : '';
  };
  api.voteBox = r => {
    if (!r.vote) return '';
    const vs = votesOf(r.id), n = (r.vote.voters || []).length;
    return `<div class="info"><b>Voters' decision</b> ${api.voteTag(r)}<div class="xs mute"><span>sent to the voters</span> <span class="dt">${esc(fdt(r.vote.openedAt))}</span> · ${num(r.vote.com || 0)} <span>from the common fund</span></div>
      ${(r.vote.voters || []).map(u => { const v = vs.find(x => x.uid === u); return `<div class="xs">${v ? (v.choice === 'yes' ? '✅' : '❌') : '⏳'} ${esc(nameOf(u))}${v ? ' · <span class="dt">' + esc(fdt(v.at)) + '</span>' : ''}</div>`; }).join('')}
      ${n ? '' : '<div class="xs bad">There are no voters.</div>'}</div>`;
  };
  api.openVote = async (r, amounts) => {
    const voters = S.users.filter(u => u.status === 'approved' && u.voting && !u.lapsed && u.uid !== (S.owner?.uid || uid())).map(u => u.uid);
    if (!voters.length) { toast('There are no voters. Decide yourself.'); return; }
    try {
      await dbApi.update('requests', r.id, { inVote: true, vote: { status: 'open', own: amounts.own || 0, fam: amounts.fam || 0, com: amounts.com || 0, skip: amounts.skip || [], voters, openedAt: now(), openedBy: uid() }, updatedAt: now() });
      for (const v of voters) X().notify?.(v, `Your vote is needed: ${OCC[r.occasion] || 'help'} for ${r.personName || ''}`, `${rs(r.amountNeeded)} asked; ${rs(amounts.com)} from the common fund. Open ${S.users.find(u => u.uid === v)?.founder ? 'the Founders\' room' : 'the ' + VT + ' office'} to approve or decline.`, 'poll', `vote-${r.id}-${v}`);
      toast('Sent to the voters. Everyone was notified.');
    } catch (e) { toast(friendly(e)); }
  };
  // the admin app watches the votes: all yes → recorded by itself; any no → the admin decides
  const doing = new Set();
  async function tally(id) {
    if (!isAdmin()) return;
    const r = S.requests.find(x => x.id === id); if (!r?.vote || r.status !== 'pending' || r.vote.status !== 'open' || doing.has(id)) return;
    const vs = votesOf(id), voters = r.vote.voters || [];
    const yes = voters.filter(u => vs.some(v => v.uid === u && v.choice === 'yes')).length, no = vs.filter(v => v.choice === 'no').length;
    if (no > 0) { doing.add(id); try { await dbApi.update('requests', id, { 'vote.status': 'admin', 'vote.yes': yes, 'vote.no': no, updatedAt: now() }); X().notify?.(S.owner?.uid || uid(), 'A voter declined a help request', `${r.personName}: ${yes} yes, ${no} no. You decide.`, 'request'); } finally { doing.delete(id); } return; }
    if (yes < voters.length || !voters.length) { if ((r.vote.yes || 0) !== yes) dbApi.update('requests', id, { 'vote.yes': yes, updatedAt: now() }).catch(() => {}); return; }
    doing.add(id);
    try {
      const pl = X().planFor(r, r.vote.skip || []); const { st } = ctx.fund();
      if (!pl) throw new Error('gone');
      const own = Math.min(r.vote.own || 0, pl.ownBalance), fam = Math.min(r.vote.fam || 0, pl.familyAvailable), com = Math.min(r.vote.com || 0, st.pool);
      if (own + fam + com < (r.vote.own || 0) + (r.vote.fam || 0) + (r.vote.com || 0)) { await dbApi.update('requests', id, { 'vote.status': 'admin', 'vote.yes': yes, 'vote.note': 'Balances changed', updatedAt: now() }); return; }
      await X().executePlan(r, pl, { own, fam, com }, 'Approved by all voters', { byVoters: true, override: true });
      toast(`${r.personName}: approved by all voters and recorded.`);
    } catch (e) { console.error(e); } finally { doing.delete(id); }
  }
  ACT.reqVote = async t => {
    const id = t.dataset.id, choice = t.dataset.c, r = D().requests.find(x => x.id === id);
    if (!r || r.vote?.status !== 'open') return toast('This decision is closed.');
    if (!window.confirm(choice === 'yes' ? `Approve ${rs(r.vote.com)} from the common fund for ${r.personName}?` : `Decline the help for ${r.personName}?`)) return;
    try { await dbApi.setSub('requests', id, 'votes', uid(), { uid: uid(), name: S.me.name, choice, at: now() }); toast('Your vote is recorded.'); } catch (e) { toast(friendly(e)); }
  };

  /* ---------- the dashboard ---------- */
  const CS = { tab: 'desk', q: '', year: String(new Date().getFullYear()) };
  function bars(months) {
    const mx = Math.max(1, ...months.map(m => Math.max(m.inn, m.out))), W = 600, H = 170, bw = W / months.length;
    return `<svg viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="Money in and out, last 12 months" style="width:100%;height:auto">${months.map((m, i) => { const hi = m.inn / mx * H, ho = m.out / mx * H, x = i * bw; return `<rect x="${x + bw * .14}" y="${H - hi}" width="${bw * .33}" height="${hi}" rx="3" fill="var(--ok)"><title>${L.fmtMonth(m.ym)} · Money in ${num(m.inn)}</title></rect><rect x="${x + bw * .5}" y="${H - ho}" width="${bw * .33}" height="${ho}" rx="3" fill="var(--bad)"><title>${L.fmtMonth(m.ym)} · Money out ${num(m.out)}</title></rect><text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".7">${L.fmtMonth(m.ym).slice(0, 3)}</text>`; }).join('')}</svg>
     <div class="row xs"><span><i class="lg" style="background:var(--ok)"></i> Money in</span><span><i class="lg" style="background:var(--bad)"></i> Money out</span></div>`;
  }
  VIEWS.council = () => {
    const c = cfg(), d = D(), st = L.fundState(c, d.entries), founder = !!S.me?.founder || superAdmin(), title = founder ? 'Founders\' room' : VT + ' office';
    const openVotes = d.requests.filter(r => r.status === 'pending' && r.vote && ['open', 'admin'].includes(r.vote.status));
    const myTurn = openVotes.filter(r => r.vote.status === 'open' && (r.vote.voters || []).includes(uid()) && !votesOf(r.id).some(v => v.uid === uid()));
    const polls = S.polls.filter(p => p.status === 'open'), pollTurn = polls.filter(p => canVote() && !(S.votes[p.id] || []).some(v => v.uid === uid()));
    const tabs = [['desk', 'Desk'], ['funds', 'Family funds'], ['ledger', 'Ledger'], ['requests', 'All requests'], ['report', 'Yearly report'], ['history', 'My votes']];
    const head = `<div class="council ${founder ? 'gold' : 'ameen'}"><div class="crest" aria-hidden="true">${founder ? '👑' : '🛡️'}</div><div style="flex:1"><div class="xs" style="opacity:.85;letter-spacing:.08em;text-transform:uppercase">${esc(c.fundName)}</div><h2>${esc(title)}</h2>
      <div class="sm" style="opacity:.9">${founder ? 'You are one of the founders. You see the whole fund and decide together.' : `As an ${VT} you guard the fund: you see everything and vote on the big decisions.`}</div></div>
      <div class="ctr"><b class="num">${myTurn.length + pollTurn.length}</b><span class="xs">waiting for you</span></div></div>
      <nav class="subnav" aria-label="Council">${tabs.map(([k, l]) => `<button data-act="cTab" data-t="${k}"${CS.tab === k ? ' aria-current="page" class="pri"' : ''}>${esc(l)}</button>`).join('')}</nav>`;
    return head + (PANE[CS.tab] || PANE.desk)({ c, d, st, myTurn, openVotes, polls, pollTurn });
  };
  ACT.cTab = t => { CS.tab = t.dataset.t; render(); };
  const PANE = {
    desk: ({ c, d, st, myTurn, openVotes, polls, pollTurn }) => {
      const tg = X().targetFromPub?.() || null, m12 = L.last12(d.entries);
      const mem = d.persons.filter(p => p.isMember && !p.deathDate);
      const dues = isAdmin() ? mem.map(p => ({ p, o: L.personDues(c, p, d.entries).overdue.length })) : mem.map(p => ({ p, o: p.overdue || 0 }));
      const upto = dues.filter(x => !x.o).length, health = mem.length ? Math.round(upto / mem.length * 100) : 100;
      const fam = familyRows(d).sort((a, b) => b.commonYear - a.commonYear).slice(0, 5);
      return `<div class="card"><h3>Decisions waiting for you</h3>
        ${myTurn.map(r => `<div class="li"><div class="t"><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> ${esc(r.personName || '')}<div class="mute sm">${rs(r.amountNeeded)} <span>asked</span> · ${rs(r.vote.com)} <span>from the common fund</span> · <span class="dt">${esc(fdt(r.vote.openedAt))}</span></div>${r.details ? `<div class="xs">${esc(r.details.slice(0, 120))}</div>` : ''}</div><div class="a"><button class="pri" data-act="reqVote" data-id="${esc(r.id)}" data-c="yes">Approve</button> <button class="danger" data-act="reqVote" data-id="${esc(r.id)}" data-c="no">Decline</button></div></div>`).join('')}
        ${pollTurn.map(p => `<div class="li"><div class="t"><b>${esc(p.question)}</b><div class="mute sm">Poll${p.closesOn ? ' · <span>closes</span> ' + esc(fdate(p.closesOn)) : ''}</div></div><div class="a">${p.options.map((o, i) => `<button ${i === 0 ? 'class="pri"' : ''} data-act="vote" data-id="${esc(p.id)}" data-i="${i}">${esc(o)}</button>`).join(' ')}</div></div>`).join('')}
        ${myTurn.length + pollTurn.length ? '' : '<p class="ok sm" style="margin:6px 0 0">Nothing is waiting for you. JazakAllah.</p>'}
        ${openVotes.filter(r => !myTurn.includes(r)).map(r => `<div class="li"><div class="t">${esc(OCC[r.occasion] || '')} <span>for</span> ${esc(r.personName || '')} ${api.voteTag(r)}</div><div class="a num">${num(r.vote.com)}</div></div>`).join('')}</div>
       <div class="kpis tiles">
        <div class="card"><span>Common fund</span><b class="num">${num(st.total)}</b><span class="xs">Reserve ${num(st.reserve)} · Help Pool ${num(st.pool)}</span></div>
        <div class="card"><span>Protected for death & medical</span><b class="num">${num(st.protectedAmt)}</b><span class="xs">${Math.round((c.protectPct || 0) * 100)}% <span>of the Help Pool</span></span></div>
        <div class="card"><span>Yearly limit used</span><b class="num">${st.capUsedPct}%</b><div class="bar"><i style="width:${st.capUsedPct}%;background:${st.capUsedPct > 85 ? 'var(--bad)' : 'var(--ok)'}"></i></div><span class="xs">${num(st.helped)} <span>of</span> ${num(st.yearCap)}</span></div>
        <div class="card"><span>Dues health</span><b class="num">${health}%</b><div class="bar"><i style="width:${health}%"></i></div><span class="xs">${upto} <span>of</span> ${mem.length} <span>members up to date</span></span></div>
        <div class="card"><span>Personal funds</span><b class="num">${num(st.personal)}</b><span class="xs">belongs to members</span></div>
        <div class="card"><span>Special & Qurbani funds</span><b class="num">${num(st.special)}</b><span class="xs">kept apart</span></div>
       </div>
       ${tg ? X().targetCard(tg) : ''}
       <div class="card"><h3>Money in and out, last 12 months</h3>${bars(m12)}</div>
       <div class="grid">
        <div class="card"><h3>Top families this year</h3><p class="mute xs" style="margin:2px 0 6px">By what they gave to the common fund in ${new Date().getFullYear()}.</p>${fam.map((f, i) => `<div class="li"><div class="t"><b>${i + 1}. ${esc(f.name)}</b></div><div class="a num ok">${num(f.commonYear)}</div></div>`).join('') || '<p class="mute sm">No data yet.</p>'}</div>
        <div class="card"><h3>Help by occasion, ${new Date().getFullYear()}</h3>${Object.keys(OCC).map(k => { let n = 0, a = 0; for (const e of L.live(d.entries)) if (e.type === 'help' && e.occasion === k && String(e.date).startsWith(String(new Date().getFullYear()))) { n++; a += e.amount; } return `<div class="li"><div class="t">${OCC[k]}<div class="mute xs">${n} <span>cases</span></div></div><div class="a num">${num(a)}</div></div>`; }).join('')}</div>
        <div class="card"><h3>Overdue dues</h3>${dues.filter(x => x.o).sort((a, b) => b.o - a.o).slice(0, 8).map(x => `<div class="li"><div class="t">${esc(x.p.fullName)}</div><div class="a bad">${x.o} <span>month(s)</span></div></div>`).join('') || '<p class="ok sm">Everybody is up to date.</p>'}</div>
       </div>
       ${!isAdmin() && S.cInfo?.updatedAt ? `<p class="mute xs">Family summary updated <span class="dt">${esc(fdt(S.cInfo.updatedAt))}</span>. CNIC, phone, address and receipt pictures are seen only by the admin.</p>` : ''}`;
    },
    funds: ({ d }) => {
      const rows = familyRows(d).sort((a, b) => b.personal - a.personal);
      return `<div class="card"><input id="cQ" placeholder="Search a family or a name" value="${esc(CS.q)}" aria-label="Search"></div>${rows.filter(r => !CS.q || (r.name + ' ' + r.people.map(p => p.fullName).join(' ')).toLowerCase().includes(CS.q.toLowerCase())).map(r => `<div class="card"><div class="head" style="margin-bottom:4px"><h3>${esc(r.name)}</h3><b class="num">${num(r.personal)}</b></div><div class="mute xs"><span>to the common fund</span> ${num(r.commonGiven)} · <span>this year</span> ${num(r.commonYear)}</div>
        ${r.people.map(p => `<div class="li"><div class="t"><span class="row" style="gap:8px;flex-wrap:nowrap">${avatar({ personId: p.id, name: p.fullName }, 28)}<span>${esc(p.fullName)} <span class="mute xs">${esc(p.relation || '')}</span>${p.isMember ? '' : ' <span class="xs mute">· not a member</span>'}</span></span></div><div class="a num">${num(p.personal)}<div class="mute xs">${num(p.commonGiven)} <span>common</span></div></div></div>`).join('')}</div>`).join('') || '<div class="card"><p class="mute">The family summary will appear here after the admin opens the app.</p></div>'}`;
    },
    ledger: ({ d }) => {
      const q = CS.q.toLowerCase(), list = d.entries.filter(e => String(e.date).startsWith(CS.year) && (!q || [e.receiptNo, nameOf(e.uid), e.donorName, e.personName, e.note].join(' ').toLowerCase().includes(q))).slice().reverse();
      const years = [...new Set(d.entries.map(e => String(e.date).slice(0, 4)).concat(CS.year))].sort().reverse();
      return `<div class="card"><div class="fs"><select id="cYear" aria-label="Year">${years.map(y => opt(y, y, CS.year)).join('')}</select><input id="cQ" placeholder="Search name, receipt or note" value="${esc(CS.q)}" aria-label="Search"></div></div>
       <div class="card">${list.slice(0, 400).map(e => { const t = L.TYPES[e.type] || { label: e.type }; return `<div class="li"><div class="t"><b>${esc(t.label)}</b>${e.occasion ? tag(OCC[e.occasion] || '') : ''}${e.cancelled ? tag('Cancelled', 'bad') : ''}<div class="mute sm">${esc(fdate(e.date))} · ${esc(e.personName || nameOf(e.uid) || e.donorName || '')}${e.receiptNo ? ' · #' + esc(e.receiptNo) : ''}</div></div><div class="a num ${t.cash < 0 ? 'bad' : t.cash > 0 ? 'ok' : ''}">${t.cash < 0 ? '−' : t.cash > 0 ? '+' : ''}${num(e.amount)}</div></div>`; }).join('') || '<p class="mute">No entries.</p>'}</div>`;
    },
    requests: ({ d }) => `<div class="card">${d.requests.slice().sort((a, b) => L.toMs(b.createdAt) - L.toMs(a.createdAt)).map(r => `<div class="li"><div class="t"><b>${esc(OCC[r.occasion] || '')}</b> <span>for</span> ${esc(r.personName || '')}${r.outside ? tag('Outside the family', 'acc') : ''} ${tag(r.status, r.status === 'paid' ? 'ok' : r.status === 'rejected' ? 'bad' : 'acc')}${api.voteTag(r)}<div class="mute xs"><span class="dt">${esc(fdt(r.createdAt))}</span> · <span>by</span> ${esc(nameOf(r.uid))}${r.decidedAt ? ' · <span>decided</span> <span class="dt">' + esc(fdt(r.decidedAt)) + '</span>' : ''}</div>${r.details ? `<div class="xs">${esc(r.details.slice(0, 140))}</div>` : ''}</div><div class="a num">${num(r.amountNeeded)}${r.approvedAmount ? `<div class="ok xs">${num(r.approvedAmount)}</div>` : ''}</div></div>`).join('') || '<p class="mute">No requests yet.</p>'}</div>`,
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
  return api;
}
