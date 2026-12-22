// Fund operations for the Chairman and the officials:
//  - Gifts and expenses from the common fund: categories with yearly budgets, bank charges, receipts, proposals by
//    officials that the Chairman approves, and reports by category and by month.
//  - Reconciliation: for each account (JazzCash, Easypaisa, bank, cash in hand) the balance the app expects next to the
//    balance on the statement, the difference, and a dated record of every reconciliation.
//  - Kafalat: support for orphans, widows and others in the family without support, from the common fund. Put up by an
//    official, approved by the Chairman, a monthly stipend and allowances, sponsors' pledges and progress notes.
//    Private: only the Chairman and the officials see it; never shown on the news strip or to members.
//  - Meetings: schedule a meeting for everyone, the council, the Trustees or chosen people, and join the video call.
export const EXP_CATS = [
  { k: 'gift', name: 'Gifts (Eid and other)', budget: 0 },
  { k: 'kafalat', name: 'Kafalat (orphans and widows)', budget: 0 }, { k: 'kharcha', name: 'Monthly kharcha (allowances)', budget: 0 }, { k: 'meeting', name: 'Meetings and events', budget: 0 }, { k: 'admin', name: 'Office and admin', budget: 0 },
  { k: 'bank', name: 'Bank and transfer charges', budget: 0 }, { k: 'other', name: 'Other', budget: 0 },
];
export const ACCOUNTS = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account', cash: 'Cash in hand' };
const KAF_KIND = { orphan: 'Orphan child', widow: 'Widow', divorced: 'Divorced, without support', other: 'Other, without support', kharcha: 'Monthly kharcha (allowance)' };

