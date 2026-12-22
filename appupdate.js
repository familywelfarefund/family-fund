// v9.5: App update, under Settings for everyone. The web part always updates by itself; the Android app checks
// app-version.json on the site, and with auto update on it offers the new APK when one is published (Android needs one tap
// on Install for apps outside the Play Store). When the Chairman's app sees a new version, everyone is notified once.
export function installAppUpdate(ctx) {
  const { S, VIEWS, ACT, dbApi, esc, toast, openDialog, isAdmin, superAdmin } = ctx;
  const X = ctx.X, WEB = '9.5';
  const native = () => { try { return window.FFNative?.appVersion?.() || (navigator.userAgent.match(/FamilyFundApp\/([\d.]+)/) || [])[1] || ''; } catch (e) { return ''; } };
  const newer = (a, b) => { const p = s => String(s || '0').split('.').map(n => +n || 0); const x = p(a), y = p(b); for (let i = 0; i < 4; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  const auto = () => localStorage.getItem('fwfAutoUpd') !== '0';
  let info = null, asked = false;
  async function fetchInfo() { try { const r = await fetch('app-version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) info = await r.json(); } catch (e) {} return info; }
  const apkUrl = () => new URL(info?.apk || 'Family-Welfare-Fund-Android.apk', location.href).href;
  function offer() {
    if (!info) return;
    openDialog(`<div class="dh"><h3>New app version ${esc(info.android)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm" style="margin:0 0 8px">You have version ${esc(native() || '?')}. What is new:</p><ul class="sm" style="margin:0 0 10px">${(info.notes || []).map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      <p class="xs mute keep">The file opens in your phone's browser; tap Install when Android asks. Your data stays as it is.</p>
      <div class="row"><button data-act="close">Later</button><button class="pri" data-act="appUpdNow">Update now</button></div>`);
  }
  ACT.appUpdNow = () => { const u = apkUrl(); try { if (window.FFNative?.openExternal) window.FFNative.openExternal(u); else location.href = u; } catch (e) { location.href = u; } };
  ACT.appUpdCheck = async () => { await fetchInfo(); if (!info) return toast('Could not check right now. Try again later.'); if (native() && newer(info.android, native())) offer(); else toast(native() ? 'You have the newest app.' : 'The web app is always up to date.'); ctx.render(); };
  ACT.appUpdAuto = t => { localStorage.setItem('fwfAutoUpd', t.checked ? '1' : '0'); toast(t.checked ? 'Auto update is on.' : 'Auto update is off.'); };
  const card = () => `<div class="card"><h3>📲 App update</h3>
    <div class="kv sm" style="color:inherit;margin:6px 0"><span>Web app</span><span>${WEB} <span class="mute">(updates by itself)</span></span>${native() ? `<span>Android app</span><span>${esc(native())}</span>` : ''}${info ? `<span>Newest</span><span>${esc(info.android)} · ${esc(info.date || '')}</span>` : ''}</div>
    ${native() ? `<label class="chk"><input type="checkbox" data-act="appUpdAuto"${auto() ? ' checked' : ''}> Auto update: offer a new version as soon as it is out</label>` : ''}
    <div class="row" style="margin-top:8px"><button class="sm pri" data-act="appUpdCheck">Check for update</button>${!native() ? '<a class="btn sm" href="get-app.html">Get the Android app</a>' : ''}</div></div>`;
  const base = VIEWS.prefs; VIEWS.prefs = () => (base ? base() : '') + card();
  // once per open: the phone app offers a new version; the Chairman's app tells everyone once
  let done = false;
  const afterData = async () => {
    if (done || !S.me) return; done = true;
    await fetchInfo(); if (!info) return;
    if (native() && auto() && newer(info.android, native()) && !asked) { asked = true; setTimeout(offer, 2500); }
    if (superAdmin()) { const last = S.cfgRaw?.appAnnounced || ''; const v = `${info.android}/${info.web}`; if (last !== v) { try { await dbApi.merge('config', 'main', { appAnnounced: v }); if (last) X().notify?.('all', `📲 New app version ${info.android}`, (info.notes || []).join(' ') + ' Open Settings › App update.', 'info', 'appv-' + v); } catch (e) {} } }
  };
  return { afterData };
}
