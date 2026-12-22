// v9.5: money received into the accounts (day, week, month, quarter, year; by account and kind), and a ledger for each family.
export function installReceived(ctx) {
  const { L, S, VIEWS, ACT, AFTER, $, esc, num, rs, opt, openDialog, isAdmin, fdate, render } = ctx;
  const api = {};
  const ACC = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank', cash: 'Cash' };
  const KIND = e => e.type === 'monthly' ? 'Monthly dues' : e.type === 'registration' ? 'Registration fees' : (e.type === 'founderFee' || e.type === 'votingFee') ? 'Trustee and Advisor gifts' : (e.type === 'donation' || e.type === 'endowment') ? 'Donations' : (e.type === 'poolDonation' || e.type === 'qurbaniIn') ? 'Special funds and Qurbani' : e.type === 'loanRepay' ? 'Loan instalments' : e.type === 'txFeeIn' ? 'Transaction fees' : 'Other';
  const inn = () => (S.entries || []).filter(e => !e.cancelled && (L.TYPES[e.type]?.cash || 0) > 0);
  const refunds = () => (S.entries || []).filter(e => !e.cancelled && e.type === 'refund');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const monday = d => { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return x; };
  const keyOf = (date, g) => { const d = new Date(date + 'T12:00:00'); if (g === 'day') return date; if (g === 'week') return 'Week of ' + iso(monday(d)); if (g === 'month') return date.slice(0, 7); if (g === 'quarter') return `${d.getFullYear()} Q${Math.floor(d.getMonth() / 3) + 1}`; return String(d.getFullYear()); };
  const RV = { g: 'month' };
  const sum = l => l.reduce((a, e) => a + (+e.amount || 0), 0);
  VIEWS.received = () => {
    if (!isAdmin()) return '<div class="card"><p>Only the Chairman sees this page.</p></div>';
    const E = inn(), R = refunds(), now = new Date(), t = iso(now), wk = iso(monday(now)), mo = t.slice(0, 7), q0 = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1), qs = iso(q0), yr = t.slice(0, 4);
    const k = [['Today', E.filter(e => e.date === t)], ['This week', E.filter(e => e.date >= wk && e.date <= t)], ['This month', E.filter(e => e.date.startsWith(mo))], ['This quarter', E.filter(e => e.date >= qs && e.date <= t)], ['This year', E.filter(e => e.date.startsWith(yr))]];
    const groups = new Map(); for (const e of E) { const g = keyOf(e.date, RV.g); const x = groups.get(g) || { t: 0, a: {}, n: 0 }; x.t += e.amount; x.n++; const a = ACC[e.account] ? e.account : 'other'; x.a[a] = (x.a[a] || 0) + e.amount; groups.set(g, x); }
    const rows = [...groups.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 60);
    const yE = E.filter(e => e.date.startsWith(yr)), kinds = new Map(); for (const e of yE) kinds.set(KIND(e), (kinds.get(KIND(e)) || 0) + e.amount);
    const accY = new Map(); for (const e of yE) { const a = ACC[e.account] || 'Not given'; accY.set(a, (accY.get(a) || 0) + e.amount); }
    const ref = sum(R.filter(e => e.date.startsWith(yr)));
    return `<div class="head"><h2>Money received</h2><button class="sm" data-act="print">Print / PDF</button></div>
     <div class="card print-area"><div class="kpis">${k.map(([l, x]) => `<div><span>${l}</span><b class="num">${rs(sum(x))}</b><span class="xs mute">${x.length} <span>receipts</span></span></div>`).join('')}</div>
     <div class="row" style="gap:6px;margin:12px 0 6px;flex-wrap:wrap"><span class="sm">Show by</span>${[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['quarter', 'Quarter'], ['year', 'Year']].map(([g, l]) => `<button class="sm ${RV.g === g ? 'pri' : ''}" data-act="rvG" data-g="${g}">${l}</button>`).join('')}</div>
     <div class="scroll"><table><tr><th></th><th>Total</th>${Object.values(ACC).map(a => `<th>${a}</th>`).join('')}<th>Receipts</th></tr>${rows.map(([g, x]) => `<tr><td>${esc(g)}</td><td class="num"><b>${num(x.t)}</b></td>${Object.keys(ACC).map(a => `<td class="num">${num(x.a[a] || 0)}</td>`).join('')}<td class="num">${x.n}</td></tr>`).join('') || '<tr><td colspan="7" class="mute">Nothing received yet.</td></tr>'}</table></div>
     <div class="fs" style="margin-top:12px"><div><h4 style="margin:0 0 4px">${yr}: <span>by kind</span></h4><table>${[...kinds.entries()].sort((a, b) => b[1] - a[1]).map(([n, a]) => `<tr><td>${esc(n)}</td><td class="num">${num(a)}</td></tr>`).join('')}${ref ? `<tr><td>Refunds paid back</td><td class="num bad">−${num(ref)}</td></tr>` : ''}</table></div>
     <div><h4 style="margin:0 0 4px">${yr}: <span>by account</span></h4><table>${[...accY.entries()].sort((a, b) => b[1] - a[1]).map(([n, a]) => `<tr><td>${esc(n)}</td><td class="num">${num(a)}</td></tr>`).join('')}</table></div></div>
     ${(() => { const all = S.entries || [], fin = all.filter(e => !e.cancelled && e.type === 'txFeeIn'), fout = all.filter(e => !e.cancelled && e.type === 'bankCharge' && e.fees), a = sum(fin), b = sum(fout), ya = sum(fin.filter(e => e.date.startsWith(yr))), yb = sum(fout.filter(e => e.date.startsWith(yr)));
       return `<h4 style="margin:12px 0 4px">Transaction fees head</h4><table><tr><th></th><th>${yr}</th><th>All time</th></tr><tr><td>Fees paid by members</td><td class="num">${num(ya)}</td><td class="num">${num(a)}</td></tr><tr><td>Bank and wallet charges paid</td><td class="num">${num(yb)}</td><td class="num">${num(b)}</td></tr><tr class="t"><td><b>Balance</b></td><td class="num"><b>${num(ya - yb)}</b></td><td class="num"><b>${num(a - b)}</b></td></tr></table>`; })()}
     <p class="xs mute keep" style="margin:8px 0 0">Money in only: dues, fees, gifts, donations, special funds and loan instalments. Family fund-raising gifts go straight to the family and are not counted here.</p></div>`;
  };
  ACT.rvG = t => { RV.g = t.dataset.g; render(); };

  /* ---------- the ledger of one family (household) ---------- */
  ACT.famLedger = t => {
    const h = (S.households || []).find(x => x.id === t.dataset.h); if (!h) return;
    const from = t.dataset.from || '', to = t.dataset.to || '';
    const ids = new Set((S.persons || []).filter(p => p.householdId === h.id).map(p => p.id));
    const E = (S.entries || []).filter(e => !e.cancelled && ids.has(e.personId) && (!from || e.date >= from) && (!to || e.date <= to)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const name = id => (S.persons || []).find(p => p.id === id)?.fullName || '';
    let tin = 0, tout = 0, tper = 0;
    const rows = E.map(e => { const c = L.TYPES[e.type]?.cash || 0, i = c > 0 ? e.amount : 0, o = c < 0 ? e.amount : 0, pf = +e.personal || 0; tin += i; tout += o; tper += pf;
      return `<tr><td class="xs">${esc(fdate(e.date))}</td><td class="xs num">${esc(e.receiptNo || '')}</td><td style="white-space:normal" data-notr>${esc(name(e.personId))}</td><td style="white-space:normal">${esc(L.TYPES[e.type]?.label || e.type)}${e.forMonths?.length ? ` <span class="xs mute">${esc(e.forMonths.join(', '))}</span>` : ''}</td><td class="num">${i ? num(i) : ''}</td><td class="num">${o ? num(o) : ''}</td><td class="num">${pf ? (pf > 0 ? '+' : '') + num(pf) : ''}</td></tr>`; }).join('');
    openDialog(`<div class="dh"><h3>Family ledger</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:end"><label class="sm">From <input type="date" id="flF" value="${esc(from)}"></label><label class="sm">To <input type="date" id="flT" value="${esc(to)}"></label><button class="sm" data-act="flGo" data-h="${esc(h.id)}">Show</button><button class="sm pri" data-act="print">Print / PDF</button></div>
      <div class="receipt print-area"><div class="rh"><div style="font-weight:700;font-size:18px">${esc((ctx.cfg().fundName || '').toUpperCase())}</div><div style="color:#5b5f66;font-size:13px">FAMILY LEDGER: <span data-notr>${esc(h.name)}</span>${from || to ? ` · ${esc(from ? fdate(from) : '…')} – ${esc(to ? fdate(to) : '…')}` : ''}</div></div>
      <div class="scroll"><table><tr><th>Date</th><th>Receipt</th><th>Person</th><th>Entry</th><th>Paid in</th><th>Paid out</th><th>Personal fund</th></tr>${rows || '<tr><td colspan="7" class="mute">No entries in this period.</td></tr>'}
      <tr class="t"><td colspan="4"><b>Total</b></td><td class="num"><b>${num(tin)}</b></td><td class="num"><b>${num(tout)}</b></td><td class="num"><b>${tper >= 0 ? '+' : ''}${num(tper)}</b></td></tr></table></div></div>`);
  };
  ACT.flGo = t => { t.dataset.from = $('#flF').value || ''; t.dataset.to = $('#flT').value || ''; ACT.famLedger(t); };
  return api;
}
