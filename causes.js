// Qurbani (bull shares only, 7 shares a bull, joint Qurbani between families) and education appeals
// (a student or their parents raise fees within the family). Both keep their money in their own pool,
// apart from the common fund and the personal funds, and are paid through the normal payment flow.
export function installCauses(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, today, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, userName, personById, fundPersons, allEntries, addEntry, openReceipt, render, schedule } = ctx;
  const X = ctx.X;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
  const SHARES = 7;

  /* ================= Qurbani ================= */
  // qurbani/{hijriYear} = { hy, eidDate, sharePrice, status: 'open'|'closed', bulls: [{ no, cost, note, boughtOn }] }
  let seasons = [], unsubQ = null;
  const qFund = hy => 'qurbani-' + hy;
  const curEid = () => { const y = new Date().getFullYear(); const e = L.eidUlAdha(y); return e && e.date >= L.addMonths(L.todayISO().slice(0, 7), -1) ? e : L.eidUlAdha(y + 1); };
  const season = () => seasons.filter(s => s.status === 'open').sort((a, b) => b.hy - a.hy)[0] || seasons.slice().sort((a, b) => b.hy - a.hy)[0] || null;
  api.afterData = () => { if (!unsubQ && S.me && (S.me.status === 'approved' || isAdmin())) { unsubQ = dbApi.listen('qurbani', null, null, d => { seasons = d; schedule(); }, () => {}); S.dataUnsub.push(() => { unsubQ?.(); unsubQ = null; }); } };
  const entriesFor = hy => allEntries().filter(e => e.fundId === qFund(hy) && !e.cancelled);
  // savings and bookings of one user in a season
  function myQurbani(hy, u = uid(), E = allEntries()) {
    const es = E.filter(e => e.fundId === qFund(hy) && !e.cancelled && (e.uid === u));
    const saved = es.filter(e => e.type === 'qurbaniIn' && !(e.qNames || []).length && !e.qPart).reduce((a, e) => a + e.amount, 0);
    const used = es.filter(e => e.type === 'qurbaniUse').reduce((a, e) => a + e.amount, 0);
    const bookings = es.filter(e => (e.qNames || []).length);
    return { saved: saved - used, bookings, shares: bookings.reduce((a, e) => a + e.qNames.length, 0) };
  }
  // joint Qurbani: bookings are placed into bulls of 7, keeping each family's shares together where they fit
  function allocate(bookings) {
    const bulls = [];
    for (const b of bookings.slice().sort((a, x) => (a.date < x.date ? -1 : a.date > x.date ? 1 : (a.no || 0) - (x.no || 0)))) {
      let names = (b.qNames || []).map(n => ({ n, by: b.uid, rec: b.receiptNo }));
      while (names.length >= SHARES) { bulls.push(names.slice(0, SHARES)); names = names.slice(SHARES); }
      if (!names.length) continue;
      const fit = bulls.find(x => x.length + names.length <= SHARES);
      if (fit) fit.push(...names); else bulls.push(names);
    }
    return bulls;
  }
  api.qurbaniAllocate = allocate;
  VIEWS.qurbani = () => {
    const s = season(), eid = s ? { date: s.eidDate, hy: s.hy } : curEid();
    if (!s) return `<h2 style="margin-bottom:12px">Qurbani</h2><div class="card"><p>🐂 Eid ul Adha ${eid?.hy || ''}: ${esc(fdate(eid?.date))} <span class="mute">(approx.)</span></p><p class="mute sm">Qurbani shares open when the admin starts the season.</p>${isAdmin() ? '<button class="pri" data-act="qOpen">Start the Qurbani season</button>' : ''}</div>`;
    const E = isAdmin() ? S.entries : allEntries(), es = E.filter(e => e.fundId === qFund(s.hy) && !e.cancelled);
    const bookings = es.filter(e => (e.qNames || []).length), bulls = allocate(bookings), mine = myQurbani(s.hy, uid(), allEntries());
    const inn = es.filter(e => e.type === 'qurbaniIn').reduce((a, e) => a + e.amount, 0), out = es.filter(e => e.type === 'qurbaniOut').reduce((a, e) => a + e.amount, 0);
    const pend = S.payments.filter(p => p.kind === 'qurbani' && p.qYear === s.hy && p.status === 'pending' && (isAdmin() || p.uid === uid()));
    return `<div class="head"><h2>Qurbani · Eid ul Adha ${s.hy}</h2>${s.status === 'open' ? '<button class="pri" data-act="qBook">Book shares</button><button data-act="qSave">Save for Qurbani</button>' : tag('Closed')}</div>
     <div class="card qcard"><div class="row"><div style="font-size:44px" aria-hidden="true">🐂</div><div style="flex:1"><b>Bull shares only, ${SHARES} shares in one bull.</b><div class="sm">One share: <b>${rs(s.sharePrice)}</b> · Eid ul Adha ${esc(fdate(s.eidDate))} <span class="mute">(approx.)</span></div><div class="mute xs">Joint Qurbani: families share a bull. Each family's shares are kept together where they fit.</div></div></div></div>
     <div class="kpis tiles"><div class="card"><span>My Qurbani savings</span><b class="num">${num(mine.saved)}</b></div><div class="card"><span>My shares</span><b class="num">${mine.shares}</b></div><div class="card"><span>Shares booked (all)</span><b class="num">${bookings.reduce((a, b) => a + b.qNames.length, 0)}</b><span class="xs">${bulls.length} <span>bull(s)</span></span></div>${isAdmin() ? `<div class="card"><span>Qurbani pool</span><b class="num">${num(inn - out)}</b><span class="xs"><span>in</span> ${num(inn)} · <span>bulls bought</span> ${num(out)}</span></div>` : ''}</div>
     ${pend.length ? `<div class="card"><h3>Waiting for the admin</h3>${pend.map(p => `<div class="li${isAdmin() ? ' tap' : ''}" ${isAdmin() ? `data-act="openPayment" data-id="${esc(p.id)}" role="button" tabindex="0"` : ''}><div class="t">${esc(p.name)} · ${(p.qNames || []).length ? (p.qNames.length + ' <span>share(s)</span>: ' + esc(p.qNames.join(', '))) : '<span>Saving</span>'}<div class="mute xs"><span class="dt">${esc(fdt(p.createdAt))}</span></div></div><div class="a num">${num(p.amount)}${p.useSavings ? `<div class="xs">+ ${num(p.useSavings)} <span>savings</span></div>` : ''}</div></div>`).join('')}</div>` : ''}
     <div class="card"><h3>Bulls and their 7 shares</h3>${bulls.map((b, i) => { const info = (s.bulls || [])[i] || {}; return `<div class="bull"><div class="row" style="justify-content:space-between"><b>🐂 Bull ${i + 1}</b><span class="xs ${b.length === SHARES ? 'ok' : 'mute'}">${b.length}/${SHARES}${info.cost ? ' · <span>bought for</span> ' + num(info.cost) : ''}</span></div><ol class="sm">${b.map(x => `<li>${esc(x.n)}${x.by === uid() ? ' <span class="tag ok">mine</span>' : ''}</li>`).join('')}${Array.from({ length: SHARES - b.length }, () => '<li class="mute">— open share —</li>').join('')}</ol>${isAdmin() && !info.cost ? `<button class="sm" data-act="qBull" data-i="${i}">Record the bull bought</button>` : ''}</div>`; }).join('') || '<p class="mute sm">No shares booked yet.</p>'}</div>
     ${mine.bookings.length ? `<div class="card"><h3>My Qurbani receipts</h3>${mine.bookings.concat(es.filter(e => e.uid === uid() && !(e.qNames || []).length)).map(ctx.entryRow).join('')}</div>` : ''}
     ${isAdmin() ? `<div class="card"><h3>Admin</h3><div class="row"><button data-act="qPrice">Change share price</button><button data-act="qToggle">${s.status === 'open' ? 'Close bookings' : 'Open bookings'}</button><button data-act="qOpen">Start next season</button></div></div>` : ''}`;
  };
  ACT.qOpen = () => {
    const e = curEid();
    openDialog(`<form data-form="qOpen" class="dlg" style="padding:0"><div class="dh"><h3>Start the Qurbani season</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="fs">${field('qoY', 'Hijri year', inp('qoY', e?.hy || '', 'type="number"'))}${field('qoE', 'Eid ul Adha (approx.)', inp('qoE', e?.date || '', 'type="date"'))}${field('qoP', 'Price of one share (Rs)', inp('qoP', '', 'type="number" min="1"'))}</div>
     <p class="sm mute" style="margin:0">Only bull shares, ${SHARES} shares a bull. Everyone is notified.</p><p class="err" id="qoErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Start</button></div></form>`);
  };
  FORM.qOpen = async () => {
    const hy = +$('#qoY').value, eid = $('#qoE').value, price = Math.round(+$('#qoP').value || 0);
    if (!hy || !eid || !(price > 0)) return $('#qoErr').textContent = 'Fill in the year, the date and the share price.';
    await dbApi.set('qurbani', String(hy), { hy, eidDate: eid, sharePrice: price, status: 'open', bulls: [], createdAt: now(), createdBy: uid() });
    X().notify?.('all', `🐂 Qurbani shares are open: Eid ul Adha ${hy}`, `One bull share costs ${rs(price)}. Book your shares under Qurbani, or save for it month by month.`, 'fund', 'q-' + hy);
    closeDialog(); toast('Qurbani season started.');
  };
  ACT.qToggle = async () => { const s = season(); await dbApi.update('qurbani', String(s.hy), { status: s.status === 'open' ? 'closed' : 'open' }); };
  ACT.qPrice = async () => { const s = season(), v = Math.round(+window.prompt('Price of one share (Rs):', s.sharePrice) || 0); if (v > 0) await dbApi.update('qurbani', String(s.hy), { sharePrice: v }); };
  ACT.qBull = async t => {
    const s = season(), i = +t.dataset.i, cost = Math.round(+window.prompt(`Bull ${i + 1}: price paid (Rs)`) || 0); if (!(cost > 0)) return;
    try {
      const id = await addEntry({ id: `q${s.hy}-bull-${i + 1}`, type: 'qurbaniOut', amount: cost, fundId: qFund(s.hy), qYear: s.hy, note: `Bull ${i + 1}, Eid ul Adha ${s.hy}` });
      const bulls = [...(s.bulls || [])]; bulls[i] = { no: i + 1, cost, boughtOn: today(), entryId: id }; await dbApi.update('qurbani', String(s.hy), { bulls });
      toast('Recorded.');
    } catch (e) { toast(friendly(e)); }
  };
  const qForm = save => {
    const s = season(); if (!s || s.status !== 'open') return toast('Qurbani bookings are closed.');
    const ps = fundPersons().filter(p => !p.deathDate), mine = myQurbani(s.hy);
    openDialog(`<form data-form="qPay" data-save="${save ? 1 : ''}" class="dlg" style="padding:0"><div class="dh"><h3>${save ? 'Save for Qurbani' : 'Book Qurbani shares'}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     ${save ? '<p class="sm mute" style="margin:0">Put money aside month by month. When you book shares you can use your savings.</p>' : `<p class="sm" style="margin:0">One bull share: <b>${rs(s.sharePrice)}</b>. Write one name for each share (the person the Qurbani is for).</p>
      <div id="qNames">${ps.slice(0, 1).map(p => nameRow(p.fullName)).join('') || nameRow('')}</div><div class="row"><button type="button" class="sm" data-act="qAddName">+ Another share</button>${ps.length > 1 ? `<select id="qPick" aria-label="Add from my family" style="max-width:240px">${opt('', 'Add from my family…')}${ps.map(p => opt(p.fullName, p.fullName)).join('')}</select>` : ''}</div>
      ${mine.saved > 0 ? `<label class="chk"><input type="checkbox" id="qUse" checked> Use my Qurbani savings (${rs(mine.saved)})</label>` : ''}`}
     <div class="info" id="qCalc"></div>
     ${field('qAmt', 'Amount you sent (Rs)', inp('qAmt', '', 'type="number" min="0" inputmode="numeric"'))}
     <div class="fs">${field('qM', 'You paid by', `<select id="qM">${Object.entries(L.PAY_METHODS).map(([k, v]) => opt(k, v)).join('')}</select>`)}${field('qT', 'Transaction ID', inp('qT', ''))}</div>
     ${field('qR', 'Receipt screenshot (recommended)', '<input id="qR" type="file" accept="image/*">')}
     <p class="err" id="qErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send for verification</button></div></form>`, () => {
      const calc = () => {
        if (save) { $('#qCalc').classList.add('hidden'); return; }
        const n = $$('#qNames input').filter(x => x.value.trim()).length, cost = n * s.sharePrice, use = $('#qUse')?.checked ? Math.min(mine.saved, cost) : 0;
        $('#qCalc').innerHTML = `${n} <span>share(s)</span> × ${num(s.sharePrice)} = <b>${rs(cost)}</b>${use ? `<br><span>From savings</span> ${rs(use)} · <span>to send now</span> <b>${rs(cost - use)}</b>` : ''}`;
        if (!$('#qAmt').dataset.mine) $('#qAmt').value = cost - use;
      };
      const fm = $('#dlg form[data-form="qPay"]'); fm.addEventListener('input', calc); fm.addEventListener('change', calc);
      $('#qAmt').addEventListener('input', () => { $('#qAmt').dataset.mine = '1'; });
      $('#qPick')?.addEventListener('change', e => { if (e.target.value) { $('#qNames').insertAdjacentHTML('beforeend', nameRow(e.target.value)); e.target.value = ''; calc(); } });
      calc();
    });
  };
  const nameRow = v => `<div class="row" style="margin-top:6px"><input value="${esc(v)}" placeholder="Name for this share" aria-label="Name for this share" style="flex:1"><button type="button" class="sm" data-act="qDelName" aria-label="Remove">✕</button></div>`;
  ACT.qBook = () => qForm(false); ACT.qSave = () => qForm(true);
  ACT.qAddName = () => { if ($$('#qNames input').length >= 21) return; $('#qNames').insertAdjacentHTML('beforeend', nameRow('')); };
  ACT.qDelName = t => { t.closest('.row').remove(); $('#qNames')?.dispatchEvent(new Event('input', { bubbles: true })); };
  FORM.qPay = async f => {
    const s = season(), save = !!f.dataset.save, err = $('#qErr'), mine = myQurbani(s.hy);
    const names = save ? [] : $$('#qNames input').map(x => x.value.trim()).filter(Boolean);
    if (!save && !names.length) return err.textContent = 'Write at least one name.';
    const cost = names.length * s.sharePrice, use = !save && $('#qUse')?.checked ? Math.min(mine.saved, cost) : 0, amount = Math.round(+$('#qAmt').value || 0);
    if (save && !(amount > 0)) return err.textContent = 'Enter the amount you sent.';
    if (!save && amount + use < cost) return err.textContent = `The shares cost ${rs(cost)}.`;
    if (amount > 0 && $('#qM').value !== 'cash' && !$('#qT').value.trim() && !$('#qR').files[0]) return err.textContent = 'Write the transaction ID or attach the receipt picture, so the admin can verify the payment.';
    let img = ''; if ($('#qR').files[0]) try { img = await X().smallPicture($('#qR').files[0], 1000, 380000); } catch (e) {}
    await dbApi.set('payments', newId('payments'), { uid: uid(), name: S.me.name, kind: 'qurbani', qYear: s.hy, qNames: names, useSavings: use, sharePrice: s.sharePrice, amount, method: $('#qM').value, txnId: $('#qT').value.trim(), paidOn: today(), receiptImg: img, fundId: qFund(s.hy), fundTitle: `Qurbani ${s.hy}`, months: [], status: 'pending', createdAt: now(), updatedAt: now() });
    closeDialog(); toast('Sent. You will get a Qurbani receipt once the admin verifies it.');
  };
  // admin: verifying a Qurbani payment (called from the Payments screen)
  api.verifyQurbani = async (p, got, base) => {
    const ids = [], s = seasons.find(x => x.hy === p.qYear) || { sharePrice: p.sharePrice };
    const names = p.qNames || [], cost = names.length * (p.sharePrice || s.sharePrice);
    if (names.length && got + (p.useSavings || 0) < cost) throw { msg: `${rs(got)} + ${rs(p.useSavings || 0)} savings is less than the ${rs(cost)} for ${names.length} share(s).` };
    if (p.useSavings) { const m = myQurbani(p.qYear, p.uid, S.entries); if (m.saved < p.useSavings) throw { msg: `The member's Qurbani savings are only ${rs(m.saved)}.` }; ids.push(await addEntry({ id: p.id + '-qs', type: 'qurbaniUse', amount: p.useSavings, fundId: qFund(p.qYear), qYear: p.qYear, qNames: names, ...base })); }
    if (got > 0) ids.push(await addEntry({ id: p.id + '-q', type: 'qurbaniIn', amount: got, fundId: qFund(p.qYear), qYear: p.qYear, qNames: p.useSavings ? [] : names, qPart: !!p.useSavings && names.length > 0, ...base }));
    return ids;
  };

  /* ================= Education appeals ================= */
  // appeals/{id}: proposed by a student or parent; when the admin approves, a special fund of kind 'education' opens
  let appeals = [], unsubA = null;
  api.afterData2 = () => {};
  const loadAppeals = () => { if (unsubA || !S.me) return; unsubA = isAdmin() ? dbApi.listen('appeals', null, null, d => { appeals = d; schedule(); }, () => {}) : dbApi.listen('appeals', 'uid', uid(), d => { appeals = d; schedule(); }, () => {}); S.dataUnsub.push(() => { unsubA?.(); unsubA = null; }); };
  const baseAfter = api.afterData; api.afterData = () => { baseAfter(); if (S.me && (S.me.status === 'approved' || isAdmin())) loadAppeals(); };
  api.appealsCard = () => {
    const mine = appeals.filter(a => a.status === 'proposed' && (isAdmin() || a.uid === uid()));
    return `<div class="card"><div class="head" style="margin-bottom:4px"><h3>🎓 Education appeals</h3><button data-act="eduNew">+ Raise fees for a student</button></div>
      <p class="sm mute" style="margin:0">A student, or their parents, can ask the family for help with university or college fees. After the admin approves, the appeal appears below and anyone can give. The money is kept apart and paid to the institution.</p>
      ${mine.map(a => `<div class="li"><div class="t"><b>${esc(a.student)}</b> · ${esc(a.institution)}${tag(isAdmin() ? 'Waiting for your approval' : 'Waiting for the admin', 'acc')}<div class="mute xs">${rs(a.target)} · <span>fees due</span> ${esc(fdate(a.dueDate))} · <span class="dt">${esc(fdt(a.createdAt))}</span>${isAdmin() ? ' · ' + esc(userName(a.uid)) : ''}</div></div>${isAdmin() ? `<div class="a"><button class="sm" data-act="eduReview" data-id="${esc(a.id)}">Review</button></div>` : ''}</div>`).join('')}</div>`;
  };
  ACT.eduNew = () => {
    const ps = fundPersons().filter(p => !p.deathDate);
    openDialog(`<form data-form="eduNew" class="dlg" style="padding:0"><div class="dh"><h3>Raise fees for a student</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="fs">${field('edS', 'Student', `<select id="edS">${ps.map(p => opt(p.id, p.fullName)).join('')}${opt('', 'Someone else (write the name)')}</select>`)}${field('edSN', 'Student name (if not in the list)', inp('edSN', ''))}
     ${field('edI', 'University / college', inp('edI', '', 'required'))}${field('edC', 'Class / programme', inp('edC', '', 'placeholder="e.g. BS Computer Science, 2nd year"'))}
     ${field('edA', 'Fees needed (Rs)', inp('edA', '', 'type="number" min="1" required'))}${field('edD', 'Fees due on', inp('edD', '', 'type="date"'))}</div>
     ${field('edV', 'Fee voucher picture', '<input id="edV" type="file" accept="image/*">')}${field('edN', 'A few words to the family (optional)', '<textarea id="edN"></textarea>')}
     <p class="err" id="edErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send to the admin</button></div></form>`);
  };
  FORM.eduNew = async () => {
    const p = personById($('#edS').value), student = p ? p.fullName : $('#edSN').value.trim(), inst = $('#edI').value.trim(), target = Math.round(+$('#edA').value || 0);
    if (!student) return $('#edErr').textContent = 'Write the student\'s name.'; if (!inst) return $('#edErr').textContent = 'Write the university or college.'; if (!(target > 0)) return $('#edErr').textContent = 'Enter the fees needed.';
    let img = ''; if ($('#edV').files[0]) try { img = await X().smallPicture($('#edV').files[0], 1100, 380000); } catch (e) { return $('#edErr').textContent = 'This picture could not be used. Try another one.'; }
    try { await dbApi.set('appeals', newId('appeals'), { uid: uid(), name: S.me.name, personId: p?.id || '', student, institution: inst, programme: $('#edC').value.trim(), target, dueDate: $('#edD').value, note: $('#edN').value.trim(), voucherImg: img, status: 'proposed', createdAt: now() }); closeDialog(); toast('Sent. The admin will review it.'); }
    catch (e) { $('#edErr').textContent = friendly(e); }
  };
  ACT.eduReview = t => {
    const a = appeals.find(x => x.id === t.dataset.id); if (!a) return;
    openDialog(`<div class="dh"><h3>Education appeal</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="kv sm" style="color:inherit"><span>Student</span><span>${esc(a.student)}</span><span>University / college</span><span>${esc(a.institution)}</span><span>Programme</span><span>${esc(a.programme || '')}</span><span>Fees needed</span><span>${rs(a.target)}</span><span>Due on</span><span>${esc(fdate(a.dueDate))}</span><span>Asked by</span><span>${esc(a.name || userName(a.uid))}</span><span>Sent</span><span class="dt">${esc(fdt(a.createdAt))}</span></div>
     ${a.note ? `<div class="info">${esc(a.note)}</div>` : ''}${a.voucherImg ? `<img src="${a.voucherImg}" alt="Fee voucher" style="max-width:100%;border-radius:10px">` : '<p class="mute sm">No fee voucher attached.</p>'}
     ${field('edNote', 'Note (required if you decline)', inp('edNote', ''))}<p class="err" id="edRErr"></p>
     <div class="row"><button class="pri" data-act="eduOk" data-id="${esc(a.id)}">Approve and show to the family</button><button class="danger" data-act="eduNo" data-id="${esc(a.id)}">Decline</button></div>`);
  };
  ACT.eduOk = async t => {
    const a = appeals.find(x => x.id === t.dataset.id), fid = 'edu-' + a.id;
    try {
      await dbApi.set('specialFunds', fid, { kind: 'education', title: `Fees: ${a.student}`, purpose: `${a.institution}${a.programme ? ', ' + a.programme : ''}. ${a.note || ''}`.trim(), target: a.target, deadline: a.dueDate, status: 'collecting', student: a.student, institution: a.institution, appealId: a.id, raisedBy: a.uid, createdAt: now(), createdBy: uid() });
      await dbApi.update('appeals', a.id, { status: 'approved', fundId: fid, decidedAt: now(), decidedBy: uid() });
      X().notify?.('all', `🎓 Help ${a.student} with the fees`, `${a.student} needs ${rs(a.target)} for ${a.institution}${a.dueDate ? ' by ' + fdate(a.dueDate) : ''}. Give under Pay › Special fund. This money goes only to these fees.`, 'fund', 'edu-' + a.id);
      closeDialog(); toast('Approved. The family has been told.');
    } catch (e) { $('#edRErr').textContent = friendly(e); }
  };
  ACT.eduNo = async t => { const note = $('#edNote').value.trim(); if (!note) return $('#edRErr').textContent = 'Write a short reason in the note.'; const a = appeals.find(x => x.id === t.dataset.id); await dbApi.update('appeals', a.id, { status: 'declined', adminNote: note, decidedAt: now(), decidedBy: uid() }); X().notify?.(a.uid, 'Education appeal not approved', note, 'fund'); closeDialog(); };
  // admin: fees paid to the institution, with proof
  ACT.eduPaid = t => {
    const f = S.funds.find(x => x.id === t.dataset.id), b = L.specialBalance(S.entries, f.id);
    openDialog(`<form data-form="eduPaid" data-id="${esc(f.id)}" class="dlg" style="padding:0"><div class="dh"><h3>Fees paid: ${esc(f.student || f.title)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <p class="sm" style="margin:0">Collected ${rs(b.collected)} · balance ${rs(b.balance)}</p>
     <div class="fs">${field('epA', 'Amount paid to the institution (Rs)', inp('epA', b.balance, 'type="number" min="1"'))}${field('epR', 'Challan / reference no.', inp('epR', ''))}</div>
     ${field('epP', 'Proof (paid challan picture)', '<input id="epP" type="file" accept="image/*">')}<p class="err" id="epErr"></p>
     <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Record and close the appeal</button></div></form>`);
  };
  FORM.eduPaid = async f => {
    const fund = S.funds.find(x => x.id === f.dataset.id), b = L.specialBalance(S.entries, fund.id), amt = Math.round(+$('#epA').value || 0);
    if (!(amt > 0) || amt > b.balance) return $('#epErr').textContent = `Enter an amount up to ${rs(b.balance)}.`;
    let img = ''; if ($('#epP').files[0]) try { img = await X().smallPicture($('#epP').files[0], 1100, 380000); } catch (e) {}
    try {
      const id = await addEntry({ type: 'poolPayout', amount: amt, fundId: fund.id, note: `Fees paid to ${fund.institution || ''}${$('#epR').value.trim() ? ' · ref ' + $('#epR').value.trim() : ''}` });
      await dbApi.update('specialFunds', fund.id, { status: 'closed', paidOut: amt, proofImg: img, paidAt: now(), payoutEntry: id });
      X().notify?.('all', `🎓 Fees paid for ${fund.student || ''}`, `${rs(amt)} was paid to ${fund.institution || 'the institution'}. JazakAllah to everyone who helped!`, 'fund');
      closeDialog(); toast('Recorded.');
    } catch (e) { $('#epErr').textContent = friendly(e); }
  };

  /* ================= receipt titles ================= */
  api.receiptTitle = e => {
    if (e.type === 'qurbaniIn' || e.type === 'qurbaniUse') return { h: `QURBANI RECEIPT · EID UL ADHA ${e.qYear || ''}`, short: 'Qurbani receipt' };
    if (e.type === 'qurbaniOut') return { h: `QURBANI VOUCHER · EID UL ADHA ${e.qYear || ''}`, short: 'Qurbani voucher' };
    const f = e.fundId ? S.funds.find(x => x.id === e.fundId) : null;
    if (f?.kind === 'education') return { h: e.type === 'poolPayout' ? 'EDUCATION APPEAL · FEES VOUCHER' : 'EDUCATION APPEAL RECEIPT', short: 'Education appeal receipt' };
    return null;
  };
  api.receiptExtra = e => {
    const out = [];
    if ((e.qNames || []).length) out.push(['Shares', `${e.qNames.length}: ${e.qNames.join(', ')}`]);
    if (e.type === 'qurbaniUse') out.push(['Paid from', 'Qurbani savings']);
    if (e.fundId?.startsWith('qurbani-') && !(e.qNames || []).length && e.type === 'qurbaniIn' && !e.qPart) out.push(['For', 'Qurbani savings']);
    const f = e.fundId ? S.funds.find(x => x.id === e.fundId) : null;
    if (f?.kind === 'education') { out.push(['Student', f.student || '']); out.push(['Institution', f.institution || '']); }
    return out;
  };
  return api;
}
