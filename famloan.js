// v9.5: money taken from family members' personal funds for someone's support is a qarz-e-hasana (interest-free loan).
//  - The person it was used for repays it, with no deadline, but it must be repaid. Part payments any time, under Pay.
//  - Each repayment goes back into the lender's personal fund with a receipt (entry 'famRepayIn').
//  - Common-fund help stays a gift and is never repaid.
// Also here: the yearly audit (two Trustees confirm the year's accounts each January) and the yearly statement for every member.
export function installFamLoan(ctx) {
  const { L, S, ACT, FORM, dbApi, now, esc, rs, num, toast, friendly, isAdmin, uid, personById, openDialog, closeDialog, schedule } = ctx;
  const X = ctx.X, api = {};
  const all = () => (ctx.allEntries ? ctx.allEntries() : S.entries).filter(e => !e.cancelled);
  // every open family loan: { rid, borrower, borrowerName, lender, lenderName, lent, repaid, left }
  api.loans = () => {
    const m = new Map(), key = (rid, b, l) => `${rid}|${b}|${l}`;
    if (isAdmin() || S.viewAs) {
      for (const e of all()) {
        if (e.type === 'persWithdraw' && e.famLoan) { const k = key(e.requestId, e.forPersonId, e.personId); const x = m.get(k) || { rid: e.requestId, borrower: e.forPersonId, borrowerName: e.forPersonName || '', lender: e.personId, lenderName: personById(e.personId)?.fullName || '', lent: 0, repaid: 0 }; x.lent += e.amount; m.set(k, x); }
      }
      for (const e of all()) if (e.type === 'famRepayIn') { const x = m.get(key(e.requestId, e.forPersonId, e.personId)); if (x) x.repaid += e.amount; }
    } else {
      // a member: what their people borrowed comes from their own requests; what they lent from their own entries
      for (const r of S.requests || []) for (const f of r.famLoans || []) { const k = key(r.id, r.personId, f.lender); m.set(k, { rid: r.id, borrower: r.personId, borrowerName: r.personName || '', lender: f.lender, lenderName: f.lenderName || '', lent: f.amount, repaid: 0, mine: 'borrow' }); }
      for (const p of S.payments || []) if (p.kind === 'famRepay' && p.status === 'verified' && p.famRepay) { const x = m.get(key(p.famRepay.rid, p.famRepay.borrower, p.famRepay.lender)); if (x) x.repaid += (+p.receivedAmount || +p.amount || 0) - (+p.fee || 0); }
      for (const e of all()) if (e.type === 'persWithdraw' && e.famLoan) { const k = key(e.requestId, e.forPersonId, e.personId); if (!m.has(k)) m.set(k, { rid: e.requestId, borrower: e.forPersonId, borrowerName: e.forPersonName || '', lender: e.personId, lenderName: personById(e.personId)?.fullName || '', lent: e.amount, repaid: 0, mine: 'lend' }); else if (m.get(k).mine === 'lend') m.get(k).lent += e.amount; }
      for (const e of all()) if (e.type === 'famRepayIn') { const x = m.get(key(e.requestId, e.forPersonId, e.personId)); if (x && x.mine === 'lend') x.repaid += e.amount; }
    }
    return [...m.values()].map(x => ({ ...x, left: Math.max(0, x.lent - x.repaid) }));
  };
  api.myDebts = () => { const mine = new Set((ctx.fundPersons?.() || []).map(p => p.id)); return api.loans().filter(x => x.left > 0 && mine.has(x.borrower)); };
  api.myCredits = () => { const mine = new Set((ctx.fundPersons?.() || []).map(p => p.id)); return api.loans().filter(x => x.left > 0 && mine.has(x.lender)); };
  api.ofPerson = pid => api.loans().filter(x => x.left > 0 && (x.borrower === pid || x.lender === pid));
  // on Home: what my people owe and what is owed to them
  api.card = () => {
    const d = api.myDebts(), c = api.myCredits(); if (!d.length && !c.length) return '';
    return `<div class="card"><h3>🤝 Family qarz-e-hasna</h3>
      ${d.map(x => `<div class="li"><div class="t"><b>${esc(x.borrowerName)}</b> <span class="mute sm">→ ${esc(x.lenderName)}</span><div class="mute xs"><span>Given</span> ${num(x.lent)} · <span>repaid</span> ${num(x.repaid)}</div></div><div class="a"><b class="num bad">${num(x.left)}</b><br><button class="sm pri" data-act="payNew" data-kind="famRepay" data-q="${esc(x.rid + '|' + x.borrower + '|' + x.lender)}">Repay</button></div></div>`).join('')}
      ${c.map(x => `<div class="li"><div class="t"><b>${esc(x.lenderName)}</b> <span class="mute sm">← ${esc(x.borrowerName)}</span><div class="mute xs"><span>Given</span> ${num(x.lent)} · <span>repaid</span> ${num(x.repaid)}</div></div><div class="a num ok">${num(x.left)}</div></div>`).join('')}
      <p class="xs mute keep" style="margin:6px 0 0">${d.length ? 'Money from the family\'s own savings is repaid, with no deadline. Part payments are fine.' : 'It comes back into the personal fund with a receipt.'}</p></div>`;
  };
  // the Chairman's rule: an override of a child's objection may take at most this share of their balance
  api.overrideCap = (pid, balance) => Math.floor(Math.max(0, balance) * (ctx.cfg().overrideMaxPct ?? 0.5));

  /* ---------- the yearly audit and statement ---------- */
  const testing = () => !!S.testMode?.on && !S.launch?.cleared;
  const auditYear = () => new Date().getFullYear() - (new Date().getMonth() === 0 || !testing() ? 1 : 0);
  api.audit = y => (S.audits || []).find(a => +a.year === +(y || auditYear())) || null;
  api.auditCard = () => {
    const y = auditYear(), a = api.audit(y), conf = a?.confirms || [], done = conf.length >= 2, me = S.me || {};
    const mayConfirm = me.founder && !conf.some(c => c.uid === uid()) && !done;
    const inJan = new Date().getMonth() === 0 || testing();
    if (!inJan && !a) return '';
    return `<div class="card"><h3>🧾 ${y}: ${done ? 'accounts audited' : 'yearly audit'}</h3>
      <p class="sm" style="margin:6px 0">${done ? `<span>Checked and confirmed by</span> ${esc(conf.map(c => c.name).join(' and '))}.` : `${conf.length} / 2 <span>Trustees have checked the year's accounts.</span>`}</p>
      ${conf.map(c => `<div class="xs mute">✓ ${esc(c.name)}${c.note ? ': “' + esc(c.note) + '”' : ''}</div>`).join('')}
      <div class="row" style="margin-top:8px">${mayConfirm ? `<button class="pri sm" data-act="auditOpen" data-y="${y}">Check and confirm</button>` : ''}<a class="btn sm" href="#statement">My yearly statement</a></div></div>`;
  };
  ACT.auditOpen = t => {
    const y = +t.dataset.y, yr = L.yearReport ? L.yearReport(ctx.cfg(), S.entries, y) : null, ic = L.integrityCheck ? L.integrityCheck(ctx.cfg(), S.entries, S.persons, S.households) : null;
    openDialog(`<form data-form="auditOk" data-y="${y}" class="dlg" style="padding:0"><div class="dh"><h3>Audit ${y}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${yr ? `<div class="kv sm" style="color:inherit"><span>Common fund on 1 January</span><span class="num">${rs(yr.open || 0)}</span><span>Monthly contributions</span><span class="num">${rs(yr.monthly || 0)}</span><span>Donations</span><span class="num">${rs(yr.donations || 0)}</span><span>Help paid</span><span class="num">${rs(yr.helped || 0)}</span><span>Common fund on 31 December</span><span class="num">${rs(yr.close || 0)}</span><span>Unspent</span><span class="num">${rs(yr.unspent ?? 0)}</span><span>To the Reserve</span><span class="num">${rs(yr.toReserve ?? 0)}</span></div>` : ''}
      ${ic ? `<div class="info ${ic.ok === false || (ic.problems || []).length ? 'bad' : ''}">${(ic.problems || []).length ? esc((ic.problems || []).slice(0, 5).join(' · ')) : 'The books add up: every entry matches its split.'}</div>` : ''}
      <p class="sm">Check the ledger, the Money received report and the bank and wallet statements for ${y}. Confirm only if they match.</p>
      <div><label for="auN">Your note (optional)</label><textarea id="auN" rows="2" maxlength="300"></textarea></div>
      <p class="err" id="auE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">I checked: the accounts are correct</button></div></form>`);
  };
  FORM.auditOk = async f => {
    const y = +f.dataset.y, a = api.audit(y), conf = (a?.confirms || []).filter(c => c.uid !== uid());
    const next = [...conf, { uid: uid(), name: S.me?.name || '', note: ($('#auN')?.value || '').trim().slice(0, 300), at: Date.now() }];
    try { await dbApi.set('audits', String(y), { year: y, confirms: next, status: next.length >= 2 ? 'done' : 'open', updatedAt: now() }); closeDialog(); toast('Thank you. Your check is recorded.'); if (next.length >= 2) X().notify?.('all', `🧾 ${y} accounts audited`, `Checked and confirmed by ${next.map(c => c.name).join(' and ')}. Your yearly statement is in the app.`, 'info', 'audit-' + y); }
    catch (e) { $('#auE').textContent = friendly(e); }
  };
  const $ = s => document.querySelector(s);
  return { famLoans: api.loans, famDebts: api.myDebts, famLoanCard: api.card, famLoansOf: api.ofPerson, overrideCap: api.overrideCap, auditCard: api.auditCard };
}
