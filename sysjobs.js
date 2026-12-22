// v9.5: the timers of the case files also run when a Trustee opens the app, not only the Chairman, so a file never waits
// because the Chairman has not opened the app. A shared marker (system/jobLock) makes sure only one app runs them at a time.
// What a Trustee's app does: a file whose time at a desk ran out moves on (verification overdue: flagged, then to the
// Chairman; Advisors' time out: to the Chairman), and a vote whose time ran out, or where everyone voted, is counted.
// Everything else (notices, account health, backups, money) stays with the Chairman's app, which holds the full books.
export function installSysJobs(ctx) {
  const { L, S, dbApi, now, isAdmin, uid, newId } = ctx;
  const X = ctx.X, LOCK_MIN = 15;
  let t = null, running = false;
  const isTrustee = () => !isAdmin() && !!S.me?.founder && S.me?.status === 'approved' && !S.viewAs;
  async function takeLock() {
    try { const l = await dbApi.get('system', 'jobLock'); if (l && l.by !== uid() && Date.now() - (+l.at || 0) < LOCK_MIN * 60e3) return false;
      await dbApi.set('system', 'jobLock', { at: Date.now(), by: uid() }); return true; } catch (e) { return false; }
  }
  async function claimActing() {
    const seen = S.chairSeen, ord = S.actOrder; if (!seen || !ord || !S.me?.founder || isAdmin()) return;
    const days = +(S.cfgRaw?.actingDays || 15), away = Date.now() - L.toMs(seen.at), i = ['first', 'second', 'third'].findIndex(k => ord[k] === uid());
    const marked = (+seen.awayUntil || 0) > Date.now();
    if (i < 0 || !(marked || away > (days + 3 * i) * 864e5)) return;
    if (S.acting?.uid && S.acting.uid !== uid()) return;   // someone more senior already holds it
    if (S.acting?.uid === uid() && S.me?.acting) return;
    try { await dbApi.set('system', 'acting', { uid: uid(), name: S.me?.name || '', at: now() }); await dbApi.update('users', uid(), { role: 'admin', acting: true, actingAt: now(), updatedAt: now() }); X().notify?.('all', 'Acting Chairman', `${S.me?.name || ''} holds the Chairman's office while the Chairman is away. It returns to the Chairman as soon as he is back.`, 'info', 'act-' + uid() + '-' + new Date().toISOString().slice(0, 10)); } catch (e) {}
  }
  async function run() {
    if (running) return; running = true;
    try {
      await claimActing();
      if (isAdmin()) { try { await dbApi.set('system', 'jobLock', { at: Date.now(), by: uid() }); } catch (e) {} return; }   // the Chairman's own job does the rest
      if (!isTrustee() || !(await takeLock())) return;
      const c = ctx.cfg(), D = 864e5;
      for (const r of (S.cRequests || S.requests || []).filter(x => x.status === 'pending' && !x.outside)) {
        if ((r.excl || []).includes(uid()) || r.uid === uid()) continue;   // never on a file of their own or their family
        const tl = L.caseTimeline(c, r), d = X().stageDue?.(r);
        const note = async text => { try { await dbApi.setSub('requests', r.id, 'remarks', newId('remarks'), { uid: uid(), name: 'System', title: 'Time limit', action: 'comment', note: text, amount: 0, at: now() }); } catch (e) {} };
        try {
          if (r.vote?.status === 'open') {
            const voters = r.vote.voters || [], vs = (S.reqVotes?.[r.id] || []).filter(v => voters.includes(v.uid) && (v.choice === 'yes' || v.choice === 'no'));
            if ((d?.k === 'vote' && d.over) || (voters.length && vs.length >= voters.length)) { await X().decideVote?.(r, true); await note(vs.length >= voters.length ? 'Everyone voted; the votes were counted.' : 'The voting time ran out; the votes given so far decide.'); }
            continue;
          }
          if (!d || !d.over || r.toChair) continue;
          if (d.k === 'verify') {
            if (!r.escalate?.verify) await dbApi.update('requests', r.id, { escalate: { ...(r.escalate || {}), verify: true }, updatedAt: now() });
            else if (tl.urgent || Date.now() > d.due + (+tl.days.verify || 1) * D) { await dbApi.update('requests', r.id, { toChair: { from: 'Verification', at: now() }, updatedAt: now() }); await note('The time for verification ran out: the file went to the Chairman.'); }
          } else if (d.k === 'review') { await dbApi.update('requests', r.id, { toChair: { from: 'Advisors', at: now() }, updatedAt: now() }); await note('The time at the Advisors\' desk ran out: the file went to the Chairman.'); }
        } catch (e) { /* a rule refused one step; the Chairman's app will do it */ }
      }
    } finally { running = false; }
  }
  const afterRender = () => {
    const on = !!S.me?.acting && S.me?.role === 'admin', el = document.getElementById('actStrip');
    if (on && !el) { const d = document.createElement('div'); d.id = 'actStrip'; d.className = 'viewstrip'; d.textContent = 'You are the acting Chairman while the Chairman is away. It ends when he is back.'; document.body.prepend(d); }
    else if (!on && el) el.remove();
  };
  return { afterData: () => { clearTimeout(t); t = setTimeout(run, 5000); }, afterRender };
}
