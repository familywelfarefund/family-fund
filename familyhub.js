// Keeping the family close: Family news (births, marriages, deaths, birthdays, good news), the family tree with pictures,
// the calendar (Ramzan sehri / iftar and Pakistan holidays), weather, a daily dua, the yearly report and the 100-year target.
export function installFamily(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, isCouncil, userName, personById, render, schedule, LANG } = ctx;
  const X = ctx.X, OCC = L.OCC;
  const api = {};
  const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;

  /* ---------- daily dua and thought (built in, one a day) ---------- */
  const DUAS = [
    ['رَبِّ زِدْنِي عِلْمًا', 'Rabbi zidni ilma', 'My Lord, increase me in knowledge. (Quran 20:114)', 'اے میرے رب، میرے علم میں اضافہ فرما۔'],
    ['رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'Rabbana atina fid-dunya hasanah, wa fil-akhirati hasanah, wa qina adhaban-nar', 'Our Lord, give us good in this world and good in the Hereafter, and save us from the punishment of the Fire. (Quran 2:201)', 'اے ہمارے رب، ہمیں دنیا میں بھلائی دے اور آخرت میں بھلائی دے اور ہمیں آگ کے عذاب سے بچا۔'],
    ['حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', 'Hasbunallahu wa ni\'mal wakeel', 'Allah is enough for us, and He is the best Protector. (Quran 3:173)', 'ہمیں اللہ کافی ہے اور وہ بہترین کارساز ہے۔'],
    ['رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي', 'Rabbij\'alni muqimas-salati wa min dhurriyyati', 'My Lord, make me keep up the prayer, and my children too. (Quran 14:40)', 'اے میرے رب، مجھے اور میری اولاد کو نماز قائم کرنے والا بنا۔'],
    ['رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ', 'Rabbana hab lana min azwajina wa dhurriyyatina qurrata a\'yun', 'Our Lord, grant us joy in our spouses and our children. (Quran 25:74)', 'اے ہمارے رب، ہمیں ہماری بیویوں اور اولاد سے آنکھوں کی ٹھنڈک عطا فرما۔'],
    ['رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', 'Rabbir-hamhuma kama rabbayani saghira', 'My Lord, have mercy on my parents as they raised me when I was small. (Quran 17:24)', 'اے میرے رب، میرے والدین پر رحم فرما جیسے انہوں نے بچپن میں میری پرورش کی۔'],
    ['اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ', 'Allahumma inni as\'alukal-\'afiyah', 'O Allah, I ask You for well-being. (Hadith)', 'اے اللہ، میں تجھ سے عافیت مانگتا ہوں۔'],
  ];
  const THOUGHTS = [
    ['Ittefaq mein barkat hai.', 'There is blessing in unity.', 'اتفاق میں برکت ہے۔'],
    ['Boond boond se darya banta hai.', 'Drop by drop, a river is made.', 'بوند بوند سے دریا بنتا ہے۔'],
    ['Jo doosron ke kaam aaye, wohi insaan hai.', 'A true person is one who is useful to others.', 'جو دوسروں کے کام آئے، وہی انسان ہے۔'],
    ['Sabr ka phal meetha hota hai.', 'The fruit of patience is sweet.', 'صبر کا پھل میٹھا ہوتا ہے۔'],
    ['Aaj ki bachat, kal ka sahara.', 'Today\'s saving is tomorrow\'s support.', 'آج کی بچت، کل کا سہارا۔'],
    ['Rishte waqt dene se mazboot hote hain.', 'Family ties grow strong when we give them time.', 'رشتے وقت دینے سے مضبوط ہوتے ہیں۔'],
  ];
  const dayNo = () => Math.floor(Date.now() / 864e5);
  api.dua = () => DUAS[dayNo() % DUAS.length];
  api.thought = () => THOUGHTS[dayNo() % THOUGHTS.length];
  api.DUAS = DUAS; api.THOUGHTS = THOUGHTS;

  /* ---------- weather (free Open-Meteo service, no key) ---------- */
  const WX = { 0: ['☀️', 'Clear'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Cloudy'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Fog'], 51: ['🌦️', 'Drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌦️', 'Drizzle'], 61: ['🌧️', 'Rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'], 71: ['🌨️', 'Snow'], 73: ['🌨️', 'Snow'], 75: ['🌨️', 'Snow'], 80: ['🌦️', 'Showers'], 81: ['🌧️', 'Showers'], 82: ['⛈️', 'Heavy showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm'], 99: ['⛈️', 'Thunderstorm'] };
  let wx = null, wxBusy = false;
  const city = () => X().prefs?.().city || S.me?.city || '';
  async function loadWeather() {
    const c = city(); if (!c || wxBusy) return;
    try { const cached = JSON.parse(localStorage.getItem('wx') || 'null'); if (cached && cached.city === c && Date.now() - cached.t < 3600e3) { wx = cached; return; } } catch (e) {}
    wxBusy = true;
    try {
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(c)}&count=1&language=en&format=json`)).json();
      const pl = g?.results?.[0]; if (!pl) { wx = { city: c, none: true, t: Date.now() }; return; }
      const f = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pl.latitude}&longitude=${pl.longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3`)).json();
      wx = { city: c, name: pl.name, lat: pl.latitude, lng: pl.longitude, tz: f.timezone, now: f.current, daily: f.daily, t: Date.now() };
      try { localStorage.setItem('wx', JSON.stringify(wx)); } catch (e) {}
    } catch (e) { wx = { city: c, err: true, t: Date.now() }; }
    finally { wxBusy = false; schedule(); }
  }
  api.weather = () => wx;
  const wxCard = () => {
    if (!city()) return `<div class="card"><h3>Weather</h3><p class="sm mute" style="margin:6px 0 0">Choose your city in <a href="#prefs">Settings › Weather</a>.</p></div>`;
    if (!wx || wx.city !== city()) { loadWeather(); return `<div class="card"><h3>Weather</h3><p class="sm mute">Loading…</p></div>`; }
    if (wx.none || wx.err || !wx.now) return `<div class="card"><h3>Weather</h3><p class="sm mute">${wx.none ? 'This city was not found. Check the name in Settings › Weather.' : 'The weather could not load. It will try again later.'}</p></div>`;
    const [ic, lbl] = WX[wx.now.weather_code] || ['🌡️', ''];
    return `<div class="card wx"><div class="row"><div style="font-size:44px" aria-hidden="true">${ic}</div><div style="flex:1"><h3>${esc(wx.name)}</h3><div class="sm"><b class="num" style="font-size:24px">${Math.round(wx.now.temperature_2m)}°C</b> · ${esc(lbl)}</div></div></div>
      <div class="row xs" style="margin-top:8px;justify-content:space-between">${(wx.daily?.time || []).map((t, i) => `<span>${esc(i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : fdate(t).slice(0, 6))}: ${(WX[wx.daily.weather_code[i]] || [''])[0]} ${Math.round(wx.daily.temperature_2m_min[i])}°–${Math.round(wx.daily.temperature_2m_max[i])}°</span>`).join('')}</div></div>`;
  };

  /* ---------- 100-year target and yearly report cards ---------- */
  api.targetFromPub = () => {
    if (isAdmin()) { const c = cfg(), st = L.fundState(c, S.entries); const y0 = L.startYear(c); const first = L.yearReport(c, S.entries, y0).close || st.total; return L.targetMeter(c, st, first); }
    return S.pubYearly?.target || null;
  };
  api.targetCard = t => `<div class="card"><h3>100-year target</h3><p class="mute xs" style="margin:2px 0 8px">Year ${t.yearNo} / 100 · the fund should keep growing faster than prices (inflation index ${(+t.idx).toFixed(2)}).</p>
    <div class="meter" role="img" aria-label="${t.pct}% of this year's target"><i style="width:${t.pct}%"></i><b>${t.pct}%</b></div>
    <div class="kpis"><div><span>Common fund now</span><b class="num">${num(t.nominal)}</b></div><div><span>Target for ${t.year}</span><b class="num">${num(t.target)}</b></div><div><span>Worth in first-year rupees</span><b class="num">${num(t.real)}</b></div><div><span>Goal by ${t.goalYear}</span><b class="num">${num(t.goal)}</b></div></div>
    <p class="sm ${t.onTrack ? 'ok' : 'bad'}" style="margin:8px 0 0">${t.onTrack ? 'On track. MashaAllah.' : 'Behind the target. More members and gifts will bring it back on track.'}</p></div>`;
  api.yearReportCard = (Y, entries, admin) => {
    const c = cfg(), r = entries ? L.yearReport(c, entries, Y) : (S.pubYearly?.years || {})[Y];
    if (!r) return `<div class="card"><h3>Yearly report ${Y}</h3><p class="mute sm">The report is prepared by the admin app and will appear here soon.</p></div>`;
    const donors = (r.donors || []).map(([k, a]) => [userName(k) || k, a]);
    return `<div class="card yr print-area"><div class="head"><h3>Yearly report ${Y}</h3><button class="sm" data-act="print">Print / PDF</button></div>
      <div class="kpis"><div><span>Common fund on 1 January</span><b class="num">${num(r.open)}</b></div><div><span>Common fund on 31 December</span><b class="num">${num(r.close)}</b></div><div><span>Growth</span><b class="num ${r.growth > 0 ? 'ok' : ''}">${r.growth === null ? '—' : r.growth + '%'}</b></div><div><span>Help given</span><b class="num">${num(r.helped)}</b><span class="xs">${r.helpCount} <span>cases</span></span></div></div>
      <div class="scroll" style="margin-top:10px"><table><tr><th>Money in</th><th></th></tr><tr><td>Monthly contributions</td><td>${num(r.monthly)}</td></tr><tr><td>Of which to the common fund</td><td>${num(r.monthlyCommon)}</td></tr><tr><td>Fees (registration, founder, voting)</td><td>${num(r.fees)}</td></tr><tr><td>Donations</td><td>${num(r.donations)}</td></tr><tr><th>Money out</th><th></th></tr>${Object.keys(OCC).map(k => `<tr><td>${OCC[k]} (${r.byOcc?.[k]?.n || 0})</td><td>${num(r.byOcc?.[k]?.amt || 0)}</td></tr>`).join('')}<tr><td>Expenses and bank charges</td><td>${num(r.expenses)}</td></tr><tr><td>Paid from personal funds</td><td>${num(r.personalOut)}</td></tr><tr><td>Special and Qurbani funds (in / out)</td><td>${num(r.special?.inn || 0)} / ${num(r.special?.out || 0)}</td></tr></table></div>
      ${donors.length ? `<p class="sm" style="margin:10px 0 4px"><b>JazakAllah to the biggest donors</b></p><div class="xs">${donors.map(([n, a]) => `${esc(n)} ${num(a)}`).join(' · ')}</div>` : ''}</div>`;
  };
  // members: the fund report (everyone can see how the fund is doing; this builds trust)
  VIEWS.fund = () => {
    const pub = S.pubYearly, Y = new Date().getFullYear(), t = api.targetFromPub();
    const fs = S.pubFund;
    return `<h2 style="margin-bottom:12px">Fund report</h2>
     ${t ? api.targetCard(t) : ''}
     ${pub?.cap ? `<div class="card"><h3>Safeguards</h3><div class="kpis"><div><span>Help paid this year</span><b class="num">${num(pub.cap.helped)}</b><span class="xs"><span>of a yearly limit of</span> ${num(pub.cap.yearCap)}</span></div><div><span>Kept for death and serious medical help</span><b class="num">${num(pub.cap.protectedAmt)}</b></div><div><span>Fund members</span><b class="num">${num(pub.members || 0)}</b></div></div>
       <p class="mute xs" style="margin:8px 0 0">Every year only a part of the common fund is paid as help, and a part is always kept for emergencies, so the fund can last for 100 years.</p></div>` : ''}
     ${fs ? `<div class="card"><div class="mute sm">Common fund</div><div class="big num">${rs(fs.common)}</div></div>` : ''}
     ${api.yearReportCard(Y, null)}${pub?.years?.[Y - 1] ? api.yearReportCard(Y - 1, null) : ''}
     ${pub?.updatedAt ? `<p class="mute xs">Updated <span class="dt">${esc(fdt(pub.updatedAt))}</span></p>` : ''}`;
  };

  /* ---------- Family news (khushi aur gham ka board), family tree and calendar ---------- */
  const KIND = { birth: ['👶', 'New baby'], marriage: ['💍', 'Marriage'], death: ['🤲', 'Death'], birthday: ['🎂', 'Birthday'], news: ['🎉', 'Good news'], achievement: ['🏆', 'Achievement'] };
  const mayPost = k => ['birth', 'news', 'achievement'].includes(k) || isAdmin() || isCouncil();
  const BS = { tab: 'news' };
  VIEWS.board = () => {
    const tabs = [['news', 'Family news'], ['tree', 'Family tree'], ['calendar', 'Calendar']];
    return `<nav class="subnav" aria-label="Family">${tabs.map(([k, l]) => `<button data-act="bTab" data-t="${k}"${BS.tab === k ? ' aria-current="page" class="pri"' : ''}>${esc(l)}</button>`).join('')}</nav>${(BPANE[BS.tab] || BPANE.news)()}`;
  };
  ACT.bTab = t => { BS.tab = t.dataset.t; render(); };
  const BPANE = {
    news: () => {
      const list = S.board.slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 80), ev = (S.pubEvents?.list || []).filter(e => e.inDays <= 14);
      return `<div class="head"><h2>Family news</h2><button class="pri" data-act="newPost">+ Share news</button></div>
       ${ev.length ? `<div class="card"><h3>Coming up</h3>${ev.map(e => `<div class="li"><span aria-hidden="true" style="font-size:22px">${e.kind === 'birthday' ? '🎂' : '💐'}</span><div class="t"><b>${esc(e.name)}</b><div class="mute sm">${e.kind === 'birthday' ? 'Birthday' : 'Wedding anniversary'} · ${e.inDays === 0 ? 'today' : e.inDays === 1 ? 'tomorrow' : esc(fdate('2000-' + e.md).slice(0, 6))}</div></div>${e.inDays === 0 ? `<div class="a"><button class="sm" data-act="wish" data-n="${esc(e.name)}" data-k="${e.kind}">Send wishes</button></div>` : ''}</div>`).join('')}</div>` : ''}
       ${list.map(postCard).join('') || '<div class="card"><p class="mute" style="margin:0">No news yet. Share a happy moment with the family!</p></div>'}`;
    },
    tree: () => treeView(),
    calendar: () => calendarView(),
  };
  function postCard(p) {
    const [ic, lbl] = KIND[p.kind] || ['📣', 'News'], rx = p.reactions || {}, counts = {};
    Object.values(rx).forEach(e => counts[e] = (counts[e] || 0) + 1);
    const mine = rx[uid()], sad = p.kind === 'death', choices = sad ? ['🤲', '💔'] : ['❤️', '🎉', '🤲', '👍'];
    return `<div class="card post ${sad ? 'sad' : ''}"><div class="row" style="align-items:flex-start">${p.personId ? avatar({ personId: p.personId, name: p.title }, 48) : `<span class="av" aria-hidden="true" style="width:48px;height:48px;font-size:24px">${ic}</span>`}<div style="flex:1"><div class="xs mute">${ic} ${esc(lbl)} · <span class="dt">${esc(fdt(p.at))}</span></div><h3 style="margin:2px 0">${esc(p.title)}</h3>${p.text ? `<p class="sm" style="margin:4px 0">${esc(p.text).replace(/\n/g, '<br>')}</p>` : ''}${p.img ? `<img src="${p.img}" alt="" style="max-width:100%;border-radius:12px;margin-top:6px">` : ''}<div class="mute xs">${esc(p.byName || userName(p.by) || '')}</div>
      <div class="row" style="margin-top:8px;gap:6px">${choices.map(e => `<button class="rx${mine === e ? ' on' : ''}" data-act="postReact" data-id="${esc(p.id)}" data-e="${e}" aria-pressed="${mine === e}">${e} ${counts[e] || ''}</button>`).join('')}${isAdmin() || p.by === uid() ? `<button class="sm danger" style="margin-inline-start:auto" data-act="postDel" data-id="${esc(p.id)}">Delete</button>` : ''}</div></div></div></div>`;
  }
  ACT.newPost = () => {
    const kinds = Object.keys(KIND).filter(k => k !== 'birthday' && mayPost(k));
    openDialog(`<form data-form="post" class="dlg" style="padding:0"><div class="dh"><h3>Share with the family</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     ${field('poK', 'What kind of news', `<select id="poK">${kinds.map(k => opt(k, KIND[k][0] + ' ' + KIND[k][1])).join('')}</select>`)}
     ${field('poT', 'Title', inp('poT', '', 'required placeholder="e.g. Ahmed passed his exams"'))}${field('poX', 'Message', '<textarea id="poX"></textarea>')}
     ${field('poI', 'Picture (optional)', '<input id="poI" type="file" accept="image/*">')}
     <p class="sm mute" style="margin:0">Marriage and death news are shared by the admin and the ${esc(L.VOTER_TITLE.en)}s. Everyone in the family sees this.</p>
     <p class="err" id="poE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Share</button></div></form>`);
  };
  FORM.post = async () => {
    const k = $('#poK').value, t = $('#poT').value.trim(); if (!t) return $('#poE').textContent = 'Write a title.';
    if (!mayPost(k)) return $('#poE').textContent = 'You do not have permission for this.';
    let img = ''; const f = $('#poI').files[0];
    if (f) try { img = await X().smallPicture(f, 720, 300000); } catch (e) { return $('#poE').textContent = 'This picture could not be used. Try another one.'; }
    try {
      const id = newId('board');
      await dbApi.set('board', id, { kind: k, title: t, text: $('#poX').value.trim(), img, by: uid(), byName: S.me.name, at: now(), reactions: {} });
      if (isAdmin()) X().notify?.('all', `${KIND[k][0]} ${t}`, $('#poX').value.trim().slice(0, 200) || 'See Family news.', 'info', 'bn-' + id);
      closeDialog(); toast('Shared with the family.');
    } catch (e) { $('#poE').textContent = friendly(e); }
  };
  ACT.postReact = async t => { const p = S.board.find(x => x.id === t.dataset.id); if (!p) return; const cur = (p.reactions || {})[uid()]; try { await dbApi.update('board', p.id, { [`reactions.${uid()}`]: cur === t.dataset.e ? '' : t.dataset.e }); } catch (e) { toast(friendly(e)); } };
  ACT.postDel = async t => { if (!window.confirm('Delete this news?')) return; await dbApi.remove('board', t.dataset.id); toast('Deleted.'); };
  ACT.wish = t => { const n = t.dataset.n; X().chatPrefill?.(t.dataset.k === 'birthday' ? `🎂 Happy birthday ${n}! May Allah bless you.` : `💐 Happy wedding anniversary ${n}! May Allah keep you together always.`); location.hash = 'chat'; };

  // family tree: households branch from their parents' household, with pictures
  function treeView() {
    const admin = isAdmin(), tr = admin ? { households: S.households.map(h => ({ id: h.id, name: h.name, parent: h.parentHouseholdId || '' })), persons: S.persons.map(p => ({ id: p.id, name: p.fullName, rel: p.relation, h: p.householdId, dead: !!p.deathDate, u: p.userUid || '' })) } : S.pubTree;
    if (!tr || tr.off) return `<div class="card"><h2>Family tree</h2><p class="mute">${tr?.off ? 'The admin has not shared the family tree.' : 'The family tree is prepared by the admin app and will appear here soon.'}</p></div>`;
    const ORDER = ['Head', 'Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Grandson', 'Granddaughter'];
    const card = h => {
      const ps = tr.persons.filter(p => p.h === h.id).sort((a, b) => ((ORDER.indexOf(a.rel) + 99) % 99) - ((ORDER.indexOf(b.rel) + 99) % 99));
      const kids = tr.households.filter(k => k.parent === h.id);
      return `<li><div class="tnode"><div class="tname">${esc(h.name)}</div><div class="tpeople">${ps.map(p => `<span class="tp${p.dead ? ' dead' : ''}" title="${esc(p.rel || '')}">${avatar(p.u ? { uid: p.u, name: p.name } : { personId: p.id, name: p.name }, 40)}<span class="xs">${esc(p.name.split(' ')[0])}</span><span class="xs mute">${esc(p.rel || '')}</span></span>`).join('')}</div></div>${kids.length ? `<ul>${kids.map(card).join('')}</ul>` : ''}</li>`;
    };
    const roots = tr.households.filter(h => !h.parent || !tr.households.some(x => x.id === h.parent));
    return `<h2 style="margin-bottom:6px">Family tree</h2><p class="mute sm" style="margin-top:0">Each box is a household. Married sons and daughters start their own household, shown below their parents.</p>
      <div class="card scroll"><ul class="tree2">${roots.map(card).join('') || '<li class="mute">No households yet.</li>'}</ul></div>`;
  }

  // calendar: Ramzan sehri / iftar and Pakistan's holidays
  const CY = { y: new Date().getFullYear() };
  function calendarView() {
    const c = cfg(), y = CY.y, cal = c.calendar || {}, ram = L.ramadanDays(y, cal.ramzanShift || 0), loc = wx && wx.lat ? wx : null;
    const hol = L.pakHolidays(y, cal.extra || [], cal.off || []), today = L.todayISO();
    const eid = L.eidUlAdha(y);
    return `<div class="head"><h2>Calendar ${y}</h2><button data-act="calY" data-d="-1" aria-label="Previous year">‹</button><button data-act="calY" data-d="1" aria-label="Next year">›</button></div>
     <div class="card"><h3>🌙 Ramzan ${ram[0] ? ram[0].hy : ''}</h3><p class="mute xs" style="margin:2px 0 8px">Dates from the Umm al-Qura calendar: they can move by a day with the moon sighting${cal.ramzanShift ? ` (moved ${cal.ramzanShift} day by the admin)` : ''}. Sehri ends at Fajr (18°), iftar at sunset${loc ? ', for ' + esc(loc.name) : ''}. Follow your local masjid's timetable.</p>
      ${!loc ? '<p class="sm">Choose your city in <a href="#prefs">Settings › Weather</a> to see sehri and iftar times.</p>' : ''}
      ${ram.length ? `<div class="scroll"><table><tr><th>Roza</th><th>Date</th>${loc ? '<th>Sehri ends</th><th>Iftar</th>' : ''}</tr>${ram.map(r => { const t = loc ? L.sunTimes(r.date, loc.lat, loc.lng, loc.tz) : null; return `<tr${r.date === today ? ' class="today"' : ''}><td>${r.day}</td><td>${esc(fdate(r.date))}</td>${t ? `<td>${t.sehri}</td><td>${t.iftar}</td>` : ''}</tr>`; }).join('')}</table></div>` : '<p class="mute sm">No Ramzan days in this year.</p>'}
      ${isAdmin() ? `<div class="row" style="margin-top:8px"><span class="sm">Move Ramzan dates:</span><button class="sm" data-act="ramShift" data-d="-1">− 1 day</button><button class="sm" data-act="ramShift" data-d="1">+ 1 day</button></div>` : ''}</div>
     <div class="card"><h3>🇵🇰 Pakistan holidays</h3><p class="mute xs" style="margin:2px 0 8px">Islamic dates are approximate and are announced by the government each year.</p>
      ${hol.map(h => `<div class="li${h.date === today ? ' today' : ''}"><div class="t"><b>${esc(h.name)}</b>${h.islamic ? tag('approx.') : ''}<div class="mute sm">${esc(fdate(h.date))}</div></div>${isAdmin() ? `<div class="a"><button class="sm" data-act="holOff" data-d="${h.date}" aria-label="Remove">✕</button></div>` : ''}</div>`).join('')}
      ${isAdmin() ? `<div class="fs" style="margin-top:10px">${field('hoD', 'Add a holiday: date', inp('hoD', '', 'type="date"'))}${field('hoN', 'Name', inp('hoN', ''))}</div><button class="sm" data-act="holAdd" style="margin-top:6px">Add</button>` : ''}</div>
     ${eid ? `<div class="card"><h3>🐂 Eid ul Adha ${eid.hy}</h3><p class="sm">${esc(fdate(eid.date))} <span class="mute">(approx.)</span> · <a href="#qurbani">Qurbani shares</a></p></div>` : ''}`;
  }
  ACT.calY = t => { CY.y += +t.dataset.d; render(); };
  const saveCal = async patch => { const cal = { ...(cfg().calendar || {}), ...patch }; try { await dbApi.merge('config', 'main', { calendar: cal }); toast('Saved.'); } catch (e) { toast(friendly(e)); } };
  ACT.ramShift = t => saveCal({ ramzanShift: (cfg().calendar?.ramzanShift || 0) + +t.dataset.d });
  ACT.holOff = t => { if (window.confirm('Remove this holiday?')) { const cal = cfg().calendar || {}; const extra = (cal.extra || []).filter(x => x.date !== t.dataset.d); saveCal({ extra, off: [...new Set([...(cal.off || []), t.dataset.d])] }); } };
  ACT.holAdd = () => { const d = $('#hoD').value, n = $('#hoN').value.trim(); if (!d || !n) return toast('Write the date and the name.'); const cal = cfg().calendar || {}; saveCal({ extra: [...(cal.extra || []), { date: d, name: n }], off: (cal.off || []).filter(x => x !== d) }); };

  /* ---------- Founders: name, picture and a short profile, for every member ---------- */
  VIEWS.founders = () => {
    const all = isAdmin() ? S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed) || u.uid === (S.owner?.uid || uid()))).map(u => ({ uid: u.uid, name: u.name, bio: u.bio || '', relation: u.familyRelation || '', founder: !!u.founder, owner: u.uid === (S.owner?.uid || uid()), admin: u.role === 'admin', since: (S.entries.filter(e => !e.cancelled && e.uid === u.uid && e.type === 'founderFee').sort((a, b) => (a.date < b.date ? -1 : 1))[0] || {}).date || '', ameenSince: (S.entries.find(e => !e.cancelled && e.uid === u.uid && e.type === 'votingFee') || {}).date || '' })) : (S.pubFounders?.list || []);
    const list = all.filter(f => f.founder || f.owner).sort((a, b) => (b.owner - a.owner) || String(a.since || '9').localeCompare(String(b.since || '9'))), ameens = all.filter(f => !f.founder && !f.owner);
    const card = f => `<div class="card founder"><div class="row" style="align-items:flex-start">${avatar({ uid: f.uid, name: f.name }, 84)}<div style="flex:1"><h3>${esc(f.name)}</h3><div class="row" style="gap:6px;margin:4px 0">${f.owner ? `<span class="badge adm">${esc(L.CHAIR_TITLE.en)}</span>` : f.admin ? '<span class="badge adm2">Admin</span>' : ''}${f.founder || f.owner ? '<span class="badge fnd">Founder</span>' : `<span class="badge ameen">${esc(L.VOTER_TITLE.en)}</span>`}</div>
       ${f.relation ? `<div class="sm">${esc(f.relation)}</div>` : ''}${f.founder && f.since ? `<div class="mute xs"><span>Founder since</span> ${esc(fdate(f.since))}</div>` : ''}${!f.founder && f.ameenSince ? `<div class="mute xs"><span>${esc(L.VOTER_TITLE.en)} since</span> ${esc(fdate(f.ameenSince))}</div>` : ''}${f.city ? `<div class="mute xs">${esc(f.city)}</div>` : ''}</div></div>
       ${f.bio ? `<p class="sm" style="margin:10px 0 0;font-style:italic">“${esc(f.bio)}”</p>` : ''}</div>`;
    return `<div class="council gold"><div class="crest" aria-hidden="true">👑</div><div style="flex:1"><h2>Our founders</h2><div class="sm" style="opacity:.9">They started the Family Welfare Fund so that our family can help each other for generations.</div></div></div>
     <div class="grid">${list.map(card).join('') || '<div class="card"><p class="mute">The founders will appear here soon.</p></div>'}</div>
     ${ameens.length ? `<div class="council ameen" style="margin-top:8px"><div class="crest" aria-hidden="true">🛡️</div><div style="flex:1"><h2>Our ${esc(L.VOTER_TITLE.en)}s</h2><div class="sm" style="opacity:.9">They guard the fund and vote on the big decisions.</div></div></div><div class="grid">${ameens.map(card).join('')}</div>` : ''}
     ${S.me?.founder || S.me?.voting ? '<p class="mute xs">Write your own line and your place in the family under Settings › Account.</p>' : ''}`;
  };

  /* ---------- Home: extra cards (weather, coming up, dua, yearly gift for founders and voters, new device) ---------- */
  const baseHome = VIEWS.home;
  VIEWS.home = () => {
    const ev = (S.pubEvents?.list || []).filter(e => e.inDays <= 7).slice(0, 4), [ar, ro, en, ur] = api.dua(), th = api.thought();
    const c = cfg(), min = c.councilYearlyOn === false ? 0 : c.councilYearly, me = S.me;
    let gift = '';
    if ((me.founder || me.voting) && !superAdmin() && min) {
      const gave = X().giftsThisYear?.(uid(), ctx.allEntries()) || 0;
      gift = me.lapsed && !me.founder ? `<div class="banner" style="background:var(--badbg)"><b>Your ${L.VOTER_TITLE.en} screens are paused.</b> Give ${rs(Math.max(0, min - gave))} more to the common fund this year and they come back by themselves. <a href="#pay">Donate</a></div>`
        : gave < min ? `<div class="banner"><b>Yearly gift:</b> Given this year: ${rs(gave)} / ${rs(min)}. Still to give by 31 December: ${rs(min - gave)}. ${me.founder ? `Only if you can. Your founder rights stay in any case.` : `This keeps your Ameen screens and vote.`} <a href="#pay">Donate</a></div>` : '';
    }
    const rz = (() => { const r = L.ramadanDays(new Date().getFullYear(), c.calendar?.ramzanShift || 0).find(x => x.date === L.todayISO()); if (!r) return ''; const t = wx?.lat ? L.sunTimes(r.date, wx.lat, wx.lng, wx.tz) : null; return `<div class="card ramzan"><h3>🌙 Ramzan, roza ${r.day}</h3>${t ? `<div class="kpis"><div><span>Sehri ends</span><b class="num">${t.sehri}</b></div><div><span>Iftar</span><b class="num">${t.iftar}</b></div></div>` : '<p class="sm">Choose your city in Settings › Weather for sehri and iftar times.</p>'}</div>`; })();
    return `${X().newDeviceBanner?.() || ''}${X().backupBanner?.() || ''}${gift}${baseHome()}
     <div class="grid" style="margin-top:0">${rz}${wxCard()}
      <div class="card dua"><h3>Dua of the day</h3><p class="ar" lang="ar" dir="rtl">${esc(ar)}</p><p class="sm" style="margin:4px 0"><i>${esc(ro)}</i></p><p class="sm mute" style="margin:0">${LANG === 'ur' ? esc(ur) : esc(en)}</p><p class="xs mute" style="margin:8px 0 0">💬 ${esc(LANG === 'ur' ? th[2] : th[0])}</p></div>
      ${ev.length ? `<div class="card"><h3>Coming up in the family</h3>${ev.map(e => `<div class="li"><span aria-hidden="true">${e.kind === 'birthday' ? '🎂' : '💐'}</span><div class="t">${esc(e.name)}<div class="mute xs">${e.inDays === 0 ? 'today' : e.inDays === 1 ? 'tomorrow' : esc(fdate('2000-' + e.md).slice(0, 6))}</div></div></div>`).join('')}<a href="#board" class="sm">Family news</a></div>` : ''}
     </div>`;
  };
  return api;
}
