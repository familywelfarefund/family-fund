// Statements, transaction IDs and the safety of the books.
//  - My statement: like a bank account statement, every transaction of a person or a household with its transaction ID,
//    money in and out and the running balance of the personal fund; any dates; print, PDF and Excel.
//  - Yearly summary: one easy page for the year (what you gave, what went to the common fund and to your savings,
//    what you withdrew or received, your title), to print or keep as PDF.
//  - Verify a transaction: type a transaction ID from a receipt to check that it is genuine.
//  - The Chairman: the statement of any member or family, the integrity check (the books add up), and a full Excel workbook.
import { icon } from './icons.js';

export function installStatement(ctx) {
  const { L, S, VIEWS, AFTER, ACT, $, $$, esc, rs, num, opt, fdate, fdt, toast, download, cfg, uid, isAdmin, isCouncil, roleLabel, userName, personById, hhById, fundPersons, allEntries, openReceipt, render } = ctx;
  const X = ctx.X;
  const api = {};
  const Y0 = String(new Date().getFullYear());
  const ST = { who: '', from: `${Y0}-01-01`, to: L.todayISO(), q: '' };
  const TT = L.TYPES;
  const desc = e => { const t = TT[e.type]?.label || e.type, p = personById(e.personId)?.fullName || e.personName || ''; return `${t}${p ? ' · ' + p : ''}${(e.forMonths || []).length ? ' · ' + (e.forMonths.length > 2 ? `${L.fmtMonth(e.forMonths[0])}–${L.fmtMonth(e.forMonths.at(-1))}` : e.forMonths.map(L.fmtMonth).join(', ')) : ''}`; };
  api.txnId = L.txnId;

  /* ---------- whose statement ---------- */
  // a member: themselves (all the people they look after, or one of them); the Chairman: any member or household
  function choices() {
    if (isAdmin()) return [['', 'Choose a member or a family…'], ...S.households.map(h => [`h:${h.id}`, `Family: ${h.name}`]), ...S.persons.slice().sort((a, b) => a.fullName < b.fullName ? -1 : 1).map(p => [`p:${p.id}`, `${p.fullName}${p.isMember ? '' : ' (not a member)'}`]), ...S.users.filter(u => u.status === 'approved').map(u => [`u:${u.uid}`, `Account: ${u.name}`])];
    const mine = fundPersons();
    return [['', 'Everything of mine'], ...mine.map(p => [`p:${p.id}`, p.fullName])];
  }
  function scope() {
    const w = ST.who;
    if (w.startsWith('h:')) { const hid = w.slice(2); return { title: `Family: ${hhById(hid)?.name || ''}`, personIds: S.persons.filter(p => p.householdId === hid).map(p => p.id), uid: '' }; }
    if (w.startsWith('p:')) { const p = personById(w.slice(2)); return { title: p?.fullName || '', personIds: p ? [p.id] : [], uid: '' }; }
    if (w.startsWith('u:')) { const u = w.slice(2); return { title: `Account: ${userName(u) || ''}`, personIds: S.persons.filter(p => p.ownerUid === u || p.userUid === u).map(p => p.id), uid: u }; }
    if (isAdmin()) return null;
    return { title: S.me?.name || 'My statement', personIds: fundPersons().map(p => p.id), uid: uid() };
  }
  const entries = () => isAdmin() ? S.entries : allEntries();

  VIEWS.statement = () => {
    const sc = scope(), opts = choices();
    const head = `<div class="head"><h2>${icon('ledger', 22)} Statement</h2><div class="row"><button class="btn" data-act="stYear">${icon('file', 16)} Yearly summary</button>${isAdmin() ? `<button class="btn" data-act="stXls">${icon('download', 16)} Excel workbook (all)</button>` : ''}</div></div>
      <div class="card st-filters"><div class="fs">${ctx.field('stW', 'Account', `<select id="stW">${opts.map(([k, l]) => opt(k, l, ST.who)).join('')}</select>`)}${ctx.field('stF', 'From', ctx.inp('stF', ST.from, 'type="date"'))}${ctx.field('stT', 'To', ctx.inp('stT', ST.to, 'type="date"'))}${ctx.field('stQ', 'Search', ctx.inp('stQ', ST.q, 'placeholder="Transaction ID, type or note"'))}</div>
      <div class="row chips">${[['This month', 'm'], ['This year', 'y'], ['Last year', 'ly'], ['All time', 'all']].map(([l, k]) => `<button type="button" class="chip" data-act="stRange" data-k="${k}">${l}</button>`).join('')}</div></div>`;
    if (!sc) return head + `<div class="card empty">${icon('search', 28)}<p>Choose a member, an account or a family to see the statement.</p></div>${integrityCard()}`;
    const { rows, open, close } = L.statementRows(entries(), { personIds: sc.personIds, uid: sc.uid, from: ST.from, to: ST.to });
    const q = ST.q.trim().toLowerCase(), list = rows.filter(r => !q || `${L.txnId(r.e)} ${r.e.receiptNo} ${desc(r.e)} ${r.e.note || ''}`.toLowerCase().includes(q));
    const tin = list.reduce((a, r) => a + r.inn, 0), tout = list.reduce((a, r) => a + r.out, 0);
    return head + `<div class="card statement print-area"><div class="st-top"><div><div class="xs mute">${esc(cfg().fundName)} · Account statement</div><h3 data-notr>${esc(sc.title)}</h3><div class="xs mute">${esc(fdate(ST.from))} – ${esc(fdate(ST.to))} · <span>printed</span> ${esc(fdt(Date.now()))}</div></div>
        <div class="st-bal"><span class="xs mute">Personal fund balance</span><b class="num">${rs(close)}</b></div></div>
      <div class="kpis st-k"><div><span>Opening balance</span><b class="num">${num(open)}</b></div><div><span>Money in</span><b class="num ok">${num(tin)}</b></div><div><span>Money out</span><b class="num bad">${num(tout)}</b></div><div><span>Closing balance</span><b class="num">${num(close)}</b></div></div>
      <div class="scroll"><table class="ftable st-t"><thead><tr><th>Date</th><th>Transaction ID</th><th>Description</th><th class="r">In</th><th class="r">Out</th><th class="r">Balance</th></tr></thead><tbody>
      ${list.map(r => `<tr class="tap" data-receipt="${esc(r.e.id)}" tabindex="0"><td class="nw">${esc(fdate(r.e.date))}</td><td class="num nw">${esc(L.txnId(r.e))}</td><td data-notr>${esc(desc(r.e))}</td><td class="num r ok">${r.inn ? num(r.inn) : ''}</td><td class="num r bad">${r.out ? num(r.out) : ''}</td><td class="num r">${num(r.balance)}</td></tr>`).join('') || `<tr><td colspan="6" class="mute">No transactions in these dates.</td></tr>`}
      </tbody></table></div><p class="xs mute">"Balance" is the personal fund (your own savings). Money given to the common fund, Qurbani and special funds shows in the In column but is not part of the personal balance. Tap a row for its receipt.</p></div>
      <div class="row"><button class="pri" data-act="print">${icon('download', 16)} Print / PDF</button><button data-act="stCsv">${icon('download', 16)} Excel (CSV)</button></div>${integrityCard()}`;
  };
  ACT.stRange = t => { const k = t.dataset.k, d = new Date(), Y = d.getFullYear(); if (k === 'm') ST.from = `${L.ymOf(d)}-01`; else if (k === 'y') ST.from = `${Y}-01-01`; else if (k === 'ly') { ST.from = `${Y - 1}-01-01`; ST.to = `${Y - 1}-12-31`; render(); return; } else ST.from = '2000-01-01'; ST.to = L.todayISO(); render(); };
  AFTER.statement = () => {
    $('#stW')?.addEventListener('change', e => { ST.who = e.target.value; render(); });
    $('#stF')?.addEventListener('change', e => { ST.from = e.target.value || '2000-01-01'; render(); });
    $('#stT')?.addEventListener('change', e => { ST.to = e.target.value || L.todayISO(); render(); });
    $('#stQ')?.addEventListener('input', e => { ST.q = e.target.value; clearTimeout(api._t); api._t = setTimeout(() => { render(); const el = $('#stQ'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 250); });
  };
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  ACT.stCsv = () => {
    const sc = scope(); if (!sc) return toast('Choose an account first.');
    const { rows } = L.statementRows(entries(), { personIds: sc.personIds, uid: sc.uid, from: ST.from, to: ST.to });
    const out = [['Date', 'Transaction ID', 'Receipt no', 'Description', 'In', 'Out', 'Personal fund balance', 'Note']].concat(rows.map(r => [r.e.date, L.txnId(r.e), r.e.receiptNo, desc(r.e), r.inn || '', r.out || '', Math.round(r.balance), r.e.note || '']));
    download(`statement-${sc.title.replace(/[^\w]+/g, '-')}-${ST.from}-${ST.to}.csv`, '\ufeff' + out.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  };

  /* ---------- the yearly summary ---------- */
  ACT.stYear = () => {
    const sc = scope() || { title: S.me?.name || '', personIds: fundPersons().map(p => p.id), uid: uid() }, Y = +ST.to.slice(0, 4) || new Date().getFullYear();
    const E = L.live(entries()).filter(e => String(e.date).startsWith(String(Y)) && (sc.personIds.includes(e.personId) || (sc.uid && (e.uid === sc.uid || e.benefUid === sc.uid))));
    const sum = f => E.filter(f).reduce((a, e) => a + e.amount, 0);
    const paidIn = sum(e => (TT[e.type]?.cash || 0) > 0), monthly = sum(e => e.type === 'monthly'), common = E.reduce((a, e) => a + Math.max(0, (e.reserve || 0) + (e.pool || 0)), 0) + sum(e => e.type === 'persDonate' ? 0 : 0);
    const toSavings = E.reduce((a, e) => a + Math.max(0, e.personal || 0), 0), fromSavings = E.reduce((a, e) => a + Math.max(0, -(e.personal || 0)), 0);
    const help = sum(e => e.type === 'help'), qurbani = sum(e => e.fundId?.startsWith('qurbani-') && e.type === 'qurbaniIn'), loanIn = sum(e => e.type === 'loanOut'), loanBack = sum(e => e.type === 'loanRepay');
    const bal = L.statementRows(entries(), { personIds: sc.personIds, uid: sc.uid, to: `${Y}-12-31` }).close;
    const title = sc.uid ? roleLabel(S.users?.find(u => u.uid === sc.uid) || (sc.uid === uid() ? S.me : null)) : '';
    const rowsH = [['Total paid in', paidIn], ['Of which monthly contributions', monthly], ['Went to the common fund', common], ['Went to your own savings (personal fund)', toSavings], ['Taken from your savings', fromSavings], ['Help received from the common fund', help], ['Qurbani payments', qurbani], ['Qarz-e-hasna received', loanIn], ['Qarz-e-hasna repaid', loanBack]].filter(([, v]) => v);
    ctx.openDialog(`<div class="dh"><h3>Yearly summary ${Y}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="statement print-area"><div class="st-top"><div><div class="xs mute">${esc(cfg().fundName)} · Yearly summary</div><h3 data-notr>${esc(sc.title)}</h3><div class="xs mute">1 January – 31 December ${Y}${title ? ' · ' + esc(title) : ''}</div></div><div class="st-bal"><span class="xs mute">Savings on 31 December</span><b class="num">${rs(bal)}</b></div></div>
      <table class="dl-t">${rowsH.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${rs(v)}</td></tr>`).join('') || '<tr><td class="mute">No transactions this year.</td><td></td></tr>'}</table>
      <p class="sm" style="margin-top:10px">JazakAllah for standing with the family. Every amount here is on a receipt with its transaction ID; you can check any of them under Verify a transaction.</p></div>
      <div class="row"><button class="pri" data-act="print">Print / PDF</button></div>`);
  };

  /* ---------- verify a transaction ---------- */
  const VT = { q: '', res: null };
  VIEWS.verifytx = () => `<div class="head"><h2>${icon('verify', 22)} Verify a transaction</h2></div>
    <div class="card"><p class="sm mute" style="margin-top:0">Type the transaction ID printed on a receipt, for example FWF-2026-000123-3. The last digit is a check digit: a wrong or made-up ID is caught at once.</p>
    <form class="row" data-form="vtx"><input id="vtQ" value="${esc(VT.q)}" placeholder="FWF-YYYY-NNNNNN-C" aria-label="Transaction ID" autocomplete="off" style="flex:1"><button class="pri">${icon('search', 16)} Verify</button></form></div>${VT.res || ''}`;
  ctx.FORM.vtx = () => {
    const q = $('#vtQ').value.trim(); VT.q = q; const p = L.parseTxnId(q);
    const box = (k, t, body) => `<div class="card vt ${k}"><div class="vt-h">${icon(k === 'ok' ? 'check' : 'alert', 22)}<b>${t}</b></div>${body || ''}</div>`;
    if (!p) VT.res = box('bad', 'This is not a transaction ID', '<p class="sm">A transaction ID looks like FWF-2026-000123-3.</p>');
    else if (p.bad) VT.res = box('bad', 'This ID is not genuine', '<p class="sm">The check digit does not match: it was typed wrongly or made up.</p>');
    else {
      const e = entries().find(x => +x.year === p.year && +x.no === p.no) || (isAdmin() ? null : null);
      if (e) VT.res = box(e.cancelled ? 'bad' : 'ok', e.cancelled ? 'Genuine, but this entry was cancelled' : 'Genuine transaction', `<div class="kv">${[['Transaction ID', L.txnId(e)], ['Receipt no', e.receiptNo || ''], ['Date', fdate(e.date)], ['Type', TT[e.type]?.label || e.type], ['Amount', rs(e.amount)], ...(isAdmin() || isCouncil() || e.uid === uid() || e.benefUid === uid() ? [['Name', personById(e.personId)?.fullName || e.personName || userName(e.uid) || e.donorName || '']] : [])].map(([k, v]) => `<span>${esc(k)}</span><span>${esc(v)}</span>`).join('')}</div><button class="sm" data-receipt="${esc(e.id)}">Open the receipt</button>`);
      else VT.res = box(isAdmin() ? 'bad' : 'ok', isAdmin() ? 'No transaction has this ID' : 'The ID is well formed', isAdmin() ? '<p class="sm">The format is right, but the ledger has no entry with this number. It may be fake.</p>' : '<p class="sm">It is not one of your own transactions, so its details are not shown to you. The Chairman can confirm it from his app.</p>');
    }
    render();
  };

  /* ---------- the integrity check (the Chairman) ---------- */
  function integrityCard() {
    if (!isAdmin()) return '';
    const r = L.integrityCheck(cfg(), S.entries, S.persons, S.households), t = r.totals, real = r.problems.filter(p => !p.startsWith('Note:'));
    return `<div class="card integ ${real.length ? 'bad' : 'ok'}"><div class="head"><h3>${icon('shield', 18)} Books check</h3><span class="tag ${real.length ? 'bad' : 'ok'}">${real.length ? `${real.length} problem(s)` : 'All in order'}</span></div>
      <p class="xs mute" style="margin-top:0">${num(r.checked)} entries checked: each entry's split, the receipt numbers, and that every person's and every family's ledger adds up to the fund's totals.</p>
      <div class="kpis"><div><span>Common fund</span><b class="num">${num(t.common)}</b></div><div><span>Personal funds (ledger)</span><b class="num">${num(t.personal)}</b></div><div><span>Sum of people</span><b class="num">${num(t.persons)}</b></div><div><span>Sum of families</span><b class="num">${num(t.families)}</b></div></div>
      ${r.problems.length ? `<ul class="sm">${r.problems.slice(0, 20).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  api.integrityCard = integrityCard;

  /* ---------- a full Excel workbook (opens in Excel and Google Sheets) ---------- */
  const xmlEsc = v => String(v ?? '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const sheet = (name, rows) => `<Worksheet ss:Name="${xmlEsc(name)}"><Table>${rows.map((r, i) => `<Row>${r.map(v => typeof v === 'number' && i > 0 ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell${i === 0 ? ' ss:StyleID="h"' : ''}><Data ss:Type="String">${xmlEsc(v)}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet>`;
  api.workbook = () => {
    const E = S.entries.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no || 0) - (b.no || 0)));
    const ent = [['Transaction ID', 'Receipt no', 'Date', 'Type', 'Amount', 'To common fund', 'To/from personal fund', 'Member', 'Household', 'Paid by', 'Occasion', 'Special fund', 'Account', 'Cancelled', 'Note']].concat(E.map(e => [L.txnId(e), e.receiptNo || '', e.date, TT[e.type]?.label || e.type, e.amount, (e.reserve || 0) + (e.pool || 0), e.personal || 0, personById(e.personId)?.fullName || e.personName || '', hhById(e.householdId)?.name || '', userName(e.uid) || e.donorName || '', L.OCC[e.occasion] || '', e.fundId || '', e.account || '', e.cancelled ? 'Yes' : '', e.note || '']));
    const tot = L.personTotals(S.entries, new Date().getFullYear());
    const ppl = [['Person', 'Relation', 'Household', 'Member', 'Member since', 'Personal fund', 'Given to common fund', 'Help received']].concat(S.persons.map(p => { const t = tot.get(p.id) || {}; return [p.fullName, p.relation || '', hhById(p.householdId)?.name || '', p.isMember ? 'Yes' : 'No', p.memberSince || '', Math.round(t.personal || 0), Math.round(t.commonGiven || 0), Math.round(t.helpReceived || 0)]; }));
    const fam = [['Household', 'City', 'Members', 'Personal funds', 'Given to common fund', 'Given this year', 'Help received']].concat(L.familyFunds(S.households, S.persons, S.entries, new Date().getFullYear()).map(f => [f.h.name, f.h.city || '', f.members, Math.round(f.personal), Math.round(f.commonGiven), Math.round(f.commonYear), Math.round(f.helpReceived)]));
    const st = L.fundState(cfg(), S.entries), sum = [['Item', 'Amount']].concat([['Common fund', st.total], ['Reserve', st.reserve], ['Help Pool', st.pool], ['Personal funds', st.personal], ['Special and Qurbani funds', st.special], ['Total held', st.held]]);
    const req = [['Requested', 'For', 'Occasion', 'Asked', 'Status', 'Approved', 'Decided']].concat(S.requests.map(r => [L.fmtDT(r.createdAt, { noZone: true }), r.personName || '', L.OCC[r.occasion] || '', +r.amountNeeded || 0, r.status, +r.approvedAmount || 0, r.decidedAt ? L.fmtDT(r.decidedAt, { noZone: true }) : '']));
    return `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/></Style></Styles>${sheet('Summary', sum)}${sheet('Ledger', ent)}${sheet('People', ppl)}${sheet('Families', fam)}${sheet('Support requests', req)}</Workbook>`;
  };
  ACT.stXls = () => { if (!isAdmin()) return; download(`family-welfare-fund-${L.todayISO()}.xls`, api.workbook(), 'application/vnd.ms-excel'); toast('Excel workbook saved.'); };

  return api;
}
