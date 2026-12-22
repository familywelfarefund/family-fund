// v9.5: the "Contributors" wall. Trustees, Advisors and Funders (after the founder offer, anyone who gives Rs 1 lakh or
// more in a year to the common fund) appear with their picture and badge; no amounts. A Funder has no office powers.
// Everyone can hide their picture (name only) under Settings.
export function installFunders(ctx) {
  const { L, S, VIEWS, ACT, dbApi, now, esc, avatar, isAdmin, superAdmin, uid, toast, friendly } = ctx;
  const X = ctx.X;
  // the Chairman's app works out the wall and publishes names, badges and the picture choice only
  let last = '';
  const publish = async () => {
    if (!superAdmin() || !S.users?.length) return;
    const c = ctx.cfg(), Y = new Date().getFullYear(), tw = L.trusteeWindow ? L.trusteeWindow(c) : null, offerOver = !tw || L.todayISO() >= tw.to;
    const gifts = L.giftsByUser(S.entries, Y, pid => ctx.fundOwnerUid?.(ctx.personById(pid) || {}) || '');
    const list = [];
    for (const u of S.users.filter(u => u.status === 'approved' && u.uid !== S.owner?.uid)) {
      const g = gifts.get(u.uid) || 0;
      const badge = u.founder ? 'Trustee' : u.title === 'council' ? 'Advisor' : (offerOver && g >= (+c.founderFee || 100000)) ? 'Funder' : '';
      if (badge) list.push({ uid: u.uid, name: u.name || '', badge, pic: u.wallPic !== false });
    }
    list.sort((a, b) => ['Trustee', 'Advisor', 'Funder'].indexOf(a.badge) - ['Trustee', 'Advisor', 'Funder'].indexOf(b.badge) || a.name.localeCompare(b.name));
    const sig = JSON.stringify(list); if (sig === last) return; last = sig;
    try { await dbApi.set('publicInfo', 'funders', { list, at: now() }); } catch (e) {}
  };
  const wall = () => {
    const list = S.pubFunders?.list || []; if (!list.length) return '';
    return `<div class="card"><h3>Contributors</h3><div class="fwall">${list.map(f => `<div class="fw">${f.pic ? avatar({ uid: f.uid, name: f.name }, 52) : `<span class="fw-ini">${esc((f.name || '?').split(' ').map(w => w[0]).slice(0, 2).join(''))}</span>`}<span class="xs">${esc((f.name || '').split(' ')[0])}</span><span class="fwb fwb-${f.badge.toLowerCase()}">${esc(f.badge)}</span></div>`).join('')}</div></div>`;
  };
  ACT.wallPic = async t => { try { await dbApi.update('users', uid(), { wallPic: !!t.checked, updatedAt: now() }); toast(t.checked ? 'Your picture shows on the contributors wall.' : 'Only your name shows on the wall.'); } catch (e) { toast(friendly(e)); } };
  const base = VIEWS.prefs; VIEWS.prefs = () => (base ? base() : '') + `<div class="card"><h3>Contributors wall</h3><label class="chk"><input type="checkbox" data-act="wallPic"${S.me?.wallPic !== false ? ' checked' : ''}> Show my picture on the contributors wall (if I am on it)</label></div>`;
  let sub = false;
  const afterData = () => { if (!sub && S.me) { sub = true; S.dataUnsub.push(dbApi.listenDoc('publicInfo', 'funders', d => { S.pubFunders = d; ctx.schedule(); }, () => {})); } publish(); };
  return { funderWall: wall, afterData };
}
