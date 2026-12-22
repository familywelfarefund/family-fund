// v9.5: a parent's support may use their children's personal funds (never a grandchild's).
//  - A grown-up child with their own login allows it in the app first.
//  - An under-18 child, or a grown-up child without their own login: the Chairman's approval covers it.
//  - Every draw is recorded on the child's own ledger with a receipt (done by executePlan).
// Collection famConsents/{requestId}_{personId}: { rid, pid, uid, childName, parentName, occasion, amount, status: asked|ok|no, at, answeredAt }
export function installFamConsent(ctx) {
  const { L, S, ACT, dbApi, now, esc, rs, num, toast, friendly, isAdmin, uid, personById, schedule } = ctx;
  const X = ctx.X, api = {};
  const nm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  // is this family line a child of the person the support is for?
  api.isChildLine = (p, f) => f.rel === 'Child' || (!!p && (nm(f.person.fatherHusbandName) === nm(p.fullName) || nm(f.person.motherName) === nm(p.fullName)));
  // what the child's share needs: 'consent' (adult with own login) or 'chair' (minor or no own login); '' when not a child
  api.childNeed = (p, f) => !api.isChildLine(p, f) ? '' : (f.person.userUid && L.ageOn(f.person.dob) !== '' && L.ageOn(f.person.dob) >= 18 ? 'consent' : 'chair');
  const cid = (rid, pid) => `${rid}_${pid}`;
  api.consentOf = (rid, pid) => (S.famConsents || []).find(x => x.id === cid(rid, pid)) || null;
  // an emergency does not wait for a yes: the share is used unless the child objects before the deadline
  const passed = x => x && x.status === 'asked' && x.emergency && x.deadline && Date.now() > x.deadline;
  api.allowed = x => !!x && (x.status === 'ok' || passed(x) || !!x.override);
  api.refused = r => (S.famConsents || []).filter(x => x.rid === r.id && x.status === 'no' && !x.override).map(x => x.pid);
  api.objections = r => (S.famConsents || []).filter(x => x.rid === r.id && x.status === 'no');
  // v9.5: in a medical emergency the Chairman may use the fund of a child who objected: a matter of life. Reason required, kept for ever, the child is told.
  api.canOverride = r => isAdmin() && r.status === 'pending' && r.occasion === 'medical';
  api.objLines = r => api.objections(r).map(x => `<div class="xs keep ${x.override ? 'warn' : 'bad'}" style="margin:2px 0 0 14px">${esc(x.childName)}: ${x.override ? `<span>objected; the Chairman used the share for the medical emergency</span> (“${esc(x.override.reason)}”)` : '<span>objected, left out of the family share</span>'}${!x.override && api.canOverride(r) ? ` <button type="button" class="sm danger" data-act="fcOver" data-id="${esc(x.id)}" data-r="${esc(r.id)}">⚕️ Use anyway (life emergency)</button>` : ''}</div>`).join('');
  ACT.fcOver = async t => {
    const x = (S.famConsents || []).find(y => y.id === t.dataset.id), r = (S.requests || []).find(y => y.id === t.dataset.r); if (!x || !r || !api.canOverride(r)) return;
    const why = (window.prompt(`${x.childName} objected. Use their share anyway because life is at risk?\nWrite the reason and the medical proof on the file (required).`, '') || '').trim();
    if (why.length < 10) return toast('Write the reason and the proof (at least a short sentence).');
    try { await dbApi.update('famConsents', x.id, { override: { by: uid(), reason: why.slice(0, 300), at: now() } });
      X().notify?.(x.uid, '⚕️ Your share was used for a medical emergency', `${x.parentName}: the Chairman used up to ${rs(x.amount)} from your personal fund although you objected, because life was at risk. Reason: ${why.slice(0, 200)}. It is on your ledger with a receipt.`, 'request', 'fco-' + x.id);
      toast('Recorded. The member is told.'); X().reviewRequest?.(r.id); } catch (e) { toast(friendly(e)); }
  };
  // the tag on the Chairman's plan
  api.tag = (r, p, f) => {
    const need = api.childNeed(p, f); if (!need) return '';
    if (need === 'chair') return ' <span class="tag">Under 18 or no login: your approval covers it</span>';
    const c = api.consentOf(r.id, f.person.id);
    return c?.override ? ' <span class="tag warn">Objected: used for the medical emergency</span>' : c?.status === 'ok' ? ' <span class="tag ok">Allowed by them</span>' : c?.status === 'no' ? ' <span class="tag bad">Objected</span>' : passed(c) ? ' <span class="tag ok">No objection in time</span>' : c?.emergency ? ' <span class="tag warn">Emergency: can object until ' + esc(new Date(c.deadline).toLocaleString()) + '</span>' : ' <span class="tag warn">Waiting for them to allow</span>';
  };
  // used by the approval: grown-up children who have not allowed yet
  api.missing = (r, pl) => {
    const p = personById(r.personId); if (!p || !pl) return [];
    return pl.family.filter(f => f.amount > 0 && api.childNeed(p, f) === 'consent' && !api.allowed(api.consentOf(r.id, f.person.id))).map(f => f.person.fullName);
  };
  // the Chairman's app asks every grown-up child whose fund the plan uses
  const asked = new Set();
  api.job = async () => {
    if (!isAdmin()) return;
    for (const r of S.requests || []) {
      if (r.status !== 'pending' || r.outside || r.giveAmount) continue;
      const p = personById(r.personId), pl = X().planFor?.(r); if (!p || !pl || !pl.usePersonal) continue;
      for (const f of pl.family) {
        if (!(f.amount > 0) || api.childNeed(p, f) !== 'consent') continue;
        const id = cid(r.id, f.person.id); if (asked.has(id) || api.consentOf(r.id, f.person.id)) continue; asked.add(id);
        try {
          const emg = !!L.caseTimeline(ctx.cfg(), r).urgent, hrs = +ctx.cfg().emgObjHours || 24;
          await dbApi.set('famConsents', id, { rid: r.id, pid: f.person.id, uid: f.person.userUid, childName: f.person.fullName, parentName: p.fullName, occasion: r.occasion || '', amount: Math.round(f.amount), status: 'asked', at: now(), ...(emg ? { emergency: true, deadline: Date.now() + hrs * 3600e3 } : {}) });
          X().notify?.(f.person.userUid, emg ? '🚨 Emergency: your parent needs help' : '🤝 Your parent needs help', emg ? `${p.fullName}'s ${L.OCC[r.occasion] || 'support'}: up to ${rs(f.amount)} will come from your personal fund unless you object within ${hrs} hours.` : `${p.fullName}'s ${L.OCC[r.occasion] || 'support'}: up to ${rs(f.amount)} may come from your personal fund. Please allow it or say no in the app.`, 'request', 'fc-' + id);
        } catch (e) {}
      }
    }
  };
  // the child's card on Home
  api.card = () => {
    const mine = (S.famConsents || []).filter(x => x.uid === uid() && x.status === 'asked' && !passed(x));
    return mine.map(x => `<div class="card" style="border-inline-start:4px solid var(--gold)"><h3>🤝 ${esc(x.parentName)} <span>needs help</span></h3>
      <p class="sm" style="margin:6px 0">${esc(L.OCC[x.occasion] || 'Support')}: <span>up to</span> <b>${rs(x.amount)}</b> <span>may come from your personal fund. It is recorded on your own ledger with a receipt.</span></p>
      ${x.emergency ? `<p class="sm bad keep" style="margin:0 0 6px">Emergency: it is used unless you object by ${esc(new Date(x.deadline).toLocaleString())}.</p>` : ''}
      <div class="row"><button class="pri" data-act="fcAns" data-id="${esc(x.id)}" data-v="ok">Allow</button><button data-act="fcAns" data-id="${esc(x.id)}" data-v="no">${x.emergency ? 'Object' : "Don't allow"}</button></div></div>`).join('') + api.myAnswers();
  };
  // the child's own record of what they answered
  api.myAnswers = () => {
    const done = (S.famConsents || []).filter(x => x.uid === uid() && (x.status !== 'asked' || passed(x))).slice(-3);
    return done.length ? `<div class="card"><h3>Shares from my fund for my parents</h3>${done.map(x => `<div class="li"><div class="t"><b>${esc(x.parentName)}</b> <span class="mute xs">${esc(L.OCC[x.occasion] || '')}</span></div><span class="tag ${x.status === 'no' ? 'bad' : 'ok'}">${x.status === 'no' ? (x.override ? 'Used: medical emergency' : 'Objected') : x.status === 'ok' ? 'Allowed' : 'No objection'}</span><div class="a num">${num(x.amount)}</div></div>`).join('')}</div>` : '';
  };
  ACT.fcAns = async t => {
    const x = (S.famConsents || []).find(y => y.id === t.dataset.id); if (!x) return; const v = t.dataset.v === 'ok' ? 'ok' : 'no';
    if (v === 'ok' && !window.confirm(`Allow up to ${rs(x.amount)} from your personal fund for ${x.parentName}?`)) return;
    try { await dbApi.update('famConsents', x.id, { status: v, answeredAt: now() }); if (S.owner?.uid) X().notify?.(S.owner.uid, v === 'ok' ? '✅ A child allowed the family share' : '❌ A child did not allow the family share', `${x.childName} for ${x.parentName}.`, 'request'); toast(v === 'ok' ? 'JazakAllah. Allowed.' : 'Noted.'); schedule(); } catch (e) { toast(friendly(e)); }
  };
  return { fcIsChild: api.isChildLine, fcNeed: api.childNeed, fcOf: api.consentOf, fcTag: api.tag, fcMissing: api.missing, fcCard: api.card, fcRefused: api.refused, fcObjLines: api.objLines, afterData: () => { api.job(); } };
}