export function installFundOps(ctx) {
  const { L, S, VIEWS, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, today, openDialog, closeDialog,
    cfg, uid, isAdmin, superAdmin, isCouncil, canVote, userName, personById, render, schedule, LANG, roleLabel, addEntry, allEntries } = ctx;
  const X = ctx.X, api = {}, ur = LANG === 'ur';
  const cats = () => { const c = cfg(); const own = Array.isArray(c.expCats) && c.expCats.length ? c.expCats : EXP_CATS; return own.map(x => ({ k: String(x.k), name: String(x.name || x.k), budget: Math.max(0, +x.budget || 0) })); };
  const catName = k => (cats().find(x => x.k === k) || { name: k === 'cake' ? 'Birthday cakes' : k === 'quiz' ? 'Kids quiz prizes' : k || 'Other' }).name;
  const ents = () => isAdmin() ? S.entries : (S.cEntries || []);
  const catOf = e => e.category || (e.type === 'bankCharge' ? 'bank' : String(e.id || '').startsWith('cake-') ? 'cake' : String(e.id || '').startsWith('quiz-') ? 'quiz' : e.kafalatId ? 'kafalat' : 'other');
  const expenses = Y => ents().filter(e => !e.cancelled && (e.type === 'expense' || e.type === 'bankCharge') && (!Y || String(e.date).startsWith(String(Y))));
  const official = () => isAdmin() || isCouncil();
  const ES = { year: String(new Date().getFullYear()) };

  /* ---------- gifts and expenses ---------- */
  VIEWS.expenses = () => {
    if (!official()) return '<p class="mute">Only the Chairman and the officials see the fund\'s expenses.</p>';
    const Y = ES.year, list = expenses(Y), byCat = new Map(), byMonth = new Map();
    for (const e of list) { const k = catOf(e); byCat.set(k, (byCat.get(k) || 0) + e.amount); const m = String(e.date).slice(0, 7); byMonth.set(m, (byMonth.get(m) || 0) + e.amount); }
    const total = list.reduce((a, e) => a + e.amount, 0), props = (S.expReqs || []).filter(x => x.status === 'pending');
    const years = [...new Set(ents().map(e => String(e.date).slice(0, 4)).filter(Boolean))].sort().reverse();
    return `<div class="head"><h2>🎁 Gifts and expenses</h2><div class="row">${isAdmin() ? '<button class="pri" data-act="expManual">+ Record an expense</button><button data-act="expNew">+ Claim an expense</button><button data-act="expCats">Categories and budgets</button>' : '<button class="pri" data-act="expNew">+ Claim an expense or gift</button>'}</div></div>
      <div class="row" style="margin-bottom:10px"><label class="sm">Year <select id="expY">${(years.length ? years : [Y]).map(y => opt(y, y, Y)).join('')}</select></label><span class="sm"><span>Total</span> <b class="num">${rs(total)}</b></span></div>
      ${(g => g.ok ? '' : `<div class="banner">Gifts and expenses start once the common fund holds ${rs(g.min)}. It holds ${rs(g.have)} now; until then the money stays for family support.</div>`)(expOpen())}${api.claimsCard()}
      <div class="grid"><div class="card"><h3>By category</h3><div class="scroll"><table class="ftable"><tr><th>Category</th><th>Budget</th><th>Spent</th><th>Left</th></tr>${cats().map(c => { const sp = byCat.get(c.k) || 0, left = c.budget ? c.budget - sp : null; return `<tr><td>${esc(c.name)}</td><td class="num">${c.budget ? num(c.budget) : '—'}</td><td class="num">${num(sp)}</td><td class="num ${left !== null && left < 0 ? 'bad' : ''}">${left === null ? '—' : num(left)}</td></tr>`; }).join('')}</table></div></div>
       <div class="card"><h3>By month</h3>${[...byMonth.entries()].sort().reverse().map(([m, a]) => `<div class="li"><div class="t">${esc(L.fmtMonth(m))}</div><div class="a num">${num(a)}</div></div>`).join('') || '<p class="mute sm">No expenses this year.</p>'}</div></div>
      <div class="card"><h3>All expenses and gifts</h3><div class="scroll"><table class="ftable"><tr><th>Date</th><th>Category</th><th>For</th><th>Account</th><th>Remarks</th><th>Amount</th></tr>${list.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(e => `<tr><td class="xs">${esc(fdate(e.date))}</td><td>${esc(catName(catOf(e)))}</td><td data-notr>${esc(e.recipient || e.personName || '')}</td><td class="xs">${esc(ACCOUNTS[e.account] || '')}</td><td class="sm" data-notr>${esc(e.note || '')}${S.expFiles?.[e.id] || e.hasPic ? ` <a href="#" data-act="expPic" data-id="${esc(e.id)}">🧾</a>` : ''}</td><td class="num">${num(e.amount)}</td></tr>`).join('') || '<tr><td colspan="6" class="mute">No expenses this year.</td></tr>'}</table></div></div>`;
  };
  ctx.AFTER.expenses = () => { $('#expY')?.addEventListener('change', e => { ES.year = e.target.value; render(); }); };
  const accSel = (id, v) => `<select id="${id}">${opt('', '— choose —', v)}${Object.entries(ACCOUNTS).map(([k, l]) => opt(k, l, v)).join('')}</select>`;
  const catSel = (id, v) => `<select id="${id}">${cats().map(c => opt(c.k, c.name, v)).join('')}</select>`;
  // Gifts and expenses are claims: the official (or the Chairman) who spent the money writes it in by hand with the bill's
  // picture, it is approved, and only then is it paid back from the common fund. They start only once the common fund
  // holds the amount set in Fund settings (Rs 50 lakh). The one who claims never approves their own claim, except the
  // Chairman, whose self-approval is marked for the Trustees. Above the set amount an official approves before the Chairman.
  // Every claim, approval and payment stays on the record: approvals can only be added, never changed or removed.
  const expOpen = () => { const c = cfg(), st = L.fundState(c, isAdmin() ? S.entries : (S.cEntries || [])); return { ok: !(+c.expenseFundMin > 0) || st.total >= +c.expenseFundMin, min: +c.expenseFundMin || 0, have: st.total }; };
  api.expOpen = expOpen;
  const apprs = p => p.approvals || [];
  const needOfficial = p => p.amount > (+cfg().expTwoAbove || 0) && !(p.selfApproved && p.uid === p.decidedBy);
  const hasOfficial = p => apprs(p).some(a => a.uid !== p.uid && a.role !== 'chair');
  const stageOf = p => p.status === 'reimbursed' ? 'Paid back' : p.status === 'declined' ? 'Declined' : p.status === 'approved' ? 'Approved: waiting to be paid back' : needOfficial(p) && !hasOfficial(p) ? 'Waiting for an official\'s approval' : 'Waiting for the Chairman';
  api.claimsForMe = () => (S.expReqs || []).filter(p => p.status === 'pending' && p.uid !== uid() && !isAdmin() && isCouncil() && needOfficial(p) && !hasOfficial(p));
  api.claimsForChair = () => isAdmin() ? (S.expReqs || []).filter(p => p.status === 'approved' || (p.status === 'pending' && (!needOfficial(p) || hasOfficial(p) || p.uid === uid()))) : [];
  function expForm() {
    const g = expOpen();
    if (!g.ok) return openDialog(`<div class="dh"><h3>Gifts and expenses</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><p>Gifts and expenses from the common fund start once the common fund holds ${rs(g.min)}. It holds ${rs(g.have)} now.</p><p class="sm mute">Until then the money stays for family support. Bank charges and kafalat are not affected.</p>`);
    openDialog(`<form data-form="expClaim" class="dlg" style="padding:0"><div class="dh"><h3>Claim an expense or gift</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">Write what you spent, with the bill or receipt. It is paid back to you after approval.</p>
      <div class="fs">${field('exC', 'Category', catSel('exC', 'gift'))}${field('exA', 'Amount spent (Rs)', inp('exA', '', 'type="number" min="1" required'))}
      ${field('exR', 'Spent on (person, shop or event)', inp('exR', ''))}${field('exD', 'Date spent', inp('exD', today(), 'type="date"'))}</div>
      ${field('exN', 'Details (required)', '<textarea id="exN" maxlength="500" rows="2"></textarea>')}
      ${field('exP', 'Bill or receipt picture (required)', '<input id="exP" type="file" accept="image/*" required>')}
      <p class="xs mute">${isAdmin() ? 'As Chairman you approve your own claim; it is marked "self-approved by the Chairman" for the Trustees.' : `Above ${rs(cfg().expTwoAbove)} an official approves it first, then the Chairman. You cannot approve your own claim.`}</p>
      <p class="err" id="exErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send the claim</button></div></form>`);
  }
  ACT.expNew = () => expForm();
  // v9.4: a simple expense written in by hand by the Chairman, whatever it was for; it goes straight into the ledger
  ACT.expManual = () => {
    if (!isAdmin()) return;
    const g = expOpen();
    openDialog(`<form data-form="expManual" class="dlg" style="padding:0"><div class="dh"><h3>Record an expense</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">Write any expense by hand. It is recorded in the ledger at once and can be corrected later only by a new entry.</p>
      ${field('emW', 'What was it for (required)', inp('emW', '', 'maxlength="200" required placeholder="e.g. Eid gifts, printing, a meeting"'))}
      <div class="fs">${field('emA', 'Amount (Rs)', inp('emA', '', 'type="number" min="1" inputmode="numeric" required'))}${field('emD', 'Date', inp('emD', today(), 'type="date" required'))}
      ${field('emF', 'Paid from', accSel('emF', 'cash'))}${field('emR', 'Paid to (optional)', inp('emR', '', 'maxlength="120"'))}</div>
      ${field('emP', 'Bill or receipt picture (optional)', '<input id="emP" type="file" accept="image/*">')}
      ${g.ok ? '' : `<p class="xs warn">The common fund holds ${rs(g.have)}, below the ${rs(g.min)} set for gifts and expenses.</p>`}
      <p class="err" id="emErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Record</button></div></form>`);
  };
  FORM.expManual = async () => {
    const amt = Math.round(+$('#emA').value || 0), what = $('#emW').value.trim(), d = $('#emD').value, acc = $('#emF').value, err = $('#emErr'), file = $('#emP')?.files?.[0];
    if (!what) return err.textContent = 'Write what the expense was for.'; if (!(amt > 0)) return err.textContent = 'Write the amount.';
    if (!d) return err.textContent = 'Choose the date.'; if (!acc) return err.textContent = 'Choose the account it was paid from.';
    let img = ''; if (file) { try { img = await X().smallPicture(file, 1000, 350000); } catch (e) { return err.textContent = 'This picture could not be read.'; } }
    try {
      const id = await addEntry({ type: 'expense', category: 'other', date: d, amount: amt, account: acc, recipient: $('#emR').value.trim().slice(0, 120), note: what.slice(0, 200), manual: true, ...(img ? { hasPic: true } : {}) });
      if (img && id) await dbApi.set('expenseFiles', id, { img, by: uid(), at: now() }).catch(() => {});
      closeDialog(); toast('Expense recorded in the ledger.'); render();
    } catch (e) { err.textContent = friendly(e); }
  };
  ACT.expPropose = () => expForm();
  api.expForm = expForm;
  FORM.expClaim = async () => {
    const amt = Math.round(+$('#exA').value || 0), note = $('#exN').value.trim(), err = $('#exErr'), file = $('#exP')?.files?.[0];
    if (!(amt > 0)) return err.textContent = 'Write the amount.'; if (!note) return err.textContent = 'Write the details.';
    if (!file) return err.textContent = 'Attach the bill or receipt picture.';
    if (!expOpen().ok) return err.textContent = 'Gifts and expenses have not started yet.';
    let img = ''; try { img = await X().smallPicture(file, 1000, 350000); } catch (e) { return err.textContent = 'This picture could not be read.'; }
    const id = newId('expenseRequests'), self = isAdmin();
    try {
      await dbApi.set('claimFiles', id, { img, by: uid(), at: now() });
      await dbApi.set('expenseRequests', id, { uid: uid(), name: S.me?.name || '', title: roleLabel(S.me), category: $('#exC').value, amount: amt, recipient: $('#exR').value.trim().slice(0, 120), spentOn: $('#exD').value || today(), note: note.slice(0, 500), hasReceipt: true,
        status: self ? 'approved' : 'pending', approvals: self ? [{ uid: uid(), name: S.me?.name || '', role: 'chair', self: true, note: 'Self-approved by the Chairman', at: Date.now() }] : [], ...(self ? { selfApproved: true, decidedBy: uid() } : {}), at: now() });
      if (!self) for (const u of (S.users || []).filter(u => u.status === 'approved' && u.uid !== uid() && (u.founder || (u.voting && !u.lapsed) || u.advisor || u.uid === S.owner?.uid))) X().notify?.(u.uid, 'An expense claim to approve', `${S.me?.name}: ${catName($('#exC').value)}, ${rs(amt)}`, 'info', `exc-${id}-${u.uid}`);
      closeDialog(); toast(self ? 'Recorded and self-approved. Pay it back from the list.' : 'Claim sent for approval.'); render();
    } catch (e) { err.textContent = friendly(e); }
  };
  ACT.expApprove = async t => {
    const p = (S.expReqs || []).find(x => x.id === t.dataset.id); if (!p || p.status !== 'pending') return;
    const own = p.uid === uid();
    if (own && !isAdmin()) return toast('You cannot approve your own claim.');
    const note = window.prompt(own ? 'Self-approval of your own claim. Your remarks (kept on the record):' : 'Your remarks (kept on the record):', ''); if (note === null) return;
    const a = { uid: uid(), name: S.me?.name || '', role: isAdmin() ? 'chair' : 'official', ...(own ? { self: true } : {}), note: note.slice(0, 200), at: Date.now() };
    const chairOk = isAdmin() && (own || !needOfficial(p) || hasOfficial(p));
    if (isAdmin() && !chairOk) return toast(`Above ${rs(cfg().expTwoAbove)} an official approves first.`);
    try {
      await dbApi.update('expenseRequests', p.id, { approvals: [...apprs(p), a], ...(chairOk ? { status: 'approved', decidedBy: uid(), decidedAt: now(), ...(own ? { selfApproved: true } : {}) } : {}) });
      if (chairOk && !own) X().notify?.(p.uid, 'Your expense claim was approved', `${catName(p.category)}: ${rs(p.amount)}. It will be paid back to you.`, 'info');
      if (!isAdmin()) X().notify?.(S.owner?.uid || '', 'An official approved an expense claim', `${p.name}: ${rs(p.amount)} (approved by ${S.me?.name})`, 'info', `exa-${p.id}`);
      toast(chairOk ? 'Approved. Pay it back from the list.' : 'Your approval is recorded. It now goes to the Chairman.');
    } catch (e) { toast(friendly(e)); }
  };
  ACT.expPay = async t => {
    const p = (S.expReqs || []).find(x => x.id === t.dataset.id); if (!p || p.status !== 'approved' || !isAdmin()) return;
    if (!expOpen().ok && p.category !== 'bank') return toast('Gifts and expenses have not started yet.');
    const acc = window.prompt('Paid back from which account? Write: jazzcash, easypaisa, bank or cash', 'cash'); if (acc === null) return;
    await busy(t, async () => {
      try { const id = await addEntry({ id: 'exp-' + p.id, type: p.category === 'bank' ? 'bankCharge' : 'expense', category: p.category, amount: p.amount, recipient: p.recipient, claimId: p.id, account: ACCOUNTS[acc.trim().toLowerCase()] ? acc.trim().toLowerCase() : '', note: `${p.selfApproved ? 'Self-approved by the Chairman. ' : ''}Paid back to ${p.name}: ${p.note}` });
        await dbApi.update('expenseRequests', p.id, { status: 'reimbursed', entryId: id, paidAt: now() }); X().notify?.(p.uid, 'Your expense was paid back', `${catName(p.category)}: ${rs(p.amount)}`, 'info'); toast('Paid back and recorded in the ledger.'); }
      catch (e) { toast(friendly(e)); }
    });
  };
  ACT.expNo = async t => { const p = (S.expReqs || []).find(x => x.id === t.dataset.id); if (!p || !isAdmin()) return; const why = window.prompt('Your remarks for declining:', ''); if (!why) return; try { await dbApi.update('expenseRequests', p.id, { status: 'declined', decidedBy: uid(), decidedAt: now(), chairNote: why.slice(0, 300) }); X().notify?.(p.uid, 'Your expense claim was declined', why, 'info'); } catch (e) { toast(friendly(e)); } };
  ACT.claimPic = async (t, ev) => { ev?.preventDefault(); const d = await dbApi.get('claimFiles', t.dataset.id).catch(() => null); if (!d?.img || !/^data:image\//.test(d.img)) return toast('No picture.'); openDialog(`<div class="dh"><h3>Bill or receipt</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><img src="${esc(d.img)}" alt="Receipt" style="max-width:100%">`); };
  const claimRow = p => `<div class="li"><div class="t"><b>${esc(catName(p.category))}</b> · ${rs(p.amount)} <span>on</span> <span data-notr>${esc(p.recipient || '')}</span> <span class="tag ${p.status === 'reimbursed' ? 'ok' : p.status === 'declined' ? 'bad' : 'acc'}">${esc(stageOf(p))}</span>${p.selfApproved ? ' <span class="tag warn">Self-approved by the Chairman</span>' : ''}
      <div class="xs mute">Claimed by <span data-notr>${esc(p.name)}</span> · ${esc(p.title || '')} · <span class="dt">${esc(fdt(p.at))}</span>${p.spentOn ? ' · spent ' + esc(fdate(p.spentOn)) : ''} · <a href="#" data-act="claimPic" data-id="${esc(p.id)}">Bill</a></div>
      ${p.note ? `<div class="sm" data-notr>${esc(p.note)}</div>` : ''}
      ${apprs(p).length ? `<div class="xs">${apprs(p).map(a => `✔ <span data-notr>${esc(a.name)}</span> (${a.self ? 'self-approved' : a.role === 'chair' ? 'Chairman' : 'official'}, <span class="dt">${esc(fdt(a.at))}</span>)${a.note ? ': <span data-notr>' + esc(a.note) + '</span>' : ''}`).join('<br>')}</div>` : ''}${p.chairNote ? `<div class="xs bad">Declined: <span data-notr>${esc(p.chairNote)}</span></div>` : ''}</div>
      <div class="a row" style="gap:6px;flex-wrap:wrap">${p.status === 'pending' && (p.uid !== uid() || isAdmin()) && (isAdmin() ? (p.uid === uid() || !needOfficial(p) || hasOfficial(p)) : (needOfficial(p) && !hasOfficial(p))) ? `<button class="pri sm" data-act="expApprove" data-id="${esc(p.id)}">${p.uid === uid() ? 'Self-approve' : 'Approve'}</button>` : ''}${isAdmin() && p.status === 'pending' ? `<button class="sm danger" data-act="expNo" data-id="${esc(p.id)}">Decline</button>` : ''}${isAdmin() && p.status === 'approved' ? `<button class="pri sm" data-act="expPay" data-id="${esc(p.id)}">Pay back</button>` : ''}</div></div>`;
  api.claimsCard = () => { const open = (S.expReqs || []).filter(p => ['pending', 'approved'].includes(p.status)), done = (S.expReqs || []).filter(p => !['pending', 'approved'].includes(p.status)).sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 10);
    return `<div class="card office"><h3>📥 Expense claims</h3>${open.map(claimRow).join('') || '<p class="mute sm">No open claims.</p>'}${done.length ? `<details><summary class="xs">Recent decisions (${done.length})</summary>${done.map(claimRow).join('')}</details>` : ''}</div>`; };
  ACT.expPic = async (t, ev) => { ev?.preventDefault(); const d = await dbApi.get('expenseFiles', t.dataset.id).catch(() => null); if (!d?.img) return toast('No picture.'); openDialog(`<div class="dh"><h3>Receipt</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><img src="${esc(d.img)}" alt="Receipt" style="max-width:100%">`); };
  ACT.expCats = () => {
    const list = cats();
    openDialog(`<form data-form="expCats" class="dlg" style="padding:0"><div class="dh"><h3>Categories and yearly budgets</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute">Budget 0 means no limit. Add a new category on an empty line.</p>
      ${[...list, { k: '', name: '', budget: 0 }, { k: '', name: '', budget: 0 }].map((c, i) => `<div class="row" style="gap:6px;margin-bottom:6px"><input data-cn="${i}" value="${esc(c.name)}" placeholder="Category name" style="flex:2"><input data-cb="${i}" type="number" min="0" value="${c.budget || ''}" placeholder="Budget (Rs)" style="flex:1"><input type="hidden" data-ck="${i}" value="${esc(c.k)}"></div>`).join('')}
      <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Save</button></div></form>`);
  };
  FORM.expCats = async () => {
    const out = $$('[data-cn]').map(el => { const i = el.dataset.cn, name = el.value.trim(); if (!name) return null; const k = ($(`[data-ck="${i}"]`).value || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) || 'c' + i); return { k, name: name.slice(0, 60), budget: Math.max(0, Math.round(+$(`[data-cb="${i}"]`).value || 0)) }; }).filter(Boolean);
    try { await dbApi.merge('config', 'main', { expCats: out.slice(0, 30) }); closeDialog(); toast('Saved.'); } catch (e) { toast(friendly(e)); }
  };

  /* ---------- reconciliation ---------- */
  const accOfEntry = e => e.account || (e.paymentId ? ((S.payments || []).find(p => p.id === e.paymentId)?.method || '') : '');
  api.expected = upto => {
    const out = Object.fromEntries([...Object.keys(ACCOUNTS), ''].map(k => [k, { inn: 0, out: 0 }]));
    for (const e of S.entries) {
      if (e.cancelled || (upto && String(e.date) > upto)) continue; const t = L.TYPES[e.type]; if (!t || !t.cash) continue;
      const a = ACCOUNTS[accOfEntry(e)] ? accOfEntry(e) : ''; if (t.cash > 0) out[a].inn += e.amount; else out[a].out += e.amount;
    }
    for (const x of S.transfers || []) { if (upto && String(x.date) > upto) continue; if (out[x.from]) out[x.from].out += x.amount; if (out[x.to]) out[x.to].inn += x.amount; }
    return out;
  };
  /* ---------- where the money is kept: cash in hand and each account (the Chairman and the Trustees only) ---------- */
  // Money comes in and goes out through JazzCash, Easypaisa or the bank, but the fund itself is kept mostly in cash with the
  // Chairman, so that it is there at any time. Moving it between them changes nothing in the fund's totals.
  api.holdings = () => {
    const ent = isAdmin() ? S.entries : (S.cEntries || []), open = cfg().openingBalances || {}, out = {};
    for (const k of Object.keys(ACCOUNTS)) out[k] = +open[k] || 0;
    let unlinked = 0;
    for (const e of ent) { if (e.cancelled) continue; const t = L.TYPES[e.type]; if (!t || !t.cash) continue; const a = ACCOUNTS[e.account] ? e.account : (isAdmin() ? accOfEntry(e) : ''); if (ACCOUNTS[a]) out[a] += t.cash * e.amount; else unlinked += t.cash * e.amount; }
    for (const x of S.transfers || []) { if (out[x.from] !== undefined) out[x.from] -= x.amount; if (out[x.to] !== undefined) out[x.to] += x.amount; }
    const total = Object.values(out).reduce((a, v) => a + v, 0) + unlinked;
    return { by: out, unlinked, total };
  };
  api.holdingsCard = () => {
    if (!(isAdmin() || S.me?.founder)) return '';
    const h = api.holdings(), last = (S.transfers || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 6);
    return `<div class="card holdings"><div class="head"><h3>Where the money is kept</h3>${isAdmin() ? '<button class="sm" data-act="trfNew">Move money</button>' : ''}</div>
      <p class="xs mute" style="margin-top:0">Members pay and receive through JazzCash, Easypaisa or the bank; the fund itself is kept mostly in cash with the Chairman, so it is there at any time. Only the Chairman and the Trustees see this.</p>
      <div class="kpis">${Object.entries(ACCOUNTS).map(([k, l]) => `<div class="${k === 'cash' ? 'hl' : ''}"><span>${esc(l)}</span><b class="num ${h.by[k] < 0 ? 'bad' : ''}">${num(h.by[k])}</b></div>`).join('')}<div><span>Total held</span><b class="num">${num(h.total)}</b></div></div>
      ${h.unlinked ? `<p class="xs mute">${num(h.unlinked)} <span>is on older records with no account; set the opening balances under Reconciliation to match.</span></p>` : ''}
      ${last.length ? `<div class="xs mute" style="margin-top:6px">Recent moves</div>${last.map(x => `<div class="li"><div class="t sm">${esc(ACCOUNTS[x.from] || x.from)} → ${esc(ACCOUNTS[x.to] || x.to)}<div class="xs mute"><span class="dt">${esc(fdate(x.date))}</span>${x.note ? ' · <span data-notr>' + esc(x.note) + '</span>' : ''}</div></div><div class="a num">${num(x.amount)}</div></div>`).join('')}` : ''}</div>`;
  };
  ACT.trfNew = () => {
    if (!isAdmin()) return; const h = api.holdings();
    openDialog(`<form data-form="trf" class="dlg" style="padding:0"><div class="dh"><h3>Move money between accounts</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">For example: cash taken out of JazzCash, or cash put into the bank. The fund's total does not change.</p>
      <div class="fs">${field('tfF', 'From', `<select id="tfF">${Object.entries(ACCOUNTS).map(([k, l]) => opt(k, `${l} (${num(h.by[k])})`, 'jazzcash')).join('')}</select>`)}${field('tfT', 'To', `<select id="tfT">${Object.entries(ACCOUNTS).map(([k, l]) => opt(k, l, 'cash')).join('')}</select>`)}${field('tfA', 'Amount (Rs)', inp('tfA', '', 'type="number" min="1"'))}${field('tfD', 'Date', inp('tfD', today(), 'type="date"'))}${field('tfC', 'Charge for the move (Rs, if any)', inp('tfC', '0', 'type="number" min="0"'))}</div>
      ${field('tfN', 'Note (optional)', inp('tfN', '', 'maxlength="200"'))}<p class="err" id="tfErr"></p>
      <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Record the move</button></div></form>`);
  };
  FORM.trf = async () => {
    const f = $('#tfF').value, t = $('#tfT').value, a = Math.round(+$('#tfA').value || 0), fee = Math.max(0, Math.round(+$('#tfC').value || 0)), err = $('#tfErr');
    if (f === t) return err.textContent = 'Choose two different accounts.'; if (!(a > 0)) return err.textContent = 'Write the amount.';
    try {
      await dbApi.set('transfers', newId('transfers'), { from: f, to: t, amount: a, date: $('#tfD').value || today(), note: $('#tfN').value.trim().slice(0, 200), by: uid(), at: now() });
      if (fee) await addEntry({ type: 'bankCharge', category: 'bank', amount: fee, account: f, date: $('#tfD').value || today(), note: `Charge for moving money: ${ACCOUNTS[f]} to ${ACCOUNTS[t]}` });
      closeDialog(); toast('Recorded. The fund\'s total is unchanged.');
    } catch (e) { err.textContent = friendly(e); }
  };
  VIEWS.reconcile = () => {
    if (!isAdmin()) return '<p class="mute">Only the Chairman reconciles the accounts.</p>';
    const ex = api.expected(), last = (S.recons || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)), lr = last[0];
    const open = cfg().openingBalances || {};
    return `<div class="head"><h2>🧮 Reconciliation</h2></div>
      <p class="sm mute" style="margin-top:0">For each account: what the app expects (opening balance + money in − money out recorded through that account) next to the balance on your statement. Enter the statement balances and save; any difference is highlighted.</p>
      ${api.holdingsCard()}
      <form data-form="recon" class="card"><div class="scroll"><table class="ftable"><tr><th>Account</th><th>Opening</th><th>In</th><th>Out</th><th>App expects</th><th>Statement</th><th>Difference</th></tr>
      ${Object.entries(ACCOUNTS).map(([k, l]) => { const o = +open[k] || 0, e = o + ex[k].inn - ex[k].out, prev = lr?.rows?.find(x => x.acc === k); return `<tr><td><b>${esc(l)}</b></td><td><input data-ob="${k}" type="number" value="${o || ''}" style="max-width:110px;min-height:36px"></td><td class="num">${num(ex[k].inn)}</td><td class="num">${num(ex[k].out)}</td><td class="num"><b>${num(e)}</b></td><td><input data-act-bal="${k}" data-exp="${e}" type="number" value="${prev ? prev.actual : ''}" style="max-width:130px;min-height:36px"></td><td class="num" id="rd-${k}"></td></tr>`; }).join('')}
      <tr><td colspan="7" class="xs mute">${ex[''].inn || ex[''].out ? `<span>Not linked to an account:</span> <span>in</span> ${num(ex[''].inn)}, <span>out</span> ${num(ex[''].out)}. <span>Older records have no account; use the opening balances to match.</span>` : ''}</td></tr></table></div>
      ${field('rcN', 'Remarks (what explains a difference)', '<textarea id="rcN" maxlength="500" rows="2"></textarea>')}
      <div class="row"><button class="pri">Save this reconciliation</button><button type="button" data-act="rcCharge">+ Add a missing bank charge</button><button type="button" data-act="expNew">+ Add a missing expense</button></div></form>
      <div class="card"><h3>Earlier reconciliations</h3>${last.map(r => `<div class="li"><div class="t"><b class="dt">${esc(fdt(r.at))}</b><div class="xs">${(r.rows || []).map(x => `${esc(ACCOUNTS[x.acc] || x.acc)}: <span class="${x.diff ? 'bad' : 'ok'}">${x.diff ? (x.diff > 0 ? '+' : '') + num(x.diff) : '✓'}</span>`).join(' · ')}</div>${r.note ? `<div class="sm" data-notr>${esc(r.note)}</div>` : ''}</div></div>`).join('') || '<p class="mute sm">None yet.</p>'}</div>`;
  };
  ctx.AFTER.reconcile = () => {
    const upd = () => $$('[data-act-bal]').forEach(el => { const k = el.dataset.actBal, d = el.value === '' ? null : Math.round(+el.value - +el.dataset.exp), c = $('#rd-' + k); if (c) { c.textContent = d === null ? '' : d === 0 ? '✓' : (d > 0 ? '+' : '') + num(d); c.className = 'num ' + (d === null ? '' : d === 0 ? 'ok' : 'bad'); } });
    $$('[data-act-bal]').forEach(el => el.addEventListener('input', upd)); upd();
  };
  FORM.recon = async () => {
    const ob = Object.fromEntries($$('[data-ob]').map(el => [el.dataset.ob, Math.round(+el.value || 0)]));
    const ex = api.expected(), rows = Object.keys(ACCOUNTS).map(k => { const el = $(`[data-act-bal="${k}"]`), expd = (ob[k] || 0) + ex[k].inn - ex[k].out; return el.value === '' ? null : { acc: k, expected: expd, actual: Math.round(+el.value), diff: Math.round(+el.value) - expd }; }).filter(Boolean);
    if (!rows.length) return toast('Enter at least one statement balance.');
    try { await dbApi.merge('config', 'main', { openingBalances: ob }); await dbApi.set('reconciliations', newId('reconciliations'), { rows, note: $('#rcN').value.trim().slice(0, 500), by: uid(), at: now() }); toast(rows.some(r => r.diff) ? 'Saved. Some accounts do not match yet.' : 'Saved. All accounts match.'); render(); }
    catch (e) { toast(friendly(e)); }
  };
  ACT.rcCharge = () => expForm({ category: 'bank' });

  /* ---------- kafalat ---------- */
  const kaf = () => S.kafalat || [];
  const monthKey = () => today().slice(0, 7);
  const runsThisMonth = k => k.status === 'active' && !k.paused && (!k.from || k.from.slice(0, 7) <= monthKey()) && (!k.until || k.until.slice(0, 7) >= monthKey());
  const paidThisMonth = k => S.entries.some(e => !e.cancelled && e.kafalatId === k.id && e.kafKind === 'stipend' && String(e.date).startsWith(monthKey()));
  VIEWS.kafalat = () => {
    if (!official()) return '<p class="mute">Kafalat is seen only by the Chairman and the officials.</p>';
    const act = kaf().filter(k => k.status === 'active'), prop = kaf().filter(k => k.status === 'proposed'), due = isAdmin() ? act.filter(k => runsThisMonth(k) && !paidThisMonth(k) && +k.monthly > 0) : [];
    const spent = (isAdmin() ? S.entries : S.cEntries || []).filter(e => !e.cancelled && e.kafalatId && String(e.date).startsWith(today().slice(0, 4))).reduce((a, e) => a + e.amount, 0);
    const card = k => { const p = personById(k.personId), pl = (S.kafPledges?.[k.id] || []); const due = isAdmin() && runsThisMonth(k) && !paidThisMonth(k) && +k.monthly > 0;
      return `<div class="vcard kaf"><div class="row" style="justify-content:space-between"><b data-notr>${esc(k.name || p?.fullName || '')}</b><span class="tag ${k.status === 'active' ? 'ok' : 'acc'}">${esc(KAF_KIND[k.kind] || k.kind)}</span></div>
        <div class="sm"><span>Monthly stipend</span> <b class="num">${rs(k.monthly || 0)}</b>${k.education ? ` · <span>education</span> ${rs(k.education)}` : ''}${k.health ? ` · <span>health</span> ${rs(k.health)}` : ''}${k.eid ? ` · <span>Eid</span> ${rs(k.eid)}` : ''}</div>
        ${k.guardian ? `<div class="xs mute"><span>Guardian</span>: <span data-notr>${esc(k.guardian)}</span></div>` : ''}
        <div class="xs mute">${k.from ? `<span>From</span> ${esc(fdate(k.from))}` : ''}${k.until ? ` · <span>until</span> ${esc(fdate(k.until))}` : ''}${k.method ? ` · ${esc(ACCOUNTS[k.method] || k.method)}` : ''}${k.paused ? ' · <b class="bad">⏸ <span>Paused</span></b>' : ''}${paidThisMonth(k) ? ' · <span class="ok">✓ <span>paid this month</span></span>' : ''}</div>
        ${k.putUp ? `<div class="xs mute">⬆️ <span data-notr>${esc(k.putUp.name)}</span> · ${esc(k.putUp.title || '')}: <span data-notr>${esc(k.putUp.note || '')}</span></div>` : ''}
        ${pl.length ? `<div class="xs">🤝 <span>Sponsors' pledges</span>: ${pl.map(x => `<span data-notr>${esc(x.name)}</span> ${rs(x.monthly)}`).join(', ')}</div>` : ''}
        ${(S.kafNotes?.[k.id] || []).slice(-3).map(n => `<div class="xs">📝 <span class="dt">${esc(fdate(n.date || ''))}</span> <span data-notr>${esc(n.text)}</span> <span class="mute" data-notr>(${esc(n.name)})</span></div>`).join('')}
        <div class="row" style="margin-top:6px;gap:6px">${isAdmin() && k.status === 'proposed' ? `<button class="pri sm" data-act="kafOk" data-id="${esc(k.id)}">Approve kafalat</button><button class="sm danger" data-act="kafNo" data-id="${esc(k.id)}">Decline</button>` : ''}
         ${due ? `<button class="pri sm" data-act="kafPay" data-id="${esc(k.id)}" data-k="stipend">Pay this month's stipend</button>` : ''}${isAdmin() && k.status === 'active' ? `<button class="sm" data-act="kafPay" data-id="${esc(k.id)}" data-k="allowance">Pay an allowance</button><button class="sm" data-act="kafEdit" data-id="${esc(k.id)}">Change amount</button><button class="sm" data-act="kafPause" data-id="${esc(k.id)}">${k.paused ? '▶️ Resume' : '⏸ Pause'}</button><button class="sm" data-act="kafEnd" data-id="${esc(k.id)}">Stop</button>` : ''}
         <button class="sm" data-act="kafNote" data-id="${esc(k.id)}">📝 Progress note</button>${!isAdmin() ? `<button class="sm" data-act="kafPledge" data-id="${esc(k.id)}">🤝 Pledge monthly</button>` : ''}</div></div>`; };
    return `<div class="head"><h2>🤲 Kafalat and monthly kharcha</h2><button class="pri" data-act="kafNew">+ Put up a case</button></div>
      <p class="sm mute" style="margin-top:0">Every child and person in the family is everyone's responsibility. Kafalat is a monthly stipend and allowances from the common fund for orphans, widows and others without support; a monthly kharcha can be set for anyone. Each one starts only after the Chairman approves it. Private: only the Chairman and the officials see it.</p>
      ${due.length ? `<div class="card office"><h3>📅 This month's payouts, ready for your confirmation</h3>${due.map(k => `<div class="li"><div class="t"><b data-notr>${esc(k.name)}</b><div class="xs mute">${esc(KAF_KIND[k.kind] || '')} · ${esc(ACCOUNTS[k.method] || '')}</div></div><div class="a num">${num(k.monthly)}</div></div>`).join('')}<div class="row"><button class="pri" data-act="kafPayAll">✅ Confirm and record all (${rs(due.reduce((a, k) => a + (+k.monthly || 0), 0))})</button></div></div>` : ''}
      <div class="kpis"><div><span>Active cases</span><b class="num">${act.length}</b></div><div><span>Monthly stipends</span><b class="num">${num(act.reduce((a, k) => a + (+k.monthly || 0), 0))}</b></div><div><span>Paid this year</span><b class="num">${num(spent)}</b></div></div>
      ${prop.length ? `<h3>Put up, waiting for the Chairman</h3>${prop.map(card).join('')}` : ''}<h3>Active</h3>${act.map(card).join('') || '<p class="mute sm">No active cases.</p>'}`;
  };
  ACT.kafNew = () => {
    const people = (isAdmin() ? S.persons : (S.cInfo?.persons || [])).filter(p => !p.deathDate).sort((a, b) => a.fullName < b.fullName ? -1 : 1);
    openDialog(`<form data-form="kafNew" class="dlg" style="padding:0"><div class="dh"><h3>Put up a kafalat case</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="fs">${field('kfP', 'Family member', `<select id="kfP">${opt('', '— choose —')}${people.map(p => opt(p.id, p.fullName)).join('')}</select>`)}${field('kfK', 'Situation', `<select id="kfK">${Object.entries(KAF_KIND).map(([k, l]) => opt(k, l)).join('')}</select>`)}
      ${field('kfG', 'Guardian (for a child)', inp('kfG', ''))}${field('kfM', 'Monthly stipend (Rs)', inp('kfM', '', 'type="number" min="0"'))}${field('kfE', 'Education allowance a year (Rs)', inp('kfE', '', 'type="number" min="0"'))}${field('kfH', 'Health allowance a year (Rs)', inp('kfH', '', 'type="number" min="0"'))}${field('kfI', 'Eid allowance (Rs)', inp('kfI', '', 'type="number" min="0"'))}${field('kfF', 'Starts from', inp('kfF', today(), 'type="date"'))}${field('kfU', 'Until (optional)', inp('kfU', '', 'type="date"'))}${field('kfMt', 'Paid by', accSel('kfMt', 'jazzcash'))}</div>
      ${field('kfN', 'Your recommendation (required)', '<textarea id="kfN" maxlength="500" rows="3"></textarea>')}
      <p class="xs mute">${isAdmin() ? 'You can approve it straight away.' : 'It goes to the Chairman for approval.'} Private: only the Chairman and the officials see it.</p>
      <p class="err" id="kfErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Put up</button></div></form>`);
  };
  FORM.kafNew = async () => {
    const pid = $('#kfP').value, err = $('#kfErr'), note = $('#kfN').value.trim(), people = isAdmin() ? S.persons : (S.cInfo?.persons || []), p = people.find(x => x.id === pid);
    if (!p) return err.textContent = 'Choose the family member.'; if (!note) return err.textContent = 'Write your recommendation.';
    const n = id => Math.max(0, Math.round(+$(id).value || 0));
    try { await dbApi.set('kafalat', newId('kafalat'), { personId: p.id, name: p.fullName, kind: $('#kfK').value, guardian: $('#kfG').value.trim().slice(0, 80), monthly: n('#kfM'), education: n('#kfE'), health: n('#kfH'), eid: n('#kfI'), from: $('#kfF').value || today(), until: $('#kfU').value || '', method: $('#kfMt').value || '', status: 'proposed', putUp: { by: uid(), name: S.me?.name || '', title: roleLabel(S.me), note: note.slice(0, 500) }, createdBy: uid(), at: now() }); closeDialog(); toast(isAdmin() ? 'Put up. Approve it below.' : 'Sent to the Chairman.'); }
    catch (e) { err.textContent = friendly(e); }
  };
  ACT.kafOk = async t => { const k = kaf().find(x => x.id === t.dataset.id); if (!k) return; const why = window.prompt("Chairman's remarks:", 'Approved'); if (!why) return; try { await dbApi.update('kafalat', k.id, { status: 'active', startDate: k.from || today(), approvedBy: uid(), chairNote: why.slice(0, 300), approvedAt: now() }); toast('Kafalat approved.'); } catch (e) { toast(friendly(e)); } };
  ACT.kafNo = async t => { const why = window.prompt("Chairman's remarks for declining:", ''); if (!why) return; try { await dbApi.update('kafalat', t.dataset.id, { status: 'declined', chairNote: why.slice(0, 300), decidedAt: now() }); } catch (e) { toast(friendly(e)); } };
  ACT.kafPause = async t => { const k = kaf().find(x => x.id === t.dataset.id); if (!k) return; try { await dbApi.update('kafalat', k.id, { paused: !k.paused, pausedAt: now() }); toast(k.paused ? 'Resumed.' : 'Paused.'); } catch (e) { toast(friendly(e)); } };
  ACT.kafEdit = async t => { const k = kaf().find(x => x.id === t.dataset.id); if (!k) return; const v = window.prompt('New monthly amount (Rs):', String(k.monthly || 0)); if (v === null) return; const why = window.prompt("Chairman's remarks for the change:", ''); if (!why) return; try { await dbApi.update('kafalat', k.id, { monthly: Math.max(0, Math.round(+v || 0)), changes: [...(k.changes || []), { from: k.monthly || 0, to: Math.max(0, Math.round(+v || 0)), note: why.slice(0, 200), at: Date.now() }] }); toast('Changed.'); } catch (e) { toast(friendly(e)); } };
  ACT.kafPayAll = async t => {
    const list = kaf().filter(k => runsThisMonth(k) && !paidThisMonth(k) && +k.monthly > 0); if (!list.length) return;
    if (!window.confirm(`Record ${list.length} payout(s) for this month, ${rs(list.reduce((a, k) => a + (+k.monthly || 0), 0))} in total, from the common fund?`)) return;
    await busy(t, async () => { for (const k of list) { try { await addEntry({ id: `kaf-${k.id}-${monthKey()}`, type: 'expense', category: k.kind === 'kharcha' ? 'kharcha' : 'kafalat', kafalatId: k.id, kafKind: 'stipend', amount: Math.round(+k.monthly), personId: k.personId, recipient: k.guardian || k.name, account: k.method || '', note: `${k.kind === 'kharcha' ? 'Monthly kharcha' : 'Kafalat stipend'} ${monthKey()}: ${k.name}` }); } catch (e) { toast(friendly(e)); } } toast('Recorded.'); render(); });
  };
  ACT.kafEnd = async t => { const why = window.prompt('Why does this kafalat end?', ''); if (!why) return; try { await dbApi.update('kafalat', t.dataset.id, { status: 'ended', endDate: today(), chairNote: why.slice(0, 300) }); } catch (e) { toast(friendly(e)); } };
  ACT.kafPay = async t => {
    const k = kaf().find(x => x.id === t.dataset.id); if (!k) return; const stip = t.dataset.k === 'stipend';
    let amt = stip ? +k.monthly : +window.prompt('Allowance amount (Rs):', String(k.education || k.health || k.eid || '')); if (!(amt > 0)) return;
    const acc = window.prompt('Paid from which account? Write: jazzcash, easypaisa, bank or cash', 'jazzcash'); if (acc === null) return;
    const what = stip ? `Kafalat stipend ${monthKey()}` : (window.prompt('Which allowance? (education, health, Eid or other)', 'education') || 'allowance');
    await busy(t, async () => { try { await addEntry({ id: stip ? `kaf-${k.id}-${monthKey()}` : undefined, type: 'expense', category: k.kind === 'kharcha' ? 'kharcha' : 'kafalat', kafalatId: k.id, kafKind: stip ? 'stipend' : 'allowance', amount: Math.round(amt), personId: k.personId, recipient: k.guardian || k.name, account: ACCOUNTS[acc.trim().toLowerCase()] ? acc.trim().toLowerCase() : '', note: `${what}: ${k.name}` }); toast('Recorded.'); render(); } catch (e) { toast(friendly(e)); } });
  };
  ACT.kafNote = async t => { const text = window.prompt('Progress note (school, health, needs):', ''); if (!text) return; try { await dbApi.setSub('kafalat', t.dataset.id, 'notes', newId('notes'), { uid: uid(), name: S.me?.name || '', text: text.slice(0, 500), date: today(), at: now() }); toast('Note added.'); } catch (e) { toast(friendly(e)); } };
  ACT.kafPledge = async t => { const v = Math.round(+window.prompt('How much will you give each month for this case (Rs)? You pay it as a donation to the common fund.', '') || 0); if (!(v > 0)) return; try { await dbApi.setSub('kafalat', t.dataset.id, 'pledges', uid(), { uid: uid(), name: S.me?.name || '', monthly: v, at: now() }); toast('JazakAllah. Your pledge is recorded.'); } catch (e) { toast(friendly(e)); } };
  const kw = {};
  api.watchKafalat = () => { if (!official()) return; for (const k of kaf()) { if (kw[k.id]) continue; kw[k.id] = 1; dbApi.listenSub('kafalat', k.id, 'notes', d => { (S.kafNotes = S.kafNotes || {})[k.id] = d.sort((a, b) => L.toMs(a.at) - L.toMs(b.at)); schedule(); }, () => {}); dbApi.listenSub('kafalat', k.id, 'pledges', d => { (S.kafPledges = S.kafPledges || {})[k.id] = d; schedule(); }, () => {}); } };
  api.kafalatDue = () => isAdmin() ? kaf().filter(k => runsThisMonth(k) && !paidThisMonth(k) && +k.monthly > 0) : [];

  /* ---------- meetings ---------- */
  const AUD = { all: 'Everyone in the family', council: 'Council (Trustees, Council Members, Advisors)', trustees: 'Trustees only', people: 'Chosen people (private)' };
  const meetings = () => { const m = new Map(); for (const x of [...(S.meetAll || []), ...(S.meetMine || []), ...(S.meetCouncil || []), ...(S.meetTrustees || [])]) m.set(x.id, x); return [...m.values()].filter(x => !x.cancelled); };
  const startMs = m => new Date(m.when).getTime() || 0;
  api.upcomingMeetings = () => meetings().filter(m => startMs(m) + (m.mins || 60) * 60000 > Date.now()).sort((a, b) => startMs(a) - startMs(b));
  const room = () => 'FWF-' + Array.from(crypto.getRandomValues(new Uint8Array(10))).map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const joinUrl = m => `https://meet.jit.si/${encodeURIComponent(m.room)}#userInfo.displayName=${encodeURIComponent(JSON.stringify(S.me?.name || ''))}`;
  const canJoin = m => Date.now() >= startMs(m) - 15 * 60000 && Date.now() <= startMs(m) + (m.mins || 60) * 60000;
  VIEWS.meet = () => {
    const up = api.upcomingMeetings(), past = meetings().filter(m => !up.includes(m)).sort((a, b) => startMs(b) - startMs(a)).slice(0, 10);
    const row = m => `<div class="li"><span aria-hidden="true" style="font-size:22px">${m.aud === 'people' ? '🔒' : '📹'}</span><div class="t"><b data-notr>${esc(m.title)}</b><div class="xs mute"><span class="dt">${esc(fdt(startMs(m)))}</span> · ${m.mins || 60} <span>minutes</span> · ${esc(AUD[m.aud] || '')}</div><div class="xs mute"><span>Called by</span> <span data-notr>${esc(m.byName || '')}</span>${m.note ? ' · <span data-notr>' + esc(m.note) + '</span>' : ''}</div></div>
      <div class="a row" style="gap:6px">${canJoin(m) ? `<a class="btn pri sm" href="${esc(joinUrl(m))}" target="_blank" rel="noopener">Join</a>` : ''}${m.by === uid() || isAdmin() ? `<button class="sm" data-act="meetCancel" data-id="${esc(m.id)}">Cancel</button>` : ''}</div></div>`;
    return `<div class="head"><h2>📹 Meetings</h2><button class="pri" data-act="meetNew">+ Schedule a meeting</button></div>
      <div class="card"><h3>Coming up</h3>${up.map(row).join('') || '<p class="mute sm">No meetings yet.</p>'}</div>
      ${past.length ? `<div class="card"><h3>Earlier</h3>${past.map(row).join('')}</div>` : ''}
      <p class="xs mute">The video call opens in your browser or the Jitsi Meet app (free). Join opens 15 minutes before the start. The first person to join may be asked to sign in with Google, GitHub or Facebook to start the room. Good internet is needed; up to about 20 to 25 people work well. Only the people invited see a private meeting.</p>`;
  };
  ACT.meetNew = (t, ev, pre = {}) => {
    const dir = (S.pubDir?.list || []).filter(x => x.uid !== uid()), off = isCouncil() || isAdmin();
    const d = new Date(Date.now() + 864e5), dv = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    openDialog(`<form data-form="meet" class="dlg" style="padding:0"><div class="dh"><h3>Schedule a meeting</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${field('mtT', 'Subject', inp('mtT', pre.title || '', 'maxlength="120"'))}<div class="fs">${field('mtD', 'Date', inp('mtD', pre.date || dv, 'type="date"'))}${field('mtH', 'Time', inp('mtH', pre.time || '20:00', 'type="time"'))}${field('mtM', 'Minutes', inp('mtM', '60', 'type="number" min="10" max="240"'))}
      ${field('mtA', 'Who is invited', `<select id="mtA">${Object.entries(AUD).filter(([k]) => off || k === 'people').map(([k, l]) => opt(k, l, pre.aud || (off ? 'all' : 'people'))).join('')}</select>`)}</div>
      <div id="mtPeople" class="wa-rows" style="max-height:200px;overflow:auto">${dir.map(x => `<label class="chk"><input type="checkbox" data-mp="${esc(x.uid)}"${(pre.people || []).includes(x.uid) ? ' checked' : ''}> <span data-notr>${esc(x.name)}</span> <span class="xs mute">${esc(x.role || '')}</span></label>`).join('')}</div>
      ${field('mtN', 'Agenda (optional)', '<textarea id="mtN" maxlength="300" rows="2"></textarea>')}
      <p class="err" id="mtErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Schedule</button></div></form>`, dl => {
      const sync = () => { dl.querySelector('#mtPeople').style.display = dl.querySelector('#mtA').value === 'people' ? '' : 'none'; };
      dl.querySelector('#mtA').addEventListener('change', sync); sync();
    });
  };
  FORM.meet = async () => {
    const t = $('#mtT').value.trim(), aud = $('#mtA').value, err = $('#mtErr'), when = `${$('#mtD').value}T${$('#mtH').value}`;
    if (!t) return err.textContent = 'Write the subject.'; if (!(new Date(when).getTime() > Date.now() - 3600e3)) return err.textContent = 'Choose a date and time.';
    const people = $$('[data-mp]').filter(x => x.checked).map(x => x.dataset.mp);
    if (aud === 'people' && !people.length) return err.textContent = 'Choose who is invited.';
    if (aud !== 'people' && !(isCouncil() || isAdmin())) return err.textContent = 'Only the officials can call a family or council meeting.';
    try { await dbApi.set('meetings', newId('meetings'), { title: t.slice(0, 120), when, mins: Math.min(240, Math.max(10, +$('#mtM').value || 60)), aud, invitees: aud === 'people' ? [uid(), ...people].slice(0, 50) : [], room: room(), note: $('#mtN').value.trim().slice(0, 300), by: uid(), byName: S.me?.name || '', createdAt: now() }); closeDialog(); toast('Meeting scheduled.'); }
    catch (e) { err.textContent = friendly(e); }
  };
  ACT.meetCancel = async t => { if (!window.confirm('Cancel this meeting?')) return; try { await dbApi.update('meetings', t.dataset.id, { cancelled: true }); } catch (e) { toast(friendly(e)); } };
  // a private video call with one person, straight from a one-to-one chat
  api.callNow = async (other, name) => {
    const m = { title: `${S.me?.name || ''} & ${name || ''}`, when: new Date().toISOString().slice(0, 16), mins: 60, aud: 'people', invitees: [uid(), other], room: room(), note: '', by: uid(), byName: S.me?.name || '', createdAt: now() };
    const w = window.open('about:blank', '_blank');
    try { await dbApi.set('meetings', newId('meetings'), m); if (w) w.location.href = joinUrl(m); else location.href = joinUrl(m); toast('Video call started. The other person can join from Meetings.'); } catch (e) { w?.close(); toast(friendly(e)); }
  };
  api.meetTicker = () => api.upcomingMeetings().filter(m => startMs(m) - Date.now() < 2 * 864e5 && m.aud !== 'people').map(m => ['📹', `<span>Meeting</span>: <bdi data-notr>${esc(m.title)}</bdi> · <span>${esc(fdt(startMs(m)))}</span>`]);
  api.meetSoon = () => api.upcomingMeetings().find(m => canJoin(m));
  /* ---------- appeals and objections: heard by the Trustees, decided by the Chairman ---------- */
  // Dastoor: nobody leaves the fund or is cut off from the family over a personal grudge. Being upset is a member's
  // right, so it is written here as an appeal or a note of displeasure; membership, family records and own savings stay.
  const APK = { objection: 'Objection to a decision', displeasure: 'Displeasure or complaint', other: 'Other appeal' };
  const apOps = {};
  api.watchAppeals = () => { for (const a of S.objections || []) { if (apOps[a.id]) continue; apOps[a.id] = 1; dbApi.listenSub('objections', a.id, 'opinions', d => { (S.apOpinions = S.apOpinions || {})[a.id] = d.sort((x, y) => L.toMs(x.at) - L.toMs(y.at)); schedule(); }, () => {}); } };
  VIEWS.appeals = () => {
    const list = (S.objections || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)), trustee = superAdmin() || !!S.me?.founder;
    const card = a => { const ops = (S.apOpinions || {})[a.id] || [], mine = ops.some(o => o.uid === uid());
      return `<div class="vcard file"><div class="row" style="justify-content:space-between"><b>${esc(APK[a.kind] || a.kind)}</b><span class="tag ${a.status === 'open' ? 'warn' : 'ok'}">${a.status === 'open' ? 'Open' : 'Decided'}</span></div>
        <div class="xs mute"><span data-notr>${esc(a.name)}</span> · <span class="dt">${esc(fdt(a.at))}</span>${a.about ? ` · <span>about</span> <span data-notr>${esc(a.aboutTitle || '')}</span>` : ''}</div>
        <div class="sm" style="margin:6px 0" data-notr>${esc(a.text)}</div>
        ${ops.length ? `<div class="noting"><div class="nh">⚖️ <span>Trustees' opinions</span></div>${ops.map(o => `<div class="li"><div class="t"><b data-notr>${esc(o.name)}</b> <span class="xs mute">${esc(o.title || '')} · <span class="dt">${esc(fdt(o.at))}</span></span><div class="sm" data-notr>${esc(o.text)}</div></div></div>`).join('')}</div>` : ''}
        ${a.decision ? `<div class="yact chairact"><b>🛡️ <span>Chairman's decision</span></b> <span class="xs mute dt">${esc(fdt(a.decidedAt))}</span><div class="sm" data-notr>${esc(a.decision)}</div></div>` : ''}
        <div class="row" style="margin-top:6px;gap:6px">${a.status === 'open' && trustee && !isAdmin() && !mine ? `<button class="sm pri" data-act="apOpinion" data-id="${esc(a.id)}">⚖️ Give my opinion</button>` : ''}${a.status === 'open' && isAdmin() ? `<button class="sm pri" data-act="apDecide" data-id="${esc(a.id)}">🛡️ Decide</button>` : ''}</div></div>`; };
    return `<div class="head"><h2>⚖️ Appeals and objections</h2><button class="pri" data-act="apNew">+ Write an appeal</button></div>
      <p class="sm mute" style="margin-top:0">If you disagree with a decision or are upset about something, write it here. It is looked at through the fund's set process, and everything stays on record. In our family nobody leaves the fund or is cut off from the family over a personal grudge: being upset is your right, and it is heard here.</p>
      ${list.map(card).join('') || '<p class="mute sm">No appeals.</p>'}`;
  };
  ACT.apNew = (t, ev, about) => {
    about = about || t?.dataset?.about || '';
    const reqs = (isAdmin() ? S.requests : (isCouncil() ? S.cRequests : S.requests) || []).filter(r => r.uid === uid() && r.status !== 'pending');
    openDialog(`<form data-form="appeal" class="dlg" style="padding:0"><div class="dh"><h3>Write an appeal</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="fs">${field('apK', 'Kind', `<select id="apK">${Object.entries(APK).map(([k, l]) => opt(k, l, about ? 'objection' : 'displeasure')).join('')}</select>`)}${field('apA', 'About a decision (optional)', `<select id="apA">${opt('', '— none —')}${reqs.map(r => opt(r.id, `${L.OCC[r.occasion] || ''}: ${r.personName || ''}`, about || '')).join('')}</select>`)}</div>
      ${field('apT', 'Your appeal (required)', '<textarea id="apT" maxlength="1500" rows="5"></textarea>')}
      <p class="xs mute">The Trustees and the Chairman read it. The Chairman's decision is shown here.</p>
      <p class="err" id="apErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send</button></div></form>`);
  };
  FORM.appeal = async () => {
    const text = $('#apT').value.trim(), err = $('#apErr'), about = $('#apA').value; if (!text) return err.textContent = 'Write your appeal.';
    const r = (S.requests || []).find(x => x.id === about) || (S.cRequests || []).find(x => x.id === about);
    try { await dbApi.set('objections', newId('objections'), { uid: uid(), name: S.me?.name || '', kind: $('#apK').value, about: about || '', aboutTitle: r ? `${L.OCC[r.occasion] || ''}: ${r.personName || ''}`.slice(0, 120) : '', text: text.slice(0, 1500), status: 'open', at: now() }); closeDialog(); toast('Your appeal is sent. The Trustees and the Chairman will read it.'); }
    catch (e) { err.textContent = friendly(e); }
  };
  ACT.apOpinion = async t => { const v = window.prompt('Your opinion as a Trustee:', ''); if (!v) return; try { await dbApi.setSub('objections', t.dataset.id, 'opinions', uid(), { uid: uid(), name: S.me?.name || '', title: roleLabel(S.me), text: v.slice(0, 1000), at: now() }); toast('Your opinion is recorded.'); } catch (e) { toast(friendly(e)); } };
  ACT.apDecide = async t => { const a = (S.objections || []).find(x => x.id === t.dataset.id); if (!a) return; const v = window.prompt("The Chairman's decision:", ''); if (!v) return; try { await dbApi.update('objections', a.id, { status: 'decided', decision: v.slice(0, 1500), decidedBy: uid(), decidedAt: now() }); X().notify?.(a.uid, 'Your appeal has been decided', v.slice(0, 200), 'info', 'apd-' + a.id); toast('Decided.'); } catch (e) { toast(friendly(e)); } };
  api.openAppeals = () => (S.objections || []).filter(a => a.status === 'open').length;

  /* ---------- qarz-e-hasna (interest-free loans) and education scholarships ---------- */
  // Both run only as far as the fund allows. A loan opens only while the common fund holds at least the set minimum
  // (50 lakh by default), is between the set lowest and highest amount (2 to 5 lakh), may never take the fund below that
  // minimum, and comes from the open help pool (never the Reserve, never the part kept for death and medical help).
  // A scholarship comes from what is left this month for programmes. Members apply, officials recommend, the Chairman
  // approves; when money is short an approved case waits in the queue until there is room.
  const PK = { loan: 'Qarz-e-hasna (interest-free loan)', scholar: 'Education scholarship' };
  const PST = { applied: 'Applied', offered: 'Terms set, waiting for the member to accept', accepted: 'Agreement accepted, ready to pay', queued: 'Approved, waiting for funds', active: 'Running', closed: 'Completed', declined: 'Declined' };
  const progs = () => (S.programs || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at));
  const progEnts = () => isAdmin() ? S.entries : isCouncil() ? (S.cEntries || []) : allEntries();
  const roomNow = () => L.programRoom(cfg(), isAdmin() ? S.entries : (S.cEntries || []));
  const loanNow = () => L.loanRoom(cfg(), isAdmin() ? S.entries : (S.cEntries || []));
  const nextYm = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1); return L.ymOf(d); };
  VIEWS.programs = () => {
    const c = cfg(), list = progs(), off = official(), lr = (isAdmin() || isCouncil()) ? loanNow() : null, pr = (isAdmin() || isCouncil()) ? roomNow() : null;
    const ents = progEnts();
    const card = g => { const ls = g.kind === 'loan' ? L.loanState(g, ents) : null, paid = g.kind === 'scholar' ? ents.filter(e => !e.cancelled && e.programId === g.id).reduce((a, e) => a + e.amount, 0) : 0;
      return `<div class="vcard file"><div class="row" style="justify-content:space-between"><b>${g.kind === 'loan' ? '🤝' : '🎓'} ${esc(PK[g.kind] || g.kind)}</b><span class="tag ${g.status === 'active' ? 'ok' : g.status === 'declined' ? 'bad' : 'acc'}">${esc(PST[g.status] || g.status)}</span></div>
        <div class="sm"><b data-notr>${esc(g.personName || g.name)}</b> · <b class="num">${rs(g.amount)}</b>${g.kind === 'loan' ? ` · ${+g.months} <span>months</span> × ${rs(g.monthly)}` : ''}${g.level ? ` · <span data-notr>${esc(g.level)}</span>` : ''}${g.institution ? ` · <span data-notr>${esc(g.institution)}</span>` : ''}</div>
        <div class="xs mute"><span data-notr>${esc(g.name)}</span> · <span class="dt">${esc(fdt(g.at))}</span>${g.method ? ' · ' + esc(ACCOUNTS[g.method] || g.method) : ''}</div>
        <div class="sm" style="margin:4px 0" data-notr>${esc(g.purpose || '')}</div>
        ${g.putUp ? `<div class="xs">⬆️ <b data-notr>${esc(g.putUp.name)}</b> <span class="mute">${esc(g.putUp.title || '')}</span>: <span data-notr>${esc(g.putUp.note || '')}</span></div>` : ''}
        ${g.chairNote ? `<div class="xs">🛡️ <span>Chairman's remarks</span>: <span data-notr>${esc(g.chairNote)}</span></div>` : ''}
        ${ls ? `<div class="sm"><span>Given</span> ${rs(ls.given)} · <span>repaid</span> ${rs(ls.repaid)} · <span>left</span> <b>${rs(ls.left)}</b>${ls.behind ? ` · <b class="bad"><span>instalments due</span> ${rs(ls.behind)}</b>` : ''}${g.startYm ? ` · <span>first instalment</span> ${esc(L.fmtMonth(g.startYm))}` : ''}</div>` : ''}
        ${g.terms ? `<div class="agree"><b>📜 <span>Loan agreement</span></b><div class="sm">${rs(g.amount)} · ${+g.months} <span>instalments of</span> ${rs(g.monthly)} · <span>from</span> ${esc(L.fmtMonth(g.startYm || ''))}</div>${g.terms.note ? `<div class="xs" data-notr>${esc(g.terms.note)}</div>` : ''}<div class="xs mute">${g.acceptedAt ? `✅ <span>Accepted by the member on</span> <span class="dt">${esc(fdt(g.acceptedAt))}</span>` : '<span>Not yet accepted by the member</span>'}</div></div>` : ''}
        ${g.guarantorUid ? `<div class="xs">🛡️ <span>Guarantor (zamin)</span>: <b data-notr>${esc(g.guarantorName || '')}</b> · ${g.guarantorAt ? `✅ <span>accepted on</span> <span class="dt">${esc(fdt(g.guarantorAt))}</span>` : '<span class="bad">not yet accepted</span>'}</div>` : ''}
        ${ls && ls.waived ? `<div class="xs">🤲 <span>Waived by the Chairman</span>: ${rs(ls.waived)}</div>` : ''}
        ${g.waiverRec ? `<div class="xs">⬆️ <span>Waiver recommended</span> (${rs(g.waiverRec.amount)}) <b data-notr>${esc(g.waiverRec.name)}</b> <span class="mute">${esc(g.waiverRec.title || '')}</span>: <span data-notr>${esc(g.waiverRec.note)}</span></div>` : ''}
        ${g.kind === 'scholar' && paid ? `<div class="sm"><span>Paid so far</span> ${rs(paid)}</div>` : ''}
        <div class="row" style="margin-top:6px;gap:6px">
         ${!isAdmin() && off && g.status === 'applied' && !g.putUp ? `<button class="sm pri" data-act="pgRec" data-id="${esc(g.id)}">⬆️ Recommend to the Chairman</button>` : ''}
         ${isAdmin() && g.kind === 'loan' && g.status === 'applied' ? `<button class="sm pri" data-act="pgTerms" data-id="${esc(g.id)}">📜 Set the terms and approve</button>` : ''}
         ${isAdmin() && (g.kind === 'scholar' && g.status === 'applied' || g.status === 'queued' || g.status === 'accepted') ? `<button class="sm pri" data-act="pgOk" data-id="${esc(g.id)}">✅ ${g.status === 'applied' ? 'Approve' : 'Pay now'}</button>` : ''}
         ${isAdmin() && ['applied', 'offered', 'accepted', 'queued'].includes(g.status) ? `<button class="sm danger" data-act="pgNo" data-id="${esc(g.id)}">❌ Decline</button>` : ''}
         ${g.guarantorUid === uid() && !g.guarantorAt && ['applied', 'offered', 'accepted', 'queued'].includes(g.status) ? `<button class="sm pri" data-act="pgGuar" data-id="${esc(g.id)}">🛡️ I stand as guarantor</button><button class="sm" data-act="pgGuarNo" data-id="${esc(g.id)}">I can't</button>` : ''}
         ${g.status === 'offered' && g.uid === uid() ? `<button class="sm pri" data-act="pgAccept" data-id="${esc(g.id)}">✅ I accept this agreement</button>` : ''}
         ${g.kind === 'loan' && g.status === 'active' && g.uid === uid() ? `<a class="btn sm pri" href="#pay" data-act="payNew" data-kind="loan">Pay an instalment</a>` : ''}
         ${isAdmin() && g.kind === 'loan' && g.status === 'active' ? `<button class="sm" data-act="pgRepay" data-id="${esc(g.id)}">Record cash instalment</button><button class="sm" data-act="pgWaive" data-id="${esc(g.id)}">🤲 Waive off</button>` : ''}
         ${!isAdmin() && off && g.kind === 'loan' && g.status === 'active' && !g.waiverRec ? `<button class="sm" data-act="pgWaiveRec" data-id="${esc(g.id)}">⬆️ Recommend a waiver</button>` : ''}
         ${isAdmin() && g.kind === 'scholar' && g.status === 'active' ? `<button class="sm" data-act="pgYear" data-id="${esc(g.id)}">Pay next year</button><button class="sm" data-act="pgReward" data-id="${esc(g.id)}">🏆 Result reward</button><button class="sm" data-act="pgClose" data-id="${esc(g.id)}">Complete</button>` : ''}
        </div></div>`; };
    const loanLine = lr ? (lr.open ? `<div class="info ok-b">🤝 <b>Qarz-e-hasna is open.</b> <span>A loan can be from</span> ${rs(lr.loanMin)} <span>to</span> ${rs(lr.most)} <span>now (the common fund holds</span> ${rs(lr.total)}<span>; it may not go below</span> ${rs(lr.min)}<span>).</span></div>`
      : `<div class="info">🔒 <b>Qarz-e-hasna is closed for now.</b> ${lr.why === 'below' ? `<span>Loans open only while the common fund holds at least</span> ${rs(lr.min)}<span>. Now it holds</span> ${rs(lr.total)}.` : `<span>The common fund is above</span> ${rs(lr.min)}<span>, but there is not enough free money for the smallest loan of</span> ${rs(lr.loanMin)}<span> without touching the part kept for death and medical help.</span>`}</div>`)
      : `<div class="info">🤝 <span>A loan is possible only while the common fund holds at least</span> ${rs(c.loanFundMin)}<span>, from</span> ${rs(c.loanMin)} <span>to</span> ${rs(c.loanMax)}. <span>The Chairman checks this when you apply.</span></div>`;
    return `<div class="head"><h2>🎓 Loans and scholarships</h2><div class="row" style="gap:6px"><button class="pri" data-act="pgNew" data-k="loan">+ Apply for qarz-e-hasna</button><button class="pri" data-act="pgNew" data-k="scholar">+ Apply for a scholarship</button>${superAdmin() ? '<button class="danger" data-act="emgNew">🚨 Emergency release</button>' : ''}</div></div>
      <p class="sm mute" style="margin-top:0">Qarz-e-hasna is an interest-free loan from the common fund, paid back in easy monthly instalments, so the money keeps helping the next family. A scholarship helps a bright or deserving child with fees and books, with a reward for good results. Both run only as far as the fund allows: help at a death or a medical emergency always comes first.</p>
      ${loanLine}
      ${pr ? `<div class="kpis"><div><span>Free for scholarships this month</span><b class="num">${num(pr.room)}</b></div><div><span>Kept for death and medical help</span><b class="num">${num(pr.keep)}</b></div><div><span>Used this month</span><b class="num">${num(pr.monthUsed)}</b></div></div>` : ''}
      ${isAdmin() ? emgList() : ''}
      ${list.map(card).join('') || '<p class="mute sm">No applications yet.</p>'}`;
  };
  ACT.pgNew = t => {
    const k = t.dataset.k, c = cfg(), people = (isAdmin() ? S.persons : official() ? (S.cInfo?.persons || []) : ctx.myPersons()).filter(p => !p.deathDate).sort((a, b) => a.fullName < b.fullName ? -1 : 1);
    openDialog(`<form data-form="pgNew" class="dlg" style="padding:0" data-k="${esc(k)}"><div class="dh"><h3>${esc(PK[k])}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="fs">${field('pgP', k === 'loan' ? 'For whom' : 'Student', `<select id="pgP">${opt('', '— choose —')}${people.map(p => opt(p.id, p.fullName)).join('')}</select>`)}
      ${field('pgA', k === 'loan' ? `Amount (Rs ${num(c.loanMin)} to ${num(c.loanMax)})` : `Fees and books for the year (up to Rs ${num(c.scholarMax)})`, inp('pgA', '', 'type="number" min="0"'))}
      ${k === 'loan' ? field('pgM', `Pay back in how many months (up to ${c.loanMaxMonths})`, inp('pgM', '12', `type="number" min="1" max="${+c.loanMaxMonths}"`)) : field('pgL', 'Class or degree', inp('pgL', '')) + field('pgI', 'School, college or university', inp('pgI', ''))}
      ${field('pgMt', 'Receive by', accSel('pgMt', 'jazzcash'))}${k === 'loan' ? field('pgG', 'Guarantor (zamin), a fund member', `<select id="pgG">${opt('', '— choose —')}${(S.pubDir?.list || []).filter(u => u.uid !== uid()).sort((a, b) => a.name < b.name ? -1 : 1).map(u => opt(u.uid, u.name)).join('')}</select>`) : ''}</div>
      ${field('pgW', k === 'loan' ? 'What is it for (required)' : 'Why it is needed, last results (required)', '<textarea id="pgW" maxlength="800" rows="3"></textarea>')}
      <p class="xs mute">${k === 'loan' ? 'An interest-free loan: you pay back exactly what you receive, in monthly instalments from the month after.' : 'Paid to the school or to the guardian, after the Chairman approves.'} The officials recommend it and the Chairman decides, as far as the fund allows.</p>
      <p class="err" id="pgErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send</button></div></form>`);
  };
  FORM.pgNew = async f => {
    const k = f.dataset.k, c = cfg(), err = $('#pgErr'), pid = $('#pgP').value, amt = Math.round(+$('#pgA').value || 0), why = $('#pgW').value.trim();
    const people = isAdmin() ? S.persons : official() ? (S.cInfo?.persons || []) : ctx.myPersons(), p = people.find(x => x.id === pid);
    if (!p) return err.textContent = 'Choose the person.'; if (!why) return err.textContent = 'Write what it is for.';
    if (k === 'loan' && (amt < +c.loanMin || amt > +c.loanMax)) return err.textContent = `A loan is from ${rs(c.loanMin)} to ${rs(c.loanMax)}.`;
    if (k === 'scholar' && (amt <= 0 || amt > +c.scholarMax)) return err.textContent = `A scholarship is up to ${rs(c.scholarMax)} a year.`;
    const gu = k === 'loan' ? (S.pubDir?.list || []).find(u => u.uid === $('#pgG').value) : null; if (k === 'loan' && !gu) return err.textContent = 'Choose a guarantor (zamin): a member who stands with you for the instalments.';
    const months = k === 'loan' ? Math.max(1, Math.min(+c.loanMaxMonths || 24, Math.round(+$('#pgM').value || 12))) : 0;
    const d = { uid: uid(), name: S.me?.name || '', kind: k, personId: p.id, personName: p.fullName, amount: amt, months, monthly: months ? Math.ceil(amt / months / 100) * 100 : 0, purpose: why.slice(0, 800), level: k === 'scholar' ? $('#pgL').value.trim().slice(0, 80) : '', institution: k === 'scholar' ? $('#pgI').value.trim().slice(0, 120) : '', method: $('#pgMt').value || '', ...(gu ? { guarantorUid: gu.uid, guarantorName: gu.name } : {}), status: 'applied', at: now() };
    try { await dbApi.set('programs', newId('programs'), d); closeDialog(); toast('Sent. The officials and the Chairman will look at it.'); } catch (e) { err.textContent = friendly(e); }
  };
  ACT.pgRec = async t => { const v = window.prompt('Your recommendation for the Chairman:', ''); if (!v) return; try { await dbApi.update('programs', t.dataset.id, { putUp: { by: uid(), name: S.me?.name || '', title: roleLabel(S.me), note: v.slice(0, 500), at: Date.now() } }); toast('Recommended to the Chairman.'); } catch (e) { toast(friendly(e)); } };
  const payProgram = async (g, amount, what) => {
    const fee = Math.max(0, Math.round(+window.prompt('Bank or transfer charge for this payment (Rs, 0 if none):', '0') || 0));
    const id = `${g.kind === 'loan' ? 'loan' : 'sch'}-${g.id}-${what}`;
    await addEntry({ id, type: g.kind === 'loan' ? 'loanOut' : 'scholarship', amount, personId: g.personId, programId: g.id, loanId: g.kind === 'loan' ? g.id : '', account: g.method || '', note: `${g.kind === 'loan' ? 'Qarz-e-hasna' : 'Scholarship ' + what}: ${g.personName}` });
    if (fee) await addEntry({ id: id + '-fee', type: 'bankCharge', category: 'bank', amount: fee, account: g.method || '', note: `Transfer charge: ${g.personName}` });
  };
  ACT.pgOk = async t => {
    const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const c = cfg();
    if (g.kind === 'loan' && g.guarantorUid && !g.guarantorAt) return toast('The guarantor (zamin) has not accepted yet.');
    const room = g.kind === 'loan' ? loanNow() : roomNow(), fits = g.kind === 'loan' ? (room.open && g.amount <= room.most) : g.amount <= room.room;
    const why = g.kind === 'loan' ? (g.chairNote || 'Approved') : window.prompt("Chairman's remarks:", 'Approved'); if (!why) return;
    if (!fits) {
      if (!window.confirm(`There is not enough room in the fund now${g.kind === 'loan' ? (room.open ? ` (a loan can be at most ${rs(room.most)})` : ' (loans are closed)') : ` (free for scholarships this month: ${rs(room.room)})`}. Approve it and keep it in the queue until there is room?`)) return;
      try { await dbApi.update('programs', g.id, { status: 'queued', chairNote: why.slice(0, 300), approvedBy: uid(), approvedAt: now() }); X().notify?.(g.uid, 'Approved, waiting for funds', `${PK[g.kind]} for ${g.personName} is approved. It is paid as soon as the fund has room.`, 'info', 'pgq-' + g.id); toast('Approved and queued.'); } catch (e) { toast(friendly(e)); }
      return;
    }
    if (!window.confirm(`Pay ${rs(g.amount)} to ${g.personName} from the common fund now?`)) return;
    await busy(t, async () => { try {
      await payProgram(g, g.amount, g.kind === 'loan' ? 'out' : String(new Date().getFullYear()));
      await dbApi.update('programs', g.id, { status: 'active', chairNote: why.slice(0, 300), approvedBy: uid(), approvedAt: now(), paidAt: now(), startYm: g.kind === 'loan' ? (g.startYm || nextYm()) : '' });
      X().notify?.(g.uid, g.kind === 'loan' ? 'Your qarz-e-hasna is paid' : 'Scholarship paid', g.kind === 'loan' ? `${rs(g.amount)} is paid. Instalments of ${rs(g.monthly)} start in ${L.fmtMonth(g.startYm || nextYm())}, paid through the app.` : `${rs(g.amount)} is paid for ${g.personName}.`, 'info', 'pgp-' + g.id);
      toast('Paid and recorded.'); render(); } catch (e) { toast(friendly(e)); } });
  };
  ACT.pgTerms = t => {
    const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const c = cfg();
    openDialog(`<form data-form="pgTerms" class="dlg" style="padding:0" data-id="${esc(g.id)}"><div class="dh"><h3>📜 Loan agreement: <span data-notr>${esc(g.personName)}</span></h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">Settle the terms with the member. They accept the agreement in the app before you pay. Interest-free: they repay exactly the amount, through the app.</p>
      <div class="fs">${field('ltA', `Amount (Rs ${num(c.loanMin)} to ${num(c.loanMax)})`, inp('ltA', g.amount, 'type="number"'))}${field('ltN', 'Number of instalments', inp('ltN', g.months || 12, `type="number" min="1" max="${+c.loanMaxMonths}"`))}${field('ltM', 'Monthly instalment (Rs)', inp('ltM', g.monthly || '', 'type="number" min="1"'))}${field('ltS', 'First instalment month', inp('ltS', nextYm(), 'type="month"'))}</div>
      ${field('ltT', 'Other terms agreed (optional)', '<textarea id="ltT" maxlength="500" rows="2"></textarea>')}${field('ltR', "Chairman's remarks (required)", inp('ltR', 'Approved'))}
      <p class="err" id="ltErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send the agreement to the member</button></form>`, () => { const f = () => { const a = +$('#ltA').value || 0, n = Math.max(1, +$('#ltN').value || 1); $('#ltM').value = Math.ceil(a / n / 100) * 100; }; $('#ltA').addEventListener('input', f); $('#ltN').addEventListener('input', f); });
  };
  FORM.pgTerms = async f => {
    const g = progs().find(x => x.id === f.dataset.id), c = cfg(), err = $('#ltErr'); if (!g) return;
    const a = Math.round(+$('#ltA').value || 0), n = Math.round(+$('#ltN').value || 0), m = Math.round(+$('#ltM').value || 0), st = $('#ltS').value, r = $('#ltR').value.trim();
    if (a < +c.loanMin || a > +c.loanMax) return err.textContent = `A loan is from ${rs(c.loanMin)} to ${rs(c.loanMax)}.`;
    if (n < 1 || n > +c.loanMaxMonths) return err.textContent = `Up to ${c.loanMaxMonths} instalments.`; if (m * n < a) return err.textContent = 'The instalments do not add up to the amount.';
    if (!/^\d{4}-\d{2}$/.test(st)) return err.textContent = 'Choose the first instalment month.'; if (!r) return err.textContent = 'Write your remarks.';
    try { await dbApi.update('programs', g.id, { status: 'offered', amount: a, months: n, monthly: m, startYm: st, terms: { note: $('#ltT').value.trim().slice(0, 500), at: Date.now() }, chairNote: r.slice(0, 300), approvedBy: uid(), approvedAt: now() }); X().notify?.(g.uid, 'Your loan agreement is ready', `${rs(a)} interest-free, ${n} instalments of ${rs(m)} from ${L.fmtMonth(st)}. Open Loans & scholarships to accept it.`, 'info', 'pgt-' + g.id); closeDialog(); toast('Sent to the member to accept.'); }
    catch (e) { err.textContent = friendly(e); }
  };
  ACT.pgGuar = async t => { const g = progs().find(x => x.id === t.dataset.id); if (!g) return; if (!window.confirm(`I stand as guarantor (zamin) for ${g.name}'s interest-free loan of ${rs(g.amount)}${g.monthly ? `, ${+g.months} instalments of ${rs(g.monthly)}` : ''}. If instalments stop, I will be told and will help settle it.`)) return; try { await dbApi.update('programs', g.id, { guarantorAt: now(), guarantorNo: false }); toast('JazakAllah. You are the guarantor.'); } catch (e) { toast(friendly(e)); } };
  ACT.pgGuarNo = async t => { if (!window.confirm('Say that you cannot be the guarantor? The member will choose someone else.')) return; try { await dbApi.update('programs', t.dataset.id, { guarantorNo: true }); toast('Noted.'); } catch (e) { toast(friendly(e)); } };
  ACT.pgAccept = async t => { const g = progs().find(x => x.id === t.dataset.id); if (!g) return; if (!window.confirm(`I accept this interest-free loan of ${rs(g.amount)} and will repay ${+g.months} instalments of ${rs(g.monthly)} from ${L.fmtMonth(g.startYm)}, through the app.`)) return; try { await dbApi.update('programs', g.id, { status: 'accepted', acceptedAt: now() }); toast('Accepted. The Chairman will pay it when the fund has room.'); } catch (e) { toast(friendly(e)); } };
  ACT.pgWaive = async t => {
    const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const ls = L.loanState(g, S.entries);
    const v = Math.round(+window.prompt(`Waive off how much (Rs)? Left: ${rs(ls.left)}`, String(g.waiverRec?.amount || ls.left)) || 0); if (!(v > 0) || v > ls.left) return;
    const why = window.prompt("Chairman's remarks for the waiver:", ''); if (!why) return;
    if (!window.confirm(`Waive off ${rs(v)} of ${g.personName}'s loan? It is written off from the common fund and cannot be asked back.`)) return;
    await busy(t, async () => { try { await addEntry({ type: 'loanWaive', amount: v, personId: g.personId, programId: g.id, loanId: g.id, note: `Qarz-e-hasna waived by the Chairman: ${why.slice(0, 200)}` }); await dbApi.update('programs', g.id, { waivers: [...(g.waivers || []), { amount: v, note: why.slice(0, 300), at: Date.now() }], ...(v >= ls.left ? { status: 'closed', closedAt: now() } : {}), waiverRec: null }); X().notify?.(g.uid, 'Your loan: waiver', `The Chairman waived off ${rs(v)}. ${v >= ls.left ? 'Nothing is left to repay.' : `Left: ${rs(ls.left - v)}.`}`, 'info', `pgw-${g.id}-${Date.now()}`); toast('Waived and recorded.'); render(); } catch (e) { toast(friendly(e)); } });
  };
  ACT.pgWaiveRec = async t => { const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const v = Math.round(+window.prompt('Recommend a waiver of how much (Rs)?', '') || 0); if (!(v > 0)) return; const why = window.prompt('Why? Your recommendation for the Chairman:', ''); if (!why) return; try { await dbApi.update('programs', g.id, { waiverRec: { by: uid(), name: S.me?.name || '', title: roleLabel(S.me), amount: v, note: why.slice(0, 500), at: Date.now() } }); toast('Recommended to the Chairman.'); } catch (e) { toast(friendly(e)); } };
  ACT.pgNo = async t => { const why = window.prompt("Chairman's remarks for declining:", ''); if (!why) return; const g = progs().find(x => x.id === t.dataset.id); try { await dbApi.update('programs', t.dataset.id, { status: 'declined', chairNote: why.slice(0, 300), decidedAt: now() }); if (g) X().notify?.(g.uid, 'Application declined', why.slice(0, 200), 'info', 'pgn-' + g.id); } catch (e) { toast(friendly(e)); } };
  ACT.pgRepay = async t => {
    const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const ls = L.loanState(g, progEnts());
    const v = Math.round(+window.prompt(`Instalment received (Rs). Left: ${rs(ls.left)}`, String(Math.min(g.monthly, ls.left))) || 0); if (!(v > 0)) return;
    if (v > ls.left) return toast('That is more than what is left.');
    await busy(t, async () => { try { await addEntry({ type: 'loanRepay', amount: v, personId: g.personId, programId: g.id, loanId: g.id, note: `Qarz-e-hasna instalment: ${g.personName}` }); if (v >= ls.left) await dbApi.update('programs', g.id, { status: 'closed', closedAt: now() }); toast(v >= ls.left ? 'Fully repaid. JazakAllah.' : 'Recorded.'); render(); } catch (e) { toast(friendly(e)); } });
  };
  ACT.pgYear = async t => { const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const r = roomNow(), Y = String(new Date().getFullYear()); if (progEnts().some(e => e.id === `sch-${g.id}-${Y}` && !e.cancelled)) return toast('This year is already paid.'); if (g.amount > r.room) return toast(`Not enough room this month (free: ${rs(r.room)}).`); if (!window.confirm(`Pay this year's ${rs(g.amount)} for ${g.personName}?`)) return; await busy(t, async () => { try { await payProgram(g, g.amount, Y); toast('Paid.'); render(); } catch (e) { toast(friendly(e)); } }); };
  ACT.pgReward = async t => { const g = progs().find(x => x.id === t.dataset.id); if (!g) return; const c = cfg(); const v = Math.round(+window.prompt(`Reward for good results (up to ${rs(c.scholarRewardMax)}):`, String(c.scholarRewardMax)) || 0); if (!(v > 0) || v > +c.scholarRewardMax) return; const what = window.prompt('Which result? (for example: Matric, A grade)', '') || 'result'; await busy(t, async () => { try { await addEntry({ type: 'scholarship', amount: v, personId: g.personId, programId: g.id, account: g.method || '', note: `Result reward (${what.slice(0, 60)}): ${g.personName}` }); toast('Reward recorded. Mubarak!'); render(); } catch (e) { toast(friendly(e)); } }); };
  ACT.pgClose = async t => { if (!window.confirm('Mark this scholarship as completed?')) return; try { await dbApi.update('programs', t.dataset.id, { status: 'closed', closedAt: now() }); } catch (e) { toast(friendly(e)); } };
  // the Chairman's job: queued cases that now fit, and loan instalment reminders on the 1st
  api.programJob = async () => {
    if (!superAdmin()) return; const ym = L.ymOf(new Date());
    for (const g of progs().filter(x => x.status === 'queued')) { const fits = g.kind === 'loan' ? (loanNow().open && g.amount <= loanNow().most) : g.amount <= roomNow().room; if (fits) X().notify?.(uid(), 'A queued case can be paid now', `${PK[g.kind]} for ${g.personName}: the fund has room now.`, 'info', `pgfit-${g.id}-${ym}`); }
    for (const g of progs().filter(x => x.kind === 'loan' && x.status === 'active')) { const ls = L.loanState(g, S.entries); if (ls.done) { try { await dbApi.update('programs', g.id, { status: 'closed', closedAt: now() }); } catch (e) {} continue; } if (g.startYm && ym >= g.startYm) if (g.guarantorUid && ls.behind > (+g.monthly || 0)) X().notify?.(g.guarantorUid, 'A loan you guarantee is behind', `${g.name}'s qarz-e-hasna has ${rs(ls.behind)} of instalments due. Please remind them gently.`, 'info', `pgz-${g.id}-${ym}`); if (g.startYm && ym >= g.startYm) X().notify?.(g.uid, 'Qarz-e-hasna instalment', `This month's instalment is ${rs(Math.min(g.monthly, ls.left))}${ls.behind > g.monthly ? `; ${rs(ls.behind)} is due in total` : ''}. Left: ${rs(ls.left)}.`, 'info', `pgi-${g.id}-${ym}`); }
    for (const g of progs().filter(x => x.status === 'applied')) X().notify?.(uid(), 'New application', `${PK[g.kind]}: ${g.personName}, ${rs(g.amount)}.`, 'info', `pgnew-${g.id}`);
    for (const a of (S.objections || []).filter(x => x.status === 'open')) X().notify?.(uid(), 'New appeal', `${a.name}: ${String(a.text || '').slice(0, 120)}`, 'info', `apnew-${a.id}`);
  };
  api.openPrograms = () => progs().filter(g => g.status === 'applied' || g.status === 'queued').length;

  /* ---------- emergency fast-track: at a death or an accident the Chairman releases money at once ---------- */
  // Up to the limit set in Fund settings, without waiting for votes. Recorded on the trail and shown to the officials.
  const EMG = { death: 'Death', accident: 'Accident', medical: 'Medical emergency' };
  const emgList = () => { const l = (S.emergencies || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 5); return l.length ? `<div class="card office"><h3>🚨 Emergency releases</h3>${l.map(e => `<div class="li"><div class="t"><b data-notr>${esc(e.personName)}</b> · ${esc(EMG[e.occasion] || e.occasion)}${e.chairOwn ? ' <span class="tag warn">Chairman\'s own case</span>' : ''}${e.overLimit ? ' <span class="tag">Above usual amount</span>' : ''}<div class="xs mute"><span class="dt">${esc(fdt(e.at))}</span> · <span data-notr>${esc(e.note)}</span></div></div><div class="a num">${num(e.amount)}</div></div>`).join('')}</div>` : ''; };
  api.emgList = emgList;
  ACT.emgNew = t => {
    const pre = t?.dataset?.o || '';   // v9.3: the Death help button opens it with Death and the usual amount filled in
    const c = cfg(), people = S.persons.filter(p => !p.deathDate || p.deathDate >= today().slice(0, 8) + '01').sort((a, b) => a.fullName < b.fullName ? -1 : 1);
    openDialog(`<form data-form="emg" class="dlg" style="padding:0"><div class="dh"><h3>🚨 Emergency release</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">For a death, an accident or a medical emergency when the officials cannot be reached: you release the money at once, with no verification, recommendation or vote. The usual emergency amount is ${rs(c.emergencyLimit)}; above it you are only warned. Your reason is kept on the record and every official is told straight after.</p>
      <div class="fs">${field('emP', 'Family member', `<select id="emP">${opt('', '— choose —')}${people.map(p => opt(p.id, p.fullName)).join('')}</select>`)}${field('emO', 'What happened', `<select id="emO">${Object.entries(EMG).map(([k, l]) => opt(k, l, pre)).join('')}</select>`)}${field('emA', `Amount (Rs; usual up to ${num(c.emergencyLimit)})`, inp('emA', pre === 'death' && +c.emergencyLimit > 0 ? c.emergencyLimit : '', 'type="number" min="1"'))}${field('emM', 'Paid by', accSel('emM', 'jazzcash'))}${field('emF', 'Bank or transfer charge (Rs)', inp('emF', '0', 'type="number" min="0"'))}</div>
      ${field('emN', "Chairman's remarks (required)", '<textarea id="emN" maxlength="500" rows="2"></textarea>')}
      <p class="err" id="emErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="danger">Release now</button></div></form>`);
  };
  FORM.emg = async () => {
    const c = cfg(), err = $('#emErr'), p = personById($('#emP').value), amt = Math.round(+$('#emA').value || 0), note = $('#emN').value.trim(), occ = $('#emO').value, fee = Math.max(0, Math.round(+$('#emF').value || 0));
    if (!p) return err.textContent = 'Choose the family member.'; if (!note) return err.textContent = 'Write your remarks.';
    if (!(amt > 0)) return err.textContent = 'Write the amount.'; const over = +c.emergencyLimit > 0 && amt > +c.emergencyLimit;
    const st = L.fundState(c, S.entries); if (amt + fee > st.pool) return err.textContent = `The Help Pool holds only ${rs(st.pool)}. To pay more, first move money from the Reserve (with the Trustees' approval).`;
    { const hm = L.headMsg(c, S.entries, st, occ === 'accident' ? 'medical' : occ, false, amt + fee); if (hm) return err.textContent = hm; }
    if (amt + fee > L.caseCeiling(c, st)) return err.textContent = `No single case can take more than ${rs(L.caseCeiling(c, st))} (${Math.round((c.caseMaxPct ?? 0.2) * 100)}% of the Help Pool), so the fund can still meet the next emergency. The % is in Fund settings.`;
    if (over && !window.confirm(`This is above the usual emergency amount of ${rs(c.emergencyLimit)}. Release ${rs(amt)} anyway? It is marked on the record.`)) return;
    if (!window.confirm(`Release ${rs(amt)} for ${p.fullName} now?`)) return;
    const id = newId('emergencies');
    try {
      await addEntry({ id: 'emg-' + id, type: 'help', occasion: occ === 'accident' ? 'medical' : occ, amount: amt, personId: p.id, account: $('#emM').value || '', fastTrack: true, note: `Emergency release (${EMG[occ]})${over ? ', above the usual amount' : ''}${X().isChairFamily?.(p) ? ", Chairman's own case" : ''}: ${note.slice(0, 200)}` });
      if (fee) await addEntry({ id: 'emg-' + id + '-fee', type: 'bankCharge', category: 'bank', amount: fee, account: $('#emM').value || '', note: `Transfer charge: emergency ${p.fullName}` });
      await dbApi.set('emergencies', id, { personId: p.id, personName: p.fullName, occasion: occ, amount: amt, fee, method: $('#emM').value || '', note: note.slice(0, 500), by: uid(), byName: S.me?.name || '', at: now(), overLimit: over, chairOwn: !!X().isChairFamily?.(p) });
      for (const u of S.users.filter(u => u.status === 'approved' && u.uid !== uid() && (u.founder || u.role === 'admin' || (u.voting && !u.lapsed) || u.advisor))) X().notify?.(u.uid, '🚨 Emergency release', `The Chairman released ${rs(amt)} for ${p.fullName} (${EMG[occ]})${over ? ', above the usual emergency amount' : ''}${X().isChairFamily?.(p) ? ". This is the Chairman's own family case" : ''}: ${note.slice(0, 120)}`, 'info', `emg-${id}-${u.uid}`);
      closeDialog(); toast('Released and recorded.'); render();
    } catch (e) { err.textContent = friendly(e); }
  };

  return api;
}
