// Download centre for the Chairman: every kind of report for a date range, as a spreadsheet (CSV, opens in Excel)
// or as a print-ready page with the fund's header (Print, or Save as PDF). Everything is made in the browser, so it
// works on the free plan and nothing leaves the phone until the Chairman shares the file himself.
import { EXP_CATS, ACCOUNTS } from './fundops.js';

export function installReports(ctx) {
  const { L, S, VIEWS, AFTER, ACT, esc, rs, num, opt, field, inp, today, download, csvRow, toast, cfg, isAdmin, superAdmin, userName, personById, hhById, roleLabel, fdate, fdt } = ctx;
  const X = ctx.X, api = {};
  const R = { from: today().slice(0, 4) + '-01-01', to: today(), kind: 'ledger' };
  const inRange = d => { const s = String(d || '').slice(0, 10); return s >= R.from && s <= R.to; };
  const ents = () => L.live(S.entries || []);
  const ms = v => L.toMs(v), dOf = v => { const t = ms(v); return t ? new Date(t).toISOString().slice(0, 10) : ''; };
  const catName = k => { const c = cfg(), own = Array.isArray(c.expCats) && c.expCats.length ? c.expCats : EXP_CATS; return (own.find(x => x.k === k) || {}).name || k || 'Other'; };
  const catOf = e => e.category || (e.type === 'bankCharge' ? 'bank' : String(e.id || '').startsWith('cake-') ? 'cake' : String(e.id || '').startsWith('quiz-') ? 'quiz' : e.kafalatId ? 'kafalat' : 'other');
  const who = e => userName(e.uid) || e.donorName || '';
  const KINDS = {
    ledger: 'Ledger (every entry)',
    statement: 'Monthly statement (in, out, balance)',
    members: 'Contributions by member',
    families: 'Contributions by family',
    support: 'Support payouts (help and withdrawals)',
    loans: 'Qarz-e-hasna: loans and instalments',
    waivers: 'Qarz-e-hasna waivers',
    scholar: 'Education scholarships',
    kafalat: 'Kafalat and monthly kharcha',
    expenses: 'Gifts, expenses and bank charges by category',
    recon: 'Reconciliation records',
    files: 'Support files: route, votes and decisions',
    titles: 'Titles and ranks',
    quiz: 'Kids quiz prizes',
    appeals: 'Appeals and decisions',
    emergency: 'Emergency releases',
  };
  // each report: { cols, rows, total? }
  function build(k) {
    const E = ents().filter(e => inRange(e.date));
    const sum = (a, f) => a.reduce((x, y) => x + (+f(y) || 0), 0);
    switch (k) {
      case 'ledger': return { cols: ['Transaction ID', 'Receipt', 'Date', 'Type', 'Member / donor', 'Person', 'Amount', 'To common', 'To personal', 'Account', 'Note'], rows: E.map(e => [L.txnId(e), e.receiptNo, e.date, L.TYPES[e.type]?.label || e.type, who(e), e.personName || '', e.amount, (e.reserve || 0) + (e.pool || 0), e.personal || 0, ACCOUNTS[e.account] || e.account || '', e.note || '']), total: ['', '', '', '', '', 'Total', sum(E, e => e.amount), sum(E, e => (e.reserve || 0) + (e.pool || 0)), sum(E, e => e.personal), '', ''] };
      case 'statement': {
        const c = cfg(); let bal = (+c.openingReserve || 0) + (+c.openingPool || 0);
        for (const e of ents()) if (!e.fundId && String(e.date).slice(0, 10) < R.from) bal += (e.reserve || 0) + (e.pool || 0);
        const by = new Map(); for (const e of E) { if (e.fundId) continue; const m = String(e.date).slice(0, 7), v = (e.reserve || 0) + (e.pool || 0), o = by.get(m) || { inn: 0, out: 0 }; if (v > 0) o.inn += v; else o.out -= v; by.set(m, o); }
        const rows = [...by.keys()].sort().map(m => { const o = by.get(m); bal += o.inn - o.out; return [L.fmtMonth(m), o.inn, o.out, bal]; });
        return { cols: ['Month', 'Into the common fund', 'Out of the common fund', 'Common fund at month end'], rows, total: ['Total', sum(rows, r => r[1]), sum(rows, r => r[2]), ''] };
      }
      case 'members': case 'families': {
        const m = new Map();
        for (const e of E) { const p = e.personId && personById(e.personId), key = k === 'members' ? (e.personId || 'u:' + (e.uid || e.donorName)) : (e.householdId || p?.householdId || 'u:' + (e.uid || e.donorName));
          const name = k === 'members' ? (e.personName || who(e)) : (hhById(e.householdId || p?.householdId)?.name || who(e) || e.personName);
          const o = m.get(key) || { name, monthly: 0, gifts: 0, personal: 0, help: 0 };
          if (e.type === 'monthly') o.monthly += e.amount; else if (L.COMMON_GIFT_TYPES.includes(e.type) || e.type === 'registration') o.gifts += e.amount; if (e.personal > 0) o.personal += e.personal; if (e.type === 'help' || e.type === 'persWithdraw') o.help += e.amount; m.set(key, o); }
        const rows = [...m.values()].filter(o => o.monthly || o.gifts || o.help).sort((a, b) => (b.monthly + b.gifts) - (a.monthly + a.gifts)).map(o => [o.name, o.monthly, o.gifts, o.personal, o.help]);
        return { cols: [k === 'members' ? 'Member' : 'Family', 'Monthly paid', 'Gifts and fees to the common fund', 'Into personal funds', 'Support received'], rows, total: ['Total', sum(rows, r => r[1]), sum(rows, r => r[2]), sum(rows, r => r[3]), sum(rows, r => r[4])] };
      }
      case 'support': { const L2 = E.filter(e => e.type === 'help' || e.type === 'persWithdraw' || e.type === 'inheritPaid'); return { cols: ['Receipt', 'Date', 'Type', 'Person', 'Occasion', 'Amount', 'Account', 'Note'], rows: L2.map(e => [e.receiptNo, e.date, L.TYPES[e.type]?.label, e.personName, L.OCC[e.occasion] || '', e.amount, ACCOUNTS[e.account] || '', e.note || '']), total: ['', '', '', '', 'Total', sum(L2, e => e.amount), '', ''] }; }
      case 'loans': {
        const loans = (S.programs || []).filter(g => g.kind === 'loan');
        const rows = loans.map(g => { const s = L.loanState(g, S.entries); return [g.personName, dOf(g.at), g.status, g.amount, `${g.months} x ${g.monthly}`, g.startYm || '', s.given, s.repaid, s.waived, s.left, s.behind]; });
        const inst = E.filter(e => e.type === 'loanRepay' || e.type === 'loanOut');
        return { cols: ['Borrower', 'Applied', 'Status', 'Amount', 'Instalments', 'First instalment', 'Given', 'Repaid', 'Waived', 'Left', 'Due now'], rows: [...rows, [], ['Payments in the date range'], ...inst.map(e => [e.personName, e.date, L.TYPES[e.type]?.label, e.amount, '', '', '', '', '', '', ''])], total: ['Total', '', '', sum(rows, r => r[3]), '', '', sum(rows, r => r[6]), sum(rows, r => r[7]), sum(rows, r => r[8]), sum(rows, r => r[9]), sum(rows, r => r[10])] };
      }
      case 'waivers': { const W = E.filter(e => e.type === 'loanWaive'); return { cols: ['Receipt', 'Date', 'Borrower', 'Amount written off', 'Chairman\'s remarks'], rows: W.map(e => [e.receiptNo, e.date, e.personName, e.amount, e.note || '']), total: ['', '', 'Total', sum(W, e => e.amount), ''] }; }
      case 'scholar': { const Sx = E.filter(e => e.type === 'scholarship'); return { cols: ['Receipt', 'Date', 'Student', 'Amount', 'Account', 'Note'], rows: Sx.map(e => [e.receiptNo, e.date, e.personName, e.amount, ACCOUNTS[e.account] || '', e.note || '']), total: ['', '', 'Total', sum(Sx, e => e.amount), '', ''] }; }
      case 'kafalat': {
        const K = E.filter(e => e.kafalatId), cases = S.kafalat || [];
        return { cols: ['Date', 'Person', 'Kind', 'Stipend or allowance', 'Amount', 'Account', 'Note'], rows: [...K.map(e => { const k = cases.find(x => x.id === e.kafalatId); return [e.date, e.personName || k?.name, k?.kind || '', e.kafKind || '', e.amount, ACCOUNTS[e.account] || '', e.note || '']; }), [], ['Cases'], ...cases.map(k => [dOf(k.at), k.name, k.kind, k.status, k.monthly, ACCOUNTS[k.method] || '', k.paused ? 'paused' : ''])], total: ['', '', '', 'Total paid', sum(K, e => e.amount), '', ''] };
      }
      case 'expenses': {
        const X2 = E.filter(e => e.type === 'expense' || e.type === 'bankCharge'), by = new Map();
        for (const e of X2) by.set(catOf(e), (by.get(catOf(e)) || 0) + e.amount);
        return { cols: ['Receipt', 'Date', 'Category', 'Recipient', 'Amount', 'Account', 'Note'], rows: [...X2.map(e => [e.receiptNo, e.date, catName(catOf(e)), e.recipient || e.personName || '', e.amount, ACCOUNTS[e.account] || '', e.note || '']), [], ['By category'], ...[...by.entries()].map(([k, v]) => ['', '', catName(k), '', v, '', ''])], total: ['', '', '', 'Total', sum(X2, e => e.amount), '', ''] };
      }
      case 'recon': { const Rc = (S.recons || []).filter(r => inRange(r.date || dOf(r.at))); return { cols: ['Date', 'Account', 'Expected', 'Statement', 'Difference', 'Note', 'By'], rows: Rc.flatMap(r => (r.lines || [r]).map(l => [r.date || dOf(r.at), ACCOUNTS[l.account] || l.account, l.expected, l.actual, (+l.actual || 0) - (+l.expected || 0), l.note || r.note || '', r.byName || ''])) }; }
      case 'files': { const Q = (S.requests || []).filter(r => inRange(dOf(r.createdAt || r.at))); return { cols: ['Date', 'Person', 'Occasion', 'Asked', 'Status', 'Put up by', 'Votes for', 'Votes against', 'Chairman\'s remarks'], rows: Q.map(r => { const v = (S.reqVotes || {})[r.id] || []; return [dOf(r.createdAt || r.at), r.personName, L.OCC[r.occasion] || '', r.amountNeeded || r.amount || '', r.status, r.putUp ? `${r.putUp.name} (${r.putUp.title || ''})` : '', v.filter(x => x.v === 'yes').length, v.filter(x => x.v === 'no').length, r.chairDecision || r.decisionNote || r.adminNote || '']; }) }; }
      case 'titles': return { cols: ['Name', 'Title', 'Trustee since', 'Yearly title', 'Chat rank'], rows: (S.users || []).filter(u => u.status === 'approved').map(u => [u.name, roleLabel(u), u.trusteeSince ? dOf(u.trusteeSince) : '', u.title || '', (S.pubTiers?.rank || {})[u.uid] ?? '']) };
      case 'quiz': { const Qz = E.filter(e => catOf(e) === 'quiz'); return { cols: ['Receipt', 'Date', 'Child', 'Prize', 'Note'], rows: Qz.map(e => [e.receiptNo, e.date, e.recipient || e.personName || '', e.amount, e.note || '']), total: ['', '', 'Total', sum(Qz, e => e.amount), ''] }; }
      case 'appeals': { const A = (S.objections || []).filter(a => inRange(dOf(a.at))); return { cols: ['Date', 'Member', 'Kind', 'About', 'Appeal', 'Status', 'Chairman\'s decision'], rows: A.map(a => [dOf(a.at), a.name, a.kind, a.aboutTitle || '', a.text, a.status, a.decision || '']) }; }
      case 'emergency': { const M = (S.emergencies || []).filter(a => inRange(dOf(a.at))); return { cols: ['Date', 'Person', 'What happened', 'Amount', 'Charge', 'Account', 'Remarks'], rows: M.map(a => [dOf(a.at), a.personName, a.occasion, a.amount, a.fee || 0, ACCOUNTS[a.method] || '', a.note]), total: ['', 'Total', '', sum(M, a => a.amount), sum(M, a => a.fee), '', ''] }; }
    }
    return { cols: [], rows: [] };
  }
  const fileName = (k, ext) => `FWF-${k}-${R.from}-to-${R.to}.${ext}`;
  const toCsv = r => '\ufeff' + [r.cols, ...r.rows, ...(r.total ? [r.total] : [])].map(csvRow).join('\r\n');
  function printable(k, r) {
    const c = cfg(), cell = v => typeof v === 'number' ? `<td class="n">${v.toLocaleString('en-PK')}</td>` : `<td>${esc(v ?? '')}</td>`;
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(KINDS[k])}</title><style>
      body{font:12px/1.4 system-ui,Segoe UI,Arial,sans-serif;color:#111;margin:24px}h1{font-size:18px;margin:0}h2{font-size:14px;margin:4px 0 2px}.sub{color:#555;font-size:11px}
      .hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px double #0b6b4f;padding-bottom:8px;margin-bottom:12px}.seal{border:2px solid #0b6b4f;border-radius:50%;width:54px;height:54px;display:flex;align-items:center;justify-content:center;font-weight:700;color:#0b6b4f}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef5f1}td.n{text-align:right;font-variant-numeric:tabular-nums}tr.t td{font-weight:700;background:#f6f6f6}
      .ft{margin-top:18px;display:flex;justify-content:space-between;color:#555;font-size:11px}.sg{border-top:1px solid #333;width:200px;text-align:center;padding-top:4px}@page{size:A4;margin:14mm}</style></head><body>
      <div class="hd"><div><h1>Family Welfare Fund</h1><div class="sub">${esc(c.fundTitle || '')} · Chairman: Junaid Khan</div><h2>${esc(KINDS[k])}</h2><div class="sub">From ${esc(fdate(R.from))} to ${esc(fdate(R.to))} · made on ${esc(fdt(new Date()))}</div></div><div class="seal">FWF</div></div>
      <table><thead><tr>${r.cols.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(x => `<tr>${(x.length ? x : ['']).map(cell).join('')}</tr>`).join('') || `<tr><td colspan="${r.cols.length}">Nothing in this date range.</td></tr>`}${r.total ? `<tr class="t">${r.total.map(cell).join('')}</tr>` : ''}</tbody></table>
      <div class="ft"><span>Private record of the Family Welfare Fund.</span><span class="sg">Chairman</span></div></body></html>`;
  }
  function printIt(html) {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.setAttribute('aria-hidden', 'true'); document.body.append(f);
    const d = f.contentWindow.document; d.open(); d.write(html); d.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { download('report.html', html, 'text/html'); } setTimeout(() => f.remove(), 60000); }, 300);
  }
  api.reportCentre = () => !isAdmin() ? '' : `<div class="card office" id="rcWrap"><h3>📥 Download centre</h3><p class="sm mute" style="margin-top:0">Every report for any dates: as a spreadsheet for Excel, or as a print-ready page with the fund's header (choose "Save as PDF" in the print window). Made on your phone; nothing is sent anywhere.</p>
    <div class="fs">${field('rcK', 'Report', `<select id="rcK">${Object.entries(KINDS).map(([k, l]) => opt(k, l, R.kind)).join('')}</select>`)}${field('rcF', 'From', inp('rcF', R.from, 'type="date"'))}${field('rcT', 'To', inp('rcT', R.to, 'type="date"'))}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm" data-act="rcRange" data-r="month">This month</button><button class="sm" data-act="rcRange" data-r="year">This year</button><button class="sm" data-act="rcRange" data-r="last">Last year</button><button class="sm" data-act="rcRange" data-r="all">Everything</button></div>
    <div class="row" style="margin-top:8px;gap:6px"><button class="pri" data-act="rcCsv">⬇️ Excel (CSV)</button><button class="pri" data-act="rcPdf">🖨️ PDF / Print</button><button data-act="rcAll">⬇️ All reports (CSV)</button></div></div>`;
  const read = () => { R.kind = document.querySelector('#rcK')?.value || R.kind; R.from = document.querySelector('#rcF')?.value || R.from; R.to = document.querySelector('#rcT')?.value || R.to; if (R.from > R.to) [R.from, R.to] = [R.to, R.from]; };
  ACT.rcRange = t => { const d = new Date(), Y = d.getFullYear(), r = t.dataset.r; if (r === 'month') { R.from = today().slice(0, 8) + '01'; R.to = today(); } else if (r === 'year') { R.from = Y + '-01-01'; R.to = today(); } else if (r === 'last') { R.from = (Y - 1) + '-01-01'; R.to = (Y - 1) + '-12-31'; } else { R.from = '2000-01-01'; R.to = today(); } R.kind = document.querySelector('#rcK')?.value || R.kind; ctx.render(); };
  ACT.rcCsv = () => { read(); download(fileName(R.kind, 'csv'), toCsv(build(R.kind)), 'text/csv'); toast('Downloaded.'); };
  ACT.rcPdf = () => { read(); printIt(printable(R.kind, build(R.kind))); };
  ACT.rcAll = () => { read(); let i = 0; for (const k of Object.keys(KINDS)) setTimeout(() => download(fileName(k, 'csv'), toCsv(build(k)), 'text/csv'), 400 * i++); toast('Downloading every report.'); };
  api._buildReport = (k, from, to) => { if (from) R.from = from; if (to) R.to = to; return build(k); };
  // add the centre to the Reports page
  const orig = VIEWS.reports; VIEWS.reports = () => api.reportCentre() + orig();
  return api;
}
