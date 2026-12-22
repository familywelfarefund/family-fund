// WhatsApp-style family chat: day separators, reply, emoji reactions, copy, emoji picker, Enter to send,
// jump to the newest message, pinned message, pictures, voice notes, stickers, announcements and wallpapers by chat rank,
// rank badges and name colours (by title or by what each person gave to the common fund this year), and the Chairman's anonymous messages.
export function installChat(ctx) {
  const { L, S, VIEWS, AFTER, PATCH, ACT, FORM, dbApi, now, newId, $, $$, esc, toast, friendly, uid, isAdmin, superAdmin, isFounder, avatar } = ctx;
  const X = ctx.X;
  const api = {};
  const EMOJI_CATS = [["😀", "Smileys and people", ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "☺️", "😚", "😙", "🥲", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "😎", "🤓", "🧐", "😕", "😟", "🙁", "☹️", "😮", "😯", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "💩", "🤡", "👻", "👽", "🤖", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾", "👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💅", "🤳", "💪", "🦾", "🦵", "🦶", "👂", "👃", "🧠", "👀", "👁️", "👅", "👄", "👶", "🧒", "👦", "👧", "🧑", "👱", "👨", "🧔", "👩", "🧓", "👴", "👵", "🙍", "🙎", "🙅", "🙆", "💁", "🙋", "🧏", "🙇", "🤦", "🤷", "👮", "👷", "💂", "🕵️", "👨\u200d⚕️", "👩\u200d⚕️", "👨\u200d🎓", "👩\u200d🎓", "👨\u200d🏫", "👩\u200d🏫", "👨\u200d⚖️", "👩\u200d⚖️", "👨\u200d🌾", "👩\u200d🌾", "👨\u200d🍳", "👩\u200d🍳", "👨\u200d🔧", "👨\u200d🏭", "👨\u200d💼", "👩\u200d💼", "👨\u200d🔬", "👨\u200d💻", "👩\u200d💻", "👨\u200d✈️", "👰", "🤵", "🤰", "🤱", "👼", "🧕", "👳", "👲", "🧑\u200d🤝\u200d🧑", "👪", "👨\u200d👩\u200d👦", "👨\u200d👩\u200d👧\u200d👦", "💑", "💏", "🚶", "🏃", "🧎", "💃", "🕺"]], ["🐻", "Animals and nature", ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐔", "🐧", "🐦", "🐤", "🦆", "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐜", "🕷️", "🐢", "🐍", "🦎", "🐙", "🦑", "🦐", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳", "🐋", "🦈", "🐊", "🐅", "🐆", "🦓", "🦍", "🐘", "🦛", "🦏", "🐪", "🐫", "🦒", "🦘", "🐃", "🐂", "🐄", "🐎", "🐖", "🐏", "🐑", "🦙", "🐐", "🦌", "🐕", "🐈", "🐓", "🦃", "🦚", "🦜", "🦢", "🕊️", "🐇", "🐿️", "🦔", "🐾", "🌵", "🎄", "🌲", "🌳", "🌴", "🌱", "🌿", "☘️", "🍀", "🎍", "🍃", "🍂", "🍁", "🍄", "🌾", "💐", "🌷", "🌹", "🥀", "🌺", "🌸", "🌼", "🌻", "🌞", "🌝", "🌛", "🌜", "🌚", "🌕", "🌙", "🌎", "🌍", "🌏", "🪐", "💫", "⭐", "🌟", "✨", "⚡", "☄️", "💥", "🔥", "🌪️", "🌈", "☀️", "🌤️", "⛅", "🌥️", "☁️", "🌦️", "🌧️", "⛈️", "🌩️", "🌨️", "❄️", "☃️", "⛄", "🌬️", "💨", "💧", "💦", "☔", "🌊"]], ["🍔", "Food and drink", ["🍏", "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶️", "🌽", "🥕", "🧄", "🧅", "🥔", "🍠", "🥐", "🥯", "🍞", "🥖", "🥨", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🌭", "🍔", "🍟", "🍕", "🥪", "🥙", "🧆", "🌮", "🌯", "🥗", "🥘", "🥫", "🍝", "🍜", "🍲", "🍛", "🍣", "🍱", "🥟", "🍤", "🍙", "🍚", "🍘", "🍥", "🥠", "🍢", "🍡", "🍧", "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍮", "🍭", "🍬", "🍫", "🍿", "🍩", "🍪", "🌰", "🥜", "🍯", "🥛", "🍼", "☕", "🍵", "🧃", "🥤", "🧋", "🧉", "🧊", "🥢", "🍽️", "🍴", "🥄"]], ["⚽", "Activity", ["⚽", "🏀", "🏈", "⚾", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱", "🏓", "🏸", "🏒", "🏑", "🥍", "🏏", "🥅", "⛳", "🏹", "🎣", "🥊", "🥋", "🎽", "🛹", "🛼", "⛸️", "🥌", "🎿", "🏋️", "🤸", "🤺", "🤾", "🏊", "🚴", "🏆", "🥇", "🥈", "🥉", "🏅", "🎖️", "🎗️", "🎫", "🎟️", "🎪", "🎭", "🎨", "🎬", "🎤", "🎧", "🎼", "🎹", "🥁", "🎷", "🎺", "🎸", "🪕", "🎻", "🎲", "♟️", "🎯", "🎳", "🎮", "🎰", "🧩"]], ["🚗", "Travel and places", ["🚗", "🚕", "🚙", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚐", "🚚", "🚛", "🚜", "🛵", "🏍️", "🚲", "🛴", "🚨", "🚔", "🚍", "🚘", "🚖", "🚡", "🚠", "🚟", "🚃", "🚋", "🚞", "🚝", "🚄", "🚅", "🚈", "🚂", "🚆", "🚇", "🚊", "🚉", "✈️", "🛫", "🛬", "🛩️", "💺", "🚁", "🚀", "🛸", "⛵", "🚤", "🛥️", "🛳️", "⛴️", "🚢", "⚓", "⛽", "🚧", "🚦", "🚥", "🗺️", "🗿", "🗽", "🗼", "🏰", "🏯", "🏟️", "🎡", "🎢", "🎠", "⛲", "⛱️", "🏖️", "🏝️", "🏜️", "🌋", "⛰️", "🏔️", "🗻", "🏕️", "⛺", "🏠", "🏡", "🏘️", "🏚️", "🏗️", "🏭", "🏢", "🏬", "🏣", "🏤", "🏥", "🏦", "🏨", "🏪", "🏫", "🏩", "💒", "🏛️", "⛪", "🕌", "🕍", "🕋", "⛩️", "🛤️", "🛣️", "🗾", "🌅", "🌄", "🌠", "🎇", "🎆", "🌇", "🌆", "🏙️", "🌃", "🌌", "🌉", "🌁"]], ["💡", "Objects", ["⌚", "📱", "📲", "💻", "⌨️", "🖥️", "🖨️", "🖱️", "💽", "💾", "💿", "📀", "📷", "📸", "📹", "🎥", "📞", "☎️", "📟", "📠", "📺", "📻", "🎙️", "⏱️", "⏰", "🕰️", "⌛", "⏳", "📡", "🔋", "🔌", "💡", "🔦", "🕯️", "🧯", "💸", "💵", "💴", "💶", "💷", "💰", "💳", "💎", "⚖️", "🧰", "🔧", "🔨", "⚒️", "🛠️", "⛏️", "🔩", "⚙️", "🧱", "⛓️", "🧲", "🔫", "💣", "🧨", "🔪", "🗡️", "⚔️", "🛡️", "🔮", "📿", "🧿", "💈", "⚗️", "🔭", "🔬", "🩺", "💊", "💉", "🩸", "🧬", "🦠", "🧫", "🧪", "🌡️", "🧹", "🧺", "🧻", "🚽", "🚰", "🚿", "🛁", "🧼", "🪒", "🧽", "🧴", "🛎️", "🔑", "🗝️", "🚪", "🪑", "🛋️", "🛏️", "🧸", "🖼️", "🛍️", "🛒", "🎁", "🎈", "🎏", "🎀", "🎊", "🎉", "🎎", "🏮", "🎐", "🧧", "✉️", "📩", "📨", "📧", "💌", "📥", "📤", "📦", "🏷️", "📪", "📫", "📬", "📭", "📮", "📯", "📜", "📃", "📄", "📑", "🧾", "📊", "📈", "📉", "🗒️", "🗓️", "📆", "📅", "🗑️", "📇", "🗃️", "🗳️", "🗄️", "📋", "📁", "📂", "🗂️", "🗞️", "📰", "📓", "📔", "📒", "📕", "📗", "📘", "📙", "📚", "📖", "🔖", "🧷", "🔗", "📎", "🖇️", "📐", "📏", "🧮", "📌", "📍", "✂️", "🖊️", "🖋️", "✒️", "🖌️", "🖍️", "📝", "✏️", "🔍", "🔎", "🔏", "🔐", "🔒", "🔓"]], ["❤️", "Symbols", ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "☪️", "🕉️", "☸️", "✡️", "🔯", "🕎", "☯️", "☦️", "🛐", "⛎", "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓", "🆔", "⚛️", "🉑", "☢️", "☣️", "📴", "📳", "✴️", "🆚", "💮", "🉐", "㊙️", "㊗️", "🅰️", "🅱️", "🆎", "🆑", "🅾️", "🆘", "❌", "⭕", "🛑", "⛔", "📛", "🚫", "💯", "💢", "♨️", "🚷", "🚯", "🚳", "🚱", "🔞", "📵", "🚭", "❗", "❕", "❓", "❔", "‼️", "⁉️", "🔅", "🔆", "〽️", "⚠️", "🚸", "🔱", "⚜️", "🔰", "♻️", "✅", "🈯", "💹", "❇️", "✳️", "❎", "🌐", "💠", "Ⓜ️", "🌀", "💤", "🏧", "🚾", "♿", "🅿️", "🚹", "🚺", "🚼", "🚻", "🚮", "🎦", "📶", "🈁", "🔣", "ℹ️", "🔤", "🔡", "🔠", "🆖", "🆗", "🆙", "🆒", "🆕", "🆓", "0️⃣", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟", "🔢", "#️⃣", "*️⃣", "▶️", "⏸️", "⏯️", "⏹️", "⏺️", "⏭️", "⏮️", "⏩", "⏪", "🔀", "🔁", "🔂", "◀️", "🔼", "🔽", "➡️", "⬅️", "⬆️", "⬇️", "↗️", "↘️", "↙️", "↖️", "↕️", "↔️", "↪️", "↩️", "⤴️", "⤵️", "🔄", "🔃", "🎵", "🎶", "➕", "➖", "➗", "✖️", "💲", "💱", "™️", "©️", "®️", "〰️", "➰", "➿", "🔚", "🔙", "🔛", "🔝", "🔜", "✔️", "☑️", "🔘", "🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "⚫", "⚪", "🟤", "🔺", "🔻", "🔸", "🔹", "🔶", "🔷", "🔳", "🔲", "▪️", "▫️", "◾", "◽", "◼️", "◻️", "🟥", "🟧", "🟨", "🟩", "🟦", "🟪", "⬛", "⬜", "🟫", "🔈", "🔇", "🔉", "🔊", "🔔", "🔕", "📣", "📢", "💬", "💭", "🗯️", "♠️", "♣️", "♥️", "♦️", "🃏", "🎴", "🀄", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚", "🕛"]], ["🏳️", "Flags", ["🇵🇰", "🇸🇦", "🇦🇪", "🇶🇦", "🇰🇼", "🇴🇲", "🇧🇭", "🇹🇷", "🇮🇷", "🇦🇫", "🇨🇳", "🇮🇳", "🇧🇩", "🇲🇾", "🇮🇩", "🇬🇧", "🇺🇸", "🇨🇦", "🇦🇺", "🇳🇿", "🇩🇪", "🇫🇷", "🇮🇹", "🇪🇸", "🇳🇱", "🇸🇪", "🇳🇴", "🇯🇵", "🇰🇷", "🇪🇬", "🇯🇴", "🇿🇦", "🏳️", "🏴", "🏁", "🚩", "🏳️\u200d🌈", "🇺🇳"]]];
  const EMOJI = EMOJI_CATS.flatMap(c => c[2]);
  // WhatsApp-style emoji panel: recently used first, then one tab per group; also used to react to a message with any emoji
  const recentEmoji = () => { try { return JSON.parse(localStorage.getItem('recentEmoji') || '[]').slice(0, 24); } catch (e) { return []; } };
  const useEmoji = e => { try { localStorage.setItem('recentEmoji', JSON.stringify([e, ...recentEmoji().filter(x => x !== e)].slice(0, 24))); } catch (x) {} };
  let emoTab = -1, emoFor = '';
  const emojiPanel = () => { const tabs = [['🕘', 'Recent', recentEmoji()], ...EMOJI_CATS]; if (emoTab < 0) emoTab = recentEmoji().length ? 0 : 1;
    return `<div class="emotabs" role="tablist">${tabs.map((c, i) => `<button type="button" role="tab" aria-selected="${i === emoTab}" class="${i === emoTab ? 'on' : ''}" data-act="chatEmoTab" data-i="${i}" title="${c[1]}" aria-label="${c[1]}">${c[0]}</button>`).join('')}</div>
      <div class="emogrid">${(tabs[emoTab][2].length ? tabs[emoTab][2] : ['🙂']).map(e => `<button type="button" data-act="chatEmoji" data-e="${e}">${e}</button>`).join('')}</div>`; };
  const QUICK = ['👍', '❤️', '😂', '😮', '😢', '🤲'];
  const TIER_CLASS = L.TIER_KEYS;
  let reply = null, sel = '', lastCount = 0, prefill = '';
  // which chat is open: 'group' (the whole family) or the id of a one-to-one chat; on a phone the list shows first
  let cur = 'group', showList = true, dmUnsub = null, dmFor = '', readT = 0, opened = null;
  const me = () => uid();
  const isGroup = () => cur === 'group';
  const conv = id => (S.dms || []).find(d => d.id === id) || (opened && opened.id === id ? opened : null);
  const otherOf = d => (d?.members || []).find(u => u !== me()) || '';
  const nameOf = u => (S.pubDir?.list || []).find(x => x.uid === u)?.name || conv(cur)?.names?.[u] || userNameAny(u);
  const userNameAny = u => (ctx.userName?.(u)) || '';
  const msgs = () => isGroup() ? S.chat : (S.dmMsgs[cur] || []);
  const collOf = () => isGroup() ? 'chat' : `dms/${cur}/msgs`;
  const ms = v => L.toMs(v) || 0;
  // v9.3: chat messages (family group and private chats) are kept for 7 days only. The app hides older ones and
  // removes them: the Chairman's app clears the family group, and each person's app clears their own private messages.
  // A Firestore time-to-live rule on 'expireAt' (see README) also removes them on the server.
  const KEEP_DAYS = 7, KEEP = KEEP_DAYS * 864e5;
  let cleanT = 0;
  async function cleanup() {
    if (!S.me || Date.now() - cleanT < 6 * 3600e3 || !dbApi.olderThan) return; cleanT = Date.now();
    const cut = Date.now() - KEEP;
    try { if (isAdmin()) for (const m of await dbApi.olderThan('chat', cut, 300)) await dbApi.remove('chat', m.id).catch(() => {}); } catch (e) {}
    for (const d of S.dms || []) {
      try { for (const m of await dbApi.olderThan(`dms/${d.id}/msgs`, cut, 300)) if (m.uid === me()) await dbApi.remove(`dms/${d.id}/msgs`, m.id).catch(() => {}); } catch (e) {}
      if (d.last && +(d.last.at || 0) < cut) dbApi.update('dms', d.id, { last: null }).catch(() => {});
    }
  }
  setInterval(cleanup, 60e3); setTimeout(cleanup, 8000);
  // ticks on my own messages: grey when sent, blue when read (in the group: read by everyone)
  function tick(m) {
    if (m.uid !== me()) return '';
    const t = ms(m.createdAt); if (!t) return '<span class="tk" title="Sending">🕓</span>';
    if (isGroup()) {
      const reads = S.chatReads || {}, seen = Object.entries(reads).filter(([u, v]) => u !== me() && u !== 'id' && +v >= t).length, total = Math.max(0, (tiers().members || 0) - 1);
      return `<span class="tk${total && seen >= total ? ' rd' : ''}" title="Seen by ${seen}">✓✓</span>`;
    }
    const d = conv(cur), o = otherOf(d);
    return `<span class="tk${+(d?.read?.[o] || 0) >= t ? ' rd' : ''}" title="${+(d?.read?.[o] || 0) >= t ? 'Read' : 'Delivered'}">✓✓</span>`;
  }
  const groupUnread = () => { const r = +(S.chatReads?.[me()] || 0); return S.chat.filter(m => m.uid !== me() && ms(m.createdAt) > r).length; };
  const dmUnread = d => d.last && L.chatFresh({ createdAt: d.last.at }) && d.last.uid !== me() && +(d.last.at || 0) > +(d.read?.[me()] || 0) ? 1 : 0;
  api.chatUnread = () => { if (!S.me || S.me.status !== 'approved' && !isAdmin()) return 0; return Math.min(99, groupUnread() + (S.dms || []).reduce((a, d) => a + dmUnread(d), 0)); };
  // remember what I have read, at most every few seconds
  function markRead() {
    if (document.visibilityState === 'hidden' || location.hash.slice(1) !== 'chat' || (showList && matchMedia('(max-width:1023.98px)').matches)) return;
    const nowMs = Date.now(); if (nowMs - readT < 4000) return;
    if (isGroup()) { const last = S.chat[S.chat.length - 1]; if (last && +(S.chatReads?.[me()] || 0) < ms(last.createdAt)) { readT = nowMs; dbApi.merge('chatMeta', 'reads', { [me()]: nowMs }).catch(() => {}); } }
    else { const d = conv(cur); if (d && +(d.read?.[me()] || 0) < +(d.last?.at || 0)) { readT = nowMs; dbApi.update('dms', cur, { ['read.' + me()]: nowMs }).catch(() => {}); } }
  }
  function listenDm() {
    if (isGroup() || dmFor === cur) return;
    dmUnsub?.(); dmFor = cur; const id = cur;
    dmUnsub = dbApi.listenLast(`dms/${id}/msgs`, 200, d => { S.dmMsgs[id] = d.slice().reverse().filter(L.chatFresh); ctx.schedule?.(); }, () => {});
  }
  async function openDm(other, name) {
    const ids = [me(), other].sort(), id = ids.join('_');
    try { if (!conv(id)) await dbApi.merge('dms', id, { members: ids, names: { [me()]: S.me?.name || '', [other]: name || '' }, updatedAt: now() }); } catch (e) { return toast(friendly(e)); }
    opened = { id, members: ids, names: { [me()]: S.me?.name || '', [other]: name || '' } };
    cur = id; showList = false; reply = null; sel = ''; lastCount = 0; pushChat(); listenDm(); redraw();
  }
  const redraw = () => { S.lastView = ''; ctx.render?.(); };
  api.chatPrefill = t => { prefill = t; };

  const tiers = () => S.pubTiers || {};
  const isOwnerUid = u => (S.owner?.uid || tiers().owner) === u;
  // chat ranks: colour, badge and perks (published by the Chairman's app; see Rules › Chat ranks)
  const rk = u => isOwnerUid(u) ? 7 : +((tiers().rank || {})[u] || 0);
  // my own rank: what the Chairman's app published, or at least what my own title gives (if that list is not out yet)
  const myRank = () => superAdmin() ? 7 : Math.max(rk(me()), S.me?.founder ? 6 : (S.me?.voting && !S.me?.lapsed) ? 5 : S.me?.advisor ? 4 : 0);
  const privMin = k => { const p = tiers().priv || {}; return p[k] ?? L.CHAT_PRIV[k]; };
  const can = k => isAdmin() || myRank() >= privMin(k);
  // v9.3: the admin can mute a person in the family group (they can still read, and their private chats are not affected)
  const mutedList = () => S.chatMute?.users || {};
  const isMuted = u => !!mutedList()[u];
  // v9.3: the sender can change the words of their own message within one hour
  const canEdit = m => ['text', 'notice'].includes(m.kind) && ms(m.createdAt) && Date.now() - ms(m.createdAt) < 3600e3 && !iAmMuted();
  const iAmMuted = () => isGroup() && !isAdmin() && isMuted(me());
  const nameClass = u => 'rk rk' + rk(u);
  const isAnon = m => !!m.anon;
  function badges(m) {
    if (isAnon(m)) return '';
    const t = tiers(), out = [], r = rk(m.uid), R = L.RANKS[r];
    if (r === 7) out.push(`<span class="badge adm">🛡️ ${esc(L.CHAIR_TITLE.en)}</span>`);
    else if ((t.admins || []).includes(m.uid)) out.push('<span class="badge adm2">Admin</span>');
    if (r >= 4 && r <= 6) out.push(`<span class="badge rkb rkb${r}">${R.badge} ${esc(R.en)}</span>`);
    else if (r === 2 || r === 3) out.push(`<span class="rke" title="${esc(R.en)}" aria-label="${esc(R.en)}">${R.badge}</span>`);
    return out.join('');
  }
  const statusOf = u => (tiers().status || {})[u] || '';
  const canMedia = () => can('media');
  // a video is never kept in the app (that would need paid storage): the sender puts it on their own Google Drive,
  // Google Photos or YouTube (unlisted) and shares the link; each person who taps it watches it or saves it on their own phone
  const VIDEO_OK = u => /^https:\/\/((www\.|m\.)?youtube\.com|youtu\.be|drive\.google\.com|photos\.google\.com|photos\.app\.goo\.gl)\/[^\s<>"']{1,400}$/i.test(String(u || ''));
  ACT.chatVideo = () => {
    if (!can('video')) return toast('Videos open at the Advisor rank. See Chat ranks.');
    ctx.openDialog(`<form data-form="chatVideo" class="dlg" style="padding:0"><div class="dh"><h3>Share a video</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <ol class="sm" style="margin:0;padding-inline-start:20px"><li>Put the video on your Google Drive, Google Photos or YouTube (choose "Unlisted").</li><li>Set sharing to "Anyone with the link" and copy the link.</li><li>Paste it here.</li></ol>
      <p class="xs mute">The video is not stored in the app, so it uses none of the fund's free space. Each person who taps it watches it or saves it on their own phone.</p>
      ${ctx.field('cvU', 'Video link', ctx.inp('cvU', '', 'type="url" inputmode="url" placeholder="https://drive.google.com/…"'))}${ctx.field('cvT', 'Title', ctx.inp('cvT', '', 'maxlength="120" placeholder="e.g. Hamza\'s graduation"'))}
      <p class="err" id="cvE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Share</button></div></form>`);
  };
  FORM.chatVideo = async () => {
    const u = $('#cvU').value.trim(), t = $('#cvT').value.trim().slice(0, 120), err = $('#cvE');
    if (!VIDEO_OK(u)) return err.textContent = 'Paste a link from Google Drive, Google Photos or YouTube.';
    try { await sendMsg({ kind: 'video', url: u, text: t || 'Video', ...(reply ? { replyTo: reply } : {}) }); reply = null; ctx.closeDialog(); toast('Video shared.'); } catch (e) { err.textContent = ctx.friendly ? ctx.friendly(e) : 'Could not share it.'; }
  };
  const STICKERS = '🤲 🕌 🌙 ⭐ 🎉 🎂 💐 🌹 ❤️ 💚 👏 🙏 😂 🥰 😢 💯 🏆 ☕'.split(' ');
  const WALLS = ['', 'w1', 'w2', 'w3', 'w4'];
  let anonMode = false, noticeMode = false;
  const dayLabel = k => { const t = L.dayKey(Date.now()), y = L.dayKey(Date.now() - 864e5); return k === t ? 'Today' : k === y ? 'Yesterday' : L.fmtDT(L.parseISO(k).getTime() + 12 * 3600e3).split(',')[0]; };

  function msgHtml(m, prevUid) {
    const mine = m.uid === uid(), rx = m.reactions || {}, counts = {};
    Object.values(rx).forEach(e => { if (e) counts[e] = (counts[e] || 0) + 1; });
    const showName = !mine && (prevUid !== m.uid || isAnon(m)) && isGroup();
    const q = m.replyTo ? `<a href="#" class="quote" data-act="chatJump" data-id="${esc(m.replyTo.id)}"><b>${esc(m.replyTo.name || '')}</b><span>${esc((m.replyTo.text || '').slice(0, 90))}</span></a>` : '';
    const body = m.kind === 'sticker' ? `<div class="stk" role="img" aria-label="Sticker">${esc(m.text || '')}</div>` : m.kind === 'notice' ? `<div class="notice"><b>📢 <span>Announcement</span></b><div class="tx">${esc(m.text).replace(/\n/g, '<br>')}</div></div>` : m.kind === 'audio' ? `<div class="vnote" data-id="${esc(m.id)}"><button type="button" class="vplay2" data-act="chatVPlay" data-id="${esc(m.id)}" aria-label="Play voice message">▶</button><span class="vbar"><i style="width:0%"></i></span><span class="vt">${fmtSec(m.dur || 0)}</span>${!mine && isGroup() ? '' : ''}<span class="vmic" aria-hidden="true">🎤</span></div>` : m.kind === 'image' ? `<img src="${esc(m.image)}" alt="Picture from ${esc(m.name || '')}" style="max-width:100%;border-radius:10px">` : m.kind === 'video' ? (VIDEO_OK(m.url) ? `<a class="vidcard" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer"><span class="vplay" aria-hidden="true">▶</span><span><b>${esc(m.text || 'Video')}</b><span class="xs">Watch or save it on your phone · ${esc(new URL(m.url).hostname.replace(/^www\./, ''))}</span></span></a>` : '<div class="tx mute">Video link not shown</div>') : `<div class="tx">${esc(m.text).replace(/\n/g, '<br>')}</div>`;
    return `<div class="mrow ${mine ? 'me' : ''}" data-mid="${esc(m.id)}">${!mine && isGroup() ? `<span class="mav">${showName ? (isAnon(m) ? '<span class="av anonav" aria-hidden="true">🎭</span>' : avatar({ uid: m.uid, name: m.name }, 30)) : ''}</span>` : ''}
      <div class="msg ${mine ? 'me' : ''}${sel === m.id ? ' sel' : ''}" data-act="chatSel" data-id="${esc(m.id)}" tabindex="0" role="button" aria-label="Message options">
      ${showName ? `<div class="who">${isAnon(m) ? '<span class="anon">🎭 <span>Anonymous</span></span>' : `<span class="${nameClass(m.uid)}">${esc(m.name || '')}</span>${badges(m)}${statusOf(m.uid) ? `<span class="xs mute st" data-notr>${esc(statusOf(m.uid))}</span>` : ''}`}</div>` : ''}${mine && isAnon(m) ? '<div class="xs mute">🎭 <span>Sent without your name</span></div>' : ''}${q}${body}
      <div class="meta">${m.editedAt ? '<span class="xs mute">edited</span> ' : ''}<span class="dt" title="${esc(L.fmtDT(m.createdAt))}">${esc(L.fmtDT(m.createdAt, { timeOnly: true, noZone: true }))}</span>${tick(m)}</div>
      ${Object.keys(counts).length ? `<div class="rxs">${Object.entries(counts).map(([e, n]) => `<span>${e}${n > 1 ? n : ''}</span>`).join('')}</div>` : ''}
      ${sel === m.id ? `<div class="mact" role="toolbar" aria-label="Message actions">${QUICK.map(e => `<button type="button" data-act="chatReact" data-id="${esc(m.id)}" data-e="${e}" class="${rx[uid()] === e ? 'on' : ''}" aria-label="React ${e}">${e}</button>`).join('')}<button type="button" data-act="chatReactMore" data-id="${esc(m.id)}" aria-label="More reactions" title="More reactions">➕</button>
        <button type="button" data-act="chatReply" data-id="${esc(m.id)}">Reply</button>${m.kind === 'text' ? `<button type="button" data-act="chatCopy" data-id="${esc(m.id)}">Copy</button>` : ''}${mine && canEdit(m) ? `<button type="button" data-act="chatEdit" data-id="${esc(m.id)}">✏️ Edit</button>` : ''}${can('pin') && isGroup() ? `<button type="button" data-act="chatPin" data-id="${esc(m.id)}">Pin</button>` : ''}${(isAdmin() && isGroup()) || mine ? `<button type="button" class="danger" data-act="chatDel" data-id="${esc(m.id)}">Delete</button>` : ''}${isAdmin() && isGroup() && !mine && m.uid && !m.anon ? `<button type="button" data-act="chatMute" data-u="${esc(m.uid)}" data-n="${esc(m.name || '')}">${isMuted(m.uid) ? '🔊 Unmute' : '🔇 Mute'}</button>` : ''}</div>` : ''}
      </div></div>`;
  }
  function items() {
    const out = []; let day = '', prev = '';
    for (const m of msgs()) {
      const k = L.dayKey(m.createdAt);
      if (k && k !== day) { day = k; prev = ''; out.push({ key: 'd' + k, html: `<div class="dsep"><span>${esc(dayLabel(k))}</span></div>` }); }
      const rx = JSON.stringify(m.reactions || {});
      out.push({ key: m.id, sig: rx + (m.editedAt ? 'e' + (m.text || '').length + (m.text || '').slice(0, 40) : '') + (sel === m.id) + prev + (S.avatars[m.uid] ? 1 : 0) + nameClass(m.uid) + tick(m), html: msgHtml(m, prev) });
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
  const preview = (m, mine) => !m ? '' : (mine ? 'You: ' : '') + (m.kind === 'image' ? '📷 Picture' : m.kind === 'audio' ? '🎤 Voice message' : m.kind === 'video' ? '🎬 Video' : (m.text || ''));
  function listHtml() {
    const g = S.chat[S.chat.length - 1], gu = groupUnread(), q = (api._q || '').toLowerCase();
    const rows = [{ id: 'group', name: '📌 Family group', av: '<img src="logo.svg" alt="" width="46" height="46" style="border-radius:50%">', last: g ? (g.uid === me() ? 'You: ' : (g.name || '').split(' ')[0] + ': ') + preview(g, false) : 'Say salam to the family!', at: g ? ms(g.createdAt) : 0, un: gu }]
      .concat((S.dms || []).map(d => { const o = otherOf(d), nm = d.names?.[o] || nameOf(o); return { id: d.id, name: nm, av: avatar({ uid: o, name: nm }, 46), last: d.last ? (d.last.uid === me() ? 'You: ' : '') + d.last.text : 'No messages yet', at: +(d.last?.at || 0), un: dmUnread(d) }; }).sort((a, b) => b.at - a.at))
      .filter(r => r.id === 'group' || !q || r.name.toLowerCase().includes(q));
    return rows.map(r => `<button type="button" class="wa-row${r.id === cur ? ' on' : ''}" data-act="chatOpen" data-c="${esc(r.id)}">${r.av}<span class="wa-t"><span class="wa-n"><b>${esc(r.name)}</b><small>${r.at ? esc(L.dayKey(r.at) === L.dayKey(Date.now()) ? L.fmtDT(r.at, { timeOnly: true, noZone: true }) : L.fmtDT(r.at, { short: true, noZone: true }).split(',')[0]) : ''}</small></span><span class="wa-l"><span>${esc(r.last.slice(0, 70))}</span>${r.un ? `<b class="wa-u">${r.id === 'group' ? r.un : '●'}</b>` : ''}</span></span></button>`).join('');
  }
  let drawnRank = -1;
  VIEWS.chat = () => {
    S.wantChat?.();   // v9.5: the full chat is loaded only when it is opened
    drawnRank = myRank();
    if (cur !== 'group' && !conv(cur)) { cur = 'group'; }
    listenDm();
    const pin = isGroup() ? pinned() : null, d = conv(cur), o = otherOf(d), oname = d ? (d.names?.[o] || nameOf(o)) : '';
    const head = isGroup() ? `<img src="logo.svg" alt="" width="40" height="40" style="border-radius:50%"><div style="flex:1;min-width:0"><b>Family group</b><div class="xs">${tiers().members ? `${tiers().members} <span>members</span> · ` : ''}<span>Times in</span> ${esc(L.zoneLabel())} · <span>Messages delete after 7 days</span></div></div>${isAdmin() && Object.keys(mutedList()).length ? `<button type="button" class="sm" data-act="chatMuted">🔇 ${Object.keys(mutedList()).length}</button>` : ''}`
      : `${avatar({ uid: o, name: oname }, 40)}<div style="flex:1;min-width:0"><b>${esc(oname)}</b><div class="xs">🔒 <span>Private chat. Only the two of you can read it. Messages delete after 7 days.</span></div></div><button type="button" class="sm" data-act="chatCall" data-u="${esc(o)}" data-n="${esc(oname)}" aria-label="Video call" title="Video call">📹</button>`;
    return `<div class="wa${showList ? ' list-open' : ''}">
     <aside class="wa-side"><div class="wa-sh"><b>Chats</b><button type="button" class="pri sm" data-act="chatNew">+ Private message</button></div>
      <input id="waQ" placeholder="Search chats" aria-label="Search chats" value="${esc(api._q || '')}">
      <div id="waList" class="wa-rows">${listHtml()}</div></aside>
     <section class="chatwrap wa-main"><div class="chathead"><button type="button" class="wa-back" data-act="chatBack" aria-label="Back to chats">‹</button>${head}</div>
      ${pin ? `<div class="pinbar"><a href="#" data-act="chatJump" data-id="${esc(pin.id)}">📌 <b>${esc(pin.name || '')}</b>: ${esc((pin.text || '').slice(0, 120))}</a>${can('pin') ? '<button type="button" class="sm" data-act="chatUnpin" aria-label="Unpin">✕</button>' : ''}</div>` : ''}
      <div id="chatList" class="chatlist wall ${isGroup() && can('theme') ? WALLS[+(localStorage.getItem('chatWall') || 0)] || '' : ''}" aria-live="polite"></div>
      <button type="button" id="chatDown" class="chatdown hidden" data-act="chatDown" aria-label="Go to the newest message">⌄ <span id="chatNew"></span></button>
      <div id="replyBar" class="replybar hidden"></div>
      ${isGroup() && can('sticker') ? `<div id="stkBox" class="emojibox stkbox hidden" role="dialog" aria-label="Stickers">${STICKERS.map(e => `<button type="button" data-act="chatSticker" data-e="${e}">${e}</button>`).join('')}</div>` : ''}
      <div id="emojiBox" class="emojibox emopanel hidden" role="dialog" aria-label="Emoji"></div>
      ${isGroup() && (superAdmin() || can('announce')) ? `<div class="chopts">${can('announce') ? `<label class="chk"><input type="checkbox" id="chNotice"${noticeMode ? ' checked' : ''}> 📢 <span>Send as an announcement (also on the news strip)</span></label>` : ''}${superAdmin() ? `<label class="chk"><input type="checkbox" id="chAnon"${anonMode ? ' checked' : ''}> 🎭 <span>Send without my name (Anonymous)</span></label>` : ''}</div>` : ''}
      ${iAmMuted() ? '<p class="note" style="margin:8px 10px">🔇 <span>The admin has muted you in the family group. You can read messages, and you can still send private messages.</span></p>' : (() => {
        // v9.4: WhatsApp-style typing bar: one wide rounded box (emoji, message, attach) and one round button (mic, or send once you type)
        const att = isGroup() ? [can('sticker') ? '<button type="button" data-act="chatStkBox">🎁 <span>Sticker</span></button>' : '', canMedia() ? '<label class="attbtn">📷 <span>Picture</span><input type="file" id="chImg" accept="image/*" hidden></label>' : '', can('video') ? '<button type="button" data-act="chatVideo">🎬 <span>Video link</span></button>' : ''].join('') : '';
        const mic = can('voice') && isGroup();
        return `${att ? `<div id="attBox" class="attbox hidden" role="menu">${att}</div>` : ''}<form data-form="chat" class="chatbar wabar${mic ? ' hasmic' : ''}"><div class="wapill"><button type="button" class="wai" data-act="chatEmojiBox" aria-label="Emoji">😊</button><textarea id="chText" rows="1" placeholder="Message" maxlength="1000" aria-label="Message"></textarea>${att ? '<button type="button" class="wai" data-act="chatAtt" aria-label="Attach">📎</button>' : ''}</div>${mic ? '<button type="button" id="micBtn" class="micb" aria-label="Record a voice message. Tap to start, or hold and let go to send." title="Tap to record, or hold and let go to send"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg></button>' : ''}<button class="pri send" aria-label="Send">➤</button></form>`; })()}
      ${isGroup() ? api.rankLine() : '<p class="mute xs" style="margin:6px 10px 0">Blue ticks: read.</p>'}</section></div>`;
  };
  const near = l => l.scrollHeight - l.scrollTop - l.clientHeight < 120;
  PATCH.chat = () => {
    if (myRank() !== drawnRank) return redraw();   // a new chat rank opens or closes features in the composer
    const wl = $('#waList'); if (wl) wl.innerHTML = listHtml();
    if (cur !== 'group' && !conv(cur)) return redraw();
    const l = $('#chatList'); if (!l) return;
    const stay = near(l), before = msgs().length;
    reconcile(l);
    if (before > lastCount && lastCount && msgs().slice(lastCount - before).some(m => m.uid !== uid())) X().beep?.('msg');
    const newN = before - lastCount; lastCount = before;
    if (stay) l.scrollTop = l.scrollHeight; else if (newN > 0) { const b = $('#chatNew'); b.textContent = (+b.textContent || 0) + newN; $('#chatDown').classList.remove('hidden'); }
    markRead();
  };
  AFTER.chat = () => {
    const l = $('#chatList'); reconcile(l); lastCount = msgs().length; l.scrollTop = l.scrollHeight; markRead();
    $('#waQ')?.addEventListener('input', e => { api._q = e.target.value; $('#waList').innerHTML = listHtml(); });
    l.addEventListener('scroll', () => { const hide = near(l); $('#chatDown').classList.toggle('hidden', hide); if (hide) $('#chatNew').textContent = ''; });
    const ta = $('#chText');
    if (!ta) return;   // muted in the family group: there is no message box
    if (prefill) { ta.value = prefill; prefill = ''; }
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; ta.form?.classList.toggle('typing', !!ta.value.trim()); };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && X().prefs?.().enterSend !== false) { e.preventDefault(); ta.form.requestSubmit ? ta.form.requestSubmit() : ta.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } });
    $('#chImg')?.addEventListener('change', sendImage);
    $('#chAnon')?.addEventListener('change', e => { anonMode = e.target.checked; });
    $('#chNotice')?.addEventListener('change', e => { noticeMode = e.target.checked; });
    drawReply();
  };
  function drawReply() {
    const b = $('#replyBar'); if (!b) return;
    b.classList.toggle('hidden', !reply);
    b.innerHTML = reply ? `<div style="flex:1"><b>${esc(reply.name)}</b><div class="xs mute">${esc(reply.text.slice(0, 90))}</div></div><button type="button" class="sm" data-act="chatNoReply" aria-label="Cancel reply">✕</button>` : '';
  }
  const sendMsg = async data => {
    const anon = isGroup() && superAdmin() && !!$('#chAnon')?.checked;
    const c = collOf(), id = newId(c), base = { uid: uid(), name: anon ? 'Anonymous' : S.me.name, createdAt: now(), ...(anon ? { anon: true } : {}), ...(reply ? { replyTo: reply } : {}), ...data };
    // with the 7-day mark; if the database still has the older rules (before v9.3's rules are published) send it without
    try { await dbApi.set(c, id, { ...base, ...(dbApi.expireIn ? { expireAt: dbApi.expireIn(KEEP_DAYS) } : {}) }); } catch (e) { if (e?.code !== 'permission-denied' || !dbApi.expireIn) throw e; await dbApi.set(c, id, base); }
    if (!isGroup()) await dbApi.update('dms', cur, { last: { text: (data.text || '').slice(0, 80), uid: me(), at: Date.now() }, ['read.' + me()]: Date.now(), updatedAt: now() }).catch(() => {});
  };
  FORM.chat = async f => {
    const t = $('#chText').value.trim(); if (!t) return;
    const notice = isGroup() && can('announce') && !!$('#chNotice')?.checked;
    try { await sendMsg({ kind: notice ? 'notice' : 'text', text: t }); if (notice) { noticeMode = false; const nb = $('#chNotice'); if (nb) nb.checked = false; } $('#chText').value = ''; $('#chText').style.height = 'auto'; $('#chText').form?.classList.remove('typing'); reply = null; drawReply(); S.dirtyView = null; const l = $('#chatList'); if (l) l.scrollTop = l.scrollHeight; }
    catch (e) { toast(friendly(e)); }
    $('#chText')?.focus();
  };
  async function sendImage(e) {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await X().smallPicture(file, 900, 420000).catch(async () => { throw new Error('x'); }); await sendMsg({ kind: 'image', image: url }); reply = null; drawReply(); toast('Picture sent.'); } catch (x) { toast('This picture could not be sent.'); }
    e.target.value = '';
  }
  // voice notes (WhatsApp style): tap the mic to record, then 🗑 to cancel or ➤ to send; or hold the mic and let go to send
  const fmtSec = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  let rec = null;
  async function startRec(holdMode) {
    if (!can('voice')) return toast('Voice messages open at a higher chat rank. See Chat ranks.');
    if (rec) return;
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') return toast('Voice messages are not supported in this browser.');
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast('Please allow the microphone to send a voice message.'); }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24000 }), chunks = [];
    const r = { mr, stream, chunks, t0: Date.now(), send: true, hold: holdMode };
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    const bar = $('.chatbar'); if (bar) { bar.classList.add('recording'); bar.insertAdjacentHTML('beforeend', `<div id="recBar" class="recbar" role="status"><button type="button" class="recx" data-act="chatRecCancel" aria-label="Delete the recording">🗑</button><span class="recdot" aria-hidden="true"></span><span id="recT" class="rect">0:00</span><span class="xs mute rechint">${holdMode ? 'Let go to send' : 'Recording…'}</span><button type="button" class="pri send recsend" data-act="chatRecSend" aria-label="Send the voice message">➤</button></div>`); }
    r.tick = setInterval(() => { const sec = (Date.now() - r.t0) / 1000, t = $('#recT'); if (t) t.textContent = fmtSec(sec); if (sec >= 60) stopRec(true); }, 250);
    mr.onstop = async () => {
      clearInterval(r.tick); stream.getTracks().forEach(x => x.stop()); rec = null;
      $('#recBar')?.remove(); $('.chatbar')?.classList.remove('recording');
      const secs = Math.round((Date.now() - r.t0) / 1000);
      if (!r.send) return toast('Voice message deleted.');
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 400000) return toast('That message is too long. Keep it under a minute.');
      if (blob.size < 800 || secs < 1) return toast('Hold a little longer to record.');
      const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      try { await sendMsg({ kind: 'audio', audio: url, dur: secs }); reply = null; drawReply(); } catch (e) { toast(friendly(e)); }
    };
    rec = r; mr.start(); try { navigator.vibrate?.(30); } catch (e) {}
  }
  function stopRec(send) { if (!rec) return; rec.send = send; try { rec.mr.stop(); } catch (e) {} }
  ACT.chatRecCancel = () => stopRec(false);
  ACT.chatRecSend = () => stopRec(true);
  ACT.chatMic = () => rec ? stopRec(true) : startRec(false);
  // press on the mic: a long press records while held and sends on letting go; a short tap leaves the recorder open
  let micDown = 0;
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#micBtn')) return; e.preventDefault(); if (rec) { stopRec(true); micDown = 0; return; } micDown = Date.now(); startRec(true); });
  document.addEventListener('pointerup', () => { if (!micDown) return; const held = Date.now() - micDown; micDown = 0; if (!rec) return; if (held >= 600) stopRec(true); else { rec.hold = false; const h = $('.rechint'); if (h) h.textContent = 'Recording…'; } });
  document.addEventListener('pointercancel', () => { micDown = 0; });
  // playing a voice message: one at a time, with the line filling up and the time counting down
  let player = null, playing = '';
  ACT.chatVPlay = t => { const id = t.dataset.id, m = byId(id); if (!m?.audio) return;
    const show = (on) => { for (const b of document.querySelectorAll('.vplay2')) b.textContent = on && b.dataset.id === playing ? '❚❚' : '▶'; };
    if (player && playing === id) { if (player.paused) { player.play().catch(() => {}); show(true); } else { player.pause(); show(false); } return; }
    player?.pause(); playing = id; player = new Audio(m.audio); show(true);
    player.ontimeupdate = () => { const n = document.querySelector(`.vnote[data-id="${CSS.escape(id)}"]`); if (!n) return; const d = player.duration && isFinite(player.duration) ? player.duration : (m.dur || 1); n.querySelector('.vbar i').style.width = Math.min(100, player.currentTime / d * 100) + '%'; n.querySelector('.vt').textContent = fmtSec(Math.max(0, d - player.currentTime)); };
    player.onended = () => { const n = document.querySelector(`.vnote[data-id="${CSS.escape(id)}"]`); if (n) { n.querySelector('.vbar i').style.width = '0%'; n.querySelector('.vt').textContent = fmtSec(m.dur || 0); } playing = ''; show(false); };
    player.play().catch(() => { toast('This voice message could not be played on this phone.'); playing = ''; show(false); }); };
  const byId = id => msgs().find(m => m.id === id);
  // a round chat button on every page (like the assistant's), with the number of unread messages
  let rkCss = '';
  const rankStyle = () => { const col = tiers().colors || ctx.cfg().rankColors || L.RANK_COLORS, css = col.map((x, i) => `.rk${i}{color:${/^#[0-9a-f]{6}$/i.test(x) ? x : L.RANK_COLORS[i]}}.rkb${i}{background:${/^#[0-9a-f]{6}$/i.test(x) ? x : L.RANK_COLORS[i]}}`).join(''); if (css === rkCss) return; rkCss = css; let st = document.getElementById('rankCss'); if (!st) { st = document.createElement('style'); st.id = 'rankCss'; document.head.append(st); } st.textContent = css; };
  api.afterRender = v => {
    rankStyle();
    let b = $('#chatFab'); const show = !!S.me && (S.me.status === 'approved' || isAdmin()) && v !== 'chat';
    if (!show) { b?.remove(); return; }
    if (!b) { b = document.createElement('a'); b.id = 'chatFab'; b.className = 'chatfab'; b.href = '#chat'; b.setAttribute('aria-label', 'Open chat'); document.body.append(b); }
    const n = api.chatUnread(); b.innerHTML = `💬${n ? `<b class="dot">${n}</b>` : ''}`;
  };
  ACT.chatOpen = t => { const c = t.dataset.c; if (c !== cur) { cur = c; reply = null; sel = ''; lastCount = 0; } showList = false; pushChat(); redraw(); };
  ACT.chatCall = t => { if (window.confirm(`Start a private video call with ${t.dataset.n}?`)) X().callNow?.(t.dataset.u, t.dataset.n); };
  const phone = () => matchMedia('(max-width:1023.98px)').matches;
  ACT.chatBack = () => { if (history.state?.fwfChat) return history.back(); showList = true; redraw(); };
  addEventListener('popstate', () => { if (location.hash.slice(1) === 'chat' && !showList && phone()) { showList = true; redraw(); } });
  const pushChat = () => { if (phone() && !history.state?.fwfChat) try { history.pushState({ fwfChat: 1 }, ''); } catch (e) {} };
  ACT.chatNew = () => {
    const base = S.pubDir?.list?.length ? S.pubDir.list : isAdmin() ? S.users.filter(u => u.status === 'approved').map(u => ({ uid: u.uid, name: u.name || '', role: u.founder ? L.TRUSTEE_TITLE.en : '' })) : (S.cInfo?.users || []).map(u => ({ uid: u.uid, name: u.name || '', role: u.founder ? L.TRUSTEE_TITLE.en : '' }));
    const list = base.filter(x => x.uid && x.uid !== me()).sort((a, b) => a.name < b.name ? -1 : 1);
    ctx.openDialog(`<div class="dh"><h3>New chat</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <input id="ncQ" placeholder="Search a name" aria-label="Search a name" style="margin-bottom:8px">
      <div id="ncList" class="wa-rows">${list.map(x => `<button type="button" class="wa-row" data-act="chatStart" data-u="${esc(x.uid)}" data-n="${esc(x.name)}">${avatar({ uid: x.uid, name: x.name }, 40)}<span class="wa-t"><b>${esc(x.name)}</b><small class="mute">${esc(x.role || '')}</small></span></button>`).join('') || '<p class="mute sm">The list of members appears after the Chairman opens the app once.</p>'}</div>
      <p class="xs mute">🔒 A private chat can be read only by the two of you, not by the Chairman.</p>`, d => {
      d.querySelector('#ncQ').addEventListener('input', e => { const q = e.target.value.toLowerCase(); d.querySelectorAll('#ncList .wa-row').forEach(b => b.classList.toggle('hidden', !b.dataset.n.toLowerCase().includes(q))); });
    });
  };
  ACT.chatStart = t => { ctx.closeDialog(); openDm(t.dataset.u, t.dataset.n); };
  const repaint = () => { const l = $('#chatList'); if (l) reconcile(l); };
  ACT.chatSel = (t, ev) => { if (ev.target.closest('a,button,audio')) return; sel = sel === t.dataset.id ? '' : t.dataset.id; repaint(); };
  ACT.chatReact = async t => { const m = byId(t.dataset.id); if (!m) return; const cur0 = (m.reactions || {})[uid()]; sel = ''; try { await dbApi.update(collOf(), m.id, { [`reactions.${uid()}`]: cur0 === t.dataset.e ? '' : t.dataset.e }); } catch (e) { toast(friendly(e)); } repaint(); };
  ACT.chatReply = t => { const m = byId(t.dataset.id); if (!m) return; reply = { id: m.id, name: m.name || '', text: ['text', 'notice', 'sticker'].includes(m.kind) ? m.text : m.kind === 'image' ? '📷 Picture' : '🎤 Voice message' }; sel = ''; repaint(); drawReply(); $('#chText')?.focus(); };
  ACT.chatNoReply = () => { reply = null; drawReply(); };
  ACT.chatCopy = async t => { const m = byId(t.dataset.id); sel = ''; repaint(); try { await navigator.clipboard.writeText(m.text); toast('Copied.'); } catch (e) { toast('Could not copy.'); } };
  ACT.chatPin = async t => { const m = byId(t.dataset.id); sel = ''; try { await dbApi.merge('chatMeta', 'main', { pinned: { id: m.id, name: m.name || '', text: ['text', 'notice', 'sticker'].includes(m.kind) ? m.text : m.kind === 'image' ? '📷 Picture' : '🎤 Voice message', by: uid(), at: now() } }); toast('Pinned for everyone.'); } catch (e) { toast(friendly(e)); } };
  ACT.chatUnpin = async () => { try { await dbApi.merge('chatMeta', 'main', { pinned: null }); } catch (e) { toast(friendly(e)); } };
  ACT.chatEdit = t => { sel = ''; const m = byId(t.dataset.id); if (!m || !canEdit(m)) { repaint(); return toast('A message can be changed only within one hour of sending it.'); }
    ctx.openDialog(`<form data-form="chatEdit" class="dlg" style="padding:0"><div class="dh"><h3>Edit message</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <input type="hidden" id="ceId" value="${esc(m.id)}"><label class="field"><span>Message</span><textarea id="ceText" rows="4" maxlength="1000">${esc(m.text || '')}</textarea></label>
      <p class="xs mute">You can change a message within one hour of sending it. It shows "edited".</p><div class="row"><button class="pri">Save</button></div></form>`); };
  FORM.chatEdit = async () => { const id = $('#ceId').value, t = $('#ceText').value.trim(), m = byId(id);
    if (!t) { $('#ceText').classList.add('miss'); return toast('Please write the message.'); }
    if (!m || !canEdit(m)) return toast('A message can be changed only within one hour of sending it.');
    try { await dbApi.update(collOf(), id, { text: t, editedAt: now() }); document.querySelector('dialog[open]')?.close?.(); toast('Message changed.'); } catch (e) { toast(friendly(e)); } };
  ACT.chatMute = async t => { sel = ''; const u = t.dataset.u, n = t.dataset.n || 'this person', on = !isMuted(u);
    if (!window.confirm(on ? `Mute ${n} in the family group? They can still read messages and send private messages.` : `Unmute ${n}?`)) return repaint();
    const m = { ...mutedList() }; if (on) m[u] = { name: n, at: Date.now() }; else delete m[u];
    try { await dbApi.set('chatMeta', 'mute', { users: m }); toast(on ? 'Muted in the family group.' : 'Unmuted.'); document.querySelector('dialog[open]')?.close?.(); } catch (e) { toast(friendly(e)); } redraw(); };
  ACT.chatMuted = () => { ctx.openDialog(`<div class="dh"><h3>Muted in the family group</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
    ${Object.entries(mutedList()).map(([u, v]) => `<div class="li"><span style="flex:1">${esc(v?.name || nameOf(u) || u)}</span><button type="button" class="sm" data-act="chatMute" data-u="${esc(u)}" data-n="${esc(v?.name || '')}">🔊 Unmute</button></div>`).join('') || '<p class="mute">Nobody is muted.</p>'}`); };
  ACT.chatDel = async t => { sel = ''; if (!window.confirm('Delete this message for everybody?')) return repaint(); try { await dbApi.remove(collOf(), t.dataset.id); } catch (e) { toast(friendly(e)); } };
  ACT.chatJump = (t, ev) => { ev?.preventDefault(); const n = $(`#chatList [data-mid="${CSS.escape(t.dataset.id)}"]`); if (!n) return toast('That message is older than the chat shows.'); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 1400); };
  ACT.chatDown = () => { const l = $('#chatList'); l.scrollTop = l.scrollHeight; $('#chatNew').textContent = ''; $('#chatDown').classList.add('hidden'); };
  ACT.chatEmojiBox = () => { const b = $('#emojiBox'); emoFor = ''; if (b.classList.contains('hidden')) b.innerHTML = emojiPanel(); b.classList.toggle('hidden'); };
  ACT.chatEmoTab = t => { emoTab = +t.dataset.i; $('#emojiBox').innerHTML = emojiPanel(); };
  // the + after the quick reactions opens the whole emoji panel to react with any emoji
  ACT.chatReactMore = t => { emoFor = t.dataset.id; sel = ''; repaint(); const b = $('#emojiBox'); b.innerHTML = '<div class="xs mute" style="padding:4px 6px">Pick a reaction</div>' + emojiPanel(); b.classList.remove('hidden'); };
  ACT.chatStkBox = () => { $('#attBox')?.classList.add('hidden'); $('#stkBox')?.classList.toggle('hidden'); };
  ACT.chatAtt = () => { $('#emojiBox')?.classList.add('hidden'); $('#attBox')?.classList.toggle('hidden'); };
  ACT.chatSticker = async t => { if (!can('sticker')) return; $('#stkBox')?.classList.add('hidden'); try { await sendMsg({ kind: 'sticker', text: t.dataset.e }); reply = null; drawReply(); } catch (e) { toast(friendly(e)); } };
  ACT.chatWall = () => { const n = (+(localStorage.getItem('chatWall') || 0) + 1) % WALLS.length; try { localStorage.setItem('chatWall', n); } catch (e) {} const l = $('#chatList'); if (l) { WALLS.forEach(w => w && l.classList.remove(w)); if (WALLS[n]) l.classList.add(WALLS[n]); } };
  ACT.chatStatus = async () => {
    if (!can('status')) return;
    const v = window.prompt('Your status line under your name in the family group (up to 60 letters). Leave it empty to remove it.', S.me.chatStatus || ''); if (v === null) return;
    try { await dbApi.update('users', uid(), { chatStatus: v.trim().slice(0, 60), updatedAt: now() }); S.me.chatStatus = v.trim().slice(0, 60); toast('Saved. It shows after the Chairman\'s app updates the list.'); } catch (e) { toast(friendly(e)); }
  };
  // the line under the group chat: your rank, your perks, and gently what the next rank opens
  api.rankLine = () => {
    const r = myRank(), R = L.RANKS[r], c = ctx.cfg(), am = tiers().amounts || [c.tiers[0], c.tiers[1], +c.advisorYearly || 0, +c.votingFee || 0];
    const perks = Object.keys(L.CHAT_PRIV).filter(k => r >= privMin(k));
    const tools = `${can('status') ? '<button type="button" class="link xs" data-act="chatStatus">✏️ <span>My status line</span></button>' : ''}${can('theme') ? '<button type="button" class="link xs" data-act="chatWall">🎨 <span>Change wallpaper</span></button>' : ''}<button type="button" class="link xs" data-act="chatRanks">🏅 <span>Chat ranks</span></button>`;
    let next = '';
    if (r < 4) {
      const target = r < 2 ? 2 : r < 3 ? 3 : 4, need = target === 2 ? am[0] : target === 3 ? am[1] : am[2], gave = X().giftsThisYear?.(uid(), isAdmin() ? S.entries : ctx.allEntries()) || 0;
      const opens = Object.keys(L.CHAT_PRIV).filter(k => privMin(k) === target).map(k => L.PRIV_LABEL[k]);
      if (need > gave) next = `<span>Next:</span> <b>${L.RANKS[target].badge} ${esc(L.RANKS[target].en)}</b> <span>with</span> ${ctx.rs(need - gave)} <span>more to the common fund this year</span>${opens.length ? ` (${opens.map(x => `<span>${esc(x)}</span>`).join(', ')})` : ''}.`;
    }
    return `<div class="rankline xs"><span class="${nameClass(me())}"><b>${R.badge || '•'} ${esc(r === 7 ? L.CHAIR_TITLE.en : R.en)}</b></span>${perks.length ? ` · ${perks.map(k => `<span>${esc(L.PRIV_LABEL[k])}</span>`).join(' · ')}` : ''}${next ? `<div class="mute">${next}</div>` : ''}<div class="row" style="gap:10px;margin-top:4px">${tools}</div></div>`;
  };
  ACT.chatRanks = () => {
    const c = ctx.cfg(), am = tiers().amounts || [c.tiers[0], c.tiers[1], +c.advisorYearly || 0, +c.votingFee || 0];
    const how = ['Joined, no payment yet', 'Pays the monthly contribution', `Gives ${ctx.rs(am[0])} or more to the common fund in a year`, `Gives ${ctx.rs(am[1])} or more to the common fund in a year`, `Gives ${ctx.rs(am[2])} or more to the common fund in a year`, `Gives ${ctx.rs(am[3])} or more to the common fund in a year`, 'Founder Trustee', 'Custodian of the fund'];
    ctx.openDialog(`<div class="dh"><h3>🏅 Chat ranks</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <p class="sm mute" style="margin-top:0">Every rank is the family's thank-you for gifts to the common fund. Everyone is equal in the family and in the chat; a higher rank only opens a few extra chat features.</p>
      ${L.RANKS.map((R, i) => { const opens = Object.keys(L.CHAT_PRIV).filter(k => privMin(k) === i).map(k => L.PRIV_LABEL[k]); return `<div class="li"><div class="t"><b class="rk rk${i}">${R.badge || '•'} ${esc(i === 7 ? L.CHAIR_TITLE.en : R.en)}</b><div class="mute xs">${esc(how[i])}</div>${opens.length ? `<div class="xs">➕ ${opens.map(x => `<span>${esc(x)}</span>`).join(', ')}</div>` : ''}</div>${i === myRank() ? '<span class="tag ok">You</span>' : ''}</div>`; }).join('')}
      <p class="xs mute">Name colour and badge at every rank. Each rank keeps the features of the ranks below it. The Chairman can change the amounts, colours and features in Fund settings.</p>`);
  };
  ACT.chatEmoji = async t => { useEmoji(t.dataset.e);
    if (emoFor) { const m = byId(emoFor); emoFor = ''; $('#emojiBox').classList.add('hidden'); if (!m) return; try { await dbApi.update(collOf(), m.id, { [`reactions.${uid()}`]: t.dataset.e }); } catch (e) { toast(friendly(e)); } return repaint(); }
    const ta = $('#chText'), p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + t.dataset.e + ta.value.slice(ta.selectionEnd ?? p); ta.focus(); try { ta.setSelectionRange(p + t.dataset.e.length, p + t.dataset.e.length); } catch (e) {} };
  return api;
}
