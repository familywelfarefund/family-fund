// Keeping the family close: Family news (births, marriages, deaths, birthdays, good news), the family tree with pictures,
// the calendar (Ramzan sehri / iftar and Pakistan holidays), weather, a daily dua, the yearly report and the 100-year target.
export function installFamily(ctx) {
  const { L, S, VIEWS, AFTER, ACT, FORM, dbApi, now, newId, $, $$, esc, rs, num, opt, field, inp, fdate, fdt, toast, friendly, openDialog, closeDialog, avatar,
    cfg, uid, isAdmin, superAdmin, isCouncil, userName, personById, render, schedule, LANG } = ctx;
  const X = ctx.X, OCC = L.OCC;
  const personalOf = p => (p && p.id ? ctx.personalOf(p) : 0);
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
    if (isAdmin()) { const c = cfg(), st = L.fundState(c, S.entries); const y0 = L.startYear(c); const first = L.yearReport(c, S.entries, y0).close || st.total; return { ...L.targetMeter(c, st, first), runway: L.fundRunway(c, S.entries) }; }
    return S.pubYearly?.target || null;
  };
  api.targetCard = t => `<div class="card"><h3>100-year target</h3><p class="mute xs" style="margin:2px 0 8px">Year ${t.yearNo} / 100 · the fund should keep growing faster than prices (inflation index ${(+t.idx).toFixed(2)}).</p>
    <div class="meter" role="img" aria-label="${t.pct}% of this year's target"><i style="width:${t.pct}%"></i><b>${t.pct}%</b></div>
    <div class="kpis"><div><span>Common fund now</span><b class="num">${num(t.nominal)}</b></div><div><span>Target for ${t.year}</span><b class="num">${num(t.target)}</b></div><div><span>Worth in first-year rupees</span><b class="num">${num(t.real)}</b></div><div><span>Goal by ${t.goalYear}</span><b class="num">${num(t.goal)}</b></div></div>
    <p class="sm ${t.onTrack ? 'ok' : 'bad'}" style="margin:8px 0 0">${t.onTrack ? 'On track. MashaAllah.' : 'Behind the target. More members and gifts will bring it back on track.'}</p>${runwayHtml(t)}</div>`;
  // v9.3: fund health against the 100-year goal, at the pace of the last 12 months
  const runwayHtml = t => { const r = t.runway; if (!r) return '';
    const left = +t.yearsLeft || 0, ok = r.years === null || r.years >= left, w = r.inn + r.out ? Math.round(r.inn / (r.inn + r.out) * 100) : 50;
    return `<div class="health" style="margin-top:12px"><b class="sm">❤️ <span>Fund health</span></b>
      <div class="hbar" role="img" aria-label="Money in ${r.inn}, paid out ${r.out}"><i style="width:${w}%"></i></div>
      <div class="kpis"><div><span>Came in (12 months)</span><b class="num ok">${num(r.inn)}</b></div><div><span>Paid out (12 months)</span><b class="num">${num(r.out)}</b></div></div>
      <p class="sm ${ok ? 'ok' : 'bad'}" style="margin:6px 0 0">${r.years === null ? '<span>At this pace the common fund keeps growing, so it can last the full 100 years.</span>' : `<span>At this pace the common fund would last about</span> ${r.years} <span>more year(s), but</span> ${left} <span>years are left of the 100-year goal.</span>`}</p></div>`; };
  api.yearReportCard = (Y, entries, admin) => {
    const c = cfg(), r = entries ? L.yearReport(c, entries, Y) : (S.pubYearly?.years || {})[Y];
    if (!r) return `<div class="card"><h3>Yearly report ${Y}</h3><p class="mute sm">The report is prepared by the Chairman app and will appear here soon.</p></div>`;
    const donors = (r.donors || []).map(([k, a]) => [userName(k) || k, a]);
    return `<div class="card yr print-area"><div class="head"><h3>Yearly report ${Y}</h3><button class="sm" data-act="print">Print / PDF</button></div>
      <div class="kpis"><div><span>Common fund on 1 January</span><b class="num">${num(r.open)}</b></div><div><span>Common fund on 31 December</span><b class="num">${num(r.close)}</b></div><div><span>Growth</span><b class="num ${r.growth > 0 ? 'ok' : ''}">${r.growth === null ? '—' : r.growth + '%'}</b></div><div><span>Help given</span><b class="num">${r.helped === null ? 'Private' : num(r.helped)}</b><span class="xs">${r.helpCount} <span>cases</span></span></div></div>
      <div class="scroll" style="margin-top:10px"><table><tr><th>Money in</th><th></th></tr><tr><td>Monthly contributions</td><td>${num(r.monthly)}</td></tr><tr><td>Of which to the common fund</td><td>${num(r.monthlyCommon)}</td></tr><tr><td>Fees (registration, Trustee, Advisor)</td><td>${num(r.fees)}</td></tr><tr><td>Donations</td><td>${num(r.donations)}</td></tr>${r.loansBack ? `<tr><td>Qarz-e-hasna repaid</td><td>${num(r.loansBack)}</td></tr>` : ''}<tr><th>Money out</th><th></th></tr>${Object.keys(OCC).map(k => `<tr><td>${OCC[k]} (${r.byOcc?.[k]?.n || 0} <span>cases</span>)</td><td>${r.byOcc?.[k]?.amt === undefined ? '' : num(r.byOcc[k].amt)}</td></tr>`).join('')}${r.byOcc && Object.values(r.byOcc).some(v => v.amt === undefined) ? `<tr><td colspan="2" class="xs mute">Who received how much is kept private; only the officials and the Trustees see it.</td></tr>` : ''}<tr><td>Expenses and bank charges</td><td>${num(r.expenses)}</td></tr>${r.loansOut || r.priv?.loansOut ? `<tr><td>Qarz-e-hasna given</td><td>${r.loansOut === null ? 'Private' : num(r.loansOut)}</td></tr>` : ''}${r.scholarships || r.priv?.scholarships ? `<tr><td>Education scholarships</td><td>${r.scholarships === null ? 'Private' : num(r.scholarships)}</td></tr>` : ''}${r.loansWaived || r.priv?.loansWaived ? `<tr><td>Qarz-e-hasna waived (already counted when given)</td><td>${r.loansWaived === null ? 'Private' : num(r.loansWaived)}</td></tr>` : ''}<tr><td>Paid from personal funds</td><td>${r.personalOut === null ? 'Private' : num(r.personalOut)}</td></tr><tr><td>Special and Qurbani funds (in / out)</td><td>${num(r.special?.inn || 0)} / ${num(r.special?.out || 0)}</td></tr></table></div>
      ${r.usable ? `<div class="scroll" style="margin-top:10px"><table><tr><th>Yearly limit and what was left</th><th></th></tr><tr><td>Limit for the year</td><td>${num(r.usable)}</td></tr>${r.carryIn ? `<tr><td>Of which left over from the year before</td><td>${num(r.carryIn)}</td></tr>` : ''}<tr><td>Not spent</td><td>${num(r.unspent || 0)}</td></tr><tr><td>Moved to the Reserve</td><td>${num(r.toReserve || 0)}</td></tr><tr><td>Added to next year's limit</td><td>${num(r.carryOut || 0)}</td></tr></table></div>` : ''}
      ${Object.keys(r.byOcc || {}).length ? `<div class="scroll" style="margin-top:10px"><table><tr><th>People helped (no names)</th><th></th></tr>${Object.entries(r.byOcc).map(([k, v]) => `<tr><td>${esc(OCC[k] || k)}</td><td>${num(v.n)}</td></tr>`).join('')}<tr><td><b>All</b></td><td><b>${num(Object.values(r.byOcc).reduce((a, v) => a + (v.n || 0), 0))}</b></td></tr></table></div>` : ''}
      ${r.toReserve || r.carryOut ? `<p class="sm" style="margin:8px 0 0"><span>At the year end</span> ${num(r.toReserve || 0)} <span>went to the Reserve and</span> ${num(r.carryOut || 0)} <span>to next year's limit.</span></p>` : ''}
      ${donors.length ? `<p class="sm" style="margin:10px 0 4px"><b>JazakAllah to the biggest donors</b></p><div class="xs">${donors.map(([n, a]) => `${esc(n)} ${num(a)}`).join(' · ')}</div>` : ''}</div>`;
  };
  // members: the fund report (everyone can see how the fund is doing; this builds trust)
  VIEWS.fund = () => {
    const pub = S.pubYearly, Y = new Date().getFullYear(), t = api.targetFromPub();
    const fs = S.pubFund;
    return `<h2 style="margin-bottom:12px">Fund report</h2>
     ${t ? api.targetCard(t) : ''}
     ${pub?.cap ? `<div class="card"><h3>Safeguards</h3><div class="kpis"><div><span>Help paid this year</span><b class="num">${pub.cap.helped === null ? 'Private' : num(pub.cap.helped)}</b><span class="xs"><span>of a yearly limit of</span> ${num(pub.cap.yearCap)}</span></div><div><span>Kept for death and serious medical help</span><b class="num">${num(pub.cap.protectedAmt)}</b></div><div><span>Fund members</span><b class="num">${num(pub.members || 0)}</b></div></div>
       <p class="mute xs" style="margin:8px 0 0">Every year only a part of the common fund is paid as help, and a part is always kept for emergencies, so the fund can last for 100 years.</p></div>` : ''}
     ${fs ? `<div class="card"><div class="mute sm">Common fund</div><div class="big num">${rs(fs.common)}</div></div>` : ''}
     ${api.monthlyCard()}
     ${api.yearReportCard(Y, null)}${pub?.years?.[Y - 1] ? api.yearReportCard(Y - 1, null) : ''}
     ${pub?.updatedAt ? `<p class="mute xs">Updated <span class="dt">${esc(fdt(pub.updatedAt))}</span></p>` : ''}`;
  };

  /* ---------- Family news (khushi aur gham ka board), family tree and calendar ---------- */
  const KIND = { notice: ['📢', 'Announcement'], birth: ['👶', 'New baby'], marriage: ['💍', 'Marriage'], death: ['🤲', 'Death'], birthday: ['🎂', 'Birthday'], news: ['🎉', 'Good news'], achievement: ['🏆', 'Achievement'], engagement: ['💞', 'Engagement'], graduation: ['🎓', 'Graduation'], job: ['💼', 'New job'] };
  const MEMBER_KINDS = ['birth', 'news', 'achievement', 'engagement', 'graduation', 'job'];
  const mayPost = k => MEMBER_KINDS.includes(k) || isAdmin() || (k !== 'notice' && !!ctx.canVote?.());
  const BS = { tab: 'news' };
  VIEWS.board = () => {
    const tabs = [['news', 'Family news'], ['tree', 'Family tree'], ['calendar', 'Calendar']];
    return `<nav class="subnav" aria-label="Family">${tabs.map(([k, l]) => `<button data-act="bTab" data-t="${k}"${BS.tab === k ? ' aria-current="page" class="pri"' : ''}>${esc(l)}</button>`).join('')}</nav>${(BPANE[BS.tab] || BPANE.news)()}`;
  };
  ACT.bTab = t => { BS.tab = t.dataset.t; render(); };
  const BPANE = {
    news: () => {
      const list = S.board.filter(p => p.ok !== false || isAdmin() || p.by === uid()).sort((a, b) => L.toMs(b.at) - L.toMs(a.at)).slice(0, 80), ev = (S.pubEvents?.list || []).filter(e => e.inDays <= 14);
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
    return `<div class="card post ${sad ? 'sad' : ''}"><div class="row" style="align-items:flex-start">${p.personId ? avatar({ personId: p.personId, name: p.title }, 48) : `<span class="av" aria-hidden="true" style="width:48px;height:48px;font-size:24px">${ic}</span>`}<div style="flex:1"><div class="xs mute">${ic} ${esc(lbl)} · <span class="dt">${esc(fdt(p.at))}</span>${p.ok === false ? ' <span class="tag warn">Waiting for the Chairman</span>' : ''}</div><h3 style="margin:2px 0">${esc(p.title)}</h3>${p.text ? `<p class="sm" style="margin:4px 0">${esc(p.text).replace(/\n/g, '<br>')}</p>` : ''}${p.img ? `<img src="${esc(p.img)}" alt="" style="max-width:100%;border-radius:12px;margin-top:6px">` : ''}<div class="mute xs">${esc(p.byName || userName(p.by) || '')}</div>
      <div class="row" style="margin-top:8px;gap:6px">${p.ok === false && isAdmin() ? `<button class="sm pri" data-act="postOk" data-id="${esc(p.id)}">Approve and share</button>` : ''}${choices.map(e => `<button class="rx${mine === e ? ' on' : ''}" data-act="postReact" data-id="${esc(p.id)}" data-e="${e}" aria-pressed="${mine === e}">${e} ${counts[e] || ''}</button>`).join('')}${isAdmin() || p.by === uid() ? `<button class="sm danger" style="margin-inline-start:auto" data-act="postDel" data-id="${esc(p.id)}">Delete</button>` : ''}</div></div></div></div>`;
  }
  ACT.newPost = () => {
    const kinds = Object.keys(KIND).filter(k => k !== 'birthday' && mayPost(k));
    openDialog(`<form data-form="post" class="dlg" style="padding:0"><div class="dh"><h3>Share with the family</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
     ${field('poK', 'What kind of news', `<select id="poK">${kinds.map(k => opt(k, KIND[k][0] + ' ' + KIND[k][1])).join('')}</select>`)}
     ${field('poT', 'Title', inp('poT', '', 'required placeholder="e.g. Ahmed passed his exams"'))}${field('poX', 'Message', '<textarea id="poX"></textarea>')}
     ${field('poI', 'Picture (optional)', '<input id="poI" type="file" accept="image/*">')}
     ${isAdmin() ? `<div class="info"><b>📰 <span>News strip</span></b><div class="fs">${field('poU', 'Show on the news strip until', inp('poU', '', 'type="date"'))}</div><label class="chk"><input type="checkbox" id="poPin"> 📌 Pin to the front of the news strip</label><p class="xs mute" style="margin:4px 0 0">Without a date, an announcement shows for 30 days and other news for 10 days.</p></div>` : ''}
     <p class="sm mute" style="margin:0">${isAdmin() ? 'Everyone in the family sees this at once.' : 'The Chairman approves it first, then the whole family sees it and it goes on the news strip.'} Marriage and death news are shared by the Chairman and the ${esc(L.VOTER_TITLE.en)}s. Never share money, help or health details here.</p>
     <p class="err" id="poE"></p><div class="row"><button type="button" data-act="close">Cancel</button><button class="pri">Share</button></div></form>`);
  };
  FORM.post = async () => {
    const k = $('#poK').value, t = $('#poT').value.trim(); if (!t) return $('#poE').textContent = 'Write a title.';
    if (!mayPost(k)) return $('#poE').textContent = 'You do not have permission for this.';
    let img = ''; const f = $('#poI').files[0];
    if (f) try { img = await X().smallPicture(f, 720, 300000); } catch (e) { return $('#poE').textContent = 'This picture could not be used. Try another one.'; }
    try {
      const id = newId('board');
      await dbApi.set('board', id, { kind: k, title: t, text: $('#poX').value.trim(), img, by: uid(), byName: S.me.name, at: now(), reactions: {}, ok: isAdmin(), ...(isAdmin() ? { until: $('#poU')?.value || '', pinned: !!$('#poPin')?.checked } : {}) });
      if (!isAdmin()) X().notify?.(S.owner?.uid || '', 'Family news to approve', `${S.me.name}: ${t}`, 'info', 'bnq-' + id);
      if (isAdmin()) X().notify?.('all', `${KIND[k][0]} ${t}`, $('#poX').value.trim().slice(0, 200) || 'See Family news.', 'info', 'bn-' + id);
      closeDialog(); toast(isAdmin() ? 'Shared with the family.' : 'Sent. It shows to everyone once the Chairman approves it.');
    } catch (e) { $('#poE').textContent = friendly(e); }
  };
  ACT.postOk = async t => { const p = S.board.find(x => x.id === t.dataset.id); if (!p || !isAdmin()) return; try { await dbApi.update('board', p.id, { ok: true, okAt: now() }); X().notify?.('all', `${(KIND[p.kind] || ['📣'])[0]} ${p.title}`, String(p.text || '').slice(0, 200) || 'See Family news.', 'info', 'bn-' + p.id); toast('Shared with the family.'); } catch (e) { toast(friendly(e)); } };
  api.newsToApprove = () => (S.board || []).filter(p => p.ok === false);
  ACT.postReact = async t => { const p = S.board.find(x => x.id === t.dataset.id); if (!p) return; const cur = (p.reactions || {})[uid()]; try { await dbApi.update('board', p.id, { [`reactions.${uid()}`]: cur === t.dataset.e ? '' : t.dataset.e }); } catch (e) { toast(friendly(e)); } };
  ACT.postDel = async t => { if (!window.confirm('Delete this news?')) return; await dbApi.remove('board', t.dataset.id); toast('Deleted.'); };
  ACT.wish = t => { const n = t.dataset.n; X().chatPrefill?.(t.dataset.k === 'birthday' ? `🎂 Happy birthday ${n}! May Allah bless you.` : `💐 Happy wedding anniversary ${n}! May Allah keep you together always.`); location.hash = 'chat'; };

  // family tree: households branch from their parents' household, with pictures
  function treeView() {
    const admin = isAdmin(), tr = admin ? { households: S.households.map(h => ({ id: h.id, name: h.name, parent: h.parentHouseholdId || '' })), persons: S.persons.map(p => ({ id: p.id, name: p.fullName, rel: p.relation, h: p.householdId, dead: !!p.deathDate, u: p.userUid || '', m: !!p.isMember, s: p.memberSince || '', fn: p.fatherHusbandName || '', mn: p.motherName || '' })) } : S.pubTree;
    TREE.tr = tr;
    if (!tr || tr.off) return `<div class="card"><h2>Family tree</h2><p class="mute">${tr?.off ? 'The Chairman has not shared the family tree.' : 'The family tree is prepared by the Chairman app and will appear here soon.'}</p></div>`;
    const ORDER = ['Head', 'Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Grandson', 'Granddaughter'];
    const card = h => {
      const ps = tr.persons.filter(p => p.h === h.id).sort((a, b) => ((ORDER.indexOf(a.rel) + 99) % 99) - ((ORDER.indexOf(b.rel) + 99) % 99));
      const kids = tr.households.filter(k => k.parent === h.id);
      const hhBal = admin ? ps.reduce((a, p) => { const x = personById(p.id); return a + (x ? personalOf(x) : 0); }, 0) : 0;
      return `<li><div class="tnode"><div class="tname">${esc(h.name)}${admin ? ` <span class="tbal num">${num(hhBal)}</span> <button class="sm" data-act="famLedger" data-h="${esc(h.id)}" aria-label="Family ledger">📒</button>` : ''}</div><div class="tpeople">${ps.map(p => `<span class="tp tap${p.dead ? ' dead' : ''}" data-act="treeP" data-id="${esc(p.id)}" role="button" tabindex="0" title="${esc(p.rel || '')}">${avatar(p.u ? { uid: p.u, name: p.name } : { personId: p.id, name: p.name }, 40)}<span class="xs">${esc(p.name.split(' ')[0])}</span><span class="xs mute">${esc(p.rel || '')}</span>${X().healthBadge?.(p.id) || ''}${admin ? `<span class="xs num tbal">${num(personalOf(personById(p.id) || {}))}</span>` : p.m ? '<span class="xs ok">●</span>' : ''}</span>`).join('')}</div></div>${kids.length ? `<ul>${kids.map(card).join('')}</ul>` : ''}</li>`;
    };
    const roots = tr.households.filter(h => !h.parent || !tr.households.some(x => x.id === h.parent));
    const nMem = tr.persons.filter(p => p.m && !p.dead).length;
    return `<h2 style="margin-bottom:6px">Family tree</h2><p class="mute sm" style="margin-top:0">${tr.households.length} <span>households</span> · ${tr.persons.filter(p => !p.dead).length} <span>people</span> · ${nMem} <span>members</span>. ${admin ? '<span>Tap a person to see their balance and ledger.</span>' : '<span>Tap a person to see who they are.</span>'}</p>
      <div class="card scroll"><ul class="tree2">${roots.map(card).join('') || '<li class="mute">No households yet.</li>'}</ul></div>`;
  }

  // v9.5: who is who. Members see names, relations, parents and since when; only the Chairman sees money and CNIC.
  const TREE = { tr: null };
  ACT.treeP = t => {
    const tr = TREE.tr || {}, p = (tr.persons || []).find(x => x.id === t.dataset.id); if (!p) return;
    const hh = (tr.households || []).find(h => h.id === p.h), nm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const find = n => n ? (tr.persons || []).find(x => x.id !== p.id && nm(x.name) === nm(n)) : null;
    const fa = find(p.fn), mo = find(p.mn), kids = (tr.persons || []).filter(x => x.id !== p.id && (nm(x.fn) === nm(p.name) || nm(x.mn) === nm(p.name)));
    const link = x => x ? `<a href="#" data-act="treeP" data-id="${esc(x.id)}">${esc(x.name)}</a> <span class="mute xs">${esc(((tr.households || []).find(h => h.id === x.h) || {}).name || '')}</span>` : '';
    const admin = isAdmin(), full = admin ? personById(p.id) : null;
    let money = '';
    if (full) {
      const E = L.personDues ? L.personDues(cfg(), full, X().allEntries ? X().allEntries() : S.entries, new Date()) : null;
      money = `<div class="kpis" style="margin-top:12px"><div><span>Personal fund</span><b class="num">${num(personalOf(full))}</b></div><div><span>Given to the common fund</span><b class="num">${num(E ? E.commonGiven : 0)}</b></div><div><span>Unpaid dues</span><b class="num">${num(E ? E.unpaidAmt : 0)}</b></div></div>
        <div class="kv sm" style="color:inherit;margin-top:10px"><span>CNIC / B-Form</span><span class="num">${esc(full.idNumber || '—')}</span><span>Login</span><span>${full.userUid ? 'Own login' : 'Looked after by the household'}</span></div>
        <div class="row" style="margin-top:10px"><button class="sm" data-act="famLedger" data-h="${esc(p.h)}">📒 Family ledger</button><button class="sm" data-act="hardship" data-id="${esc(p.id)}">${full.hardship?.until >= L.todayISO() ? '⏸ Paused until ' + esc(fdate(full.hardship.until)) + ': end' : '⏸ Hardship pause'}</button><a class="btn sm" href="#statement" data-act="close">Statement</a></div>`;
    }
    openDialog(`<div class="dh"><h3>${esc(p.name)}</h3><button type="button" data-act="close" aria-label="Close">✕</button></div>
      <div class="kv sm" style="color:inherit"><span>Relation</span><span>${esc(p.rel || '—')}</span><span>Household</span><span>${esc(hh?.name || '—')}</span><span>Father</span><span>${fa ? link(fa) : esc(p.fn || '—')}</span><span>Mother</span><span>${mo ? link(mo) : esc(p.mn || '—')}</span>${kids.length ? `<span>Children</span><span>${kids.map(link).join('<br>')}</span>` : ''}<span>Member</span><span>${p.dead ? 'Passed away' : p.m ? 'Since ' + esc(fdate(p.s) || '—') : 'Not a member yet'}</span></div>${money}`);
  };

  // v9.5: hardship pause (job loss, illness): notices and score cuts stop for a set number of months; the reason is kept
  ACT.hardship = async t => {
    const p = personById(t.dataset.id); if (!p || !isAdmin()) return;
    if (p.hardship?.until >= L.todayISO()) { if (!window.confirm(`End the hardship pause for ${p.fullName}?`)) return; try { await dbApi.update('persons', p.id, { hardship: { ...p.hardship, until: L.todayISO(), endedAt: Date.now() } }); toast('Pause ended.'); closeDialog(); } catch (e) { toast(friendly(e)); } return; }
    const m = Math.round(+window.prompt(`How many months to pause notices and score cuts for ${p.fullName}?`, '3') || 0); if (!(m > 0 && m <= 24)) return;
    const why = (window.prompt('The reason (kept on the record), e.g. lost job, illness:', '') || '').trim(); if (why.length < 4) return toast('Write the reason.');
    const until = new Date(); until.setMonth(until.getMonth() + m);
    try { await dbApi.update('persons', p.id, { hardship: { until: until.toISOString().slice(0, 10), months: m, reason: why.slice(0, 200), by: uid(), at: Date.now() }, updatedAt: now() }); toast(`Paused for ${m} month(s).`); closeDialog(); } catch (e) { toast(friendly(e)); }
  };

  // calendar: Ramzan sehri / iftar and Pakistan's holidays
  const CY = { y: new Date().getFullYear() };
  function calendarView() {
    const c = cfg(), y = CY.y, cal = c.calendar || {}, ram = L.ramadanDays(y, cal.ramzanShift || 0), loc = wx && wx.lat ? wx : null;
    const hol = L.pakHolidays(y, cal.extra || [], cal.off || []), today = L.todayISO();
    const eid = L.eidUlAdha(y);
    return `<div class="head"><h2>Calendar ${y}</h2><button data-act="calY" data-d="-1" aria-label="Previous year">‹</button><button data-act="calY" data-d="1" aria-label="Next year">›</button></div>
     <div class="card"><h3>🌙 Ramzan ${ram[0] ? ram[0].hy : ''}</h3><p class="mute xs" style="margin:2px 0 8px">Dates from the Umm al-Qura calendar: they can move by a day with the moon sighting${cal.ramzanShift ? ` (moved ${cal.ramzanShift} day by the Chairman)` : ''}. Sehri ends at Fajr (18°), iftar at sunset${loc ? ', for ' + esc(loc.name) : ''}. Follow your local masjid's timetable.</p>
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

  /* ---------- Trustees: name, picture and a short profile, for every member ---------- */
  VIEWS.founders = () => {
    const all = isAdmin() ? S.users.filter(u => u.status === 'approved' && (u.founder || (u.voting && !u.lapsed) || u.uid === (S.owner?.uid || uid()))).map(u => ({ uid: u.uid, name: u.name, bio: u.bio || '', relation: u.familyRelation || '', founder: !!u.founder, owner: u.uid === (S.owner?.uid || uid()), admin: u.role === 'admin', since: (S.entries.filter(e => !e.cancelled && e.uid === u.uid && e.type === 'founderFee').sort((a, b) => (a.date < b.date ? -1 : 1))[0] || {}).date || '', ameenSince: (S.entries.find(e => !e.cancelled && e.uid === u.uid && e.type === 'votingFee') || {}).date || '' })) : (S.pubFounders?.list || []);
    const list = all.filter(f => f.founder || f.owner).sort((a, b) => (b.owner - a.owner) || String(a.since || '9').localeCompare(String(b.since || '9'))), ameens = all.filter(f => !f.founder && !f.owner);
    const card = f => `<div class="card founder"><div class="row" style="align-items:flex-start">${avatar({ uid: f.uid, name: f.name }, 84)}<div style="flex:1"><h3>${esc(f.name)}</h3><div class="row" style="gap:6px;margin:4px 0">${f.owner ? `<span class="badge adm">${esc(L.CHAIR_TITLE.en)}</span>` : f.admin ? '<span class="badge adm2">Admin</span>' : ''}${f.founder || f.owner ? '<span class="badge fnd">Trustee</span>' : `<span class="badge ameen">${esc(L.VOTER_TITLE.en)}</span>`}</div>
       ${f.relation ? `<div class="sm">${esc(f.relation)}</div>` : ''}${f.founder && f.since ? `<div class="mute xs"><span>Trustee since</span> ${esc(fdate(f.since))}</div>` : ''}${!f.founder && f.ameenSince ? `<div class="mute xs"><span>${esc(L.VOTER_TITLE.en)} since</span> ${esc(fdate(f.ameenSince))}</div>` : ''}${f.city ? `<div class="mute xs">${esc(f.city)}</div>` : ''}</div></div>
       ${f.bio ? `<p class="sm" style="margin:10px 0 0;font-style:italic">“${esc(f.bio)}”</p>` : ''}</div>`;
    return `<div class="council gold"><div class="crest" aria-hidden="true">👑</div><div style="flex:1"><h2>Our Trustees</h2><div class="sm" style="opacity:.9">They started the Family Welfare Fund so that our family can help each other for generations.</div></div></div>
     <div class="grid">${list.map(card).join('') || '<div class="card"><p class="mute">The Trustees will appear here soon.</p></div>'}</div>
     ${ameens.length ? `<div class="council ameen" style="margin-top:8px"><div class="crest" aria-hidden="true">🛡️</div><div style="flex:1"><h2>Our ${esc(L.VOTER_TITLE.en)}s</h2><div class="sm" style="opacity:.9">They help look after the family's fund.</div></div></div><div class="grid">${ameens.map(card).join('')}</div>` : ''}
     ${S.me?.founder || S.me?.voting ? '<p class="mute xs">Write your own line and your place in the family under Settings › Account.</p>' : ''}`;
  };

  /* ---------- Home: extra cards (weather, coming up, dua, yearly gift for Trustees and Advisors, new device) ---------- */
  const baseHome = VIEWS.home;
  VIEWS.home = () => {
    const ev = (S.pubEvents?.list || []).filter(e => e.inDays <= 7).slice(0, 4), [ar, ro, en, ur] = api.dua(), th = api.thought();
    const c = cfg(), me = S.me;
    let gift = '';
    // yearly gift for Advisors (Trustees are titled for life; they only see a gentle line in their rights)
    if (!superAdmin() && me.founder) { const gave = X().giftsThisYear?.(uid(), ctx.allEntries()) || 0, need = +c.founderFee || 0; if (need && gave < need) gift = `<div class="banner"><b>Yearly Trustee contribution:</b> <span>Given this year:</span> ${rs(gave)} / ${rs(need)}. <span>Still to give by 31 December:</span> ${rs(need - gave)}. <button class="sm pri" data-act="payNew" data-kind="donation">Give now</button></div>`; }
    else if (!superAdmin() && !me.founder && c.councilYearlyOn !== false && (me.title || me.voting || me.advisor)) {
      const gave = X().giftsThisYear?.(uid(), ctx.allEntries()) || 0, t = me.title === 'council' || (me.voting && !me.advisor) ? 'council' : 'advisor', need = t === 'council' ? +c.votingFee || 0 : +c.advisorYearly || 0;
      if (need && gave < need) gift = `<div class="banner"><b>Yearly gift:</b> <span>Given this year:</span> ${rs(gave)} / ${rs(need)}. <span>Still to give by 31 December:</span> ${rs(need - gave)}. <span>${t === 'council' ? 'This keeps your Advisor title and vote next year.' : 'This keeps your Advisor title next year.'}</span> <a href="#pay">Donate</a></div>`;
    }
    const offer = (L.collecting(c) ? `<div class="banner"><b>${esc(String(L.startYear(c) || ''))}: the year of collecting.</b> <span>${esc(L.collectMsg(c))}</span></div>` : '') + api.trusteeCard() + (X().successionCard?.() || '') + (X().deathCard?.() || '') + (X().fcCard?.() || '') + (X().famLoanCard?.() || '') + (X().auditCard?.() || '');
    const noticeTop = (X().noticeCard?.() || '') + (X().healthCard?.() || '');
    const wallHtml = X().funderWall?.() || '';
    const rz = (() => { const r = L.ramadanDays(new Date().getFullYear(), c.calendar?.ramzanShift || 0).find(x => x.date === L.todayISO()); if (!r) return ''; const t = wx?.lat ? L.sunTimes(r.date, wx.lat, wx.lng, wx.tz) : null; return `<div class="card ramzan"><h3>🌙 Ramzan, roza ${r.day}</h3>${t ? `<div class="kpis"><div><span>Sehri ends</span><b class="num">${t.sehri}</b></div><div><span>Iftar</span><b class="num">${t.iftar}</b></div></div>` : '<p class="sm">Choose your city in Settings › Weather for sehri and iftar times.</p>'}</div>`; })();
    const qa = [['#pay', '💵', 'Pay', 'Monthly, donation, Qurbani'], ['#family', '👨‍👩‍👧', 'My family', 'Add or edit your people'], ['#requests', '🤝', 'Withdraw', 'For a marriage, medical or a death'], ['#board', '📰', 'Family news', 'Births, weddings, calendar'], ['', '📲', 'Invite to the app', 'Send the link on WhatsApp']];
    const council = ctx.isCouncil() && !ctx.isAdmin(), founder = !!me.founder, adv = council && !founder && !!me.advisor && !ctx.canVote(), waiting = council ? (X().councilWaiting?.() || 0) : 0;
    const roomName = 'Fund overview', roomIc = founder ? '👑' : adv ? '💡' : '🛡️';
    const cqa = council ? [['#council', roomIc, roomName, waiting ? `${waiting} decision(s) waiting for you` : 'Fund overview and decisions', 'gold'], ['', '🤝', 'Offer support to a family member', 'For someone who has not asked', 'gold', 'newRequest'], ['#polls', '🗳️', 'Votes and polls', adv ? 'See the family\'s polls' : 'Your vote counts', 'gold']] : [];
    const card = ([h, ic, t, sub, cls, act]) => { const inner = `<span class="qi" aria-hidden="true">${ic}</span><span class="qt"><b>${t}</b><small>${sub}</small></span>`; return h ? `<a class="qc ${cls || ''}" href="${h}">${inner}</a>` : `<button type="button" class="qc ${cls || ''}" data-act="${act || 'invite'}">${inner}</button>`; };
    const roleName = founder ? L.TRUSTEE_TITLE.en : adv ? L.ADVISOR_TITLE.en : L.VOTER_TITLE.en;
    const rights = council ? `<div class="card"><h3>${founder ? 'Your rights as a Trustee' : adv ? 'Your rights as an Advisor' : 'Your rights as an Advisor'}</h3><div class="rights">
      <div><b class="ok">✓ You can</b><ul>
       ${adv ? `<li>💡 <span>Give your remarks first on every family support case at your desk, with an amount if you wish.</span></li>` : !founder && !cfg().councilVotes ? `<li>⚖️ <span>Give your advice and an amount on every family support case at your desk, within your limit, or return it to the member with remarks.</span></li>` : `<li>🗳️ <span>${cfg().voteAll !== false ? 'Vote first on every family support request, on the amount from the common fund (not on the person\'s own withdrawal).' : `Vote first on support from the common fund above ${rs(cfg().voteAbove)}.`} Each voter gives a vote, an amount and an opinion. The amount the voters decide goes forward for the decision.</span></li>`}
       <li>🤝 <a href="#" data-act="newRequest">Offer support to any family member</a></li>
       <li>📊 <a href="#council">See the whole fund: family funds, ledger, all requests, yearly report</a></li>
       ${adv ? '' : `<li>🗳️ <a href="#polls">Vote in the family's polls</a></li>
       <li>💐 <a href="#board">Share marriage and death news</a></li>`}
       ${founder ? '<li>📷 <span>Send pictures and voice messages in the family chat</span></li>' : `<li>⭐ <span>Keep this title by giving ${rs(adv ? cfg().advisorYearly : cfg().votingFee)} to the common fund every year</span></li>`}
      </ul></div>
      </div></div>` : '';
    const hero = me.status === 'approved' ? `<div class="hero${council ? (founder ? ' gold' : ' ameen') : ''}"><div><div class="hx">Assalam-o-Alaikum, ${esc((me.name || '').split(' ')[0])}</div><div class="hs">${esc(L.fmtDT(Date.now(), { noZone: true }))}</div>${council ? `<div class="rb">${roomIc} ${esc(roleName)}</div>` : ''}</div>${council && waiting ? `<a class="hv" href="#council" style="color:#fff;text-decoration:none"><span>Waiting for your vote</span><b class="num">${waiting}</b></a>` : ''}</div>
     <div class="qa">${[...cqa, ...qa].map(card).join('')}</div>${rights}` : '';
    return `${hero}${noticeTop}${offer}${X().newDeviceBanner?.() || ''}${X().backupBanner?.() || ''}${gift}${baseHome()}${wallHtml}
     <div class="grid" style="margin-top:0">${rz}${wxCard()}
      <div class="card dua"><h3>Dua of the day</h3><p class="ar" lang="ar" dir="rtl">${esc(ar)}</p><p class="sm" style="margin:4px 0"><i>${esc(ro)}</i></p><p class="sm mute" style="margin:0">${LANG === 'ur' ? esc(ur) : esc(en)}</p><p class="xs mute" style="margin:8px 0 0">💬 ${esc(LANG === 'ur' ? th[2] : th[0])}</p></div>
      ${ev.length ? `<div class="card"><h3>Coming up in the family</h3>${ev.map(e => `<div class="li"><span aria-hidden="true">${e.kind === 'birthday' ? '🎂' : '💐'}</span><div class="t">${esc(e.name)}<div class="mute xs">${e.inDays === 0 ? 'today' : e.inDays === 1 ? 'tomorrow' : esc(fdate('2000-' + e.md).slice(0, 6))}</div></div></div>`).join('')}<a href="#board" class="sm">Family news</a></div>` : ''}
     </div>`;
  };
  /* ---------- monthly statement of the common fund, open to every member ---------- */
  api.monthlyCard = () => {
    const ms = (S.pubMonthly?.months || []).slice().reverse(); if (!ms.length) return '';
    return `<div class="card"><h3>📊 Monthly statement of the common fund</h3><div class="scroll"><table class="ftable"><tr><th>Month</th><th>Money in</th><th>Money out</th><th>Balance at month end</th></tr>${ms.map(m => `<tr><td>${esc(L.fmtMonth(m.ym))}</td><td class="num ok">${num(m.inn)}</td><td class="num bad">${num(m.out)}</td><td class="num"><b>${num(m.close)}</b></td></tr>`).join('')}</table></div>
      <p class="xs mute">Money out is family support, gifts and expenses, and bank charges. Names and account details are not shown here.</p></div>`;
  };
  /* ---------- Trustee offer: a pinned announcement with a countdown and each person's progress ---------- */
  api.trusteeCard = (forAdmin) => {
    const o = X().trusteeOffer?.(); if (!o || o.over) return '';
    const me = S.me || {}, pct = Math.min(100, Math.round(100 * (o.gave || 0) / Math.max(1, o.amount)));
    const UR = LANG === 'ur';
    const when = o.started ? `<b class="num">${o.daysLeft}</b> <span>${UR ? 'دن باقی' : o.daysLeft === 1 ? 'day left' : 'days left'}</span>` : `<span>Starts on</span> <b><span>${esc(fdate(o.from))}</span></b>`;
    const mine = forAdmin ? `<p class="sm" style="margin:6px 0 0"><span>${UR ? 'اس پیشکش سے اب تک نئے ٹرسٹیز:' : 'New Trustees from this offer so far:'}</span> <b class="num">${o.count || 0}</b></p>`
      : me.founder ? `<p class="sm" style="margin:6px 0 0">👑 <b>${UR ? 'آپ ٹرسٹی ہیں۔' : 'You are a Trustee.'}</b> <span>${UR ? 'خاندان کو اس پیشکش کے بارے میں بتائیں۔' : 'Tell the family about this offer.'}</span></p>`
      : `<div class="bar" style="margin-top:8px" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><p class="sm" style="margin:6px 0 0"><span>${UR ? 'اس پیشکش میں مشترکہ فنڈ کو آپ کے عطیات:' : 'Your gifts to the common fund in this offer:'}</span> ${rs(o.gave || 0)} / ${rs(o.amount)}${o.gave < o.amount ? ` · <span>${UR ? 'ابھی دینا ہے:' : 'Still to give:'}</span> ${rs(o.amount - o.gave)}` : ''}</p><div class="row" style="margin-top:8px"><a class="btn pri" href="#pay">${UR ? 'مشترکہ فنڈ میں دیں' : 'Give to the common fund'}</a></div>`;
    return `<div class="card offer"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="xs mute">📌 ${UR ? 'بانی ارکان کے لیے خاص موقع' : 'Founder members: a special offer'}</div><h3 style="margin:2px 0">👑 ${UR ? `${rs(o.amount)} دیں، ٹرسٹی بنیں` : `Give ${rs(o.amount)}. Become a Trustee.`}</h3></div><div class="cd">${when}</div></div>
      <p class="sm" style="margin:6px 0 0">${UR ? `<span>${esc(fdate(o.last))}</span> تک مشترکہ فنڈ میں سالانہ ${rs(o.amount)} دیں اور ٹرسٹی بنیں: خاندان کی مدد کے فیصلوں میں آپ کی آواز، آپ کا ووٹ۔` : `Give ${rs(o.amount)} a year to the common fund by <span>${esc(fdate(o.last))}</span> and become a Trustee: your voice and your vote in the family's support decisions.`}</p>${mine}${!forAdmin && !me.founder && o.started ? `<div class="row" style="margin-top:8px"><button class="pri sm" data-act="payNew" data-kind="founder">${UR ? 'ٹرسٹی بنیں' : 'Become a Trustee'}</button></div>` : ''}</div>`;
  };
  /* ---------- News ticker: headlines that scroll along the top, like a TV news strip ---------- */
  const tickItems = () => {
    const out = [], o = X().trusteeOffer?.(), today = L.todayISO(), t0 = Date.now();
    const UR = LANG === 'ur';
    if (o && !o.over) out.push(['📢', UR ? (o.started ? `ٹرسٹی کی پیشکش: <span>${esc(fdate(o.last))}</span> تک مشترکہ فنڈ میں ${rs(o.amount)} دیں اور ٹرسٹی بنیں۔ <b class="num">${o.daysLeft}</b> دن باقی` : `ٹرسٹی کی پیشکش <span>${esc(fdate(o.from))}</span> سے: مشترکہ فنڈ میں ${rs(o.amount)} دیں اور ٹرسٹی بنیں۔`) : o.started ? `Trustee offer: give ${rs(o.amount)} to the common fund by <span>${esc(fdate(o.last))}</span> and become a Trustee. <b class="num">${o.daysLeft}</b> ${o.daysLeft === 1 ? 'day left' : 'days left'}` : `Trustee offer starts on <span>${esc(fdate(o.from))}</span>: give ${rs(o.amount)} to the common fund and become a Trustee.`]);
    const pins = [];
    for (const p of (S.board || []).slice().sort((a, b) => L.toMs(b.at) - L.toMs(a.at))) {
      const age = (t0 - L.toMs(p.at)) / 864e5;
      if (p.until ? p.until < today : !(age <= (p.kind === 'notice' ? 30 : 10))) continue;
      const k = KIND[p.kind]; if (!k || p.kind === 'birthday' || p.ok === false) continue; (p.pinned ? pins : out).push([p.pinned ? '📌' : k[0], `<b>${esc(k[1])}:</b> <bdi data-notr>${esc(p.title || '')}</bdi>`]);
      if (out.length > 12) break;
    }
    out.unshift(...pins);
    const qi = X().quizInfo?.();
    if (qi) { const w = qi.pub?.last; if (w && (w.winners || []).length && new Date().getDate() <= 10) out.push(['🏆', `${UR ? 'بچوں کے کوئز کے فاتح:' : 'Kids quiz winners:'} ${w.winners.map((x, i) => ['🥇', '🥈', '🥉'][i] + ' <bdi data-notr>' + esc(x.name) + '</bdi>').join(' ')}`]); out.push(['🧒', UR ? `اس ماہ کا بچوں کا کوئز کھلا ہے: <b class="num">${qi.daysLeft}</b> دن باقی` : `This month's kids quiz is open: <b class="num">${qi.daysLeft}</b> days left`]); }
    for (const it of (X().meetTicker?.() || [])) out.push(it);
    // automatic headlines from the Chairman's app: promotions, new members, new Trustees, fund milestones, Qurbani booking
    for (const n of (S.pubNews?.items || []).filter(n => (t0 - (+n.at || 0)) / 864e5 <= 10).slice(-8).reverse()) out.push([esc(n.ic || '📣'), `<bdi data-notr>${esc(n.text || '')}</bdi>`]);
    for (const m of (S.chat || []).filter(m => m.kind === 'notice' && (t0 - L.toMs(m.createdAt)) / 864e5 <= 7).slice(-5).reverse()) out.push(['📢', `<bdi data-notr>${esc(String(m.text || '').slice(0, 160))}</bdi>`]);
    for (const e of (S.pubEvents?.list || []).filter(e => e.inDays <= 3)) {
      const nm = `<bdi data-notr>${esc(e.name)}</bdi>`;
      const when = e.inDays === 1 ? (UR ? 'کل' : 'tomorrow') : '<span>' + esc(fdate(today.slice(0, 4) + '-' + e.md).slice(0, 6)) + '</span>';
      if (e.kind === 'birthday') out.push(['🎂', e.inDays === 0 ? (UR ? `${nm} کو سالگرہ مبارک!` : `Happy birthday ${nm}!`) : (UR ? `${nm} کی سالگرہ: ${when}` : `${nm}: birthday ${when}`)]);
      else out.push(['💐', e.inDays === 0 ? (UR ? `${nm} کو شادی کی سالگرہ مبارک!` : `Happy wedding anniversary ${nm}!`) : (UR ? `${nm} کی شادی کی سالگرہ: ${when}` : `${nm}: wedding anniversary ${when}`)]);
    }
    return out;
  };
  api.afterRender = () => {
    const el = document.getElementById('ticker'); if (!el) return;
    const items = S.me?.status === 'approved' ? tickItems() : [];
    const h = items.map(([ic, t]) => `<span class="tk-i"><span aria-hidden="true">${ic}</span> ${t}</span>`).join('<span class="tk-sep" aria-hidden="true">◆</span>');
    if (el._h === h) return; el._h = h;
    el.hidden = !h; if (!h) { el.innerHTML = ''; return; }
    const secs = Math.max(16, Math.round(h.replace(/<[^>]+>/g, '').length * 0.16) + 10);
    el.innerHTML = `<b class="tk-l"><span aria-hidden="true">📢</span> <span>${LANG === 'ur' ? 'خبریں' : 'Announcements'}</span></b><div class="tk-w" tabindex="0" aria-label="Announcements"><div class="tk-s" style="animation-duration:${secs}s">${h}</div></div>`;
  };
  return api;
}
