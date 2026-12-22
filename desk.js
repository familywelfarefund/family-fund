// My Desk: one place for all the work of everyone with authority in the fund: the Chairman, Trustees,
// Advisors and Verification Officers. Every queue they are responsible for is gathered into one list, sorted by urgency
// and by the time each item is due: files to verify, recommend, vote on or decide; payments to verify; new members;
// loans, scholarships and waivers; kafalat; spending proposals; appeals; Qurbani differences; and the office's own
// proposals and meetings. One click opens the item where the work is done. Simple members do not see My Desk:
// they follow their own files under Withdraw.
import { icon } from './icons.js';

export function installDesk(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdt, toast, friendly, busy, openDialog, closeDialog,
    cfg, uid, isAdmin, superAdmin, isCouncil, canVote, render, schedule, roleLabel, userName } = ctx;
  const X = ctx.X;
  const api = {};
  const H = 36e5, D = 864e5;
  api.hasDesk = () => !!S.me && (isAdmin() || isCouncil() || !!S.me.verifier);
  const DK = { f: 'all', q: '', sel: 0 };
  const reqs = () => (isAdmin() ? S.requests : S.cRequests) || [];

  /* ---------- the work queue ---------- */
  const KIND = { verify: ['Verification', 'verify'], file: ['Case file', 'folder'], vote: ['Vote', 'vote'], decide: ['Decision', 'scale'], payment: ['Payment', 'card'], member: ['New member', 'user'], program: ['Loan / scholarship', 'graduation'], kafalat: ['Kafalat', 'hand'], expense: ['Spending', 'receipt'], appeal: ['Appeal', 'scale'], qurbani: ['Qurbani', 'package'], proposal: ['Proposal', 'proposal'], meeting: ['Meeting', 'video'], poll: ['Poll', 'vote'] };
  const FILTERS = [['all', 'All'], ['urgent', 'Urgent'], ['overdue', 'Overdue'], ['files', 'Case files'], ['money', 'Money'], ['programs', 'Programs'], ['proposals', 'Proposals'], ['meetings', 'Meetings']];
  const GROUP = { verify: 'files', file: 'files', vote: 'files', decide: 'files', payment: 'money', expense: 'money', qurbani: 'money', member: 'files', program: 'programs', kafalat: 'programs', appeal: 'files', proposal: 'proposals', poll: 'proposals', meeting: 'meetings' };
  function queue() {
    const out = [], me = uid(), c = cfg();
    const add = o => out.push({ urgent: false, due: 0, ...o });
    // case files
    const tray = X().inTray?.() || [];
    for (const { r, why } of tray) {
      const st = X().stageOf?.(r), d = X().stageDue?.(r), tl = L.caseTimeline(c, r);
      const k = st === 'verify' ? 'verify' : st === 'vote' ? 'vote' : st === 'chair' ? 'decide' : 'file';
      add({ k, id: r.id, title: `${L.OCC[r.occasion] || 'Support'} for ${r.personName || ''}`, sub: why, amount: r.amountNeeded, due: d?.due || 0, urgent: !!tl.urgent, act: st === 'verify' && !isCouncil() && !isAdmin() ? 'verOpen' : 'openFile', btn: isAdmin() ? (k === 'decide' ? 'Decide' : 'Open') : { verify: 'Verify', vote: 'Vote', decide: 'Decide', file: 'Recommend' }[k], no: X().fileNo?.(r) });
    }
    // a Verification Officer who is not an official: the cases waiting for them
    if (!isCouncil() && !isAdmin() && S.me?.verifier) for (const r of reqs().filter(x => x.status === 'pending' && !x.outside && X().stageOf?.(x) === 'verify' && X().canVerify?.(x))) {
      const d = X().stageDue?.(r); add({ k: 'verify', id: r.id, title: `${L.OCC[r.occasion] || 'Support'} for ${r.personName || ''}`, sub: r.verify?.status === 'docs' ? 'Documents asked: check them when they come' : 'Check the documents and the amount', amount: r.amountNeeded, due: d?.due || 0, act: 'verOpen', btn: 'Verify', no: X().fileNo?.(r) });
    }
    // the Chairman's queues
    if (isAdmin()) {
      for (const p of (S.payments || []).filter(x => x.status === 'pending')) add({ k: 'payment', id: p.id, title: `${L.PAY_KINDS[p.kind] || 'Payment'}: ${p.name || ''}`, sub: `${L.PAY_METHODS[p.method] || ''}${p.txnId ? ' · ' + p.txnId : ''}`, amount: p.amount, due: L.toMs(p.createdAt) + 2 * D, act: 'openPayment', btn: 'Verify' });
      for (const u of (S.users || []).filter(x => x.status === 'pending')) add({ k: 'member', id: u.uid, title: `New account: ${u.name || ''}`, sub: u.email || '', due: (L.toMs(u.createdAt) || Date.now()) + 3 * D, go: 'users', btn: 'Review' });
      for (const k of (X().kafalatDue?.() || [])) add({ k: 'kafalat', id: k.id, title: `Kafalat stipend: ${k.name || ''}`, sub: 'This month\'s stipend is due', amount: k.monthly, due: Date.now() + 5 * D, go: 'kafalat', btn: 'Pay' });
      for (const e of (X().claimsForChair?.() || [])) add({ k: 'expense', id: e.id, title: `Expense claim: ${e.name || ''}`, sub: e.status === 'approved' ? 'Approved: pay it back' : 'Waiting for your approval', amount: e.amount, due: L.toMs(e.at) + 7 * D, go: 'expenses', btn: e.status === 'approved' ? 'Pay back' : 'Decide' });
      for (const s of X().qurbaniOpenDiffs?.() || []) add(s);
      for (const n of X().newsToApprove?.() || []) add({ k: 'member', id: n.id, title: `Family news to approve: ${n.title || ''}`, sub: `Shared by ${n.byName || ''}`, due: L.toMs(n.at) + 2 * D, go: 'board', btn: 'Review' });
    }
    for (const e of (X().claimsForMe?.() || [])) add({ k: 'expense', id: e.id, title: `Expense claim: ${e.name || ''}`, sub: 'Your approval is needed before the Chairman', amount: e.amount, due: L.toMs(e.at) + 5 * D, go: 'expenses', btn: 'Approve' });
    // loans, scholarships and waivers
    for (const g of (S.programs || [])) {
      if (isAdmin() && ['applied', 'queued'].includes(g.status)) add({ k: 'program', id: g.id, title: `${g.kind === 'loan' ? 'Qarz-e-hasna' : 'Scholarship'}: ${g.personName || g.name || ''}`, sub: g.status === 'queued' ? 'Waiting for room in the fund' : (g.putUp ? 'Recommended by an official' : 'New application'), amount: g.amount, due: L.toMs(g.at) + 7 * D, go: 'programs', btn: 'Decide' });
      else if (isAdmin() && g.waiverRec && g.status === 'active') add({ k: 'program', id: g.id, title: `Waiver recommended: ${g.personName || ''}`, sub: `By ${g.waiverRec.name || ''}`, amount: g.waiverRec.amount, due: (g.waiverRec.at || 0) + 7 * D, go: 'programs', btn: 'Decide' });
      else if (!isAdmin() && isCouncil() && g.status === 'applied' && !g.putUp && g.uid !== me) add({ k: 'program', id: g.id, title: `${g.kind === 'loan' ? 'Qarz-e-hasna' : 'Scholarship'}: ${g.personName || g.name || ''}`, sub: 'Waiting for an official\'s recommendation', amount: g.amount, due: L.toMs(g.at) + 7 * D, go: 'programs', btn: 'Recommend' });
    }
    // kafalat proposals
    for (const k of (S.kafalat || []).filter(x => x.status === 'proposed')) if (isAdmin()) add({ k: 'kafalat', id: k.id, title: `Kafalat proposed: ${k.name || ''}`, sub: `Put up by ${userName?.(k.createdBy) || 'an official'}`, amount: k.monthly, due: L.toMs(k.at) + 7 * D, go: 'kafalat', btn: 'Decide' });
    // appeals
    for (const a of (S.objections || []).filter(x => x.status === 'open' && x.uid !== me)) {
      const mineOp = (S.apOpinions?.[a.id] || []).some(o => o.uid === me);
      if (isAdmin()) add({ k: 'appeal', id: a.id, title: `Appeal from ${a.name || ''}`, sub: String(a.aboutTitle || a.text || '').slice(0, 80), due: L.toMs(a.at) + 7 * D, go: 'appeals', btn: 'Decide' });
      else if (S.me?.founder && !mineOp) add({ k: 'appeal', id: a.id, title: `Appeal from ${a.name || ''}`, sub: 'Your opinion as a Trustee', due: L.toMs(a.at) + 5 * D, go: 'appeals', btn: 'Give opinion' });
    }
    // the office's own proposals
    for (const p of props()) {
      const ns = notesOf(p.id), mine = ns.filter(n => n.uid === me);
      if (isAdmin() && ['open', 'vote'].includes(p.status)) add({ k: 'proposal', id: p.id, title: p.title, sub: p.status === 'vote' ? `Voting: ${ns.filter(n => n.choice === 'yes').length} yes, ${ns.filter(n => n.choice === 'no').length} no` : `${ns.length} opinion(s) so far`, amount: p.amount, due: L.toMs(p.at) + 7 * D, act: 'propOpen', btn: 'Decide' });
      else if (p.status === 'open' && p.by !== me && !mine.some(n => n.k === 'op')) add({ k: 'proposal', id: p.id, title: p.title, sub: 'Your opinion is welcome', amount: p.amount, due: L.toMs(p.at) + 7 * D, act: 'propOpen', btn: 'Give opinion' });
      else if (p.status === 'vote' && canVote() && !mine.some(n => n.k === 'vote')) add({ k: 'proposal', id: p.id, title: p.title, sub: 'Your vote is needed', amount: p.amount, due: L.toMs(p.voteAt) + 5 * D, act: 'propOpen', btn: 'Vote' });
    }
    // polls and meetings
    for (const p of (S.polls || []).filter(x => x.status === 'open' && canVote() && !(S.votes?.[x.id] || []).some(v => v.uid === me))) add({ k: 'poll', id: p.id, title: p.question, sub: 'Poll', due: p.closesOn ? Date.parse(p.closesOn) : 0, go: 'polls', btn: 'Vote' });
    for (const m of (X().upcomingMeetings?.() || []).filter(m => new Date(m.when).getTime() - Date.now() < 7 * D)) add({ k: 'meeting', id: m.id, title: m.title, sub: `${m.mins || 60} minutes · called by ${m.byName || ''}`, due: new Date(m.when).getTime(), go: 'meet', btn: 'Open' });
    return out.sort((a, b) => (b.urgent - a.urgent) || ((a.due || 9e15) - (b.due || 9e15)));
  }
  api.deskQueue = queue;
  ACT.dkFiles = (t, ev) => { ev?.preventDefault(); DK.files = !DK.files; render(); };
  api.deskCount = () => api.hasDesk() ? queue().filter(x => x.k !== 'meeting').length : 0;

  /* ---------- the view ---------- */
  const left = ms => { if (!(ms > 1e12)) return ''; const d = ms - Date.now(), a = Math.abs(d), t = a >= D ? `${Math.round(a / D)}d` : a >= H ? `${Math.round(a / H)}h` : `${Math.max(1, Math.round(a / 6e4))}m`; return d < 0 ? `Overdue ${t}` : `Due in ${t}`; };
  const chip = x => x.urgent ? `<span class="chip bad">${icon('alert', 13)} Urgent</span>` : x.due ? `<span class="chip ${x.due < Date.now() ? 'bad' : x.due - Date.now() < D ? 'warn' : ''}">${icon('clock', 13)} ${left(x.due)}</span>` : '';
  const match = (x, q) => !q || `${x.title} ${x.sub} ${x.no || ''}`.toLowerCase().includes(q);
  VIEWS.desk = () => {
    if (!api.hasDesk()) return '<div class="card"><p class="mute">My Desk is for the Chairman, Trustees, Advisors and Verification Officers.</p></div>';
    const all = queue(), q = DK.q.trim().toLowerCase();
    const list = all.filter(x => match(x, q) && (DK.f === 'all' || (DK.f === 'urgent' ? x.urgent : DK.f === 'overdue' ? x.due && x.due < Date.now() && x.k !== 'meeting' : GROUP[x.k] === DK.f)));
    const work = all.filter(x => x.k !== 'meeting'), dueToday = work.filter(x => x.urgent || (x.due && x.due - Date.now() < D)).length, overdue = work.filter(x => x.due && x.due < Date.now()).length;
    const weekAgo = Date.now() - 7 * D, done = Object.values(S.reqRemarks || {}).flat().filter(r => r.uid === uid() && L.toMs(r.at) > weekAgo).length + props().reduce((a, p) => a + notesOf(p.id).filter(n => n.uid === uid() && L.toMs(n.at) > weekAgo).length, 0);
    const office = superAdmin() ? 'Chairman' : roleLabel(S.me) + (S.me?.verifier ? ' · Verification Officer' : '');
    DK.sel = Math.min(DK.sel, Math.max(0, list.length - 1));
    return `<section class="desk">
      <div class="dk-head"><div><div class="xs mute dk-kicker">${esc(cfg().fundName)} · ${esc(office)}</div><h2>My Desk</h2></div>
        <div class="row dk-acts">${isCouncil() || isAdmin() ? `<button class="btn" data-act="propNew">${icon('proposal', 16)} New proposal</button><button class="btn" data-act="meetNew">${icon('calendar', 16)} Schedule meeting</button>` : ''}${isCouncil() && !isAdmin() ? `<button class="btn" data-act="newRequest">${icon('plus', 16)} Offer support</button>` : ''}</div></div>
      ${X().headsCard?.() || ''}
      <div class="dk-stats">${[['Waiting for you', work.length, ''], ['Due today', dueToday, dueToday ? 'warn' : ''], ['Overdue', overdue, overdue ? 'bad' : ''], ['Done this week', done, 'ok']].map(([l, v, k]) => `<div class="dk-stat ${k}"><b class="num">${v}</b><span>${l}</span></div>`).join('')}</div>
      <div class="dk-tools"><label class="dk-search">${icon('search', 16)}<input id="dkQ" placeholder="Search files, names, file numbers" value="${esc(DK.q)}" aria-label="Search My Desk" autocomplete="off"></label>
        <div class="dk-filters" role="tablist">${FILTERS.map(([k, l]) => `<button type="button" role="tab" class="chip ${DK.f === k ? 'on' : ''}" aria-selected="${DK.f === k}" data-act="dkF" data-f="${k}">${l}${k === 'all' ? ` <b>${all.length}</b>` : ''}</button>`).join('')}</div></div>
      <div class="dk-list" role="list">${list.map((x, i) => `<div class="dk-item${i === DK.sel ? ' sel' : ''}${x.urgent ? ' urgent' : ''}" role="listitem" tabindex="0" data-i="${i}" data-act="${esc(x.act || 'dkGo')}" data-id="${esc(x.id)}" data-h="${esc(x.go || '')}">
          <span class="dk-ic k-${x.k}">${icon(KIND[x.k][1], 18)}</span>
          <div class="dk-main"><div class="dk-t"><b>${esc(x.title)}</b>${x.no ? ` <span class="xs mute num">${esc(x.no)}</span>` : ''}</div><div class="xs mute">${esc(KIND[x.k][0])} · ${esc(x.sub || '')}</div></div>
          <div class="dk-side">${x.amount ? `<b class="num">${rs(x.amount)}</b>` : ''}${chip(x)}</div>
          <button type="button" class="btn pri sm dk-btn" data-act="${esc(x.act || 'dkGo')}" data-id="${esc(x.id)}" data-h="${esc(x.go || '')}">${esc(x.btn || 'Open')}</button></div>`).join('') || `<div class="empty">${icon('check', 28)}<p><b>Nothing is waiting for you.</b></p><p class="xs mute">${DK.q || DK.f !== 'all' ? 'Try another filter or search.' : 'New work appears here the moment it reaches your desk.'}</p></div>`}</div>
      ${propCard()}
      ${X().workCards ? `<details class="card dk-files"${DK.files ? ' open' : ''}><summary data-act="dkFiles"><b>${icon('folder', 16)} All files, votes and polls</b> <span class="xs mute">every family's file with its stage</span></summary>${DK.files ? X().workCards() : ''}</details>` : ''}
      <p class="xs mute dk-keys">${icon('help', 13)} Keyboard: <kbd>/</kbd> search · <kbd>j</kbd> <kbd>k</kbd> move · <kbd>Enter</kbd> open</p>
    ${ctx.X?.().healthDesk?.() || ''}</section>`;
  };
  ACT.dkF = t => { DK.f = t.dataset.f; DK.sel = 0; render(); };
  ACT.dkGo = t => { const h = t.dataset.h; if (h) location.hash = h; };
  AFTER.desk = () => {
    $('#dkQ')?.addEventListener('input', e => { DK.q = e.target.value; DK.sel = 0; clearTimeout(api._t); api._t = setTimeout(() => { render(); const el = $('#dkQ'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 200); });
  };
  // keyboard: / search, j and k move, Enter opens (only on My Desk, never while typing)
  addEventListener('keydown', e => {
    if (location.hash.slice(1) !== 'desk' || document.querySelector('dialog[open]')) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
    if (e.key === '/' && !typing) { e.preventDefault(); $('#dkQ')?.focus(); return; }
    if (typing) { if (e.key === 'Escape') document.activeElement.blur(); return; }
    const items = $$('.dk-item'); if (!items.length) return;
    if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); DK.sel = Math.min(items.length - 1, DK.sel + 1); }
    else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); DK.sel = Math.max(0, DK.sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); items[DK.sel]?.querySelector('.dk-btn')?.click(); return; }
    else return;
    items.forEach((el, i) => el.classList.toggle('sel', i === DK.sel)); items[DK.sel]?.focus(); items[DK.sel]?.scrollIntoView?.({ block: 'nearest' });
  });

  /* ---------- proposals: a new rule, a budget, a scheme or a spending item, through opinion → vote → the Chairman ---------- */
  const PK = { rule: 'Amendment of Rules', policy: 'New Policy', budget: 'Budget Proposal', scheme: 'Welfare Scheme', spending: 'Expenditure Proposal', other: 'Miscellaneous' };
  const props = () => (S.proposals || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at));
  const notesOf = id => (S.propNotes || {})[id] || [];
  const watching = {};
  api.watchProposals = () => { for (const p of props()) if (!watching[p.id]) { watching[p.id] = dbApi.listenSub('proposals', p.id, 'notes', d => { (S.propNotes = S.propNotes || {})[p.id] = d.map(n => ({ ...n, k: String(n.id).endsWith('_vote') ? 'vote' : 'op' })); schedule(); }, () => {}); S.dataUnsub.push(() => { watching[p.id]?.(); delete watching[p.id]; }); } };
  const PS = { open: ['Open for opinions', 'acc'], vote: ['Voting', 'warn'], approved: ['Approved', 'ok'], declined: ['Declined', 'bad'] };
  function propCard() {
    if (!(isCouncil() || isAdmin())) return '';
    const list = props().slice(0, 8);
    return `<div class="card"><div class="head"><h3>${icon('proposal', 18)} Proposals</h3><button class="sm" data-act="propNew">${icon('plus', 14)} New</button></div>
      ${list.map(p => { const ns = notesOf(p.id); return `<div class="li tap" data-act="propOpen" data-id="${esc(p.id)}" role="button" tabindex="0"><div class="t"><b data-notr>${esc(p.title)}</b> <span class="tag ${PS[p.status]?.[1] || ''}">${esc(PS[p.status]?.[0] || p.status)}</span><div class="xs mute">${esc(PK[p.kind] || '')} · <span>by</span> <span data-notr>${esc(p.byName || '')}</span> · <span class="dt">${esc(fdt(p.at))}</span> · ${ns.length} <span>note(s)</span></div></div>${p.amount ? `<div class="a num">${rs(p.amount)}</div>` : ''}</div>`; }).join('') || '<p class="mute sm">No proposals yet. Any official can propose a new rule, a budget, a scheme or a spending item.</p>'}</div>`;
  }
  ACT.propNew = () => {
    if (!(isCouncil() || isAdmin())) return;
    openDialog(`<form data-form="propNew" class="dlg" style="padding:0"><div class="dh"><h3>New proposal</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${field('ppT', 'Title', inp('ppT', '', 'maxlength="150"'))}<div class="fs">${field('ppK', 'Kind', `<select id="ppK">${Object.entries(PK).map(([k, l]) => opt(k, l)).join('')}</select>`)}${field('ppA', 'Amount, if any (Rs)', inp('ppA', '', 'type="number" min="0"'))}</div>
      ${field('ppX', 'What you propose and why', '<textarea id="ppX" maxlength="3000" rows="6"></textarea>')}
      <p class="xs mute">The officials give their opinion, the Chairman can put it to a vote of the Trustees and Advisors, and the Chairman decides.</p><p class="err" id="ppErr"></p>
      <div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send to the office</button></div></form>`);
  };
  FORM.propNew = async () => {
    const t = $('#ppT').value.trim(), x = $('#ppX').value.trim(), a = Math.max(0, Math.round(+$('#ppA').value || 0));
    if (!t || !x) return $('#ppErr').textContent = 'Write the title and what you propose.';
    try { const id = newId('proposals'); await dbApi.set('proposals', id, { title: t.slice(0, 150), kind: $('#ppK').value, text: x.slice(0, 3000), amount: a, by: uid(), byName: S.me?.name || '', byTitle: roleLabel(S.me), status: 'open', at: now() }); closeDialog(); toast('Sent to the office.'); }
    catch (e) { $('#ppErr').textContent = friendly(e); }
  };
  ACT.propOpen = t => {
    const p = props().find(x => x.id === t.dataset.id); if (!p) return;
    const ns = notesOf(p.id), me = uid(), myOp = ns.find(n => n.uid === me && n.k === 'op'), myVote = ns.find(n => n.uid === me && n.k === 'vote');
    const yes = ns.filter(n => n.choice === 'yes').length, no = ns.filter(n => n.choice === 'no').length;
    const LBL = { support: '👍 Supports', oppose: '👎 Opposes', comment: '💬 Comment', yes: '✅ Votes yes', no: '❌ Votes no' };
    openDialog(`<div class="dh"><h3 data-notr>${esc(p.title)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="xs mute">${esc(PK[p.kind] || '')} · <span>proposed by</span> <span data-notr>${esc(p.byName || '')}</span> (${esc(p.byTitle || '')}) · <span class="dt">${esc(fdt(p.at))}</span> · <span class="tag ${PS[p.status]?.[1] || ''}">${esc(PS[p.status]?.[0] || '')}</span></div>
      ${p.amount ? `<p><b>Amount</b>: ${rs(p.amount)}</p>` : ''}<div class="info sm" data-notr style="white-space:pre-wrap">${esc(p.text)}</div>
      <h4 style="margin:10px 0 4px">Noting sheet</h4>${ns.slice().sort((a, b) => L.toMs(a.at) - L.toMs(b.at)).map(n => `<div class="li"><div class="t"><b data-notr>${esc(n.name || '')}</b> <span class="xs mute">${esc(n.title || '')}</span> · ${LBL[n.choice] || ''}<div class="sm" data-notr>${esc(n.note || '')}</div><div class="xs mute dt">${esc(fdt(n.at))}</div></div></div>`).join('') || '<p class="mute sm">No notes yet.</p>'}
      ${p.status === 'vote' ? `<p class="sm"><b>${yes}</b> <span>yes</span> · <b>${no}</b> <span>no</span></p>` : ''}
      ${p.chairNote ? `<div class="info sm"><b>Chairman's decision</b>: <span data-notr>${esc(p.chairNote)}</span></div>` : ''}
      ${['open', 'vote'].includes(p.status) ? `<textarea id="pnN" rows="3" maxlength="1000" placeholder="Your remarks" aria-label="Your remarks"></textarea>
        <div class="row" style="margin-top:6px">${p.status === 'open' && !myOp && !isAdmin() ? `<button class="pri" data-act="propNote" data-id="${esc(p.id)}" data-c="support">👍 Support</button><button data-act="propNote" data-id="${esc(p.id)}" data-c="oppose">👎 Oppose</button><button data-act="propNote" data-id="${esc(p.id)}" data-c="comment">💬 Comment</button>` : ''}
        ${p.status === 'vote' && canVote() && !myVote && !isAdmin() ? `<button class="pri" data-act="propNote" data-id="${esc(p.id)}" data-c="yes">✅ Yes</button><button class="danger" data-act="propNote" data-id="${esc(p.id)}" data-c="no">❌ No</button>` : ''}
        ${isAdmin() ? `${p.status === 'open' ? `<button data-act="propVote" data-id="${esc(p.id)}">Put to vote</button>` : ''}<button class="pri" data-act="propDecide" data-id="${esc(p.id)}" data-c="approved">Approve</button><button class="danger" data-act="propDecide" data-id="${esc(p.id)}" data-c="declined">Decline</button>` : ''}</div>` : ''}`);
  };
  ACT.propNote = async t => {
    const id = t.dataset.id, c = t.dataset.c, note = ($('#pnN')?.value || '').trim().slice(0, 1000);
    if (c !== 'yes' && c !== 'no' && !note) return toast('Write your remarks.');
    const vote = c === 'yes' || c === 'no';
    try { await dbApi.setSub('proposals', id, 'notes', uid() + (vote ? '_vote' : '_op'), { uid: uid(), name: S.me?.name || '', title: roleLabel(S.me), choice: c, note, at: now() }); closeDialog(); toast(vote ? 'Your vote is recorded.' : 'Your note is on the proposal.'); }
    catch (e) { toast(friendly(e)); }
  };
  ACT.propVote = async t => {
    const p = props().find(x => x.id === t.dataset.id); if (!p || !window.confirm('Put this proposal to a vote of the Trustees and Advisors?')) return;
    try { await dbApi.update('proposals', p.id, { status: 'vote', voteAt: now() }); for (const u of (S.users || []).filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed)) && u.uid !== uid())) X().notify?.(u.uid, `Your vote is needed: ${p.title}`, 'Open My Desk to vote on the proposal.', 'poll', `pv-${p.id}-${u.uid}`); closeDialog(); toast('The vote is open.'); }
    catch (e) { toast(friendly(e)); }
  };
  ACT.propDecide = async t => {
    const p = props().find(x => x.id === t.dataset.id), c = t.dataset.c, note = ($('#pnN')?.value || '').trim().slice(0, 1000); if (!p) return;
    if (!note) return toast('Write your remarks for the decision.');
    if (!window.confirm(`${c === 'approved' ? 'Approve' : 'Decline'} "${p.title}"?`)) return;
    try { await dbApi.update('proposals', p.id, { status: c, chairNote: note, decidedAt: now() }); if (p.by !== uid()) X().notify?.(p.by, `Your proposal was ${c}: ${p.title}`, note.slice(0, 200), 'info', `pd-${p.id}`); closeDialog(); toast('Decided.'); }
    catch (e) { toast(friendly(e)); }
  };

  /* ---------- meeting minutes ---------- */
  ACT.meetMinutes = t => {
    const m = (X().upcomingMeetings?.() || []).concat(S.meetAll || [], S.meetMine || [], S.meetCouncil || [], S.meetTrustees || []).find(x => x.id === t.dataset.id); if (!m) return;
    openDialog(`<div class="dh"><h3>Minutes: <span data-notr>${esc(m.title)}</span></h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      ${m.note ? `<div class="info sm"><b>Agenda</b>: <span data-notr>${esc(m.note)}</span></div>` : ''}
      <textarea id="mmT" rows="10" maxlength="5000" placeholder="Who attended, what was discussed and decided, who does what by when" aria-label="Minutes">${esc(m.minutes || '')}</textarea>
      <div class="row" style="margin-top:6px"><button type="button" data-act="close">Cancel</button><button class="pri" data-act="meetMinSave" data-id="${esc(m.id)}">Save minutes</button></div>`);
  };
  ACT.meetMinSave = async t => {
    const v = ($('#mmT')?.value || '').trim().slice(0, 5000);
    try { await dbApi.update('meetings', t.dataset.id, { minutes: v, minutesBy: S.me?.name || '', minutesAt: now() }); closeDialog(); toast('Minutes saved.'); } catch (e) { toast(friendly(e)); }
  };

  api.afterData = () => { if (isCouncil() || isAdmin()) api.watchProposals(); };
  return api;
}
