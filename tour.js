import { say, bestVoice, voiceName, speakable } from './voice.js';
import { icon } from './icons.js';
// Welcome intro and guided tours.
//  - Intro: about 70 seconds of animated Urdu scenes on keeping the family together and helping one another, shown once
//    at the first sign-in (skippable, replayable from Rules & help). It is an animation, not a filmed video. The narration
//    uses the phone's own Urdu voice when the phone has one; the Chairman can put an MP3 named intro-voice.mp3 next to
//    index.html, or give a link to his own audio or video (YouTube or a video file) in the intro settings.
//  - Tours: a short guide for each role (member, Advisor, Council Member, Trustee, Chairman): why the fund exists, how
//    they benefit, what powers they have and where each thing is. Shown after the intro, replayable from Rules & help.
const SCENES = [
  // v9.3: what the fund is and why it was made, first
  { i: '🏛️', ur: 'خاندانی فلاحی فنڈ میں خوش آمدید: یہ ہمارے خاندان کا اپنا فنڈ ہے، تاکہ شادی، بیماری یا وفات کے وقت کوئی اکیلا نہ ہو۔', en: 'Welcome to the Family Welfare Fund: our family\'s own fund, so that no one of us faces a wedding, an illness or a death alone.' },
  { i: '🤝', ur: 'جنید خان نے بانی ٹرسٹیز، اپنی دو بہنوں، خالہ اور ایک کزن، کے ساتھ اسے شروع کیا: خاندان کے ہر گھرانے کے لیے، آنے والی نسلوں تک۔', en: 'It was started by Junaid Khan with the founding Trustees, his two sisters, his khala and a cousin: for every household of our family, for generations to come.' },
  { i: '🌳', ur: 'خاندان ایک درخت کی طرح ہے۔ جڑیں مضبوط ہوں تو ہر شاخ ہری رہتی ہے۔', en: 'A family is like a tree. When the roots are strong, every branch stays green.' },
  { i: '🌦️', ur: 'زندگی میں خوشیاں بھی آتی ہیں اور آزمائشیں بھی: شادی، بیماری، اور کسی اپنے کا بچھڑ جانا۔', en: 'Life brings joys and trials: weddings, illness, and losing someone we love.' },
  { i: '🤲', ur: 'مشکل وقت کا سب سے بڑا دکھ اکیلا ہونا ہے۔ کوئی ہاتھ تھام لے تو بوجھ آدھا ہو جاتا ہے۔', en: 'The hardest part of a difficult time is being alone. When someone holds your hand, the load is halved.' },
  { i: '📖', noVoice: true, ur: '«وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ» نیکی اور تقویٰ کے کاموں میں ایک دوسرے کی مدد کرو۔ (المائدہ: ۲)', en: '"Help one another in goodness and piety." (Al-Ma\'idah 5:2)' },
  { i: '💧', ur: 'قطرہ قطرہ دریا بنتا ہے۔ ہر مہینے کا تھوڑا سا حصہ کل کسی اپنے کی بڑی ضرورت پوری کرتا ہے۔', en: 'Drop by drop a river forms. A small share each month meets a loved one\'s big need tomorrow.' },
  { i: '🏠', ur: 'اسی لیے یہ فنڈ بنا: شادی، علاج، وفات، یتیم بچوں اور بیواؤں کی کفالت، تاکہ خاندان خود اپنا سہارا بنے۔', en: 'That is why this fund exists: weddings, treatment, deaths, and care for orphans and widows, so the family is its own support.' },
  { i: '🔐', ur: 'آپ کی بچت آپ کی اپنی رہتی ہے، اور مشترکہ فنڈ سب کی امانت ہے۔ ہر روپے کا حساب سب کے سامنے ہے۔', en: 'Your savings stay yours, and the common fund is everyone\'s trust. Every rupee is accounted for in the open.' },
  { i: '🎓', ur: 'بلا سود قرضِ حسنہ، بچوں کے وظیفے، کوئز کے انعام اور سالگرہ کا کیک: یہ سب خاندان کی محبت کے رنگ ہیں۔', en: 'Interest-free loans, scholarships, a kids\' quiz and birthday cakes: all colours of the family\'s love.' },
  { i: '🫂', ur: 'ناراضگی ہو سکتی ہے، مگر رشتہ نہیں ٹوٹتا۔ یہاں ہر بات سنی جاتی ہے اور ہر شکایت کا جواب ملتا ہے۔', en: 'We may be upset with each other, but the bond does not break. Here every voice is heard and every complaint answered.' },
  { i: '🌙', ur: 'آئیے، مل کر ایک دوسرے کا سہارا بنیں۔ آج آپ کسی کے کام آئیں، کل کوئی آپ کے کام آئے گا۔ خوش آمدید!', en: 'Let us stand by one another. Today you help someone; tomorrow someone helps you. Welcome!' },
];
const T = (en, ur, tab, i) => ({ en, ur, tab, i });
const WHY = [
  T('Why this fund? So that no one in our family faces a wedding, an illness or a death alone. We stand together.', 'یہ فنڈ کیوں؟ تاکہ ہمارے خاندان میں کوئی بھی شادی، بیماری یا وفات کے وقت اکیلا نہ ہو۔ ہم سب ایک ساتھ ہیں۔', 'home', '🤝'),
  T('How you benefit: part of your monthly share is saved in your own personal fund, and the rest grows the common fund that helps everyone, including you.', 'آپ کا فائدہ: آپ کے ماہانہ حصے کا ایک حصہ آپ کے اپنے ذاتی فنڈ میں جمع ہوتا ہے اور باقی مشترکہ فنڈ کو بڑھاتا ہے جو سب کی، اور آپ کی بھی، مدد کرتا ہے۔', 'pay', '💰'),
];
const MEMBER = [
  ...WHY,
  T('Pay: send your monthly share by JazzCash, Easypaisa or bank, and attach the screenshot. The Chairman verifies it and your receipt appears.', 'ادائیگی: جاز کیش، ایزی پیسہ یا بینک سے ماہانہ حصہ بھیجیں اور اسکرین شاٹ لگائیں۔ چیئرمین تصدیق کرے گا اور رسید آ جائے گی۔', 'pay', '💳'),
  T('My family: keep your household record up to date. Help is for the people in this record.', 'میرا خاندان: اپنے گھرانے کا ریکارڈ مکمل رکھیں۔ مدد اسی ریکارڈ کے افراد کے لیے ہے۔', 'family', '👪'),
  T('Family support: for a wedding or medical need, write the total you need. The system works out your own savings, the family\'s share and what the common fund can add.', 'خاندانی مدد: شادی یا علاج کے لیے کل ضرورت لکھیں۔ نظام خود آپ کی بچت، خاندان کا حصہ اور مشترکہ فنڈ کی مدد کا حساب لگاتا ہے۔', 'requests', '🤲'),
  T('Loans and scholarships: an interest-free qarz-e-hasna, and help for children\'s fees, whenever the fund allows.', 'قرضے اور وظیفے: بلا سود قرضِ حسنہ اور بچوں کی فیس میں مدد، جب فنڈ اجازت دے۔', 'programs', '🎓'),
  T('Children: a monthly quiz for under-18s, for fun and learning, and a birthday cake from the fund.', 'بچے: 18 سال سے کم بچوں کے لیے ماہانہ کوئز اور انعامات، اور فنڈ کی طرف سے سالگرہ کا کیک۔', 'quiz', '🧒'),
  T('Titles and chat ranks: the more you give to the common fund, the higher your title and your perks in the chat. Every gift helps the whole family.', 'لقب اور چیٹ رینک: مشترکہ فنڈ میں جتنا زیادہ دیں گے، اتنا بڑا لقب اور چیٹ میں سہولتیں۔ ہر عطیہ پورے خاندان کے کام آتا ہے۔', 'founders', '🏅'),
  T('Appeals: if you disagree with a decision or are upset, write it here. The Trustees give their opinion and the Chairman decides. Nobody is ever cut off from the family.', 'اپیل: کسی فیصلے سے اختلاف یا ناراضگی ہو تو یہاں لکھیں۔ ٹرسٹیز رائے دیتے ہیں اور چیئرمین فیصلہ کرتا ہے۔ کوئی بھی خاندان سے کبھی الگ نہیں ہوتا۔', 'appeals', '⚖️'),
  T('Rules & help: the Dastoor in simple words, and this guide again whenever you want it.', 'قواعد اور رہنمائی: آسان الفاظ میں دستور، اور یہ رہنمائی جب چاہیں دوبارہ۔', 'rules', '📜'),
];
const OFFICIAL = [
  T('Your desk: files come to your in-tray like an office. Open a file, read the noting sheet, and add your recommendation or remarks with your seal.', 'آپ کی میز: فائلیں دفتر کی طرح آپ کی ان ٹرے میں آتی ہیں۔ فائل کھولیں، نوٹنگ شیٹ پڑھیں اور اپنی مہر کے ساتھ سفارش یا ریمارکس لکھیں۔', 'council', '🗂️'),
  T('Kafalat and loans: put up cases for orphans, widows and monthly kharcha, recommend loans, scholarships and loan waivers. The Chairman decides.', 'کفالت اور قرضے: یتیموں، بیواؤں اور ماہانہ خرچ کے کیس پیش کریں؛ قرض، وظیفے اور قرض معافی کی سفارش کریں۔ فیصلہ چیئرمین کرتا ہے۔', 'kafalat', '🤲'),
  T('Gifts and expenses: propose an expense from the common fund with its receipt; the Chairman approves it.', 'تحائف اور اخراجات: رسید کے ساتھ مشترکہ فنڈ سے خرچ تجویز کریں؛ منظوری چیئرمین دیتا ہے۔', 'expenses', '🎁'),
  T('Meetings: join the family video meetings from the app; the date shows on the news strip.', 'میٹنگز: خاندانی ویڈیو میٹنگ میں ایپ سے شامل ہوں؛ تاریخ خبروں کی پٹی پر نظر آتی ہے۔', 'meet', '📹'),
];
const ROLE = {
  member: { t: ['Welcome to the family fund', 'خاندانی فنڈ میں خوش آمدید'], s: MEMBER },
  advisor: { t: ['Welcome, Advisor', 'خوش آمدید، مشیر'], s: [...WHY, T('As an Advisor you see the whole fund and give your opinion on every support file. Your word guides the voters and the Chairman.', 'بطور مشیر آپ پورا فنڈ دیکھتے ہیں اور ہر امدادی فائل پر اپنی رائے دیتے ہیں۔ آپ کی رائے ووٹرز اور چیئرمین کی رہنمائی کرتی ہے۔', 'council', '🧭'), ...OFFICIAL, ...MEMBER.slice(2)] },
  council: { t: ['Welcome, Council Member', 'خوش آمدید، رکنِ شوریٰ'], s: [...WHY, T('As a Council Member you see the whole fund and vote on support from the common fund, one vote each.', 'بطور رکنِ شوریٰ آپ پورا فنڈ دیکھتے ہیں اور مشترکہ فنڈ سے مدد پر ووٹ دیتے ہیں، ہر ایک کا ایک ووٹ۔', 'council', '🗳️'), ...OFFICIAL, ...MEMBER.slice(2)] },
  trustee: { t: ['Welcome, Trustee', 'خوش آمدید، ٹرسٹی'], s: [...WHY, T('As a Trustee, for life, you vote on every support file, give your opinion on appeals, and guard the fund together with the Chairman.', 'بطور ٹرسٹی، تاحیات، آپ ہر امدادی فائل پر ووٹ دیتے ہیں، اپیلوں پر رائے دیتے ہیں اور چیئرمین کے ساتھ فنڈ کی حفاظت کرتے ہیں۔', 'council', '👑'), T('Appeals: read each member\'s appeal and write your opinion; the Chairman decides.', 'اپیلیں: ہر رکن کی اپیل پڑھیں اور اپنی رائے لکھیں؛ فیصلہ چیئرمین کرتا ہے۔', 'appeals', '⚖️'), ...OFFICIAL, ...MEMBER.slice(2)] },
  chair: { t: ['Your office, Chairman', 'چیئرمین، آپ کا دفتر'], s: [
    T('Dashboard: everything that needs you today, in one place: payments to verify, files, loans, kafalat payouts and reminders.', 'ڈیش بورڈ: آج جو کچھ آپ کا منتظر ہے، ایک جگہ: تصدیق طلب ادائیگیاں، فائلیں، قرضے، کفالت کی ادائیگیاں اور یاد دہانیاں۔', 'dashboard', '📊'),
    T('Payments: check each payment in your JazzCash, Easypaisa or bank app, then verify it. Receipts are made by themselves.', 'ادائیگیاں: ہر ادائیگی اپنی جاز کیش، ایزی پیسہ یا بینک ایپ میں دیکھیں، پھر تصدیق کریں۔ رسیدیں خود بن جاتی ہیں۔', 'payments', '💳'),
    T('Support files: approve any amount, decline, or send a file back for review, always with your remarks. An emergency release (death or accident) needs no wait, up to your limit.', 'امدادی فائلیں: کوئی بھی رقم منظور کریں، رد کریں یا نظرِ ثانی کے لیے واپس بھیجیں، ہمیشہ اپنے ریمارکس کے ساتھ۔ ہنگامی ادائیگی (وفات یا حادثہ) آپ کی حد تک فوراً۔', 'allrequests', '🛡️'),
    T('Loans and scholarships: set each loan\'s agreement, pay when the fund allows, record or waive instalments.', 'قرضے اور وظیفے: ہر قرض کا معاہدہ طے کریں، فنڈ اجازت دے تو ادا کریں، اقساط درج یا معاف کریں۔', 'programs', '🎓'),
    T('Money: gifts and expenses, bank charges, reconciliation of every account, and the download centre for every report as Excel or PDF.', 'مالیات: تحائف و اخراجات، بینک چارجز، ہر اکاؤنٹ کی مطابقت، اور ہر رپورٹ ایکسل یا پی ڈی ایف میں۔', 'reports', '📥'),
    T('Fund settings: amounts, limits, titles, the 50 lakh loan rule and more. Chairman\'s rights: hand over at any time, and choose your successor in secret.', 'فنڈ کی ترتیبات: رقوم، حدیں، القاب، 50 لاکھ والا قرض کا اصول وغیرہ۔ چیئرمین کے اختیارات: جب چاہیں سپرد کریں، اور خفیہ طور پر جانشین منتخب کریں۔', 'settings', '⚙️'),
    T('Backup: download a full backup every month and keep it in three places.', 'بیک اپ: ہر مہینے مکمل بیک اپ ڈاؤن لوڈ کریں اور تین جگہ محفوظ رکھیں۔', 'backup', '💾'),
  ] },
};

