// Islamic inheritance (mirath / fara'id), Sunni Hanafi, for the personal fund of a member who has died.
// This is a DRAFT calculation for the Chairman. The Chairman checks it with a scholar, can change heirs and shares, then confirms.
// Covered: husband / wives, sons, daughters, father, mother, full brothers and sisters (with 'awl and radd).
// Not covered (shown as a warning): grandchildren, grandparents, half or uterine siblings, nephews, uncles and other
// distant relatives, a will (wasiyyah, up to 1/3), debts, a missing person, an unborn child.

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const F = (n, d = 1) => { const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => F(a.n * b.n, a.d * b.d);
const div = (a, b) => F(a.n * b.d, a.d * b.n);
const val = a => a.n / a.d;
export const frac = a => `${a.n}/${a.d}`;

// heirs: { deceasedGender: 'Male'|'Female', husband: 0|1, wives: n, sons, daughters, father: 0|1, mother: 0|1, brothers, sisters }
// returns { shares: [{ key, count, each: frac, total: frac, note }], warnings: [] }
export function hanafiShares(h) {
  const out = [], warn = [];
  const kids = (h.sons || 0) + (h.daughters || 0), sibs = (h.brothers || 0) + (h.sisters || 0);
  const fixed = {};
  // spouse
  if (h.deceasedGender === 'Female' && h.husband) fixed.husband = kids ? F(1, 4) : F(1, 2);
  if (h.deceasedGender === 'Male' && h.wives) fixed.wives = kids ? F(1, 8) : F(1, 4);
  // mother
  if (h.mother) fixed.mother = (kids || sibs >= 2) ? F(1, 6) : F(1, 3);
  // father: 1/6 with children; with only daughters he also takes the residue
  if (h.father && kids) fixed.father = F(1, 6);
  // daughters without sons
  if (h.daughters && !h.sons) fixed.daughters = h.daughters === 1 ? F(1, 2) : F(2, 3);
  // full sisters: only if no son, no father, no brother, no daughter
  const sistersBlocked = h.sons || h.father;
  if (h.sisters && !sistersBlocked && !h.brothers && !h.daughters) fixed.sisters = h.sisters === 1 ? F(1, 2) : F(2, 3);
  // 'Umariyyatan: spouse + father + mother (no children, fewer than two siblings): mother gets 1/3 of what remains after the spouse
  const spouseShare = fixed.husband || fixed.wives;
  if (h.father && h.mother && spouseShare && !kids && sibs < 2) fixed.mother = mul(F(1, 3), sub(F(1), spouseShare));
  let sum = Object.values(fixed).reduce((a, b) => add(a, b), F(0));
  // 'awl: fixed shares are more than the whole
  if (val(sum) > 1 + 1e-9) { for (const k of Object.keys(fixed)) fixed[k] = div(fixed[k], sum); warn.push('The fixed shares were more than the whole, so all were reduced in proportion (\'awl).'); sum = F(1); }
  let rest = sub(F(1), sum);
  // residuaries ('asabah)
  let resid = null;
  if (h.sons) resid = { units: [['sons', h.sons, 2], ['daughters', h.daughters || 0, 1]] };
  else if (h.father) resid = { units: [['father', 1, 1]] };
  else if (h.brothers && !sistersBlocked) resid = { units: [['brothers', h.brothers, 2], ['sisters', h.sisters || 0, 1]] };
  else if (h.sisters && !sistersBlocked && h.daughters) resid = { units: [['sisters', h.sisters, 1]] };   // sisters with daughters take the rest
  const tot = {};
  for (const [k, v] of Object.entries(fixed)) tot[k] = v;
  if (val(rest) > 1e-9) {
    if (resid) {
      const parts = resid.units.reduce((a, [, n, w]) => a + n * w, 0);
      for (const [k, n, w] of resid.units) if (n) tot[k] = add(tot[k] || F(0), mul(rest, F(n * w, parts)));
    } else {
      // radd: the rest goes back to the fixed heirs except the husband or wife (Hanafi)
      const others = Object.keys(fixed).filter(k => k !== 'husband' && k !== 'wives');
      if (others.length) { const base = others.reduce((a, k) => add(a, fixed[k]), F(0)); for (const k of others) tot[k] = add(tot[k], mul(rest, div(fixed[k], base))); warn.push('The remainder was returned to the heirs in proportion (radd).'); }
      else { warn.push('Part of the fund has no heir among the close family recorded here. Ask a scholar: distant relatives may inherit it.'); tot.unassigned = rest; }
    }
  }
  const COUNT = { husband: h.husband ? 1 : 0, wives: h.wives || 0, sons: h.sons || 0, daughters: h.daughters || 0, father: h.father ? 1 : 0, mother: h.mother ? 1 : 0, brothers: h.brothers || 0, sisters: h.sisters || 0, unassigned: 1 };
  for (const [k, t] of Object.entries(tot)) { if (val(t) <= 1e-12) continue; const c = COUNT[k] || 1; out.push({ key: k, count: c, total: t, each: div(t, F(c)) }); }
  if (h.sisters && sistersBlocked) warn.push('Brothers and sisters do not inherit when there is a son or the father.');
  if (h.brothers && sistersBlocked) warn.push('Brothers and sisters do not inherit when there is a son or the father.');
  return { shares: out, warnings: [...new Set(warn)] };
}

// Split rupees by fractions; whole rupees, the rounding difference goes to the largest share
export function splitRupees(amount, list) {
  const raw = list.map(x => ({ ...x, v: Math.floor(amount * x.f) }));
  let left = amount - raw.reduce((a, x) => a + x.v, 0);
  for (const x of raw.slice().sort((a, b) => b.f - a.f)) { if (left <= 0) break; x.v++; left--; }
  return raw;
}

export function installMirath(ctx) {
  const { L, S, ACT, FORM, $, $$, esc, rs, num, opt, field, inp, toast, friendly, busy, openDialog, closeDialog, isAdmin, personById, addEntry, fundOwnerUid, now, today, dbApi, uid } = ctx;
  const X = ctx.X, api = {};
  const KEYREL = { husband: 'Husband', wives: 'Wife', sons: 'Son', daughters: 'Daughter', father: 'Father', mother: 'Mother', brothers: 'Brother', sisters: 'Sister', unassigned: 'Not assigned' };

  /* ---------- nominee: the person who receives the money for the heirs ---------- */
  api.nomineeBox = p => {
    const fam = L.immediateFamily(p, S.persons, S.households);
    const cur = p.nominee || {};
    return `<div class="info" id="nomWrap"><b>Nominee</b><p class="xs mute" style="margin:2px 0 6px"><b>${esc(p.fullName)}</b> · On death, the personal fund is divided among the heirs by Islamic inheritance. The nominee receives it and hands it over to the heirs.</p>
      <div class="fs">${field('nomP', 'Nominee from the family', `<select id="nomP">${opt('', '— choose —', cur.personId || '')}${fam.map(f => opt(f.person.id, f.person.fullName, cur.personId || '')).join('')}${opt('other', 'Someone else', cur.personId ? '' : cur.name ? 'other' : '')}</select>`)}${field('nomN', 'Name (if someone else)', inp('nomN', cur.personId ? '' : cur.name || ''))}${field('nomPh', 'Nominee\'s mobile', inp('nomPh', cur.phone || '', 'type="tel"'))}</div>
      ${isAdmin() && p.deathDate ? `<button type="button" class="pri" style="margin-top:8px" data-act="mirath" data-p="${esc(p.id)}">Divide the personal fund (inheritance)</button>` : ''}</div>`;
  };
  api.readNominees = () => {
    const pid = $('#nomP').value, name = pid && pid !== 'other' ? personById(pid)?.fullName || '' : $('#nomN').value.trim();
    if (!pid && !name) return { list: null, nominee: null };
    return { list: undefined, nominee: { personId: pid !== 'other' ? pid : '', name, phone: $('#nomPh').value.trim() } };
  };

  /* ---------- the Chairman divides the fund ---------- */
  let draft = null;
  ACT.mirath = t => {
    const p = personById(t.dataset.p); if (!p) return;
    const bal = Math.round(ctx.personalOf(p)); if (bal <= 0) return toast('This personal fund is empty.');
    const fam = L.immediateFamily(p, S.persons, S.households).filter(f => !f.person.deathDate);
    const heirs = fam.map(f => { const g = f.person.gender; const key = f.rel === 'Spouse' ? (p.gender === 'Female' ? 'husband' : 'wives') : f.rel === 'Child' ? (g === 'Female' ? 'daughters' : 'sons') : f.rel === 'Parent' ? (g === 'Female' ? 'mother' : 'father') : (g === 'Female' ? 'sisters' : 'brothers'); return { id: f.person.id, name: f.person.fullName, key, on: true }; });
    draft = { p, bal, heirs }; drawMirath();
  };
  function compute() {
    const h = { deceasedGender: draft.p.gender || 'Male', husband: 0, wives: 0, sons: 0, daughters: 0, father: 0, mother: 0, brothers: 0, sisters: 0 };
    for (const x of draft.heirs.filter(x => x.on)) { if (x.key === 'husband' || x.key === 'father' || x.key === 'mother') h[x.key] = 1; else h[x.key]++; }
    const r = hanafiShares(h), rows = [];
    for (const s of r.shares) {
      if (s.key === 'unassigned') { rows.push({ name: 'Not assigned (ask a scholar)', key: s.key, f: s.total.n / s.total.d, fr: frac(s.total) }); continue; }
      for (const x of draft.heirs.filter(x => x.on && x.key === s.key)) rows.push({ id: x.id, name: x.name, key: s.key, f: s.each.n / s.each.d, fr: frac(s.each) });
    }
    return { rows: splitRupees(draft.bal, rows), warnings: r.warnings };
  }
  function drawMirath() {
    const { p, bal } = draft, r = compute();
    openDialog(`<form data-form="mirath" class="dlg" style="padding:0"><div class="dh"><h3>Inheritance: ${esc(p.fullName)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     <div class="banner" style="margin:0"><b>Draft calculation (Sunni Hanafi).</b> Please check it with a scholar before you confirm. You can change the heirs and the amounts.</div>
     <p class="sm" style="margin:0">Personal fund: <b>${rs(bal)}</b>${p.nominee?.name ? ` · <span>Nominee</span>: <b>${esc(p.nominee.name)}</b>` : ''}</p>
     <div class="info"><b>Heirs found in the family record</b>${draft.heirs.map((x, i) => `<div class="row" style="margin-top:6px"><label class="chk" style="flex:1"><input type="checkbox" data-mh="${i}"${x.on ? ' checked' : ''}> ${esc(x.name)}</label><select data-mk="${i}" aria-label="Relation" style="max-width:160px">${Object.keys(KEYREL).filter(k => k !== 'unassigned').map(k => opt(k, KEYREL[k], x.key)).join('')}</select></div>`).join('') || '<p class="sm bad">No close family is recorded.</p>'}
      <button type="button" class="sm" data-act="mhAdd" style="margin-top:8px">+ Add an heir</button></div>
     ${r.warnings.map(w => `<p class="sm bad" style="margin:0">${esc(w)}</p>`).join('')}
     <div class="scroll"><table><tr><th>Heir</th><th>Share</th><th>Amount (Rs)</th><th>How</th></tr>${r.rows.map((x, i) => `<tr><td style="white-space:normal">${esc(x.name)} <span class="mute xs">${esc(KEYREL[x.key])}</span></td><td>${x.fr}</td><td><input data-ma="${i}" type="number" min="0" value="${x.v}" style="min-height:36px;padding:4px 8px;max-width:120px"></td><td>${x.id && personById(x.id)?.isMember ? `<select data-mw="${i}" aria-label="How"><option value="move">Into their personal fund</option><option value="cash">Paid in cash</option></select>` : '<select data-mw="' + i + '" aria-label="How"><option value="cash">Paid in cash</option></select>'}</td></tr>`).join('')}</table></div>
     <p class="xs mute" style="margin:0">Not covered by this draft: grandchildren, grandparents, half or uterine brothers and sisters, nephews, uncles, a will (up to one third), debts, a missing person or an unborn child.</p>
     <p class="err" id="mhErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Confirm and make receipts</button></div></form>`, d => {
      d.querySelectorAll('[data-mh]').forEach(x => x.addEventListener('change', () => { draft.heirs[+x.dataset.mh].on = x.checked; drawMirath(); }));
      d.querySelectorAll('[data-mk]').forEach(x => x.addEventListener('change', () => { draft.heirs[+x.dataset.mk].key = x.value; drawMirath(); }));
      draft.rows = r.rows;
    });
  }
  ACT.mhAdd = () => { const n = window.prompt('Name of the heir'); if (!n) return; draft.heirs.push({ id: '', name: n.trim(), key: 'sons', on: true }); drawMirath(); };
  FORM.mirath = async f => {
    const rows = draft.rows.map((x, i) => ({ ...x, v: Math.round(+$(`[data-ma="${i}"]`).value || 0), how: $(`[data-mw="${i}"]`)?.value || 'cash' })).filter(x => x.v > 0);
    const total = rows.reduce((a, x) => a + x.v, 0);
    if (total > draft.bal) return $('#mhErr').textContent = `The amounts add up to ${rs(total)}, more than the ${rs(draft.bal)} in the fund.`;
    if (rows.some(x => x.key === 'unassigned')) return $('#mhErr').textContent = 'Give the "not assigned" part to an heir (after asking a scholar), or set it to 0.';
    if (!window.confirm(`Divide ${rs(total)} between ${rows.length} heir(s)? This makes a receipt for each heir.`)) return;
    const p = draft.p, code = p.id.slice(0, 6).toUpperCase(), ids = [];
    try {
      for (const [i, x] of rows.entries()) {
        if (x.how === 'move' && x.id) {
          ids.push(await addEntry({ id: `inh-${p.id}-${i}-o`, type: 'inheritOut', amount: x.v, personId: p.id, forPersonId: x.id, forPersonName: x.name, note: `Inheritance ${code}: to ${x.name}` }));
          ids.push(await addEntry({ id: `inh-${p.id}-${i}-i`, type: 'inheritIn', amount: x.v, personId: x.id, forPersonId: p.id, forPersonName: p.fullName, note: `Inheritance from ${p.fullName}` }));
        } else ids.push(await addEntry({ id: `inh-${p.id}-${i}-c`, type: 'inheritPaid', amount: x.v, personId: p.id, forPersonId: x.id || '', forPersonName: x.name, note: `Inheritance ${code}: paid to ${x.name}${p.nominee?.name ? ' through the nominee ' + p.nominee.name : ''}` }));
        const o = x.id ? fundOwnerUid(personById(x.id)) : ''; if (o) X().notify?.(o, 'Inheritance', `${rs(x.v)} from the personal fund of the late ${p.fullName} for ${x.name}.`, 'info');
      }
      closeDialog(); toast(`Done. ${ids.length} receipt(s) made.`);
    } catch (e) { $('#mhErr').textContent = friendly(e); }
  };
  return api;
}
