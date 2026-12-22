// v9.5: a monthly backup the Chairman keeps outside Google: one Excel file with the whole record (ledger, members,
// families, withdrawals, payments, notices) and a one-page PDF summary (printed to PDF from the phone or laptop).
// The app reminds him each month; he can also download it at any time from Backup.
export function installBackupX(ctx) {
  const { L, S, ACT, dbApi, now, esc, rs, num, fdate, isAdmin, superAdmin, toast, openDialog } = ctx;
  const X = ctx.X;
  const month = () => new Date().toISOString().slice(0, 7);
  const x = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cell = v => typeof v === 'number' && isFinite(v) ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell><Data ss:Type="String">${x(v)}</Data></Cell>`;
  const sheet = (name, head, rows) => `<Worksheet ss:Name="${x(name).slice(0, 31)}"><Table><Row>${head.map(h => `<Cell ss:StyleID="h"><Data ss:Type="String">${x(h)}</Data></Cell>`).join('')}</Row>${rows.map(r => `<Row>${r.map(cell).join('')}</Row>`).join('')}</Table></Worksheet>`;
  function workbook() {
    const E = ctx.allEntries(), T = L.TYPES, P = S.persons || [], H = S.households || [], pn = id => P.find(p => p.id === id)?.fullName || '', hn = id => H.find(h => h.id === id)?.name || '';
    const s = [
      sheet('Ledger', ['Date', 'Receipt no', 'Type', 'Amount', 'Person', 'Family', 'Account', 'Reserve', 'Help Pool', 'Personal', 'Fees', 'Cancelled', 'Note'],
        E.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map(e => [e.date, e.receiptNo || L.txnId?.(e) || '', T[e.type]?.label || e.type, e.amount, pn(e.personId) || e.forPersonName || e.donorName || '', hn(P.find(p => p.id === e.personId)?.householdId), e.account || '', e.reserve || 0, e.pool || 0, e.personal || 0, e.fees || 0, e.cancelled ? 'yes' : '', e.note || ''])),
      sheet('Members', ['Code', 'Name', 'Father', 'Mother', 'Relation', 'Family', 'Date of birth', 'CNIC / B-Form', 'Member', 'Member since', 'Personal fund', 'Died'],
        P.map(p => [ctx.pcode?.(p) || p.id, p.fullName, p.fatherHusbandName || '', p.motherName || '', p.relation || '', hn(p.householdId), p.dob || '', p.idNumber || '', p.isMember ? 'yes' : 'no', p.memberSince || '', ctx.personalOf(p), p.deathDate || ''])),
      sheet('Families', ['Family', 'City', 'Parent family', 'People', 'Members'], H.map(h => [h.name, h.city || '', hn(h.parentHouseholdId), P.filter(p => p.householdId === h.id).length, P.filter(p => p.householdId === h.id && p.isMember).length])),
      sheet('Withdrawals', ['Created', 'For', 'Occasion', 'Asked', 'Approved', 'Status', 'Decided'], (S.requests || []).map(r => [L.toMs(r.createdAt) ? new Date(L.toMs(r.createdAt)).toISOString().slice(0, 10) : '', r.personName || '', r.occasion || '', +r.amountNeeded || 0, +r.approvedAmount || 0, r.status || '', L.toMs(r.decidedAt) ? new Date(L.toMs(r.decidedAt)).toISOString().slice(0, 10) : ''])),
      sheet('Payments', ['Paid on', 'From', 'Kind', 'Amount', 'Fee', 'Method', 'Reference', 'Status'], (S.payments || []).map(p => [p.paidOn || '', p.name || '', p.kind || '', +p.amount || 0, +p.fee || 0, p.method || '', p.txnId || '', p.status || ''])),
      sheet('Notices', ['Date', 'Number', 'Member', 'Title', 'Amount', 'Opened'], (S.notices || []).map(n => [n.date, n.no, n.personName || '', n.title, +n.amount || 0, n.read ? 'yes' : 'no'])),
    ];
    const st = L.fundState(ctx.cfg(), S.entries, new Date());
    s.unshift(sheet('Summary', ['Item', 'Rs'], [['Common fund', st.total], ['Reserve', st.reserve], ['Help Pool', st.pool], ['Personal funds', st.personal], ['Special funds', st.special], ['Transaction fees head', st.fees || 0], ['All money held', st.held], ['Entries', E.length], ['Made on', new Date().toISOString().slice(0, 16).replace('T', ' ')]]));
    return `<?xml version="1.0"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/></Style></Styles>${s.join('')}</Workbook>`;
  }
  const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  async function mark() { try { await dbApi.set('system', 'xlsBackup', { month: month(), at: now() }); S.xlsLog = { month: month() }; } catch (e) {} }
  ACT.xlsBackup = async () => { if (!isAdmin()) return; download(`family-welfare-fund-${month()}.xls`, workbook(), 'application/vnd.ms-excel'); await mark(); toast('Excel backup downloaded. Keep it safe outside your phone too.'); };
  ACT.pdfSummary = () => {
    if (!isAdmin()) return; const c = ctx.cfg(), st = L.fundState(c, S.entries, new Date()), fh = L.fundHeads(c, S.entries, st), P = S.persons || [];
    openDialog(`<div class="dh noprint"><h3>Summary for PDF</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="printable"><h2>Family Welfare Fund · ${esc(fdate(new Date().toISOString().slice(0, 10)))}</h2>
      <div class="kv sm" style="color:inherit"><span>Common fund</span><span class="num">${rs(st.total)}</span><span>Reserve</span><span class="num">${rs(st.reserve)}</span><span>Help Pool</span><span class="num">${rs(st.pool)}</span><span>Personal funds</span><span class="num">${rs(st.personal)}</span><span>Special funds</span><span class="num">${rs(st.special)}</span><span>Transaction fees head</span><span class="num">${rs(st.fees || 0)}</span><span>All money held</span><span class="num"><b>${rs(st.held)}</b></span><span>Families</span><span>${(S.households || []).length}</span><span>People</span><span>${P.length}</span><span>Members</span><span>${P.filter(p => p.isMember && !p.deathDate).length}</span><span>Ledger entries</span><span>${ctx.allEntries().length}</span></div>
      <h3 style="margin-top:12px">This year's heads</h3><table>${fh.heads.map(h => `<tr><td>${esc(h.name)}</td><td class="num">${num(h.allow)}</td><td class="num">${num(h.spent)}</td><td class="num">${num(h.left)}</td></tr>`).join('')}</table></div>
      <div class="row noprint" style="margin-top:12px"><button class="pri" data-act="printNow">Save as PDF / Print</button></div>`);
  };
  ACT.printNow = () => window.print();
  // the monthly reminder on the Chairman's dashboard
  const card = () => {
    if (!superAdmin() || !S.xlsLoaded) return ''; if (S.xlsLog?.month === month()) return '';
    return `<div class="banner"><b>Monthly backup.</b> <span>Download this month's Excel file and PDF summary and keep them outside Google.</span> <button class="sm pri" data-act="xlsBackup">Excel</button> <button class="sm" data-act="pdfSummary">PDF</button></div>`;
  };
  let sub = false;
  const afterData = () => { if (!superAdmin() || sub) return; sub = true; S.unsub.push(dbApi.listenDoc('system', 'xlsBackup', d => { S.xlsLog = d; S.xlsLoaded = true; ctx.schedule(); }, () => { S.xlsLoaded = true; })); };
  return { xlsCard: card, afterData };
}
