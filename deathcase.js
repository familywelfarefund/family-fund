// v9.5: death cases. The deceased member's PERSONAL fund is divided among the heirs by Shariah (Sunni Hanafi draft, see mirath.js).
// Money given to the common fund stays with the fund. Steps:
//  1. The Chairman records the death with the death certificate (picture). Death help from the common fund can be released at once.
//  2. Two Trustees look at the certificate and confirm the death.
//  3. The Chairman checks the share table (with a scholar) and shows it to the heirs. The heirs have 30 days to object.
//  4. With no open objection after 30 days, the Chairman's app divides the fund by itself: member heirs get their share in their
//     personal fund, the others in cash. Every heir gets the same full receipt in their account.
export function installDeath(ctx) {
  const { L, S, ACT, FORM, $, esc, rs, opt, field, toast, friendly, openDialog, closeDialog, isAdmin, personById, addEntry, fundOwnerUid, now, today, dbApi, uid, fdate, render } = ctx;
  const X = ctx.X, api = {};
  const DAYS = 30, DAY = 86400000;
  const REL = { husband: 'Husband', wives: 'Wife', sons: 'Son', daughters: 'Daughter', father: 'Father', mother: 'Mother', brothers: 'Brother', sisters: 'Sister' };
  const ST = { proof: ['Waiting for 2 Trustees', 'warn'], shares: ['Ready for the share table', 'warn'], waiting: ['Shown to the heirs', ''], held: ['Objection to answer', 'bad'], done: ['Divided', 'ok'] };
  const cases = () => S.deaths || [];
  const caseOf = pid => cases().find(c => c.id === pid);
  const toMs = v => (typeof v === 'number' ? v : L.toMs(v));
  const trustees = () => (S.users || []).filter(u => u.status === 'approved' && u.founder && u.uid !== S.owner?.uid);
  const need = () => Math.min(2, trustees().length);
  const confOf = id => (S.deathConf || []).filter(x => x.caseId === id);
  const objOf = id => (S.deathObj || []).filter(x => x.caseId === id);
  const openObj = id => objOf(id).filter(x => x.status === 'open');
  const daysLeft = c => Math.max(0, Math.ceil((toMs(c.objUntil) - Date.now()) / DAY));
  const notifyAll = (uids, title, body, tag) => { for (const u of new Set(uids.filter(Boolean))) X().notify?.(u, title, body, 'info', `${tag}-${u}`); };
  const officials = () => [S.owner?.uid, ...trustees().map(u => u.uid)];

  /* ---------- 1. the Chairman records the death ---------- */
  ACT.dcStart = t => {
    if (!isAdmin()) return; const p = personById(t.dataset.p); if (!p) return;
    openDialog(`<form data-form="dcStart" class="dlg" style="padding:0" data-p="${esc(p.id)}"><div class="dh"><h3>Record a death: ${esc(p.fullName)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0">Date of death: <b>${esc(fdate(p.deathDate))}</b></p>
      ${field('dcC', 'Death certificate (picture, required)', '<input id="dcC" type="file" accept="image/*" required>')}
      ${field('dcN', 'Note for the Trustees (optional)', '<textarea id="dcN" maxlength="300" rows="2"></textarea>')}
      <p class="sm keep" style="margin:0">Two Trustees will look at the certificate and confirm. Death help from the common fund does not wait for this.</p>
      <p class="err" id="dcE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send to the Trustees</button></div></form>`);
  };
  FORM.dcStart = async f => {
    const p = personById(f.dataset.p), file = $('#dcC').files?.[0], err = $('#dcE');
    if (!p) return; if (!file) return err.textContent = 'Attach the death certificate.';
    let img = ''; try { img = await X().smallPicture(file, 1200, 380000); } catch (e) { return err.textContent = 'This picture could not be read.'; }
    try {
      await dbApi.set('deathCertFiles', p.id, { img, by: uid(), at: now() });
      await dbApi.set('deathCases', p.id, { personId: p.id, name: p.fullName, deathDate: p.deathDate || '', status: need() ? 'proof' : 'shares', note: $('#dcN').value.trim().slice(0, 300), heirUids: [], by: uid(), at: now() });
      notifyAll(trustees().map(u => u.uid), 'Please confirm a death', `The Chairman recorded the death of ${p.fullName}. Please look at the death certificate and confirm.`, `dc-${p.id}`);
      closeDialog(); toast(need() ? 'Sent to the Trustees.' : 'Recorded. There are no Trustees to confirm, so you can go on to the share table.');
    } catch (e) { err.textContent = friendly(e); }
  };

  /* ---------- 2. Trustees confirm ---------- */
  ACT.dcCert = async t => {
    const c = caseOf(t.dataset.c); if (!c) return;
    let img = ''; try { img = (await dbApi.get('deathCertFiles', c.id))?.img || ''; } catch (e) {}
    const conf = confOf(c.id), mine = conf.some(x => x.uid === uid()), canConf = !!S.me?.founder && uid() !== S.owner?.uid && !mine && c.status === 'proof';
    openDialog(`<div class="dh"><h3>Death certificate: ${esc(c.name)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0">Date of death: <b>${esc(fdate(c.deathDate))}</b>${c.note ? `<br><span data-notr>${esc(c.note)}</span>` : ''}</p>
      ${img ? `<img src="${esc(img)}" alt="Death certificate" style="width:100%;border-radius:12px;border:1px solid var(--line)">` : '<p class="mute sm">The picture could not be loaded.</p>'}
      <p class="sm" style="margin:0">Confirmed by: ${conf.map(x => `<b data-notr>${esc(x.name)}</b>`).join(', ') || '—'} (${conf.length}/${need()})</p>
      <div class="row"><button type="button" data-act="close">Close</button>${canConf ? `<button class="pri" data-act="dcConfirm" data-c="${esc(c.id)}">I confirm this death</button>` : ''}</div>`);
  };
  ACT.dcConfirm = async t => {
    const c = caseOf(t.dataset.c); if (!c) return;
    if (!window.confirm(`Confirm that ${c.name} has died, as the certificate shows?`)) return;
    try { await dbApi.set('deathConfirms', `${c.id}_${uid()}`, { caseId: c.id, uid: uid(), name: S.me?.name || '', at: now() }); X().notify?.(S.owner?.uid, 'A Trustee confirmed a death', `${S.me?.name} confirmed the death of ${c.name}.`, 'info', `dcc-${c.id}-${uid()}`); closeDialog(); toast('Thank you. Your confirmation is recorded.'); }
    catch (e) { toast(friendly(e)); }
  };

  /* ---------- 3. share table shown to the heirs ---------- */
  // called by mirath.js when the Chairman confirms the table
  api.dcPublish = async (p, rows, warnings) => {
    const c = caseOf(p.id);
    if (!c || !['shares', 'waiting', 'held'].includes(c.status)) throw new Error('First record the death with the certificate, and let two Trustees confirm it.');
    const shares = rows.map(x => { const hp = x.id ? personById(x.id) : null, how = x.how === 'move' && hp?.isMember ? 'move' : 'cash'; return { name: x.name, rel: REL[x.key] || '', personId: x.id || '', uid: hp ? (fundOwnerUid(hp) || '') : '', how, amount: x.v, fr: x.fr || '' }; });
    const total = shares.reduce((a, x) => a + x.amount, 0), until = Date.now() + DAYS * DAY;
    await dbApi.update('deathCases', p.id, { status: 'waiting', shares, total, heirs: shares.length, heirUids: [...new Set(shares.map(x => x.uid).filter(Boolean))], warnings: (warnings || []).slice(0, 6), objUntil: until, publishedAt: now(), publishCount: (c.publishCount || 0) + 1, confirmedBy: confOf(p.id).map(x => x.name) });
    for (const o of openObj(p.id)) await dbApi.update('deathObjections', o.id, { status: 'answered', reply: 'The Chairman changed the share table.', answeredAt: now() }).catch(() => {});
    notifyAll([...shares.map(x => x.uid), ...trustees().map(u => u.uid)], 'Inheritance shares', `The share table for the late ${p.fullName} (${rs(total)}, ${shares.length} heirs) is ready to see. If anything is wrong, you can object within ${DAYS} days.`, `dcp-${p.id}-${(c.publishCount || 0) + 1}`);
  };

  /* ---------- heirs object ---------- */
  ACT.dcObject = t => {
    const c = caseOf(t.dataset.c); if (!c) return;
    openDialog(`<form data-form="dcObject" class="dlg" style="padding:0" data-c="${esc(c.id)}"><div class="dh"><h3>Object to the shares</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0">Inheritance of the late <b data-notr>${esc(c.name)}</b>. The division waits until the Chairman answers you.</p>
      ${field('doT', 'What is wrong (required)', '<textarea id="doT" maxlength="500" rows="3" required placeholder="e.g. an heir is missing, a relation is wrong"></textarea>')}
      <p class="err" id="doE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Send</button></div></form>`);
  };
  FORM.dcObject = async f => {
    const c = caseOf(f.dataset.c), txt = $('#doT').value.trim(); if (!c) return;
    if (txt.length < 5) return $('#doE').textContent = 'Write what is wrong.';
    try { await dbApi.set('deathObjections', `${c.id}_${uid()}_${Date.now()}`, { caseId: c.id, uid: uid(), name: S.me?.name || '', text: txt.slice(0, 500), status: 'open', at: now() }); X().notify?.(S.owner?.uid, 'Objection to inheritance shares', `${S.me?.name}: ${txt.slice(0, 120)} (late ${c.name})`, 'info', `dco-${c.id}-${uid()}-${Date.now()}`); closeDialog(); toast('Sent. The division waits for the Chairman\'s answer.'); }
    catch (e) { $('#doE').textContent = friendly(e); }
  };
  ACT.dcKeep = async t => {
    const o = (S.deathObj || []).find(x => x.id === t.dataset.o); if (!o) return;
    const why = window.prompt('Your answer to the heir (why the shares stay as they are)'); if (!why || !why.trim()) return;
    try {
      await dbApi.update('deathObjections', o.id, { status: 'dismissed', reply: why.trim().slice(0, 300), answeredAt: now() });
      const c = caseOf(o.caseId);
      if (c && c.status === 'held' && openObj(o.caseId).filter(x => x.id !== o.id).length === 0) await dbApi.update('deathCases', c.id, { status: 'waiting', objUntil: Math.max(toMs(c.objUntil), Date.now() + 3 * DAY) });
      X().notify?.(o.uid, 'Answer to your objection', `The late ${o.caseId && c ? c.name : ''}: ${why.trim().slice(0, 200)}`, 'info', `dck-${o.id}`);
      toast('Answered.');
    } catch (e) { toast(friendly(e)); }
  };

  /* ---------- 4. division after 30 days (runs in the Chairman's app) ---------- */
  async function divide(c) {
    const p = personById(c.personId); if (!p) return;
    const bal = Math.round(ctx.personalOf(p));
    if (bal < c.total) { if (!c.lowWarned) { await dbApi.update('deathCases', c.id, { lowWarned: true }); X().notify?.(S.owner?.uid, 'Inheritance on hold', `The personal fund of the late ${c.name} now holds ${rs(bal)}, less than the ${rs(c.total)} in the share table. Please check the table again.`, 'info', `dclow-${c.id}`); } return; }
    const code = 'INH-' + c.id.slice(0, 6).toUpperCase() + '-' + today().replace(/-/g, ''), ids = [], run = c.publishCount || 1;
    for (const [i, x] of c.shares.entries()) {
      const k = `inh-${c.id}-${run}-${i}`;
      if (x.how === 'move' && x.personId) {
        ids.push(await addEntry({ id: k + '-o', type: 'inheritOut', amount: x.amount, personId: c.id, forPersonId: x.personId, forPersonName: x.name, receiptNo: code, note: `Inheritance ${code}: to ${x.name}` }));
        ids.push(await addEntry({ id: k + '-i', type: 'inheritIn', amount: x.amount, personId: x.personId, forPersonId: c.id, forPersonName: c.name, receiptNo: code, note: `Inheritance from the late ${c.name} (${code})` }));
      } else ids.push(await addEntry({ id: k + '-c', type: 'inheritPaid', amount: x.amount, personId: c.id, forPersonId: x.personId || '', forPersonName: x.name, receiptNo: code, note: `Inheritance ${code}: paid in cash to ${x.name}${p.nominee?.name ? ' through ' + p.nominee.name : ''}` }));
    }
    await dbApi.update('deathCases', c.id, { status: 'done', receiptNo: code, doneAt: now(), entryIds: ids.filter(Boolean) });
    notifyAll([...c.heirUids, ...officials()], 'Inheritance receipt', `The personal fund of the late ${c.name} (${rs(c.total)}) has been divided between ${c.heirs} heirs. Receipt ${code}: open it under Home to see every share.`, `dcd-${c.id}`);
  }
  let busyJob = false;
  api.afterData = () => {
    if (!isAdmin() || busyJob || !S.deaths) return; busyJob = true;
    setTimeout(async () => {
      try {
        for (const c of cases()) {
          if (c.status === 'proof' && confOf(c.id).length >= need()) { await dbApi.update('deathCases', c.id, { status: 'shares', confirmedBy: confOf(c.id).map(x => x.name) }); X().notify?.(S.owner?.uid, 'Death confirmed', `Two Trustees confirmed the death of ${c.name}. You can now make the share table under Account transfers.`, 'info', `dcok-${c.id}`); }
          else if (c.status === 'waiting' && openObj(c.id).length) await dbApi.update('deathCases', c.id, { status: 'held' });
          else if (c.status === 'waiting' && Date.now() >= toMs(c.objUntil)) await divide(c);
        }
      } catch (e) { console.error(e); } finally { busyJob = false; }
    }, 3500);
  };

  /* ---------- the receipt: the same for every heir ---------- */
  const rcptHtml = c => `<div class="receipt print-area"><div class="rh"><div style="font-weight:700;font-size:18px">${esc((ctx.cfg().fundName || '').toUpperCase())}</div><div style="color:#5b5f66;font-size:13px">INHERITANCE RECEIPT</div></div>
    <div class="kv"><span>Receipt no.</span><span>${esc(c.receiptNo || '—')}</span><span>The late</span><span data-notr>${esc(c.name)}</span><span>Date of death</span><span>${esc(fdate(c.deathDate))}</span>
     <span>Divided on</span><span>${esc(c.doneAt ? fdate(new Date(toMs(c.doneAt)).toISOString().slice(0, 10)) : 'Not yet: ' + daysLeft(c) + ' day(s) left to object')}</span><span>Total amount</span><span><b>${rs(c.total || 0)}</b></span><span>Number of heirs</span><span>${c.heirs || 0}</span>
     ${(c.confirmedBy || []).length ? `<span>Death confirmed by</span><span data-notr>${esc(c.confirmedBy.join(', '))}</span>` : ''}</div>
    <div class="scroll" style="margin-top:10px"><table><tr><th>Heir</th><th>Share</th><th>Amount</th><th>How</th></tr>${(c.shares || []).map(x => `<tr><td style="white-space:normal"><span data-notr>${esc(x.name)}</span> <span class="xs mute">${esc(x.rel)}</span></td><td>${esc(x.fr)}</td><td class="num">${rs(x.amount)}</td><td>${x.how === 'move' ? 'Into their personal fund' : 'Cash'}</td></tr>`).join('')}</table></div>
    <p class="xs" style="margin:10px 0 0;color:#5b5f66">Only the personal fund of the late member is divided. Money given to the common fund stays with the fund. Shares worked out by Sunni Hanafi rules and checked by the Chairman.</p>
    <div style="display:flex;justify-content:space-between;margin-top:24px;font-size:12px;color:#5b5f66"><span>______________<br>Chairman</span><span>______________<br>Received by</span></div></div>`;
  const rcptText = c => [ctx.cfg().fundName, 'INHERITANCE RECEIPT', `Receipt: ${c.receiptNo || '-'}`, `The late ${c.name}, died ${fdate(c.deathDate)}`, `Total: ${rs(c.total || 0)} · Heirs: ${c.heirs || 0}`, ...(c.shares || []).map(x => `${x.name} (${x.rel}) ${x.fr}: ${rs(x.amount)}, ${x.how === 'move' ? 'into personal fund' : 'cash'}`), 'Only the personal fund is divided; the common fund stays with the fund.'].join('\n');
  ACT.dcRcpt = t => {
    const c = caseOf(t.dataset.c); if (!c) return;
    const mine = (c.heirUids || []).includes(uid()), canObj = mine && c.status === 'waiting' && Date.now() < toMs(c.objUntil) && !objOf(c.id).some(x => x.uid === uid() && x.status === 'open');
    openDialog(`<div class="dh"><h3>${c.status === 'done' ? 'Inheritance receipt' : 'Inheritance shares'}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>${rcptHtml(c)}
      ${(c.warnings || []).map(w => `<p class="sm warn" style="margin:0">${esc(w)}</p>`).join('')}
      <div class="row"><button class="pri" data-act="print">Print / PDF</button><button data-act="dcShare" data-c="${esc(c.id)}">Share</button>${canObj ? `<button data-act="dcObject" data-c="${esc(c.id)}">Object</button>` : ''}</div>`);
  };
  ACT.dcShare = async t => {
    const c = caseOf(t.dataset.c); if (!c) return; const txt = rcptText(c);
    try { if (navigator.share) await navigator.share({ title: 'Inheritance receipt', text: txt }); else { await navigator.clipboard.writeText(txt); toast('Copied. Paste it in WhatsApp or a message.'); } } catch (e) {}
  };

  /* ---------- cards ---------- */
  // Home: heirs see their case; Trustees see deaths to confirm
  api.deathCard = () => {
    const out = [];
    for (const c of cases()) {
      const heir = (c.heirUids || []).includes(uid());
      if (S.me?.founder && uid() !== S.owner?.uid && c.status === 'proof' && !confOf(c.id).some(x => x.uid === uid()))
        out.push(`<div class="li"><div class="t"><b>Please confirm a death</b><div class="xs mute"><span data-notr>${esc(c.name)}</span> · ${esc(fdate(c.deathDate))}</div></div><button class="sm pri" data-act="dcCert" data-c="${esc(c.id)}">See the certificate</button></div>`);
      else if (heir && (c.status === 'waiting' || c.status === 'held'))
        out.push(`<div class="li"><div class="t"><b>Inheritance shares</b><div class="xs mute"><span>The late</span> <span data-notr>${esc(c.name)}</span> · ${rs(c.total)} · ${daysLeft(c)} <span>day(s) left to object</span></div></div><button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">See</button></div>`);
      else if (heir && c.status === 'done' && Date.now() - toMs(c.doneAt) < 120 * DAY)
        out.push(`<div class="li"><div class="t"><b>Inheritance receipt</b><div class="xs mute"><span>The late</span> <span data-notr>${esc(c.name)}</span> · ${rs(c.total)} · ${esc(c.receiptNo || '')}</div></div><button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">Open</button></div>`);
    }
    return out.length ? `<div class="card"><h3>🕊️ Inheritance</h3>${out.join('')}</div>` : '';
  };
  // My family: every inheritance receipt of this person, kept for good
  api.deathRcpts = () => {
    const l = cases().filter(c => (c.heirUids || []).includes(uid()));
    return l.length ? `<div class="card"><h3>🕊️ Inheritance</h3>${l.map(c => `<div class="li"><div class="t"><b data-notr>${esc(c.name)}</b> <span class="xs mute">${rs(c.total || 0)}</span></div><span class="tag ${ST[c.status]?.[1] || ''}">${esc(ST[c.status]?.[0] || '')}</span><button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">Open</button></div>`).join('')}</div>` : '';
  };
  // Account transfers (Chairman): one row per deceased member
  api.deathAdmin = () => {
    const dead = S.persons.filter(p => p.deathDate && p.isMember).sort((a, b) => (a.deathDate < b.deathDate ? 1 : -1));
    if (!dead.length) return '<p class="mute sm" style="margin:0">No death recorded. Record the date of death in the person\'s family record first.</p>';
    return dead.map(p => {
      const c = caseOf(p.id), bal = Math.round(ctx.personalOf(p)), st = c ? ST[c.status] : null, conf = c ? confOf(c.id).length : 0, objs = c ? openObj(c.id) : [];
      const step = !c ? (bal > 0 ? `<button class="sm pri" data-act="dcStart" data-p="${esc(p.id)}">Record the death</button>` : '')
        : c.status === 'proof' ? `<span class="xs mute">${conf}/${need()} <span>confirmed</span></span> <button class="sm" data-act="dcCert" data-c="${esc(c.id)}">Certificate</button>`
        : c.status === 'shares' ? `<button class="sm pri" data-act="mirath" data-p="${esc(p.id)}">Make the share table</button>`
        : c.status === 'waiting' ? `<span class="xs mute">${daysLeft(c)} <span>day(s) left, then it divides by itself</span></span> <button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">Table</button><button class="sm" data-act="mirath" data-p="${esc(p.id)}">Change</button>`
        : c.status === 'held' ? `<button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">Table</button><button class="sm" data-act="mirath" data-p="${esc(p.id)}">Change the shares</button>`
        : `<button class="sm" data-act="dcRcpt" data-c="${esc(c.id)}">Receipt</button>`;
      const help = !c || c.status !== 'done' ? `<button class="sm" data-act="emgNew" data-o="death" data-p="${esc(p.id)}">🚨 Emergency release</button>` : '';
      return `<div class="li" style="flex-wrap:wrap"><div class="t"><b data-notr>${esc(p.fullName)}</b> <span class="xs mute"><span>died</span> ${esc(fdate(p.deathDate))} · <span>personal fund</span> ${rs(c?.status === 'done' ? 0 : bal)}</span>${st ? ` <span class="tag ${st[1]}">${esc(st[0])}</span>` : ''}
        ${objs.map(o => `<div class="info" style="margin-top:6px"><b data-notr>${esc(o.name)}</b>: <span data-notr>${esc(o.text)}</span><div class="row" style="margin-top:6px"><button class="sm" data-act="dcKeep" data-o="${esc(o.id)}">Keep the shares and answer</button></div></div>`).join('')}</div>
        <div class="row" style="gap:6px">${help}${step}</div></div>`;
    }).join('');
  };
  return api;
}
