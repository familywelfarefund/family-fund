// Family funds (admin), the automatic help plan (own fund → close family's funds → common fund),
// help for someone outside the family (main admin only), large help through the voters,
// admin rights with handover and heir, the yearly gift rule for founders and voters,
// and the summaries the admin app publishes for members and the council.
export function installPlus(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, download, today, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, isCouncil, userById, userName, personById, hhById, pcode, hcode, fundPersons, allEntries, fund, addEntry, personalOf, openReceipt, render, schedule, csvRow, fundOwnerUid } = ctx;
  const X = ctx.X, OCC = L.OCC;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
  const REL = { Spouse: 'Husband / wife', Parent: 'Mother / father', Child: 'Son / daughter', Sibling: 'Brother / sister' };

  /* ================= Family funds (admin): every household and every person, separately ================= */
  const FF = { q: '', sort: 'personal' };
  VIEWS.familyfunds = () => {
    const Y = new Date().getFullYear(), rows = L.familyFunds(S.households, S.persons, S.entries, Y), q = FF.q.toLowerCase();
    const list = rows.filter(r => !q || r.h.name.toLowerCase().includes(q) || r.people.some(x => x.p.fullName.toLowerCase().includes(q)))
      .sort((a, b) => FF.sort === 'name' ? (a.h.name < b.h.name ? -1 : 1) : (b[FF.sort] || 0) - (a[FF.sort] || 0));
    const T = k => rows.reduce((a, r) => a + r[k], 0);
    return `<div class="head"><h2>Family funds</h2><button data-act="exportFamilyFunds">Export (CSV)</button></div>
    <div class="card"><div class="kpis"><div><span>Personal funds, all families</span><b class="num">${num(T('personal'))}</b></div><div><span>Given to the common fund (all time)</span><b class="num">${num(T('commonGiven'))}</b></div><div><span>Given to the common fund in ${Y}</span><b class="num">${num(T('commonYear'))}</b></div><div><span>Help received</span><b class="num">${num(T('helpReceived'))}</b></div></div></div>
    <div class="fs" style="margin-bottom:12px"><input id="ffQ" placeholder="Search a family or a name" value="${esc(FF.q)}" aria-label="Search">
     <select id="ffSort" aria-label="Sort">${opt('personal', 'Most in personal funds', FF.sort)}${opt('commonYear', 'Most to the common fund this year', FF.sort)}${opt('commonGiven', 'Most to the common fund (all time)', FF.sort)}${opt('name', 'Name', FF.sort)}</select></div>
    ${list.map(r => `<div class="card"><div class="head" style="margin-bottom:4px"><h3>${esc(r.h.name)} ${tag(hcode(r.h))}</h3><span class="num"><b>${num(r.personal)}</b> <span class="mute xs">personal</span></span></div>
      <div class="mute sm">${r.members} <span>members</span> · <span>to the common fund</span> ${num(r.commonGiven)} (${num(r.commonYear)} <span>this year</span>)${r.helpReceived ? ' · <span>help received</span> ' + num(r.helpReceived) : ''}</div>
      <div class="scroll" style="margin-top:8px"><table><tr><th>Person</th><th>Personal fund</th><th>To common</th><th>This year</th><th>Overdue</th></tr>
      ${r.people.map(({ p, t }) => { const d = p.isMember ? L.personDues(cfg(), p, S.entries) : null; return `<tr><td style="white-space:normal"><span class="row" style="gap:8px;flex-wrap:nowrap">${avatar({ personId: p.id, name: p.fullName }, 28)}<span>${esc(p.fullName)} <span class="mute xs">${esc(p.relation || '')}</span>${p.isMember ? '' : ' <span class="xs mute">· not a member</span>'}${p.deathDate ? ' <span class="xs mute">· deceased</span>' : ''}</span></span></td><td>${num(t.personal)}</td><td>${num(t.commonGiven)}</td><td>${num(t.commonYear)}</td><td class="${d?.overdue.length ? 'r' : ''}">${d ? num(d.overdueAmt) : ''}</td></tr>`; }).join('')}</table></div></div>`).join('') || '<div class="card"><p class="mute">No households yet.</p></div>'}`;
  };
  AFTER.familyfunds = () => { $('#ffQ').addEventListener('input', e => { FF.q = e.target.value; schedule(); }); $('#ffSort').addEventListener('change', e => { FF.sort = e.target.value; render(); }); };
  ACT.exportFamilyFunds = () => {
    const Y = new Date().getFullYear(), rows = [['Household', 'Household code', 'Person', 'Person code', 'Relation', 'Fund member', 'Personal fund', 'Given to common (all time)', `Given to common ${Y}`, 'Help received']];
    for (const r of L.familyFunds(S.households, S.persons, S.entries, Y)) for (const { p, t } of r.people) rows.push([r.h.name, hcode(r.h), p.fullName, pcode(p), p.relation, p.isMember ? 'Yes' : 'No', Math.round(t.personal), Math.round(t.commonGiven), Math.round(t.commonYear), t.helpReceived]);
    download(`family-funds-${today()}.csv`, '\ufeff' + rows.map(csvRow).join('\r\n'), 'text/csv');
  };

  /* ================= help request (member) ================= */
  api.requestForm = () => {
    const ps = fundPersons().sort((a, b) => a.fullName < b.fullName ? -1 : 1);
    openDialog(`<form data-form="request" class="dlg" style="padding:0"><div class="dh"><h3>Request help</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="row" role="radiogroup" aria-label="Who needs help"><label class="chk"><input type="radio" name="rqWho" value="family" checked> Someone in my family record</label><label class="chk"><input type="radio" name="rqWho" value="outside"> Someone outside the family</label></div>
     <div id="rqFam">${ps.length ? field('rqP', 'For whom', `<select id="rqP">${opt('', '')}${ps.map(p => opt(p.id, `${p.fullName} — ${p.relation}${p.isMember ? '' : ' (not a fund member)'}${p.verified ? '' : ' (not verified yet)'}`)).join('')}</select>`) : '<p class="sm bad">First add your family record under My family.</p>'}</div>
     <div id="rqOut" class="hidden"><div class="fs">${field('rqON', 'Name of the person', inp('rqON', ''))}${field('rqOR', 'Who are they to you / the family?', inp('rqOR', '', 'placeholder="e.g. our old neighbour, a widow in the village"'))}${field('rqOC', 'City', inp('rqOC', ''))}</div>
      <p class="sm mute" style="margin:6px 0 0">Help outside the family comes only from the common fund, and only the main admin decides.</p></div>
     ${field('rqO', 'Occasion', `<select id="rqO">${opt('', '')}${Object.entries(OCC).map(([k, v]) => opt(k, v)).join('')}</select>`)}
     ${field('rqA', 'Total amount needed (Rs)', inp('rqA', '', 'type="number" inputmode="numeric" min="1"'))}
     <div class="info" id="rqInfo">For a marriage or a serious medical emergency the system first uses the person's own personal fund, then the personal funds of the close family (husband or wife, mother and father, sons and daughters, brothers and sisters), and then the common fund as far as the rules allow. Death help comes from the common fund.</div>
     ${field('rqD', 'Details (hospital, date of marriage, what happened)', '<textarea id="rqD"></textarea>')}
     <p class="err" id="rqErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send request</button></div></form>`,
    () => {
      const upd = () => { const out = $$('[name=rqWho]').find(x => x.checked)?.value === 'outside'; $('#rqFam').classList.toggle('hidden', out); $('#rqOut').classList.toggle('hidden', !out); $('#rqInfo').classList.toggle('hidden', out); };
      $$('[name=rqWho]').forEach(x => x.addEventListener('change', upd));
    });
  };
  api.saveRequest = async () => {
    const err = $('#rqErr'), out = $$('[name=rqWho]').find(x => x.checked)?.value === 'outside';
    const occ = $('#rqO').value, amt = Math.round(+$('#rqA').value || 0), det = $('#rqD').value.trim();
    if (!occ) return err.textContent = 'Choose the occasion.'; if (!(amt > 0)) return err.textContent = 'Enter the amount needed.';
    const base = { uid: uid(), occasion: occ, amountNeeded: amt, personalAmount: 0, details: det, status: 'pending', createdAt: now(), updatedAt: now() };
    let data;
    if (out) {
      const name = $('#rqON').value.trim(); if (!name) return err.textContent = 'Write the name of the person.';
      data = { ...base, outside: true, outsider: { name, relation: $('#rqOR').value.trim(), city: $('#rqOC').value.trim() }, personName: name, personId: '', householdId: '' };
    } else {
      const p = personById($('#rqP')?.value); if (!p) return err.textContent = 'Choose the family member.';
      data = { ...base, outside: false, personId: p.id, personName: p.fullName, householdId: p.householdId };
    }
    try { await dbApi.set('requests', newId('requests'), data); closeDialog(); toast(out ? 'Request sent to the main admin.' : 'Request sent to the admin.'); } catch (e) { err.textContent = friendly(e); }
  };

  /* ================= help plan: review and approve (admin) ================= */
  const planFor = (r, skip = []) => {
    const p = personById(r.personId), { c, st } = fund();
    if (!p) return null;
    const fam = L.immediateFamily(p, S.persons, S.households);
    return L.helpPlan(c, st, p, r.occasion, r.amountNeeded, S.entries, fam, { skip });
  };
  api.planFor = planFor;
  const RV = { skip: new Set() };
  api.reviewRequest = id => {
    const r = S.requests.find(x => x.id === id); if (!r) return;
    if (r.outside) return outsideReview(r);
    if (r.giveAmount) return giftReview(r);
    RV.skip = new Set(); RV.id = id; drawReview();
  };
  function drawReview() {
    const r = S.requests.find(x => x.id === RV.id); if (!r) return;
    const p = personById(r.personId), h = hhById(r.householdId), { c, st } = fund(), pl = planFor(r, [...RV.skip]);
    const el = pl?.el, pending = r.status === 'pending', vote = r.vote, voteInfo = X().voteBox?.(r) || '';
    const needsVote = pending && pl && pl.common > (+c.voteAbove || Infinity) && (!vote || vote.status === 'cancelled');
    openDialog(`<div class="dh"><h3>${esc(OCC[r.occasion] || '')} request</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="row">${avatar({ personId: r.personId, name: p?.fullName || r.personName }, 48)}<div class="kv sm" style="color:inherit;flex:1"><span>For</span><span>${esc(p?.fullName || r.personName || '')} ${p ? pcode(p) : ''}</span><span>Fund member</span><span>${p?.isMember ? 'Yes' : 'No (reduced limits)'}</span><span>Household</span><span>${esc(h?.name || '')}</span><span>Requested by</span><span>${esc(userName(r.uid))}</span><span>Sent</span><span class="dt">${esc(fdt(r.createdAt))}</span><span>Total needed</span><span>${rs(r.amountNeeded)}</span><span>Status</span><span>${esc(r.status)}</span></div></div>
     ${r.details ? `<div class="info">${esc(r.details)}</div>` : ''}
     ${!pl ? '<div class="info bad">This person is no longer in the record.</div>' : `<div class="info"><b>Automatic plan</b>${pl.usePersonal ? '' : ' <span class="mute xs">(death and other help come only from the common fund)</span>'}
      <div class="li" style="padding:6px 0"><div class="t">1. <span>Own personal fund</span><div class="mute xs"><span>available</span> ${num(pl.ownBalance)}</div></div><div class="a num">${num(pl.own)}</div></div>
      <div class="li" style="padding:6px 0;display:block"><div class="row" style="justify-content:space-between"><span>2. <span>Close family's personal funds</span></span><b class="num">${num(pl.familyTotal)}</b></div>
       ${pl.family.length ? pl.family.map(f => `<label class="chk xs" style="margin:4px 0 0 14px"><input type="checkbox" data-famskip="${esc(f.person.id)}"${RV.skip.has(f.person.id) ? '' : ' checked'}${pending ? '' : ' disabled'}> ${esc(f.person.fullName)} <span class="mute">(${esc(REL[f.rel])}, <span>available</span> ${num(f.balance)})</span> <b class="num">${num(f.amount)}</b></label>`).join('') + [...RV.skip].map(id => personById(id)).filter(Boolean).filter(x => !pl.family.some(f => f.person.id === x.id)).map(x => `<label class="chk xs" style="margin:4px 0 0 14px"><input type="checkbox" data-famskip="${esc(x.id)}"> ${esc(x.fullName)}</label>`).join('') : '<div class="mute xs" style="margin-left:14px">No close family members with a personal fund in the record.</div>'}</div>
      <div class="li" style="padding:6px 0"><div class="t">3. <span>Common fund</span><div class="mute xs">${el?.ok ? `<span>up to</span> ${num(el.max)} · <span>Help Pool</span> ${num(st.pool)} · <span>budget left</span> ${num(st.budget)}` : '<span class="bad">' + esc(el?.reason || '') + '</span>'}</div></div><div class="a num">${num(pl.common)}</div></div>
      ${pl.gap > 0 ? `<div class="bad sm">${num(pl.gap)} <span>of the amount cannot be covered under the rules.</span></div>` : '<div class="ok sm">The whole amount is covered.</div>'}</div>`}
     ${voteInfo}
     ${pending && pl ? `<div class="fs">${field('rvOwn', 'From the own personal fund (Rs)', inp('rvOwn', pl.own || '', 'type="number" min="0"' + (pl.usePersonal && p?.isMember ? '' : ' disabled')))}${field('rvFam', 'From the close family\'s funds (Rs, shared as above)', inp('rvFam', pl.familyTotal || '', 'type="number" min="0"' + (pl.usePersonal && pl.familyAvailable ? '' : ' disabled')))}${field('rvAmt', 'From the common fund (Rs)', inp('rvAmt', pl.common || '', 'type="number" min="0"'))}${field('rvNote', 'Note to the member', inp('rvNote', ''))}</div>
      <label class="chk"><input type="checkbox" id="rvOv"> Admin decision: go above the normal limit (veto power)</label>
      <div class="row">${needsVote ? `<button class="pri" data-act="sendToVoters" data-r="${esc(r.id)}">Send to the voters</button>` : ''}<button class="${needsVote ? '' : 'pri'}" data-act="approveReq2" data-r="${esc(r.id)}">${vote && vote.status === 'open' ? 'Approve now (veto)' : 'Approve & record payment'}</button><button class="danger" data-act="rejectReq2" data-r="${esc(r.id)}">${vote && vote.status !== 'cancelled' && (vote.yes || 0) > 0 ? 'Decline (veto)' : 'Not approve'}</button></div>
      ${needsVote ? `<p class="mute xs" style="margin:0">${rs(pl.common)} <span>from the common fund is above</span> ${rs(c.voteAbove)}: <span>the voters decide first. If all of them approve, it is approved by itself. As admin you can still approve or decline at any time.</span></p>` : ''}` : ''}
     <p class="err" id="rvErr"></p>`, d => {
      d.querySelectorAll('[data-famskip]').forEach(x => x.addEventListener('change', () => { if (x.checked) RV.skip.delete(x.dataset.famskip); else RV.skip.add(x.dataset.famskip); drawReview(); }));
    });
  }
  // pays out a plan: one ledger entry per source, each with its own receipt; notifies the people whose funds were used
  async function executePlan(r, pl, amounts, note, opts = {}) {
    const p = personById(r.personId), code = r.id.slice(0, 6).toUpperCase(), ids = [];
    let famLeft = amounts.fam;
    const famParts = [];
    if (famLeft > 0) {
      const tot = pl.family.reduce((a, f) => a + f.amount, 0) || 1;
      for (const f of pl.family) { if (!f.amount) continue; const v = Math.min(f.balance, Math.round(amounts.fam * f.amount / tot)); famParts.push({ f, v }); famLeft -= v; }
      for (const x of famParts) { if (famLeft === 0) break; const add = Math.max(-x.v, Math.min(famLeft, x.f.balance - x.v)); x.v += add; famLeft -= add; }
    }
    if (amounts.own > 0) ids.push(await addEntry({ id: r.id + '-p', type: 'persWithdraw', date: today(), amount: amounts.own, personId: p.id, occasion: r.occasion, requestId: r.id, forPersonId: p.id, note: `Request ${code}: own fund` }));
    let i = 0;
    for (const { f, v } of famParts) if (v > 0) ids.push(await addEntry({ id: r.id + '-f' + (i++), type: 'persWithdraw', date: today(), amount: v, personId: f.person.id, occasion: r.occasion, requestId: r.id, forPersonId: p.id, forPersonName: p.fullName, note: `Request ${code}: for ${p.fullName}` }));
    if (amounts.com > 0) ids.push(await addEntry({ id: r.id + '-h', type: 'help', date: today(), amount: amounts.com, personId: p.id, occasion: r.occasion, requestId: r.id, override: !!opts.override, note: `Request ${code}` + (opts.byVoters ? ' · approved by the voters' : '') }));
    const total = amounts.own + amounts.fam + amounts.com;
    await dbApi.update('requests', r.id, { status: 'paid', approvedAmount: total, entryIds: ids, adminNote: note || '', decidedAt: now(), decidedBy: uid(), decidedByVoters: !!opts.byVoters, plan: { own: amounts.own, family: famParts.filter(x => x.v > 0).map(x => ({ personId: x.f.person.id, name: x.f.person.fullName, amount: x.v })), common: amounts.com }, ...(r.vote ? { 'vote.status': opts.byVoters ? 'approved' : r.vote.status === 'open' ? 'overruled' : r.vote.status } : {}), inVote: false, updatedAt: now() });
    X().notify?.(r.uid, 'Your help request was approved', `${OCC[r.occasion] || ''} for ${p.fullName}: ${rs(total)}${opts.byVoters ? ', approved by the voters' : ''}. ${[amounts.own ? rs(amounts.own) + ' from the own personal fund' : '', amounts.fam ? rs(amounts.fam) + ' from the close family\'s personal funds' : '', amounts.com ? rs(amounts.com) + ' from the common fund' : ''].filter(Boolean).join(', ')}.`, 'request');
    const owners = new Map();
    for (const { f, v } of famParts) if (v > 0) { const o = fundOwnerUid(f.person); if (o && o !== r.uid) owners.set(o, [...(owners.get(o) || []), `${rs(v)} from ${f.person.fullName}`]); }
    for (const [o, lines] of owners) X().notify?.(o, 'Your family fund helped', `For the ${(OCC[r.occasion] || '').toLowerCase()} of ${p.fullName}: ${lines.join(', ')}. JazakAllah. The receipts are under Pay.`, 'request');
    return ids;
  }
  api.executePlan = executePlan;
  ACT.approveReq2 = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), err = $('#rvErr'); err.textContent = '';
    const pl = planFor(r, [...RV.skip]), { c, st } = fund(); if (!pl) return err.textContent = 'This person is no longer in the record.';
    const own = Math.round(+$('#rvOwn').value || 0), fam = Math.round(+$('#rvFam').value || 0), com = Math.round(+$('#rvAmt').value || 0), ov = $('#rvOv').checked, note = $('#rvNote').value.trim();
    if (!(own + fam + com > 0)) return err.textContent = 'Enter the amount to pay.';
    if (own > pl.ownBalance) return err.textContent = `The own personal fund has only ${rs(pl.ownBalance)}.`;
    if (fam > pl.familyAvailable || (fam > 0 && !pl.familyTotal)) return err.textContent = `The ticked family funds have only ${rs(pl.familyAvailable)}.`;
    if ((own || fam) && !pl.usePersonal) return err.textContent = 'Personal funds can be used only for a medical emergency or marriage.';
    if (com > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    if (com > 0 && !ov && (!pl.el?.ok || com > pl.el.max)) return err.textContent = pl.el?.ok ? `The maximum from the common fund is ${rs(pl.el.max)}. Tick the admin decision box to go above it.` : `${pl.el?.reason} Tick the admin decision box to approve anyway.`;
    if (r.vote?.status === 'open' && !window.confirm('The voters are still deciding. Approve now with your veto?')) return;
    await busy(t, async () => {
      try { const ids = await executePlan(r, pl, { own, fam, com }, note, { override: ov }); closeDialog(); toast('Payment recorded. Receipts created.'); if (ids.length) setTimeout(() => openReceipt(ids[ids.length - 1]), 400); }
      catch (e) { err.textContent = friendly(e); }
    });
  };
  ACT.rejectReq2 = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), note = $('#rvNote').value.trim(); if (!note) return $('#rvErr').textContent = 'Write a short reason in the note.';
    if (r.vote && (r.vote.yes || 0) > 0 && !window.confirm('Some voters approved this. Decline it with your veto?')) return;
    try { await dbApi.update('requests', r.id, { status: 'rejected', adminNote: note, decidedAt: now(), decidedBy: uid(), inVote: false, ...(r.vote ? { 'vote.status': 'vetoed' } : {}), updatedAt: now() }); X().notify?.(r.uid, 'Your help request was not approved', note, 'request'); closeDialog(); toast('Request marked as not approved.'); } catch (e) { $('#rvErr').textContent = friendly(e); }
  };
  ACT.sendToVoters = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), pl = planFor(r, [...RV.skip]); if (!pl) return;
    const own = Math.round(+$('#rvOwn').value || 0), fam = Math.round(+$('#rvFam').value || 0), com = Math.round(+$('#rvAmt').value || 0);
    await X().openVote?.(r, { own, fam, com, skip: [...RV.skip] });
    closeDialog();
  };

  // a member asked to give part of a personal fund to the common fund
  function giftReview(r) {
    const p = personById(r.personId);
    openDialog(`<div class="dh"><h3>Gift to the common fund</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <p class="sm">${esc(userName(r.uid))} asks to move <b>${rs(r.giveAmount)}</b> from the personal fund of <b>${esc(p?.fullName || r.personName)}</b> (balance ${rs(p ? personalOf(p) : 0)}) to the common fund.</p><p class="mute xs dt">${esc(fdt(r.createdAt))}</p>
     ${r.status === 'pending' ? `<div class="row"><button class="pri" data-act="giftOk" data-r="${esc(r.id)}">Record the gift</button><button class="danger" data-act="giftNo" data-r="${esc(r.id)}">Not now</button></div>` : ''}<p class="err" id="rvErr"></p>`);
  }
  ACT.giftOk = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), p = personById(r.personId);
    if (!p || r.giveAmount > personalOf(p)) return $('#rvErr').textContent = 'The personal fund does not have this much.';
    await busy(t, async () => { const id = await addEntry({ id: r.id + '-g', type: 'persDonate', amount: r.giveAmount, personId: p.id, uid: r.uid, requestId: r.id, note: 'Gift from the personal fund' }); await dbApi.update('requests', r.id, { status: 'paid', approvedAmount: r.giveAmount, entryIds: [id], decidedAt: now(), decidedBy: uid(), updatedAt: now() }); X().notify?.(r.uid, 'Gift recorded', `${rs(r.giveAmount)} from the personal fund of ${p.fullName} is now in the common fund. JazakAllah!`, 'request'); closeDialog(); toast('Recorded.'); });
  };
  ACT.giftNo = async t => { await dbApi.update('requests', t.dataset.r, { status: 'rejected', decidedAt: now(), decidedBy: uid(), updatedAt: now() }); closeDialog(); };

  /* ================= help for someone outside the family: only the main admin decides ================= */
  function outsideReview(r) {
    const { c, st } = fund(), main = superAdmin(), o = r.outsider || {};
    openDialog(`<div class="dh"><h3>Help outside the family</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="kv sm" style="color:inherit"><span>For</span><span>${esc(o.name || r.personName || '')}</span><span>Who they are</span><span>${esc(o.relation || '')}</span><span>City</span><span>${esc(o.city || '')}</span><span>Occasion</span><span>${esc(OCC[r.occasion] || '')}</span><span>Requested by</span><span>${esc(userName(r.uid))}</span><span>Sent</span><span class="dt">${esc(fdt(r.createdAt))}</span><span>Amount asked</span><span>${rs(r.amountNeeded)}</span><span>Status</span><span>${esc(r.status)}</span></div>
     ${r.details ? `<div class="info">${esc(r.details)}</div>` : ''}
     <div class="info">Only from the common fund. <span>Help Pool</span> ${rs(st.pool)} · <span>budget left this year</span> ${rs(st.budget)}${c.outsideMax ? ` · <span>warning above</span> ${rs(c.outsideMax)}` : ''}</div>
     ${r.status === 'pending' ? (main ? `<div class="fs">${field('oxAmt', 'Pay from the common fund (Rs)', inp('oxAmt', Math.min(r.amountNeeded, st.pool), 'type="number" min="1"'))}${field('oxNote', 'Note', inp('oxNote', ''))}</div>
       <div class="row"><button class="pri" data-act="outsideOk" data-r="${esc(r.id)}">Approve & record payment</button><button class="danger" data-act="outsideNo" data-r="${esc(r.id)}">Not approve</button></div>` : '<p class="sm mute">Only the main admin decides help for people outside the family.</p>') : ''}
     <p class="err" id="oxErr"></p>`);
  }
  ACT.outsideOk = async t => {
    if (!superAdmin()) return;
    const r = S.requests.find(x => x.id === t.dataset.r), { c, st } = fund(), amt = Math.round(+$('#oxAmt').value || 0), note = $('#oxNote').value.trim(), err = $('#oxErr');
    if (!(amt > 0)) return err.textContent = 'Enter the amount.';
    if (amt > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    if (amt > st.budget && !window.confirm(`This is more than the ${rs(st.budget)} left in this year's help budget. Pay anyway?`)) return;
    if (c.outsideMax && amt > c.outsideMax && !window.confirm(`This is more than ${rs(c.outsideMax)}. Pay anyway?`)) return;
    await busy(t, async () => {
      try {
        const id = await addEntry({ id: r.id + '-o', type: 'help', date: today(), amount: amt, outside: true, outsiderName: r.outsider?.name || r.personName, personName: r.outsider?.name || r.personName, occasion: r.occasion, requestId: r.id, override: true, note: `Outside the family: ${r.outsider?.name || ''}${note ? ' · ' + note : ''}` });
        await dbApi.update('requests', r.id, { status: 'paid', approvedAmount: amt, entryIds: [id], adminNote: note, decidedAt: now(), decidedBy: uid(), updatedAt: now() });
        X().notify?.(r.uid, 'Help outside the family approved', `${rs(amt)} for ${r.outsider?.name || ''}. JazakAllah for caring.`, 'request');
        closeDialog(); toast('Recorded.'); setTimeout(() => openReceipt(id), 400);
      } catch (e) { err.textContent = friendly(e); }
    });
  };
  ACT.outsideNo = async t => {
    if (!superAdmin()) return;
    const r = S.requests.find(x => x.id === t.dataset.r), note = $('#oxNote').value.trim(); if (!note) return $('#oxErr').textContent = 'Write a short reason in the note.';
    await dbApi.update('requests', r.id, { status: 'rejected', adminNote: note, decidedAt: now(), decidedBy: uid(), updatedAt: now() }); X().notify?.(r.uid, 'Help outside the family not approved', note, 'request'); closeDialog();
  };

  /* ================= admin rights: hand over, heir, and automatic passing ================= */
  // system/owner = { uid, name, email, since, lastActiveAt, heirUid, heirName, inactiveDays, graceDays, claimBy, claimAt, history[] }
  api.ownerTasks = async () => {
    if (!S.ownerLoaded || !S.me) return;
    const o = S.owner;
    if (!o && ctx.emailAdmin()) {   // first start: the main admin email creates the record
      if (api._creating) return; api._creating = true;
      try { await dbApi.set('system', 'owner', { uid: uid(), name: S.me.name || 'Junaid Khan', email: S.au.email, since: now(), lastActiveAt: now(), heirUid: '', heirName: '', inactiveDays: 90, graceDays: 7, claimBy: '', claimAt: null, history: [] }); } catch (e) { console.error(e); }
      return;
    }
    if (o && o.uid === uid()) {   // the main admin is active: keep the heir's clock at zero and stop any claim
      const last = L.toMs(o.lastActiveAt);
      if (o.claimBy || Date.now() - last > 6 * 3600e3) { try { await ctx.X().rawDb?.update('system', 'owner', { lastActiveAt: now(), claimBy: '', claimAt: null }) ?? dbApi.update('system', 'owner', { lastActiveAt: now(), claimBy: '', claimAt: null }); } catch (e) { console.error(e); } }
    }
  };
  const heirState = () => {
    const o = S.owner; if (!o || !o.heirUid || o.heirUid !== uid()) return null;
    const last = L.toMs(o.lastActiveAt), days = +o.inactiveDays || 90, grace = +o.graceDays || 7;
    const canClaim = Date.now() > last + days * 864e5;
    const claimed = o.claimBy === uid() && L.toMs(o.claimAt);
    const canFinish = claimed && Date.now() > L.toMs(o.claimAt) + grace * 864e5 && last < L.toMs(o.claimAt);
    return { o, last, days, grace, canClaim, claimed, canFinish, finishAt: claimed ? L.toMs(o.claimAt) + grace * 864e5 : 0 };
  };
  api.heirCanClaim = () => !superAdmin() && !!heirState()?.canClaim;
  VIEWS.rights = () => {
    const o = S.owner;
    if (!superAdmin()) {
      const h = heirState();
      if (!h) return '<div class="card"><p class="mute">Only the main admin can see this page.</p></div>';
      return `<h2 style="margin-bottom:12px">Admin rights</h2><div class="card"><h3>You are the chosen heir</h3>
       <p class="sm">The main admin (${esc(o.name || '')}) has not opened the app since <span class="dt">${esc(fdt(o.lastActiveAt))}</span>, more than ${h.days} days. You can take over the admin rights.</p>
       ${h.claimed ? (h.canFinish ? '<button class="pri" data-act="heirFinish">Take over the admin rights now</button>' : `<p class="sm">You asked to take over on <span class="dt">${esc(fdt(o.claimAt))}</span>. If the main admin does not open the app, you can finish on <span class="dt">${esc(fdt(h.finishAt))}</span>.</p>`) : `<p class="sm mute">First you ask to take over. The main admin then has ${h.grace} more days: if they open the app, nothing changes.</p><button class="pri" data-act="heirClaim">Ask to take over</button>`}</div>`;
    }
    const users = S.users.filter(u => u.status === 'approved' && u.uid !== uid()).sort((a, b) => a.name < b.name ? -1 : 1);
    const admins = S.users.filter(u => u.role === 'admin' && u.status === 'approved');
    return `<h2 style="margin-bottom:12px">Admin rights</h2><p class="mute sm" style="margin-top:0">Only you, the main admin, can see this page.</p>
    <div class="card"><h3>${esc(L.CHAIR_TITLE.en)} (main admin)</h3><div class="row" style="margin-top:8px">${avatar({ uid: o?.uid || uid(), name: o?.name || S.me.name }, 48)}<div><b>${esc(o?.name || S.me.name)}</b><div class="mute xs">${o?.since ? '<span>since</span> <span class="dt">' + esc(fdt(o.since)) + '</span>' : ''}</div></div></div>
     <p class="sm mute">The ${esc(L.CHAIR_TITLE.en)} is the main admin: only they approve help for people outside the family, change these rights and choose the heir. The title goes with these rights. Other admins help with the daily work.</p>
     <p class="sm">Other admins: ${admins.filter(u => u.uid !== uid()).map(u => esc(u.name)).join(', ') || 'none'}</p></div>
    <div class="card"><h3>Heir (automatic handover)</h3><p class="sm mute" style="margin:6px 0">If you do not open the app for the number of days below, your heir can take over the admin rights: first they ask, then you have a few more days in which simply opening the app cancels it. Choose someone you trust, for example your son.</p>
     <div class="fs">${field('rtHeir', 'Heir', `<select id="rtHeir">${opt('', '— nobody —', o?.heirUid || '')}${users.map(u => opt(u.uid, `${u.name} (${u.userId})`, o?.heirUid || '')).join('')}</select>`)}
     ${field('rtDays', 'Days without opening the app', inp('rtDays', o?.inactiveDays || 90, 'type="number" min="14" max="730"'))}${field('rtGrace', 'Extra days after the heir asks', inp('rtGrace', o?.graceDays || 7, 'type="number" min="3" max="60"'))}</div>
     ${o?.claimBy ? `<p class="bad sm">Your heir asked to take over on <span class="dt">${esc(fdt(o.claimAt))}</span>. Opening the app has cancelled it.</p>` : ''}
     <p class="mute xs">You last opened the app: <span class="dt">${esc(fdt(o?.lastActiveAt))}</span></p>
     <button class="pri" data-act="rtSaveHeir">Save heir</button></div>
    <div class="card"><h3>Hand over the admin rights now</h3><p class="sm mute" style="margin:6px 0">Give the main admin rights and the ${esc(L.CHAIR_TITLE.en)} title to a capable family member. They get full control. You can stay an ordinary admin.</p>
     ${field('rtTo', 'New main admin', `<select id="rtTo">${opt('', '— choose —')}${users.map(u => opt(u.uid, `${u.name} (${u.userId})`)).join('')}</select>`)}
     <label class="chk" style="margin-top:8px"><input type="checkbox" id="rtKeep" checked> Keep me as an ordinary admin</label>
     <button class="danger" data-act="rtTransfer" style="margin-top:8px">Hand over the rights</button></div>
    ${(o?.history || []).length ? `<div class="card"><h3>History</h3>${o.history.slice().reverse().map(h => `<div class="li"><div class="t">${esc(h.what || '')}<div class="mute xs"><span class="dt">${esc(fdt(h.at))}</span></div></div></div>`).join('')}</div>` : ''}`;
  };
  ACT.rtSaveHeir = async () => {
    const hu = $('#rtHeir').value, days = Math.max(14, Math.min(730, +$('#rtDays').value || 90)), grace = Math.max(3, Math.min(60, +$('#rtGrace').value || 7));
    if (!(await X().askPassword?.('Choosing the heir of the admin rights. Please enter your password.'))) return;
    const u = userById(hu);
    try { await dbApi.update('system', 'owner', { heirUid: hu, heirName: u?.name || '', inactiveDays: days, graceDays: grace, history: [...(S.owner?.history || []), { at: new Date().toISOString(), what: hu ? `Heir set: ${u?.name} (${days} + ${grace} days)` : 'Heir removed' }].slice(-30) }); toast('Saved.'); }
    catch (e) { toast(friendly(e)); }
  };
  ACT.rtTransfer = async () => {
    const to = userById($('#rtTo').value), keep = $('#rtKeep').checked; if (!to) return toast('Choose the new main admin.');
    if (!window.confirm(`Give the main admin rights to ${to.name}? They get full control of the fund.`)) return;
    if (!(await X().askPassword?.(`Handing the main admin rights to ${to.name}. Please enter your password.`))) return;
    try {
      await dbApi.batch([
        { op: 'update', coll: 'users', id: to.uid, data: { role: 'admin', status: 'approved', updatedAt: now() } },
        ...(keep ? [] : [{ op: 'update', coll: 'users', id: uid(), data: { role: 'member', updatedAt: now() } }]),
        { op: 'update', coll: 'system', id: 'owner', data: { uid: to.uid, name: to.name, email: to.email || '', since: now(), lastActiveAt: now(), claimBy: '', claimAt: null, heirUid: S.owner?.heirUid === to.uid ? '' : (S.owner?.heirUid || ''), history: [...(S.owner?.history || []), { at: new Date().toISOString(), what: `Handed over by ${S.me.name} to ${to.name}` }].slice(-30) } },
      ]);
      X().notify?.(to.uid, 'You are now the main admin', `${S.me.name} handed the main admin rights of the Family Welfare Fund to you.`, 'info');
      toast('The rights are handed over.'); location.hash = 'dashboard';
    } catch (e) { toast(friendly(e)); }
  };
  ACT.heirClaim = async () => {
    if (!window.confirm('Ask to take over the admin rights?')) return;
    try { await dbApi.update('system', 'owner', { claimBy: uid(), claimAt: now() }); toast('Asked. You can finish after the waiting days.'); } catch (e) { toast(friendly(e)); }
  };
  ACT.heirFinish = async () => {
    if (!(await X().askPassword?.('Taking over the admin rights. Please enter your password.'))) return;
    const o = S.owner;
    try { await dbApi.update('system', 'owner', { uid: uid(), name: S.me.name, email: S.au.email, since: now(), lastActiveAt: now(), claimBy: '', claimAt: null, heirUid: '', heirName: '', history: [...(o.history || []), { at: new Date().toISOString(), what: `Taken over by the heir ${S.me.name} after ${o.inactiveDays} days without the main admin` }].slice(-30) }); toast('You are now the main admin.'); setTimeout(() => location.reload(), 800); }
    catch (e) { toast(friendly(e)); }
  };

  /* ================= admin app background jobs: published summaries, yearly gift rule, birthdays ================= */
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  const sigs = {};
  async function publish(coll, id, data) { const sig = hash(JSON.stringify(data)); if (sigs[coll + id] === sig) return; const cur = await dbApi.get(coll, id).catch(() => null); if (cur?.sig === sig) { sigs[coll + id] = sig; return; } await dbApi.set(coll, id, { ...data, sig, updatedAt: now() }); sigs[coll + id] = sig; }
  const ownerOfPerson = pid => { const p = personById(pid); return p ? fundOwnerUid(p) : ''; };
  api.giftsThisYear = (u, entries, Y) => L.giftsByUser(entries || allEntries(), Y || new Date().getFullYear(), ownerOfPerson).get(u) || 0;
  let jobT = 0, notified = new Set();
  api.afterData = () => {
    if (!isAdmin() || !S.cfgRaw) return;
    clearTimeout(jobT);
    jobT = setTimeout(async () => {
      try {
        const c = cfg(), d = new Date(), Y = d.getFullYear(), st = L.fundState(c, S.entries, d);
        // chat name colours
        const gifts = L.giftsByUser(S.entries, Y, ownerOfPerson);
        await publish('publicInfo', 'tiers', { year: Y, map: Object.fromEntries([...gifts.entries()].map(([u, a]) => [u, L.tierFor(c, a)]).filter(x => x[1] > 0)), owner: S.owner?.uid || uid(), admins: S.users.filter(u => u.role === 'admin' && u.status === 'approved').map(u => u.uid), founders: S.users.filter(u => u.founder && !u.lapsed).map(u => u.uid) });
        // birthdays and anniversaries (day and month only)
        const ev = c.shareBirthdays ? L.upcomingEvents(S.persons, 30, d).map(e => ({ kind: e.kind, name: e.name, md: e.md, inDays: e.inDays, personId: e.personId })) : [];
        await publish('publicInfo', 'events', { list: ev.slice(0, 40), day: L.todayISO() });
        // yearly reports and the 100-year target, for everyone
        const y0 = L.startYear(c), years = {};
        for (let y = Math.max(y0, Y - 9); y <= Y; y++) { const r = L.yearReport(c, S.entries, y); r.donors = r.donors.map(([k, a]) => [userName(k) || k, a]); years[y] = r; }
        const first = years[y0] ? years[y0].close : st.total;
        await publish('publicInfo', 'yearly', { years, target: L.targetMeter(c, st, first), cap: { yearCap: st.yearCap, helped: st.helped, usedPct: st.capUsedPct, protectedAmt: st.protectedAmt, budget: st.budget }, members: S.persons.filter(p => p.isMember && !p.deathDate).length });
        // founders' profiles for every member: name, picture, relation, since when, their own line (no CNIC, phone or address)
        await publish('publicInfo', 'founders', { list: S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed) || u.uid === (S.owner?.uid || uid()))).map(u => { const fee = S.entries.filter(e => !e.cancelled && e.uid === u.uid && e.type === 'founderFee').sort((a, b) => (a.date < b.date ? -1 : 1))[0]; const p = S.persons.find(x => x.userUid === u.uid); return { uid: u.uid, name: u.name, since: fee?.date || '', bio: String(u.bio || '').slice(0, 200), relation: u.familyRelation || '', city: p ? (ctx.hhById(p.householdId)?.city || '') : '', owner: u.uid === (S.owner?.uid || uid()), admin: u.role === 'admin', founder: !!u.founder, ameenSince: (S.entries.find(e => !e.cancelled && e.uid === u.uid && e.type === 'votingFee') || {}).date || '' }; }).sort((a, b) => (b.owner - a.owner) || (a.since || '9') .localeCompare(b.since || '9')) });
        // family tree (names, relations and household links only)
        await publish('publicInfo', 'tree', c.shareTree ? { households: S.households.map(h => ({ id: h.id, name: h.name, parent: h.parentHouseholdId || '', origin: h.originPersonId || '' })), persons: S.persons.filter(p => !p.deathDate || true).map(p => ({ id: p.id, name: p.fullName, rel: p.relation, h: p.householdId, g: p.gender || '', dead: !!p.deathDate, u: p.userUid || '' })) } : { households: [], persons: [], off: true });
        // the council (founders and voters): family funds and dues per person, without CNIC, phone or address
        const tot = L.personTotals(S.entries, Y);
        await publish('councilInfo', 'main', {
          households: S.households.map(h => ({ id: h.id, name: h.name, parentHouseholdId: h.parentHouseholdId || '', city: h.city || '', ownerUid: h.ownerUid || '' })),
          persons: S.persons.map(p => { const t = tot.get(p.id) || {}; const dd = p.isMember ? L.personDues(c, p, S.entries, d) : null; return { id: p.id, fullName: p.fullName, relation: p.relation || '', householdId: p.householdId, isMember: !!p.isMember, deathDate: p.deathDate || '', dependent: !!p.dependent, userUid: p.userUid || '', personal: Math.round(t.personal || 0), commonGiven: Math.round(t.commonGiven || 0), commonYear: Math.round(t.commonYear || 0), overdue: dd ? dd.overdue.length : 0, overdueAmt: dd ? dd.overdueAmt : 0 }; }),
          users: S.users.filter(u => u.status === 'approved').map(u => ({ uid: u.uid, name: u.name, role: u.role, founder: !!u.founder, voting: !!u.voting, lapsed: !!u.lapsed, gaveThisYear: gifts.get(u.uid) || 0 })),
        });
        await yearlyRule(c, d, gifts);
        await birthdays(c, d);
      } catch (e) { console.error(e); }
    }, 3500);
  };
  // founders and voters keep their screens and votes only while they give the yearly amount to the common fund
  async function yearlyRule(c, d, gifts) {
    const Y = d.getFullYear(), min = c.councilYearlyOn === false ? 0 : (+c.councilYearly || 0), y0 = L.startYear(c);
    if (!min) { const back = S.users.filter(u => u.lapsed).map(u => ({ op: 'update', coll: 'users', id: u.uid, data: { lapsed: false } })); if (back.length) await dbApi.batch(back); return; }
    const prev = L.giftsByUser(S.entries, Y - 1, ownerOfPerson), ops = [];
    for (const u of S.users) {
      if (!(u.founder || u.voting) || u.status !== 'approved') continue;
      // the main admin and the founders keep their rights always; only Ameens (non-founders) can lapse
      if (u.founder || u.uid === (S.owner?.uid || '') || (!S.owner && u.uid === uid())) { if (u.lapsed) ops.push({ op: 'update', coll: 'users', id: u.uid, data: { lapsed: false } }); continue; }
      const now_ = gifts.get(u.uid) || 0, last = prev.get(u.uid) || 0;
      const becameAmeen = S.entries.some(e => !e.cancelled && e.uid === u.uid && e.type === 'votingFee' && String(e.date).startsWith(String(Y)));
      const firstYear = Y <= y0 || becameAmeen || L.toMs(u.createdAt) > new Date(Y, 0, 1).getTime();
      const ok = firstYear || last >= min || now_ >= min;
      if (!!u.lapsed === !ok) continue;
      ops.push({ op: 'update', coll: 'users', id: u.uid, data: { lapsed: !ok, lapsedAt: ok ? '' : L.todayISO() } });
      if (!ok) X().notify?.(u.uid, `Your ${L.VOTER_TITLE.en} screens are paused`, `In ${Y - 1} you gave ${rs(last)} to the common fund; ${rs(min)} a year is needed. They come back by themselves once you give ${rs(min)} in ${Y}.`, 'info', `cy-${Y}-${u.uid}-off`);
      else X().notify?.(u.uid, 'Welcome back', `Your yearly gift is received. Your ${L.VOTER_TITLE.en} screens and vote are back.`, 'info', `cy-${Y}-${u.uid}-on-${Date.now()}`);
    }
    // a reminder in November and December to those who still need to give this year
    if (d.getMonth() >= 10) for (const u of S.users) {
      if (!(u.founder || u.voting) || u.status !== 'approved' || u.uid === S.owner?.uid) continue;
      const gave = gifts.get(u.uid) || 0; if (gave >= min) continue;
      const id = `cy-${Y}-${u.uid}-m${d.getMonth()}`; if (notified.has(id)) continue; notified.add(id);
      if (!(await dbApi.get('notifications', id).catch(() => null))) X().notify?.(u.uid, 'Yearly gift to the common fund', u.founder ? `This year you have given ${rs(gave)} to the common fund. The yearly gift for founders is ${rs(min)}: ${rs(min - gave)} more by 31 December, if you can. Your founder rights stay in any case.` : `This year you have given ${rs(gave)}. Give ${rs(min - gave)} more by 31 December to keep your ${L.VOTER_TITLE.en} screens and vote next year.`, 'due', id);
    }
    if (ops.length) await dbApi.batch(ops);
  }
  // birthday announcements, made by themselves on the day (when the admin app is opened that day)
  async function birthdays(c, d) {
    if (!c.shareBirthdays) return;
    const md = L.todayISO().slice(5), Y = d.getFullYear();
    for (const p of S.persons) {
      if (p.deathDate || !p.dob || p.dob.slice(5) !== md) continue;
      const id = `bd-${Y}-${p.id}`; if (notified.has(id)) continue; notified.add(id);
      if (await dbApi.get('board', id).catch(() => null)) continue;
      await dbApi.set('board', id, { kind: 'birthday', title: `Happy birthday, ${p.fullName}!`, text: 'May Allah bless you with health, happiness and a long life. 🎂', personId: p.id, auto: true, by: uid(), byName: 'Family Welfare Fund', at: now(), reactions: {} });
      await X().notify?.('all', `🎂 Birthday: ${p.fullName}`, `Today is ${p.fullName}'s birthday. Send your wishes in Family news or the chat.`, 'info', id);
    }
  }
  return api;
}
