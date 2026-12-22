// v9.5: test data for a trial week, and the one-time "Clear test data" button (Chairman only).
// Loading: 15 made-up families in 8 family groups (47 people, Pakistani names), a full 2026 ledger with every kind of entry, cases, polls, chat,
// a death case, a special fund and a qarz-e-hasna. Every test record carries test: true. While test data is loaded a TEST
// strip shows on every screen, and every signed-in person gets some test money in their personal fund.
// Clearing (once only, whenever the Chairman decides): a backup first, then type RESET. It removes the test families and ALL
// activity (ledger, cases, payments, polls, chat, quiz, notifications...), also what real people did while testing.
// Everyone's sign-in and account stay, and so do real family records. Afterwards system/launch is set and the button is gone for good.
export function installTestData(ctx) {
  const { L, S, ACT, $, esc, rs, num, toast, friendly, openDialog, closeDialog, superAdmin, dbApi, now, uid, addEntry, render } = ctx;
  const X = ctx.X, api = {};
  const ts = iso => dbApi.tsAt ? dbApi.tsAt(new Date(iso).getTime()) : new Date(iso).getTime();
  const testOn = () => !!S.testMode?.on && !S.launch?.cleared;
  api.testOn = testOn;

  /* ---------- the families ---------- */
  // [relation, name, gender, born, status, member, extra]
  const FAM = [
    ['t1', 'Malik Family', 'Lahore', [
      ['Head', 'Tariq Mahmood Malik', 'Male', '1968-03-12', 'retired', 1], ['Spouse', 'Nasreen Tariq', 'Female', '1972-07-04', 'housewife', 1],
      ['Son', 'Usman Tariq', 'Male', '1997-01-20', 'employee', 1], ['Son', 'Bilal Tariq', 'Male', '2002-05-15', 'student', 1],
      ['Daughter', 'Sana Tariq', 'Female', '2005-09-09', 'student', 1], ['Father', 'Muhammad Aslam Malik', 'Male', '1944-02-01', 'retired', 1, { dependent: true, deathDate: '2026-10-05' }],
      ['Mother', 'Zubaida Begum', 'Female', '1948-11-11', 'housewife', 1, { dependent: true }]]],
    ['t2', 'Qureshi Family', 'Karachi', [
      ['Head', 'Imran Qureshi', 'Male', '1981-04-02', 'business', 1], ['Spouse', 'Farah Imran', 'Female', '1986-08-19', 'housewife', 1],
      ['Daughter', 'Ayesha Imran', 'Female', '2009-02-14', 'student', 1], ['Son', 'Hamza Imran', 'Male', '2012-06-30', 'student', 1],
      ['Son', 'Ali Imran', 'Male', '2017-03-03', 'student', 1], ['Mother', 'Shamim Akhtar', 'Female', '1956-12-25', 'housewife', 1]]],
    ['t3', 'Chaudhry Family', 'Faisalabad', [
      ['Head', 'Asif Chaudhry', 'Male', '1976-10-10', 'govt', 1], ['Spouse', 'Rukhsana Asif', 'Female', '1979-01-28', 'employee', 1],
      ['Son', 'Zain Asif', 'Male', '2004-04-04', 'student', 1], ['Daughter', 'Mahnoor Asif', 'Female', '2007-07-07', 'student', 1],
      ['Daughter', 'Iqra Asif', 'Female', '2010-12-01', 'student', 1], ['Brother', 'Kashif Chaudhry', 'Male', '1982-05-21', 'employee', 1]]],
    ['t4', 'Siddiqui Family', 'Islamabad', [
      ['Head', 'Nadeem Siddiqui', 'Male', '1974-06-16', 'employee', 1], ['Spouse', 'Saima Nadeem', 'Female', '1977-03-08', 'employee', 1],
      ['Son', 'Fahad Nadeem', 'Male', '2001-11-23', 'employee', 1, { maritalStatus: 'Married', marriedOn: '2026-04-18' }], ['Daughter', 'Hira Nadeem', 'Female', '2003-02-02', 'student', 1],
      ['Son', 'Saad Nadeem', 'Male', '2008-08-08', 'student', 1]]],
    ['t5', 'Awan Family', 'Rawalpindi', [
      ['Head', 'Khalid Awan', 'Male', '1963-01-01', 'retired', 1], ['Spouse', 'Parveen Khalid', 'Female', '1966-05-05', 'housewife', 1],
      ['Son', 'Waqas Awan', 'Male', '1992-09-17', 'business', 1], ['Daughter-in-law', 'Amna Waqas', 'Female', '1996-12-12', 'housewife', 1],
      ['Grandson', 'Abdullah Waqas', 'Male', '2020-02-20', 'student', 1], ['Granddaughter', 'Fatima Waqas', 'Female', '2023-06-06', 'child', 0]]],
    ['t6', 'Butt Family', 'Sialkot', [
      ['Head', 'Rizwan Butt', 'Male', '1988-03-30', 'business', 1], ['Spouse', 'Mehwish Rizwan', 'Female', '1992-10-02', 'housewife', 1],
      ['Son', 'Haris Rizwan', 'Male', '2014-01-15', 'student', 1], ['Daughter', 'Zara Rizwan', 'Female', '2016-04-25', 'student', 1],
      ['Sister', 'Aliya Butt', 'Female', '1999-07-13', 'employee', 1], ['Mother', 'Kausar Parveen', 'Female', '1962-08-01', 'housewife', 1]]],
    ['t7', 'Sheikh Family', 'Multan', [
      ['Head', 'Javed Sheikh', 'Male', '1971-12-09', 'govt', 1], ['Spouse', 'Shazia Javed', 'Female', '1974-04-14', 'housewife', 0],
      ['Son', 'Omer Javed', 'Male', '1999-03-21', 'employee', 1], ['Daughter', 'Maryam Javed', 'Female', '2002-10-30', 'student', 1],
      ['Son', 'Ahmed Javed', 'Male', '2006-05-05', 'student', 1]]],
    ['t8', 'Hashmi Family', 'Peshawar', [
      ['Head', 'Sajjad Hashmi', 'Male', '1978-02-18', 'employee', 1], ['Spouse', 'Tahira Sajjad', 'Female', '1981-09-27', 'housewife', 1],
      ['Daughter', 'Laiba Sajjad', 'Female', '2006-01-11', 'student', 1], ['Son', 'Taha Sajjad', 'Male', '2011-11-11', 'student', 1],
      ['Father', 'Ghulam Rasool Hashmi', 'Male', '1951-03-15', 'retired', 1, { dependent: true }], ['Mother', 'Razia Begum', 'Female', '1956-06-20', 'housewife', 0, { dependent: true }]]],
  ];
  // v9.5: a family is a father, a mother and their unmarried children. Grandparents, a married son with his wife and children,
  // a widowed mother with her unmarried daughter, and a single brother are families of their own, linked in the family tree.
  const EXTRA_HH = [['t1e', 'Aslam Malik Family', 'Lahore', ''], ['t2e', 'Shamim Akhtar Family', 'Karachi', ''], ['t3e', 'Kashif Chaudhry Family', 'Faisalabad', ''],
    ['t4f', 'Fahad Nadeem Family', 'Islamabad', 't4'], ['t5w', 'Waqas Awan Family', 'Rawalpindi', 't5'], ['t6e', 'Kausar Parveen Family', 'Sialkot', ''], ['t8e', 'Ghulam Rasool Hashmi Family', 'Peshawar', '']];
  const PARENT_HH = { t1: 't1e', t2: 't2e', t6: 't6e', t8: 't8e' };
  const REGROUP = { t1p6: ['t1e', 'Head'], t1p7: ['t1e', 'Spouse'], t2p6: ['t2e', 'Head'], t3p6: ['t3e', 'Head'], t4p3: ['t4f', 'Head'],
    t5p3: ['t5w', 'Head'], t5p4: ['t5w', 'Spouse'], t5p5: ['t5w', 'Son'], t5p6: ['t5w', 'Daughter'], t6p6: ['t6e', 'Head'], t6p5: ['t6e', 'Daughter'], t8p5: ['t8e', 'Head'], t8p6: ['t8e', 'Spouse'] };
  // parents' names for every person, so the tree and the link requests can match father, mother and children
  const PARENTS = { t1: ['Muhammad Aslam Malik', 'Zubaida Begum'], t2: ['Imran Qureshi', 'Farah Imran'], t3: ['Asif Chaudhry', 'Rukhsana Asif'], t4: ['Nadeem Siddiqui', 'Saima Nadeem'],
    t5: ['Khalid Awan', 'Parveen Khalid'], t5w: ['Waqas Awan', 'Amna Waqas'], t6: ['Rizwan Butt', 'Mehwish Rizwan'], t6e: ['Abdul Majeed Butt', 'Kausar Parveen'], t7: ['Javed Sheikh', 'Shazia Javed'], t8: ['Sajjad Hashmi', 'Tahira Sajjad'] };
  const OWN_PARENTS = { t1p1: ['Muhammad Aslam Malik', 'Zubaida Begum'], t2p1: ['Muhammad Yaqoob Qureshi', 'Shamim Akhtar'], t6p1: ['Abdul Majeed Butt', 'Kausar Parveen'], t8p1: ['Ghulam Rasool Hashmi', 'Razia Begum'],
    t3p1: ['Muhammad Akram Chaudhry', 'Bashiran Bibi'], t3p6: ['Muhammad Akram Chaudhry', 'Bashiran Bibi'], t4p3: ['Nadeem Siddiqui', 'Saima Nadeem'], t5p3: ['Khalid Awan', 'Parveen Khalid'] };
  const OWNER = 'test-owner';
  const hhOf = pid => (REGROUP[pid] || [pid.slice(0, 2)])[0];
  const ages = d => L.ageOn(d, new Date('2026-12-31'));

  function build(c) {
    const H = [], P = [];
    for (const [hid, name, city, par] of EXTRA_HH) H.push({ id: hid, name, city, ownerUid: OWNER, parentHouseholdId: par, phone: '0300-0001' + hid.slice(1).padStart(3, '0'), address: 'Test address, ' + city, test: true });
    for (const [hid, name, city, people] of FAM) {
      H.push({ id: hid, name, city, ownerUid: OWNER, parentHouseholdId: PARENT_HH[hid] || '', phone: '0300-0000' + hid.slice(1).padStart(3, '0'), address: 'Test address, ' + city, test: true });
      people.forEach(([rel, nm, g, dob, status, mem, extra], i) => {
        const a = ages(dob), id = `${hid}p${i + 1}`;
        const [hh, rel2] = REGROUP[id] || [hid, rel], pn = OWN_PARENTS[id] || (['Son', 'Daughter', 'Grandson', 'Granddaughter'].includes(rel) ? PARENTS[hh === hid ? hid : hh] : null) || ['', ''];
        P.push({ id, grp: hid, householdId: hh, ownerUid: OWNER, fullName: nm, relation: rel2, gender: g, dob, fatherHusbandName: pn[0] || 'Not recorded', motherName: pn[1] || 'Not recorded', idType: a < 18 ? 'B-Form' : 'CNIC', idNumber: `00000-${String(1000000 + i * 7919 + +hid.slice(1) * 131).slice(0, 7)}-${i % 9 + 1}`,
          maritalStatus: rel === 'Spouse' || rel === 'Head' || rel === 'Daughter-in-law' ? 'Married' : (rel === 'Father' || rel === 'Mother') ? (extra?.deathDate ? 'Married' : 'Married') : 'Single', status: a < 18 && status === 'student' ? 'student' : status, verified: true,
          isMember: !!mem, ...(mem ? { memberSince: i === 0 && hid === 't1' ? '2026-01-01' : (hid === 't8' ? '2026-03-01' : '2026-01-01') } : {}), registeredOn: '2026-01-01', test: true, ...(extra || {}) });
      });
    }
    return { H, P };
  }

  /* ---------- the ledger for 2026 ---------- */
  function ledger(c, P) {
    const E = [], mem = P.filter(p => p.isMember), M = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const e = (id, date, type, amount, x = {}) => E.push({ id: 'test-' + id, date, type, amount: Math.round(amount), test: true, ...x });
    for (const p of mem) {
      const since = p.memberSince || '2026-01-01';
      e('reg-' + p.id, since.slice(0, 8) + '03', 'registration', L.regFeeFor(c, p) || 0, { personId: p.id, account: 'jazzcash' });
      const stopAfter = p.deathDate ? p.deathDate.slice(5, 7) : '12';
      const missing = p.id === 't3p6' ? ['08', '09', '10', '11', '12'] : p.grp === 't6' ? ['11', '12'] : p.grp === 't7' && p.relation === 'Son' ? ['12'] : [];
      for (const m of M) {
        const ym = '2026-' + m; if (ym < since.slice(0, 7) || m > stopAfter || missing.includes(m)) continue;
        const late = p.grp === 't2' && ['03', '08'].includes(m);
        e(`m-${p.id}-${m}`, `${ym}-${late ? '24' : String(3 + (+p.id.slice(-1) % 6)).padStart(2, '0')}`, 'monthly', L.rateFor(c, p, ym) || 0, { personId: p.id, forMonths: [ym], account: ['jazzcash', 'easypaisa', 'bank', 'cash'][+p.id.slice(-1) % 4] });
        if (p.grp === 't4' || p.grp === 't5') e(`fee-${p.id}-${m}`, `${ym}-${String(3 + (+p.id.slice(-1) % 6)).padStart(2, '0')}`, 'txFeeIn', 35, { account: 'jazzcash', note: 'Transaction fee (JazzCash), paid by the member' });
      }
    }
    // Trustees and Advisors (by name only: test people have no sign-in)
    [['t1p1', 'Tariq Mahmood Malik'], ['t3p1', 'Asif Chaudhry'], ['t4p1', 'Nadeem Siddiqui'], ['t5p1', 'Khalid Awan']].forEach(([id, n], i) => e('tf-' + id, `2026-01-${String(10 + i).padStart(2, '0')}`, 'founderFee', 100000, { donorName: n, account: 'bank' }));
    e('vf-t2p1', '2026-02-15', 'votingFee', 200000, { donorName: 'Imran Qureshi', account: 'bank' });
    e('vf-t6p1', '2026-05-20', 'votingFee', 200000, { donorName: 'Rizwan Butt', account: 'bank' });
    [['2026-02-02', 'Waqas Awan', 25000], ['2026-03-23', 'Omer Javed', 15000], ['2026-04-10', 'Farah Imran', 10000], ['2026-06-17', 'Kashif Chaudhry', 20000], ['2026-09-01', 'Sajjad Hashmi', 30000], ['2026-11-28', 'Aliya Butt', 12000]].forEach(([d, n, a], i) => e('don-' + i, d, 'donation', a, { donorName: n, account: 'easypaisa' }));
    e('end-1', '2026-03-01', 'endowment', 150000, { donorName: 'Nadeem Siddiqui', account: 'bank' });
    e('pd-1', '2026-07-20', 'persDonate', 3000, { personId: 't3p6', note: 'From my savings to the common fund' });
    // help paid on cases (the cases are made below)
    e('help-marr', '2026-04-08', 'help', 150000, { personId: 't4p3', occasion: 'marriage', requestId: 'test-rq-marr', account: 'bank', note: 'Marriage of Fahad Nadeem' });
    e('pw-marr', '2026-04-08', 'persWithdraw', 3000, { personId: 't4p3', occasion: 'marriage', requestId: 'test-rq-marr', account: 'bank', note: 'Own savings for the marriage' });
    // family qarz-e-hasna: Rs 5,000 from her son Tariq's savings for Zubaida's operation; Rs 2,000 repaid so far
    e('med-fam', '2026-07-12', 'persWithdraw', 5000, { personId: 't1p1', occasion: 'medical', requestId: 'test-rq-med', forPersonId: 't1p7', forPersonName: 'Zubaida Begum', famLoan: true, account: 'jazzcash', note: 'Request: for Zubaida Begum' });
    e('med-rep1', '2026-10-01', 'famRepayIn', 2000, { personId: 't1p1', forPersonId: 't1p7', forPersonName: 'Zubaida Begum', requestId: 'test-rq-med', account: 'cash', note: 'Family qarz repaid by Zubaida Begum' });
    e('help-med', '2026-07-12', 'help', 80000, { personId: 't1p7', occasion: 'medical', requestId: 'test-rq-med', account: 'jazzcash', note: 'Knee operation of Zubaida Begum' });
    e('help-death', '2026-10-05', 'help', 75000, { personId: 't1p6', occasion: 'death', requestId: 'test-rq-death', account: 'cash', note: 'Funeral of Muhammad Aslam Malik (emergency release)' });
    e('bc-1', '2026-04-08', 'bankCharge', 150, { category: 'bank', account: 'bank', note: 'Transfer charge' });
    for (const m of ['03', '06', '09', '12']) e('bc-cash-' + m, `2026-${m}-28`, 'bankCharge', 35, { category: 'bank', account: 'jazzcash', note: 'Cash withdrawal charge' });
    e('exp-1', '2026-02-20', 'expense', 4500, { category: 'other', account: 'cash', recipient: 'Print shop', note: 'Printing the fund rules booklet', manual: true });
    e('exp-2', '2026-12-05', 'expense', 6000, { category: 'other', account: 'cash', recipient: 'Family meeting', note: 'Tea and food at the yearly meeting', manual: true });
    // a refund of a payment made twice
    e('dup', '2026-05-06', 'donation', 5000, { donorName: 'Mehwish Rizwan', account: 'jazzcash', note: 'Paid twice by mistake' });
    // qarz-e-hasna and a scholarship
    e('loan', '2026-03-15', 'loanOut', 50000, { personId: 't5p3', programId: 'test-pg-loan', account: 'bank', note: 'Qarz-e-hasna for the shop' });
    for (let i = 0; i < 8; i++) e('lr-' + i, `2026-${String(5 + i).padStart(2, '0')}-10`, 'loanRepay', 5000, { personId: 't5p3', programId: 'test-pg-loan', account: 'jazzcash' });
    e('sch', '2026-09-05', 'scholarship', 30000, { personId: 't3p4', programId: 'test-pg-sch', account: 'bank', note: 'University fees, first semester' });
    // a special fund (school fees) with gifts and a payout
    [['2026-08-01', 'Tariq Mahmood Malik', 10000], ['2026-08-03', 'Imran Qureshi', 15000], ['2026-08-05', 'Aliya Butt', 5000]].forEach(([d, n, a], i) => e('pool-' + i, d, 'poolDonation', a, { donorName: n, fundId: 'test-fund-edu', account: 'easypaisa' }));
    e('pool-out', '2026-08-20', 'poolPayout', 28000, { fundId: 'test-fund-edu', account: 'bank', note: 'School fees of Haris and Zara Rizwan' });
    // inheritance of the late Muhammad Aslam Malik: his personal fund to his wife (1/8) and his son (7/8)
    return E;
  }
  const commonOf = (c, E) => E.filter(x => !x.fundId).reduce((a, x) => { const s = x.type === 'refund' && x.mirror ? x.mirror : L.split(c, x.type, x.amount); return a + (s.reserve || 0) + (s.pool || 0); }, 0);

  async function load() {
    if (!superAdmin()) return;
    const c0 = ctx.cfg(), c = L.cfgOf({ ...(S.cfgRaw || {}), startDate: '2026-01-01', helpFrom: '2026-01-01', invoiceStart: '2026-01' });
    const { H, P } = build(c);
    const E = ledger(c, P);
    // the Chairman's own made-up 2026 record (on his own family record if he has one)
    const me = S.persons.find(p => p.userUid === uid());
    if (me) { for (const m of ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']) E.push({ id: `test-ch-${m}`, date: `2026-${m}-05`, type: 'monthly', amount: L.rateFor(c, me, '2026-' + m) || 1000, personId: me.id, forMonths: ['2026-' + m], account: 'bank', test: true });
      E.push({ id: 'test-ch-pw', date: '2026-06-10', type: 'persWithdraw', amount: 15000, personId: me.id, occasion: 'medical', requestId: 'test-rq-chair', account: 'bank', note: 'Medical bill (own savings)', test: true }); }
    // bring the common fund to Rs 24 lakh at the end of 2026
    const have = (() => { try { return L.fundState(c, S.entries.filter(x => !x.test)).total || 0; } catch (e) { return 0; } })(), gap = 2400000 - have - commonOf(c, E) + 5000;   // + the Rs 5,000 refund of a double payment, recorded just below
    if (gap > 0) E.push({ id: 'test-don-top', date: '2026-12-15', type: 'donation', amount: gap, donorName: 'Family well-wishers (yearly appeal)', account: 'bank', test: true });
    const total = E.length + H.length + P.length;
    let done = 0; const step = () => { done++; const el = $('#tdProg'); if (el) el.textContent = `${done} / ${total}`; };
    await dbApi.set('config', 'testMode', { on: true, by: uid(), at: now(), before: { startDate: c0.startDate || '', helpFrom: S.cfgRaw?.helpFrom || '', invoiceStart: S.cfgRaw?.invoiceStart ?? '2027-01', openingBalances: S.cfgRaw?.openingBalances || {} } });
    await dbApi.update('config', 'main', { startDate: '2026-01-01', helpFrom: '2026-01-01', invoiceStart: '2026-01' });
    for (const h of H) { const { id, ...d } = h; await dbApi.set('households', id, d); step(); }
    for (const p of P) { const { id, grp: _g, ...d } = p; await dbApi.set('persons', id, d); step(); }
    // account transfers: Saad (18) was released by the Chairman and linked to his own login; Ayesha (17) asks too but cannot be separated before 18
    await dbApi.update('persons', 't4p5', { released: { at: new Date('2026-09-01').getTime(), by: uid() }, userUid: 'test-user-saad', dependent: false, linkedAt: new Date('2026-09-02').getTime() });
    await dbApi.set('linkRequests', 'test-lr-saad', { uid: 'test-user-saad', name: 'Saad Nadeem', kind: 'self', who: 'Saad Nadeem', idNo: '', note: 'I turned 18 in August.', status: 'done', at: ts('2026-08-25'), decidedAt: ts('2026-09-02'), decidedBy: uid(), test: true });
    // a hardship pause: Omer lost his job, so the Chairman paused his notices and score cuts for 3 months
    await dbApi.update('persons', 't7p3', { hardship: { until: '2027-03-15', months: 3, reason: 'Lost his job in November 2026.', by: uid(), at: new Date('2026-12-15').getTime() } });
    await dbApi.update('persons', 't6p1', { userUid: 'test-user-rizwan' });
    await dbApi.update('persons', 't6p6', { userUid: 'test-user-kausar', dependent: false, released: { at: new Date('2026-12-10').getTime(), by: uid() } });
    await dbApi.set('linkRequests', 'test-lr-kausar', { uid: 'test-user-rizwan', name: 'Rizwan Butt', kind: 'mother', who: 'Kausar Parveen', personId: 't6p6', idNo: '', note: 'My mother cannot use the phone any more. Please add her to my account.', status: 'pending', at: ts('2026-12-12'), test: true });
    // a grown-up son allowed a share from his own fund for his father's treatment (the grandchildren are never asked)
    await dbApi.update('persons', 't8p1', { userUid: 'test-user-sajjad' });
    await dbApi.set('famConsents', 'test-rq-open3_t8p1', { rid: 'test-rq-open3', pid: 't8p1', uid: 'test-user-sajjad', childName: 'Sajjad Hashmi', parentName: 'Ghulam Rasool Hashmi', occasion: 'medical', amount: 10000, status: 'ok', at: ts('2026-12-19'), answeredAt: ts('2026-12-19'), test: true });
    // the yearly audit of 2026: one Trustee has checked and confirmed, the second is still to check
    await dbApi.set('audits', '2026', { year: 2026, confirms: [{ uid: 'test-user-asif', name: 'Asif Chaudhry', note: 'Ledger and bank statements match.', at: new Date('2026-12-20').getTime() }], status: 'open', updatedAt: ts('2026-12-20'), test: true });
    await dbApi.set('linkRequests', 'test-lr-ayesha', { uid: 'test-user-ayesha', name: 'Ayesha Imran', kind: 'self', who: 'Ayesha Imran', idNo: '', note: 'I want my own account.', status: 'pending', at: ts('2026-12-15'), test: true });
    for (const x of E) { await addEntry(x); step(); }
    // refund of the double payment, and the inheritance
    await addEntry({ id: 'test-ref-dup', date: '2026-05-09', type: 'refund', amount: 5000, refundOf: 'test-dup', donorName: 'Mehwish Rizwan', account: 'jazzcash', note: 'Refund: paid twice by mistake', test: true, mirror: (s => ({ reserve: -(s.reserve || 0), pool: -(s.pool || 0), personal: -(s.personal || 0), common: -((s.reserve || 0) + (s.pool || 0)) }))(L.split(c, 'donation', 5000)) });
    const bal = Math.round(E.filter(x => x.personId === 't1p6').reduce((a, x) => a + (L.split(c, x.type, x.amount).personal || 0), 0));
    if (bal > 0) { const w = Math.floor(bal / 8), s = bal - w, code = 'INH-T1P6-20261020';
      await addEntry({ id: 'test-inh-1-o', date: '2026-11-05', type: 'inheritOut', amount: w, personId: 't1p6', forPersonId: 't1p7', forPersonName: 'Zubaida Begum', receiptNo: code, note: `Inheritance ${code}: to Zubaida Begum`, test: true });
      await addEntry({ id: 'test-inh-1-i', date: '2026-11-05', type: 'inheritIn', amount: w, personId: 't1p7', forPersonId: 't1p6', forPersonName: 'Muhammad Aslam Malik', receiptNo: code, note: `Inheritance from the late Muhammad Aslam Malik (${code})`, test: true });
      await addEntry({ id: 'test-inh-2-o', date: '2026-11-05', type: 'inheritOut', amount: s, personId: 't1p6', forPersonId: 't1p1', forPersonName: 'Tariq Mahmood Malik', receiptNo: code, note: `Inheritance ${code}: to Tariq Mahmood Malik`, test: true });
      await addEntry({ id: 'test-inh-2-i', date: '2026-11-05', type: 'inheritIn', amount: s, personId: 't1p1', forPersonId: 't1p6', forPersonName: 'Muhammad Aslam Malik', receiptNo: code, note: `Inheritance from the late Muhammad Aslam Malik (${code})`, test: true });
      await dbApi.set('deathCases', 't1p6', { personId: 't1p6', name: 'Muhammad Aslam Malik', deathDate: '2026-10-05', status: 'done', test: true, total: bal, heirs: 2, heirUids: [], confirmedBy: ['Asif Chaudhry', 'Nadeem Siddiqui'], receiptNo: code, publishedAt: ts('2026-10-20'), objUntil: new Date('2026-11-19').getTime(), doneAt: ts('2026-11-20'),
        shares: [{ name: 'Zubaida Begum', rel: 'Wife', personId: 't1p7', uid: '', how: 'move', amount: w, fr: '1/8' }, { name: 'Tariq Mahmood Malik', rel: 'Son', personId: 't1p1', uid: '', how: 'move', amount: s, fr: '7/8' }], by: uid(), at: ts('2026-10-06') }); }
    // cases: decided ones from the year, and open ones at different desks for the testers
    const R = (id, x) => dbApi.set('requests', id, { uid: OWNER, payout: { method: 'bank' }, personalAmount: 0, covered: 0, test: true, updatedAt: now(), ...x });
    await R('test-rq-marr', { personId: 't4p3', personName: 'Fahad Nadeem', householdId: hhOf('t4p3'), occasion: 'marriage', amountNeeded: 250000, details: 'Marriage on 18 April 2026. Hall and dowry.', eventDate: '2026-04-18', status: 'paid', approvedAmount: 153000, plan: { own: 3000, family: [], common: 150000, total: 153000 }, verify: { status: 'ok', note: '', amount: 250000, by: [], at: ts('2026-02-20') }, createdAt: ts('2026-02-10'), decidedAt: ts('2026-04-08') });
    await R('test-rq-med', { personId: 't1p7', personName: 'Zubaida Begum', householdId: hhOf('t1p7'), occasion: 'medical', medType: 'operation', urgency: 'op', eventDate: '2026-07-15', amountNeeded: 120000, details: 'Knee replacement at a private hospital in Lahore.', status: 'paid', approvedAmount: 85000, plan: { own: 0, family: [{ personId: 't1p1', amount: 5000 }], common: 80000, total: 85000 }, verify: { status: 'ok', note: '', amount: 120000, by: [], at: ts('2026-07-02') }, createdAt: ts('2026-06-28'), decidedAt: ts('2026-07-12') , famLoans: [{ lender: 't1p1', lenderName: 'Tariq Mahmood Malik', amount: 5000 }]});
    await R('test-rq-death', { personId: 't1p6', personName: 'Muhammad Aslam Malik', householdId: hhOf('t1p6'), occasion: 'death', amountNeeded: 75000, details: 'Funeral and burial.', status: 'paid', approvedAmount: 75000, plan: { own: 0, family: [], common: 75000, total: 75000 }, verify: { status: 'ok', note: '', amount: 75000, by: [], at: ts('2026-10-05') }, createdAt: ts('2026-10-05'), decidedAt: ts('2026-10-05') });
    await R('test-rq-decl', { personId: 't7p3', personName: 'Omer Javed', householdId: 't7', occasion: 'other', amountNeeded: 60000, details: 'A new motorbike for work.', status: 'rejected', adminNote: 'Not covered by the fund rules.', verify: { status: 'ok', note: '', amount: 60000, by: [], at: ts('2026-09-12') }, createdAt: ts('2026-09-08'), decidedAt: ts('2026-09-20') });
    if (me) await R('test-rq-chair', { uid: uid(), personId: me.id, personName: me.fullName, householdId: me.householdId, occasion: 'medical', medType: 'treatment', urgency: 'treat', amountNeeded: 15000, details: 'Medical bill (test).', status: 'paid', approvedAmount: 15000, plan: { own: 15000, family: [], common: 0, total: 15000 }, chairOwn: true, verify: { status: 'ok', note: '', amount: 15000, by: [], at: ts('2026-06-06') }, createdAt: ts('2026-06-04'), decidedAt: ts('2026-06-10') });
    const ago = h => ts(new Date(Date.now() - h * 3600e3).toISOString());
    await R('test-rq-open1', { personId: 't2p3', personName: 'Ayesha Imran', householdId: 't2', occasion: 'medical', medType: 'treatment', urgency: 'urgent', amountNeeded: 45000, details: 'Appendix operation, hospital estimate attached.', status: 'pending', createdAt: ago(2) });
    await R('test-rq-open2', { personId: 't4p4', personName: 'Hira Nadeem', householdId: 't4', occasion: 'marriage', eventDate: '2027-04-10', amountNeeded: 300000, details: 'Marriage on 10 April 2027.', status: 'pending', verify: { status: 'ok', note: '', amount: 300000, by: [], at: ago(1) }, createdAt: ago(20) });
    await R('test-rq-open3', { personId: 't8p5', personName: 'Ghulam Rasool Hashmi', householdId: hhOf('t8p5'), occasion: 'medical', medType: 'treatment', urgency: 'treat', amountNeeded: 60000, details: 'Heart medicines and tests for three months.', status: 'pending', verify: { status: 'docs', note: 'Please upload the doctor\'s prescription and the lab bills.', amount: 0, by: [], at: ago(3) }, createdAt: ago(22) });
    // a special fund, programs, polls, family news and chat
    await dbApi.set('specialFunds', 'test-fund-edu', { kind: 'education', title: 'School fees: Haris and Zara Rizwan', purpose: 'Fees for the 2026 school year.', target: 30000, deadline: '2026-08-31', status: 'closed', createdAt: ts('2026-07-25'), test: true });
    await dbApi.set('programs', 'test-pg-loan', { kind: 'loan', personId: 't5p3', personName: 'Waqas Awan', amount: 50000, months: 10, monthly: 5000, purpose: 'Stock for the shop', status: 'active', uid: OWNER, name: 'Waqas Awan', createdAt: ts('2026-03-01'), test: true });
    await dbApi.set('programs', 'test-pg-sch', { kind: 'scholar', personId: 't3p4', personName: 'Mahnoor Asif', amount: 30000, purpose: 'University fees', status: 'paid', uid: OWNER, name: 'Asif Chaudhry', createdAt: ts('2026-08-20'), test: true });
    await dbApi.set('polls', 'test-poll-1', { question: 'Where should the yearly family meeting be held?', options: ['Lahore', 'Islamabad', 'Online'], status: 'closed', createdAt: ts('2026-11-01'), closesOn: '2026-11-20', test: true });
    await dbApi.set('polls', 'test-poll-2', { question: 'Should the fund start a yearly scholarship prize for top students?', options: ['Yes', 'No', 'Need more details'], status: 'open', createdAt: ts('2026-12-18'), closesOn: '2027-01-10', test: true });
    for (const [i, [n, t, d]] of [['Tariq Mahmood Malik', 'Assalam-o-Alaikum sab ko. Meeting ki date 21 December rakh lein?', '2026-12-12T10:00'], ['Imran Qureshi', 'Ji theek hai, hum Karachi se aa jayenge.', '2026-12-12T10:15'], ['Aliya Butt', 'Mubarak ho Fahad bhai ko shadi ki salgirah ki!', '2026-12-14T19:00']].entries())
      await dbApi.set('chat', 'test-chat-' + i, { uid: 'test-' + i, name: n, kind: 'text', text: t, createdAt: ts(d), expireAt: dbApi.expireIn ? dbApi.expireIn(7) : Date.now() + 7 * 864e5, test: true }).catch(() => {});
    toast('Test data loaded.'); closeDialog(); render();
  }

  /* ---------- give every signed-in person some test money ---------- */
  let gave = false;
  api.afterData = () => {
    if (!superAdmin() || !testOn() || gave || !S.users?.length) return; gave = true;
    setTimeout(async () => { try {
      for (const u of S.users.filter(u => u.status === 'approved')) {
        const p = S.persons.find(x => x.userUid === u.uid); if (!p) continue;
        const id = 'test-open-' + p.id; if (S.entries.some(e => e.id === id)) continue;
        await addEntry({ id, date: L.todayISO(), type: 'opening', amount: 25000, personId: p.id, note: 'Test money (removed when the test data is cleared)', test: true });
        // the made-up money is said to be held in cash, so the books still balance (put back on clear)
        const ob = { ...(S.cfgRaw?.openingBalances || {}) }; ob.cash = (+ob.cash || 0) + 25000; await dbApi.update('config', 'main', { openingBalances: ob }); if (S.cfgRaw) S.cfgRaw.openingBalances = ob;
      }
    } catch (e) { console.error(e); } finally { setTimeout(() => { gave = false; }, 60000); } }, 5000);
  };

  /* ---------- clear: once only ---------- */
  // everything here is activity; it is removed whole. users, usernames, config and system stay; households and persons
  // stay unless they are test records.
  const ACTIVITY = ['entries', 'requests', 'payments', 'polls', 'chat', 'chatMeta', 'dms', 'quizAnswers', 'notifications', 'deathCases', 'deathCertFiles', 'deathConfirms', 'deathObjections', 'specialFunds', 'programs', 'expenseRequests', 'claimFiles', 'expenseFiles', 'payoutFiles', 'caseDocs', 'proposals', 'meetings', 'board', 'appeals', 'objections', 'emergencies', 'kafalat', 'linkRequests', 'famConsents', 'notices', 'audits', 'reconciliations', 'closings', 'transfers', 'qurbani', 'councilInfo', 'snapshots', 'counters'];
  const SUBS = { requests: ['votes', 'remarks', 'desk', 'docs'], polls: ['votes'], dms: ['msgs'], specialFunds: ['gifts', 'pay'], proposals: ['votes'], meetings: ['aud'], snapshots: ['parts'] };
  async function counts() {
    const out = {}; for (const k of ['entries', 'requests', 'payments']) { try { out[k] = (await dbApi.all(k)).length; } catch (e) { out[k] = 0; } }
    out.real = (S.entries || []).filter(e => !e.test && !e.cancelled).length; out.realPay = (S.payments || []).filter(p => !p.test).length; return out;
  }
  ACT.testData = async () => {
    if (!superAdmin()) return;
    if (S.launch?.cleared) return toast('The test data was already cleared. This can be done only once.');
    const n = await counts();
    openDialog(`<div class="dh"><h3>🧪 Test data</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${testOn() ? '' : `<p class="sm" style="margin:0">Load 8 made-up families (47 people) with a full 2026 record: payments, cases, a death case, a loan, a scholarship, a special fund, polls and chat. The common fund comes to Rs 24 lakh. A TEST strip shows on every screen while it is loaded.</p>
      <button class="pri" data-act="testLoad">Load the test data</button><p class="xs mute keep" id="tdProg"></p><hr>`}
      <h4 style="margin:0">Clear the test data (once only)</h4>
      <p class="sm" style="margin:0">Removes the test families and <b>all</b> activity: ${num(n.entries)} ledger entries, ${num(n.requests)} cases, ${num(n.payments)} payments, polls, chat, quiz and notifications, also what real people did while testing. Everyone's sign-in and account stay, and so do real family records.</p>
      ${n.real ? `<div class="banner bad" style="margin:0"><b>${num(n.real)} ledger entries and ${num(n.realPay)} payments are not test records.</b> If real money is already recorded, do not clear: it would be removed too.</div>` : ''}
      <p class="sm keep" style="margin:0">A backup file is saved on this device first. Then type <b>RESET</b> to confirm. After that this button is gone for good.</p>
      ${field('tdR', 'Type RESET', ctx.inp('tdR', '', 'autocomplete="off"'))}
      <p class="err" id="tdE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="danger" data-act="testClear">Back up and clear</button></div>`);
  };
  const field = ctx.field;
  ACT.testLoad = async t => { if (testOn()) return toast('Test data is already loaded.'); t.disabled = true; try { await load(); } catch (e) { toast(friendly(e)); t.disabled = false; } };
  ACT.testClear = async t => {
    if (!superAdmin() || S.launch?.cleared) return; const err = $('#tdE');
    if (($('#tdR').value || '').trim() !== 'RESET') return err.textContent = 'Type RESET in capital letters to confirm.';
    t.disabled = true; S.clearing = true;
    try {
      // 1. backup first
      const dump = {}; for (const k of [...ACTIVITY, 'households', 'persons', 'users', 'config']) { try { dump[k] = await dbApi.all(k); } catch (e) {} }
      ctx.download(`family-fund-before-clear-${L.todayISO()}.json`, JSON.stringify(dump), 'application/json');
      // 2. remove (the TEST money job stops first)
      await dbApi.set('config', 'testMode', { on: false, clearing: true, before: S.testMode?.before || {} });
      let n = 0; err.textContent = 'Clearing…';
      for (const k of ACTIVITY) { let rows = []; try { rows = await dbApi.all(k); } catch (e) { continue; }
        for (const r of rows) { for (const s of SUBS[k] || []) { try { for (const x of await dbApi.all(`${k}/${r.id}/${s}`)) await dbApi.remove(`${k}/${r.id}/${s}`, x.id); } catch (e) {} } try { await dbApi.remove(k, r.id); n++; } catch (e) {} if (n % 25 === 0) err.textContent = `Clearing… ${n}`; } }
      for (const k of ['persons', 'households']) for (const r of (await dbApi.all(k)).filter(x => x.test)) { try { await dbApi.remove(k, r.id); n++; } catch (e) {} }
      // 3. back to the launch settings, and lock the button for good
      const before = (await dbApi.get('config', 'testMode').catch(() => null))?.before || {};
      const obNow = S.cfgRaw?.openingBalances || {}, obBefore = before.openingBalances || {}, ob = {}; for (const k of new Set([...Object.keys(obNow), ...Object.keys(obBefore)])) ob[k] = +obBefore[k] || 0;
      await dbApi.update('config', 'main', { startDate: before.startDate || '2027-01-01', helpFrom: before.helpFrom || '', invoiceStart: before.invoiceStart || '2027-01', openingBalances: ob });
      await dbApi.set('config', 'testMode', { on: false, clearedAt: now() });
      await dbApi.set('system', 'launch', { cleared: true, by: uid(), at: now(), removed: n });
      S.clearing = false; closeDialog(); toast(`Cleared. ${n} records removed. The app is ready for the real start.`); render();
    } catch (e) { S.clearing = false; err.textContent = friendly(e); t.disabled = false; }
  };

  /* ---------- the TEST strip on every screen ---------- */
  api.afterRender = () => {
    let b = document.getElementById('testStrip');
    if (testOn()) { if (!b) { b = document.createElement('div'); b.id = 'testStrip'; b.className = 'teststrip'; b.setAttribute('role', 'status'); document.body.prepend(b); } b.textContent = 'TEST: made-up data for trying the app. Do not send real money.'; document.body.classList.add('testing'); }
    else if (b) { b.remove(); document.body.classList.remove('testing'); }
  };
  return api;
}
