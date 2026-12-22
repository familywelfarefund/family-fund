// Family funds (admin), the automatic help plan (own fund → close family's funds → common fund),
// help for someone outside the family (Chairman only), large help through the voters,
// admin rights with handover and heir, the yearly gift rule for Trustees and Advisors,
// and the summaries the Chairman app publishes for members and the council.
export function installPlus(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, download, today, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, isCouncil, userById, userName, personById, hhById, pcode, hcode, fundPersons, allEntries, fund, addEntry, personalOf, openReceipt, render, schedule, csvRow, fundOwnerUid } = ctx;
  const X = ctx.X, OCC = L.OCC;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
  const REL = { Family: 'Family member', Spouse: 'Husband / wife', Parent: 'Mother / father', Child: 'Son / daughter', Sibling: 'Brother / sister' };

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
    ${list.map(r => `<div class="card"><div class="head" style="margin-bottom:4px"><h3>${esc(r.h.name)} ${tag(hcode(r.h))}</h3><span class="row" style="gap:8px;align-items:center"><span class="num"><b>${num(r.personal)}</b> <span class="mute xs">personal</span></span><button class="sm" data-act="famLedger" data-h="${esc(r.h.id)}">📒 Ledger</button></span></div>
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
  // everyone in the family record that this user may raise help for (admin: all; Trustees and Advisors: the council list)
  const allPeople = () => {
    let list = isAdmin() ? S.persons : (S.cInfo?.persons || []);
    if (!list.length && S.pubTree?.persons?.length) list = S.pubTree.persons.map(p => ({ id: p.id, fullName: p.name, relation: p.rel, householdId: p.h, deathDate: p.dead ? 'yes' : '', isMember: true }));
    if (!list.length) list = fundPersons();
    return list.slice().sort((a, b) => (a.fullName || '') < (b.fullName || '') ? -1 : 1);
  };
  const hhName = id => (isAdmin() ? hhById(id) : (S.cInfo?.households || S.pubTree?.households || []).find(h => h.id === id))?.name || '';
  // the system's suggestion for a request: own fund, then close family, then the common fund within the rules
  const checkedOf = r0 => (r0.verify?.status === 'ok' && +r0.verify.amount > 0 && +r0.verify.amount < +r0.amountNeeded) ? Math.round(+r0.verify.amount) : 0;
  const suggestFor = r0 => {
    const cov = Math.max(0, +r0.covered || 0), chk = checkedOf(r0), base = chk || +r0.amountNeeded || 0, r = (cov || chk) ? { ...r0, amountNeeded: Math.max(0, base - cov) } : r0;
    const { c, st } = fund();
    if (r.outside) { const lim = +c.outsideMax > 0 ? +c.outsideMax : Infinity, common = Math.max(0, Math.floor(Math.min(r.amountNeeded, st.budget, st.pool, lim) / 1000) * 1000); return { total: common, own: 0, family: 0, common, gap: Math.max(0, r.amountNeeded - common), why: [`Only the common fund: budget left this year ${rs(st.budget)}`] }; }
    const pl = planFor(r); if (!pl) return null;
    if (L.medExcluded(cfg(), r)) { const own = Math.min(pl.ownBalance || 0, r.amountNeeded); return { total: own, own, family: 0, common: 0, gap: Math.max(0, r.amountNeeded - own), why: [`Asked: ${rs(r.amountNeeded)} for ${L.MED_TYPES[r.medType]}.`, `The fund's rules: ${L.MED_TYPES[r.medType]} is not paid from the common fund or by the family. In case of a serious complication, the Chairman decides.`, `So only their own savings are used: ${rs(own)}. The Chairman can still decide otherwise.`] }; }
    const total = pl.own + pl.familyTotal + pl.common, why = [];
    why.push(`Asked: ${rs(r0.amountNeeded)} for ${L.OCC[r.occasion] || 'help'}.`);
    if (chk) why.push(`The documents support ${rs(chk)}, as checked at verification, so the fund looks at that amount.`);
    if (cov) why.push(`${rs(cov)} is covered by insurance, a Sehat card or an employer, so the fund looks at ${rs(r.amountNeeded)}.`);
    if (pl.usePersonal) why.push(`First their own savings: ${rs(pl.ownBalance)} in their personal fund, so ${rs(pl.own)} comes from there.`, `Then the close family's savings: ${rs(pl.familyAvailable || 0)} in their personal funds, so ${rs(pl.familyTotal)} comes from there.`);
    else why.push('For a death and other help, the money comes only from the common fund (personal savings are not used).');
    why.push(pl.el?.ok ? `The common fund's limit for this kind of case this year is ${rs(pl.el.max)}; ${rs(st.budget)} of this year's help budget is left.` : `The common fund cannot help now: ${pl.el?.reason || 'not available'}.`);
    why.push(`The help pool holds ${rs(st.pool)}; ${rs(st.protectedAmt)} of it is kept for death and serious medical help, and the Reserve of ${rs(st.reserve)} is never spent.`);
    const hh = r.householdId || personById(r.personId)?.householdId, Y = String(new Date().getFullYear());
    const past = hh ? S.entries.filter(e => !e.cancelled && e.type === 'help' && e.householdId === hh && String(e.date).startsWith(Y)) : [];
    why.push(past.length ? `This family already received help ${past.length} time(s) this year, ${rs(past.reduce((a, e) => a + e.amount, 0))} in total.` : 'This family has received no help from the common fund this year.');
    why.push(pl.common > 0 ? `So the system suggests ${rs(pl.common)} from the common fund${Math.max(0, r.amountNeeded - total) ? `, and ${rs(r.amountNeeded - total)} is still short` : ', which covers the need'}.` : 'So the system suggests nothing from the common fund for now.');
    return { total, own: pl.own, family: pl.familyTotal, common: pl.common, gap: Math.max(0, r.amountNeeded - total), why: why.map(w => w.slice(0, 220)) };
  };
  api.suggestFor = suggestFor;
  // Trustees and Advisors vote first on the part that comes from the common fund (never on the person's own withdrawal)
  const needsVoteFor = (c, com) => com > 0 && (c.voteAll !== false || com > (+c.voteAbove || Infinity));
  api.needsVoteFor = needsVoteFor;
  const suggestHtml = (sg, asked) => !sg ? '' : `<div class="sugg"><div class="row" style="justify-content:space-between"><b>🤖 System suggestion</b><span class="xs mute"><span>Total needed</span> ${rs(asked)}</span></div>
    <div class="sg-lines">${sg.own ? `<div><span>Own withdrawal</span><b class="num">${num(sg.own)}</b></div>` : ''}${sg.family ? `<div><span>Family contribution</span><b class="num">${num(sg.family)}</b></div>` : ''}<div class="cf"><span>The common fund can add</span><b class="num">${num(sg.common)}</b></div>${sg.gap > 0 ? `<div class="bad"><span>Not covered by the rules</span><b class="num">${num(sg.gap)}</b></div>` : ''}<div class="tot"><span>Total support</span><b class="num">${num(sg.total)}</b></div></div>
    ${(sg.why || []).length ? `<ul class="xs mute" style="margin:6px 0 0;padding-inline-start:18px">${sg.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</div>`;
  api.suggestHtml = suggestHtml;
  const PM = { cash: 'Cash', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account' };
  const payoutHtml = r => !r.payout ? '' : `<div class="info"><b>💸 <span>Pay to</span>:</b> ${esc(PM[r.payout.method] || r.payout.method)}${r.payout.method !== 'cash' && isAdmin() ? `<div class="kv sm" data-notr style="color:inherit">${r.payout.bank ? `<span>Bank</span><span>${esc(r.payout.bank)}</span>` : ''}<span>Name</span><span>${esc(r.payout.title || '')}</span><span>${r.payout.method === 'bank' ? 'Account no.' : 'Mobile account'}</span><b class="num">${esc(r.payout.number || '')}</b>${r.payout.iban ? `<span>IBAN</span><b class="num">${esc(r.payout.iban)}</b>` : ''}</div><div class="xs mute">Check the name and number with the family before you send money.</div>` : ''}</div>`;
  api.payoutHtml = payoutHtml;
  api.requestForm = () => {
    const ps = fundPersons().sort((a, b) => a.fullName < b.fullName ? -1 : 1), council = isCouncil(), everyone = council ? allPeople() : [];
    openDialog(`<form data-form="request" class="dlg" style="padding:0"><div class="dh"><h3>Withdraw money</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     ${L.collecting(cfg()) ? `<div class="banner" style="margin:0">${esc(L.collectMsg(cfg()))}</div>` : ''}
     <div class="row" role="radiogroup" aria-label="Who needs help"><label class="chk"><input type="radio" name="rqWho" value="family" checked> Someone in my family record</label>${council ? '<label class="chk"><input type="radio" name="rqWho" value="any"> Anyone in the family (I raise it for them)</label>' : ''}<label class="chk"><input type="radio" name="rqWho" value="outside"> Someone outside the family</label></div>
     ${council ? `<div id="rqAny" class="hidden">${field('rqAP', 'For whom (whole family record)', `<select id="rqAP">${opt('', '')}${everyone.filter(p => !p.deathDate).map(p => opt(p.id, `${p.fullName} — ${p.relation || ''} · ${hhName(p.householdId)}${p.isMember ? '' : ' (not a fund member)'}`)).join('')}${everyone.filter(p => p.deathDate).map(p => opt(p.id, `${p.fullName} (deceased) · ${hhName(p.householdId)}`)).join('')}</select>`)}
      <p class="sm mute" style="margin:6px 0 0">For a family member who has not asked. It goes through the same approval: the Chairman, and the voters when the amount is above the voting limit. The family is told when it is approved.</p></div>` : ''}
     <div id="rqFam">${ps.length ? field('rqP', 'For whom', `<select id="rqP">${opt('', '')}${ps.map(p => opt(p.id, `${p.fullName} — ${p.relation}${p.isMember ? '' : ' (not a fund member)'}${p.verified ? '' : ' (not verified yet)'}`)).join('')}</select>`) : '<p class="sm bad">First add your family record under My family.</p>'}</div>
     <div id="rqOut" class="hidden"><div class="fs">${field('rqON', 'Name of the person', inp('rqON', ''))}${field('rqOR', 'Who are they to you / the family?', inp('rqOR', '', 'placeholder="e.g. our old neighbour, a widow in the village"'))}${field('rqOC', 'City', inp('rqOC', ''))}</div>
      <p class="sm mute" style="margin:6px 0 0">Help outside the family comes only from the common fund, and only the Chairman decides.</p></div>
     ${field('rqO', 'Occasion', `<select id="rqO">${opt('', '')}${Object.entries(OCC).map(([k, v]) => opt(k, v)).join('')}</select>`)}
     <div id="rqMw" class="hidden">${field('rqM', 'Kind of medical care', `<select id="rqM">${Object.entries(L.MED_TYPES).map(([k, v]) => opt(k, v + (L.medExcluded(cfg(), { occasion: 'medical', medType: k }) ? ' (own savings only)' : ''))).join('')}</select>`)}<p class="xs mute hidden" id="rqMx">The common fund does not pay for this kind of care. You can still use your own saved amount. In case of a serious complication, the Chairman decides.</p>${field('rqCov', 'Amount covered by insurance, a Sehat card or an employer (Rs)', inp('rqCov', '', 'type="number" min="0"'))}</div>
     <div id="rqUw" class="hidden">${field('rqU', 'The situation', `<select id="rqU">${opt('treat', 'Treatment that can wait a little')}${opt('urgent', 'Urgent treatment (within days)')}${opt('op', 'Operation on a set date')}${opt('icu', 'Patient in the ICU / emergency now')}</select>`)}</div>
     <div id="rqEw" class="hidden">${field('rqE', 'Date', inp('rqE', '', 'type="date"'))}</div>
     <div id="rqRw" class="hidden">${field('rqR', 'If the fund cannot cover all of it, the family can give the rest until (optional)', inp('rqR', '', 'type="date"'))}</div><p class="xs mute hidden" id="rqTl"></p>
     ${field('rqA', 'Total amount you need (Rs)', inp('rqA', '', 'type="number" inputmode="numeric" min="1"'))}
     <div class="fs">${field('rqPM', 'How should the money be given?', `<select id="rqPM">${opt('cash', 'Cash')}${opt('jazzcash', 'JazzCash')}${opt('easypaisa', 'Easypaisa')}${opt('bank', 'Bank account')}</select>`)}
      <div id="rqPA" class="hidden"><div id="rqPBw" class="hidden">${field('rqPB', 'Bank name', inp('rqPB', '', 'placeholder="e.g. Meezan Bank, HBL"'))}</div>${field('rqPT', 'Account holder name (as on the account)', inp('rqPT', ''))}<div id="rqPNw">${field('rqPN', 'Mobile account number', inp('rqPN', '', 'inputmode="tel" autocomplete="off" placeholder="03xx-xxxxxxx"'))}</div>
       <div id="rqPKw" class="hidden">${field('rqPK', 'Account number', inp('rqPK', '', 'inputmode="numeric" autocomplete="off"'))}${field('rqPI', 'IBAN', inp('rqPI', '', 'autocomplete="off" autocapitalize="characters" placeholder="PK00XXXX0000000000000000"'))}</div></div></div>
     <p class="xs mute" style="margin:-4px 0 8px">Only the Chairman who pays sees the account number.</p>
     <div id="rqSug"></div>
     <div class="info" id="rqInfo">Write the total amount you need and a few details. Your withdrawal is checked and decided through the fund's set process, and you can see where it stands under Withdraw.</div>
     ${field('rqD', 'Details (hospital, date of marriage, what happened)', '<textarea id="rqD"></textarea>')}
     ${X().agreeBox?.() || ''}
     <p class="err" id="rqErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" ${X().agreeBox ? 'disabled' : ''}>Send</button></div></form>`,
    () => {
      const who = () => $$('[name=rqWho]').find(x => x.checked)?.value || 'family';
      const sug = () => {
        const box = $('#rqSug'); if (!box) return; box.innerHTML = '';
        return; // v9.4: no system suggestion on the withdraw form, for anyone (members and officials alike); it is shown only at the review stages
        const w = who(), occ = $('#rqO').value, amt = Math.round(+$('#rqA').value || 0); if (!occ || !(amt > 0)) return;
        const pid = w === 'any' ? $('#rqAP')?.value : w === 'family' ? $('#rqP')?.value : '';
        const r = w === 'outside' ? { outside: true, amountNeeded: amt } : pid ? { personId: pid, occasion: occ, amountNeeded: amt } : null;
        if (r) box.innerHTML = suggestHtml(suggestFor(r), amt);
      };
      const upd = () => { const w = who(); $('#rqFam').classList.toggle('hidden', w !== 'family'); $('#rqAny')?.classList.toggle('hidden', w !== 'any'); $('#rqOut').classList.toggle('hidden', w !== 'outside'); $('#rqInfo').classList.toggle('hidden', w === 'outside'); sug(); };
      $$('[name=rqWho]').forEach(x => x.addEventListener('change', upd));
      const pm = () => { const m = $('#rqPM').value; $('#rqPA').classList.toggle('hidden', m === 'cash'); $('#rqPBw').classList.toggle('hidden', m !== 'bank'); $('#rqPKw').classList.toggle('hidden', m !== 'bank'); $('#rqPNw').classList.toggle('hidden', m === 'bank'); };
      $('#rqPM').addEventListener('change', pm);
      ['rqP', 'rqAP', 'rqO', 'rqA'].forEach(id => { $('#' + id)?.addEventListener('change', sug); $('#' + id)?.addEventListener('input', sug); });
      // the system sets the time for each stage from the case: the wedding date, the operation date, the ICU
      const tl = () => { const o = $('#rqO').value, u = $('#rqU').value, med = o === 'medical', dated = o === 'marriage' || (med && u === 'op');
        $('#rqUw').classList.toggle('hidden', !med); $('#rqMw').classList.toggle('hidden', !med); $('#rqMx').classList.toggle('hidden', !L.medExcluded(cfg(), { occasion: o, medType: $('#rqM').value })); $('#rqEw').classList.toggle('hidden', !dated); $('#rqRw').classList.toggle('hidden', !['medical', 'marriage'].includes(o)); $('#rqEw label') && ($('#rqEw label').textContent = o === 'marriage' ? 'Date of the wedding' : 'Date of the operation');
        const t = o ? L.caseTimeline(cfg(), { occasion: o, urgency: med ? u : '', eventDate: dated ? $('#rqE').value : '', createdAt: new Date() }) : null;
        $('#rqTl').classList.toggle('hidden', !t); if (t) $('#rqTl').textContent = t.urgent ? '⚡ ' + t.why + '. It goes straight to the Chairman.' : `⏰ ${t.why}. Decision expected by ${fdate(new Date(t.approveBy).toISOString().slice(0, 10))}.`; };
      ['rqO', 'rqU', 'rqE', 'rqM'].forEach(id => $('#' + id)?.addEventListener('change', tl));
    });
  };
  api.saveRequest = async () => {
    const err = $('#rqErr'), w = $$('[name=rqWho]').find(x => x.checked)?.value || 'family', out = w === 'outside';
    const occ = $('#rqO').value, amt = Math.round(+$('#rqA').value || 0), det = $('#rqD').value.trim();
    if (!occ) return err.textContent = 'Choose the occasion.'; if (!(amt > 0)) return err.textContent = 'Enter the amount needed.';
    const pmM = $('#rqPM')?.value || 'cash', payout = { method: pmM };
    if (pmM !== 'cash') {
      payout.title = $('#rqPT').value.trim();
      if (pmM === 'bank') {
        payout.bank = $('#rqPB').value.trim(); payout.number = $('#rqPK').value.replace(/[\s-]+/g, ''); payout.iban = $('#rqPI').value.replace(/\s+/g, '').toUpperCase();
        if (!payout.bank) return err.textContent = 'Write the bank name.';
        if (!/^\d{6,20}$/.test(payout.number)) return err.textContent = 'Write the bank account number (numbers only).';
        if (payout.iban && !/^PK\d{2}[A-Z]{4}\d{16}$/.test(payout.iban)) return err.textContent = 'The IBAN should look like PK36SCBL0000001123456702 (24 characters).';
      } else {
        payout.number = $('#rqPN').value.replace(/[\s-]+/g, '');
        if (!/^(\+92|0092|92|0)?3\d{9}$/.test(payout.number)) return err.textContent = 'Write the mobile account number, like 0300-1234567.';
      }
      if (!payout.title) return err.textContent = 'Write the account holder name.';
    }
    const urg = occ === 'medical' ? ($('#rqU')?.value || 'treat') : '', evd = (occ === 'marriage' || urg === 'op') ? ($('#rqE')?.value || '') : '';
    if ((occ === 'marriage' || urg === 'op') && !evd) return err.textContent = occ === 'marriage' ? 'Write the date of the wedding.' : 'Write the date of the operation.';
    const ru = ['medical', 'marriage'].includes(occ) ? ($('#rqR')?.value || '') : '';
    if (ru && ru <= today()) return err.textContent = 'The fund-raising date should be after today.';
    const agree = X().agreeVal?.(); if (X().agreeBox && !agree) return err.textContent = 'Please tick that you agree to the Terms and Conditions.';
    const base = { ...(agree ? { agree } : {}), uid: uid(), payout, occasion: occ, ...(ru ? { raiseUntil: ru } : {}), amountNeeded: amt, personalAmount: 0, details: det, status: 'pending', createdAt: now(), updatedAt: now(), ...(urg ? { urgency: urg, medType: $('#rqM')?.value || 'other', covered: Math.max(0, Math.round(+$('#rqCov')?.value || 0)) } : {}), ...(evd ? { eventDate: evd } : {}) };
    let data;
    if (out) {
      const name = $('#rqON').value.trim(); if (!name) return err.textContent = 'Write the name of the person.';
      data = { ...base, outside: true, outsider: { name, relation: $('#rqOR').value.trim(), city: $('#rqOC').value.trim() }, personName: name, personId: '', householdId: '' };
    } else if (w === 'any') {
      const id = $('#rqAP')?.value, p = allPeople().find(x => x.id === id); if (!p) return err.textContent = 'Choose the family member.';
      data = { ...base, outside: false, personId: p.id, personName: p.fullName, householdId: p.householdId, raisedFor: true, raisedByName: S.me?.name || '' };
    } else {
      const p = personById($('#rqP')?.value); if (!p) return err.textContent = 'Choose the family member.';
      data = { ...base, outside: false, personId: p.id, personName: p.fullName, householdId: p.householdId };
    }
    // a Trustee or Advisor who raises support for someone puts the file up themselves
    // a Trustee or Advisor who raises support for someone: the case is verified like any other, then put up
    if (isAdmin()) { const sg = suggestFor(data); if (sg) data.suggested = { total: sg.total, own: sg.own, family: sg.family, common: sg.common, gap: sg.gap, asked: data.amountNeeded, at: now() }; }
    try { await dbApi.set('requests', newId('requests'), data); closeDialog(); toast(out ? 'Withdrawal sent for approval.' : data.raisedFor ? 'Withdrawal raised. It goes through the normal approval.' : 'Withdrawal sent for approval.'); } catch (e) { err.textContent = friendly(e); }
  };

  /* ================= help plan: review and approve (admin) ================= */
  const x2ok = r => !!r.second && r.second.by !== r.dual?.by;
  const planFor = (r, skip = []) => {
    skip = [...skip, ...(X().fcRefused?.(r) || [])];   // v9.5: a child who objected is left out of the family share
    const p = personById(r.personId), { c, st } = fund();
    if (!p) return null;
    const fam = L.familyFor(c, p, S.persons, S.households);   // v9.5: children yes, grandchildren never
    const pl = L.helpPlan(c, st, p, r.occasion, r.amountNeeded, S.entries, fam, { skip });
    // a share used against an objection (medical emergency) is at most overrideMaxPct of that person's savings
    let cut = false;
    for (const f of pl.family) { const cs = X().fcOf?.(r.id, f.person.id); if (cs?.override) { const cap = X().overrideCap?.(f.person.id, f.balance) ?? f.balance; if (f.balance > cap) { f.balance = cap; cut = true; } if (f.amount > cap) f.amount = cap; } }
    if (cut) { pl.familyTotal = pl.family.reduce((a, f) => a + f.amount, 0); pl.familyAvailable = pl.family.reduce((a, f) => a + f.balance, 0); }
    return pl;
  };
  api.planFor = planFor;
  const RV = { skip: new Set() };
  api.reviewRequest = id => {
    const r = S.requests.find(x => x.id === id); if (!r) return;
    if (X().ownCase?.(r)) return X().ownCaseDialog?.(r);
    if (r.outside) return outsideReview(r);
    if (r.giveAmount) return giftReview(r);
    RV.skip = new Set(); RV.id = id; drawReview();
  };
  function drawReview() {
    const r = S.requests.find(x => x.id === RV.id); if (!r) return;
    const p = personById(r.personId), h = hhById(r.householdId), { c, st } = fund(), pl = planFor(r, [...RV.skip]);
    const el = pl?.el, pending = r.status === 'pending', vote = r.vote, voteInfo = X().voteBox?.(r) || '';
    const needsVote = pending && pl && needsVoteFor(c, pl.common) && (!vote || vote.status === 'cancelled');
    openDialog(`<div class="dh office-h"><div class="row" style="gap:12px;align-items:center">${X().seal?.('chair') || ''}<div><div class="xs mute" style="letter-spacing:.08em;text-transform:uppercase">Office of the Chairman</div><h3 style="margin:0">${esc(OCC[r.occasion] || '')} <span>request</span></h3></div></div><button type="button" data-act="close" aria-label="Close">✕</button></div>
     ${r.outside ? '' : (X().fileCover?.(r) || '') + (X().notingSheet?.(r) || '')}
     <div class="row">${avatar({ personId: r.personId, name: p?.fullName || r.personName }, 48)}<div class="kv sm" style="color:inherit;flex:1"><span>For</span><span>${esc(p?.fullName || r.personName || '')} ${p ? pcode(p) : ''}</span><span>Fund member</span><span>${p?.isMember ? 'Yes' : 'No (reduced limits)'}</span><span>Household</span><span>${esc(h?.name || '')}</span><span>Requested by</span><span>${esc(userName(r.uid))}</span><span>Sent</span><span class="dt">${esc(fdt(r.createdAt))}</span><span>Total needed</span><span>${rs(r.amountNeeded)}</span><span>Status</span><span>${esc(r.status)}</span></div></div>
     ${r.details ? `<div class="info">${esc(r.details)}</div>` : ''}
     ${r.raisedFor ? `<div class="sm"><span class="tag">Raised for them</span> <span>by</span> ${esc(r.raisedByName || userName(r.uid) || '')}</div>` : ''}
     ${pl && pending ? suggestHtml(suggestFor(r), r.amountNeeded) : ''}
     ${payoutHtml(r)}
     ${r.status === 'paid' ? `<div class="info sm">${r.receivedAt ? `✅ <span>The member confirmed the money arrived</span> <span class="dt">${esc(fdt(r.receivedAt))}</span>` : '⏳ <span>The member has not confirmed yet that the money arrived.</span>'}
       <div class="row" style="margin-top:6px"><label class="btn sm" style="cursor:pointer">🧾 <span>Attach the payout receipt</span><input type="file" id="rvRcpt" accept="image/*" hidden data-r="${esc(r.id)}"></label><button type="button" class="sm" data-act="rcptView" data-r="${esc(r.id)}">View receipt</button></div></div>` : ''}
     ${!pl ? '<div class="info bad">This person is no longer in the record.</div>' : `<div class="info"><b>Automatic plan</b>${pl.usePersonal ? '' : ' <span class="mute xs">(death and other help come only from the common fund)</span>'}
      <div class="li" style="padding:6px 0"><div class="t">1. <span>Own withdrawal (from their personal fund)</span><div class="mute xs"><span>available</span> ${num(pl.ownBalance)}</div></div><div class="a num">${num(pl.own)}</div></div>
      <div class="li" style="padding:6px 0;display:block"><div class="row" style="justify-content:space-between"><span>2. <span>Family contribution (from the family's personal funds)</span></span><b class="num">${num(pl.familyTotal)}</b></div>
       ${pl.family.length ? pl.family.map(f => `<label class="chk xs" style="margin:4px 0 0 14px"><input type="checkbox" data-famskip="${esc(f.person.id)}"${RV.skip.has(f.person.id) ? '' : ' checked'}${pending ? '' : ' disabled'}> ${esc(f.person.fullName)} <span class="mute">(${esc(REL[f.rel] || f.rel)}, <span>available</span> ${num(f.balance)})</span> <b class="num">${num(f.amount)}</b>${X().fcTag?.(r, p, f) || ''}</label>`).join('') + [...RV.skip].map(id => personById(id)).filter(Boolean).filter(x => !pl.family.some(f => f.person.id === x.id)).map(x => `<label class="chk xs" style="margin:4px 0 0 14px"><input type="checkbox" data-famskip="${esc(x.id)}"> ${esc(x.fullName)}</label>`).join('') : '<div class="mute xs" style="margin-left:14px">No close family members with a personal fund in the record.</div>'}</div>
      ${X().fcObjLines?.(r) || ''}
      <div class="li" style="padding:6px 0"><div class="t">3. <span>Common fund</span><div class="mute xs">${el?.ok ? `<span>up to</span> ${num(el.max)} · <span>Help Pool</span> ${num(st.pool)} · <span>budget left</span> ${num(st.budget)}` : '<span class="bad">' + esc(el?.reason || '') + '</span>'}</div></div><div class="a num">${num(pl.common)}</div></div>
      ${pl.gap > 0 ? `<div class="bad sm">${num(pl.gap)} <span>of the amount cannot be covered under the rules.</span></div>` : '<div class="ok sm">The whole amount is covered.</div>'}</div>`}
     ${voteInfo}
     ${pending && pl ? `<div class="fs">${field('rvOwn', 'From the own personal fund (Rs)', inp('rvOwn', pl.own || '', 'type="number" min="0"' + (pl.usePersonal && p?.isMember ? '' : ' disabled')))}${field('rvFam', 'From the close family\'s funds (Rs, shared as above)', inp('rvFam', pl.familyTotal || '', 'type="number" min="0"' + (pl.usePersonal && pl.familyAvailable ? '' : ' disabled')))}${field('rvAmt', vote?.status === 'decided' ? 'From the common fund, as the voters decided (Rs)' : 'From the common fund (Rs)', inp('rvAmt', vote?.status === 'decided' ? (vote.decided?.com || 0) : (pl.common || ''), 'type="number" min="0"'))}</div>
      <div class="yact chairact"><div class="ya-h">✍️ <span>Chairman's decision</span> <span class="xs mute">· <span>custodian of the fund: within your limit of the suggestion, with your remarks</span></span></div>
      ${field('rvNote', "Chairman's remarks (required, kept on the file and in the ledger)", `<textarea id="rvNote" maxlength="1000" rows="3"></textarea>`)}
      <div class="fs">${field('rvFee', 'Transfer charge, taken from the member\'s payout (Rs)', inp('rvFee', L.payoutFeeFor(c, r.payout?.method || 'bank', (pl?.common || 0) + (pl?.own || 0)), 'type="number" min="0"'))}${field('rvAcc', 'Paid from (account)', `<select id="rvAcc">${opt('', '— choose —', r.payout?.method || '')}${Object.entries({ raast: 'Raast (free)', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account (IBFT)', cash: 'Cash in hand' }).map(([k, l]) => opt(k, l, r.payout?.method || '')).join('')}</select>`)}</div>
      ${pending && !r.outside && ['medical', 'marriage'].includes(r.occasion) ? `<label class="chk sm"><input type="checkbox" id="rvRaise" checked> <span>If the approved amount is less than needed, open a family fund-raising for the rest</span></label>` : ''}
      <div class="row">${needsVote ? `<button class="pri" data-act="sendToVoters" data-r="${esc(r.id)}">Send to the voters</button>` : ''}<button class="${needsVote ? '' : 'pri'}" data-act="approveReq2" data-r="${esc(r.id)}">${vote && vote.status === 'open' ? 'Approve now (veto)' : vote?.status === 'decided' ? 'Final approval & record payment' : 'Approve & record payment'}</button>${r.outside ? '' : `<button data-act="sendBack" data-r="${esc(r.id)}" data-to="council">↩️ Back to the Advisors</button>${vote ? `<button data-act="sendBack" data-r="${esc(r.id)}" data-to="trustees">↩️ Back to the Trustees</button>` : ''}<button data-act="sendBack" data-r="${esc(r.id)}" data-to="verify">🔎 Verify again</button>`}<button class="danger" data-act="rejectReq2" data-r="${esc(r.id)}">${vote && vote.status !== 'cancelled' && (vote.yes || 0) > 0 ? '❌ Decline (veto)' : '❌ Decline'}</button></div>
      <p class="xs mute" style="margin:0">✅ <span>Payment is recorded with receipts.</span> ↩️ <span>The file goes back to the Advisors for advice, or to the Trustees for a new vote, with your remarks; votes so far stay on the noting sheet.</span> <span>You can approve or decline at any stage.</span> ❌ <span>The member is told your remarks.</span></p></div>
      ${needsVote ? `<p class="mute xs" style="margin:0"><span>The voters decide first on the common fund part only</span> (${rs(pl.common)})<span>: the own withdrawal and the family contribution need no vote. A voting window opens by itself; each voter gives a vote, an amount and an opinion. The decided amount then comes to you for final approval. As custodian you can approve, change or decline at any time.</span></p>` : ''}` : ''}
     <p class="err" id="rvErr"></p>`, d => {
      d.querySelectorAll('[data-famskip]').forEach(x => x.addEventListener('change', () => { if (x.checked) RV.skip.delete(x.dataset.famskip); else RV.skip.add(x.dataset.famskip); drawReview(); }));
    });
  }
  // pays out a plan: one ledger entry per source, each with its own receipt; notifies the people whose funds were used
  async function executePlan(r, pl, amounts, note, opts = {}) {
    const p = personById(r.personId), code = r.id.slice(0, 6).toUpperCase(), ids = [];
    { const { c, st } = fund(); const hm = amounts.com > 0 ? L.headMsg(c, S.entries, st, r.occasion, r.outside, amounts.com) : ''; if (hm) throw new Error(hm); if (amounts.com > 0 && amounts.com > L.caseCeiling(c, st)) throw new Error(`No single case can take more than ${rs(L.caseCeiling(c, st))} (${Math.round((c.caseMaxPct ?? 0.2) * 100)}% of the Help Pool), so the fund can still meet the next emergency. The % is in Fund settings.`); }
    let famLeft = amounts.fam;
    const famParts = [];
    if (famLeft > 0) {
      const fam = pl.family.filter(f => f.balance > 0), tot = fam.reduce((a, f) => a + f.balance, 0);
      if (amounts.fam > tot) throw new Error(`The ticked family funds have only ${rs(tot)}.`);
      for (const f of fam) { const v = Math.min(f.balance, Math.floor(amounts.fam * f.balance / tot)); famParts.push({ f, v }); famLeft -= v; }
      for (const x of famParts.slice().sort((a, b) => (b.f.balance - b.v) - (a.f.balance - a.v))) { if (famLeft <= 0) break; const add = Math.min(famLeft, x.f.balance - x.v); x.v += add; famLeft -= add; }
    }
    if (amounts.own > 0) ids.push(await addEntry({ id: r.id + '-p', type: 'persWithdraw', date: today(), amount: amounts.own, ...(opts.payFee && !(amounts.com > 0) ? { payFee: opts.payFee } : {}), personId: p.id, occasion: r.occasion, requestId: r.id, forPersonId: p.id, account: r.payout?.method || '', note: `Request ${code}: own fund` }));
    let i = 0;
    for (const { f, v } of famParts) if (v > 0) ids.push(await addEntry({ id: r.id + '-f' + (i++), type: 'persWithdraw', date: today(), amount: v, personId: f.person.id, occasion: r.occasion, requestId: r.id, forPersonId: p.id, forPersonName: p.fullName, famLoan: true, account: r.payout?.method || '', note: `Request ${code}: for ${p.fullName}` }));
    if (amounts.com > 0) ids.push(await addEntry({ id: r.id + '-h', type: 'help', date: today(), amount: amounts.com, ...(opts.payFee ? { payFee: opts.payFee } : {}), personId: p.id, account: r.payout?.method || '', occasion: r.occasion, requestId: r.id, override: !!opts.override, note: (opts.extra?.chairOwn ? "Chairman's own case. " : '') + (opts.extra?.chairDirect ? 'Direct approval by the Chairman. ' : '') + `Request ${code}` + (opts.byVoters ? ' · approved by the voters' : '') + (opts.overrideRec ? " · Chairman's decision" : '') }));
    const famPaid = famParts.reduce((a, x) => a + x.v, 0), total = amounts.own + famPaid + amounts.com;
    if (opts.overrideRec) await dbApi.setSub('requests', r.id, 'desk', 'chair', { ...opts.overrideRec, at: now() }).catch(() => {});
    const famLoans = famParts.filter(x => x.v > 0).map(x => ({ lender: x.f.person.id, lenderName: x.f.person.fullName, amount: x.v }));
    await dbApi.update('requests', r.id, { status: 'paid', approvedAmount: total, entryIds: ids, ...(famLoans.length ? { famLoans } : {}), adminNote: note || '', decidedAt: now(), decidedBy: uid(), decidedByVoters: !!opts.byVoters || r.vote?.status === 'decided', ...(opts.overrideRec ? { chairDecision: { at: Date.now() } } : {}), ...(opts.extra || {}), plan: { own: amounts.own, family: famParts.filter(x => x.v > 0).map(x => ({ personId: x.f.person.id, name: x.f.person.fullName, amount: x.v })), common: amounts.com }, ...(r.vote ? { 'vote.status': opts.byVoters || r.vote.status === 'decided' ? 'approved' : r.vote.status === 'open' ? 'overruled' : r.vote.status } : {}), inVote: false, updatedAt: now() });
    X().notify?.(r.uid, 'Your withdrawal was approved', `${OCC[r.occasion] || ''} for ${p.fullName}: ${rs(total)}${opts.byVoters ? ', approved by the voters' : ''}. ${[amounts.own ? rs(amounts.own) + ' from the own personal fund' : '', famPaid ? rs(famPaid) + ' from the close family\'s personal funds' : '', amounts.com ? rs(amounts.com) + ' from the common fund' : ''].filter(Boolean).join(', ')}.`, 'request');
    if (r.putUp?.by && r.putUp.action !== 'return') X().notify?.(r.putUp.by, 'The Chairman approved the file you put up', `${OCC[r.occasion] || ''} for ${p.fullName}: ${rs(total)} approved.${opts.overrideRec ? ' Chairman\'s decision: ' + (opts.overrideRec.note || '') : ''}`, 'request', `pud-${r.id}`);
    if (r.raisedFor) { const o = fundOwnerUid(p); if (o && o !== r.uid) X().notify?.(o, 'The family stands with you', `${OCC[r.occasion] || ''} for ${p.fullName}: ${rs(total)} approved from the fund. The receipts are under Pay.`, 'request'); }
    const owners = new Map();
    for (const { f, v } of famParts) if (v > 0) { const o = fundOwnerUid(f.person); if (o && o !== r.uid) owners.set(o, [...(owners.get(o) || []), `${rs(v)} from ${f.person.fullName}`]); }
    if (!opts.noRaise) await api.autoRaise(r, p, total);
    for (const [o, lines] of owners) X().notify?.(o, 'Your family contribution was used', `For the ${(OCC[r.occasion] || '').toLowerCase()} of ${p.fullName}: ${lines.join(', ')}. JazakAllah. The receipts are under Pay.`, 'request');
    return ids;
  }
  api.executePlan = executePlan;
  // v9.4: for a marriage or a medical case, when the approved amount is less than what is needed, a family
  // fund-raising opens by itself for the rest. The money is kept apart from the common fund and goes only to this.
  api.autoRaise = async (r, p, total) => {
    try {
      if (!isAdmin() || r.outside || !['medical', 'marriage'].includes(r.occasion)) return;
      const gap = Math.floor(((+r.amountNeeded || 0) - (+total || 0)) / 100) * 100; if (gap < 1000) return;
      const fid = 'rq-' + r.id; if ((S.funds || []).some(f => f.id === fid)) return;
      const name = p?.fullName || r.personName || '', what = r.occasion === 'marriage' ? `Marriage of ${name}` : `Medical treatment of ${name}`;
      const ev = r.raiseUntil && r.raiseUntil > today() ? r.raiseUntil : r.eventDate && r.eventDate > today() ? r.eventDate : L.toISO(new Date(Date.now() + 30 * 864e5));
      await dbApi.set('specialFunds', fid, { kind: r.occasion, title: what, purpose: 'The family fund has given its share, and the family gives the rest. Every gift here goes only to this.', target: gap, deadline: ev, status: 'collecting', requestId: r.id, personId: r.personId || '', auto: true, direct: true, beneficiaryUid: r.uid || '', createdAt: now(), createdBy: uid() });
      const po = r.payout || { method: 'cash' }; await dbApi.setSub('specialFunds', fid, 'pay', 'acct', { method: po.method || 'cash', title: po.title || '', number: po.number || '', bank: po.bank || '', iban: po.iban || '' });
      X().notify?.('all', `🤝 ${what}`, `The family fund has given its share, and ${rs(gap)} is still needed. Open it on Home to see how to give; the money goes straight to the family.`, 'fund', 'raise-' + r.id);
      toast(`A family fund-raising for the remaining ${rs(gap)} has been opened.`);
    } catch (e) { console.warn('auto fund-raising', e); }
  };
  ACT.approveReq2 = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), err = $('#rvErr'); err.textContent = '';
    const pl = planFor(r, [...RV.skip]), { c, st } = fund(); if (!pl) return err.textContent = 'This person is no longer in the record.';
    const own = Math.round(+$('#rvOwn').value || 0), fam = Math.round(+$('#rvFam').value || 0), com = Math.round(+$('#rvAmt').value || 0), note = $('#rvNote').value.trim();
    if (!note) return err.textContent = 'Write your remarks. They are kept on the file and in the ledger.';
    if (!(own + fam + com > 0)) return err.textContent = 'Enter the amount to pay.';
    if (own > pl.ownBalance) return err.textContent = `The own personal fund has only ${rs(pl.ownBalance)}.`;
    if (fam > pl.familyAvailable) return err.textContent = `The ticked family funds have only ${rs(pl.familyAvailable)}.`;
    if ((own || fam) && !pl.usePersonal) return err.textContent = 'Personal funds can be used only for a medical emergency or marriage.';
    if (fam > 0) { const miss = X().fcMissing?.(r, pl) || []; if (miss.length) return err.textContent = `Waiting for ${miss.join(', ')} to allow the share from their own fund. Untick them or wait for their answer.`; }
    const feeNow = Math.max(0, Math.round(+$('#rvFee')?.value || 0));
    if (com > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    if (feeNow >= own + fam + com) return err.textContent = 'The transfer charge cannot be more than the payout.';
    // the Chairman is the custodian: any amount can be approved against the suggestion, the vote or the limits,
    // but then the box must be ticked and a reason written, and it is recorded on the request and in the ledger
    const sug = suggestFor(r)?.common ?? pl.common, dec = r.vote?.status === 'decided' ? (r.vote.decided?.com || 0) : null;
    const against = [com > 0 && (!pl.el?.ok || com > pl.el.max) ? 'above the normal limit' : '', com !== sug ? 'different from the system suggestion' : '', dec !== null && com !== dec ? 'different from the voters\' decision' : '', r.vote?.status === 'open' ? 'before the voting ended' : ''].filter(Boolean);
    const stg = X().stageOf?.(r), direct = stg === 'verify' ? 'without verification' : stg === 'recommend' ? 'before the officials put it up' : '', chairOwn = !!X().isChairCase?.(r);
    if (direct) against.push(direct);
    { const base = dec !== null ? dec : sug, a = L.authorityRange(c, 'chair', base);   // v9.5: the Chairman too stays within his % of the suggestion or the voters' decision
      if (com > 0 && base > 0 && (com < a.min || com > a.max)) return err.textContent = `As Chairman you can set the common-fund amount between ${rs(a.min)} and ${rs(a.max)} (${a.pct}% either side of ${rs(base)}). Advice: pay ${rs(Math.min(Math.max(com, a.min), a.max))} from the common fund and let the family fund-raising cover the rest. The % is in Fund settings.`; }
    const ov = against.some(a => a !== 'different from the system suggestion');
    if (ov && !window.confirm(`Chairman's decision: ${against.join(', ')}. Pay ${rs(com)} from the common fund? Your remarks are kept on the file and in the ledger.`)) return;
    if (r.vote?.status === 'open' && !window.confirm('The voters are still deciding. Approve now with your veto?')) return;
    const ovRec = ov || against.some(a => a !== 'different from the system suggestion') ? { com, suggested: sug, decided: dec, limit: pl.el?.ok ? pl.el.max : 0, why: against, note, by: uid(), at: Date.now() } : null;
    // v9.5: above dualAbove a second approval by a Trustee is needed before the money is released (it protects the Custodian too)
    const dualAt = +(c.dualAbove ?? 50000);
    if (dualAt > 0 && own + fam + com > dualAt && !(r.second?.ok && r.dual)) {
      const dual = { own, fam, com, note, fee: feeNow, acc: $('#rvAcc')?.value || '', skip: [...RV.skip], noRaise: $('#rvRaise') ? !$('#rvRaise').checked : false, ovRec: ovRec || null, by: uid(), name: S.me?.name || '', at: Date.now() };
      try { await dbApi.update('requests', r.id, { dual, second: null, updatedAt: now() });
        for (const u of S.users.filter(u => u.status === 'approved' && u.founder && u.uid !== uid() && !(r.excl || []).includes(u.uid))) X().notify?.(u.uid, '✍️ A second approval is needed', `${OCC[r.occasion] || 'Support'} for ${r.personName || ''}: the Chairman approved ${rs(own + fam + com)}. One Trustee's approval releases it.`, 'request', 'dual-' + r.id);
        closeDialog(); toast(`Approved. Above ${rs(dualAt)} one Trustee's second approval is needed; the money is released then.`); } catch (e) { err.textContent = friendly(e); }
      return;
    }
    await busy(t, async () => {
      try { const tagTxt = `${chairOwn ? "Chairman's own case. " : ''}${direct ? 'Direct approval by the Chairman. ' : ''}`;
        const ids = await executePlan(r, pl, { own, fam, com }, tagTxt + (ovRec ? `Chairman's decision: ${note}` : note), { payFee: feeNow, override: !!ovRec, overrideRec: ovRec, extra: { ...(chairOwn ? { chairOwn: true } : {}), ...(direct ? { chairDirect: direct } : {}) }, noRaise: $('#rvRaise') ? !$('#rvRaise').checked : false });
        if (direct || chairOwn) for (const u of S.users.filter(u => u.status === 'approved' && u.uid !== uid() && (u.founder || (u.voting && !u.lapsed) || u.advisor || u.verifier))) X().notify?.(u.uid, chairOwn ? "Chairman's own case approved" : 'Approved directly by the Chairman', `${OCC[r.occasion] || 'Support'} for ${r.personName || ''}: ${rs(own + fam + com)}${direct ? ' (' + direct + ')' : ''}. Remarks: ${note.slice(0, 120)}`, 'request', `cd-${r.id}-${u.uid}`); await chairRemark(r, 'approve', note, own + fam + com);
        const acc = $('#rvAcc')?.value || r.payout?.method || '';
        await dbApi.update('requests', r.id, { ...(acc ? { payAccount: acc } : {}), payFee: feeNow, netPaid: own + fam + com - feeNow }).catch(() => {});
        closeDialog(); toast('Payment recorded. Receipts created.'); if (ids.length) setTimeout(() => openReceipt(ids[ids.length - 1]), 400); }
      catch (e) { err.textContent = friendly(e); }
    });
  };
  const chairRemark = (r, action, note, amount) => r.outside ? Promise.resolve() : dbApi.setSub('requests', r.id, 'remarks', newId('remarks'), { uid: uid(), name: S.me?.name || '', title: L.CHAIR_TITLE.en, action, note, amount: Math.max(0, +amount || 0), at: now() }).catch(() => {});
  // send the file back to the officials for review: votes so far are kept on the noting sheet, then a new round starts
  ACT.rcptView = async t => { const d = await dbApi.get('payoutFiles', t.dataset.r).catch(() => null); if (!d?.img) return toast('No receipt attached yet.'); window.open(d.img, '_blank'); };
  document.addEventListener('change', async ev => { const el = ev.target; if (el?.id !== 'rvRcpt' || !el.files?.[0]) return; try { const img = await X().smallPicture(el.files[0], 1000, 350000); await dbApi.set('payoutFiles', el.dataset.r, { img, by: uid(), at: now() }); toast('Receipt attached.'); } catch (e) { toast('This picture could not be attached.'); } });
  // v9.5: one way to send a file back: to the Advisors, to the voters, or for verification again; by the Chairman or a Trustee
  async function doSendBack(r, to, note, who) {
        const toTrustees = to === 'trustees';
        const rmk = (action, n) => who ? dbApi.setSub('requests', r.id, 'remarks', newId('remarks'), { uid: uid(), name: who.name, title: L.TRUSTEE_TITLE.en, action, note: n, amount: 0, at: now() }).catch(() => {}) : chairRemark(r, action, n, 0);
        const vs = (S.reqVotes[r.id] || []).map(v => ({ uid: v.uid, name: v.name || userName(v.uid), choice: v.choice, amount: v.amount || 0, comment: v.comment || '', at: v.at, round: (r.round || 1) }));
        // clear every vote of this round (each voter's vote document is named by their id), so they can vote again
        for (const vid of new Set([...(r.vote?.voters || []), ...(S.reqVotes[r.id] || []).map(v => v.id || v.uid)])) if (vid) await dbApi.remove(`requests/${r.id}/votes`, vid).catch(() => {});
        const past = [...(r.pastVotes || []), ...((S.reqDesk || {})[r.id]?.past?.votes || []), ...vs];
        await dbApi.setSub('requests', r.id, 'desk', 'past', { votes: past, at: now() });
        if (to === 'verify') {
          await dbApi.update('requests', r.id, { verify: { status: 'again', note, by: [], at: now() }, putUp: null, escalate: { ...(r.escalate || {}), verify: false }, vote: null, inVote: false, pastVotes: [], round: (r.round || 1) + 1, restartAt: now(), toChair: null, sentBack: r.sentBack ? { ...r.sentBack, note: '', done: true } : null, updatedAt: now() });
          S.reqVotes[r.id] = [];
          await rmk('back', `Sent for verification again: ${note}`);
          for (const o of X().verifiersFor?.({ ...r, verify: { status: 'again', by: [] } }) || []) X().notify?.(o, `Please verify again: ${OCC[r.occasion] || ''} for ${r.personName || ''}`, `${who ? who.name : 'The Chairman'}: ${note}`, 'request', `rever-${r.id}-${r.round || 1}-${o}`);
          return;
        }
        if (toTrustees) {
          // a new vote by the Trustees on the same amount; the Chairman's remarks are on the file
          const am = { own: r.vote.own || 0, fam: r.vote.fam || 0, com: r.vote.com || 0, skip: r.vote.skip || [] };
          await dbApi.update('requests', r.id, { vote: null, inVote: false, pastVotes: [], round: (r.round || 1) + 1, restartAt: now(), toChair: null, sentBack: r.sentBack ? { ...r.sentBack, note: '', done: true } : null, updatedAt: now() });
          S.reqVotes[r.id] = [];
          await rmk('back', note);
          await X().openVote?.({ ...r, round: (r.round || 1) + 1 }, am, { quiet: true });
        } else {
          await dbApi.update('requests', r.id, { putUp: { by: uid(), name: '', title: '', note: '', amount: 0, at: now(), action: 'back' }, vote: null, inVote: false, pastVotes: [], round: (r.round || 1) + 1, restartAt: now(), toChair: null, sentBack: r.sentBack ? { ...r.sentBack, note: '', done: true } : null, updatedAt: now() });
          S.reqVotes[r.id] = [];
          await rmk('back', note);
          for (const o of X().councilOf?.({ ...r, putUp: { action: 'back' } }) || []) X().notify?.(o, `File sent back for your advice: ${OCC[r.occasion] || ''} for ${r.personName || ''}`, `${who ? who.name + ' (Trustee)' : "The Chairman's remarks"}: ${note}`, 'request', `back-${r.id}-${r.round || 1}-${o}`);
        }
  }
  api.doSendBack = doSendBack;
  ACT.sendBack = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), note = $('#rvNote').value.trim(), err = $('#rvErr'); if (!r) return;
    if (!note) return err.textContent = 'Write what should be reviewed. Your remarks go on the file.';
    const to = t.dataset.to === 'trustees' ? 'trustees' : t.dataset.to === 'verify' ? 'verify' : 'advisors';
    if (to === 'trustees' && !r.vote) return err.textContent = 'This file has not been with the Trustees yet. Send it back to the Advisors instead.';
    if (!window.confirm(to === 'trustees' ? 'Send this file back to the Trustees for a new vote, with your remarks?' : to === 'verify' ? 'Send this file for verification again, with your remarks?' : 'Send this file back to the Advisors for their advice again, with your remarks?')) return;
    await busy(t, async () => { try { await doSendBack(r, to, note); closeDialog(); toast('Sent back for review.'); } catch (e) { err.textContent = friendly(e); } });
  };
  ACT.rejectReq2 = async t => {
    const r = S.requests.find(x => x.id === t.dataset.r), note = $('#rvNote').value.trim(); if (!note) return $('#rvErr').textContent = 'Write a short reason in the note.';
    if (r.vote && (r.vote.yes || 0) > 0 && !window.confirm('Some voters approved this. Decline it with your veto?')) return;
    try { await dbApi.update('requests', r.id, { status: 'rejected', adminNote: note, decidedAt: now(), decidedBy: uid(), inVote: false, ...(r.vote ? { 'vote.status': 'vetoed' } : {}), updatedAt: now() }); chairRemark(r, 'decline', note, 0); X().notify?.(r.uid, 'Your withdrawal was not approved', note, 'request'); if (r.putUp?.by) X().notify?.(r.putUp.by, 'The Chairman declined the file you put up', `${r.personName || ''}: ${note}`, 'request', `pud-${r.id}`); closeDialog(); toast('Withdrawal marked as not approved.'); } catch (e) { $('#rvErr').textContent = friendly(e); }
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

  /* ================= help for someone outside the family: only the Chairman decides ================= */
  function outsideReview(r) {
    const { c, st } = fund(), main = superAdmin(), o = r.outsider || {};
    openDialog(`<div class="dh"><h3>Help outside the family</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="kv sm" style="color:inherit"><span>For</span><span>${esc(o.name || r.personName || '')}</span><span>Who they are</span><span>${esc(o.relation || '')}</span><span>City</span><span>${esc(o.city || '')}</span><span>Occasion</span><span>${esc(OCC[r.occasion] || '')}</span><span>Requested by</span><span>${esc(userName(r.uid))}</span><span>Sent</span><span class="dt">${esc(fdt(r.createdAt))}</span><span>Amount asked</span><span>${rs(r.amountNeeded)}</span><span>Status</span><span>${esc(r.status)}</span></div>
     ${r.details ? `<div class="info">${esc(r.details)}</div>` : ''}
     ${r.status === 'pending' ? suggestHtml(suggestFor(r), r.amountNeeded) + (X().riskBox?.(r, r.amountNeeded) || '') : ''}${payoutHtml(r)}
     <div class="info">Only from the common fund. <span>Help Pool</span> ${rs(st.pool)} · <span>budget left this year</span> ${rs(st.budget)}${c.outsideMax ? ` · <span>warning above</span> ${rs(c.outsideMax)}` : ''}</div>
     ${r.status === 'pending' ? (main ? `<div class="fs">${field('oxAmt', 'Pay from the common fund (Rs)', inp('oxAmt', Math.min(r.amountNeeded, st.pool), 'type="number" min="1"'))}${field('oxNote', 'Note', inp('oxNote', ''))}</div>
       <div class="row"><button class="pri" data-act="outsideOk" data-r="${esc(r.id)}">Approve & record payment</button><button class="danger" data-act="outsideNo" data-r="${esc(r.id)}">Not approve</button></div>` : '<p class="sm mute">Only the Chairman decides help for people outside the family.</p>') : ''}
     <p class="err" id="oxErr"></p>`);
  }
  ACT.outsideOk = async t => {
    if (!superAdmin()) return;
    const r = S.requests.find(x => x.id === t.dataset.r), { c, st } = fund(), amt = Math.round(+$('#oxAmt').value || 0), note = $('#oxNote').value.trim(), err = $('#oxErr');
    if (!(amt > 0)) return err.textContent = 'Enter the amount.';
    if (amt > st.pool) return err.textContent = `The Help Pool has only ${rs(st.pool)}.`;
    { const hm = L.headMsg(c, S.entries, st, r.occasion, true, amt); if (hm) return err.textContent = hm; }
    if (amt > L.caseCeiling(c, st)) return err.textContent = `No single case can take more than ${rs(L.caseCeiling(c, st))} (${Math.round((c.caseMaxPct ?? 0.2) * 100)}% of the Help Pool), so the fund can still meet the next emergency. The % is in Fund settings.`;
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

  /* ================= Chairman's rights: hand over at any time, and a secret successor ================= */
  // system/owner      = { uid, name, email, since, lastActiveAt, history[], regentForPersonId, regentForName, regentUntilMs }
  // system/heir       = SECRET, only the Chairman reads it: { nomineeUid, nomineeName, sonPersonId, brotherPersonId,
  //                      heirUid, heirName, heirKind, regentForPersonId, regentForName, regentUntilMs, need, graceDays, history[] }
  // system/succession = what everyone may see: { confirms[], startedAt, need, graceDays, resetAt, done, doneAt, newName }
  // Rule: the Chairman may name a successor at any time (or hand over at once). If he names nobody, his eldest son takes
  // over; if that son is under 18, the Chairman's brother holds the Chairmanship until the son turns 18, then the son takes
  // over. The app cannot know of a death, so the Trustees confirm it in the app; once enough of them have, and the waiting
  // days have passed without the Chairman opening the app, the secret successor can take over. Nobody, not even the
  // Trustees, sees who it is until then: the rules let only that one person through.
  const myHhIds = () => S.households.filter(h => h.ownerUid === uid()).map(h => h.id);
  const alive = p => p && !p.deathDate;
  const byAge = (a, b) => String(a.dob || '9999') < String(b.dob || '9999') ? -1 : 1;
  const ageMs = p => { const t = Date.parse(p?.dob || ''); return isNaN(t) ? null : t; };
  api.chairSons = () => { const hs = myHhIds(); return S.persons.filter(p => alive(p) && p.gender !== 'Female' && ((hs.includes(p.householdId) && p.relation === 'Son') || (p.relation === 'Head' && hs.includes(hhById(p.householdId)?.parentHouseholdId)))).sort(byAge); };
  api.chairBrothers = () => {
    const hs = myHhIds(), me = S.persons.find(p => p.userUid === uid()), parentHh = hhById(me?.householdId)?.parentHouseholdId || '';
    return S.persons.filter(p => alive(p) && p.gender !== 'Female' && p.userUid !== uid() && ((hs.includes(p.householdId) && p.relation === 'Brother') || (parentHh && p.householdId === parentHh && p.relation === 'Son') || (parentHh && p.relation === 'Head' && hhById(p.householdId)?.parentHouseholdId === parentHh && p.householdId !== me?.householdId))).sort(byAge);
  };
  const eighteenth = p => { const t = ageMs(p); if (t === null) return 0; const d = new Date(t); d.setFullYear(d.getFullYear() + 18); return d.getTime(); };
  // who would take over today, worked out from the Chairman's secret choices and the family record
  api.heirNow = h => {
    h = h || S.heir || {}; const users = S.users.filter(u => u.status === 'approved');
    if (h.nomineeUid && users.some(u => u.uid === h.nomineeUid)) return { kind: 'nominee', uid: h.nomineeUid, name: h.nomineeName || userName(h.nomineeUid) };
    const sons = api.chairSons(), son = sons.find(p => p.id === h.sonPersonId) || sons[0];
    const adult = son && L.isAdultNow(son) && son.dob;
    if (son && adult && son.userUid) return { kind: 'son', uid: son.userUid, name: son.fullName, son };
    const bros = api.chairBrothers(), bro = bros.find(p => p.id === h.brotherPersonId) || bros.find(p => p.userUid) || bros[0];
    if (bro?.userUid) return { kind: 'brother', uid: bro.userUid, name: bro.fullName, son, bro, regentForPersonId: son ? son.id : '', regentForName: son ? son.fullName : '', regentUntilMs: son ? (adult ? Date.now() : eighteenth(son)) : 0 };
    return { kind: 'none', son, bro, why: !son && !bro ? 'No son or brother is in your family record.' : son && !adult ? `Your eldest son ${son.fullName} is under 18 and no brother with an own login is in the record.` : 'Neither your eldest son nor a brother has an own login linked in the family record.' };
  };
  const trusteeCount = () => S.users.filter(u => u.status === 'approved' && u.founder && u.uid !== uid()).length;
  api.ownerTasks = async () => {
    if (!S.ownerLoaded || !S.me) return;
    const o = S.owner;
    if (!o && ctx.emailAdmin()) {   // first start: the Chairman email creates the record
      if (api._creating) return; api._creating = true;
      try { await dbApi.set('system', 'owner', { uid: uid(), name: S.me.name || 'Junaid Khan', email: S.au.email, since: now(), lastActiveAt: now(), history: [] }); } catch (e) { console.error(e); }
      return;
    }
    if (!o || o.uid !== uid()) return;
    // v9.5: the Trustees can see when the Chairman was last here (not the owner record itself), and who is next in seniority
    try {
      const seen = S.chairSeen || {}; if (!seen.at || Date.now() - L.toMs(seen.at) > 6 * 3600e3 || (+seen.awayUntil || 0) !== (+o.awayUntil || 0)) await dbApi.set('system', 'chairSeen', { at: now(), awayUntil: +o.awayUntil || 0 });
      const since = u => (S.entries.filter(e => !e.cancelled && e.uid === u.uid && e.type === 'founderFee').map(e => e.date).sort()[0]) || String(L.toMs(u.createdAt) ? new Date(L.toMs(u.createdAt)).toISOString().slice(0, 10) : '9999');
      const order = S.users.filter(u => u.status === 'approved' && u.founder && u.uid !== uid()).sort((a, b) => since(a).localeCompare(since(b)) || String(a.name).localeCompare(String(b.name))).map(u => u.uid);
      const want = { first: order[0] || '', second: order[1] || '', third: order[2] || '' };
      if (['first', 'second', 'third'].some(k => (S.actOrder?.[k] || '') !== want[k])) await dbApi.set('system', 'actingOrder', want);
      if (!(+o.awayUntil > Date.now())) for (const u of S.users.filter(u => u.acting && u.uid !== uid())) { try { await dbApi.update('users', u.uid, { role: 'member', acting: false, actingEndedAt: now() }); } catch (e) {} }
      if (S.acting?.uid && !(+o.awayUntil > Date.now())) { const who = S.acting.name || ''; await dbApi.remove('system', 'acting'); X().notify?.('all', 'The Chairman is back', `The Chairman is using the app again${who ? `; ${who}'s time as acting Chairman has ended` : ''}.`, 'info', 'act-end-' + Date.now()); }
    } catch (e) { console.warn('acting setup', e?.code || e); }
    if (!api._heirSub) { api._heirSub = 1; S.unsub.push(dbApi.listenDoc('system', 'heir', d => { S.heir = d; S.heirLoaded = true; schedule(); api.successionTasks(); }, () => { S.heirLoaded = true; })); }
    const last = L.toMs(o.lastActiveAt);
    if (Date.now() - last > 6 * 3600e3 || o.claimBy || o.heirUid) { try { await dbApi.update('system', 'owner', { lastActiveAt: now(), claimBy: '', claimAt: null, ...(o.heirUid ? { heirUid: '', heirName: '' } : {}) }); } catch (e) { console.error(e); } }
    if (o.heirUid && !api._migrated) { api._migrated = 1; try { await dbApi.set('system', 'heir', { ...(S.heir || {}), nomineeUid: o.heirUid, nomineeName: o.heirName || '' }); } catch (e) { console.error(e); } }   // the old visible heir becomes the secret nominee
  };
  // the Chairman's app keeps the secret successor up to date, and cancels any death report while he is alive
  api.successionTasks = async () => {
    if (!superAdmin() || !S.heirLoaded || !S.persons.length) return;
    const h = S.heir || {}, w = api.heirNow(h), need = Math.max(1, Math.min(trusteeCount() || 1, +h.needSet || Math.ceil((trusteeCount() || 1) / 2))), grace = Math.max(3, Math.min(60, +h.graceDays || 7));
    const want = { heirUid: w.uid || '', heirName: w.name || '', heirKind: w.kind, regentForPersonId: w.regentForPersonId || '', regentForName: w.regentForName || '', regentUntilMs: w.regentUntilMs || 0, need, graceDays: grace };
    if (Object.keys(want).some(k => (h[k] ?? '') !== want[k])) { try { await dbApi.set('system', 'heir', { ...h, ...want }); } catch (e) { console.error(e); } }
    const sc = S.succession;
    if (sc && (sc.confirms || []).length && !sc.done) {
      // a takeover has happened if the owner changed after the reports started; otherwise the Chairman is alive: cancel
      try { await dbApi.set('system', 'succession', { confirms: [], startedAt: null, need, graceDays: grace, resetAt: now(), done: false }); } catch (e) { console.error(e); }
      for (const u of S.users.filter(u => u.founder && u.uid !== uid())) X().notify?.(u.uid, 'The Chairman is active', 'The Chairman has opened the app, so the report about the Chairmanship is cancelled.', 'info', `succ-reset-${Date.now()}-${u.uid}`);
    } else if (!sc || sc.need !== need || sc.graceDays !== grace) { try { await dbApi.set('system', 'succession', { confirms: [], startedAt: null, ...(sc || {}), need, graceDays: grace, done: false }); } catch (e) { console.error(e); } }
  };
  // after a takeover: the new Chairman's app writes what everyone may now know, and the regency if there is one
  api.afterTakeover = async () => {
    const o = S.owner, sc = S.succession; if (!superAdmin() || !o || !sc || sc.done || !(sc.confirms || []).length || !S.heirLoaded) return;
    if (L.toMs(o.since) < L.toMs(sc.startedAt)) return;
    const h = S.heir || {};
    try {
      await dbApi.update('system', 'owner', { regentForPersonId: h.regentForPersonId || '', regentForName: h.regentForName || '', regentUntilMs: +h.regentUntilMs || 0 });
      await dbApi.set('system', 'succession', { confirms: [], startedAt: null, need: sc.need, graceDays: sc.graceDays, done: true, doneAt: now(), newName: S.me.name, regentForPersonId: h.regentForPersonId || '', regentForName: h.regentForName || '', regentUntilMs: +h.regentUntilMs || 0 });
      await dbApi.set('system', 'heir', { history: [...(h.history || []), { at: new Date().toISOString(), what: `Took over: ${S.me.name}` }].slice(-30) });
      X().notify?.('all', 'New Chairman', `${S.me.name} now holds the Chairmanship of the Family Welfare Fund${h.regentForName ? `, on behalf of ${h.regentForName} until they are 18` : ''}.`, 'info', 'succ-done-' + Date.now());
    } catch (e) { console.error(e); }
  };
  const succOpen = () => { const sc = S.succession; if (!sc || sc.done || !sc.need) return false; return (sc.confirms || []).length >= sc.need && Date.now() > L.toMs(sc.startedAt) + (+sc.graceDays || 7) * 864e5; };
  const regentDue = () => { const sc = S.succession, me = S.persons.find(p => p.userUid === uid()) || null; return !!(sc?.done && sc.regentForPersonId && me && me.id === sc.regentForPersonId && Date.now() > (+sc.regentUntilMs || 0) && !superAdmin()); };
  api.heirCanClaim = () => !superAdmin() && (succOpen() || regentDue());
  // the Trustees' card: confirm the Chairman's death (never shows who the successor is)
  api.successionCard = () => {
    const sc = S.succession; if (!S.me?.founder || superAdmin() || !sc) return '';
    const n = (sc.confirms || []).length, mine = (sc.confirms || []).includes(uid()), ends = sc.startedAt ? L.toMs(sc.startedAt) + (+sc.graceDays || 7) * 864e5 : 0;
    if (!n) return `<details class="card"><summary class="sm"><b>🕊️ If the Chairman passes away</b></summary><p class="sm mute">Allah forbid. If it happens, the Trustees confirm it here. When ${sc.need || 1} Trustee(s) have confirmed and ${sc.graceDays || 7} days have passed without the Chairman opening the app, the successor the Chairman chose in secret can take over. Nobody else can.</p><button class="sm danger" data-act="succConfirm">Confirm the Chairman's death</button></details>`;
    return `<div class="card office"><h3>🕊️ The Chairmanship</h3><p class="sm">${n} <span>of</span> ${sc.need} <span>Trustees have confirmed the Chairman's death.</span>${ends ? ` <span>The successor can take over after</span> <span class="dt">${esc(fdt(ends))}</span>.` : ''}</p>${mine ? '<p class="xs mute">You have confirmed.</p>' : '<button class="sm danger" data-act="succConfirm">I confirm it too</button>'}<p class="xs mute">If the Chairman opens the app, this is cancelled by itself.</p></div>`;
  };
  ACT.succConfirm = async () => {
    if (!window.confirm("Confirm that the Chairman has passed away? Inna lillahi wa inna ilayhi raji'un. Only confirm what you know for certain.")) return;
    const sc = S.succession || {}, list = sc.confirms || [];
    try { if (!list.length) await dbApi.update('system', 'succession', { confirms: [uid()], startedAt: now() }); else await dbApi.update('system', 'succession', { confirms: [...list, uid()] }); toast('Recorded.'); }
    catch (e) { toast(friendly(e)); }
  };
  api.rightsNeeded = () => { try { return superAdmin() || succOpen() || regentDue(); } catch (e) { return false; } };
  VIEWS.rights = () => {
    const o = S.owner;
    if (!superAdmin()) {
      if (regentDue()) return `<h2 style="margin-bottom:12px">Chairman's rights</h2><div class="card"><h3>Your turn as Chairman</h3><p class="sm">${esc(S.succession.newName || '')} held the Chairmanship for you until you turned 18. You can now take over.</p><button class="pri" data-act="regentTake">Take over the Chairman rights</button></div>`;
      if (!succOpen()) return '<div class="card"><p class="mute">Only the Chairman can see this page.</p></div>';
      return `<h2 style="margin-bottom:12px">Chairman's rights</h2><div class="card"><h3>🕊️ The Chairmanship is waiting</h3><p class="sm">The Trustees have confirmed the Chairman's death. The Chairman chose a successor in secret. If it is you, you can take over now; for anyone else the app does not allow it.</p><button class="pri" data-act="heirFinish">I am the successor: take over</button></div>`;
    }
    const users = S.users.filter(u => u.status === 'approved' && u.uid !== uid()).sort((a, b) => a.name < b.name ? -1 : 1);
    const admins = S.users.filter(u => u.role === 'admin' && u.status === 'approved'), h = S.heir || {}, w = api.heirNow(h), sons = api.chairSons(), bros = api.chairBrothers();
    const kindTxt = { nominee: 'the person you named', son: 'your eldest son', brother: w.regentForName ? `your brother, holding it for ${w.regentForName} until 18` : 'your brother', none: 'nobody yet' };
    return `<h2 style="margin-bottom:12px">Chairman's rights</h2><p class="mute sm" style="margin-top:0">Only you, the Chairman, can see this page.</p>
    <div class="card"><h3>${esc(L.CHAIR_TITLE.en)} (Chairman)</h3><div class="row" style="margin-top:8px">${avatar({ uid: o?.uid || uid(), name: o?.name || S.me.name }, 48)}<div><b>${esc(o?.name || S.me.name)}</b><div class="mute xs">${o?.since ? '<span>since</span> <span class="dt">' + esc(fdt(o.since)) + '</span>' : ''}</div></div></div>
     <p class="sm mute">The ${esc(L.CHAIR_TITLE.en)} holds the main rights: only they approve help for people outside the family, change these rights and choose the successor. Other admins help with the daily work.</p>
     <p class="sm">Other admins: ${admins.filter(u => u.uid !== uid()).map(u => esc(u.name)).join(', ') || 'none'}</p>
     ${o?.regentForName ? `<p class="sm info">You hold the Chairmanship for <b>${esc(o.regentForName)}</b> until <span class="dt">${esc(fdate(new Date(+o.regentUntilMs).toISOString().slice(0, 10)))}</span>. Then they can take over in the app.</p>` : ''}</div>
    <div class="card office"><h3>🔒 Your successor (secret)</h3><p class="sm mute" style="margin:6px 0">Nobody else sees this, not the admins, not the Trustees, and not the successor. If you name nobody, your eldest son takes over; if he is under 18, your brother holds it until the son is 18. The Trustees only confirm a death; they never see the name.</p>
     <div class="info"><b>Today the successor would be:</b> <span data-notr>${esc(w.name || '—')}</span> <span class="mute">(${esc(kindTxt[w.kind])})</span>${w.kind === 'none' ? `<div class="bad sm">${esc(w.why)}</div>` : ''}</div>
     <div class="fs">${field('rtHeir', 'Named successor (optional)', `<select id="rtHeir">${opt('', '— nobody: eldest son, then brother —', h.nomineeUid || '')}${users.map(u => opt(u.uid, `${u.name} (${u.userId})`, h.nomineeUid || '')).join('')}</select>`)}
     ${field('rtSon', 'My eldest son', `<select id="rtSon">${opt('', sons[0] ? `Automatic: ${sons[0].fullName}` : '— none in the record —', h.sonPersonId || '')}${sons.map(p => opt(p.id, `${p.fullName}${p.dob ? ' · ' + p.dob : ''}${p.userUid ? '' : ' (no login yet)'}`, h.sonPersonId || '')).join('')}</select>`)}
     ${field('rtBro', 'My brother (if the son is under 18)', `<select id="rtBro">${opt('', bros[0] ? `Automatic: eldest, ${bros[0].fullName}` : '— none in the record —', h.brotherPersonId || '')}${bros.map(p => opt(p.id, `${p.fullName}${p.dob ? ' · ' + p.dob : ''}${p.userUid ? '' : ' (no login yet)'}`, h.brotherPersonId || '')).join('')}</select>`)}
     ${field('rtNeed', 'Trustees who must confirm a death', inp('rtNeed', h.need || 1, `type="number" min="1" max="${Math.max(1, trusteeCount())}"`))}${field('rtGrace', 'Waiting days after that', inp('rtGrace', h.graceDays || 7, 'type="number" min="3" max="60"'))}</div>
     <p class="xs mute">A son or brother needs his own login linked in the family record. Opening the app cancels any death report, so a mistaken report does nothing while you are well.</p>
     <button class="pri" data-act="rtSaveHeir">Save in secret</button></div>
    <div class="card"><h3>Hand over the Chairman rights now</h3><p class="sm mute" style="margin:6px 0">Give the main rights and the ${esc(L.CHAIR_TITLE.en)} title to a capable family member, whenever you decide. They get full control.</p>
     ${field('rtTo', 'New Chairman', `<select id="rtTo">${opt('', '— choose —')}${users.map(u => opt(u.uid, `${u.name} (${u.userId})`)).join('')}</select>`)}
     <label class="chk" style="margin-top:8px"><input type="checkbox" id="rtKeep" checked> Keep me as an admin</label>
     <button class="danger" data-act="rtTransfer" style="margin-top:8px">Hand over the rights</button></div>
    ${(o?.history || []).length ? `<div class="card"><h3>History</h3>${o.history.slice().reverse().map(x => `<div class="li"><div class="t">${esc(x.what || '')}<div class="mute xs"><span class="dt">${esc(fdt(x.at))}</span></div></div></div>`).join('')}</div>` : ''}`;
  };
  ACT.rtSaveHeir = async () => {
    const hu = $('#rtHeir').value, u = userById(hu), son = $('#rtSon').value, bro = $('#rtBro').value;
    const need = Math.max(1, Math.min(Math.max(1, trusteeCount()), Math.round(+$('#rtNeed').value || 1))), grace = Math.max(3, Math.min(60, Math.round(+$('#rtGrace').value || 7)));
    if (!(await X().askPassword?.('Choosing your successor. Please enter your password.'))) return;
    const h = S.heir || {};
    try { await dbApi.set('system', 'heir', { ...h, nomineeUid: hu, nomineeName: u?.name || '', sonPersonId: son, brotherPersonId: bro, needSet: need, graceDays: grace, history: [...(h.history || []), { at: new Date().toISOString(), what: 'Successor settings changed' }].slice(-30) }); toast('Saved in secret.'); setTimeout(() => api.successionTasks(), 300); }
    catch (e) { toast(friendly(e)); }
  };
  ACT.rtTransfer = async () => {
    const to = userById($('#rtTo').value), keep = $('#rtKeep').checked; if (!to) return toast('Choose the new Chairman.');
    if (!window.confirm(`Give the Chairman rights to ${to.name}? They get full control of the fund.`)) return;
    if (!(await X().askPassword?.(`Handing the Chairman rights to ${to.name}. Please enter your password.`))) return;
    try {
      await dbApi.batch([
        { op: 'update', coll: 'users', id: to.uid, data: { role: 'admin', status: 'approved', updatedAt: now() } },
        ...(keep ? [] : [{ op: 'update', coll: 'users', id: uid(), data: { role: 'member', updatedAt: now() } }]),
        { op: 'update', coll: 'system', id: 'owner', data: { uid: to.uid, name: to.name, email: to.email || '', since: now(), lastActiveAt: now(), claimBy: '', claimAt: null, heirUid: '', heirName: '', regentForPersonId: '', regentForName: '', regentUntilMs: 0, history: [...(S.owner?.history || []), { at: new Date().toISOString(), what: `Handed over by ${S.me.name} to ${to.name}` }].slice(-30) } },
        { op: 'set', coll: 'system', id: 'heir', data: { history: [{ at: new Date().toISOString(), what: `Handed over to ${to.name}` }] } },
      ]);
      X().notify?.(to.uid, 'You are now the Chairman', `${S.me.name} handed the Chairman rights of the Family Welfare Fund to you. Please choose your own successor under Chairman's rights.`, 'info');
      toast('The rights are handed over.'); location.hash = 'dashboard';
    } catch (e) { toast(friendly(e)); }
  };
  ACT.heirFinish = async () => {
    if (!(await X().askPassword?.('Taking over the Chairman rights. Please enter your password.'))) return;
    const o = S.owner || {};
    try { await dbApi.update('system', 'owner', { uid: uid(), name: S.me.name, email: S.au.email, since: now(), lastActiveAt: now(), claimBy: '', claimAt: null, history: [...(o.history || []), { at: new Date().toISOString(), what: `Taken over by ${S.me.name} after the Trustees confirmed the Chairman's death` }].slice(-30) }); toast('You are now the Chairman.'); setTimeout(() => location.reload(), 800); }
    catch (e) { toast(e?.code === 'permission-denied' ? 'Only the successor the Chairman chose can take over.' : friendly(e)); }
  };
  ACT.regentTake = async () => {
    if (!(await X().askPassword?.('Taking over the Chairman rights. Please enter your password.'))) return;
    try { await dbApi.update('system', 'owner', { uid: uid(), name: S.me.name, email: S.au.email, since: now(), lastActiveAt: now(), regentForPersonId: '', regentForName: '', regentUntilMs: 0, history: [{ at: new Date().toISOString(), what: `Taken over by ${S.me.name} at 18` }] }); await dbApi.set('system', 'succession', { confirms: [], startedAt: null, need: 1, graceDays: 7, done: false }).catch(() => {}); toast('You are now the Chairman.'); setTimeout(() => location.reload(), 800); }
    catch (e) { toast(friendly(e)); }
  };

  /* ================= admin app background jobs: published summaries, yearly gift rule, birthdays ================= */
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  const sigs = {};
  async function publish(coll, id, data) { const sig = hash(JSON.stringify(data)); if (sigs[coll + id] === sig) return; const cur = await dbApi.get(coll, id).catch(() => null); if (cur?.sig === sig) { sigs[coll + id] = sig; return; } await dbApi.set(coll, id, { ...data, sig, updatedAt: now() }); sigs[coll + id] = sig; }
  const ownerOfPerson = pid => { const p = personById(pid); return p ? fundOwnerUid(p) : ''; };
  // the file's route: who asked, who put it up with what recommendation, the voters, and the Chairman's decision
  api.fileTrail = (r, brief) => {
    if (!r || r.outside) return '';
    const st = [], v = r.vote, pu = r.putUp, d = x => x ? `<span class="dt xs mute">${esc(fdt(x))}</span>` : '';
    st.push(['📝', `<b>${esc(r.raisedFor ? (r.raisedByName || userName(r.uid)) : (userName(r.uid) || r.personName || ''))}</b> <span>${r.raisedFor ? 'raised support for' : 'asked support for'}</span> <b>${esc(r.personName || '')}</b> · ${rs(r.amountNeeded)}`, d(r.createdAt), 'ok']);
    if (pu) st.push([pu.action === 'return' ? '↩️' : '⬆️', `<b>${esc(pu.name)}</b> · <span>${esc(pu.title || '')}</span> · ${pu.action === 'return' ? '<span>returned it with remarks</span>' : `<span>put it up</span>${pu.amount ? ` · <span>recommends</span> <b class="num">${rs(pu.amount)}</b>` : ''}`}${pu.note && (!brief || pu.action === 'return') ? `<div class="sm vc" data-notr>“${esc(pu.note)}”</div>` : ''}`, d(pu.at), pu.action === 'return' ? 'bad' : 'ok']);
    else if (r.status === 'pending' && cfg().putUpRequired !== false) st.push(['⏳', '<span>With the Advisors</span>', '', 'wait']);
    if (v) st.push(['🗳️', v.status === 'open' ? `<span>Voting window open</span> · ${v.yes || 0} <span>yes</span>, ${v.no || 0} <span>no</span> <span>of</span> ${(v.voters || []).length}` : v.decided ? (v.decided.com > 0 ? `<span>Voters decided</span> <b class="num">${rs(v.decided.com)}</b> (${v.decided.yes} <span>yes</span>, ${v.decided.no} <span>no</span>)` : `<span>Voters said no</span> (${v.decided.yes} <span>yes</span>, ${v.decided.no} <span>no</span>)`) : '<span>Voting window</span>', d(v.openedAt), v.status === 'open' ? 'wait' : 'ok']);
    if (r.status === 'paid') st.push(['🛡️', `<b>${esc(L.CHAIR_TITLE.en)}</b> · <span>${r.chairDecision ? "Chairman's decision" : 'final approval'}</span> · <b class="num">${rs(r.approvedAmount || r.plan?.total || 0)}</b>${r.chairDecision?.note && !brief ? `<div class="sm vc" data-notr>“${esc(r.chairDecision.note)}”</div>` : ''}`, d(r.decidedAt || r.updatedAt), 'ok']);
    else if (r.status === 'rejected') st.push(['🛡️', `<b>${esc(L.CHAIR_TITLE.en)}</b> · <span>declined</span>${r.adminNote && !brief ? `<div class="sm vc" data-notr>“${esc(r.adminNote)}”</div>` : ''}`, d(r.decidedAt), 'bad']);
    else st.push(['🛡️', `<span>${esc(L.CHAIR_TITLE.en)}: final approval</span>`, '', 'wait']);
    return `<div class="trail"><div class="xs mute" style="margin-bottom:4px">📁 <span>File route</span></div>${st.map(([i, t, dt, k]) => `<div class="tr-s ${k}"><span class="tr-i" aria-hidden="true">${i}</span><div class="tr-t">${t} ${dt}</div></div>`).join('')}</div>`;
  };
  // what the applicant sees of their own file, like an office's confidential system: only the official status and,
  // once decided, a formal decision note. No officials' names, remarks, votes or the system's reasoning.
  api.memberStatus = r => {
    if (!r) return '';
    const v = r.vote, pu = r.putUp, d = x => x ? `<span class="dt xs mute">${esc(fdate(String(new Date(L.toMs(x)).toISOString()).slice(0, 10)))}</span>` : '', fno = X().fileNo?.(r) || '';
    if (r.status === 'paid' || r.status === 'rejected') {
      const ok = r.status === 'paid', pl = r.plan || {}, fam = (pl.family || []).reduce((a, x) => a + (+x.amount || 0), 0), com = +pl.common || 0, own = +pl.own || 0, tot = r.approvedAmount || own + fam + com;
      return `<div class="decision ${ok ? 'ok' : 'bad'}"><div class="dl-h"><b>📜 <span>Decision</span></b><span class="xs mute">${fno ? `<span>File no.</span> <span class="num">${esc(fno)}</span> · ` : ''}${d(r.decidedAt)}</span></div>
        <div class="sm"><span>Subject</span>: <b>${esc(OCC[r.occasion] || '')}</b> <span>support for</span> <b data-notr>${esc(r.personName || '')}</b> · <span>asked</span> ${rs(r.amountNeeded || 0)}</div>
        ${ok ? `<p class="sm" style="margin:6px 0">${esc(L.CHAIR_TITLE.en)} <span>has approved the following:</span></p><table class="dl-t"><tr><td>From your own savings</td><td class="num">${rs(own)}</td></tr><tr><td>From the family's savings</td><td class="num">${rs(fam)}</td></tr><tr><td>From the common fund</td><td class="num">${rs(com)}</td></tr><tr class="t"><td>Total approved</td><td class="num">${rs(tot)}</td></tr></table>`
          : `<p class="sm" style="margin:6px 0">${esc(L.CHAIR_TITLE.en)} <span>could not approve this request.</span></p>`}
        ${!ok ? '<p class="xs mute" style="margin:6px 0 0">If you disagree, you can write an appeal.</p>' : ''}</div>`;
    }
    // v9.5: the member sees only where the file went and when, where it is now, and the expected date; no remarks, votes or names
    const steps = [], ret = pu?.action === 'return', up = pu && !ret, vf = r.verify || {}, vok = vf.status === 'ok', urg = L.caseTimeline(cfg(), r).urgent;
    steps.push(['📝', '<span>Submitted</span>', d(r.createdAt), 'done']);
    if (r.restartAt) steps.push(['🔁', '<span>Sent back inside the office for another look</span>', d(r.restartAt), 'done']);
    if (ret) steps.push(['↩️', `<span>Returned to you: please correct the request and send it again</span>${pu.note ? `<div class="xs" data-notr>${esc(pu.note)}</div>` : ''}${r.uid === uid() && r.status === 'pending' ? ` <button class="sm pri" data-act="reqResend" data-id="${esc(r.id)}">✏️ Correct and send again</button>` : ''}`, d(pu.at), 'bad']);
    steps.push(['🔎', `<span>Verification</span>${vf.status === 'docs' ? `: <span>please upload these documents</span>${vf.note ? `<div class="xs" data-notr>${esc(vf.note)}</div>` : ''}` : ''}`, vok ? d(vf.at) : '', vok || up || v ? 'done' : vf.status === 'docs' ? 'bad' : 'wait']);
    if (!urg) steps.push(['🗂️', '<span>With the Advisors</span>', up ? d(pu.at) : vok ? d(vf.at) : '', up || v ? 'done' : vok ? 'now' : 'wait']);
    if (v) steps.push(['🗳️', '<span>With the Trustees and Advisors for the vote</span>', d(v.openedAt), v.status === 'open' ? 'now' : 'done']);
    steps.push(['🛡️', '<span>With the Chairman for the decision</span>', '', 'wait']);
    const tl = L.caseTimeline(cfg(), r); steps.push([tl.urgent ? '⚡' : '⏰', tl.urgent ? `<span>${esc(tl.why)}</span>` : `<span>Decision expected by</span> <span class="dt">${esc(fdate(new Date(tl.approveBy).toISOString().slice(0, 10)))}</span>`, '', 'now']);
    { const [w] = X().whereNow?.(r, true) || ['']; steps.unshift(['📍', `<b><span>Now with</span>: <span>${esc(w)}</span></b>`, '', 'now']); }
    return `<div class="trail"><div class="xs mute" style="margin-bottom:4px">📁 <span>Status of your file</span>${fno ? ` · <span class="num">${esc(fno)}</span>` : ''}</div>${steps.map(([i, t, dt, k]) => `<div class="tr-s ${k}"><span class="tr-i" aria-hidden="true">${i}</span><div class="tr-t">${t} ${dt}</div></div>`).join('')}${r.status === 'pending' ? `<div class="row" style="margin-top:6px"><button class="sm ${r.verify?.status === 'docs' ? 'pri' : ''}" data-act="docUp" data-id="${esc(r.id)}">📎 Upload documents</button><span class="xs mute">${(X().docsOf?.(r.id) || []).length} <span>uploaded</span></span></div>` : ''}<p class="xs mute" style="margin:4px 0 0">The office's notes are confidential; you get the final decision here.</p></div>`;
  };
  // the member corrects a request that an official returned with remarks, and sends it again (verification starts again if the amount changed)
  ACT.reqResend = t => {
    const r = (S.requests || []).find(x => x.id === t.dataset.id); if (!r || r.uid !== uid() || r.putUp?.action !== 'return') return;
    openDialog(`<div class="dh"><h3>✏️ Correct and send again</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${r.putUp.note ? `<div class="info sm"><span>Remarks</span>: <span data-notr>${esc(r.putUp.note)}</span></div>` : ''}
      <div class="fs">${ctx.field('rsAmt', 'Total amount needed (Rs)', ctx.inp('rsAmt', r.amountNeeded || '', 'type="number" min="1"'))}${r.occasion === 'medical' ? ctx.field('rsCov', 'Covered by insurance, Sehat card or employer (Rs)', ctx.inp('rsCov', r.covered || 0, 'type="number" min="0"')) : ''}</div>
      ${ctx.field('rsDet', 'Details', `<textarea id="rsDet" maxlength="3000" rows="4">${esc(r.details || '')}</textarea>`)}
      <p class="xs mute">You can also upload more documents before sending.</p><p class="err" id="rsErr"></p>
      <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" data-act="reqResendGo" data-id="${esc(r.id)}">Send again</button></div>`);
  };
  ACT.reqResendGo = async t => {
    const r = (S.requests || []).find(x => x.id === t.dataset.id); if (!r) return;
    const amt = Math.round(+$('#rsAmt')?.value || 0), cov = Math.max(0, Math.round(+($('#rsCov')?.value || 0))), det = ($('#rsDet')?.value || '').trim().slice(0, 3000);
    if (!(amt > 0)) return $('#rsErr').textContent = 'Write the amount needed.'; if (cov > amt) return $('#rsErr').textContent = 'The covered amount is more than the amount needed.';
    const data = { putUp: null, amountNeeded: amt, details: det, returnTold: false, resentAt: now(), updatedAt: now() };
    if (r.occasion === 'medical') data.covered = cov;
    if (amt !== r.amountNeeded && r.verify) data.verify = null;
    await busy(t, async () => { try { await dbApi.update('requests', r.id, data); closeDialog(); toast('Sent again. It goes through the office once more.'); render(); } catch (e) { $('#rsErr').textContent = friendly(e); } });
  };
  // the member uploads the case documents (bills, cards, estimates) as pictures; each is made small so it fits the free plan
  ACT.docUp = t => {
    const id = t.dataset.id;
    openDialog(`<div class="dh"><h3>📎 Upload documents</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">Take a clear photo of each page: medical bills, estimates, the wedding card, fee vouchers. For a PDF, send a photo or screenshot of each page. Up to 10 pictures at a time; each is made smaller to fit.</p>
      <input id="docF" type="file" accept="image/*" multiple><p class="err" id="docE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" data-act="docSend" data-id="${esc(id)}">Upload</button></div>`);
  };
  ACT.docSend = async t => {
    const id = t.dataset.id, fs = [...($('#docF')?.files || [])].slice(0, 10); if (!fs.length) return $('#docE').textContent = 'Choose the pictures.';
    await busy(t, async () => { let n = 0; for (const f of fs) { try { const img = await X().smallPicture(f, 1400, 600000); await dbApi.set('caseDocs', newId('caseDocs'), { rid: id, uid: uid(), name: f.name.slice(0, 80), img, at: now() }); n++; } catch (e) { $('#docE').textContent = friendly(e); } } if (n) { closeDialog(); toast(`${n} document(s) uploaded.`); } });
  };
  // the officials' inbox: files waiting to be put up
  api.putUpInbox = () => X().myDeskTurns?.() || [];
  ACT.putUp = async t => {
    const id = t.dataset.id, act = t.dataset.a, list = api.putUpInbox(), r = list.find(x => x.id === id); if (!r) return toast('This file has already been put up.');
    const note = ($(`#pn-${id}`)?.value || '').trim().slice(0, 500), amount = Math.max(0, Math.round(+($(`#pa-${id}`)?.value || 0)));
    if (act === 'return' && !note) return toast('Write your remarks for the member.');
    if (act === 'up' && !note) return toast('Write your recommendation.');
    if (!window.confirm(act === 'return' ? `Return the file for ${r.personName} to the member with your remarks?` : `Put up the file for ${r.personName} to the voters with your recommendation${amount ? ' of ' + rs(amount) : ''}?`)) return;
    const bad = act === 'up' && amount ? X().authCheck?.(r, amount) : ''; if (bad) return toast(bad);
    if (X().ownCase?.(r)) return toast('This is your own or your family\'s case.');
    try { await dbApi.update('requests', id, { putUp: { by: uid(), name: '', title: '', note: act === 'return' ? note : '', amount, at: now(), action: act === 'return' ? 'return' : 'up' }, updatedAt: now() }); await dbApi.setSub('requests', id, 'remarks', newId('remarks'), { uid: uid(), name: S.me?.name || '', title: ctx.roleLabel(S.me), action: act === 'return' ? 'return' : 'recommend', note, amount, at: now() }).catch(() => {}); toast(act === 'return' ? 'Returned with your remarks.' : 'Put up. The voting window opens when the Chairman\'s app is next open.'); render(); } catch (e) { toast(friendly(e)); }
  };
  // birthday cakes from the common fund: the Chairman approves each one, it is recorded as an expense
  const cakeId = (Y, pid) => `cake-${Y}-${pid}`;
  api.cakesDue = () => {
    const c = cfg(); if (true || !c.cakeOn || !(+c.cakeAmount > 0) || !isAdmin() || X().expOpen?.().ok === false) return [];
    const Y = new Date().getFullYear(), ids = new Set(S.entries.filter(e => !e.cancelled).map(e => e.id));
    return L.upcomingEvents(S.persons.filter(p => p.isMember && !p.deathDate), Math.max(0, +c.cakeDaysBefore || 3)).filter(e => e.kind === 'birthday')
      .map(e => ({ ...e, p: personById(e.personId), y: e.inDays > 0 && e.md < L.todayISO().slice(5) ? Y + 1 : Y }))
      .filter(e => e.p && !ids.has(cakeId(e.y, e.p.id)) && e.p.cakeSkip !== e.y);
  };
  api.cakeCard = () => {
    const list = api.cakesDue(); if (!list.length) return '';
    return `<div class="card"><h3>🎂 Birthday cakes from the common fund</h3><p class="sm mute" style="margin-top:0">${rs(cfg().cakeAmount)} <span>each, recorded as a fund expense when you approve.</span></p>${list.map(e => `<div class="li"><div class="t"><b>${esc(e.p.fullName)}</b><div class="mute xs">${e.inDays === 0 ? 'Birthday today' : e.inDays === 1 ? 'Birthday tomorrow' : 'Birthday on ' + esc(fdate(e.y + '-' + e.md))}</div></div><div class="a row" style="gap:6px"><button class="pri sm" data-act="cakeOk" data-p="${esc(e.p.id)}" data-y="${e.y}">Approve cake</button><button class="sm" data-act="cakeSkip" data-p="${esc(e.p.id)}" data-y="${e.y}">Skip</button></div></div>`).join('')}</div>`;
  };
  ACT.cakeOk = async t => {
    const p = personById(t.dataset.p), Y = +t.dataset.y, c = cfg(); if (!p) return;
    await busy(t, async () => {
      await addEntry({ id: cakeId(Y, p.id), type: 'expense', category: 'cake', date: today(), amount: +c.cakeAmount, personId: p.id, note: `Birthday cake for ${p.fullName}` });
      if (p.userUid) X().notify?.(p.userUid, '🎂 A birthday cake from the family fund', `Happy birthday, ${p.fullName}! The family fund is sending you a cake.`, 'info', 'cakeN-' + Y + '-' + p.id);
      await dbApi.set('chat', newId('chat'), { uid: uid(), name: S.me.name, kind: 'text', text: `🎂 Happy birthday, ${p.fullName}! The family fund is sending a birthday cake. 🎉`, createdAt: now(), ...(dbApi.expireIn ? { expireAt: dbApi.expireIn(7) } : {}) }).catch(() => {});
      toast('Cake approved and recorded.'); render();
    });
  };
  ACT.cakeSkip = async t => { try { await dbApi.update('persons', t.dataset.p, { cakeSkip: +t.dataset.y }); toast('Skipped for this year.'); } catch (e) { toast(friendly(e)); } };
  // the Trustee offer: window, this user's progress, and how many became Trustees through it
  api.trusteeOffer = () => {
    const c = cfg(), tw = c.trusteeOfferOn !== false ? L.trusteeWindow(c) : null; if (!tw || !tw.amount) return null;
    const today = L.todayISO(), last = (() => { const d = new Date(tw.to + 'T00:00:00'); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
    if (today >= tw.to) return { ...tw, last, over: true };
    const ents = isAdmin() ? S.entries : allEntries(), g = L.giftsBetween(ents, tw.from, tw.to, ownerOfPerson);
    const daysLeft = Math.max(0, Math.ceil((new Date(tw.to + 'T00:00:00') - new Date(today + 'T00:00:00')) / 864e5));
    return { ...tw, last, started: today >= tw.from, daysLeft, gave: g.get(uid()) || 0, count: isAdmin() ? S.users.filter(u => u.trusteeSince).length : 0 };
  };
  api.giftsThisYear = (u, entries, Y) => L.giftsByUser(entries || allEntries(), Y || new Date().getFullYear(), ownerOfPerson).get(u) || 0;
  let jobT = 0, notified = new Set();
  api.afterData = () => {
    if (!isAdmin() || !S.cfgRaw) return;
    clearTimeout(jobT);
    jobT = setTimeout(async () => {
      try {
        const c = cfg(), d = new Date(), Y = d.getFullYear(), st = L.fundState(c, S.entries, d);
        // v9.4: mark on each open file who is family (they see it as a member and give no remarks or vote on it)
        for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside)) {
          // v9.5: also the immediate family (parents, spouse, children, brothers and sisters) and whoever manages their records
          const pp = personById(r.personId), fam = pp ? L.immediateFamily(pp, S.persons, S.households).map(f => f.person) : [];
          const famU = new Set(fam.flatMap(f => [f.userUid, (S.households || []).find(h => h.id === f.householdId)?.ownerUid]).filter(Boolean));
          const ex = (S.users || []).filter(u => u.status === 'approved' && u.uid !== S.owner?.uid && (X().caseOf?.({ ...r, excl: [] }, u.uid) || famU.has(u.uid))).map(u => u.uid).sort();
          if (ex.join() !== (r.excl || []).slice().sort().join()) await dbApi.update('requests', r.id, { excl: ex }).catch(() => {});
        }
        // the system's suggested amount on every new help request, so voters and the family see it too
        for (const r of S.requests.filter(x => x.status === 'pending' && (!x.suggested || x.suggested.asked !== x.amountNeeded || (x.suggested.checked || 0) !== checkedOf(x) || !api._why?.[x.id + ':' + x.amountNeeded + ':' + checkedOf(x)]) && (!x.outside || superAdmin()))) {
          const sg = suggestFor(r); if (!sg) continue;
          (api._why = api._why || {})[r.id + ':' + r.amountNeeded + ':' + checkedOf(r)] = 1;
          await dbApi.setSub('requests', r.id, 'desk', 'reasons', { why: sg.why || [], at: now() }).catch(() => {});
          if (!r.suggested || r.suggested.asked !== r.amountNeeded || (r.suggested.checked || 0) !== checkedOf(r) || r.suggested.why) await dbApi.update('requests', r.id, { suggested: { total: sg.total, own: sg.own, family: sg.family, common: sg.common, gap: sg.gap, asked: r.amountNeeded, checked: checkedOf(r), at: now() } }).catch(() => {});
        }
        // the Trustees and Advisors vote first: open the vote by itself on the common-fund part
        // files from members wait for a Trustee or Advisor to put them up (with a recommendation)
        const officials = S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed) || u.advisor) && u.uid !== (S.owner?.uid || uid()));
        for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside && X().stageOf?.(x) === 'verify')) {
          if (r.verify?.status === 'docs') { const id = `docs-${r.id}-${L.toMs(r.verify.at)}`; if (!notified.has(id)) { notified.add(id); X().notify?.(r.uid, 'Documents needed for your withdrawal', `${OCC[r.occasion] || ''} for ${r.personName || ''}: ${String(r.verify.note || '').slice(0, 300)}. Open Support requests and tap Upload documents.`, 'request', id); } continue; }
          for (const u of X().verifiersFor?.(r) || []) { const id = `ver-${r.id}-${u}-${(r.verify?.by || []).length}${r.escalate?.verify ? '-x' : ''}`; if (notified.has(id)) continue; notified.add(id); X().notify?.(u, `A case to verify: ${OCC[r.occasion] || 'support'} for ${r.personName || ''}`, 'Open the Verification desk to check the documents and the amount.', 'request', id); }
        }
        // v9.3: the Advisors give remarks first, then the Advisors give advice and an amount
        for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside && !x.vote && (!x.putUp || x.putUp.action === 'back') && c.putUpRequired !== false && ['advise', 'recommend'].includes(X().stageOf?.(x)))) {
          const st = X().stageOf(r), desk = st === 'advise' ? (X().advisorsOf?.(r) || []) : (X().councilOf?.(r) || []);
          for (const o of desk) { const id = `pu-${st}-${r.id}-${o}-${r.round || 1}`; if (notified.has(id)) continue; notified.add(id); X().notify?.(o, st === 'advise' ? `A file for your remarks: ${OCC[r.occasion] || 'support'} for ${r.personName || ''}` : `A file for your advice: ${OCC[r.occasion] || 'support'} for ${r.personName || ''}`, st === 'advise' ? 'Open My Desk and give your remarks as an Advisor.' : 'Open My Desk and give your advice and an amount, or return it to the member with remarks.', 'request', id); }
          // nobody at the Advisors' desk: the file goes up with the system's amount
          if (st === 'recommend' && !(X().councilOf?.(r) || []).length) await dbApi.update('requests', r.id, { putUp: { by: uid(), name: '', title: '', note: '', amount: X().councilAmount?.(r) || r.suggested?.common || 0, at: now(), action: 'up' }, updatedAt: now() }).catch(() => {});
        }
        for (const r of S.requests.filter(x => x.status === 'pending' && x.putUp?.action === 'return' && !x.returnTold)) {
          await dbApi.update('requests', r.id, { returnTold: true }).catch(() => {});
          X().notify?.(r.uid, 'Your withdrawal was returned with remarks', `${r.putUp.note}`, 'request', `ret-${r.id}`);
        }
        for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside && !x.vote && x.suggested && !L.caseTimeline(c, x).urgent && needsVoteFor(c, x.suggested.common) && (c.putUpRequired === false || x.putUp?.action === 'up'))) {
          await X().openVote?.(r, { own: r.suggested.own || 0, fam: r.suggested.family || 0, com: r.putUp?.action === 'up' && +r.putUp.amount > 0 ? +r.putUp.amount : r.suggested.common, skip: [] }, { quiet: true });
        }
        // chat name colours
        const gifts = L.giftsByUser(S.entries, Y, ownerOfPerson);
        const appUsers = S.users.filter(u => u.status === 'approved');
        { const rel = S.persons.filter(p => p.released && !p.deathDate).map(p => ({ id: p.id, name: p.fullName, kind: p.userUid ? 'elder' : 'child', fn: p.fatherHusbandName || '' }));
          await publish('publicInfo', 'released', { ids: rel.map(x => x.id), list: rel }); }
        await publish('publicInfo', 'contacts', { list: (X().buildContacts?.() || []).map(({ uid: _u, ...x }) => x) });   // v9.5: names, posts and mobile numbers only
        await publish('publicInfo', 'directory', { list: appUsers.map(u => ({ uid: u.uid, name: u.name || '', role: u.uid === (S.owner?.uid || uid()) ? L.CHAIR_TITLE.en : u.founder ? L.TRUSTEE_TITLE.en : ({ council: L.VOTER_TITLE.en, advisor: L.ADVISOR_TITLE.en })[titleNow(c, u, gifts, L.giftsByUser(S.entries, Y - 1, ownerOfPerson))] || '', ...(u.verifier ? { verifier: true } : {}) })) });
        // chat ranks: name colour, badge and chat perks (by title, or by this year's gifts to the common fund)
        const since = Date.now() - 120 * 864e5, payers = new Set();
        for (const e of S.entries) { if (e.cancelled || !['monthly', 'registration'].includes(e.type)) continue; if (L.toMs(e.date + 'T12:00:00') < since && !String(e.date).startsWith(String(Y))) continue; const u = e.uid || ownerOfPerson(e.personId) || ''; if (u) payers.add(u); }
        const chairUid = S.owner?.uid || uid();
        const prevG = L.giftsByUser(S.entries, Y - 1, ownerOfPerson), tNow = u => titleNow(c, u, gifts, prevG);
        const rank = Object.fromEntries(appUsers.map(u => [u.uid, L.rankFor(c, { chair: u.uid === chairUid, trustee: !!u.founder, title: tNow(u), gave: gifts.get(u.uid) || 0, pays: payers.has(u.uid) })]));
        const status = Object.fromEntries(appUsers.filter(u => u.chatStatus && (rank[u.uid] || 0) >= c.chatPriv.status).map(u => [u.uid, String(u.chatStatus).slice(0, 60)]));
        await publish('publicInfo', 'tiers', { members: appUsers.length, year: Y, map: Object.fromEntries([...gifts.entries()].map(([u, a]) => [u, L.tierFor(c, a)]).filter(x => x[1] > 0)), owner: S.owner?.uid || uid(), admins: S.users.filter(u => u.role === 'admin' && u.status === 'approved').map(u => u.uid), founders: S.users.filter(u => u.founder && !u.lapsed).map(u => u.uid), rank, status, priv: c.chatPriv, colors: c.rankColors, amounts: [c.tiers[0], c.tiers[1], +c.advisorYearly || 0, +c.votingFee || 0] });
        // birthdays and anniversaries (day and month only)
        const ev = c.shareBirthdays ? L.upcomingEvents(S.persons, 30, d).map(e => ({ kind: e.kind, name: e.name, md: e.md, inDays: e.inDays, personId: e.personId, member: !!personById(e.personId)?.isMember })) : [];
        await publish('publicInfo', 'events', { list: ev.slice(0, 40), day: L.todayISO() });
        // yearly reports and the 100-year target, for everyone
        const y0 = L.startYear(c), years = {};
        for (let y = Math.max(y0, Y - 9); y <= Y; y++) { const r = L.yearReport(c, S.entries, y); r.donors = r.donors.map(([k, a]) => [userName(k) || k, a]); years[y] = L.publicYear(r); }
        const first = years[y0] ? years[y0].close : st.total;
        await publish('publicInfo', 'yearly', { years, target: { ...L.targetMeter(c, st, first), runway: L.fundRunway(c, S.entries) }, cap: { yearCap: st.yearCap, helped: st.helpCount >= L.PRIVACY_MIN ? st.helped : null, usedPct: st.helpCount >= L.PRIVACY_MIN ? st.capUsedPct : null, protectedAmt: st.protectedAmt, budget: st.budget }, members: S.persons.filter(p => p.isMember && !p.deathDate).length });
        // monthly statement of the common fund for every member: money in, money out and the balance at each month's end
        { const months = []; for (let k = 11; k >= 0; k--) { const dd = new Date(Y, d.getMonth() - k, 1), ym = `${dd.getFullYear()}-${String(dd.getMonth() + 1).padStart(2, '0')}`, end = new Date(dd.getFullYear(), dd.getMonth() + 1, 0, 23, 59);
            const upto = S.entries.filter(e => String(e.date).slice(0, 7) <= ym), close = L.fundState(c, upto, end).total;
            let inn = 0, out = 0; for (const e of S.entries) { if (e.cancelled || e.fundId || !String(e.date).startsWith(ym)) continue; const dl = (e.reserve || 0) + (e.pool || 0); if (dl > 0) inn += dl; else out -= dl; }
            months.push({ ym, close: Math.round(close), inn: Math.round(inn), out: Math.round(out) }); }
          await publish('publicInfo', 'monthly', { months, personal: Math.round(st.personal || 0) }); }
        // founders' profiles for every member: name, picture, relation, since when, their own line (no CNIC, phone or address)
        await publish('publicInfo', 'founders', { list: S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed) || u.advisor || u.uid === (S.owner?.uid || uid()))).map(u => { const fee = S.entries.filter(e => !e.cancelled && e.uid === u.uid && e.type === 'founderFee').sort((a, b) => (a.date < b.date ? -1 : 1))[0]; const p = S.persons.find(x => x.userUid === u.uid); return { uid: u.uid, name: u.name, since: fee?.date || '', bio: String(u.bio || '').slice(0, 200), relation: u.familyRelation || '', city: p ? (ctx.hhById(p.householdId)?.city || '') : '', owner: u.uid === (S.owner?.uid || uid()), admin: u.role === 'admin', founder: !!u.founder, ameenSince: (S.entries.find(e => !e.cancelled && e.uid === u.uid && e.type === 'votingFee') || {}).date || '' }; }).sort((a, b) => (b.owner - a.owner) || (a.since || '9') .localeCompare(b.since || '9')) });
        // automatic headlines for the news strip: only happy, public facts. Never who received money, loans, kafalat or health.
        { const prev = S.pubNews || {}, roles = {}, items = (prev.items || []).filter(n => Date.now() - (+n.at || 0) < 30 * 864e5), add = (ic, text) => items.push({ ic, text, at: Date.now() });
          const rankOf = u => u.uid === (S.owner?.uid || uid()) ? 'chair' : u.founder ? 'trustee' : (u.voting && !u.lapsed) ? 'council' : u.advisor ? 'advisor' : u.verifier ? 'officer' : 'member';
          const RN = { trustee: L.TRUSTEE_TITLE.en, council: L.VOTER_TITLE.en, advisor: L.ADVISOR_TITLE.en, officer: 'Verification Officer' }, ORDER = ['member', 'officer', 'advisor', 'council', 'trustee', 'chair'];
          for (const u of S.users.filter(u => u.status === 'approved')) { const r = rankOf(u); roles[u.uid] = r; const was = prev.roles?.[u.uid];
            if (prev.roles && !was) add('👋', `Welcome ${u.name} to the family app`);
            else if (prev.roles && was && was !== r && ORDER.indexOf(r) > ORDER.indexOf(was) && RN[r]) add(r === 'trustee' ? '👑' : '⭐', `Congratulations ${u.name}, now a ${RN[r]}`); }
          const mem = S.persons.filter(p => p.isMember && !p.deathDate).map(p => p.id);
          if (prev.members) for (const id of mem) if (!prev.members.includes(id)) { const p = personById(id); if (p) add('🤝', `${p.fullName} joined the Family Welfare Fund`); }
          const step = Math.max(100000, +c.milestoneStep || 500000), lvl = Math.floor(st.total / step);
          if (prev.lvl !== undefined && lvl > prev.lvl) add('🎯', `The common fund has passed ${rs(lvl * step)}. JazakAllah to every family!`);
          const qs = X().qurbaniSeason?.(); if (qs && qs.status === 'open' && prev.qOpen !== qs.hy) add('🐂', `Qurbani shares are open for Eid ul Adha ${qs.hy}`);
          await publish('publicInfo', 'autonews', { items: items.slice(-30), roles, members: mem, lvl, qOpen: qs && qs.status === 'open' ? qs.hy : (prev.qOpen || 0) }); }
        // family tree (names, relations and household links only)
        await publish('publicInfo', 'tree', c.shareTree ? { households: S.households.map(h => ({ id: h.id, name: h.name, parent: h.parentHouseholdId || '', origin: h.originPersonId || '' })), persons: S.persons.map(p => ({ id: p.id, name: p.fullName, rel: p.relation, h: p.householdId, g: p.gender || '', dead: !!p.deathDate, u: p.userUid || '', m: !!p.isMember, s: p.memberSince || '', fn: p.fatherHusbandName || '', mn: p.motherName || '' })) } : { households: [], persons: [], off: true });
        // the council (Trustees and Advisors): family funds and dues per person, without CNIC, phone or address
        const tot = L.personTotals(S.entries, Y);
        await publish('councilInfo', 'main', {
          households: S.households.map(h => ({ id: h.id, name: h.name, parentHouseholdId: h.parentHouseholdId || '', city: h.city || '', ownerUid: h.ownerUid || '' })),
          persons: S.persons.map(p => { const t = tot.get(p.id) || {}; const dd = p.isMember ? L.personDues(c, p, S.entries, d) : null; return { id: p.id, fullName: p.fullName, relation: p.relation || '', householdId: p.householdId, isMember: !!p.isMember, deathDate: p.deathDate || '', dependent: !!p.dependent, userUid: p.userUid || '', personal: Math.round(t.personal || 0), commonGiven: Math.round(t.commonGiven || 0), commonYear: Math.round(t.commonYear || 0), overdue: dd ? dd.overdue.length : 0, overdueAmt: dd ? dd.overdueAmt : 0 }; }),
          users: S.users.filter(u => u.status === 'approved').map(u => ({ uid: u.uid, name: u.name, role: u.role, founder: !!u.founder, voting: !!u.voting, advisor: !!u.advisor, title: u.title || '', lapsed: !!u.lapsed, gaveThisYear: gifts.get(u.uid) || 0 })),
        });
        // v9.3: phone and address (never CNIC): every member's for the Trustees, and the cases being verified for the verification officers
        try { const hhOf = id => S.households.find(h => h.id === id) || {}, userOf = u => S.users.find(x => x.uid === u) || {};
          const contact = p => { const h = hhOf(p.householdId), u = p.userUid ? userOf(p.userUid) : {}; return { phone: p.phone || u.phone || h.phone || '', address: h.address || u.address || '', city: h.city || u.city || '' }; };
          const people = S.persons.filter(p => !p.deathDate && (p.isMember || p.userUid || p.relation === 'Head')).map(p => ({ id: p.id, uid: p.userUid || '', hid: p.householdId || '', name: p.fullName, relation: p.relation || '', household: hhOf(p.householdId).name || '', ...contact(p) }));
          for (const u of S.users.filter(u => u.status === 'approved' && !S.persons.some(p => p.userUid === u.uid))) people.push({ id: 'u-' + u.uid, uid: u.uid, hid: '', name: u.name || '', relation: '', household: '', phone: u.phone || '', address: u.address || '', city: u.city || '' });
          await publish('contactInfo', 'trustees', { list: people.sort((a, b) => (a.household || 'zz').localeCompare(b.household || 'zz') || a.name.localeCompare(b.name)) });
          const cases = {};
          for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside && X().stageOf?.(x) === 'verify')) { const p = personById(r.personId) || {}, ru = userOf(r.uid);
            cases[r.id] = { name: r.personName || p.fullName || '', ...contact(p), ...(r.raisedFor ? { by: ru.name || r.raisedByName || '', byPhone: ru.phone || '' } : {}) }; }
          await publish('contactInfo', 'verify', { cases }); } catch (e) { console.warn('contacts not published (new rules needed)', e?.code || e); }
        await X().autoSnapshot?.();   // v9.3: the daily automatic copy
        await yearlyRule(c, d, gifts);
        await X().quizJob?.();
        await X().programJob?.();
        // v9.5: a large payout approved by the Chairman and by a Trustee is released now
        for (const r of S.requests.filter(x => x.status === 'pending' && x.dual && x.second && !x.dualDone)) {
          if (!x2ok(r)) continue;
          if (!r.second.ok) { await dbApi.update('requests', r.id, { dual: null, dualDone: false, updatedAt: now() }).catch(() => {}); X().notify?.(r.dual.by || uid(), 'The second approval was refused', `${r.personName || ''}: ${r.second.name || 'A Trustee'} did not give the second approval. ${r.second.note || ''}`, 'request', 'dualno-' + r.id); continue; }
          const pl = planFor(r, r.dual.skip || []), dl = r.dual; if (!pl) continue;
          try { await dbApi.update('requests', r.id, { dualDone: true }); const ids = await executePlan(r, pl, { own: dl.own, fam: dl.fam, com: dl.com }, `${dl.ovRec ? "Chairman's decision: " : ''}${dl.note} · Second approval: ${r.second.name || ''}`, { payFee: dl.fee || 0, override: !!dl.ovRec, overrideRec: dl.ovRec || null, noRaise: !!dl.noRaise });
            await dbApi.update('requests', r.id, { ...(dl.acc ? { payAccount: dl.acc } : {}), payFee: dl.fee || 0, netPaid: dl.own + dl.fam + dl.com - (dl.fee || 0) }).catch(() => {}); }
          catch (e) { console.error('dual release', e); await dbApi.update('requests', r.id, { dualDone: false }).catch(() => {}); }
        }
        // time limits: a file that waits too long moves on by itself, so nobody's case is stuck on one desk
        for (const r of S.requests.filter(x => x.status === 'pending' && x.sentBack && !x.sentBack.done && x.verify?.status === 'ok')) await doSendBack(r, r.sentBack.to === 'verify' ? 'verify' : 'advisors', r.sentBack.note || '', { name: r.sentBack.name || 'A Trustee' }).catch(e => console.error(e));
        for (const r of S.requests.filter(x => x.status === 'pending' && !x.outside)) {
          const t = L.caseTimeline(c, r), d = X().stageDue?.(r), day = L.todayISO(), D = 864e5;
          if (t.urgent) X().notify?.(uid(), '⚡ Urgent case', `${OCC[r.occasion] || ''} for ${r.personName}: ${t.why}. Please decide now.`, 'request', `urg-${r.id}`);
          if (!d || !d.over) continue;
          const auto = async (note, data) => { await dbApi.update('requests', r.id, { ...data, updatedAt: now() }).catch(() => {}); await dbApi.setSub('requests', r.id, 'remarks', newId('remarks'), { uid: uid(), name: 'System', title: 'Time limit', action: 'comment', note, amount: 0, at: now() }).catch(() => {}); };
          if (d.k === 'verify') {
            if (!r.escalate?.verify) { await dbApi.update('requests', r.id, { escalate: { ...(r.escalate || {}), verify: true }, updatedAt: now() }).catch(() => {}); for (const u of S.users.filter(u => u.status === 'approved' && (u.verifier || u.founder || (u.voting && !u.lapsed) || u.advisor) && u.uid !== uid())) X().notify?.(u.uid, 'Verification is overdue', `${OCC[r.occasion] || ''} for ${r.personName}: the time for verification is up. Any official can verify it now.`, 'request', `vdue-${r.id}-${u.uid}`); }
            else if (!r.toChair && (t.urgent || Date.now() > d.due + (+t.days.verify || 1) * D)) { await auto('The time for verification ran out: the file went to the Chairman, who alone can decide it without verification.', { toChair: { from: 'verification', at: now() } }); X().notify?.(uid(), '⏰ A file came to you: verification not done', `${OCC[r.occasion] || ''} for ${r.personName}.`, 'request', `vdue-${r.id}`); }
          } else if (d.k === 'review' && !r.toChair) { await auto('The time at the Advisors\' desk ran out: the file went to the Chairman with the advice given so far.', { toChair: { from: 'Advisors', at: now() } }); X().notify?.(uid(), '⏰ A file came to you: the Advisors\' time ran out', `${OCC[r.occasion] || ''} for ${r.personName}.`, 'request', `rdue-${r.id}`); }
          else if (d.k === 'vote') { await X().decideVote?.(r, true); await auto('The voting time ran out; the votes given so far decide.', {}); }
          else if (d.k === 'chair') X().notify?.(uid(), '⏰ A file is waiting for your decision', `${OCC[r.occasion] || ''} for ${r.personName}: the time for your decision is up.`, 'request', `cdue-${r.id}-${day}`);
        }
        for (const r of S.requests.filter(x => x.status === 'pending' && x.vote?.status === 'open')) { const n = (S.reqVotes?.[r.id] || []).filter(v => v.choice === 'yes' || v.choice === 'no').length; if ((r.vote.done ?? -1) !== n) await dbApi.update('requests', r.id, { 'vote.done': n }).catch(() => {}); }
        await api.successionTasks(); await api.afterTakeover();
        { const due = X().kafalatDue?.() || []; const id = `kafdue-${L.todayISO().slice(0, 7)}`; if (due.length && d.getDate() >= 1 && !notified.has(id)) { notified.add(id); if (!(await dbApi.get('notifications', id).catch(() => null))) X().notify?.(S.owner?.uid || uid(), `Kafalat: ${due.length} monthly stipend(s) to pay`, 'Open Kafalat to record this month\'s stipends.', 'info', id); } }
        await birthdays(c, d);
        for (const e of api.cakesDue()) { const id = `cakeR-${e.y}-${e.p.id}`; if (notified.has(id)) continue; notified.add(id); if (!(await dbApi.get('notifications', id).catch(() => null))) X().notify?.(S.owner?.uid || uid(), `🎂 Birthday cake for ${e.p.fullName}`, `${e.p.fullName}'s birthday is ${e.inDays === 0 ? 'today' : e.inDays === 1 ? 'tomorrow' : 'on ' + fdate(e.y + '-' + e.md)}. Approve ${rs(cfg().cakeAmount)} from the common fund on the Dashboard.`, 'info', id); }
      } catch (e) { console.error(e); }
    }, 3500);
  };
  // titles: Trustees (founders) for life, also anyone who gives the Trustee amount to the common fund within the offer window;
  // Advisors by what they gave to the common fund this year or last year (the higher of the two)
  // the title a person has now (the same rule the yearly job writes into the user record)
  const titleNow = (c, u, gifts, prev) => {
    if (u.founder || u.uid === (S.owner?.uid || uid())) return '';
    if (u.titleSet && u.titleSet !== 'auto') return u.titleSet === 'none' ? '' : 'council';
    return c.councilYearlyOn === false ? '' : L.yearTitle(c, Math.max(gifts.get(u.uid) || 0, inGrace() ? (prev.get(u.uid) || 0) : 0));
  };
  // v9.5: last year's Rs 2 lakh keeps the Advisor title only for advisorGraceDays (30) into the new year
  const inGrace = () => { const d = new Date(); return (d - new Date(d.getFullYear(), 0, 1)) / 864e5 < (+cfg().advisorGraceDays || 30); };
  async function yearlyRule(c, d, gifts) {
    const Y = d.getFullYear(), on = c.councilYearlyOn !== false, today = L.todayISO();
    const prev = L.giftsByUser(S.entries, Y - 1, ownerOfPerson), ops = [];
    const tw = c.trusteeOfferOn !== false ? L.trusteeWindow(c) : null;
    const twGifts = tw && tw.amount > 0 ? L.giftsBetween(S.entries, tw.from, tw.to, ownerOfPerson) : new Map();
    const TT = { council: L.VOTER_TITLE.en, advisor: L.ADVISOR_TITLE.en };
    for (const u of S.users) {
      if (u.status !== 'approved') continue;
      const chair = u.uid === (S.owner?.uid || '') || (!S.owner && u.uid === uid()), upd = {};
      if (!u.founder && !chair && tw && tw.amount > 0 && (twGifts.get(u.uid) || 0) >= tw.amount) {
        upd.founder = true; upd.trusteeSince = today;
        X().notify?.(u.uid, `You are now a ${L.TRUSTEE_TITLE.en}`, `You gave ${rs(twGifts.get(u.uid))} to the common fund in the first months of the fund. You are a ${L.TRUSTEE_TITLE.en}: you see the whole fund and vote.`, 'info', `trustee-${u.uid}`);
      }
      const founder = !!(u.founder || upd.founder);
      let title = '';
      if (!founder && !chair) {
        if (u.titleSet && u.titleSet !== 'auto') title = u.titleSet === 'none' ? '' : 'council';
        else if (on) title = L.yearTitle(c, Math.max(gifts.get(u.uid) || 0, inGrace() ? (prev.get(u.uid) || 0) : 0));
      }
      const voting = founder ? true : (title === 'council' || title === 'advisor'), advisor = false;   // v9.5: the Advisor gives remarks and votes
      if (!!u.voting !== voting) upd.voting = voting;
      if (!!u.advisor !== advisor) upd.advisor = advisor;
      if ((u.title || '') !== title) { upd.title = title;
        if (u.title === 'council' && !title) X().notify?.(u.uid, 'Your Advisor title has ended', `The yearly ${rs(+c.votingFee || 200000)} to the common fund was not given, so the Advisor title has ended. Giving it again brings the title back.`, 'info', `adv-end-${u.uid}-${Y}`); }
      if (u.lapsed) upd.lapsed = false;
      if (!Object.keys(upd).length) continue;
      ops.push({ op: 'update', coll: 'users', id: u.uid, data: upd });
      if ('title' in upd && !founder) {
        if (title) X().notify?.(u.uid, `You are now a ${TT[title]}`, title === 'council' ? `Thank you for your gift to the common fund. As a ${TT.council} you see the whole fund and vote on support from the common fund.` : `Thank you for your gift to the common fund. As an ${TT.advisor} you see the whole fund and give your opinion on support requests.`, 'info', `title-${Y}-${u.uid}-${title}`);
        else if (u.title) X().notify?.(u.uid, `Your ${TT[u.title] || ''} title is paused`, `It comes back by itself once you give ${rs(c.advisorYearly)} (${TT.advisor}) or ${rs(c.votingFee)} (${TT.council}) to the common fund in a year.`, 'info', `title-${Y}-${u.uid}-off`);
      }
    }
    // a reminder in November and December: title holders who have not yet given this year's amount for their title
    if (on && d.getMonth() >= 10) for (const u of S.users) {
      if (u.status !== 'approved' || u.founder || !u.title || u.uid === S.owner?.uid || (u.titleSet && u.titleSet !== 'auto')) continue;
      const need = u.title === 'council' ? +c.votingFee || 0 : +c.advisorYearly || 0, gave = gifts.get(u.uid) || 0; if (!need || gave >= need) continue;
      const id = `cy-${Y}-${u.uid}-m${d.getMonth()}`; if (notified.has(id)) continue; notified.add(id);
      if (!(await dbApi.get('notifications', id).catch(() => null))) X().notify?.(u.uid, 'Yearly gift to the common fund', `This year you have given ${rs(gave)} to the common fund. To stay ${u.title === 'council' ? 'a ' + TT.council : 'an ' + TT.advisor} next year, give ${rs(need - gave)} more by 31 December.`, 'info', id);
    }
    if (ops.length) await dbApi.batch(ops);
  }
  // birthday announcements, made by themselves on the day (when the Chairman app is opened that day)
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
