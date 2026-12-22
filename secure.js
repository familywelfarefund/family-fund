// Security: audit log of admin actions, sign-in history, new-device notice, app PIN lock and auto-lock,
// sign-in lockout, sign out that clears this phone, password check before sensitive steps,
// password-protected backups, and the Chairman's Security Center and Backup screens.
export function installSecure(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, authApi, now, newId, $, $$, esc, num, opt, field, inp, fdt, toast, friendly, busy, download, today, openDialog, closeDialog,
    cfg, uid, isAdmin, superAdmin, userName, render, plain, revive, fdate } = ctx;
  const api = {};
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} },
  };
  api.LS = LS;

  /* ---------- audit log: every change an admin makes is written to an append-only log ---------- */
  const SKIP = new Set(['audit', 'publicInfo', 'councilInfo', 'counters', 'signins', 'chat', 'avatars']);
  const AUTO_NOTE = /^(m1-|rem-|don-|cy-|bd-|vote-)/;
  const raw = { set: dbApi.set, update: dbApi.update, remove: dbApi.remove, batch: dbApi.batch, merge: dbApi.merge, nextReceipt: dbApi.nextReceipt };
  const SAFE_KEYS = ['status', 'role', 'founder', 'voting', 'lapsed', 'type', 'amount', 'cancelled', 'verified', 'isMember', 'title', 'question', 'kind', 'occasion'];
  function summary(data) {
    if (!data || typeof data !== 'object') return '';
    return SAFE_KEYS.filter(k => k in data && typeof data[k] !== 'object').map(k => `${k}=${String(data[k]).slice(0, 40)}`).join(', ');
  }
  let devInfo = '';
  async function audit(ops) {
    if (!isAdmin()) return;
    ops = ops.filter(o => !SKIP.has(o.coll) && !String(o.coll).startsWith('dms') && !(o.coll === 'chatMeta' && o.id === 'reads') && !(o.coll === 'notifications' && AUTO_NOTE.test(o.id)) && !(o.coll === 'system' && o.id === 'owner' && o.heartbeat) && !(o.coll === 'users' && o.id === uid() && o.data && Object.keys(o.data).every(k => ['lastSeen', 'updatedAt'].includes(k))));
    if (!ops.length) return;
    const lines = ops.slice(0, 30).map(o => ({ op: o.op, coll: o.coll, id: String(o.id).slice(0, 60), keys: o.data ? Object.keys(o.data).filter(k => !['createdAt', 'updatedAt'].includes(k)).slice(0, 15) : [], info: summary(o.data) }));
    try { await raw.set('audit', newId('audit'), { at: now(), by: uid(), byName: S.me?.name || '', n: ops.length, ops: lines, device: devInfo }); } catch (e) { console.error('audit', e); }
  }
  dbApi.set = async (coll, id, data) => { const r = await raw.set(coll, id, data); audit([{ op: 'set', coll, id, data }]); return r; };
  dbApi.merge = async (coll, id, data) => { const r = await raw.merge(coll, id, data); audit([{ op: 'merge', coll, id, data }]); return r; };
  dbApi.update = async (coll, id, data) => { const r = await raw.update(coll, id, data); audit([{ op: 'update', coll, id, data }]); return r; };
  dbApi.remove = async (coll, id) => { const r = await raw.remove(coll, id); audit([{ op: 'delete', coll, id }]); return r; };
  dbApi.batch = async ops => { const r = await raw.batch(ops); audit(ops); return r; };
  dbApi.nextReceipt = async (year, coll, id, data) => { const r = await raw.nextReceipt(year, coll, id, data); audit([{ op: 'set', coll, id, data }]); return r; };
  api.rawDb = raw;

  /* ---------- device and sign-in history ---------- */
  const devId = (() => { let d = LS.get('devId', ''); if (!d) { d = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); LS.set('devId', d); } return d; })();
  function deviceName() {
    const ua = navigator.userAgent || '';
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone / iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Other';
    const br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return `${br} on ${os}`;
  }
  devInfo = deviceName();
  api.onSignIn = u => {
    if (!u?.emailVerified) return;
    const k = 'signinLogged:' + u.uid;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    const known = LS.get('knownDev:' + u.uid, false);
    LS.set('knownDev:' + u.uid, true);
    if (!known) LS.set('newDevNotice:' + u.uid, Date.now());
    raw.set('signins', newId('signins'), { uid: u.uid, at: now(), device: deviceName(), dev: devId, tz: L.deviceZone(), lang: navigator.language || '', newDevice: !known }).catch(e => console.error('signin log', e));
  };
  let myHist = null, allHist = null, auditLog = null, unsubH = [];
  function loadHistory() {
    unsubH.forEach(f => f()); unsubH = [];
    if (!uid()) return;
    unsubH.push(dbApi.listenWhereLast('signins', 'uid', uid(), 20, d => { myHist = d; ctx.schedule(); }, () => {}));
    if (isAdmin()) {
      unsubH.push(dbApi.listenWhereLast('signins', null, null, 100, d => { allHist = d; ctx.schedule(); }, () => {}));
      unsubH.push(dbApi.listenWhereLast('audit', null, null, 200, d => { auditLog = d; ctx.schedule(); }, () => {}));
    }
  }
  let histKey = '';
  api.afterData = () => { const k = uid() + (isAdmin() ? 'A' : ''); if (k !== histKey && S.me) { histKey = k; loadHistory(); } };
  api.myHistory = () => myHist || [];
  api.signinRows = list => (list || []).map(h => `<div class="li"><div class="t"><b>${esc(h.device || '')}</b>${h.newDevice ? '<span class="tag acc">New device</span>' : ''}${isAdmin() && h.uid !== uid() ? ` <span class="sm">${esc(userName(h.uid) || '')}</span>` : ''}<div class="mute xs"><span class="dt">${esc(fdt(h.at))}</span> · ${esc(h.tz || '')}</div></div></div>`).join('') || '<p class="mute sm">No sign-ins recorded yet.</p>';
  api.newDeviceBanner = () => {
    const t = LS.get('newDevNotice:' + uid(), 0); if (!t) return '';
    return `<div class="banner" role="status"><b>New sign-in on this device.</b> If this was not you, change your password in Settings › Account at once. <button class="sm" data-act="dismissNewDev" style="min-height:32px;padding:2px 10px">OK</button></div>`;
  };
  ACT.dismissNewDev = () => { LS.del('newDevNotice:' + uid()); render(); };

  /* ---------- sign-in lockout on this device: 5 wrong passwords = 15 minutes wait ---------- */
  api.loginGuard = {
    check() { const g = LS.get('loginFails', { n: 0, until: 0 }); if (g.until > Date.now()) return `Too many wrong passwords on this device. Try again after ${Math.ceil((g.until - Date.now()) / 60000)} minute(s).`; return ''; },
    failed() { const g = LS.get('loginFails', { n: 0, until: 0 }); g.n = (g.until && g.until < Date.now() ? 0 : g.n) + 1; if (g.n >= 5) { g.until = Date.now() + 15 * 60000; g.n = 0; } LS.set('loginFails', g); return g.until > Date.now() ? 'Sign-in is locked on this device for 15 minutes.' : `${5 - g.n} tries left.`; },
    ok() { LS.del('loginFails'); },
  };

  /* ---------- sign out and clear this phone ---------- */
  api.signOut = async () => {
    const me = uid(), keep = ['lang', 'prefs', 'devId', 'demoAs', 'demoPersist', 'demoDB2', 'knownDev:' + me];
    try { for (const k of Object.keys(localStorage)) if (!keep.includes(k) && !k.startsWith('knownDev:')) localStorage.removeItem(k); sessionStorage.clear(); } catch (e) {}
    location.hash = '';
    if (authApi.signOutClean) await authApi.signOutClean(); else await authApi.signOut();
    setTimeout(() => location.reload(), 50);
  };

  /* ---------- password again before sensitive steps ---------- */
  api.askPassword = (why) => new Promise(resolve => {
    // v9.3: an account made with Google has no password here: confirm with Google instead
    if (authApi.isGoogle?.()) { if (!window.confirm(why + '\n\nConfirm with your Google account?')) return resolve(false); return authApi.reauthGoogle().then(() => resolve(true), e => { toast(friendly(e)); resolve(false); }); }
    openDialog(`<form data-form="reauth" class="dlg" style="padding:0"><div class="dh"><h3>Confirm it is you</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0">${esc(why)}</p>${field('raPass', 'Your account password', inp('raPass', '', 'type="password" autocomplete="current-password" required'))}
      <p class="err" id="raErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Confirm</button></div></form>`);
    const d = $('#dlg'); const onClose = () => { d.removeEventListener('close', onClose); resolve(false); };
    d.addEventListener('close', onClose);
    FORM.reauth = async () => {
      try { await authApi.reauth($('#raPass').value); d.removeEventListener('close', onClose); closeDialog(); resolve(true); }
      catch (e) { $('#raErr').textContent = e?.code === 'auth/too-many-requests' ? friendly(e) : 'The password is not correct.'; }
    };
  });

  /* ---------- app PIN lock and auto-lock (kept on this device only) ---------- */
  const enc = new TextEncoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  async function pinHash(pin, salt) {
    const k = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, k, 256));
  }
  const pinKey = () => 'pin:' + uid();
  api.pinSet = () => !!LS.get(pinKey(), null);
  api.lockPrefs = () => LS.get('lock:' + uid(), { after: 1, signOutAfter: isAdmin() ? 30 : 0 });   // v9.3: the Chairman's app signs out after 30 idle minutes unless he chooses otherwise
  api.setLockPrefs = p => LS.set('lock:' + uid(), { ...api.lockPrefs(), ...p });
  api.savePin = async pin => { const salt = Math.random().toString(36).slice(2); LS.set(pinKey(), { salt, h: await pinHash(pin, salt) }); };
  api.removePin = () => LS.del(pinKey());
  /* ---------- unlock with the phone's fingerprint, face, PIN or pattern (WebAuthn, on this device only) ---------- */
  const bioKey = () => 'bio:' + uid();
  api.bioSet = () => !!LS.get(bioKey(), null);
  // In the Android app (Capacitor), the phone's own fingerprint dialog is used through the NativeBiometric plugin; in a browser, WebAuthn.
  const NB = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor?.Plugins?.NativeBiometric : null;
  api.bioAvailable = async () => { const nb = NB(); if (nb) { try { return !!(await nb.isAvailable({ useFallback: true })).isAvailable; } catch (e) { return false; } } try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } };
  api.bioEnable = async () => {
    const nb = NB(); if (nb) { await nb.verifyIdentity({ reason: 'Turn on fingerprint unlock', title: 'Family Welfare Fund', useFallback: true }); LS.set(bioKey(), { native: true }); return; }
    const id = crypto.getRandomValues(new Uint8Array(16));
    const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Family Welfare Fund' }, user: { id, name: S.au?.email || uid(), displayName: S.me?.name || 'Member' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
    LS.set(bioKey(), { id: b64(new Uint8Array(cred.rawId)) });
  };
  api.bioRemove = () => LS.del(bioKey());
  async function bioCheck() {
    const b = LS.get(bioKey(), null); if (!b) return false;
    const nb = NB(); if (b.native || nb) { if (!nb) return false; try { await nb.verifyIdentity({ reason: 'Open Family Welfare Fund', title: 'Family Welfare Fund', useFallback: true }); return true; } catch (e) { return false; } }
    try { await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(b.id), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } }); return true; } catch (e) { return false; }
  }
  api.lockOn = () => api.pinSet() || api.bioSet();
  let locked = false, lastAct = Date.now(), hiddenAt = 0, fails = 0;
  function showLock() {
    if (locked || !uid() || !api.lockOn()) return;
    locked = true; fails = 0;
    const el = document.createElement('div'); el.id = 'lock'; el.className = 'lock'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'App locked');
    const pin = api.pinSet(), bio = api.bioSet();
    el.innerHTML = `<div class="lockbox"><img src="logo.svg" alt="" width="64" height="64" style="border-radius:16px"><h3>Family Welfare Fund is locked</h3>
      ${bio ? '<button type="button" class="pri" id="lockBio" style="width:100%">👆 Unlock with fingerprint or phone lock</button>' : ''}
      ${pin ? `<p class="sm mute" style="margin:0">${bio ? 'Or enter' : 'Enter'} your app PIN</p>
      <input id="lockPin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="App PIN" style="text-align:center;font-size:26px;letter-spacing:10px;max-width:220px">
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>` : '<input id="lockPin" type="hidden">'}
      <p class="err" id="lockErr"></p><button type="button" class="sm" id="lockForgot">${pin ? 'Forgot PIN?' : 'Cannot unlock?'} Sign out</button></div>`;
    document.body.append(el);
    const f = $('#lockPin'); if (pin) setTimeout(() => f.focus(), 30);
    const tryBio = async () => { if (await bioCheck()) unlock(); else $('#lockErr').textContent = 'Not unlocked. Try again' + (pin ? ' or use the PIN.' : '.'); };
    $('#lockBio')?.addEventListener('click', tryBio); if (bio) setTimeout(tryBio, 300);
    const tryPin = async () => {
      const s = LS.get(pinKey(), null); if (!s) return unlock();
      if (await pinHash(f.value, s.salt) === s.h) return unlock();
      fails++; f.value = ''; $('#lockErr').textContent = fails >= 5 ? 'Too many wrong PINs. Signing out…' : `Wrong PIN. ${5 - fails} tries left.`;
      if (fails >= 5) setTimeout(() => api.signOut(), 900);
    };
    el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; if (k === '⌫') f.value = f.value.slice(0, -1); else if (k === '✓') tryPin(); else if (f.value.length < 6) { f.value += k; if (f.value.length >= 4 && f.value.length === (LS.get(pinKey(), {}).len || 0)) tryPin(); } });
    f.addEventListener('keydown', e => { if (e.key === 'Enter') tryPin(); });
    $('#lockForgot').addEventListener('click', () => api.signOut());
  }
  function unlock() { locked = false; lastAct = Date.now(); $('#lock')?.remove(); }
  api.lockNow = showLock;
  const touch = () => { if (!locked) lastAct = Date.now(); };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, touch, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0; checkIdle(away);
  });
  function checkIdle(extra = 0) {
    if (!uid()) return;
    const p = api.lockPrefs(), idle = Math.max(Date.now() - lastAct, extra);
    if (p.signOutAfter > 0 && idle >= p.signOutAfter * 60000) { toast('Signed out because the app was not used.'); return api.signOut(); }
    if (api.lockOn() && idle >= (p.after || 0) * 60000 && (p.after > 0 || extra > 0)) showLock();
  }
  setInterval(() => checkIdle(), 20000);
  let firstLock = '';
  api.afterRender = () => { if (S.me && uid() && firstLock !== uid()) { firstLock = uid(); if (api.lockOn()) showLock(); } };

  /* ---------- backups (WhatsApp-style): back up now, last backup, reminder, restore ---------- */
  async function aesKey(pass, salt) {
    const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 250000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const b64 = u8 => { let s = ''; u8.forEach(x => s += String.fromCharCode(x)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function encryptText(text, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(pass, salt), enc.encode(text));
    return JSON.stringify({ app: 'family-welfare-fund', encrypted: 'AES-GCM-256/PBKDF2-SHA256-250000', salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(ct)) });
  }
  async function decryptText(o, pass) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await aesKey(pass, unb64(o.salt)), unb64(o.data));
    return new TextDecoder().decode(pt);
  }
  api.encryptText = encryptText; api.decryptText = decryptText;
  const EVERY = { daily: 1, weekly: 7, monthly: 31, off: 0 };
  const lastBackupMs = () => L.toMs(S.backupInfo?.at);
  api.backupDue = () => { const d = EVERY[S.backupInfo?.every || cfg().backupEvery] ?? 7; if (!d) return false; const t = lastBackupMs(); return !t || Date.now() - t > d * 864e5; };
  api.backupBanner = () => isAdmin() && api.backupDue() ? `<div class="banner" style="background:var(--badbg)"><b>Time to back up.</b> ${lastBackupMs() ? 'Last backup: <span class="dt">' + esc(fdt(S.backupInfo.at)) + '</span>.' : 'No backup has been made yet.'} <a href="#backup">Back up now</a></div>` : '';

  VIEWS.backup = () => {
    const b = S.backupInfo || {}, every = b.every || cfg().backupEvery || 'weekly', due = api.backupDue();
    return `<h2 style="margin-bottom:12px">Backup</h2>
    <div class="card"><h3>📊 Excel and PDF</h3><p class="sm" style="margin:6px 0">The whole record in one Excel file, and a one-page summary to save as PDF. Keep them outside Google.</p><div class="row"><button class="pri sm" data-act="xlsBackup">Download Excel</button><button class="sm" data-act="pdfSummary">PDF summary</button></div></div>
    <div class="card"><div class="row" style="align-items:flex-start"><div style="font-size:40px" aria-hidden="true">☁️</div><div style="flex:1"><h3>Last backup</h3>
      <p class="sm" style="margin:6px 0">${b.at ? `<span class="dt">${esc(fdt(b.at))}</span> · ${esc(b.byName || '')}${b.encrypted ? ' · <span>password protected</span>' : ''}${b.size ? ' · ' + num(Math.round(b.size / 1024)) + ' KB' : ''}` : 'No backup has been made yet.'}</p>
      ${b.counts ? `<p class="mute xs" style="margin:0">${num(b.counts.entries || 0)} <span>entries</span> · ${num(b.counts.persons || 0)} <span>people</span> · ${num(b.counts.users || 0)} <span>users</span>${b.counts.chat ? ' · ' + num(b.counts.chat) + ' <span>chat messages</span>' : ''}</p>` : ''}
      ${due ? '<p class="bad sm" style="margin:6px 0 0">A backup is due.</p>' : '<p class="ok sm" style="margin:6px 0 0">Backups are up to date.</p>'}</div></div>
      <p class="sm mute">Back up the whole fund to a file on this phone. Then keep it safe: share it to your Google Drive or to WhatsApp "Message yourself", and keep one more copy on a computer or USB. With a backup password nobody can read the file without that password.</p>
      <button class="pri" data-act="backupNow" style="width:100%">Back up now</button></div>
    <div class="card"><h3>Is the data safe?</h3>
      <p class="sm" style="margin:6px 0">The records do not live on any phone. They are kept in Google's Firestore database, copied by Google across its data centres. If a phone breaks, the app crashes or a new version is uploaded, nothing is lost: sign in again and everything is there.</p>
      <ul class="sm" style="margin:6px 0;padding-inline-start:20px"><li>Ledger entries can only be added, never changed or deleted. A mistake is corrected by a cancelling entry, so the history stays complete.</li><li>Every entry has its own transaction ID with a check digit, so a typed or forged number is caught.</li><li>Each person's and each family's ledger is worked out from the same main ledger, so they always add up to it.</li><li>The backup below is your own copy, outside Google, in case the account itself is ever lost.</li></ul>
      <div class="row"><button data-act="stXls">Download readable Excel workbook</button><a class="btn" href="#statement">Statements</a></div></div>
    ${ctx.X().integrityCard?.() || ''}
    <div class="card"><h3>Back up reminder</h3><p class="sm mute" style="margin:6px 0">The Chairman sees a reminder on the Dashboard when a backup is due.</p>
      <select id="bkEvery" aria-label="Back up reminder">${Object.keys(EVERY).map(k => opt(k, { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', off: 'Off' }[k], every)).join('')}</select></div>
    ${snapsHtml()}
    <div class="card"><h3>Restore</h3><p class="sm mute" style="margin:6px 0">Puts back the records from a backup file (records with the same ID are replaced). You will be asked for your password, and for the backup password if the file has one.</p>
      <label for="restoreFile2">Choose a backup file</label><input id="restoreFile2" type="file" accept=".json,.fwfb,application/json"><p id="bkMsg" class="sm"></p></div>`;
  };
  AFTER.backup = () => {
    if (!S.snapsLoaded) { S.snapsLoaded = true; dbApi.all('snapshots').then(a => { S.snaps = a.sort((x, y) => (x.id < y.id ? 1 : -1)).slice(0, KEEP_SNAPS); S.lastView = ''; ctx.render?.(); }).catch(() => {}); }
    $('#bkEvery')?.addEventListener('change', async e => { try { await dbApi.merge('system', 'backup', { every: e.target.value }); toast('Saved.'); } catch (x) { toast(friendly(x)); } });
    $('#restoreFile2')?.addEventListener('change', e => { const f = e.target.files[0]; if (f) restoreFile(f); e.target.value = ''; });
  };
  ACT.backupNow = () => openDialog(`<form data-form="backupNow" class="dlg" style="padding:0"><div class="dh"><h3>Back up now</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    <label class="chk"><input type="checkbox" id="bkEnc" checked> Protect the file with a backup password (recommended)</label>
    <div id="bkEncW" class="fs">${field('bkP1', 'Backup password (10+ characters)', inp('bkP1', '', 'type="password" autocomplete="new-password"'))}${field('bkP2', 'Repeat the backup password', inp('bkP2', '', 'type="password" autocomplete="new-password"'))}</div>
    <p class="sm mute" style="margin:0">Write the backup password down and keep it safe. Without it the file cannot be opened, not even by the Chairman.</p>
    <label class="chk"><input type="checkbox" id="bkChat" checked> Include chat text messages (pictures and voice are left out to keep the file small)</label>
    <p class="err" id="bkErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Make the backup</button></div></form>`,
    () => $('#bkEnc').addEventListener('change', e => $('#bkEncW').classList.toggle('hidden', !e.target.checked)));
  FORM.backupNow = async (f, btn) => {
    const encOn = $('#bkEnc').checked, p1 = $('#bkP1').value, p2 = $('#bkP2').value, withChat = $('#bkChat').checked;
    if (encOn) { if (p1.length < 10) return $('#bkErr').textContent = 'The backup password must be at least 10 characters.'; if (p1 !== p2) return $('#bkErr').textContent = 'The two backup passwords do not match.'; }
    closeDialog();
    if (!(await api.askPassword('Making a full backup of the fund. Please enter your account password.'))) return;
    toast('Making the backup…');
    try {
      const counters = await dbApi.get('counters', 'receipts').catch(() => null);
      const usernames = await dbApi.all('usernames').catch(() => []);
      const more = {};
      for (const c of ['board', 'faces', 'avatars', 'system']) more[c] = await dbApi.all(c).catch(() => []);
      const chat = withChat ? (await dbApi.all('chat').catch(() => [])).filter(m => m.kind === 'text').map(({ audio, image, ...m }) => m) : [];
      const data = { app: 'family-welfare-fund', version: 3, at: new Date().toISOString(), config: S.cfgRaw, counters, users: S.users, usernames, households: S.households, persons: S.persons, entries: S.entries, requests: S.requests, payments: S.payments, notifications: S.notes, polls: S.polls, specialFunds: S.funds, chat, ...more };
      let text = JSON.stringify(plain(data));
      if (encOn) text = await encryptText(text, p1);
      const name = `family-fund-backup-${today()}${encOn ? '-protected' : ''}.json`;
      const file = new File([text], name, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Family Welfare Fund backup' }); } catch (e) { download(name, text, 'application/json'); } }
      else download(name, text, 'application/json');
      await dbApi.merge('system', 'backup', { at: now(), by: uid(), byName: S.me?.name || '', encrypted: encOn, size: text.length, counts: { entries: S.entries.length, persons: S.persons.length, users: S.users.length, chat: chat.length } });
      toast('Backup made. Keep the file safe.');
    } catch (e) { console.error(e); toast('The backup could not be made. ' + friendly(e)); }
  };
  async function restoreFile(file) {
    const msg = $('#bkMsg'); let o;
    try { o = JSON.parse(await file.text()); } catch (e) { msg.textContent = 'This is not a valid backup file.'; return; }
    if (o.app !== 'family-welfare-fund') { msg.textContent = 'This backup is not from this app.'; return; }
    if (o.encrypted) {
      const pass = window.prompt('This backup is password protected. Enter the backup password:'); if (!pass) { msg.textContent = 'Restore cancelled.'; return; }
      try { o = JSON.parse(await decryptText(o, pass)); } catch (e) { msg.textContent = 'The backup password is not correct.'; return; }
    }
    return restoreObj(o, msg);
  }
  async function restoreObj(o, msg) {
    o = revive(o);
    if (!(await api.askPassword('Restoring a backup changes the fund records. Please enter your account password.'))) { msg.textContent = 'Restore cancelled.'; return; }
    const typed = window.prompt(`Restore ${o.users?.length || 0} users, ${o.persons?.length || 0} people and ${o.entries?.length || 0} entries from ${String(o.at || '').slice(0, 10)}? Type RESTORE to continue.`);
    if (typed !== 'RESTORE') { msg.textContent = 'Restore cancelled.'; return; }
    const ops = [];
    const put = (coll, list) => (list || []).forEach(x => { const { id, ...d } = x; if (id || d.uid) ops.push({ op: 'set', coll, id: id || d.uid, data: d }); });
    if (o.config) { const { id, ...d } = o.config; const cu = cfg().closedUpTo || ''; if (cu && String(d.closedUpTo || '') < cu) d.closedUpTo = cu; ops.push({ op: 'set', coll: 'config', id: 'main', data: d }); }
    if (o.counters) { const { id, ...d } = o.counters; ops.push({ op: 'set', coll: 'counters', id: 'receipts', data: d }); }
    // ledger entries are never changed or deleted, so only the ones missing here are put back
    const have = new Set((S.entries || []).map(e => e.id)); o.entries = (o.entries || []).filter(e => !have.has(e.id));
    for (const c of ['users', 'usernames', 'households', 'persons', 'entries', 'requests', 'payments', 'notifications', 'polls', 'specialFunds', 'chat', 'board', 'faces', 'avatars']) put(c, o[c]);
    msg.textContent = 'Restoring…';
    try { await dbApi.batch(ops); msg.textContent = `Restored ${ops.length} records.`; } catch (e) { msg.textContent = friendly(e); }
  }


  /* ---------- v9.3: automatic daily copy inside the database (free, no file needed) ----------
     Once a day, when the Chairman's app is open, a copy of all the fund's records (text only: no receipt pictures,
     faces, voice or chat) is saved in 'snapshots', readable only by the Chairman. The last 14 days are kept.
     It protects against mistakes and deletions in the app. It is not a copy outside Google, so the weekly backup
     file is still worth keeping too. */
  const KEEP_SNAPS = 14, PART = 700000;
  const noPics = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 4000 && v.startsWith('data:') ? '' : v));
  api.autoSnapshot = async () => {
    if (!isAdmin() || !S.users?.length) return;
    const day = today(); if (S.snapDone === day) return;
    try {
      if (await dbApi.get('snapshots', day)) { S.snapDone = day; return; }
      const counters = await dbApi.get('counters', 'receipts').catch(() => null), usernames = await dbApi.all('usernames').catch(() => []);
      const data = noPics(plain({ app: 'family-welfare-fund', version: 3, at: new Date().toISOString(), auto: true, config: S.cfgRaw, counters, users: S.users, usernames, households: S.households, persons: S.persons, entries: S.entries, requests: S.requests, payments: S.payments, notifications: S.notes, polls: S.polls, specialFunds: S.funds }));
      const text = JSON.stringify(data), n = Math.ceil(text.length / PART);
      for (let i = 0; i < n; i++) await dbApi.setSub('snapshots', day, 'parts', String(i), { d: text.slice(i * PART, (i + 1) * PART) });
      await dbApi.set('snapshots', day, { at: now(), parts: n, size: text.length, counts: { entries: S.entries.length, persons: S.persons.length, users: S.users.length, requests: S.requests.length } });
      S.snapDone = day;
      const all = (await dbApi.all('snapshots').catch(() => [])).sort((a, b) => (a.id < b.id ? 1 : -1));
      for (const old of all.slice(KEEP_SNAPS)) { for (let i = 0; i < (old.parts || 1); i++) await dbApi.remove(`snapshots/${old.id}/parts`, String(i)).catch(() => {}); await dbApi.remove('snapshots', old.id).catch(() => {}); }
      S.snaps = all.slice(0, KEEP_SNAPS);
    } catch (e) { console.error('daily copy', e); }
  };
  const snapsHtml = () => { const L2 = S.snaps || []; return `<div class="card"><h3>Daily automatic copies</h3><p class="sm mute" style="margin:6px 0">Every day the Chairman's app saves a copy of all records by itself (text only, without pictures). The last ${KEEP_SNAPS} days are kept. Use one to undo a mistake.</p>
    ${L2.length ? L2.map(x => `<div class="li"><div class="t"><b>${esc(fdate(x.id))}</b><div class="mute xs">${num(x.counts?.entries || 0)} <span>entries</span> · ${num(x.counts?.persons || 0)} <span>people</span> · ${num(Math.round((x.size || 0) / 1024))} KB</div></div><div class="a"><button class="sm" data-act="snapRestore" data-id="${esc(x.id)}">Restore</button></div></div>`).join('') : '<p class="mute sm">The first copy is made today while this app is open.</p>'}<p id="snMsg" class="sm"></p></div>`; };
  ACT.snapRestore = async t => { const id = t.dataset.id, msg = $('#snMsg'); const meta = (S.snaps || []).find(x => x.id === id); if (!meta) return;
    msg.textContent = 'Reading the copy…'; let text = '';
    try { for (let i = 0; i < (meta.parts || 1); i++) text += (await dbApi.get(`snapshots/${id}/parts`, String(i)))?.d || ''; await restoreObj(JSON.parse(text), msg); } catch (e) { msg.textContent = 'This copy could not be read. ' + friendly(e); } };
  /* ---------- Security Center (admin) ---------- */
  VIEWS.security = () => {
    const c = cfg(), admins = S.users.filter(u => u.role === 'admin' && u.status === 'approved');
    const lastB = lastBackupMs(), heir = S.owner?.heirUid;
    const checks = [
      [!!lastB && Date.now() - lastB < 31 * 864e5, 'A backup was made in the last month', '#backup'],
      [!!heir, 'An heir is chosen for the Chairman rights', '#rights'],
      [api.lockOn(), 'App lock (PIN or fingerprint) is on for this phone', '#prefs'],
      [admins.length <= 2, `Few people have admin rights (${admins.length})`, '#users'],
      [!S.users.some(u => u.status === 'pending' && Date.now() - L.toMs(u.createdAt) > 30 * 864e5), 'No old pending registrations', '#users'],
      [!!c.appCheck, 'App Check is turned on (see README)', ''],
      [!!c.twoStepDone, 'Your Google and email accounts use 2-Step Verification', ''],
      [!!c.rulesDone, 'The latest firestore.rules are published in Firebase', ''],
    ];
    const score = Math.round(checks.filter(x => x[0]).length / checks.length * 100);
    const newDev = (allHist || []).filter(h => h.newDevice).slice(0, 10);
    return `<h2 style="margin-bottom:12px">Security Center</h2>
    <div class="card"><div class="row"><div class="big num" style="font-size:44px">${score}%</div><div style="flex:1"><h3>Security score</h3><div class="bar"><i style="width:${score}%;background:${score >= 75 ? 'var(--ok)' : score >= 50 ? 'var(--gold)' : 'var(--bad)'}"></i></div></div></div>
     <div style="margin-top:10px">${checks.map(([ok, t, href]) => `<div class="li"><div class="t">${ok ? '✅' : '⚠️'} ${esc(t)}</div>${href && !ok ? `<div class="a"><a href="${href}">Fix</a></div>` : ''}</div>`).join('')}</div>
     <div class="row" style="margin-top:8px"><label class="chk"><input type="checkbox" id="scAC"${c.appCheck ? ' checked' : ''}> App Check is on</label><label class="chk"><input type="checkbox" id="sc2S"${c.twoStepDone ? ' checked' : ''}> 2-Step Verification is on</label><label class="chk"><input type="checkbox" id="scRL"${c.rulesDone ? ' checked' : ''}> Rules are published</label></div></div>
    <div class="grid">
     <div class="card"><h3>New devices</h3><p class="mute xs" style="margin:4px 0">First sign-in of a person on a phone or computer.</p>${api.signinRows(newDev)}</div>
     <div class="card"><h3>Recent sign-ins</h3>${api.signinRows((allHist || []).slice(0, 15))}</div>
    </div>
    <div class="card"><div class="head"><h3>Audit log</h3><input id="auQ" placeholder="Search name or record" style="max-width:260px" aria-label="Search the audit log"></div>
     <p class="mute xs" style="margin:0 0 6px">Every change made by an admin is written here. Nobody can change or delete it, not even the Chairman.</p><div id="auList">${auditRows('')}</div></div>
    <div class="card"><h3>Good habits</h3><ul class="sm" style="margin:6px 0;padding-inline-start:18px">
     <li>Never share your password or the backup password, also not with family.</li><li>Turn on the app PIN on every phone you use.</li><li>Sign out with "Sign out and clear this phone" on a shared or borrowed phone.</li><li>Look at "New devices" once a week.</li><li>SMS or authenticator codes at sign-in need the paid Firebase plan (see README).</li></ul></div>`;
  };
  function auditRows(q) {
    q = q.toLowerCase();
    const list = (auditLog || []).filter(a => !q || JSON.stringify(a).toLowerCase().includes(q)).slice(0, 120);
    return list.map(a => `<div class="li"><div class="t"><b>${esc(a.byName || userName(a.by) || '')}</b> <span class="mute xs dt">${esc(fdt(a.at))}</span>${a.device ? ` <span class="mute xs">${esc(a.device)}</span>` : ''}<div class="xs">${(a.ops || []).slice(0, 6).map(o => `${esc({ set: 'saved', update: 'changed', delete: 'deleted', merge: 'changed' }[o.op] || o.op)} ${esc(o.coll)}/${esc(String(o.id).slice(0, 10))}${o.info ? ' (' + esc(o.info) + ')' : ''}`).join('<br>')}${(a.n || 0) > 6 ? `<br>+ ${a.n - 6}` : ''}</div></div></div>`).join('') || '<p class="mute sm">Nothing recorded yet.</p>';
  }
  AFTER.security = () => {
    $('#auQ')?.addEventListener('input', e => { $('#auList').innerHTML = auditRows(e.target.value); });
    for (const [id, k] of [['#scAC', 'appCheck'], ['#sc2S', 'twoStepDone'], ['#scRL', 'rulesDone']]) $(id)?.addEventListener('change', async e => { try { await dbApi.merge('config', 'main', { [k]: e.target.checked }); } catch (x) { toast(friendly(x)); } });
  };

  /* ---------- password strength meter on sign-up and change password ---------- */
  document.addEventListener('input', e => {
    if (!e.target.matches?.('[data-pwmeter]')) return;
    const m = $('#' + e.target.id + 'Meter'); if (!m) return;
    const r = L.passwordCheck(e.target.value, { email: $('#suEmail')?.value || S.au?.email, name: $('#suName')?.value || S.me?.name });
    const words = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'], col = ['var(--bad)', 'var(--bad)', 'var(--gold)', 'var(--ok)', 'var(--ok)'];
    m.innerHTML = e.target.value ? `<div class="bar"><i style="width:${(r.score + 1) * 20}%;background:${col[r.score]}"></i></div><span class="xs">${words[r.score]}</span>${r.msgs.length ? ` <span class="xs mute">${esc(r.msgs.join(' '))}</span>` : ''}` : '';
  });

  return api;
}
