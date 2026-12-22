// v9.5: phone numbers of the Chairman, Trustees, Advisors and Verification Officers for every member, with Call and WhatsApp.
// Only name, post and mobile number are shown (nothing about anyone's powers). The Chairman's app publishes the list.
export function installContacts(ctx) {
  const { S, L, ACT, esc, openDialog, isAdmin, dbApi, uid } = ctx;
  const X = ctx.X, api = {};
  const intl = ph => { let d = String(ph || '').replace(/[^0-9+]/g, ''); if (d.startsWith('+')) d = d.slice(1); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '92' + d.slice(1); return d.length >= 10 ? d : ''; };
  const ORDER = { chair: 0, trustee: 1, advisor: 2, verifier: 3 };
  const POST = () => ({ chair: L.CHAIR_TITLE.en, trustee: L.TRUSTEE_TITLE.en, advisor: L.ADVISOR_TITLE.en, verifier: 'Verification Officer' });
  // built from the members' records in the Chairman's app
  api.buildContacts = () => {
    const own = S.owner?.uid || uid(), out = [];
    for (const u of (S.users || []).filter(u => u.status === 'approved' && u.phone)) {
      const k = u.uid === own ? 'chair' : u.founder ? 'trustee' : (u.voting && !u.lapsed) || u.advisor || u.title === 'council' ? 'advisor' : u.verifier ? 'verifier' : '';
      if (k) out.push({ uid: u.uid, name: u.name || '', k, phone: String(u.phone).slice(0, 20) });
    }
    return out.sort((a, b) => ORDER[a.k] - ORDER[b.k] || (a.name < b.name ? -1 : 1));
  };
  const list = () => (isAdmin() ? api.buildContacts() : (S.pubContacts?.list || []));
  const row = c => { const w = intl(c.phone); return `<div class="li"><div class="t"><b data-notr>${esc(c.name)}</b><div class="xs mute"><span>${esc(POST()[c.k] || '')}</span> · <span class="num" data-notr>${esc(c.phone)}</span></div></div>
    <div class="row" style="gap:6px"><a class="btn sm" href="tel:${esc(c.phone.replace(/[^0-9+]/g, ''))}">📞 <span>Call</span></a>${w ? `<a class="btn sm wa" href="https://wa.me/${w}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}</div></div>`; };
  ACT.contacts = t => {
    const only = t?.dataset?.only || '', l = list().filter(c => !only || only.split(',').includes(c.k));
    openDialog(`<div class="dh"><h3>${only === 'chair,trustee' ? 'WhatsApp the Chairman or a Trustee' : 'Contact numbers'}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0">For an emergency, call or send a WhatsApp message.</p>
      ${l.map(row).join('') || '<p class="mute sm">The numbers appear here after the Chairman opens the app.</p>'}
      ${only ? '<button type="button" class="sm" data-act="contacts">All contact numbers</button>' : ''}`);
  };
  // the floating WhatsApp button on every screen
  api.afterRender = () => {
    if (!S.me || S.me.status !== 'approved') return;
    if (!document.getElementById('waFab')) { const b = document.createElement('button'); b.id = 'waFab'; b.type = 'button'; b.className = 'wafab'; b.dataset.act = 'contacts'; b.dataset.only = 'chair,trustee'; b.setAttribute('aria-label', 'WhatsApp the Chairman or a Trustee'); b.innerHTML = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="#fff" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.5.7 4.8 2 6.8L3 29l6.8-2.2c1.9 1 4 1.6 6.2 1.6 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23c-2 0-3.9-.6-5.5-1.6l-.4-.2-4 1.3 1.3-3.9-.3-.4c-1.1-1.7-1.7-3.6-1.7-5.6C5.4 9.8 10.1 5.2 16 5.2s10.6 4.6 10.6 10.4S21.9 26 16 26zm5.8-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.7c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4s-1 1-1 2.5 1.1 2.9 1.2 3.1 2.1 3.2 5 4.5c1.9.8 2.6.9 3.5.7.6-.1 1.9-.8 2.1-1.5s.3-1.3.2-1.5-.3-.2-.6-.4z"/></svg>'; document.body.appendChild(b); }
  };
  return api;
}
