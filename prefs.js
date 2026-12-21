import { voiceList, voiceName, setVoiceName, say } from './voice.js';
// WhatsApp-style Settings for everyone (account, privacy & security, chats, notifications & sound, language,
// assistant, weather, storage, help) and the profile pictures of members and their dependants.
export function installPrefs(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, $, $$, esc, opt, field, inp, fdt, toast, friendly, LANG, setLang, openDialog, closeDialog, avatar,
    uid, isAdmin, superAdmin, roleLabel, personById, render } = ctx;
  const X = ctx.X;
  const api = {};
  const PDEF = { theme: 'system', text: 'm', enterSend: true, wall: 'plain', sound: true, vibrate: true, voice: true, voiceLang: 'auto', voiceRate: 1, asstLang: (() => { try { return localStorage.getItem('lang') === 'ur' ? 'ur' : 'roman'; } catch (e) { return 'roman'; } })(), city: '', showAsst: true };
  const get = () => { try { return { ...PDEF, ...(JSON.parse(localStorage.getItem('prefs') || '{}')) }; } catch (e) { return { ...PDEF }; } };
  const set = p => { try { localStorage.setItem('prefs', JSON.stringify({ ...get(), ...p })); } catch (e) {} apply(); };
  api.prefs = get; api.setPrefs = set;
  function apply() {
    const p = get(), r = document.documentElement;
    r.style.colorScheme = p.theme === 'light' ? 'light' : p.theme === 'dark' ? 'dark' : 'light dark';
    r.dataset.text = p.text; r.dataset.wall = p.wall;
  }
  apply();

  /* ---------- sounds: a short tone made in the browser (no files) ---------- */
  let ac;
  api.beep = (kind = 'msg') => {
    const p = get(); if (!p.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination);
      o.frequency.value = kind === 'alert' ? 660 : 880; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.25);
      o.start(); o.stop(ac.currentTime + 0.26);
    } catch (e) {}
    if (p.vibrate && navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  };

  /* ---------- pictures: made small (about 200 px) and kept in the database, so the free plan is enough ---------- */
  async function smallPicture(file, size = 200, maxChars = 45000) {
    let bmp; try { bmp = await createImageBitmap(file); } catch (e) { bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
    const s = Math.min(bmp.width, bmp.height), cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    cv.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);   // square crop from the middle
    for (let q = 0.8; q >= 0.3; q -= 0.1) { const u = cv.toDataURL('image/jpeg', q); if (u.length <= maxChars) return u; }
    throw new Error('image-too-big');
  }
  api.smallPicture = smallPicture;
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.matches?.('[data-myphoto]')) {
      const f = el.files[0]; if (!f) return;
      try { const img = await smallPicture(f); await dbApi.set('avatars', uid(), { img, at: ctx.now() }); toast('Picture saved.'); } catch (x) { toast(x?.message === 'image-too-big' ? 'This picture could not be used. Try another one.' : friendly(x)); }
      el.value = '';
    }
    if (el.matches?.('[data-facefor]')) {
      const f = el.files[0], pid = el.dataset.facefor; if (!f) return;
      try { const img = await smallPicture(f); await dbApi.set('faces', pid, { img, at: ctx.now(), by: uid() }); S.faces[pid] = img; toast('Picture saved.'); const p = personById(pid); if (p && $('#dlg').open) ctx.closeDialog(); } catch (x) { toast(x?.message === 'image-too-big' ? 'This picture could not be used. Try another one.' : friendly(x)); }
      el.value = '';
    }
  });
  ACT.faceDel = async t => { if (!window.confirm('Remove this picture?')) return; await dbApi.remove('faces', t.dataset.p); delete S.faces[t.dataset.p]; closeDialog(); toast('Picture removed.'); };
  ACT.myPhotoDel = async () => { if (!window.confirm('Remove your picture?')) return; await dbApi.remove('avatars', uid()); toast('Picture removed.'); };

  /* ---------- the Settings screen ---------- */
  let sub = '';
  const row = (k, icon, title, desc) => `<div class="li tap setrow" data-act="prefOpen" data-k="${k}" tabindex="0" role="button"><span class="sicon" aria-hidden="true">${icon}</span><div class="t"><b>${esc(title)}</b><div class="mute sm">${esc(desc)}</div></div><span class="mute" aria-hidden="true">›</span></div>`;
  VIEWS.prefs = () => {
    const p = get(), m = S.me;
    if (sub) return `<div class="head"><button data-act="prefBack" aria-label="Back">‹ Back</button><h2>${esc(TITLES[sub] || '')}</h2></div>${(PANELS[sub] || (() => ''))(p)}`;
    return `<h2 style="margin-bottom:12px">Settings</h2>
    ${X().newDeviceBanner?.() || ''}
    <div class="card"><div class="row">${avatar({ uid: uid(), name: m.name }, 72)}<div style="flex:1"><h3>${esc(m.name || '')}</h3><div class="mute sm">${esc(roleLabel(m))} · ${esc(m.userId || '')}</div></div></div>
     <div class="row" style="margin-top:10px"><label class="btn sm" style="cursor:pointer">Change my picture<input type="file" accept="image/*" hidden data-myphoto></label>${S.avatars[uid()] ? '<button class="sm" data-act="myPhotoDel">Remove picture</button>' : ''}</div>
     <p class="mute xs" style="margin:6px 0 0">Your picture is seen by the family in the chat and the family tree. Pictures of your dependants are added in My family.</p></div>
    <div class="card" style="padding:4px 16px">
     ${row('account', '👤', 'Account', 'Name, phone, city, password')}
     ${row('security', '🔒', 'Privacy & security', 'App PIN lock, auto-lock, sign-in history')}
     ${row('chats', '💬', 'Chats', 'Theme, text size, wallpaper, Enter to send')}
     ${row('sound', '🔔', 'Notifications & sound', 'Message tone, vibration')}
     ${row('assistant', '🤖', 'Assistant', 'Voice, speaking speed, language')}
     ${row('weather', '⛅', 'Weather', p.city || m.city || 'Choose your city')}
     ${row('storage', '🗂️', 'Storage & data', 'Clear the copy kept on this phone')}
     ${row('help', '❓', 'Help', 'About the app')}
    </div>
    <div class="card"><button class="danger" data-act="signoutClean" style="width:100%">Sign out and clear this phone</button></div>`;
  };
  const TITLES = { account: 'Account', security: 'Privacy & security', chats: 'Chats', sound: 'Notifications & sound', lang: 'Language', assistant: 'Assistant', weather: 'Weather', storage: 'Storage & data', help: 'Help' };
  const radios = (name, cur, list) => list.map(([v, l]) => `<label class="chk" style="padding:8px 0"><input type="radio" name="${name}" value="${v}"${String(cur) === String(v) ? ' checked' : ''} data-pref="${name}"> ${esc(l)}</label>`).join('');
  const toggle = (name, cur, l, d) => `<label class="chk sw" style="padding:10px 0;justify-content:space-between"><span><b>${esc(l)}</b>${d ? `<span class="mute xs" style="display:block">${esc(d)}</span>` : ''}</span><input type="checkbox" data-pref="${name}"${cur ? ' checked' : ''}></label>`;
  const PANELS = {
    account: () => VIEWS.profile(),
    security: () => {
      const lp = X().lockPrefs?.() || { after: 1, signOutAfter: 0 }, has = X().pinSet?.();
      const bio = X().bioSet?.();
      return `<div class="card"><h3>👆 Fingerprint or phone lock</h3><p class="sm mute" style="margin:6px 0">Open the app with your phone's fingerprint, face, PIN or pattern, so you do not have to type the password again and again. It works on this phone only.</p>
        ${bio ? '<p class="ok sm">Fingerprint / phone lock is on.</p><button class="danger" data-act="bioOff">Turn off</button>' : '<button class="pri" data-act="bioOn">Turn on</button>'}<p class="err" id="bioErr"></p></div>
       <div class="card"><h3>App PIN lock</h3><p class="sm mute" style="margin:6px 0">Like a phone lock, only for this app on this phone. Nobody can open the fund without the PIN, even if the phone is unlocked.</p>
        ${has ? '<p class="ok sm">PIN lock is on.</p><div class="row"><button data-act="pinSet">Change PIN</button><button class="danger" data-act="pinOff">Turn off</button><button data-act="lockNow">Lock now</button></div>' : '<button class="pri" data-act="pinSet">Turn on PIN lock</button>'}
        ${has || bio ? `<h3 style="margin-top:16px">Lock the app</h3>${radios('lockAfter', lp.after, [[0, 'Every time the app is opened again'], [1, 'After 1 minute away'], [5, 'After 5 minutes'], [15, 'After 15 minutes'], [30, 'After 30 minutes']])}` : ''}</div>
       <div class="card"><h3>Sign out by itself</h3><p class="sm mute" style="margin:6px 0">For a shared phone: sign out when the app is not used for a while.</p>${radios('signOutAfter', lp.signOutAfter, [[0, 'Never'], [30, 'After 30 minutes'], [60, 'After 1 hour'], [240, 'After 4 hours']])}</div>
       <div class="card"><h3>My sign-ins</h3><p class="mute xs" style="margin:4px 0">If you see a phone or computer you do not know, change your password at once.</p>${X().signinRows?.(X().myHistory?.()) || ''}</div>`;
    },
    chats: p => `<div class="card"><h3>Theme</h3>${radios('theme', p.theme, [['system', 'Same as the phone'], ['light', 'Light'], ['dark', 'Dark']])}</div>
      <div class="card"><h3>Text size</h3>${radios('text', p.text, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']])}</div>
      <div class="card"><h3>Chat wallpaper</h3><div class="row">${[['plain', 'Plain'], ['green', 'Green'], ['beige', 'Beige'], ['blue', 'Blue'], ['dots', 'Dots']].map(([k, l]) => `<label class="wallpick" data-w="${k}"><input type="radio" name="wall" value="${k}" data-pref="wall"${p.wall === k ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</div></div>
      <div class="card">${toggle('enterSend', p.enterSend, 'Enter is send', 'Press Enter to send. Shift + Enter makes a new line.')}</div>`,
    sound: p => `<div class="card">${toggle('sound', p.sound, 'Message tone', 'A short sound for new chat messages and alerts while the app is open')}${toggle('vibrate', p.vibrate, 'Vibrate', 'On phones that allow it')}
      <p class="mute xs" style="margin:6px 0 0">Notifications reach you inside the app. Messages on the phone screen while the app is closed need the paid Firebase plan (see README).</p></div>`,
    lang: () => `<div class="card">${radios('lang', LANG, [['en', 'English'], ['ur', 'اردو (Urdu)']])}<p class="mute xs" style="margin:6px 0 0">The app restarts in the new language.</p></div>`,
    assistant: p => `<div class="card">${toggle('showAsst', p.showAsst, 'Show the assistant button', '')}${toggle('voice', p.voice, 'Speak the answers aloud', '')}
      <h3 style="margin-top:12px">Speaking speed</h3>${radios('voiceRate', p.voiceRate, [[0.8, 'Slow'], [1, 'Normal'], [1.2, 'Fast']])}
      <h3 style="margin-top:12px">Voice</h3>${(() => { const vl = voiceList(); return vl.length ? `<select id="vPick" aria-label="Voice">${opt('', 'Automatic: the most natural voice on this phone', voiceName())}${vl.sort((a, b) => (b.natural - a.natural) || (a.lang < b.lang ? -1 : 1)).map(v => opt(v.name, `${v.natural ? '⭐ ' : ''}${v.name} (${v.lang})`, voiceName())).join('')}</select><div class="row" style="margin-top:6px"><button class="sm" data-act="vTest">▶️ Listen</button></div>` : '<p class="sm mute">This phone has no voices to choose from.</p>'; })()}
      <p class="mute xs" style="margin:6px 0 0">The voice is the one built into your phone, so it is free; ⭐ marks the more natural ones. For the best Urdu voice, install Google's speech services or the Urdu voice in your phone's text-to-speech settings. Duas, Quran verses and Arabic phrases are never read aloud: they are shown as text only. A fully human-sounding live voice needs a paid service.</p></div>`,
    weather: p => `<div class="card"><h3>Weather city</h3><p class="sm mute" style="margin:6px 0">The Home page shows the weather for this city. Weather comes from the free Open-Meteo service.</p>
      ${field('wCity', 'City', inp('wCity', p.city || S.me.city || '', 'placeholder="e.g. Lahore"'))}<div class="row" style="margin-top:8px"><button class="pri" data-act="wSave">Save</button></div></div>`,
    storage: () => `<div class="card"><h3>Storage & data</h3><p class="sm mute" style="margin:6px 0">The app keeps a copy of your data on this phone so it opens fast and works without internet. "Sign out and clear this phone" removes that copy and signs you out. Do this on any phone that is not yours.</p>
      <button class="danger" data-act="signoutClean">Sign out and clear this phone</button></div>`,
    help: () => `<div class="card"><div class="brand"><img src="logo.svg" alt="" width="64" height="64"><div><h3>Family Welfare Fund</h3><div class="mute sm">by Junaid Khan</div></div></div>
      <p class="sm">Help for our family, built to last for generations. Questions? Ask the assistant (the 🤖 button), or write to the Chairman in the chat.</p>
      <p class="mute xs" style="margin:0">Times are shown as ${esc(L.zoneLabel())}, ${esc(L.fmtDT(Date.now()))}.</p></div>`,
  };
  ACT.vTest = () => { const u = say(LANG === 'ur' ? 'السلام علیکم! میں آپ کی فیملی ویلفیئر فنڈ کی مددگار ہوں۔' : 'Assalam-o-Alaikum! I am your Family Welfare Fund helper.', { fallback: 'Assalam-o-Alaikum! Main aap ki Family Welfare Fund ki madadgar hoon.' }); if (!u) toast('This phone or browser has no voice to speak with. Check the text-to-speech settings of the phone.'); };
  // voices load late on some phones
  try { window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if (sub === 'assistant') render(); }); } catch (e) {}
  ACT.prefOpen = t => { sub = t.dataset.k; render(); scrollTo?.(0, 0); };
  ACT.prefBack = () => { sub = ''; render(); };
  ACT.signoutClean = () => { if (window.confirm('Sign out and remove the fund data from this phone?')) X().signOut?.(); };
  ACT.wSave = () => { set({ city: $('#wCity').value.trim() }); try { localStorage.removeItem('wx'); } catch (e) {} toast('Saved.'); sub = ''; render(); };
  ACT.lockNow = () => X().lockNow?.();
  ACT.bioOn = async () => {
    if (!(await X().bioAvailable?.())) return $('#bioErr').textContent = 'This phone or browser cannot do this. Use the app PIN instead (Chrome on Android and Safari on iPhone usually can).';
    try { await X().bioEnable(); toast('Fingerprint / phone lock is on.'); render(); } catch (e) { $('#bioErr').textContent = 'It was not turned on. Please try again.'; }
  };
  ACT.bioOff = () => { if (!window.confirm('Turn off the fingerprint / phone lock on this phone?')) return; X().bioRemove?.(); toast('Turned off.'); render(); };
  ACT.pinOff = () => { if (!window.confirm('Turn off the PIN lock on this phone?')) return; X().removePin?.(); toast('PIN lock is off.'); render(); };
  ACT.pinSet = () => openDialog(`<form data-form="pinSet" class="dlg" style="padding:0"><div class="dh"><h3>App PIN</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    <p class="sm mute" style="margin:0">Choose 4 to 6 numbers. Do not use your birthday or 1234.</p>
    ${field('pn1', 'New PIN', inp('pn1', '', 'type="password" inputmode="numeric" maxlength="6" autocomplete="off"'))}${field('pn2', 'Repeat the PIN', inp('pn2', '', 'type="password" inputmode="numeric" maxlength="6" autocomplete="off"'))}
    <p class="err" id="pnErr"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Save PIN</button></div></form>`);
  FORM.pinSet = async () => {
    const a = $('#pn1').value, b = $('#pn2').value;
    if (!/^\d{4,6}$/.test(a)) return $('#pnErr').textContent = 'The PIN must be 4 to 6 numbers.';
    if (/^(\d)\1+$/.test(a) || '0123456789'.includes(a) || '9876543210'.includes(a)) return $('#pnErr').textContent = 'This PIN is too easy to guess.';
    if (a !== b) return $('#pnErr').textContent = 'The two PINs do not match.';
    await X().savePin?.(a); closeDialog(); toast('PIN lock is on.'); render();
  };
  document.addEventListener('change', e => {
    if (e.target?.id === 'vPick') { setVoiceName(e.target.value); return toast('Saved.'); }
    const el = e.target; if (!el.matches?.('[data-pref]')) return;
    const k = el.dataset.pref, v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'lang') return setLang(v);
    if (k === 'lockAfter' || k === 'signOutAfter') { X().setLockPrefs?.({ [k === 'lockAfter' ? 'after' : 'signOutAfter']: +v }); return toast('Saved.'); }
    set({ [k]: k === 'voiceRate' ? +v : v }); if (k === 'showAsst') render();
  });
  return api;
}
