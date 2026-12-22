// The books, kept the way a chartered accountant would keep them.
// Invoices appear by themselves (a joining invoice for every new family member, a monthly invoice for every household)
// and are settled as the ledger covers them. For the Chairman: the trial balance, the year's statements (income and
// expenditure, statement of funds, receipts and payments, cash flow), loans receivable ageing, the internal-control
// checklist, closing of periods (nothing can be added or cancelled on or before a closed date) and the annual audit pack.
// Everything is worked out from the ledger, so the statements can never disagree with it.
import { icon } from './icons.js';

export function installBooks(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, $, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, busy, download, today, openDialog, closeDialog,
    cfg, uid, isAdmin, userName, personById, hhById, addEntry, render, csvRow } = ctx;
  const X = ctx.X;
  const api = {};
  const BK = { y: new Date().getFullYear(), f: 'open', q: '' };
  const STAT = { paid: ['Paid', 'ok'], part: ['Part paid', 'warn'], unpaid: ['Due', 'acc'], overdue: ['Overdue', 'bad'] };
  let HIDE = false; try { HIDE = localStorage.getItem('hideBal') === '1'; } catch (e) {}
  const m = v => HIDE ? '<span class="bm" aria-label="hidden">•••••</span>' : `<span class="bm">${num(v)}</span>`;
  const eye = () => `<button type="button" class="eye" data-act="balEye" aria-label="${HIDE ? 'Show amounts' : 'Hide amounts'}" aria-pressed="${HIDE}">${icon(HIDE ? 'eyeOff' : 'eye', 18)}</button>`;
  ACT.balEye = () => { HIDE = !HIDE; try { localStorage.setItem('hideBal', HIDE ? '1' : '0'); } catch (e) {} render(); };
  const myHh = () => (ctx.myHouseholds?.() || (S.households || []).filter(h => h.ownerUid === uid()));

  /* ---------- invoices ---------- */
  api.invoices = () => isAdmin() ? L.invoicesFor(cfg(), S.households || [], S.persons || [], S.entries || [])
    : (() => { const hs = myHh(), ids = new Set(hs.map(h => h.id)); return L.invoicesFor(cfg(), hs, (ctx.myPersons?.() || S.persons || []).filter(p => ids.has(p.householdId)), ctx.allEntries?.() || S.entries || []); })();
  api.openInvoices = () => api.invoices().filter(i => i.status !== 'paid');
  const chip = i => { const [t, k] = STAT[i.status] || ['', '']; return `<span class="tag ${k}">${t}</span>`; };
  const invRow = i => `<div class="li tap" data-act="invOpen" data-no="${esc(i.no)}" tabindex="0" role="button"><div class="t"><b>${esc(i.title)}</b> ${chip(i)}<div class="xs mute"><span class="txid">${esc(i.no)}</span> · <span>due</span> <span class="dt">${esc(fdate(i.due))}</span>${isAdmin() && i.ownerUid ? ' · ' + esc(userName(i.ownerUid) || '') : ''}</div></div><div class="a num">${num(i.total - i.paid)}${i.paid ? `<div class="xs mute">of ${num(i.total)}</div>` : ''}</div></div>`;
  VIEWS.invoices = () => {
    const all = api.invoices(), open = all.filter(i => i.status !== 'paid'), ar = L.arrears(all), q = BK.q.toLowerCase();
    let list = BK.f === 'open' ? open : BK.f === 'overdue' ? open.filter(i => i.status === 'overdue') : all;
    if (q) list = list.filter(i => (i.no + ' ' + i.title + ' ' + (userName(i.ownerUid) || '')).toLowerCase().includes(q));
    const shown = list.slice(0, 150);
    return `<div class="head"><h2>${isAdmin() ? 'Invoices' : 'My invoices'}</h2>${isAdmin() ? `<button data-act="invCsv">${icon('download', 16)} Excel (CSV)</button>` : ''}</div>
      <p class="sm mute" style="margin-top:0">${isAdmin() ? 'Invoices are made by the app itself: a joining invoice the moment a family member is added, and a monthly invoice for every household on the 1st. Each one is settled as soon as its payment is verified.' : 'Your invoices are made by the app itself: when a family member is added and every month. Pay from here; each one shows as paid once the Chairman verifies your payment.'}</p>
      <div class="kpis card"><div><span>Outstanding</span><b class="num ${ar.total ? 'bad' : 'ok'}">${num(ar.total)}</b></div><div><span>Overdue invoices</span><b class="num">${open.filter(i => i.status === 'overdue').length}</b></div>${isAdmin() ? Object.entries(ar.buckets).filter(([k]) => k !== 'current').map(([k, v]) => `<div><span>${k} days</span><b class="num">${num(v)}</b></div>`).join('') : `<div><span>Paid invoices</span><b class="num">${all.length - open.length}</b></div>`}</div>
      <div class="dk-tools">${isAdmin() ? `<div class="dk-search">${icon('search', 16)}<input id="invQ" value="${esc(BK.q)}" placeholder="Search number, family or member" aria-label="Search invoices"></div>` : ''}<div class="dk-filters">${[['open', 'Open'], ['overdue', 'Overdue'], ['all', 'All']].map(([k, l]) => `<button type="button" class="chip ${BK.f === k ? 'on' : ''}" data-act="invF" data-f="${k}">${l}</button>`).join('')}</div></div>
      <div class="card">${shown.map(invRow).join('') || `<div class="empty">${icon('check', 28)}<p><b>Nothing is due.</b></p></div>`}${list.length > shown.length ? `<p class="xs mute">${list.length - shown.length} more; search to narrow.</p>` : ''}</div>`;
  };
  AFTER.invoices = () => { $('#invQ')?.addEventListener('input', e => { BK.q = e.target.value; clearTimeout(BK.t); BK.t = setTimeout(() => { render(); const i = $('#invQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }); };
  ACT.invF = t => { BK.f = t.dataset.f; render(); };
  ACT.invOpen = t => {
    const i = api.invoices().find(x => x.no === t.dataset.no); if (!i) return; const c = cfg();
    openDialog(`<div class="dh"><h3>Invoice</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="statement"><div class="st-top"><div><div class="xs mute">${esc(c.fundName || 'Family Welfare Fund')}</div><b class="txid" style="font-size:15px">${esc(i.no)}</b><div class="sm">${esc(i.title)}</div>${i.ownerUid ? `<div class="xs mute">To: ${esc(userName(i.ownerUid) || '')}</div>` : ''}</div><div class="st-bal">${chip(i)}<b>${rs(i.total - i.paid)}</b><span class="xs mute">to pay</span></div></div>
      <div class="kv sm" style="color:inherit"><span>Issued</span><span class="dt">${esc(fdate(i.issued))}</span><span>Due</span><span class="dt">${esc(fdate(i.due))}</span><span>Total</span><span class="num">${rs(i.total)}</span><span>Paid</span><span class="num">${rs(i.paid)}</span></div>
      <table style="margin-top:10px"><tr><th>Item</th><th class="r">Amount</th></tr>${i.lines.map(l => `<tr><td>${esc(l.label)}${l.paid ? ` <span class="tag ok">${l.waived ? 'Waived' : 'Paid'}</span>` : ''}</td><td class="r num">${num(l.amount)}</td></tr>`).join('')}<tr><th>Total</th><th class="r num">${num(i.total)}</th></tr>${i.status !== 'paid' && L.txFeeFor(c, 'jazzcash') ? `<tr><td class="xs">+ <span>Transaction fee when paid by JazzCash, Easypaisa or bank</span></td><td class="r num xs">${num(L.txFeeFor(c, 'jazzcash'))}</td></tr><tr><td class="xs"><b>To send</b></td><td class="r num xs"><b>${num(i.total - (i.paid || 0) + L.txFeeFor(c, 'jazzcash'))}</b></td></tr>` : ''}</table>
      ${(i.receipts || []).length ? `<p class="xs">Settled by: ${(i.receipts || []).map(id => { const e = (S.entries || ctx.allEntries?.() || []).find(x => x.id === id) || (ctx.allEntries?.() || []).find(x => x.id === id); return e ? `<a href="#" data-receipt="${esc(id)}" class="txid">${esc(L.txnId(e))}</a>` : ''; }).join(' ')}</p>` : ''}</div>
      <div class="row noprint" style="margin-top:10px">${i.status !== 'paid' && !isAdmin() ? `<button class="pri" data-act="payNew" data-kind="${esc(i.payKind || 'household')}" data-p="${esc(i.kind === 'join' ? i.personId : '')}">${icon('wallet', 16)} Pay this invoice</button>` : ''}<button data-act="print">${icon('download', 16)} Print / PDF</button></div>`);
  };
  ACT.invCsv = () => { const rows = [['Invoice', 'Kind', 'Title', 'Head of family', 'Issued', 'Due', 'Total', 'Paid', 'Outstanding', 'Status', 'Age']]; for (const i of api.invoices()) rows.push([i.no, i.kind, i.title, userName(i.ownerUid) || '', i.issued, i.due, i.total, i.paid, i.total - i.paid, i.status, i.status === 'paid' ? '' : L.ageBucket(i.due)]); download(`invoices-${today()}.csv`, '\ufeff' + rows.map(csvRow).join('\r\n'), 'text/csv'); };
  api.invoiceBanner = () => { if (isAdmin()) return ''; const o = api.openInvoices(), od = o.filter(i => i.status === 'overdue'); if (!o.length) return ''; const amt = o.reduce((a, i) => a + i.total - i.paid, 0); return `<div class="banner sm">${icon('receipt', 16)} <span>${od.length ? `${od.length} invoice(s) overdue.` : `${o.length} invoice(s) due.`}</span> <b class="num">${rs(amt)}</b> <a href="#invoices">See my invoices</a></div>`; };
  api.invoiceCount = () => isAdmin() ? 0 : api.openInvoices().filter(i => i.status === 'overdue' || i.status === 'unpaid').length;

  /* ---------- the Chairman's books ---------- */
  const OCCN = { ...L.OCC, outside: 'Outside the family' };
  const fundTitle = id => (S.funds || []).find(f => f.id === id)?.title || (String(id).startsWith('qurbani') ? `Qurbani ${String(id).split('-')[1] || ''} (pass-through)` : id === 'other' ? 'Other special funds' : id);
  const tbl = (head, rows, foot) => `<table><tr>${head.map((h, i) => `<th${i ? ' class="r"' : ''}>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((v, i) => `<td${i ? ' class="r num"' : ''}>${typeof v === 'number' ? num(v) : esc(v)}</td>`).join('')}</tr>`).join('')}${foot ? `<tr>${foot.map((v, i) => `<th${i ? ' class="r num"' : ''}>${typeof v === 'number' ? num(v) : esc(v)}</th>`).join('')}</tr>` : ''}</table>`;
  const loansAging = () => (S.programs || []).filter(g => g.kind === 'loan' && ['active', 'approved', 'done', 'given'].includes(g.status) || (g.kind === 'loan' && L.loanState(g, S.entries).given > 0)).map(g => { const s = L.loanState(g, S.entries); const behindM = g.monthly ? Math.ceil(s.behind / g.monthly) : 0; return { g, s, behindM, bucket: s.left <= 0 ? 'settled' : !s.behind ? 'current' : behindM <= 1 ? '1-30' : behindM <= 3 ? '31-90' : behindM <= 6 ? '91-180' : '180+' }; }).filter(x => x.s.given > 0);
  api.statements = Y => {
    const c = cfg(), b = L.books(c, S.entries, Y), tb = L.trialBalance(c, S.entries, S.transfers || []);
    const inc = Object.entries(b.income).filter(([, v]) => v).map(([k, v]) => [L.CHART.income[k] || k, v]);
    const sp = [];
    for (const [k, v] of Object.entries(b.helpOcc)) if (v) sp.push([`Support: ${OCCN[k] || k}`, v]);
    for (const k of ['scholarship', 'bankCharge', 'loanWaive']) if (b.spend[k]) sp.push([L.CHART.spend[k], b.spend[k]]);
    for (const [k, v] of Object.entries(b.expCat)) if (v) sp.push([`Expenses: ${k === 'kafalat' ? 'kafalat (orphans and widows)' : k}`, v]);
    const rpIn = Object.entries(b.rp.in).map(([k, v]) => [L.TYPES[k]?.label || k, v]), rpOut = Object.entries(b.rp.out).map(([k, v]) => [L.TYPES[k]?.label || k, v]);
    return { c, b, tb, inc, sp, rpIn, rpOut };
  };
  const ACC = { cash: 'Cash in hand', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account' };
  function controls(Y) {
    const c = cfg(), { b, tb } = api.statements(Y), integ = L.integrityCheck(c, S.entries, S.persons, S.households), real = integ.problems.filter(p => !p.startsWith('Note:'));
    const lastRecon = (S.recons || []).map(r => r.date || '').sort().pop() || '', reconDays = lastRecon ? Math.floor((Date.now() - (L.parseISO(lastRecon) || new Date())) / 864e5) : 999;
    const lastMonthEnd = (() => { const d = new Date(); d.setDate(0); return L.toISO(d); })();
    const closings = (S.closings || []).slice().sort((a, b2) => (a.upTo < b2.upTo ? -1 : 1));
    const changed = closings.filter(k => { const t2 = L.trialBalance(c, S.entries.filter(e => e.date <= k.upTo), (S.transfers || []).filter(x => String(x.date) <= k.upTo)); return k.funds && Math.round(t2.funds.total) !== Math.round(k.funds.total); });
    const ownAppr = (S.requests || []).filter(r => r.chairOwn && String(L.toMs(r.decidedAt) ? new Date(L.toMs(r.decidedAt)).getFullYear() : '') === String(Y)).length;
    const emOver = (S.emergencies || []).filter(e => e.overLimit).length;
    const oldPay = (S.payments || []).filter(p => p.status === 'pending' && Date.now() - L.toMs(p.createdAt) > 7 * 864e5).length;
    const ver = X().verifierCount?.() || 0, bkDue = X().backupDue?.();
    const ar = L.arrears(api.invoices());
    return [
      [!real.length, 'Books check', real.length ? `${real.length} problem(s) found in the entries` : `${num(integ.checked)} entries agree with every person's and family's ledger`],
      [tb.diff === 0, 'Trial balance', tb.diff === 0 ? 'What is held equals what it belongs to' : `Out by ${rs(Math.abs(tb.diff))}: set the opening balances or record the missing entry`],
      [b.balanced, 'Income and expenditure ties to the fund', b.balanced ? 'The common fund moved by exactly the surplus' : 'The movement of the common fund does not match the surplus'],
      [!tb.unlinked, 'Every cash entry names its account', tb.unlinked ? `${rs(Math.abs(tb.unlinked))} is on entries with no account` : 'Yes'],
      [reconDays <= 31, 'Cash counted and reconciled this month', lastRecon ? `Last on ${fdate(lastRecon)}` : 'Not done yet'],
      [!!c.closedUpTo && c.closedUpTo >= lastMonthEnd, 'Last month\'s books closed', c.closedUpTo ? `Closed up to ${fdate(c.closedUpTo)}` : 'No period closed yet'],
      [!changed.length, 'Closed periods unchanged', changed.length ? `${changed.length} closed period(s) no longer agree with their closing figures` : closings.length ? `${closings.length} closing(s) checked` : 'Nothing closed yet'],
      [!bkDue, 'Backup up to date', bkDue ? 'A backup is due' : 'Yes'],
      [ver >= 2, 'At least two Verification Officers', `${ver} now`],
      [!oldPay, 'Payments verified within a week', oldPay ? `${oldPay} payment(s) waiting more than 7 days` : 'Yes'],
      [true, 'Maker and checker kept apart', 'Members send their own payment proof; officials verify and recommend; the Chairman approves. Each entry keeps who entered it and when, and Trustees see the ledger and the cash.'],
      [true, 'Chairman\'s own cases', `${ownAppr} approved this year, each marked for the Trustees`],
      [!emOver, 'Emergency releases above the usual amount', emOver ? `${emOver}, each with the Chairman's reason` : 'None'],
      [ar.total === 0 || ar.buckets['180+'] === 0, 'Dues outstanding', `${rs(ar.total)} in total; ${rs(ar.buckets['180+'])} over 180 days`],
    ];
  }
  api.controls = controls;
  VIEWS.books = () => {
    if (!isAdmin()) return '<div class="card">Only the Chairman keeps the books.</div>';
    const Y = BK.y, { c, b, tb, inc, sp, rpIn, rpOut } = api.statements(Y), years = [...new Set([new Date().getFullYear(), ...(S.entries || []).map(e => +String(e.date).slice(0, 4))])].sort((a, b2) => b2 - a);
    const ctl = controls(Y), okN = ctl.filter(x => x[0]).length, la = loansAging();
    const sumO = o => Object.values(o).reduce((a, v) => a + v, 0);
    return `<div class="head"><h2>Books &amp; audit</h2><div class="row" style="gap:6px"><select id="bkY" aria-label="Year">${years.map(y => opt(String(y), String(y), String(Y))).join('')}</select><button class="pri" data-act="bkPack">${icon('download', 16)} Audit pack (Excel)</button><button data-act="print">${icon('file', 16)} Print / PDF</button></div></div>
      <p class="sm mute" style="margin-top:0">Kept the way a chartered accountant would: every figure below is worked out from the ledger, so it always agrees with it. The common fund is the Reserve, the Help Pool and the loans still owed to it.</p>
      <div class="card"><div class="head"><h3>${icon('shield', 18)} Internal controls</h3><span class="tag ${okN === ctl.length ? 'ok' : 'warn'}">${okN} of ${ctl.length} in order</span></div>${ctl.map(([ok, t, d]) => `<div class="li"><span class="${ok ? 'ok' : 'bad'}">${icon(ok ? 'check' : 'alert', 18)}</span><div class="t"><b class="sm">${esc(t)}</b><div class="xs mute">${esc(d)}</div></div></div>`).join('')}</div>
      <div class="card"><div class="head"><h3>Trial balance (today)</h3><span class="tag ${tb.diff ? 'bad' : 'ok'}">${tb.diff ? 'Out by ' + num(Math.abs(tb.diff)) : 'Balanced'}</span></div>
        <div class="grid2">${tbl(['What is held', 'Rs'], [...Object.entries(tb.held).map(([k, v]) => [ACC[k] || k, v]), ...(tb.unlinked ? [['Entries with no account', tb.unlinked]] : []), ['Loans receivable (qarz-e-hasna)', tb.recv]], ['Total', tb.assets])}
        ${tbl(['What it belongs to', 'Rs'], [['Reserve (never spent)', tb.funds.reserve], ['Help Pool', tb.funds.pool], ['Loans out of the Help Pool', tb.funds.loans], ['Members\' personal savings', tb.funds.personal], ['Special funds (incl. Qurbani)', tb.funds.special], ['Transaction fees head', tb.funds.fees || 0]], ['Total', tb.funds.total])}</div>
        ${tb.diff ? '<p class="xs bad">Set the opening balance of each account under Reconciliation and of each member under "Opening balances", so both sides agree.</p>' : ''}</div>
      <div class="card"><h3>Income and expenditure of the common fund, ${Y}</h3>${tbl(['Income', 'Rs'], inc, ['Total income', b.totalIncome])}${tbl(['Expenditure', 'Rs'], sp, ['Total expenditure', b.totalSpend])}
        <div class="kpis"><div><span>${b.surplus >= 0 ? 'Surplus' : 'Deficit'} for the year</span><b class="num ${b.surplus >= 0 ? 'ok' : 'bad'}">${num(b.surplus)}</b></div><div><span>Common fund 1 Jan</span><b class="num">${num(b.commonOpen)}</b></div><div><span>Common fund 31 Dec / today</span><b class="num">${num(b.commonClose)}</b></div></div>
        <p class="xs ${b.balanced ? 'ok' : 'bad'}">${b.balanced ? 'Agrees: opening + surplus = closing.' : 'Does not agree: check the books.'} Loans given are not spending: they stay an asset until repaid or written off.</p></div>
      <div class="card"><h3>Statement of funds, ${Y}</h3>${tbl(['Fund', 'Opening', 'Closing'], [['Reserve', b.open.reserve, b.close.reserve], ['Help Pool', b.open.pool, b.close.pool], ['Loans receivable', b.open.recv, b.close.recv], ['Common fund', b.commonOpen, b.commonClose], ['Members\' personal savings', b.personalOpen, b.personalClose], ...Object.keys({ ...b.open.special, ...b.close.special }).map(f => [fundTitle(f), b.open.special[f] || 0, b.close.special[f] || 0])], ['Total of all funds', b.commonOpen + b.personalOpen + b.specialOpen, b.commonClose + b.personalClose + b.specialClose])}
        <p class="xs mute">Personal savings in ${Y}: ${rs(b.pers.inn)} paid in, ${rs(b.pers.out)} paid out or given. Special funds (Qurbani, education appeals) are held for their purpose only and pass through.</p></div>
      <div class="card"><h3>Receipts and payments, ${Y}</h3>${tbl(['Received', 'Rs'], rpIn, ['Total received', b.totalIn])}${tbl(['Paid out', 'Rs'], rpOut, ['Total paid', b.totalOut])}<p class="xs mute">Moves between cash, JazzCash, Easypaisa and the bank are not receipts or payments; they appear under Reconciliation.</p></div>
      <div class="card"><h3>Cash flow by month, ${Y}</h3>${tbl(['Month', 'In', 'Out', 'Net'], Object.keys(b.months).sort().map(m => [L.fmtMonth(m), b.months[m].inn, b.months[m].out, b.months[m].inn - b.months[m].out]), ['Year', b.totalIn, b.totalOut, b.totalIn - b.totalOut])}</div>
      <div class="card"><h3>Loans receivable: ageing</h3>${la.length ? tbl(['Borrower', 'Given', 'Repaid', 'Written off', 'Owed', 'Behind', 'Age'], la.map(x => [x.g.personName || x.g.name || '', x.s.given, x.s.repaid, x.s.waived, x.s.left, x.s.behind, x.bucket]), ['Total', sumO(Object.fromEntries(la.map((x, i) => [i, x.s.given]))), sumO(Object.fromEntries(la.map((x, i) => [i, x.s.repaid]))), sumO(Object.fromEntries(la.map((x, i) => [i, x.s.waived]))), sumO(Object.fromEntries(la.map((x, i) => [i, x.s.left]))), sumO(Object.fromEntries(la.map((x, i) => [i, x.s.behind]))), '']) : '<p class="sm mute">No qarz-e-hasna given yet.</p>'}<p class="xs mute">A loan written off is the Chairman's decision and shows as spending in the year it is written off.</p></div>
      <div class="card"><div class="head"><h3>Close the books</h3><span class="tag">${c.closedUpTo ? 'Closed up to ' + esc(fdate(c.closedUpTo)) : 'Nothing closed'}</span></div>
        <p class="sm mute" style="margin-top:0">Close each month after counting the cash, and the year after the audit. Nothing can then be added or cancelled on or before that date, here or by anyone. A later mistake is put right with a correcting entry dated today. The closing figures are kept, and the app checks every day that they still agree.</p>
        <div class="row"><input id="bkTo" type="date" value="${(() => { const d = new Date(); d.setDate(0); return L.toISO(d); })()}" aria-label="Close up to" style="max-width:200px"><button class="danger" data-act="bkClose">Close the books up to this date</button><button data-act="bkOpening">Opening balances</button></div>
        ${(S.closings || []).length ? `<div class="scroll" style="margin-top:8px">${tbl(['Closed up to', 'Common fund', 'Personal savings', 'Special funds', 'Entries'], (S.closings || []).slice().sort((a, b2) => (a.upTo < b2.upTo ? 1 : -1)).map(k => [fdate(k.upTo), k.funds?.reserve + k.funds?.pool + k.funds?.loans || 0, k.funds?.personal || 0, k.funds?.special || 0, k.count || 0]))}</div>` : ''}</div>`;
  };
  AFTER.books = () => { $('#bkY')?.addEventListener('change', e => { BK.y = +e.target.value; render(); }); };
  ACT.bkClose = async t => {
    const to = $('#bkTo')?.value, c = cfg(); if (!/^\d{4}-\d{2}-\d{2}$/.test(to || '')) return toast('Choose the date.');
    if (to > today()) return toast('You cannot close a date that has not come yet.');
    if (c.closedUpTo && to <= c.closedUpTo) return toast(`The books are already closed up to ${fdate(c.closedUpTo)}.`);
    if (!window.confirm(`Close the books up to ${fdate(to)}? After this nothing can be added or cancelled on or before that date. It cannot be undone.`)) return;
    const E = S.entries.filter(e => e.date <= to), tb = L.trialBalance(c, E, (S.transfers || []).filter(x => String(x.date) <= to));
    await busy(t, async () => { try {
      await dbApi.set('closings', to, { upTo: to, funds: tb.funds, held: tb.held, recv: tb.recv, diff: tb.diff, count: E.length, by: uid(), at: now() });
      await dbApi.merge('config', 'main', { closedUpTo: to }); toast('The books are closed up to ' + fdate(to) + '.');
    } catch (e) { toast(friendly(e)); } });
  };
  // money members already had in the fund before the app, and months they had already paid
  ACT.bkOpening = () => {
    if (!isAdmin()) return;
    const ps = (S.persons || []).filter(p => !p.deathDate).sort((a, b) => (a.fullName < b.fullName ? -1 : 1));
    openDialog(`<form data-form="opening" class="dlg" style="padding:0"><div class="dh"><h3>Opening balance of a member</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">For money a member already had in the fund before the app, and the months they had already paid. It moves no cash: that money is already in the opening balances of your accounts.</p>
      <div class="fs">${field('obP', 'Member', `<select id="obP">${opt('', '— choose —')}${ps.map(p => opt(p.id, p.fullName)).join('')}</select>`)}${field('obA', 'Personal savings before the app (Rs)', inp('obA', '0', 'type="number" min="0"'))}${field('obF', 'Months already paid: from', inp('obF', '', 'type="month"'))}${field('obT', 'to', inp('obT', '', 'type="month"'))}</div>
      ${field('obN', 'Note (where the figure comes from)', inp('obN', '', 'maxlength="200"'))}<p class="err" id="obE"></p>
      <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Record</button></div></form>`);
  };
  FORM.opening = async () => {
    const p = personById($('#obP').value), a = Math.max(0, Math.round(+$('#obA').value || 0)), f = $('#obF').value, to = $('#obT').value, err = $('#obE');
    if (!p) return err.textContent = 'Choose the member.';
    const months = f && to && f <= to ? L.monthsRange(f, to) : f && !to ? [f] : [];
    if (!a && !months.length) return err.textContent = 'Write the savings, or the months already paid.';
    const dup = months.filter(m => S.entries.some(e => !e.cancelled && e.personId === p.id && (e.forMonths || []).includes(m))); if (dup.length) return err.textContent = `Already covered: ${dup.map(L.fmtMonth).join(', ')}.`;
    try { await addEntry({ type: 'opening', amount: a, personId: p.id, forMonths: months, account: '', note: `Opening balance before the app${$('#obN').value.trim() ? ': ' + $('#obN').value.trim() : ''}` }); closeDialog(); toast('Recorded.'); } catch (e) { err.textContent = friendly(e); }
  };

  /* ---------- the annual audit pack: one Excel workbook with everything an outside reviewer needs ---------- */
  const xe = v => String(v ?? '').replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
  const sheet = (name, rows) => `<Worksheet ss:Name="${xe(name.slice(0, 31))}"><Table>${rows.map((r, i) => `<Row>${r.map(v => typeof v === 'number' && i > 0 ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell${i === 0 ? ' ss:StyleID="h"' : ''}><Data ss:Type="String">${xe(v)}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet>`;
  api.auditPack = Y => {
    const { c, b, tb, inc, sp, rpIn, rpOut } = api.statements(Y), ctl = controls(Y), jan = `${Y}-01-01`, dec = `${Y}-12-31`;
    const E = S.entries.filter(e => e.date >= jan && e.date <= dec).sort((a, b2) => (a.date < b2.date ? -1 : a.date > b2.date ? 1 : (a.no || 0) - (b2.no || 0)));
    const payBy = id => (S.payments || []).find(p => p.id === id);
    const sheets = [
      sheet('Cover', [['Item', 'Value'], ['Fund', c.fundName || 'Family Welfare Fund'], ['Year', String(Y)], ['Prepared', fdt(now())], ['Prepared by', userName(uid()) || ''], ['Books closed up to', c.closedUpTo || 'not closed'], ['Common fund 1 Jan', b.commonOpen], ['Surplus / deficit', b.surplus], ['Common fund 31 Dec', b.commonClose], ['Trial balance difference', tb.diff], ['Basis', 'Fund accounting on a receipts basis; loans to members are receivables; special funds are held for their purpose; personal savings belong to each member.']]),
      sheet('Controls', [['Control', 'In order', 'Detail'], ...ctl.map(([ok, t, d]) => [t, ok ? 'Yes' : 'No', d])]),
      sheet('Trial balance', [['Account', 'Held', 'Fund'], ...Object.entries(tb.held).map(([k, v]) => [ACC[k] || k, v, '']), ['Entries with no account', tb.unlinked, ''], ['Loans receivable', tb.recv, ''], ['Reserve', '', tb.funds.reserve], ['Help Pool', '', tb.funds.pool], ['Loans out of the Help Pool', '', tb.funds.loans], ['Personal savings', '', tb.funds.personal], ['Special funds', '', tb.funds.special], ['Transaction fees head', '', tb.funds.fees || 0], ['Total', tb.assets, tb.funds.total]]),
      sheet('Income & expenditure', [['Line', 'Rs'], ...inc.map(r => ['Income: ' + r[0], r[1]]), ['Total income', b.totalIncome], ...sp.map(r => ['Expenditure: ' + r[0], r[1]]), ['Total expenditure', b.totalSpend], ['Surplus / deficit', b.surplus]]),
      sheet('Statement of funds', [['Fund', 'Opening', 'Closing'], ['Reserve', b.open.reserve, b.close.reserve], ['Help Pool', b.open.pool, b.close.pool], ['Loans receivable', b.open.recv, b.close.recv], ['Personal savings', b.personalOpen, b.personalClose], ...Object.keys({ ...b.open.special, ...b.close.special }).map(f => [fundTitle(f), b.open.special[f] || 0, b.close.special[f] || 0])]),
      sheet('Receipts & payments', [['Line', 'Rs'], ...rpIn.map(r => ['Received: ' + r[0], r[1]]), ['Total received', b.totalIn], ...rpOut.map(r => ['Paid: ' + r[0], r[1]]), ['Total paid', b.totalOut]]),
      sheet('Cash flow', [['Month', 'In', 'Out', 'Net'], ...Object.keys(b.months).sort().map(m => [m, b.months[m].inn, b.months[m].out, b.months[m].inn - b.months[m].out])]),
      sheet('Ledger & trail', [['Transaction ID', 'Receipt', 'Date', 'Type', 'Amount', 'Account', 'Common', 'Personal', 'Member / donor', 'Person', 'Note', 'Entered by', 'Entered at', 'Payment sent by', 'Member\'s bank reference', 'Request', 'Cancelled', 'Cancel reason'],
        ...E.map(e => { const p = payBy(e.paymentId); return [L.txnId(e), e.receiptNo || '', e.date, L.TYPES[e.type]?.label || e.type, +e.amount || 0, ACC[e.account] || e.account || '', (e.reserve || 0) + (e.pool || 0), e.personal || 0, userName(e.uid) || e.donorName || '', e.personName || '', e.note || '', userName(e.createdBy) || '', fdt(e.createdAt), p ? (p.name || userName(p.uid) || '') : '', p?.txnId || '', e.requestId ? String(e.requestId).slice(0, 6).toUpperCase() : '', e.cancelled ? 'Yes' : '', e.cancelReason || '']; })]),
      sheet('Invoices', [['Invoice', 'Title', 'Head of family', 'Due', 'Total', 'Paid', 'Status'], ...api.invoices().filter(i => String(i.issued).slice(0, 4) === String(Y)).map(i => [i.no, i.title, userName(i.ownerUid) || '', i.due, i.total, i.paid, i.status])]),
      sheet('Loans', [['Borrower', 'Given', 'Repaid', 'Written off', 'Owed', 'Behind', 'Age'], ...loansAging().map(x => [x.g.personName || x.g.name || '', x.s.given, x.s.repaid, x.s.waived, x.s.left, x.s.behind, x.bucket])]),
      sheet('Support decisions', [['File', 'For', 'Occasion', 'Asked', 'Approved', 'Decided', 'Chairman\'s own case', 'Direct approval', 'Remarks'], ...(S.requests || []).filter(r => r.status === 'paid' && String(new Date(L.toMs(r.decidedAt) || 0).getFullYear()) === String(Y)).map(r => [r.id.slice(0, 6).toUpperCase(), r.personName || '', L.OCC[r.occasion] || '', +r.amountNeeded || 0, +r.approvedAmount || 0, fdt(r.decidedAt), r.chairOwn ? 'Yes' : '', r.chairDirect || '', r.adminNote || ''])]),
      sheet('Emergency releases', [['Date', 'For', 'Occasion', 'Amount', 'Above usual amount', 'Own case', 'Reason'], ...(S.emergencies || []).map(e => [fdt(e.at), e.personName || '', e.occasion || '', +e.amount || 0, e.overLimit ? 'Yes' : '', e.chairOwn ? 'Yes' : '', e.note || ''])]),
      sheet('Cash moves', [['Date', 'From', 'To', 'Amount', 'Note', 'By'], ...(S.transfers || []).map(x => [x.date, ACC[x.from] || x.from, ACC[x.to] || x.to, +x.amount || 0, x.note || '', userName(x.by) || ''])]),
      sheet('Reconciliations', [['Date', 'Account', 'Statement balance', 'Expected', 'Difference', 'Note'], ...(S.recons || []).map(r => [r.date || '', ACC[r.account] || r.account || '', +r.balance || 0, +r.expected || 0, (+r.balance || 0) - (+r.expected || 0), r.note || ''])]),
      sheet('Closings', [['Closed up to', 'Reserve', 'Help Pool', 'Loans', 'Personal', 'Special', 'Entries', 'By'], ...(S.closings || []).map(k => [k.upTo, k.funds?.reserve || 0, k.funds?.pool || 0, k.funds?.loans || 0, k.funds?.personal || 0, k.funds?.special || 0, k.count || 0, userName(k.by) || ''])]),
    ];
    return `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/></Style></Styles>${sheets.join('')}</Workbook>`;
  };
  ACT.bkPack = () => { if (!isAdmin()) return; download(`audit-pack-${BK.y}-${today()}.xls`, api.auditPack(BK.y), 'application/vnd.ms-excel'); toast('Audit pack saved. It opens in Excel and Google Sheets.'); };
  /* ---------- the balance card: like a bank app, everyone sees their own money first ---------- */
  api.balanceCard = () => {
    if (!S.me) return '';
    const c = cfg(), E = isAdmin() ? S.entries : (ctx.allEntries?.() || []), hs = myHh(), hid = new Set(hs.map(h => h.id));
    const ps = (isAdmin() ? (S.persons || []).filter(p => hid.has(p.householdId) || p.userUid === uid()) : (ctx.myPersons?.() || ctx.fundPersons?.() || [])).filter(p => !p.deathDate);
    const pid = new Set(ps.map(p => p.id));
    let personal = 0; const per = {};
    for (const e of L.live(E)) if (pid.has(e.personId) && e.personal) { personal += e.personal; per[e.personId] = (per[e.personId] || 0) + e.personal; }
    const y = String(new Date().getFullYear());
    const gaveAll = L.live(E).filter(e => (e.uid === uid() || pid.has(e.personId)) && (L.COMMON_GIFT_TYPES.includes(e.type) || e.type === 'monthly' || e.type === 'registration')).reduce((a, e) => a + (e.type === 'monthly' ? (e.common || 0) : e.amount), 0);
    const gaveY = L.live(E).filter(e => String(e.date).startsWith(y) && (e.uid === uid() || pid.has(e.personId)) && (L.COMMON_GIFT_TYPES.includes(e.type) || e.type === 'monthly' || e.type === 'registration')).reduce((a, e) => a + (e.type === 'monthly' ? (e.common || 0) : e.amount), 0);
    const loans = (S.programs || []).filter(g => g.kind === 'loan' && (g.uid === uid() || pid.has(g.personId))).map(g => L.loanState(g, E)).filter(s => s.left > 0);
    const owe = loans.reduce((a, s) => a + s.left, 0), behind = loans.reduce((a, s) => a + s.behind, 0);
    const inv = api.openInvoices(), dues = inv.reduce((a, i) => a + i.total - i.paid, 0), od = inv.some(i => i.status === 'overdue');
    const q = X().qurbaniMine?.();
    const acct = S.me.userId ? String(S.me.userId) : uid().slice(0, 8).toUpperCase();
    return `<section class="card balcard" aria-label="My balance"><div class="bc-top"><div><div class="xs bc-l">My account · <span class="txid">${esc(acct)}</span></div><div class="bc-big num">Rs ${m(personal)}</div><div class="xs bc-l">Personal savings${ps.length > 1 ? ` of ${ps.length} people in my care` : ''} · available for a medical emergency or a marriage</div></div><div class="bc-ic">${eye()}</div></div>
      <div class="bc-grid">
        <div><span>Given to the common fund</span><b class="num">${m(gaveAll)}</b><i class="xs">${m(gaveY)} in ${y}</i></div>
        <div><span>Dues to pay</span><b class="num ${dues ? (od ? 'bad' : '') : 'ok'}">${m(dues)}</b><i class="xs">${inv.length ? `${inv.length} invoice(s)${od ? ', overdue' : ''}` : 'All paid'}</i></div>
        ${owe ? `<div><span>Qarz-e-hasna owed</span><b class="num">${m(owe)}</b><i class="xs">${behind ? `${m(behind)} behind` : 'On time'}</i></div>` : ''}
        ${q && (q.paid || q.due || q.back) ? `<div><span>Qurbani ${esc(String(q.hy || ''))}</span><b class="num">${m(q.paid || 0)}</b><i class="xs">${q.due > 0 ? `${m(q.due)} still to pay` : q.back > 0 ? `${m(q.back)} to come back` : `${q.shares || 0} share(s)`}</i></div>` : ''}
      </div>
      ${ps.length > 1 ? `<details class="bc-ppl"><summary class="xs">Each person's savings</summary>${ps.map(p => `<div class="li"><div class="t sm">${esc(p.fullName)}</div><div class="a num sm">${m(per[p.id] || 0)}</div></div>`).join('')}</details>` : ''}
      <div class="row bc-act"><a class="btn sm" href="#statement">${icon('ledger', 16)} Statement</a><a class="btn sm" href="#invoices">${icon('receipt', 16)} Invoices</a><button class="sm" data-act="payNew">${icon('wallet', 16)} Pay</button></div></section>`;
  };
  /* ---------- the officials' dashboard: their own balance, the common fund and their work ---------- */
  const fundNow = () => { const c = cfg(); if (isAdmin()) return L.fundState(c, S.entries); if ((S.cEntries || []).length) return L.fundState(c, S.cEntries); const ci = S.cInfo || {}; return ci.fund || null; };
  api.officialPanel = () => {
    if (isAdmin() || !(ctx.isCouncil?.() || S.me?.verifier)) return '';
    const st = ctx.isCouncil?.() ? fundNow() : null, q = X().deskQueue?.() || [], soon = q.filter(x => x.urgent || (x.due && x.due - Date.now() < 3 * 864e5)).slice(0, 4);
    const rq = (S.cRequests || []).filter(r => r.status === 'paid').sort((a, b2) => L.toMs(b2.decidedAt) - L.toMs(a.decidedAt)).slice(0, 3);
    const off = S.me.founder ? 'Trustee' : (S.me.voting && !S.me.lapsed) ? 'Advisor' : S.me.advisor ? 'Advisor' : 'Verification Officer';
    return `<section class="card offpanel"><div class="head"><h3>${icon('desk', 18)} ${esc(off)}'s dashboard</h3>${eye()}</div>
      ${st ? `<div class="bc-grid"><div><span>Common fund</span><b class="num">${m(st.total)}</b><i class="xs">Reserve ${m(st.reserve)}</i></div><div><span>Help Pool</span><b class="num">${m(st.pool)}</b><i class="xs">Open for help ${m(st.openPool)}</i></div><div><span>Budget left this year</span><b class="num">${m(st.budget)}</b><i class="xs">${st.capUsedPct}% of the year's limit used</i></div><div><span>Waiting on My Desk</span><b class="num">${q.length}</b><i class="xs">${q.filter(x => x.urgent).length} urgent</i></div></div>` : `<div class="bc-grid"><div><span>Waiting on My Desk</span><b class="num">${q.length}</b><i class="xs">${q.filter(x => x.urgent).length} urgent</i></div></div>`}
      ${soon.length ? `<div class="xs mute" style="margin-top:8px">Next deadlines</div>${soon.map(x => `<div class="li tap" data-act="${esc(x.act || 'dkGo')}" data-id="${esc(x.id)}" data-h="${esc(x.go || '')}" tabindex="0" role="button"><div class="t sm"><b>${esc(x.title)}</b><div class="xs mute">${esc(x.sub || '')}</div></div><span class="chip ${x.urgent || x.due < Date.now() ? 'bad' : 'warn'}">${x.urgent ? 'Urgent' : esc(fdate(new Date(x.due).toISOString().slice(0, 10)))}</span></div>`).join('')}` : ''}
      ${rq.length ? `<div class="xs mute" style="margin-top:8px">Recently approved</div>${rq.map(r => `<div class="li"><div class="t sm">${esc(L.OCC[r.occasion] || 'Support')} for ${esc(r.personName || '')}${r.chairOwn ? ' <span class="tag warn">Chairman\'s own case</span>' : ''}</div><div class="a num sm">${m(r.approvedAmount || 0)}</div></div>`).join('')}` : ''}
      <div class="row bc-act"><a class="btn sm pri" href="#desk">${icon('desk', 16)} Open My Desk</a>${ctx.isCouncil?.() ? `<a class="btn sm" href="#council">${icon('chart', 16)} Fund overview</a>` : ''}</div></section>${S.me.founder ? (X().holdingsCard?.() || '') : ''}`;
  };
  /* ---------- the Chairman's command centre ---------- */
  const flowChart = () => {
    const ms = []; const d = new Date(); d.setDate(1); for (let i = 11; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); ms.push(L.ymOf(x)); }
    const io = Object.fromEntries(ms.map(k => [k, { inn: 0, out: 0 }]));
    for (const e of L.live(S.entries)) { const k = String(e.date).slice(0, 7), t = L.TYPES[e.type]; if (!io[k] || !t?.cash) continue; if (t.cash > 0) io[k].inn += e.amount; else io[k].out += e.amount; }
    const mx = Math.max(1, ...ms.map(k => Math.max(io[k].inn, io[k].out))), W = 24, G = 6, H = 90;
    return `<svg viewBox="0 0 ${ms.length * (W * 2 + G)} ${H + 18}" class="flow" role="img" aria-label="Money in and out, last 12 months">${ms.map((k, i) => { const x = i * (W * 2 + G), hi = Math.round(io[k].inn / mx * H), ho = Math.round(io[k].out / mx * H); return `<rect x="${x}" y="${H - hi}" width="${W - 2}" height="${hi}" rx="3" class="fin"><title>${L.fmtMonth(k)} in ${num(io[k].inn)}</title></rect><rect x="${x + W - 2}" y="${H - ho}" width="${W - 2}" height="${ho}" rx="3" class="fout"><title>${L.fmtMonth(k)} out ${num(io[k].out)}</title></rect><text x="${x + W - 2}" y="${H + 14}" text-anchor="middle" class="fl">${L.fmtMonth(k).slice(0, 3)}</text>`; }).join('')}</svg><div class="xs mute"><span class="lg-dot fin"></span> In <span class="lg-dot fout"></span> Out · last 12 months</div>`;
  };
  api.commandCentre = () => {
    if (!isAdmin()) return '';
    const c = cfg(), st = fundNow(), tb = L.trialBalance(c, S.entries, S.transfers || []), q = X().deskQueue?.() || [], ar = L.arrears(api.invoices());
    const integ = L.integrityCheck(c, S.entries, S.persons, S.households).problems.filter(p => !p.startsWith('Note:')).length;
    const over = q.filter(x => x.due && x.due < Date.now()).length, urg = q.filter(x => x.urgent).length;
    const alerts = [
      urg ? ['bad', `${urg} urgent file(s) waiting for you`, '#desk'] : null,
      over ? ['bad', `${over} item(s) on My Desk past their time`, '#desk'] : null,
      ar.total ? [ar.buckets['91-180'] + ar.buckets['180+'] ? 'bad' : 'warn', `${rs(ar.total)} of dues unpaid (${rs(ar.buckets['91-180'] + ar.buckets['180+'])} over 90 days)`, '#invoices'] : null,
      tb.diff ? ['bad', `Trial balance out by ${rs(Math.abs(tb.diff))}`, '#books'] : null,
      integ ? ['bad', `Books check: ${integ} problem(s)`, '#books'] : null,
      st && st.pool < (+c.lowPoolAlert || 100000) ? ['warn', `Help Pool is low: ${rs(st.pool)}`, '#reports'] : null,
      X().backupDue?.() ? ['warn', 'A backup is due', '#backup'] : null,
    ].filter(Boolean);
    const kinds = {}; for (const x of q) kinds[x.k] = (kinds[x.k] || 0) + 1;
    const KN = { verify: 'To verify', file: 'To recommend', vote: 'In voting', decide: 'To decide', payment: 'Payments', member: 'New members', program: 'Loans & scholarships', kafalat: 'Kafalat', expense: 'Spending', appeal: 'Appeals', proposal: 'Proposals', poll: 'Polls', meeting: 'Meetings', qurbani: 'Qurbani' };
    return `<section class="card cmd"><div class="head"><h3>${icon('dashboard', 18)} Chairman's command centre</h3>${eye()}</div>
      <div class="bc-grid cmd-k"><div><span>Common fund</span><b class="num">${m(st.total + tb.recv)}</b><i class="xs">incl. ${m(tb.recv)} lent out</i></div><div><span>Help Pool</span><b class="num">${m(st.pool)}</b><i class="xs">open ${m(st.openPool)}</i></div><div><span>Reserve</span><b class="num">${m(st.reserve)}</b><i class="xs">never spent</i></div><div><span>Personal savings</span><b class="num">${m(st.personal)}</b><i class="xs">members' own</i></div><div><span>Cash and accounts</span><b class="num">${m(tb.assets - tb.recv)}</b><i class="xs">cash in hand ${m(tb.held.cash || 0)}</i></div><div><span>Dues unpaid</span><b class="num ${ar.total ? 'bad' : 'ok'}">${m(ar.total)}</b><i class="xs">${ar.total ? 'see invoices' : 'all paid'}</i></div></div>
      <div class="cmd-cols"><div>${flowChart()}</div><div>${alerts.length ? alerts.map(([k, t, h]) => `<a class="cmd-al ${k}" href="${h}">${icon('alert', 16)} <span>${esc(t)}</span></a>`).join('') : `<div class="cmd-al ok">${icon('check', 16)} <span>Everything is in order.</span></div>`}
        <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">${Object.entries(kinds).map(([k, n]) => `<a class="chip" href="#desk">${esc(KN[k] || k)} <b>${n}</b></a>`).join('')}</div></div></div>
      <div class="row bc-act"><a class="btn sm pri" href="#desk">${icon('desk', 16)} My Desk (${q.length})</a><button class="sm" data-act="newEntry">${icon('plus', 16)} New entry</button><button class="sm" data-act="emgNew">${icon('alert', 16)} Emergency release</button><button class="sm" data-act="trfNew">${icon('reconcile', 16)} Move money</button><a class="btn sm" href="#books">${icon('books', 16)} Books &amp; audit</a><button class="sm" data-act="bkPack">${icon('download', 16)} Audit pack</button></div></section>`;
  };
  // v9.3: recent activity right under the account card, like a bank app: the last 5 money movements of my family
  const recentCard = () => { if (isAdmin() || !ctx.entryRow) return ''; const E = ctx.allEntries?.() || [], pid = new Set((ctx.fundPersons?.() || []).map(p => p.id));
    const mine = L.live(E).filter(e => e.uid === uid() || e.benefUid === uid() || pid.has(e.personId)).sort((a, b) => (String(a.date) < String(b.date) ? 1 : -1)).slice(0, 5);
    return `<section class="card recent" aria-label="Recent activity"><div class="head" style="margin:0 0 4px"><h3 style="margin:0">Recent activity</h3><a class="sm" href="#statement">See all</a></div>${mine.map(ctx.entryRow).join('') || '<p class="mute sm">No payments yet. Your receipts will show here.</p>'}</section>`; };
  for (const v of ['home', 'dashboard']) { const base = VIEWS[v]; if (base) VIEWS[v] = (...a) => { const html = base(...a); return (v === 'home' || isAdmin()) ? (v === 'dashboard' ? api.commandCentre() : '') + api.balanceCard() + (v === 'home' ? recentCard() + api.officialPanel() + api.invoiceBanner() : '') + html : html; }; }
  return api;
}
