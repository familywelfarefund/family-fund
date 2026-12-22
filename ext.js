// Features added on top of the core app: payments with verification, monthly dues, alerts,
// polls, special pool funds, group chat and the numbers the Chairman app publishes for members.
export function install(ctx) {
  const { L, S, VIEWS, AFTER, PATCH, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, toast, friendly, busy, today, openDialog, closeDialog,
    cfg, uid, isAdmin, canVote, canSeeFund, roleLabel, userById, userName, personById, hhById, fundPersons, allEntries, fund, addEntry, personalOf, entryRow, render, schedule } = ctx;
  const api = {};
  const dayMs = 864e5;
  const ts = d => (d?.toDate ? d.toDate().getTime() : d?.seconds ? d.seconds * 1000 : 0);
  const fmtTime = d => L.fmtDT(d);   // date + 24-hour time + zone, e.g. 21 Dec 2026, 17:33 PKT
  const ownerOf = p => (p.userUid && L.isAdultNow(p) && !p.dependent ? p.userUid : (hhById(p.householdId)?.ownerUid || p.ownerUid || ''));
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  const METHOD = L.PAY_METHODS;

  /* ---------- images ---------- */
  async function compressImage(file, maxDim, maxChars) {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) {
      bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    }
    let w = bmp.width, h = bmp.height, scale = Math.min(1, maxDim / Math.max(w, h));
    for (let round = 0; round < 4; round++) {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      for (let q = 0.7; q >= 0.35; q -= 0.1) { const url = cv.toDataURL('image/jpeg', q); if (url.length <= maxChars) return url; }
      scale *= 0.75;
    }
    throw new Error('image-too-big');
  }
  const blobToUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });

  /* ---------- notifications ---------- */
  api.notify = async (to, title, body, kind = 'info', id) => {
    try { await dbApi.set('notifications', id || newId('notifications'), { to, title, body, kind, createdAt: now(), by: uid() }); } catch (e) { console.error(e); }
  };
  const notesAll = () => (isAdmin() ? S.notes : [...S.notes, ...S.notesAll]).slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
  const seenKey = () => 'alertsSeen:' + uid();
  const seenAt = () => { try { return +localStorage.getItem(seenKey()) || 0; } catch (e) { return 0; } };
  function computedAlerts() {
    const c = cfg(), d = new Date(), cur = L.ymOf(d), out = [];
    for (const p of fundPersons()) {
      if (!p.isMember) continue;
      const dd = L.personDues(c, p, allEntries(), d);
      if (dd.overdue.length) out.push({ kind: 'overdue', title: `Overdue: ${p.fullName}`, body: `${dd.overdue.length} month(s) unpaid, ${rs(dd.overdueAmt)}. Please pay under Pay › Monthly contribution.` });
      else if (dd.pendingNow.length) out.push({ kind: 'due', title: `Due this month: ${p.fullName}`, body: `${L.fmtMonth(cur)}: ${rs(dd.pendingNow[0].rate)}. Please pay by the ${c.dueDay}th.` });
    }
    return out;
  }
  api.alertCount = () => computedAlerts().length + notesAll().filter(n => ts(n.createdAt) > seenAt() && n.by !== uid()).length;

  VIEWS.alerts = () => {
    const comp = computedAlerts(), notes = notesAll(), seen = seenAt();
    return `<div class="head"><h2>Alerts</h2>${isAdmin() ? '<button class="pri" data-act="newAnnounce">+ Send a message to everyone</button>' : ''}</div>
    ${comp.map(a => `<div class="banner" style="${a.kind === 'overdue' ? 'background:var(--badbg)' : ''}"><b>${esc(a.title)}</b><br>${esc(a.body)} <a href="#pay">Pay now</a></div>`).join('')}
    <div class="card">${notes.map(n => `<div class="li"><div class="t"><b>${esc(n.title)}</b>${ts(n.createdAt) > seen && n.by !== uid() ? '<span class="tag acc">New</span>' : ''}${isAdmin() ? `<span class="tag">to ${n.to === 'all' ? 'everyone' : esc(userName(n.to) || n.to)}</span>` : ''}<div class="sm">${esc(n.body)}</div><div class="mute xs">${esc(fmtTime(n.createdAt))}</div></div></div>`).join('') || '<p class="mute">No messages yet. Reminders arrive on the 1st of every month and again after the due date.</p>'}</div>
    <p class="mute xs">Alerts appear here and on the red number in the menu when you open the app. Messages to the phone while the app is closed need a paid Firebase plan (see README).</p>`;
  };
  AFTER.alerts = () => { try { localStorage.setItem(seenKey(), String(Date.now())); } catch (e) {} };
  ACT.newAnnounce = () => openDialog(`<form data-form="announce" class="dlg" style="padding:0"><div class="dh"><h3>Message to everyone</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    ${field('anT', 'Title', inp('anT', '', 'required'))}${field('anB', 'Message', '<textarea id="anB" required></textarea>')}<p class="err" id="anE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send</button></div></form>`);
  FORM.announce = async () => { const t = $('#anT').value.trim(), b = $('#anB').value.trim(); if (!t || !b) return $('#anE').textContent = 'Write the title and the message.'; await api.notify('all', t, b, 'info'); closeDialog(); toast('Sent to everyone.'); };

  /* ---------- admin background jobs: reminders, published numbers, fund transfer at 18 ---------- */
  const autoDone = new Set(); let lastSig = '', timer = 0;
  // v9.5: a notice already in the Chairman's list is not looked up again (each look-up is a read)
  const noteKnown = id => isAdmin() && (S.notes || []).some(n => n.id === id);
  async function autoNotify() {
    const c = cfg(), d = new Date(), cur = L.ymOf(d), day = d.getDate();
    const once = async (id, to, title, body, kind) => { if (autoDone.has(id)) return; autoDone.add(id); if (noteKnown(id)) return; if (!(await dbApi.get('notifications', id))) await api.notify(to, title, body, kind, id); };
    if (/^\d{4}-\d{2}$/.test(c.invoiceStart || '') && cur < c.invoiceStart) return;   // v9.3: nothing is due before the launch month
    await once(`m1-${cur}`, 'all', `Monthly contribution for ${L.fmtMonth(cur)}`, `Dues for ${L.fmtMonth(cur)} must be paid by the ${c.dueDay}th. Pay under Pay › Monthly contribution and attach your receipt.`, 'due');
    // v9.3: a reminder three days before the due date to everyone whose share for this month is not paid yet
    if (day < c.dueDay && day >= c.dueDay - 3) {
      const soon = new Map();
      for (const p of S.persons) {
        if (!p.isMember || p.deathDate) continue;
        const dd = L.personDues(c, p, S.entries, d); if (!dd.unpaid.length) continue;
        const o = ownerOf(p); if (!o) continue;
        (soon.get(o) || soon.set(o, []).get(o)).push(`${p.fullName}: ${rs(dd.unpaidAmt)}`);
      }
      for (const [o, lines] of soon) await once(`soon-${cur}-${o}`, o, `Reminder: your monthly share is due on the ${c.dueDay}th`, `${lines.join('; ')}. ${c.dueDay - day} day(s) left. Pay under Pay › Monthly contribution and attach the receipt picture.`, 'due');
    }
    if (day >= c.dueDay) {
      const byOwner = new Map();
      for (const p of S.persons) {
        if (!p.isMember || p.deathDate) continue;
        const dd = L.personDues(c, p, S.entries, d); if (!dd.unpaid.length) continue;
        const o = ownerOf(p); if (!o) continue;
        (byOwner.get(o) || byOwner.set(o, []).get(o)).push(`${p.fullName}: ${dd.unpaid.length} month(s), ${rs(dd.unpaidAmt)}`);
      }
      for (const [o, lines] of byOwner) await once(`rem-${cur}-${o}`, o, day === c.dueDay ? 'Dues are payable today' : 'Overdue dues', `${lines.join('; ')}. Please pay under Pay › Monthly contribution.`, 'overdue');
    }
  }
  const donorOf = en => en.donorName || userName(en.uid) || en.personName || 'A member';
  const bigDonations = () => { const min = cfg().bigDonation; return S.entries.filter(x => x.type === 'donation' && !x.cancelled && x.amount >= min).sort((a, b) => (a.date < b.date ? 1 : -1)); };
  async function announceDonations() {
    const cut = new Date(Date.now() - 30 * dayMs).toISOString().slice(0, 10);
    for (const x of bigDonations().filter(x => x.date >= cut)) {
      const id = 'don-' + x.id; if (autoDone.has(id)) continue; autoDone.add(id);
      if (noteKnown(id)) continue; if (!(await dbApi.get('notifications', id))) await api.notify('all', 'Donation to the common fund', `${donorOf(x)} donated ${rs(x.amount)} to the common fund on ${fdate(x.date)}. JazakAllah!`, 'donation', id);
    }
  }
  async function syncPublic() {
    const c = cfg(), d = new Date(), st = L.fundState(c, S.entries, d);
    const defs = L.defaulterList(c, S.persons, S.entries, d);
    const fundDoc = { common: Math.round(st.total), reserve: Math.round(st.reserve), pool: Math.round(st.pool), budget: Math.round(st.budget), helped: st.helped, helpCount: st.helpCount, members: S.persons.filter(p => p.isMember && !p.deathDate).length, founders: S.users.filter(u => u.founder).length, Y: st.Y };
    const funds = S.funds.map(f => ({ id: f.id, ...L.specialBalance(S.entries, f.id) }));
    const ops = [];
    const put = (id, data) => { const sig = hash(JSON.stringify(data)); if ((S[{ defaulters: 'pubDef', fund: 'pubFund', funds: 'pubFunds', donors: 'pubDonors' }[id]] || {}).sig !== sig) ops.push({ op: 'set', coll: 'publicInfo', id, data: { ...data, sig, updatedAt: now() } }); };
    put('defaulters', { list: defs, month: L.ymOf(d) }); put('donors', { min: c.bigDonation, list: bigDonations().slice(0, 40).map(x => ({ name: donorOf(x), amount: x.amount, date: x.date })) }); put('fund', fundDoc); put('funds', { list: funds });
    if (ops.length) await dbApi.batch(ops);
  }
  async function autoTransfer() {   // fund records follow the person's current manager: own account at 18+, the household for a child or a dependent elder
    const ops = [];
    for (const p of S.persons) {
      const want = ownerOf(p); if (!want) continue;
      for (const e of S.entries) if (e.personId === p.id && e.benefUid !== want && !autoDone.has('t-' + e.id + want)) { autoDone.add('t-' + e.id + want); ops.push({ op: 'update', coll: 'entries', id: e.id, data: { benefUid: want } }); }
    }
    if (ops.length) { await dbApi.batch(ops); toast(`${ops.length} fund record(s) moved to the person who manages them now.`); }
  }
  const baseAfterX = () => { try { closeRaises(); } catch (e) {} };
  api.afterData = () => {
    baseAfterX();
    if (!isAdmin() || !S.cfgRaw) return;
    clearTimeout(timer);
    timer = setTimeout(async () => { try { await autoNotify(); await announceDonations(); await autoTransfer(); await syncPublic(); } catch (e) { console.error(e); } }, 3000);
  };
  api.watchVotes = () => {
    if (!(isAdmin() || canVote())) return;
    for (const p of S.polls.slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt)).slice(0, 30)) {
      if (S.voteUnsub[p.id]) continue;
      S.voteUnsub[p.id] = dbApi.listenSub('polls', p.id, 'votes', d => { S.votes[p.id] = d; schedule(); }, e => console.error(e));
    }
  };

  /* ---------- member home ---------- */
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
  function fundsCards() {
    const list = S.funds.filter(f => f.status === 'collecting' && !f.direct);
    return list.map(f => fundCard(f, true)).join('') + raiseHome();
  }
  /* ---------- v9.4 family fund-raising for the rest of a marriage or medical case ----------
     The money goes straight from each person to the account the member wrote in the request (JazzCash, Easypaisa,
     bank or cash): the app only keeps the record of who gave what. It closes when the target is met or its date passes. */
  const MTH = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank: 'Bank account', cash: 'Cash' };
  S.gifts = S.gifts || {}; S.payAcct = S.payAcct || {};
  const watchRaise = f => {
    if (!f?.direct || S.gifts[f.id] !== undefined) return;
    S.gifts[f.id] = [];
    S.dataUnsub.push(dbApi.listenSub('specialFunds', f.id, 'gifts', d => { S.gifts[f.id] = d; (S.giftsOk = S.giftsOk || {})[f.id] = true; schedule(); closeRaises(); redrawRaise(f.id); }, () => {}));
    S.dataUnsub.push(dbApi.listenSub('specialFunds', f.id, 'pay', d => { S.payAcct[f.id] = d.find(x => x.id === 'acct') || null; schedule(); redrawRaise(f.id); }, () => {}));
  };
  const raised = f => (S.gifts[f.id] || []).reduce((a, g) => a + (+g.amount || 0), 0);
  // whether the fund-raising is still running: closed by the Chairman, the target met, or the date passed
  api.raiseState = f => { const got = f.status === 'collecting' ? raised(f) : (+f.raised || raised(f)); const met = f.target > 0 && got >= f.target, over = f.deadline && today() > f.deadline;
    return { got, open: f.status === 'collecting' && !met && !over, met, over }; };
  const ts2 = d => d?.toDate ? d.toDate().getTime() : d?.seconds ? d.seconds * 1000 : d?.__ts || 0;
  function raiseHome() {
    const all = S.funds.filter(f => f.direct); all.forEach(watchRaise);
    const open = all.filter(f => api.raiseState(f).open), done = all.filter(f => !api.raiseState(f).open).sort((a, b) => ts2(b.closedAt || b.createdAt) - ts2(a.closedAt || a.createdAt)).slice(0, 3);
    if (!open.length && !done.length) return '';
    const row = f => { const s = api.raiseState(f), pct = f.target ? Math.min(100, Math.round(s.got / f.target * 100)) : 0;
      return `<div class="li tap" data-act="raiseOpen" data-id="${esc(f.id)}" role="button" tabindex="0"><div class="t" style="flex:1"><b data-notr>${esc(f.title)}</b><div class="bar" style="margin:4px 0"><i style="width:${pct}%"></i></div>
        <div class="xs mute"><span class="num">${rs(s.got)}</span> <span>of</span> <span class="num">${rs(f.target)}</span>${s.open ? (f.deadline ? ` · <span>until</span> ${esc(fdate(f.deadline))}` : '') : s.met ? ' · <span>target met</span>' : ' · <span>closed</span>'}</div></div>${s.open ? tag('Open', 'ok') : tag('Done')}</div>`; };
    return `<div class="card"><h3>🤝 Family fund-raising</h3>${open.map(row).join('')}${done.length ? `<div class="xs mute" style="margin:8px 0 2px">Last three finished</div>${done.map(row).join('')}` : ''}</div>`;
  }
  api.raiseHome = raiseHome;
  // the Chairman's app closes a fund-raising once its target is met or its date has passed, and keeps the total on record
  const closing = new Set();
  function closeRaises() {
    if (!isAdmin()) return;
    for (const f of S.funds.filter(x => x.direct && x.status === 'collecting')) {
      watchRaise(f); if (!S.giftsOk?.[f.id] || closing.has(f.id)) continue;
      const s = api.raiseState(f); if (s.open) continue; closing.add(f.id);
      dbApi.update('specialFunds', f.id, { status: 'closed', raised: s.got, gifts: (S.gifts[f.id] || []).length, closedWhy: s.met ? 'met' : 'date', closedAt: now() })
        .then(() => { if (f.beneficiaryUid) api.notify(f.beneficiaryUid, '🤝 Family fund-raising closed', `${f.title}: ${rs(s.got)} was given${s.met ? ', and the target was met' : ''}. JazakAllah.`, 'fund', 'raiseC-' + f.id); }).catch(() => closing.delete(f.id));
    }
  }
  ACT.raiseOpen = t => raiseDialog(t.dataset.id);
  // keep an open fund-raising up to date as gifts come in, unless the person is typing in it
  let raiseShown = '';
  const redrawRaise = id => { if (raiseShown !== id || !document.querySelector('[data-raise="' + id + '"]')) return; const a = document.activeElement; if (a && a.closest?.('[data-form=raiseGift]') && a.value) return; raiseDialog(id); };
  function raiseDialog(id) {
    const f = S.funds.find(x => x.id === id); if (!f) return; watchRaise(f);
    const s = api.raiseState(f), acct = S.payAcct[f.id], gifts = (S.gifts[f.id] || []).slice().sort((a, b) => ts2(b.at) - ts2(a.at)), mine = f.beneficiaryUid === uid();
    const acc = !acct ? '<p class="xs mute">Ask the family member how to send it.</p>' : acct.method === 'cash' ? '<p class="sm">💵 <span>Give it by hand, in cash.</span></p>'
      : `<div class="kv sm" style="color:inherit"><span>Send by</span><span>${esc(MTH[acct.method] || acct.method)}</span>${acct.bank ? `<span>Bank</span><span data-notr>${esc(acct.bank)}</span>` : ''}<span>Account holder</span><span data-notr>${esc(acct.title || '')}</span><span>Account number</span><span class="num" data-notr>${esc(acct.number || '')}</span>${acct.iban ? `<span>IBAN</span><span class="num" data-notr>${esc(acct.iban)}</span>` : ''}</div>`;
    raiseShown = f.id;
    openDialog(`<div class="dh" data-raise="${esc(f.id)}"><h3 data-notr>${esc(f.title)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin-top:0">${esc(f.purpose || '')}</p>
      <div class="big num" style="font-size:28px">${rs(s.got)}</div><div class="mute sm"><span>given of</span> ${rs(f.target)}${s.open && f.target > s.got ? ` · <b>${rs(f.target - s.got)}</b> <span>still needed</span>` : ''} · ${gifts.length} <span>gift(s)</span>${f.deadline ? ` · <span>until</span> ${esc(fdate(f.deadline))}` : ''}</div>
      ${s.open ? `<div class="info"><b>How to give</b>${acc}<p class="xs mute keep" style="margin:6px 0 0">The money goes straight to the family member, not through the fund. After you send it, write it here so the record is complete.</p></div>
        <form data-form="raiseGift" data-id="${esc(f.id)}"><div class="fs">${field('rgA', 'Amount you gave (Rs)', inp('rgA', '', 'type="number" min="100" inputmode="numeric" required'))}${field('rgM', 'How you sent it', `<select id="rgM">${Object.entries(MTH).map(([k, l]) => opt(k, l, acct?.method)).join('')}</select>`)}</div>
        <p class="err" id="rgErr"></p><button class="pri">I have given this</button></form>`
      : `<div class="banner sm">${s.met ? '✅ The target was met. JazakAllah to everyone who gave.' : '⏹️ This fund-raising has closed.'}</div>`}
      <h4 style="margin:14px 0 6px">Record of gifts</h4>${gifts.map(g => `<div class="li"><div class="t"><b data-notr>${esc(g.name || '')}</b> <span class="xs mute">${esc(MTH[g.method] || '')} · <span class="dt">${esc(fdate(new Date(ts2(g.at) || Date.now()).toISOString().slice(0, 10)))}</span></span>${g.confirmed ? ' <span class="tag ok">Received</span>' : (mine || isAdmin()) ? ` <button type="button" class="sm" data-act="raiseGot" data-f="${esc(f.id)}" data-g="${esc(g.id)}">Mark received</button>` : ''}</div><div class="a num">${rs(g.amount)}</div></div>`).join('') || '<p class="mute sm">No gifts written yet.</p>'}
      ${isAdmin() && f.status === 'collecting' ? `<div class="row" style="margin-top:10px"><button data-act="fundToggle" data-id="${esc(f.id)}">Close the fund-raising</button></div>` : ''}`);
  }
  FORM.raiseGift = async form => {
    const f = S.funds.find(x => x.id === form.dataset.id), amt = Math.round(+$('#rgA').value || 0), err = $('#rgErr');
    if (!f || !api.raiseState(f).open) return err.textContent = 'This fund-raising has closed.';
    if (!(amt >= 100)) return err.textContent = 'Write the amount you gave.';
    try { await dbApi.setSub('specialFunds', f.id, 'gifts', newId('gifts'), { uid: uid(), name: S.me?.name || '', amount: amt, method: $('#rgM').value, confirmed: false, at: now() });
      if (f.beneficiaryUid && f.beneficiaryUid !== uid()) api.notify(f.beneficiaryUid, '🤝 A family gift', `${S.me?.name || ''} wrote that they gave ${rs(amt)} for ${f.title}. Please check and mark it received.`, 'fund');
      toast('JazakAllah. Your gift is on the record.'); raiseDialog(f.id); } catch (e) { err.textContent = friendly(e); }
  };
  ACT.raiseGot = async t => { const g = (S.gifts[t.dataset.f] || []).find(x => x.id === t.dataset.g); if (!g) return; const { id, ...rest } = g;
    try { await dbApi.setSub('specialFunds', t.dataset.f, 'gifts', id, { ...rest, confirmed: true }); toast('Marked received.'); raiseDialog(t.dataset.f); } catch (e) { toast(friendly(e)); } };
  VIEWS.home = () => {
    const c = cfg(), d = new Date(), E = allEntries(), ps = fundPersons().sort((a, b) => a.fullName < b.fullName ? -1 : 1);
    const mems = ps.filter(p => p.isMember), non = ps.filter(p => !p.isMember && !p.deathDate);
    const dues = new Map(mems.map(p => [p.id, L.personDues(c, p, E, d)]));
    let personal = 0, common = 0; for (const x of dues.values()) { personal += x.personal; common += x.commonGiven; }
    const helps = E.filter(e => (e.type === 'help' || e.type === 'persWithdraw') && e.benefUid === uid() && !e.cancelled);
    const mine = E.filter(e => e.uid === uid() || e.benefUid === uid());
    const pend = S.requests.filter(r => r.uid === uid() && r.status === 'pending').length, pp = S.payments.filter(p => p.status === 'pending').length;
    const alerts = computedAlerts();
    const pub = S.pubDef?.list || [];
    return `<div class="head"><h2>Assalam-o-Alaikum, ${esc((S.me.name || '').split(' ')[0])}</h2><button class="pri" data-act="newRequest">Withdraw money</button><button data-act="payNew">Pay</button></div>
    ${alerts.map(a => `<div class="banner" style="${a.kind === 'overdue' ? 'background:var(--badbg)' : ''}"><b>${esc(a.title)}.</b> ${esc(a.body)}</div>`).join('')}
    <div class="card"><div class="mute sm">My funds</div>
     <div class="kpis"><div><span>In my personal fund${ps.length > 1 ? 's' : ''}</span><b class="num">${num(personal)}</b></div><div><span>Given to the common fund</span><b class="num">${num(common)}</b></div><div><span>Members in my care</span><b class="num">${mems.length}</b></div><div><span>Waiting for verification</span><b class="num">${pp}</b></div></div>
     <p class="sm mute" style="margin:10px 0 0">Out of every monthly payment ${Math.round(c.commonPct * 100)}% goes to the common fund that helps the whole family, and ${100 - Math.round(c.commonPct * 100)}% stays in the member's personal fund. You can use your personal fund for a serious medical emergency or marriage, or donate it to the common fund at any time.</p></div>
    ${mems.length ? `<div class="card"><h3>Members I pay for</h3>${mems.map(p => { const x = dues.get(p.id), age = L.ageOn(p.dob); return `<div class="li"><div class="t"><b>${esc(p.fullName)}</b>${age !== '' && age < 17 ? tag('Under 18') : ''}${!p.userUid && age === 17 ? tag('Turns 18 soon', 'acc') : ''}${!p.userUid && age !== '' && age >= 18 ? tag('18+: can have their own login', 'acc') : ''}${x.overdue.length ? tag(x.overdue.length + ' month(s) overdue', 'bad') : x.pendingNow.length ? tag('Due this month', 'acc') : tag('Up to date', 'ok')}<div class="mute sm">${rs(L.rateFor(c, p, L.ymOf(d)))} a month · personal fund ${rs(x.personal)}${age !== '' && age < 18 ? ' (kept with the guardian until 18, then moves to their own account)' : ''}</div></div><div class="a"><button data-act="payNew" data-kind="monthly" data-p="${esc(p.id)}">Pay</button>${x.personal > 0 ? `<button data-act="donatePersonal" data-p="${esc(p.id)}">Donate into Common Fund</button>` : ''}${!p.userUid && age !== '' && age >= 18 ? '<button data-act="invite">Invite to the app</button>' : ''}</div></div>`; }).join('')}${mems.some(p => !p.userUid && L.ageOn(p.dob) !== '' && L.ageOn(p.dob) >= 18) ? '<p class="xs mute" style="margin:8px 0 0">At 18 a member can have their own login: send them the invite, they sign up, and the Chairman links their login in the family record. Their personal fund then becomes theirs; nothing has to be moved.</p>' : ''}</div>` : ''}
    ${non.length ? `<div class="card"><h3>Join the fund</h3><p class="sm mute" style="margin-top:0">Only registered members receive full help. Others in the family record can receive limited help.</p>${non.map(p => `<div class="li"><div class="t"><b>${esc(p.fullName)}</b><div class="mute sm">Registration ${rs(allEntries().some(e => !e.cancelled && e.type === 'registration' && e.personId === p.id) ? 0 : L.regFeeFor(c, p))} + ${rs(L.rateFor(c, p, L.ymOf(d)))} a month</div></div><div class="a"><button data-act="payNew" data-kind="join" data-p="${esc(p.id)}">Join</button></div></div>`).join('')}</div>` : ''}
    <div class="grid">
     ${fundsCards()}
     <div class="card"><h3>Members with unpaid dues</h3>${pub.slice(0, 12).map(x => `<div class="li"><div class="t"><b>${esc(x.name)}</b><div class="mute sm">${x.months} month(s) since ${esc(L.fmtMonth(x.since))}</div></div><div class="a num bad">${num(x.amount)}</div></div>`).join('') || '<p class="mute sm">Everybody is up to date.</p>'}${pub.length > 12 ? `<p class="mute xs">and ${pub.length - 12} more</p>` : ''}${S.pubDef?.updatedAt ? `<p class="mute xs" style="margin-bottom:0">Updated ${esc(fmtTime(S.pubDef.updatedAt))}</p>` : ''}</div>
     <div class="card"><h3>Big donations to the common fund</h3>${(S.pubDonors?.list || []).slice(0, 8).map(x => `<div class="li"><div class="t"><b>${esc(x.name)}</b><div class="mute sm">${esc(fdate(x.date))}</div></div><div class="a num ok">${num(x.amount)}</div></div>`).join('') || '<p class="mute sm">No big donation yet.</p>'}<p class="mute xs" style="margin-bottom:0">Donations of ${rs(S.pubDonors?.min ?? cfg().bigDonation)} or more are announced to everyone. <a href="#pay">Donate</a></p></div>
     <div class="card"><h3>Help received by my family</h3><div class="big num" style="font-size:30px;margin:6px 0">${rs(helps.reduce((a, e) => a + e.amount, 0))}</div>${helps.slice(-4).reverse().map(entryRow).join('') || '<p class="mute sm">No help received yet.</p>'}</div>
     <div class="card"><h3>My receipts</h3>${mine.slice(-5).reverse().map(entryRow).join('') || '<p class="mute sm">No receipts yet.</p>'}<a href="#pay" class="sm">All payments and receipts</a></div>
     <div class="card"><h3>My withdrawals</h3><p class="sm">${pend ? `${pend} request(s) waiting for a decision.` : 'No withdrawals waiting.'}</p><a href="#requests">See all withdrawals</a></div>
    </div>`;
  };
  ACT.donatePersonal = t => {
    const p = personById(t.dataset.p), bal = personalOf(p);
    openDialog(`<form data-form="persDonate" data-p="${esc(p.id)}" class="dlg" style="padding:0"><div class="dh"><h3>Give from personal fund</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm">Personal fund of <b>${esc(p.fullName)}</b>: ${rs(bal)}. The amount you give becomes part of the common fund and cannot be taken back. You asked for this yourself; the Chairman records it.</p>
      ${field('pdA', 'Amount (Rs)', inp('pdA', '', 'type="number" min="1" inputmode="numeric"'))}<p class="err" id="pdE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send to admin</button></div></form>`);
  };
  FORM.persDonate = async f => {
    const p = personById(f.dataset.p), a = Math.round(+$('#pdA').value || 0);
    if (!(a > 0)) return $('#pdE').textContent = 'Enter an amount.'; if (a > personalOf(p)) return $('#pdE').textContent = `The personal fund has only ${rs(personalOf(p))}.`;
    await dbApi.set('requests', newId('requests'), { uid: uid(), householdId: p.householdId, personId: p.id, personName: p.fullName, occasion: 'other', amountNeeded: 0, personalAmount: 0, giveAmount: a, details: `Please move ${rs(a)} from the personal fund of ${p.fullName} to the common fund.`, status: 'pending', createdAt: now(), updatedAt: now() });
    closeDialog(); toast('Sent to the Chairman. It is applied when the Chairman records it.');
  };

  /* ---------- Pay page and payment form ---------- */
  // v9.5: one place for every payment (dues, household, membership, common-fund donation, special fund, loan, gifts)
  const KIND_UI = { monthly: ['🗓️', 'Monthly dues', 'Your monthly contribution'], household: ['👨‍👩‍👧', 'Whole household', 'You and the members in your care'], join: ['🤝', 'Membership', 'Registration and first months'], donation: ['💚', 'Common fund', 'Any amount, for the whole family'], pool: ['🎯', 'Special fund', 'Give to an open appeal'], loan: ['🔁', 'Loan instalment', 'Qarz-e-hasna repayment'], famRepay: ['🤝', 'Family qarz', 'Repay family savings used for you'], founder: ['👑', 'Trustee offer', 'Give towards the Trustee title'], voting: ['⚖️', 'Yearly gift', 'Advisor title for the year'] };
  const MICON = { jazzcash: ['J', '#b4123c'], easypaisa: ['e', '#13a538'], bank: ['🏦', '#1f4fa3'], cash: ['💵', '#6b7280'] };
  function payKinds() {
    const ps = fundPersons(), funds = S.funds.filter(f => f.status === 'collecting'), kinds = [];
    if (ps.some(p => p.isMember)) kinds.push('monthly'); if (ps.filter(p => p.isMember && !p.deathDate).length > 1) kinds.push('household'); if (ps.some(p => !p.isMember && !p.deathDate)) kinds.push('join'); kinds.push('donation');
    if (funds.length) kinds.push('pool'); if ((S.programs || []).some(g => g.kind === 'loan' && g.status === 'active' && g.uid === uid())) kinds.push('loan');
    if ((ctx.X().famDebts?.() || []).length) kinds.push('famRepay');
    { const o = ctx.X().trusteeOffer?.(); if (!S.me.founder && o && o.started && !o.over) kinds.push('founder'); } if (!S.me.founder && !S.me.voting) kinds.push('voting');
    return kinds;
  }
  const acctRows = A => [['jazzcash', [['Number', A.jazzcash?.no], ['Title', A.jazzcash?.title]]], ['easypaisa', [['Number', A.easypaisa?.no], ['Title', A.easypaisa?.title]]], ['bank', [['Bank', A.bank?.name], ['Title', A.bank?.title], ['Account / IBAN', A.bank?.account]]]].filter(([, r]) => r.some(x => x[1]));
  const copyBtn = v => `<button type="button" class="copyb" data-act="copyTxt" data-v="${esc(v)}" aria-label="Copy">Copy</button>`;
  const mBadge = k => { const [t, col] = MICON[k] || ['•', '#888']; return `<span class="mbadge" style="background:${col}">${t}</span>`; };
  const acctCard = (k, rows) => `<div class="acct">${mBadge(k)}<div class="t"><b>${esc(METHOD[k] || k)}</b>${rows.filter(r => r[1]).map(r => `<div class="ar"><span class="mute">${r[0]}</span><span class="num">${esc(r[1])}</span>${r[0] === 'Title' || r[0] === 'Bank' ? '' : copyBtn(r[1])}</div>`).join('')}</div></div>`;
  ACT.copyTxt = async t => { try { await navigator.clipboard.writeText(t.dataset.v || ''); toast('Copied.'); } catch (e) { window.prompt('Copy this:', t.dataset.v || ''); } };
  VIEWS.pay = () => {
    const c = cfg(), A = c.accounts || {}, E0 = allEntries(), d = new Date(), P = S.payments.slice().sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
    const E = E0.filter(e => e.uid === uid() || e.benefUid === uid()).slice().reverse();
    const st = { pending: tag('Waiting for checking', 'acc'), verified: tag('Verified', 'ok'), rejected: tag('Rejected', 'bad'), cancelled: tag('Cancelled') };
    const mems = fundPersons().filter(p => p.isMember && !p.deathDate);
    let due = 0, months = 0; for (const p of mems) { const x = L.personDues(c, p, E0, d); due += (x.unpaidAmt || 0); months += (x.unpaid || []).length; }
    const pend = P.filter(p => p.status === 'pending'), pendAmt = pend.reduce((a, p) => a + (+p.amount || 0), 0);
    const kinds = payKinds(), rows = acctRows(A);
    const showAll = !!S.payAll;
    return `<div class="payhero"><div class="ph-top"><span>${due ? 'Due now' : 'All dues paid'}</span>${mems.length ? `<span class="ph-chip">${mems.length} <span>${mems.length > 1 ? 'members' : 'member'}</span></span>` : ''}</div>
      <div class="ph-amt num">${rs(due)}</div>
      <div class="ph-sub">${due ? `${months} <span>month(s) unpaid</span>` : '<span>Thank you. You are up to date.</span>'}${pendAmt ? ` · ${rs(pendAmt)} <span>being checked</span>` : ''}</div>
      <div class="ph-act"><button class="phb" data-act="payNew" data-kind="${due && kinds.includes('household') ? 'household' : kinds.includes('monthly') ? 'monthly' : 'donation'}">${due ? 'Pay dues' : 'Make a payment'}</button><button class="phb ghost" data-act="payNew" data-kind="donation">Give to the common fund</button></div></div>
    <h3 class="pay-h">What would you like to pay?</h3>
    <div class="paygrid">${kinds.map(k => { const [i, t, sub] = KIND_UI[k] || ['💳', L.PAY_KINDS[k] || k, '']; return `<button class="paytile" data-act="payNew" data-kind="${k}"><span class="pti">${i}</span><b>${t}</b><span class="mute">${sub}</span></button>`; }).join('')}</div>
    <h3 class="pay-h">Send the money to</h3>
    <div class="acctgrid">${rows.map(([k, r]) => acctCard(k, r)).join('') || '<div class="card"><p class="mute sm" style="margin:0">The Chairman has not added the account details yet.</p></div>'}</div>
    ${pend.length ? `<h3 class="pay-h">Being checked</h3><div class="card">${pend.map(p => payRow(p, st)).join('')}</div>` : ''}
    <div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3>My payments</h3>${P.length > 6 ? `<button class="sm" data-act="payAll">${showAll ? 'Show fewer' : 'Show all'}</button>` : ''}</div>${(showAll ? P : P.slice(0, 6)).map(p => payRow(p, st)).join('') || '<p class="mute sm">No payments yet.</p>'}</div>
    <div class="card"><h3>My receipts</h3>${(showAll ? E : E.slice(0, 8)).map(entryRow).join('') || '<p class="mute sm">Receipts appear here after a payment is checked.</p>'}</div>`;
  };
  ACT.payAll = () => { S.payAll = !S.payAll; render(); };
  function payRow(p, st) {
    const [i] = KIND_UI[p.kind] || ['💳'];
    return `<div class="li tap" data-act="openPayment" data-id="${esc(p.id)}" tabindex="0" role="button"><span class="pti sm">${i}</span><div class="t"><b>${esc(L.PAY_KINDS[p.kind] || p.kind)}</b> ${st[p.status] || ''}<div class="mute sm">${esc(fdate(p.paidOn))} · ${esc(METHOD[p.method] || '')}${p.personName ? ' · ' + esc(p.personName) : ''}${p.kind === 'household' ? ' · ' + (p.lines || []).length + ' <span>people</span>' : ''}${p.fundTitle ? ' · ' + esc(p.fundTitle) : ''}</div>${p.adminNote ? `<div class="sm">Admin: ${esc(p.adminNote)}</div>` : ''}</div><div class="a num">${num(p.amount)}</div></div>`;
  }

  let rcptImg = '';
  function payForm(pre = {}) {
    const c = cfg(), ps = fundPersons(), funds = S.funds.filter(f => f.status === 'collecting');
    const kinds = payKinds(), A = c.accounts || {}, accts = Object.fromEntries(acctRows(A));
    const myLoans = (S.programs || []).filter(g => g.kind === 'loan' && g.status === 'active' && g.uid === uid());
    const kind = kinds.includes(pre.kind) ? pre.kind : kinds[0]; rcptImg = '';
    const hasMonthly = ps.some(p => p.isMember);
    openDialog(`<form data-form="payment" class="dlg" style="padding:0"><div class="dh"><h3>Make a payment</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="fld"><label>Pay for</label><div class="kchips" role="radiogroup">${kinds.map(k => `<button type="button" class="kchip${k === kind ? ' on' : ''}" data-k="${k}" role="radio" aria-checked="${k === kind}">${(KIND_UI[k] || ['💳'])[0]} ${(KIND_UI[k] || ['', L.PAY_KINDS[k]])[1]}</button>`).join('')}</div><select id="pyKind" class="hidden" aria-hidden="true" tabindex="-1">${kinds.map(k => opt(k, L.PAY_KINDS[k], kind)).join('')}</select></div>
     <div id="pyPW">${field('pyP', 'For whom', '<select id="pyP"></select>')}</div>
     <div id="pyNW">${field('pyN', 'How many months', inp('pyN', 1, 'type="number" min="1" max="36" inputmode="numeric"'))}</div>
     <div id="pyFW">${field('pyF', 'Which special fund', `<select id="pyF">${funds.map(f => opt(f.id, f.title, pre.fundId)).join('')}</select>`)}</div>
     <div id="pyQW">${field('pyQ', 'Which family qarz', `<select id="pyQ">${(ctx.X().famDebts?.() || []).map(x => opt(x.rid + '|' + x.borrower + '|' + x.lender, `${x.borrowerName} → ${x.lenderName}: ${rs(x.left)} left`, pre.q)).join('')}</select>`)}</div>
     <div id="pyLW">${field('pyL', 'Which loan', `<select id="pyL">${myLoans.map(g => opt(g.id, `${g.personName}: ${rs(g.amount)}, ${rs(g.monthly)} a month`, pre.loanId)).join('')}</select>`)}</div>
     <div id="pyHW" class="info"><b>Who is included</b>${ps.filter(p => p.isMember && !p.deathDate).map(p => `<label class="chk" style="margin-top:6px"><input type="checkbox" data-hhp="${esc(p.id)}" checked> ${esc(p.fullName)}${p.relation ? ' — ' + esc(p.relation) : ''}</label>`).join('')}</div>
     <div class="info" id="pyCalc"></div>
     <div class="fld"><label>Pay by</label><div class="mtiles" role="radiogroup">${Object.entries(METHOD).map(([k, v], i) => `<button type="button" class="mtile${i === 0 ? ' on' : ''}" data-m="${k}" role="radio" aria-checked="${i === 0}">${mBadge(k)}<span>${esc(v)}</span></button>`).join('')}</div><select id="pyM" class="hidden" aria-hidden="true" tabindex="-1">${Object.entries(METHOD).map(([k, v]) => opt(k, v)).join('')}</select></div>
     <div id="pyTo"></div>
     <div class="paysum" id="pySum"><div class="ps-l">Total to send</div><div class="ps-amt num"><span>Rs</span> <input id="pyAmt" type="number" min="1" inputmode="numeric" aria-label="Amount you sent (Rs)" placeholder="0"></div><div id="pyBrk" class="ps-brk"></div></div>
     ${field('pyD', 'Date you paid', inp('pyD', today(), 'type="date"'))}
     <div class="fs">${field('pyT', 'JazzCash / Easypaisa / bank reference (TID)', inp('pyT', '', 'autocomplete="off"'))}${field('pyFrom', 'Sent from (your number / account, optional)', inp('pyFrom', ''))}</div>
     <div class="fld" id="pyRW"><label for="pyR">Receipt screenshot *</label><label class="drop" for="pyR"><span class="dri">📎</span><span id="pyRL">Tap to attach the screenshot or a photo</span><input id="pyR" type="file" accept="image/*"></label><img id="pyPrev" alt="Receipt preview" class="hidden" style="max-width:100%;max-height:220px;border-radius:12px;margin-top:8px"></div>
     ${field('pyNote', 'Note (optional)', inp('pyNote', ''))}
     ${ctx.X().agreeBox?.() || ''}
     <p class="err" id="pyE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri" style="flex:1" ${ctx.X().agreeBox ? 'disabled' : ''}>Send for checking</button></div></form>`,
    () => {
      const fillP = () => {
        const k = $('#pyKind').value, list = ps.filter(p => !p.deathDate && (k === 'join' ? !p.isMember : p.isMember));
        const keep = $('#pyP').value || pre.p;
        $('#pyP').innerHTML = list.map(p => opt(p.id, `${p.fullName}${p.relation ? ' — ' + p.relation : ''}`, keep)).join('');
      };
      const calc = () => {
        const k = $('#pyKind').value;
        $('#pyPW').classList.toggle('hidden', !(k === 'join' || k === 'monthly')); $('#pyNW').classList.toggle('hidden', !(k === 'join' || k === 'monthly' || k === 'household')); $('#pyFW').classList.toggle('hidden', k !== 'pool'); $('#pyHW').classList.toggle('hidden', k !== 'household'); $('#pyLW').classList.toggle('hidden', k !== 'loan'); $('#pyQW').classList.toggle('hidden', k !== 'famRepay');
        const plan = payPlan(), m = $('#pyM').value, fee = L.txFeeFor(cfg(), m);
        $('#pyCalc').innerHTML = plan.html; $('#pyCalc').classList.toggle('hidden', !plan.html);
        if (!$('#pyAmt').dataset.mine) $('#pyAmt').value = plan.min ? plan.min + fee : '';
        const ac = accts[m]; $('#pyTo').innerHTML = ac ? `<div class="sendto"><div class="mute xs">Send to</div>${acctCard(m, ac)}</div>` : '';
        $('#pyRW').classList.toggle('hidden', m === 'cash');
        brk();
      };
      const brk = () => {
        const plan = payPlan(), fee = L.txFeeFor(cfg(), $('#pyM').value), amt = Math.round(+$('#pyAmt').value || 0), k = $('#pyKind').value;
        const lab = (KIND_UI[k] || ['', L.PAY_KINDS[k]])[1];
        $('#pyBrk').innerHTML = `<div><span>${esc(lab)}</span><span class="num">${rs(Math.max(0, amt - fee))}</span></div>${fee ? `<div><span>Transaction fee</span><span class="num">${rs(fee)}</span></div>` : ''}${plan.min && amt && amt < plan.min + fee ? `<div class="bad"><span>At least</span><span class="num">${rs(plan.min + fee)}</span></div>` : ''}`;
      };
      $('#pyKind').addEventListener('change', () => { $('#pyAmt').dataset.mine = ''; $('#pyAmt').value = ''; $('#pyP').innerHTML = ''; fillP(); calc(); });
      ['#pyP', '#pyN', '#pyF', '#pyL', '#pyQ', '#pyM'].forEach(s => $(s).addEventListener('change', () => { $('#pyAmt').dataset.mine = ''; calc(); })); $('#pyN').addEventListener('input', () => { $('#pyAmt').dataset.mine = ''; calc(); });
      $$('[data-hhp]').forEach(x => x.addEventListener('change', () => { $('#pyAmt').dataset.mine = ''; calc(); }));
      $('#pyAmt').addEventListener('input', () => { $('#pyAmt').dataset.mine = '1'; brk(); });
      $$('.kchip').forEach(b => b.addEventListener('click', () => { $$('.kchip').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); $('#pyKind').value = b.dataset.k; $('#pyKind').dispatchEvent(new Event('change')); }));
      $$('.mtile').forEach(b => b.addEventListener('click', () => { $$('.mtile').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); $('#pyM').value = b.dataset.m; $('#pyM').dispatchEvent(new Event('change')); }));
      $('#pyR').addEventListener('change', async e => {
        const f = e.target.files[0]; rcptImg = ''; $('#pyPrev').classList.add('hidden'); if (!f) return;
        try { rcptImg = await compressImage(f, 1100, 380000); $('#pyPrev').src = rcptImg; $('#pyPrev').classList.remove('hidden'); $('#pyRL').textContent = '✓ ' + (f.name || 'Picture attached'); $('#pyR').classList.remove('miss'); } catch (x) { $('#pyE').textContent = 'This picture could not be used. Try another screenshot.'; e.target.value = ''; }
      });
      fillP(); calc();
    });
  }
  // what the form currently asks the member to pay
  function payPlan() {
    const c = cfg(), k = $('#pyKind').value, plan = { kind: k, min: 0, html: '', months: [], reg: 0, personId: '', fundId: '', lines: [] };
    if (k === 'famRepay') {
      const [rid, b, l] = String($('#pyQ')?.value || '').split('|'), x = (ctx.X().famDebts?.() || []).find(y => y.rid === rid && y.borrower === b && y.lender === l);
      if (!x) { plan.err = 'Choose the family qarz.'; return plan; }
      plan.famRepay = { rid, borrower: b, lender: l }; plan.max = x.left; plan.personId = b;
      plan.html = `<b>${esc(x.borrowerName)}</b> → <b>${esc(x.lenderName)}</b>: <span>left to repay</span> <b>${rs(x.left)}</b>. <span>Any part, any time. It goes back into their personal fund with a receipt.</span>`;
      return plan;
    }
    if (k === 'loan') {
      const g = (S.programs || []).find(x => x.id === $('#pyL')?.value); if (!g) return plan;
      const ls = L.loanState(g, allEntries()); plan.loanId = g.id; plan.min = Math.min(ls.left, Math.max(+g.monthly || 0, ls.behind));
      plan.html = `<span>Left to repay</span> <b>${rs(ls.left)}</b>${ls.behind ? ` · <b class="bad"><span>instalments due</span> ${rs(ls.behind)}</b>` : ''}<br><span class="mute xs">Interest-free: you pay back exactly what you received. Counted after the Chairman verifies it.</span>`;
      return plan;
    }
    if (k === 'household') {
      // one payment for the main member and everyone in their care; after the Chairman verifies it, every person gets their own entry and receipt
      const n = Math.max(1, Math.min(36, Math.round(+$('#pyN').value || 1)));
      const sel = $$('[data-hhp]').filter(x => x.checked).map(x => personById(x.dataset.hhp)).filter(Boolean);
      if (!sel.length) { plan.html = 'Tick at least one person.'; plan.err = 'Tick at least one person.'; return plan; }
      plan.lines = sel.map(p => { const ms = L.nextMonthsToPay(c, p, allEntries(), n); return { personId: p.id, personName: p.fullName, months: ms.map(x => x.m), amount: ms.reduce((a, x) => a + x.rate, 0) }; });
      plan.min = plan.lines.reduce((a, l) => a + l.amount, 0);
      plan.html = `${plan.lines.map(l => `<div class="li" style="padding:6px 0"><div class="t">${esc(l.personName)}<div class="mute xs">${esc(l.months.length > 3 ? L.fmtMonth(l.months[0]) + ' – ' + L.fmtMonth(l.months.at(-1)) : l.months.map(L.fmtMonth).join(', '))}</div></div><div class="a num">${num(l.amount)}</div></div>`).join('')}<div class="li" style="padding:6px 0"><div class="t"><b>Total for the household</b></div><div class="a num"><b>${rs(plan.min)}</b></div></div><span class="mute xs">Pay this total once. When the Chairman verifies it, each person's share goes to their own account (${Math.round(c.commonPct * 100)}% common fund, the rest their personal fund), with a receipt for each person.</span>`;
    } else if (k === 'join' || k === 'monthly') {
      const p = personById($('#pyP').value); if (!p) { plan.html = k === 'join' ? 'Everybody in your record is already a member.' : 'Choose the member.'; plan.err = 'Choose the member.'; return plan; }
      const n = Math.max(1, Math.min(36, Math.round(+$('#pyN').value || 1))); plan.personId = p.id;
      if (k === 'join') { const cur = L.ymOf(new Date()); plan.months = L.monthsRange(cur, L.addMonths(cur, n - 1)); plan.reg = allEntries().some(e => !e.cancelled && e.type === 'registration' && e.personId === p.id) ? 0 : L.regFeeFor(c, p); }
      else plan.months = L.nextMonthsToPay(c, p, allEntries(), n).map(x => x.m);
      const mt = plan.months.reduce((a, m) => a + L.rateFor(c, p, m), 0); plan.min = plan.reg + mt;
      plan.html = `${plan.reg ? `Registration fee <b>${rs(plan.reg)}</b> + ` : ''}${plan.months.length} month(s) <b>${rs(mt)}</b> (${esc(plan.months.length > 3 ? L.fmtMonth(plan.months[0]) + ' – ' + L.fmtMonth(plan.months.at(-1)) : plan.months.map(L.fmtMonth).join(', '))})<br>Total at least <b>${rs(plan.min)}</b>. If you send more, the extra is split the same way: ${Math.round(c.commonPct * 100)}% common fund, the rest your personal fund.`;
    } else if (k === 'donation') plan.html = 'Any amount, no limit. The whole amount goes to the common fund and cannot be taken back.';
    else if (k === 'pool') { const f = S.funds.find(x => x.id === $('#pyF').value); plan.fundId = f?.id || ''; plan.html = f ? `<b>${esc(f.title)}</b>${f.purpose ? ': ' + esc(f.purpose) : ''}<br>This money is kept apart from the common fund and used only for this purpose.` : 'Choose the fund.'; }
    else if (k === 'founder') { const o = ctx.X().trusteeOffer?.() || {}; plan.min = 1000; plan.html = `Trustee offer: give <b>${rs(c.founderFee)}</b> in total to the common fund by ${esc(ctx.fdate(o.last || ''))} and you become a Trustee. You have given ${rs(o.gave || 0)} so far. The whole amount goes to the common fund.`; }
    else if (k === 'voting') { plan.min = 1000; plan.html = `Yearly gift to the common fund. <b>${rs(c.votingFee)}</b> in a year makes you an Advisor: you see the files after verification, give your opinion and an amount, and vote. The title comes by itself when the amount is reached.`; }
    return plan;
  }
  ACT.payNew = t => payForm({ kind: t.dataset?.kind, p: t.dataset?.p, fundId: t.dataset?.fund, q: t.dataset?.q });
  FORM.payment = async f => {
    const err = $('#pyE'); err.textContent = '';
    const plan = payPlan(), amount = Math.round(+$('#pyAmt').value || 0), method = $('#pyM').value, txn = $('#pyT').value.trim(), fee = L.txFeeFor(cfg(), method);
    if (plan.err) return err.textContent = plan.err;
    const agree = ctx.X().agreeVal?.(); if (ctx.X().agreeBox && !agree) return err.textContent = 'Please tick that you agree to the Terms and Conditions.';
    if (!(amount > 0)) return err.textContent = 'Enter the amount you sent.';
    if (amount <= fee) return err.textContent = `The amount must be more than the transaction fee of ${rs(fee)}.`;
    if (plan.min && amount < plan.min + fee) return err.textContent = `The amount must be at least ${rs(plan.min + fee)} (${rs(plan.min)} + ${rs(fee)} transaction fee).`;
    if (plan.kind === 'pool' && !plan.fundId) return err.textContent = 'Choose the special fund.';
    if (plan.kind === 'famRepay' && amount - fee > plan.max) return err.textContent = `Only ${rs(plan.max)} is left to repay (plus the ${rs(fee)} fee).`;
    if (method !== 'cash' && !rcptImg) { $('#pyR')?.classList.add('miss'); $('#pyR')?.focus(); return err.textContent = 'Please attach the receipt picture (screenshot or photo). The amount is counted only after the Chairman checks it.'; }
    const p = personById(plan.personId), fnd = S.funds.find(x => x.id === plan.fundId);
    await dbApi.set('payments', newId('payments'), { uid: uid(), name: S.me.name, kind: plan.kind, personId: p?.id || '', personName: p?.fullName || '', months: plan.months, regFee: plan.reg, lines: plan.lines, amount, ...(fee ? { fee } : {}), fundId: plan.fundId, fundTitle: fnd?.title || '', ...(plan.loanId ? { loanId: plan.loanId } : {}), ...(plan.famRepay ? { famRepay: plan.famRepay } : {}), ...(agree ? { agree } : {}), method, txnId: txn, paidOn: $('#pyD').value || today(), fromAccount: $('#pyFrom').value.trim(), note: $('#pyNote').value.trim(), receiptImg: rcptImg, status: 'pending', createdAt: now(), updatedAt: now() });
    const lab = (KIND_UI[plan.kind] || ['', L.PAY_KINDS[plan.kind]])[1];
    openDialog(`<div class="dh"><h3>Payment sent</h3><button type="button" data-act="close" aria-label="Close">✕</button></div><div class="paydone"><div class="pd-ic">✓</div><div class="pd-amt num">${rs(amount)}</div><div class="mute">${esc(lab)}${p ? ' · ' + esc(p.fullName) : ''}${fnd ? ' · ' + esc(fnd.title) : ''}</div>
      <div class="kv sm" style="color:inherit;text-align:start;margin-top:14px"><span>Paid by</span><span>${esc(METHOD[method] || '')}</span>${fee ? `<span>Transaction fee</span><span>${rs(fee)}</span>` : ''}<span>Reference</span><span>${esc(txn || '—')}</span><span>Status</span><span>Being checked</span></div>
      <p class="sm" style="margin:14px 0 0">Your receipt appears under Pay once the payment is checked.</p></div><div class="row"><button class="pri" data-act="close" style="flex:1">Done</button></div>`);
  };
  ACT.openPayment = t => openPayment(t.dataset.id);

  /* ---------- admin: verify payments ---------- */
  const PS = { tab: 'pending' };
  VIEWS.payments = () => {
    const counts = {}; for (const p of S.payments) counts[p.status] = (counts[p.status] || 0) + 1;
    const list = S.payments.filter(p => p.status === PS.tab).sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
    return `<h2 style="margin-bottom:12px">Payments</h2><div class="row" style="margin-bottom:12px">${['pending', 'verified', 'rejected'].map(k => `<button data-act="payTab" data-t="${k}" ${PS.tab === k ? 'class="pri"' : ''}>${k[0].toUpperCase() + k.slice(1)} (${counts[k] || 0})</button>`).join('')}</div>
    <div class="card">${list.map(p => `<div class="li tap" data-act="openPayment" data-id="${esc(p.id)}" tabindex="0" role="button"><div class="t"><b>${esc(p.name || userName(p.uid))}</b> ${tag(L.PAY_KINDS[p.kind] || p.kind)}<div class="mute sm">${esc(fdate(p.paidOn))} · ${esc(METHOD[p.method] || '')} · ${esc(p.txnId || 'no ID')}${p.personName ? ' · ' + esc(p.personName) : ''}${p.kind === 'household' ? ' · ' + (p.lines || []).length + ' <span>people</span>' : ''}${p.fundTitle ? ' · ' + esc(p.fundTitle) : ''}${p.receiptImg ? ' · picture attached' : ''}</div><div class="mute xs"><span>Sent</span>: <span class="dt">${esc(fmtTime(p.createdAt))}</span></div></div><div class="a num">${num(p.amount)}</div></div>`).join('') || '<p class="mute">Nothing here.</p>'}</div>
    <p class="mute xs">Check each payment in your JazzCash, Easypaisa or bank app (amount, transaction ID, date) before you verify it.</p>`;
  };
  ACT.payTab = t => { PS.tab = t.dataset.t; render(); };
  function openPayment(id) {
    const p = S.payments.find(x => x.id === id); if (!p) return; const admin = isAdmin(), c = cfg();
    const person = personById(p.personId);
    openDialog(`<div class="dh"><h3>${esc(L.PAY_KINDS[p.kind] || 'Payment')}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="kv sm" style="color:inherit"><span>From</span><span>${esc(p.name || userName(p.uid))}</span>${p.personName ? `<span>For</span><span>${esc(p.personName)}</span>` : ''}${p.fundTitle ? `<span>Special fund</span><span>${esc(p.fundTitle)}</span>` : ''}${(p.months || []).length ? `<span>Months</span><span>${esc(p.months.map(L.fmtMonth).join(', '))}</span>` : ''}${p.regFee ? `<span>Registration fee</span><span>${rs(p.regFee)}</span>` : ''}<span>Amount</span><span><b>${rs(p.amount)}</b></span><span>Paid by</span><span>${esc(METHOD[p.method] || '')}</span><span>Transaction ID</span><span>${esc(p.txnId || '—')}</span><span>Paid on</span><span>${esc(fdate(p.paidOn))}</span>${p.fromAccount ? `<span>Sent from</span><span>${esc(p.fromAccount)}</span>` : ''}<span>Status</span><span>${esc(p.status)}</span><span>Sent</span><span class="dt">${esc(fmtTime(p.createdAt))}</span>${p.verifiedAt ? `<span>${p.status === 'rejected' ? 'Rejected' : 'Verified'}</span><span class="dt">${esc(fmtTime(p.verifiedAt))}</span>` : ''}</div>
     ${p.qDiff ? `<div class="info"><b>Qurbani difference</b> (Eid ul Adha ${esc(String(p.qYear || ''))})${p.useSavings ? `<br><span>From Qurbani savings</span> ${rs(p.useSavings)}` : ''}</div>` : ''}${(p.qNames || []).length ? `<div class="info"><b>Qurbani shares</b> (${p.qNames.length}): ${esc(p.qNames.join(', '))}${p.useSavings ? `<br><span>From Qurbani savings</span> ${rs(p.useSavings)}` : ''}</div>` : p.kind === 'qurbani' ? '<div class="info">Saving for Qurbani</div>' : ''}
     ${p.kind === 'household' ? `<div class="info"><b>Split between</b>${(p.lines || []).map(l => `<div class="li" style="padding:6px 0"><div class="t">${esc(l.personName)}<div class="mute xs">${esc((l.months || []).map(L.fmtMonth).join(', '))}</div></div><div class="a num">${num(l.amount)}</div></div>`).join('')}</div>` : ''}
     ${p.note ? `<div class="info">${esc(p.note)}</div>` : ''}${p.adminNote ? `<div class="info">Admin: ${esc(p.adminNote)}</div>` : ''}
     ${p.receiptImg ? `<img src="${esc(p.receiptImg)}" alt="Receipt picture" style="max-width:100%;border-radius:10px;border:1px solid var(--line)">` : '<p class="mute sm">No picture attached.</p>'}
     ${admin && p.status === 'pending' ? `<div class="fs">${field('vpAmt', 'Amount you received (Rs)', inp('vpAmt', p.amount, 'type="number"'))}${p.fee ? `<p class="sm keep" style="margin:0"><span>Includes the transaction fee of</span> <b>${rs(p.fee)}</b>: <span>it goes to the Transaction fees head, the rest to the payment.</span></p>` : ''}${field('vpNote', 'Note (required if you reject)', inp('vpNote', ''))}</div>
       <p class="err" id="vpE"></p><div class="row"><button class="pri" data-act="verifyPay" data-id="${esc(p.id)}">Verify & record</button><button class="danger" data-act="rejectPay" data-id="${esc(p.id)}">Reject</button></div>` : ''}
     ${!admin && p.status === 'pending' ? `<div class="row"><button class="danger" data-act="cancelPay" data-id="${esc(p.id)}">Cancel this payment</button></div>` : ''}
     ${(p.entryIds || []).length ? `<div class="row">${p.entryIds.map((e, i) => `<button data-receipt="${esc(e)}">Receipt ${i + 1}</button>`).join('')}</div>` : ''}`);
  }
  ACT.cancelPay = async t => { await dbApi.update('payments', t.dataset.id, { status: 'cancelled', updatedAt: now() }); closeDialog(); toast('Payment cancelled.'); };
  ACT.rejectPay = async t => {
    const p = S.payments.find(x => x.id === t.dataset.id), note = $('#vpNote').value.trim(); if (!note) return $('#vpE').textContent = 'Write the reason in the note.';
    await dbApi.update('payments', p.id, { status: 'rejected', adminNote: note, verifiedBy: uid(), verifiedAt: now(), updatedAt: now() });
    api.notify(p.uid, 'Payment not accepted', `Your payment of ${rs(p.amount)} was not accepted: ${note}`, 'payment'); closeDialog(); toast('Payment rejected.');
  };
  ACT.verifyPay = async t => {
    const p = S.payments.find(x => x.id === t.dataset.id), err = $('#vpE'); err.textContent = '';
    const c = cfg(), fee = Math.max(0, Math.round(+p.fee || 0)), gotAll = Math.round(+$('#vpAmt').value || 0), got = Math.max(0, gotAll - fee), note = $('#vpNote').value.trim();   // v9.5: the transaction fee goes to its own head
    if (!(got > 0) && !(p.kind === 'qurbani' && p.useSavings)) return err.textContent = 'Enter the amount you received.';
    await busy(t, async () => {
      try {
        const ids = [], base = { date: p.paidOn || today(), uid: p.uid, paymentId: p.id, account: p.method || '', note: [METHOD[p.method], p.txnId].filter(Boolean).join(' · '), ...(p.agree?.v ? { agreeV: p.agree.v, agreeAt: L.toMs(p.agree.at) || Date.now() } : {}) };
        const person = personById(p.personId), after = [];
        if (p.kind === 'join' || p.kind === 'monthly') {
          if (!person) return err.textContent = 'This person is no longer in the family record.';
          const reg = p.kind === 'join' ? Math.round(+p.regFee || 0) : 0;
          const need = reg + p.months.reduce((a, m) => a + L.rateFor(c, person, m), 0);
          if (got < need) return err.textContent = `${rs(got)} is less than the ${rs(need)} needed for these months. Reject it, or ask the member to send the rest.`;
          const resumed = S.entries.some(e => e.paymentId === p.id);
          if (p.kind === 'join' && person.isMember && !resumed) return err.textContent = 'This person is already a fund member. Reject this payment or pay for monthly dues instead.';
          const dup = p.months.filter(m => S.entries.some(e => !e.cancelled && e.personId === person.id && (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening') && (e.forMonths || []).includes(m) && e.paymentId !== p.id));
          if (dup.length) return err.textContent = `Already paid or waived: ${dup.map(L.fmtMonth).join(', ')}.`;
          if (reg > 0) ids.push(await addEntry({ id: p.id + '-r', type: 'registration', amount: reg, personId: person.id, ...base }));
          ids.push(await addEntry({ id: p.id + '-m', type: 'monthly', amount: got - reg, personId: person.id, forMonths: p.months, ...base }));
          if (p.kind === 'join') after.push({ op: 'update', coll: 'persons', id: person.id, data: { isMember: true, memberSince: p.months[0] + '-01', updatedAt: now() } });
        } else if (p.kind === 'household') {
          const lines = (p.lines || []).map(l => ({ ...l, person: personById(l.personId) }));
          if (!lines.length || lines.some(l => !l.person)) return err.textContent = 'Someone in this payment is no longer in the family record.';
          const need = lines.reduce((a, l) => a + l.months.reduce((b, m) => b + L.rateFor(c, l.person, m), 0), 0);
          if (got < need) return err.textContent = `${rs(got)} is less than the ${rs(need)} needed for these months. Reject it, or ask the member to send the rest.`;
          for (const l of lines) { const dup = l.months.filter(m => S.entries.some(e => !e.cancelled && e.personId === l.personId && (e.type === 'monthly' || e.type === 'waiver' || e.type === 'opening') && (e.forMonths || []).includes(m) && e.paymentId !== p.id)); if (dup.length) return err.textContent = `${l.personName}: already paid or waived ${dup.map(L.fmtMonth).join(', ')}.`; }
          // anything sent above the total goes to the payer's own share (or the first person)
          const extra = got - need, mainIdx = Math.max(0, lines.findIndex(l => l.person.userUid === p.uid));
          for (let i = 0; i < lines.length; i++) {
            const l = lines[i], amt = l.months.reduce((b, m) => b + L.rateFor(c, l.person, m), 0) + (i === mainIdx ? extra : 0);
            ids.push(await addEntry({ id: p.id + '-h' + i, type: 'monthly', amount: amt, personId: l.personId, forMonths: l.months, ...base, note: base.note + ' · household payment' }));
          }
        } else if (p.kind === 'qurbani') {
          try { ids.push(...await ctx.X().verifyQurbani(p, got, base)); } catch (x) { if (x?.msg) return err.textContent = x.msg; throw x; }
        } else if (p.kind === 'donation') ids.push(await addEntry({ id: p.id + '-d', type: 'donation', amount: got, ...base }));
        else if (p.kind === 'pool') ids.push(await addEntry({ id: p.id + '-f', type: 'poolDonation', amount: got, fundId: p.fundId, ...base }));
        else if (p.kind === 'famRepay' && p.famRepay) {
          const x = (ctx.X().famLoans?.() || []).find(y => y.rid === p.famRepay.rid && y.borrower === p.famRepay.borrower && y.lender === p.famRepay.lender);
          if (!x) return err.textContent = 'This family qarz is not found.'; if (got > x.left) return err.textContent = `${rs(got)} is more than the ${rs(x.left)} left.`;
          ids.push(await addEntry({ id: p.id + '-k', type: 'famRepayIn', amount: got, personId: x.lender, forPersonId: x.borrower, forPersonName: x.borrowerName, requestId: x.rid, ...base, note: `Family qarz repaid by ${x.borrowerName}` }));
        }
        else if (p.kind === 'loan') {
          const g = (S.programs || []).find(x => x.id === p.loanId); if (!g) return err.textContent = 'This loan is not found.';
          const ls = L.loanState(g, S.entries); if (got > ls.left) return err.textContent = `${rs(got)} is more than the ${rs(ls.left)} left on this loan.`;
          ids.push(await addEntry({ id: p.id + '-q', type: 'loanRepay', amount: got, personId: g.personId, programId: g.id, loanId: g.id, ...base }));
          if (got >= ls.left) after.push({ op: 'update', coll: 'programs', id: g.id, data: { status: 'closed', closedAt: now() } });
        }
        else if (p.kind === 'founder') {
          // counts toward the Trustee offer; the title is given by itself once the total is reached in the offer window
          ids.push(await addEntry({ id: p.id + '-x', type: 'founderFee', amount: got, ...base }));
        } else if (p.kind === 'voting') {
          // the Advisor title is given by itself from the year's gifts
          ids.push(await addEntry({ id: p.id + '-v', type: 'votingFee', amount: got, ...base }));
        }
        if (fee > 0) ids.push(await addEntry({ id: p.id + '-fee', type: 'txFeeIn', amount: fee, ...base, note: `Transaction fee (${METHOD[p.method] || p.method || ''}), paid by the member` }));
        after.push({ op: 'update', coll: 'payments', id: p.id, data: { status: 'verified', entryIds: ids, receivedAmount: got, adminNote: note, verifiedBy: uid(), verifiedAt: now(), updatedAt: now() } });
        await dbApi.batch(after);
        api.notify(p.uid, 'Payment verified', `Your payment of ${rs(got)} (${L.PAY_KINDS[p.kind]}) is verified and recorded. ${ids.length > 1 ? ids.length + ' receipts are' : 'The receipt is'} under Pay.`, 'payment');
        closeDialog(); toast('Verified and recorded. Receipt created.');
      } catch (e) { err.textContent = friendly(e); }
    });
  };

  /* ---------- admin: dues overview ---------- */
  VIEWS.dues = () => {
    const c = cfg(), d = new Date(), rows = S.persons.filter(p => p.isMember && !p.deathDate).map(p => ({ p, x: L.personDues(c, p, S.entries, d) })).sort((a, b) => b.x.overdue.length - a.x.overdue.length || (a.p.fullName < b.p.fullName ? -1 : 1));
    const tot = rows.reduce((a, r) => a + r.x.overdueAmt, 0), n = rows.filter(r => r.x.overdue.length).length;
    return `<div class="head"><h2>Monthly dues</h2><button data-act="sendReminders">Send reminders now</button><button data-act="publishNow">Update the members' list</button></div>
    <div class="card"><div class="kpis"><div><span>Members</span><b class="num">${rows.length}</b></div><div><span>With overdue dues</span><b class="num ${n ? 'bad' : ''}">${n}</b></div><div><span>Overdue in total</span><b class="num ${tot ? 'bad' : ''}">${num(tot)}</b></div><div><span>Due day</span><b class="num">${c.dueDay}</b></div></div>
    <p class="mute xs" style="margin-bottom:0">Reminders go out by themselves on the 1st and after the due date, whenever the Chairman app is opened. Members can always see the list of overdue members on their Home page.</p></div>
    <div class="card"><div class="scroll"><table><tr><th>Member</th><th>Monthly</th><th>Paid months</th><th>Unpaid</th><th>Overdue</th><th>Overdue (Rs)</th><th>Personal fund</th></tr>${rows.map(({ p, x }) => `<tr><td>${esc(p.fullName)}</td><td>${num(L.rateFor(c, p, L.ymOf(d)))}</td><td>${x.paidMonths}</td><td>${x.unpaid.length}</td><td class="${x.overdue.length ? 'r' : ''}">${x.overdue.length}</td><td class="${x.overdueAmt ? 'r' : ''}">${num(x.overdueAmt)}</td><td>${num(x.personal)}</td></tr>`).join('') || '<tr><td colspan="7">No members yet. Members join from Pay › Membership, or in the family record.</td></tr>'}</table></div></div>`;
  };
  ACT.publishNow = async t => { await busy(t, async () => { S.pubDef = null; S.pubFund = null; S.pubFunds = null; S.pubDonors = null; await syncPublic(); toast('Updated for all members.'); }); };
  ACT.sendReminders = async t => {
    if (!window.confirm('Send a reminder to every member who has unpaid dues?')) return;
    const c = cfg(), d = new Date(), by = new Map();
    for (const p of S.persons) { if (!p.isMember || p.deathDate) continue; const x = L.personDues(c, p, S.entries, d); if (!x.unpaid.length) continue; const o = ownerOf(p); if (o) (by.get(o) || by.set(o, []).get(o)).push(`${p.fullName}: ${x.unpaid.length} month(s), ${rs(x.unpaidAmt)}`); }
    for (const [o, lines] of by) await api.notify(o, 'Reminder: unpaid dues', `${lines.join('; ')}. Please pay under Pay › Monthly contribution.`, 'overdue');
    toast(`Reminder sent to ${by.size} member(s).`);
  };

  /* ---------- special pool funds ---------- */
  const fundStat = id => (isAdmin() ? L.specialBalance(S.entries, id) : ((S.pubFunds?.list || []).find(x => x.id === id) || { collected: 0, paidOut: 0, balance: 0, donors: 0 }));
  function fundCard(f, compact) {
    if (f.direct) { watchRaise(f); const s = api.raiseState(f); return `<div class="card tap" data-act="raiseOpen" data-id="${esc(f.id)}" role="button" tabindex="0"><h3 data-notr>🤝 ${esc(f.title)} ${s.open ? tag('Open', 'ok') : tag('Done')}</h3><div class="big num" style="font-size:26px">${rs(s.got)}</div><div class="mute sm"><span>given of</span> ${rs(f.target)}${f.deadline ? ` · <span>until</span> ${esc(fdate(f.deadline))}` : ''}</div></div>`; }
    const b = fundStat(f.id), pct = f.target ? Math.min(100, b.collected / f.target * 100) : 0;
    return `<div class="card"><h3>${f.kind === 'education' ? '🎓 ' : ''}${esc(f.title)} ${f.status === 'collecting' ? tag('Collecting', 'ok') : tag('Closed')}</h3>
      ${f.purpose ? `<p class="sm" style="margin:6px 0">${esc(f.purpose)}</p>` : ''}
      <div class="big num" style="font-size:30px">${rs(b.collected)}</div><div class="mute sm">collected${f.target ? ` of ${rs(f.target)}` : ''} · ${b.donors} donor(s)${b.paidOut ? ` · paid out ${rs(b.paidOut)}` : ''}</div>
      ${f.target ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}${f.deadline ? `<div class="mute xs">Until ${esc(fdate(f.deadline))}</div>` : ''}
      <div class="row" style="margin-top:10px">${f.status === 'collecting' ? `<button class="pri" data-act="payNew" data-kind="pool" data-fund="${esc(f.id)}">Donate</button>` : ''}
      ${isAdmin() && !compact && f.kind === 'education' && f.status === 'collecting' ? `<button data-act="eduPaid" data-id="${esc(f.id)}">Fees paid</button>` : ''}${f.proofImg ? `<details><summary class="sm">Proof of payment</summary><img src="${esc(f.proofImg)}" alt="Paid fee challan" style="max-width:100%;border-radius:8px"></details>` : ''}
      ${isAdmin() && !compact ? `<button data-act="fundPayout" data-id="${esc(f.id)}">Record payout</button><button data-act="fundToggle" data-id="${esc(f.id)}">${f.status === 'collecting' ? 'Close fund' : 'Reopen'}</button>` : ''}</div></div>`;
  }
  ACT.newFund = () => fundDialog();
  function fundDialog(pre = {}) {
    openDialog(`<form data-form="fund" data-poll="${esc(pre.pollId || '')}" class="dlg" style="padding:0"><div class="dh"><h3>New special pool fund</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin:0">Money for one purpose only (for example a big operation or a family emergency). It is collected and kept apart from the common fund. Every member gets a notification.</p>
      ${field('sfT', 'Title', inp('sfT', pre.title || '', 'required'))}${field('sfP', 'What the money is for', `<textarea id="sfP">${esc(pre.purpose || '')}</textarea>`)}
      <div class="fs">${field('sfG', 'Target (Rs, optional)', inp('sfG', pre.target || '', 'type="number" min="0"'))}${field('sfD', 'Collect until (optional)', inp('sfD', '', 'type="date"'))}</div>
      <p class="err" id="sfE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Open the fund</button></div></form>`);
  }
  FORM.fund = async f => {
    const title = $('#sfT').value.trim(); if (!title) return $('#sfE').textContent = 'Write a title.';
    const id = newId('specialFunds'), data = { title, purpose: $('#sfP').value.trim(), target: Math.round(+$('#sfG').value || 0), deadline: $('#sfD').value, status: 'collecting', pollId: f.dataset.poll || '', createdAt: now(), createdBy: uid() };
    await dbApi.set('specialFunds', id, data);
    await api.notify('all', `New special fund: ${title}`, `${data.purpose || 'A fund has been opened for a special purpose.'} You can donate under Pay › Special fund. This money is kept apart from the common fund.`, 'fund');
    closeDialog(); toast('Fund opened. Everyone has been notified.');
  };
  ACT.fundToggle = async t => { const f = S.funds.find(x => x.id === t.dataset.id); await dbApi.update('specialFunds', f.id, { status: f.status === 'collecting' ? 'closed' : 'collecting', ...(f.direct && f.status === 'collecting' ? { raised: raised(f), closedWhy: 'chair', closedAt: now() } : {}) }); if (f.direct) closeDialog(); toast(f.status === 'collecting' ? 'Fund closed.' : 'Fund reopened.'); };
  ACT.fundPayout = t => ctx.entryForm({ type: 'poolPayout', fundId: t.dataset.id });

  /* ---------- polls ---------- */
  VIEWS.polls = () => {
    const polls = S.polls.slice().sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || ts(b.createdAt) - ts(a.createdAt));
    const funds = S.funds.slice().sort((a, b) => (a.status === 'collecting' ? 0 : 1) - (b.status === 'collecting' ? 0 : 1) || ts(b.createdAt) - ts(a.createdAt));
    return `<div class="head"><h2>Polls & special funds</h2>${isAdmin() ? '<button class="pri" data-act="newPoll">+ New poll</button><button data-act="newFund">+ New special fund</button>' : ''}</div>
    <h3 style="margin:4px 0 10px">Polls</h3>
    ${polls.map(pollCard).join('') || '<div class="card"><p class="mute" style="margin:0">No polls yet.</p></div>'}
    ${ctx.X().appealsCard?.() || ''}
    <h3 style="margin:18px 0 10px">Special pool funds</h3>
    <div class="grid">${funds.map(f => fundCard(f)).join('') || '<div class="card"><p class="mute" style="margin:0">No special fund yet. When the family needs money for one special purpose, the Chairman opens a fund here and everyone is notified.</p></div>'}</div>`;
  };
  function pollCard(p) {
    const votes = S.votes[p.id] || [], mine = votes.find(v => v.uid === uid()), seeVotes = isAdmin() || canVote();
    const counts = p.options.map((_, i) => votes.filter(v => v.choice === i).length), total = votes.length;
    const res = p.result;
    return `<div class="card"><div class="head" style="margin-bottom:4px"><h3 style="flex:1">${esc(p.question)}</h3>${p.status === 'open' ? tag('Open', 'ok') : tag('Closed')}${p.fund ? tag('Special fund', 'acc') : ''}${p.refUid ? tag('Membership', 'acc') : ''}</div>
      ${p.details ? `<p class="sm" style="margin:4px 0 8px">${esc(p.details)}</p>` : ''}
      ${p.fund ? `<p class="sm mute" style="margin:0 0 8px">If approved a fund is opened: <b>${esc(p.fund.title)}</b>${p.fund.target ? ', target ' + rs(p.fund.target) : ''}.</p>` : ''}
      ${p.options.map((o, i) => { const n = res ? (res.counts[i] || 0) : counts[i], tot = res ? res.total : total, pct = tot ? n / tot * 100 : 0;
        return `<div class="li" style="padding:8px 0"><div class="t">${esc(o)}${seeVotes || res ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ''}</div><div class="a num">${seeVotes || res ? `${n}` : ''}${p.status === 'open' && canVote() && !mine ? `<button class="pri" style="min-height:36px;margin-left:8px" data-act="vote" data-id="${esc(p.id)}" data-i="${i}">Vote</button>` : ''}${mine && mine.choice === i ? tag('Your vote', 'ok') : ''}</div></div>`; }).join('')}
      <div class="mute xs">${p.closesOn ? 'Closes ' + esc(fdate(p.closesOn)) + ' · ' : ''}${seeVotes ? total + ' vote(s)' : ''}${p.status === 'open' && !canVote() ? ' · Only members with a voting right can vote.' : ''}${res ? ` · Result: ${res.winner >= 0 ? esc(p.options[res.winner]) : 'tie, no decision'}` : ''}</div>
      ${isAdmin() ? `<div class="row" style="margin-top:8px">${p.status === 'open' ? `<button data-act="closePoll" data-id="${esc(p.id)}">Close the poll</button>` : ''}${p.status === 'closed' && p.fund && res?.winner === 0 && !p.fundOpened ? `<button class="pri" data-act="openPollFund" data-id="${esc(p.id)}">Open the fund</button>` : ''}<button class="danger" data-act="delPoll" data-id="${esc(p.id)}">Delete</button></div>` : ''}</div>`;
  }
  ACT.newPoll = (t, ev, pre = {}) => openDialog(`<form data-form="poll" data-ref="${esc(pre.refUid || '')}" class="dlg" style="padding:0"><div class="dh"><h3>New poll</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    ${field('plQ', 'Question', inp('plQ', pre.question || '', 'required'))}${field('plD', 'Details (optional)', `<textarea id="plD">${esc(pre.details || '')}</textarea>`)}
    ${field('plO', 'Answers (one per line)', '<textarea id="plO">Yes\nNo</textarea>')}${field('plC', 'Voting ends on (optional)', inp('plC', '', 'type="date"'))}
    <label class="chk"><input type="checkbox" id="plF"> If the first answer wins, open a special pool fund</label>
    <div id="plFW" class="hidden"><div class="fs">${field('plFT', 'Fund title', inp('plFT', ''))}${field('plFG', 'Target (Rs, optional)', inp('plFG', '', 'type="number"'))}</div>${field('plFP', 'What the money is for', '<textarea id="plFP"></textarea>')}</div>
    <p class="sm mute" style="margin:0">Everybody gets a notification. Only members with a voting right (founders and those who paid the voting fee) can vote, once each.</p>
    <p class="err" id="plE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Start the poll</button></div></form>`,
    () => $('#plF').addEventListener('change', e => $('#plFW').classList.toggle('hidden', !e.target.checked)));
  FORM.poll = async f => {
    const q = $('#plQ').value.trim(), opts = $('#plO').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!q) return $('#plE').textContent = 'Write the question.'; if (opts.length < 2) return $('#plE').textContent = 'Give at least two answers.';
    const data = { question: q, details: $('#plD').value.trim(), options: opts, closesOn: $('#plC').value, status: 'open', refUid: f.dataset.ref || '', createdAt: now(), createdBy: uid() };
    if ($('#plF').checked) { const t = $('#plFT').value.trim(); if (!t) return $('#plE').textContent = 'Write the fund title.'; data.fund = { title: t, purpose: $('#plFP').value.trim(), target: Math.round(+$('#plFG').value || 0) }; }
    await dbApi.set('polls', newId('polls'), data);
    await api.notify('all', `New poll: ${q}`, `${data.fund ? 'A special fund may be opened. ' : ''}Members with a voting right: please vote under Polls & Funds.${data.closesOn ? ' Voting ends ' + fdate(data.closesOn) + '.' : ''}`, 'poll');
    closeDialog(); toast('Poll started. Everyone has been notified.');
  };
  ACT.startVote = t => {
    const u = userById(t.dataset.u); closeDialog();
    ACT.newPoll(t, null, { refUid: u.uid, question: `Accept ${u.name} (${u.userId}) as a member of the fund?`, details: `${u.name} has asked to join. ${STATUSES_TEXT(u)}` });
  };
  const STATUSES_TEXT = u => [L.STATUSES[u.occStatus], u.designation, u.maritalStatus].filter(Boolean).join(', ') + '.';
  ACT.vote = async t => {
    const p = S.polls.find(x => x.id === t.dataset.id); if (!p || p.status !== 'open') return toast('This poll is closed.');
    if (!window.confirm(`Vote "${p.options[+t.dataset.i]}"? You cannot change it later.`)) return;
    await dbApi.setSub('polls', p.id, 'votes', uid(), { uid: uid(), name: S.me.name, choice: +t.dataset.i, at: now() });
    toast('Your vote is recorded.');
  };
  ACT.closePoll = async t => {
    const p = S.polls.find(x => x.id === t.dataset.id), votes = S.votes[p.id] || [];
    const counts = p.options.map((_, i) => votes.filter(v => v.choice === i).length), max = Math.max(...counts), winners = counts.map((n, i) => n === max ? i : -1).filter(i => i >= 0);
    const winner = votes.length && winners.length === 1 ? winners[0] : -1;
    if (!window.confirm(`Close this poll? ${votes.length} vote(s): ${p.options.map((o, i) => o + ' ' + counts[i]).join(', ')}.`)) return;
    await dbApi.update('polls', p.id, { status: 'closed', result: { counts, total: votes.length, winner }, closedAt: now() });
    await api.notify('all', `Poll closed: ${p.question}`, winner >= 0 ? `Result: ${p.options[winner]} (${counts[winner]} of ${votes.length} votes).` : 'There was no clear decision.', 'poll');
    if (p.refUid && winner === 0 && window.confirm('The members voted yes. Approve this applicant now?')) await dbApi.update('users', p.refUid, { status: 'approved', updatedAt: now() });
    toast('Poll closed.');
  };
  ACT.openPollFund = t => { const p = S.polls.find(x => x.id === t.dataset.id); dbApi.update('polls', p.id, { fundOpened: true }).catch(() => {}); fundDialog({ ...p.fund, pollId: p.id }); };
  ACT.delPoll = async t => { if (!window.confirm('Delete this poll and its result?')) return; await dbApi.remove('polls', t.dataset.id); toast('Deleted.'); };

  /* ---------- fund summary for Trustees ---------- */
  VIEWS.fund = () => {
    const live = isAdmin(), c = cfg();
    const f = live ? (() => { const st = L.fundState(c, S.entries); return { common: st.total, reserve: st.reserve, pool: st.pool, budget: st.budget, helped: st.helped, helpCount: st.helpCount, members: S.persons.filter(p => p.isMember && !p.deathDate).length, founders: S.users.filter(u => u.founder).length, Y: st.Y }; })() : S.pubFund;
    if (!f) return `<h2>Fund</h2><div class="card"><p class="mute" style="margin:0">The fund summary is prepared by the Chairman and will appear here soon.</p></div>`;
    return `<h2 style="margin-bottom:12px">Fund available</h2><div class="card"><div class="mute sm">Common fund</div><div class="big num">${rs(f.common)}</div>
     <div class="kpis"><div><span>Reserve (never spent)</span><b class="num">${num(f.reserve)}</b></div><div><span>Help Pool</span><b class="num">${num(f.pool)}</b></div><div><span>${f.Y} help budget left</span><b class="num">${num(f.budget)}</b></div><div><span>Helped in ${f.Y}</span><b class="num">${num(f.helped)}</b></div><div><span>Cases helped in ${f.Y}</span><b class="num">${f.helpCount}</b></div><div><span>Fund members</span><b class="num">${f.members}</b></div><div><span>Trustees</span><b class="num">${f.founders}</b></div></div>
     ${S.pubFund?.updatedAt && !live ? `<p class="mute xs" style="margin-bottom:0">Updated ${esc(fmtTime(S.pubFund.updatedAt))}</p>` : ''}</div>
     <p class="mute sm">Members' personal funds are not part of this number: they belong to the members.</p>`;
  };

  /* ---------- group chat ---------- */
  const chatHtml = m => {
    const mine = m.uid === uid();
    return `<div class="msg ${mine ? 'me' : ''}" data-mid="${esc(m.id)}"><div class="who">${esc(m.name || '')} · ${esc(fmtTime(m.createdAt))}${isAdmin() || mine ? ` <a href="#" data-act="chatDel" data-id="${esc(m.id)}" class="xs">delete</a>` : ''}</div>
      ${m.kind === 'audio' ? `<audio controls preload="none" src="${esc(m.audio)}"></audio>${m.dur ? `<div class="xs mute">${m.dur}s</div>` : ''}` : m.kind === 'image' ? `<img src="${esc(m.image)}" alt="Picture from ${esc(m.name || '')}" style="max-width:100%;border-radius:10px">` : `<div>${esc(m.text).replace(/\n/g, '<br>')}</div>`}</div>`;
  };
  VIEWS.chat = () => {
    S.wantChat?.();   // v9.5: the full chat is loaded only when it is opened
    const pics = isAdmin() || S.me.founder;
    return `<h2 style="margin-bottom:12px">Family chat</h2><div class="card chat"><div id="chatList" class="chatlist">${S.chat.map(chatHtml).join('') || '<p class="mute" id="chatEmpty">No messages yet. Say salam!</p>'}</div>
     <form data-form="chat" class="chatbar"><input id="chText" placeholder="Write a message" maxlength="1000" autocomplete="off" aria-label="Message"><button type="button" id="micBtn" data-act="chatMic" aria-label="Record a voice message">🎤</button>${pics ? '<label class="btn" title="Send a picture" style="min-height:44px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;margin:0">📷<input type="file" id="chImg" accept="image/*" hidden></label>' : ''}<button class="pri">Send</button></form>
     <p class="mute xs" style="margin:8px 0 0">Text and voice messages (up to 60 seconds) for everyone. ${pics ? 'You can also share pictures.' : 'Pictures are shared only by the Chairman and Trustees.'} Videos are not supported: share a link instead.</p></div>`;
  };
  PATCH.chat = () => {
    const l = $('#chatList'); if (!l) return; const near = l.scrollHeight - l.scrollTop - l.clientHeight < 80;
    const have = new Set([...l.querySelectorAll('[data-mid]')].map(n => n.dataset.mid)), want = new Set(S.chat.map(m => m.id));
    l.querySelectorAll('[data-mid]').forEach(n => { if (!want.has(n.dataset.mid)) n.remove(); });
    $('#chatEmpty')?.remove();
    for (const m of S.chat) if (!have.has(m.id)) { const d = document.createElement('div'); d.innerHTML = chatHtml(m); l.append(d.firstElementChild); }
    if (near) l.scrollTop = l.scrollHeight;
  };
  AFTER.chat = () => { const l = $('#chatList'); if (l) l.scrollTop = l.scrollHeight; $('#chImg')?.addEventListener('change', sendImage); };
  const sendMsg = data => dbApi.set('chat', newId('chat'), { uid: uid(), name: S.me.name, createdAt: now(), ...(dbApi.expireIn ? { expireAt: dbApi.expireIn(7) } : {}), ...data });
  FORM.chat = async f => { const t = $('#chText').value.trim(); if (!t) return; await sendMsg({ kind: 'text', text: t }); f.reset(); S.dirtyView = null; };
  async function sendImage(e) {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await compressImage(file, 900, 420000); await sendMsg({ kind: 'image', image: url }); toast('Picture sent.'); } catch (x) { toast('This picture could not be sent.'); }
    e.target.value = '';
  }
  let rec = null;
  ACT.chatMic = async t => {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') return toast('Voice messages are not supported in this browser.');
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast('Please allow the microphone to send a voice message.'); }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 }), chunks = []; let secs = 0;
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    const btn = $('#micBtn'), tick = setInterval(() => { secs++; if (btn) btn.textContent = `⏹ ${secs}s`; if (secs >= 60) mr.stop(); }, 1000);
    mr.onstop = async () => {
      clearInterval(tick); stream.getTracks().forEach(x => x.stop()); rec = null; const b = $('#micBtn'); if (b) b.textContent = '🎤';
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 400000) return toast('That message is too long. Keep it under a minute.');
      if (blob.size < 800) return;
      try { await sendMsg({ kind: 'audio', audio: await blobToUrl(blob), dur: secs }); } catch (e) { toast(friendly(e)); }
    };
    rec = mr; mr.start(); if (btn) btn.textContent = '⏹ 0s'; toast('Recording… press the button again to send.');
  };
  ACT.chatDel = async (t, ev) => { ev.preventDefault(); if (!window.confirm('Delete this message for everybody?')) return; await dbApi.remove('chat', t.dataset.id); };

  return api;
}
