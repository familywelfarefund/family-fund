// WhatsApp-style family chat: day separators, reply, emoji reactions, copy, emoji picker, Enter to send,
// jump to the newest message, the admin's pinned message, pictures and voice notes (founders and admins only),
// the Admin badge, and name colours by what each person gave to the common fund this year.
export function installChat(ctx) {
  const { L, S, VIEWS, AFTER, PATCH, ACT, FORM, dbApi, now, newId, $, $$, esc, toast, friendly, uid, isAdmin, superAdmin, isFounder, avatar } = ctx;
  const X = ctx.X;
  const api = {};
  const EMOJI = '😀 😂 😊 😍 🥰 😘 😉 😎 🤗 🤲 🙏 👍 👏 💪 ❤️ 💚 💙 🌹 🌸 🎉 🎂 🎁 🕌 🌙 ⭐ ☀️ 🌧️ ☕ 🍰 🍉 😢 😔 😮 🤔 👋 ✅ 💯 🏆 📚 🇵🇰'.split(' ');
  const QUICK = ['👍', '❤️', '😂', '😮', '😢', '🤲'];
  const TIER_CLASS = L.TIER_KEYS;
  let reply = null, sel = '', lastCount = 0, prefill = '';
  api.chatPrefill = t => { prefill = t; };

  const tiers = () => S.pubTiers || {};
  const isOwnerUid = u => (S.owner?.uid || tiers().owner) === u;
  const nameClass = u => { const t = (tiers().map || {})[u] || 0; return t ? 'nm-' + TIER_CLASS[t] : ''; };
  function badges(m) {
    const t = tiers(), out = [];
    if (isOwnerUid(m.uid)) out.push(`<span class="badge adm">${esc(L.CHAIR_TITLE.en)}</span>`);
    else if ((t.admins || []).includes(m.uid)) out.push('<span class="badge adm2">Admin</span>');
    if ((t.founders || []).includes(m.uid)) out.push('<span class="badge fnd">Founder</span>');
    if ((t.map || {})[m.uid] === 5) out.push('<span aria-label="crown" title="2 lakh+">👑</span>');
    return out.join('');
  }
  const canMedia = () => isAdmin() || isFounder();
  const dayLabel = k => { const t = L.dayKey(Date.now()), y = L.dayKey(Date.now() - 864e5); return k === t ? 'Today' : k === y ? 'Yesterday' : L.fmtDT(L.parseISO(k).getTime() + 12 * 3600e3).split(',')[0]; };

  function msgHtml(m, prevUid) {
    const mine = m.uid === uid(), rx = m.reactions || {}, counts = {};
    Object.values(rx).forEach(e => { if (e) counts[e] = (counts[e] || 0) + 1; });
    const showName = !mine && prevUid !== m.uid;
    const q = m.replyTo ? `<a href="#" class="quote" data-act="chatJump" data-id="${esc(m.replyTo.id)}"><b>${esc(m.replyTo.name || '')}</b><span>${esc((m.replyTo.text || '').slice(0, 90))}</span></a>` : '';
    const body = m.kind === 'audio' ? `<audio controls preload="none" src="${m.audio}"></audio>${m.dur ? `<div class="xs mute">${m.dur}s</div>` : ''}` : m.kind === 'image' ? `<img src="${m.image}" alt="Picture from ${esc(m.name || '')}" style="max-width:100%;border-radius:10px">` : `<div class="tx">${esc(m.text).replace(/\n/g, '<br>')}</div>`;
    return `<div class="mrow ${mine ? 'me' : ''}" data-mid="${esc(m.id)}">${!mine ? `<span class="mav">${showName ? avatar({ uid: m.uid, name: m.name }, 30) : ''}</span>` : ''}
      <div class="msg ${mine ? 'me' : ''}${sel === m.id ? ' sel' : ''}" data-act="chatSel" data-id="${esc(m.id)}" tabindex="0" role="button" aria-label="Message options">
      ${showName ? `<div class="who"><span class="${nameClass(m.uid)}">${esc(m.name || '')}</span>${badges(m)}</div>` : ''}${q}${body}
      <div class="meta"><span class="dt" title="${esc(L.fmtDT(m.createdAt))}">${esc(L.fmtDT(m.createdAt, { short: true, noZone: true }))}</span></div>
      ${Object.keys(counts).length ? `<div class="rxs">${Object.entries(counts).map(([e, n]) => `<span>${e}${n > 1 ? n : ''}</span>`).join('')}</div>` : ''}
      ${sel === m.id ? `<div class="mact" role="toolbar" aria-label="Message actions">${QUICK.map(e => `<button type="button" data-act="chatReact" data-id="${esc(m.id)}" data-e="${e}" class="${rx[uid()] === e ? 'on' : ''}" aria-label="React ${e}">${e}</button>`).join('')}
        <button type="button" data-act="chatReply" data-id="${esc(m.id)}">Reply</button>${m.kind === 'text' ? `<button type="button" data-act="chatCopy" data-id="${esc(m.id)}">Copy</button>` : ''}${isAdmin() ? `<button type="button" data-act="chatPin" data-id="${esc(m.id)}">Pin</button>` : ''}${isAdmin() || mine ? `<button type="button" class="danger" data-act="chatDel" data-id="${esc(m.id)}">Delete</button>` : ''}</div>` : ''}
      </div></div>`;
  }
  function items() {
    const out = []; let day = '', prev = '';
    for (const m of S.chat) {
      const k = L.dayKey(m.createdAt);
      if (k && k !== day) { day = k; prev = ''; out.push({ key: 'd' + k, html: `<div class="dsep"><span>${esc(dayLabel(k))}</span></div>` }); }
      const rx = JSON.stringify(m.reactions || {});
      out.push({ key: m.id, sig: rx + (sel === m.id) + prev + (S.avatars[m.uid] ? 1 : 0) + nameClass(m.uid), html: msgHtml(m, prev) });
      prev = m.uid;
    }
    return out;
  }
  // update the list in place, so voice notes keep playing and the scroll position stays
  function reconcile(list) {
    const want = items(), old = new Map([...list.children].map(n => [n.dataset.key, n])), keep = new Set();
    want.forEach((it, i) => {
      let n = old.get(it.key);
      if (!n || n.dataset.sig !== String(it.sig ?? '')) { const d = document.createElement('div'); d.innerHTML = it.html; n = d.firstElementChild; n.dataset.key = it.key; n.dataset.sig = String(it.sig ?? ''); }
      keep.add(n);
      if (list.children[i] !== n) list.insertBefore(n, list.children[i] || null);
    });
    [...list.children].forEach(n => { if (!keep.has(n)) n.remove(); });
  }
  const pinned = () => S.chatMeta?.pinned || null;
  VIEWS.chat = () => {
    const pin = pinned();
    return `<div class="chatwrap"><div class="chathead">${'<img src="logo.svg" alt="" width="36" height="36" style="border-radius:50%">'}<div style="flex:1"><b>Family chat</b><div class="xs mute">${S.chat.length ? 'Times in ' + esc(L.zoneLabel()) : 'Say salam to the family!'}</div></div></div>
      ${pin ? `<div class="pinbar"><a href="#" data-act="chatJump" data-id="${esc(pin.id)}">📌 <b>${esc(pin.name || '')}</b>: ${esc((pin.text || '').slice(0, 120))}</a>${isAdmin() ? '<button type="button" class="sm" data-act="chatUnpin" aria-label="Unpin">✕</button>' : ''}</div>` : ''}
      <div id="chatList" class="chatlist wall" aria-live="polite"></div>
      <button type="button" id="chatDown" class="chatdown hidden" data-act="chatDown" aria-label="Go to the newest message">⌄ <span id="chatNew"></span></button>
      <div id="replyBar" class="replybar hidden"></div>
      <div id="emojiBox" class="emojibox hidden" role="dialog" aria-label="Emoji">${EMOJI.map(e => `<button type="button" data-act="chatEmoji" data-e="${e}">${e}</button>`).join('')}</div>
      <form data-form="chat" class="chatbar"><button type="button" data-act="chatEmojiBox" aria-label="Emoji">😊</button><textarea id="chText" rows="1" placeholder="Message" maxlength="1000" aria-label="Message"></textarea>
       ${canMedia() ? '<label class="btn" title="Send a picture" style="min-height:44px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;margin:0">📷<input type="file" id="chImg" accept="image/*" hidden></label><button type="button" id="micBtn" data-act="chatMic" aria-label="Record a voice message">🎤</button>' : ''}<button class="pri send" aria-label="Send">➤</button></form>
      <p class="mute xs" style="margin:6px 0 0">${canMedia() ? 'You can share pictures and voice messages (up to 60 seconds).' : 'Pictures and voice messages are shared by the founders and the admin.'} Name colours show this year's gifts to the common fund.</p></div>`;
  };
  const near = l => l.scrollHeight - l.scrollTop - l.clientHeight < 120;
  PATCH.chat = () => {
    const l = $('#chatList'); if (!l) return;
    const stay = near(l), before = S.chat.length;
    reconcile(l);
    if (before > lastCount && lastCount && S.chat.slice(lastCount - before).some(m => m.uid !== uid())) X().beep?.('msg');
    const newN = before - lastCount; lastCount = before;
    if (stay) l.scrollTop = l.scrollHeight; else if (newN > 0) { const b = $('#chatNew'); b.textContent = (+b.textContent || 0) + newN; $('#chatDown').classList.remove('hidden'); }
  };
  AFTER.chat = () => {
    const l = $('#chatList'); reconcile(l); lastCount = S.chat.length; l.scrollTop = l.scrollHeight;
    l.addEventListener('scroll', () => { const hide = near(l); $('#chatDown').classList.toggle('hidden', hide); if (hide) $('#chatNew').textContent = ''; });
    const ta = $('#chText');
    if (prefill) { ta.value = prefill; prefill = ''; }
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && X().prefs?.().enterSend !== false) { e.preventDefault(); ta.form.requestSubmit ? ta.form.requestSubmit() : ta.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } });
    $('#chImg')?.addEventListener('change', sendImage);
    drawReply();
  };
  function drawReply() {
    const b = $('#replyBar'); if (!b) return;
    b.classList.toggle('hidden', !reply);
    b.innerHTML = reply ? `<div style="flex:1"><b>${esc(reply.name)}</b><div class="xs mute">${esc(reply.text.slice(0, 90))}</div></div><button type="button" class="sm" data-act="chatNoReply" aria-label="Cancel reply">✕</button>` : '';
  }
  const sendMsg = data => dbApi.set('chat', newId('chat'), { uid: uid(), name: S.me.name, createdAt: now(), ...(reply ? { replyTo: reply } : {}), ...data });
  FORM.chat = async f => {
    const t = $('#chText').value.trim(); if (!t) return;
    try { await sendMsg({ kind: 'text', text: t }); $('#chText').value = ''; $('#chText').style.height = 'auto'; reply = null; drawReply(); S.dirtyView = null; const l = $('#chatList'); if (l) l.scrollTop = l.scrollHeight; }
    catch (e) { toast(friendly(e)); }
    $('#chText')?.focus();
  };
  async function sendImage(e) {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await X().smallPicture(file, 900, 420000).catch(async () => { throw new Error('x'); }); await sendMsg({ kind: 'image', image: url }); reply = null; drawReply(); toast('Picture sent.'); } catch (x) { toast('This picture could not be sent.'); }
    e.target.value = '';
  }
  // voice notes: founders and admins only
  let rec = null;
  ACT.chatMic = async () => {
    if (!canMedia()) return toast('Voice messages are shared by the founders and the admin.');
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') return toast('Voice messages are not supported in this browser.');
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast('Please allow the microphone to send a voice message.'); }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 }), chunks = []; let secs = 0;
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    const btn = $('#micBtn'), tick = setInterval(() => { secs++; if (btn) btn.textContent = `⏹ ${secs}s`; if (secs >= 60) mr.stop(); }, 1000);
    mr.onstop = async () => {
      clearInterval(tick); stream.getTracks().forEach(x => x.stop()); rec = null; const b = $('#micBtn'); if (b) b.textContent = '🎤';
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 400000) return toast('That message is too long. Keep it under a minute.');
      if (blob.size < 800) return;
      const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      try { await sendMsg({ kind: 'audio', audio: url, dur: secs }); reply = null; drawReply(); } catch (e) { toast(friendly(e)); }
    };
    rec = mr; mr.start(); if (btn) btn.textContent = '⏹ 0s'; toast('Recording… press the button again to send.');
  };
  const byId = id => S.chat.find(m => m.id === id);
  const repaint = () => { const l = $('#chatList'); if (l) reconcile(l); };
  ACT.chatSel = (t, ev) => { if (ev.target.closest('a,button,audio')) return; sel = sel === t.dataset.id ? '' : t.dataset.id; repaint(); };
  ACT.chatReact = async t => { const m = byId(t.dataset.id); if (!m) return; const cur = (m.reactions || {})[uid()]; sel = ''; try { await dbApi.update('chat', m.id, { [`reactions.${uid()}`]: cur === t.dataset.e ? '' : t.dataset.e }); } catch (e) { toast(friendly(e)); } repaint(); };
  ACT.chatReply = t => { const m = byId(t.dataset.id); if (!m) return; reply = { id: m.id, name: m.name || '', text: m.kind === 'text' ? m.text : m.kind === 'image' ? '📷 Picture' : '🎤 Voice message' }; sel = ''; repaint(); drawReply(); $('#chText')?.focus(); };
  ACT.chatNoReply = () => { reply = null; drawReply(); };
  ACT.chatCopy = async t => { const m = byId(t.dataset.id); sel = ''; repaint(); try { await navigator.clipboard.writeText(m.text); toast('Copied.'); } catch (e) { toast('Could not copy.'); } };
  ACT.chatPin = async t => { const m = byId(t.dataset.id); sel = ''; try { await dbApi.merge('chatMeta', 'main', { pinned: { id: m.id, name: m.name || '', text: m.kind === 'text' ? m.text : m.kind === 'image' ? '📷 Picture' : '🎤 Voice message', by: uid(), at: now() } }); toast('Pinned for everyone.'); } catch (e) { toast(friendly(e)); } };
  ACT.chatUnpin = async () => { try { await dbApi.merge('chatMeta', 'main', { pinned: null }); } catch (e) { toast(friendly(e)); } };
  ACT.chatDel = async t => { sel = ''; if (!window.confirm('Delete this message for everybody?')) return repaint(); try { await dbApi.remove('chat', t.dataset.id); } catch (e) { toast(friendly(e)); } };
  ACT.chatJump = (t, ev) => { ev?.preventDefault(); const n = $(`#chatList [data-mid="${CSS.escape(t.dataset.id)}"]`); if (!n) return toast('That message is older than the chat shows.'); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 1400); };
  ACT.chatDown = () => { const l = $('#chatList'); l.scrollTop = l.scrollHeight; $('#chatNew').textContent = ''; $('#chatDown').classList.add('hidden'); };
  ACT.chatEmojiBox = () => $('#emojiBox').classList.toggle('hidden');
  ACT.chatEmoji = t => { const ta = $('#chText'), p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + t.dataset.e + ta.value.slice(ta.selectionEnd ?? p); ta.focus(); try { ta.setSelectionRange(p + t.dataset.e.length, p + t.dataset.e.length); } catch (e) {} };
  return api;
}