export function installTour(ctx) {
  const { S, ACT, VIEWS, dbApi, esc, uid, superAdmin, isAdmin, cfg, LANG, toast, now, field, inp } = ctx;
  const api = {}; let ur = LANG === 'ur';
  const roleKey = () => superAdmin() ? 'chair' : S.me?.founder ? 'trustee' : (S.me?.voting && !S.me?.lapsed) || S.me?.title === 'council' ? 'council' : S.me?.advisor ? 'advisor' : 'member';
  const seenKey = k => `fwf${k}:${uid()}`;
  const seen = k => { try { return localStorage.getItem(seenKey(k)) === '1' || (k === 'Intro' && (S.me?.tourSeen || 0) >= 1) || (k === 'Tour' && (S.me?.tourSeen || 0) >= 2); } catch (e) { return false; } };
  const mark = k => { try { localStorage.setItem(seenKey(k), '1'); } catch (e) {} if (uid() && (S.me?.tourSeen || 0) < (k === 'Intro' ? 1 : 2)) dbApi.update('users', uid(), { tourSeen: k === 'Intro' ? 1 : 2, updatedAt: now() }).catch(() => {}); };
  const host = () => { let d = document.getElementById('tourDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'tourDlg'; d.className = 'tourdlg'; document.body.append(d); } return d; };
  const stopVoice = () => { try { window.speechSynthesis?.cancel(); } catch (e) {} if (api._audio) { api._audio.pause(); api._audio = null; } };
  const urVoice = () => bestVoice(false, voiceName());
  const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; };

  /* ---------- the intro ---------- */
  api.playIntro = (then) => {
    const d = host(), c = cfg(), vid = String(c.introVideo || '').trim();
    stopVoice(); clearTimeout(api._t);
    // v9.3: the first time, the intro cannot be skipped or closed; each scene can be moved on after a few seconds
    const first = !seen('Intro'); let fin = false; d.oncancel = e => { if (first) e.preventDefault(); };
    d.onclose = () => { if (first && !fin) setTimeout(() => { if (!d.open) d.showModal(); }, 50); };   // the phone's Back button cannot close it the first time
    const done = () => { fin = true; stopVoice(); clearTimeout(api._t); d.oncancel = null; d.onclose = null; if (d.open) d.close(); mark('Intro'); then?.(); ctx.render(); };
    if (vid && /^https:\/\//.test(vid)) {   // the Chairman's own video
      const id = ytId(vid);
      d.innerHTML = `<div class="intro iv">${id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" allow="autoplay; encrypted-media" allowfullscreen title="Intro"></iframe>` : `<video src="${esc(vid)}" controls autoplay playsinline></video>`}<div class="row"><button class="pri" data-x="skip"${first ? ' disabled' : ''}>${ur ? 'آگے بڑھیں' : 'Continue'}</button></div></div>`;
      const cb = d.querySelector('[data-x=skip]'); cb.onclick = done; if (first) setTimeout(() => { cb.disabled = false; }, 30000); if (!d.open) d.showModal(); return;
    }
    // Each scene moves on only when its narration has really finished. Chrome cuts long speech after ~15 seconds and
    // fires a late "end" from the sentence it was cancelled on, so every scene speaks sentence by sentence and ignores
    // any event that belongs to an earlier scene. With no voice, a scene stays for the time it takes to read it.
    const ICONS = ['shield', 'users', 'tree', 'calendar', 'hand', 'book', 'coins', 'house', 'lock', 'graduation', 'users', 'star'];
    let i = 0, muted = false, paused = false, token = 0, keep = [];
    const readMs = s => Math.max(6500, String(s.en || '').split(/\s+/).length * 420 + 2500);
    const draw = () => {
      const s = SCENES[i], n = SCENES.length;
      d.innerHTML = `<div class="intro v9"><div class="aurora" aria-hidden="true"></div>
        <div class="in-top"><span class="in-brand">${icon('shield', 16)} Family Welfare Fund</span><span class="in-step"><button type="button" class="in-lang" data-x="lang" aria-label="Language">${ur ? 'EN' : 'اردو'}</button> ${i + 1} / ${n}</span></div>
        <div class="scene" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${n}"><div class="in-ic" aria-hidden="true"><span class="ring"></span>${icon(ICONS[i] || 'star', 44)}</div>
          <p class="in-cap"${ur ? ' lang="ur" dir="rtl"' : ''}>${esc(ur ? s.ur : s.en)}</p>${s.noVoice ? '<p class="in-note">Shown as text: a verse is never read by a computer voice.</p>' : ''}</div>
        <div class="in-dots" aria-hidden="true">${SCENES.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="in-ctl"><button data-x="mute" aria-label="${muted ? 'Sound on' : 'Sound off'}" title="Sound">${muted ? '🔇' : '🔊'}</button><button data-x="prev" aria-label="Back">‹</button><button data-x="pause" aria-label="${paused ? 'Play' : 'Pause'}">${paused ? '▶' : '❚❚'}</button><button data-x="next" aria-label="Next">›</button>${first && i < n - 1 ? '' : `<button class="skip" data-x="skip">${i === n - 1 ? (ur ? 'شروع کریں' : 'Start') : (ur ? 'چھوڑیں' : 'Skip')}</button>`}</div>
        ${api._noVoice ? '<p class="in-nv">This device has no voice for reading aloud, so the words are shown without sound.</p>' : ''}</div>`;
      const sk = d.querySelector('[data-x=skip]'); if (sk) sk.onclick = done;
      d.querySelector('[data-x=lang]').onclick = () => { ur = !ur; draw(); };
      const nx = d.querySelector('[data-x=next]'); nx.onclick = () => go(1); if (first) { nx.disabled = true; setTimeout(() => { nx.disabled = false; }, 3000); } d.querySelector('[data-x=prev]').onclick = () => go(-1);
      d.querySelector('[data-x=mute]').onclick = () => { muted = !muted; stopVoice(); token++; draw(); if (!paused) speak(); };
      d.querySelector('[data-x=pause]').onclick = () => { paused = !paused; if (paused) { clearTimeout(api._t); token++; try { window.speechSynthesis?.pause(); } catch (e) {} } else { try { window.speechSynthesis?.resume(); } catch (e) {} if (!window.speechSynthesis?.speaking) speak(); } draw(); };
      if (!d.open) d.showModal();
    };
    const go = k => { clearTimeout(api._t); token++; i += k; if (i >= SCENES.length) return done(); if (i < 0) i = 0; stopVoice(); draw(); if (!paused) speak(); };
    const after = (ms, my) => { clearTimeout(api._t); api._t = setTimeout(() => { if (my === token && !paused) go(1); }, ms); };
    const waitVoices = () => new Promise(r => { const vs = window.speechSynthesis?.getVoices?.() || []; if (vs.length) return r(); let ok = false; const f = () => { if (!ok) { ok = true; r(); } }; try { window.speechSynthesis.onvoiceschanged = f; } catch (e) {} setTimeout(f, 1500); });
    const speak = async () => {
      const my = ++token, s = SCENES[i], t0 = Date.now(), min = 4500;
      if (muted || s.noVoice) return after(readMs(s), my);
      if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') { if (!api._noVoice) { api._noVoice = true; draw(); } return after(readMs(s), my); }
      await waitVoices(); if (my !== token) return;
      const v = bestVoice(false, voiceName());
      if (!v) { if (!api._noVoice) { api._noVoice = true; draw(); } return after(readMs(s), my); }
      const parts = speakable(s.en).split(/(?<=[.!?])\s+/).filter(Boolean);
      after(readMs(s) * 2 + 8000, my);   // a safety net only, in case the device never reports the end
      try { window.speechSynthesis.cancel(); } catch (e) {}
      keep = parts.map((p, k) => { const u = new window.SpeechSynthesisUtterance(p); u.voice = v; u.lang = v.lang; u.rate = 0.95; u.pitch = 1.02;
        if (k === parts.length - 1) { const end = () => { if (my === token) after(Math.max(900, min - (Date.now() - t0)), my); }; u.onend = end; u.onerror = e => { if (e?.error === 'interrupted' || e?.error === 'canceled') return; end(); }; }
        return u; });
      for (const u of keep) { try { window.speechSynthesis.speak(u); } catch (e) {} }
    };
    // a recorded narration (intro-voice.mp3 beside index.html, or the Chairman's link) plays over the whole intro
    const audioUrl = String(c.introAudio || '').trim();
    const tryAudio = async () => {
      const url = /^https:\/\//.test(audioUrl) ? audioUrl : 'intro-voice.mp3';
      try { if (url === 'intro-voice.mp3') { const r = await fetch(url, { method: 'HEAD' }); if (!r.ok) throw 0; }
        const a = new Audio(url); api._audio = a; await a.play(); const per = () => Math.max(5000, (a.duration || 70) * 1000 / SCENES.length);
        const tick = () => { if (!api._audio) return; api._t = setTimeout(() => { i++; if (i >= SCENES.length) return; draw(); tick(); }, per()); };
        a.onended = () => setTimeout(done, 1500); draw(); tick(); return true;
      } catch (e) { api._audio = null; return false; }
    };
    draw(); tryAudio().then(ok => { if (!ok) speak(); });
  };

  /* ---------- the guided tour ---------- */
  api.playTour = (key) => {
    const d = host(), r = ROLE[key || roleKey()]; let i = 0; stopVoice();
    const first = !seen('Tour'); let fin = false; d.oncancel = e => { if (first) e.preventDefault(); };
    d.onclose = () => { if (first && !fin) setTimeout(() => { if (!d.open) d.showModal(); }, 50); };
    const done = () => { fin = true; d.oncancel = null; d.onclose = null; if (d.open) d.close(); mark('Tour'); ctx.render(); };
    const draw = () => {
      const s = r.s[i];
      d.innerHTML = `<div class="tour"><div class="th"><b>${esc(ur ? r.t[1] : r.t[0])}</b><span class="xs mute"><button type="button" class="in-lang" data-x="lang" aria-label="Language">${ur ? 'EN' : 'اردو'}</button> ${i + 1} / ${r.s.length}</span></div>
        <div class="tb"><div class="ic">${s.i}</div><p ${ur ? 'lang="ur" dir="rtl"' : ''}>${esc(ur ? s.ur : s.en)}</p></div>
        <div class="row"><button data-x="go">${ur ? 'وہاں جائیں' : 'Show me'} ↗</button><span style="flex:1"></span>${i ? `<button data-x="prev">${ur ? 'پیچھے' : 'Back'}</button>` : ''}<button class="pri" data-x="next">${i === r.s.length - 1 ? (ur ? 'شروع کریں' : 'Start') : (ur ? 'آگے' : 'Next')}</button></div>
        ${first ? '' : `<button class="xs linkish" data-x="skip">${ur ? 'رہنمائی بند کریں' : 'Close the guide'}</button>`}</div>`;
      d.querySelector('[data-x=next]').onclick = () => { if (++i >= r.s.length) return done(); draw(); };
      d.querySelector('[data-x=prev]')?.addEventListener('click', () => { i--; draw(); });
      d.querySelector('[data-x=skip]')?.addEventListener('click', done);
      d.querySelector('[data-x=lang]').onclick = () => { ur = !ur; draw(); };
      d.querySelector('[data-x=go]').onclick = () => { location.hash = s.tab; if (++i >= r.s.length) return done(); draw(); };
      if (!d.open) d.showModal();
    };
    draw();
  };
  api.tourPending = () => !!uid() && S.me?.status === 'approved' && (!seen('Intro') || !!document.getElementById('tourDlg')?.open);
  ACT.introPlay = () => api.playIntro();
  ACT.tourPlay = t => api.playTour(t?.dataset?.role || roleKey());

  // shown once, at the first sign-in: the intro, then the guide for the member's role
  let started = false;
  api.afterRender = () => {
    if (started || !S.me || S.me.status !== 'approved' || !uid() || S.route === 'signin') return;
    if (document.querySelector('dialog[open]')) return;
    started = true;
    if (!seen('Intro')) return api.playIntro(() => { if (!seen('Tour')) setTimeout(() => api.playTour(), 400); });
    if (!seen('Tour')) api.playTour();
  };

  // help card on the Rules page, with the Chairman's intro settings
  api.helpCard = () => `<div class="card"><h3>🎬 ${ur ? 'تعارف اور رہنمائی' : 'Intro and guide'}</h3><p class="sm mute" style="margin-top:0">${ur ? 'خاندان کو جوڑنے کا مختصر تعارف دوبارہ دیکھیں، یا اپنے اختیارات کی رہنمائی۔' : 'Watch the short intro on keeping the family together again, or the guide to your powers.'}</p>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button data-act="introPlay">▶️ ${ur ? 'تعارف' : 'Intro'}</button><button data-act="tourPlay">🧭 ${ur ? 'میری رہنمائی' : 'My guide'}</button>${isAdmin() ? ['member', 'advisor', 'council', 'trustee'].map(k => `<button class="sm" data-act="tourPlay" data-role="${k}">${esc(ROLE[k].t[ur ? 1 : 0])}</button>`).join('') : ''}</div>
    ${superAdmin() ? `<details style="margin-top:10px"><summary class="sm"><b>${ur ? 'تعارف کی ترتیبات' : 'Intro settings'}</b></summary><p class="xs mute">The built-in intro is an animation with the phone's own Urdu voice (if the phone has one). To use a recorded voice, put an MP3 named intro-voice.mp3 next to index.html on GitHub, or give a link below. To show your own video instead, give a YouTube link or a link to a video file.</p>
      <div class="fs">${field('itV', 'Your own video (YouTube or video link)', inp('itV', cfg().introVideo || '', 'placeholder="https://…"'))}${field('itA', 'Recorded narration (MP3 link)', inp('itA', cfg().introAudio || '', 'placeholder="https://…"'))}</div><button class="sm pri" data-act="introSave">Save</button></details>` : ''}</div>`;
  ACT.introSave = async () => {
    const v = document.querySelector('#itV').value.trim(), a = document.querySelector('#itA').value.trim();
    if ((v && !/^https:\/\//.test(v)) || (a && !/^https:\/\//.test(a))) return toast('Links must start with https://');
    try { await dbApi.merge('config', 'main', { introVideo: v.slice(0, 300), introAudio: a.slice(0, 300) }); toast('Saved.'); } catch (e) { toast(ctx.friendly(e)); }
  };
  const orig = VIEWS.rules; if (orig) VIEWS.rules = () => api.helpCard() + orig();
  return api;
}
