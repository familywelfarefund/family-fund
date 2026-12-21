// "Rules": the fund's policy in short, plain points, in English and Urdu. The numbers come from the current settings,
// so the page stays right when the admin changes them.
export function installRules(ctx) {
  const { L, VIEWS, esc, num, cfg, LANG } = ctx;
  const api = {};
  const pc = v => Math.round(v * 100) + '%';
  VIEWS.rules = () => {
    const c = cfg(), A = L.VOTER_TITLE, ur = LANG === 'ur', o = c.occasions;
    const S = ur ? [
      ['🤝 رکنیت', [`18 سال یا زیادہ عمر کا ہر فرد رکن بن سکتا ہے۔ رجسٹریشن فیس Rs ${num(c.regFee)}۔`, `ماہانہ: کمانے والا Rs ${num(c.monthlyStandard)}، طالب علم، گھریلو خاتون، بے روزگار اور 18 سال سے کم Rs ${num(c.monthlyReduced)}۔`, `ہر مہینے کی ${c.dueDay} تاریخ تک ادائیگی کریں۔ ${c.maxOverdueMonths} مہینے سے زیادہ بقایا ہو تو مدد نہیں ملتی۔`]],
      ['💰 رقم کہاں جاتی ہے', [`ہر ماہانہ ادائیگی کا ${pc(c.commonPct)} مشترکہ فنڈ میں، باقی ${pc(1 - c.commonPct)} آپ کے اپنے ذاتی فنڈ میں۔`, `مشترکہ فنڈ کا ${pc(c.reservePct)} محفوظ ذخیرہ ہے جو کبھی خرچ نہیں ہوتا۔`, 'ذاتی فنڈ صرف سنگین طبی ایمرجنسی اور شادی کے لیے ہے۔ چاہیں تو اسے مشترکہ فنڈ کو دے سکتے ہیں۔']],
      ['🩺 مدد کیسے ملتی ہے', ['ایپ میں درخواست دیں۔ شادی یا طبی ایمرجنسی میں پہلے اپنا ذاتی فنڈ، پھر قریبی خاندان (میاں بیوی، والدین، بچے، بہن بھائی) کا ذاتی فنڈ، پھر مشترکہ فنڈ استعمال ہوتا ہے۔', 'وفات کی مدد مشترکہ فنڈ سے ہوتی ہے۔', `حد (پہلے سال): شادی Rs ${num(o.marriage.cap)}، طبی Rs ${num(o.medical.cap)}، وفات Rs ${num(o.death.cap)}۔ ہر سال مہنگائی کے ساتھ بڑھتی ہے۔`, `Rs ${num(c.voteAbove)} سے زیادہ مدد پہلے ${A.ur} فیصلہ کرتے ہیں۔ سب ہاں کہیں تو خود منظور۔ ایڈمن کے پاس ویٹو ہے۔`, 'خاندان سے باہر کسی کی مدد صرف مین ایڈمن منظور کرتا ہے۔']],
      ['🛡️ 100 سال کی حفاظت', [`ایک سال میں مشترکہ فنڈ کا زیادہ سے زیادہ ${pc(c.yearCapPct)} مدد میں دیا جاتا ہے۔`, `امدادی پول کا ${pc(c.protectPct)} صرف وفات اور سنگین طبی مدد کے لیے محفوظ ہے۔`]],
      ['👑 بانی اور ' + A.ur, [`بانی اور ${A.ur} پورا فنڈ دیکھتے ہیں اور بڑے فیصلوں پر ووٹ دیتے ہیں۔`, `${A.ur} بننے کے لیے ایک بار Rs ${num(c.votingFee)} مشترکہ فنڈ میں دیں۔ پھر ہر سال کم از کم Rs ${num(c.councilYearly)} دیں، ورنہ اسکرین عام رکن جیسی ہو جاتی ہے، رقم دیتے ہی واپس آ جاتی ہے۔`, 'بانیوں کے حقوق ہمیشہ رہتے ہیں۔', 'شناختی کارڈ نمبر، فون، پتہ اور رسید کی تصویریں صرف ایڈمن دیکھتا ہے۔']],
      ['🐂 قربانی', ['صرف بیل کا حصہ، ایک بیل میں 7 حصے۔ خاندان مل کر ایک بیل میں حصہ ڈال سکتے ہیں۔', 'ادائیگی ایپ سے، رسید "قربانی، عید الاضحیٰ" کے نام سے۔ مہینہ وار بچت بھی کر سکتے ہیں۔']],
      ['🎓 تعلیمی اپیل', ['طالب علم یا والدین یونیورسٹی یا کالج کی فیس کے لیے خاندان سے اپیل کر سکتے ہیں۔ ایڈمن کی منظوری کے بعد سب دیکھتے ہیں اور دے سکتے ہیں۔ رقم صرف اسی فیس پر لگتی ہے۔']],
      ['🤲 وفات پر ذاتی فنڈ', ['ہر رکن ایک نامزد (nominee) چنتا ہے۔', 'وفات پر ذاتی فنڈ اسلامی وراثت کے مطابق ورثاء میں تقسیم ہوتا ہے۔ ایپ حساب کا مسودہ بناتی ہے، ایڈمن عالم سے مشورہ کر کے تصدیق کرتا ہے۔']],
      ['🧾 ادائیگی', ['JazzCash، Easypaisa یا بینک سے رقم بھیجیں، پھر ایپ میں ٹرانزیکشن آئی ڈی اور اسکرین شاٹ لگائیں۔ ایڈمن کی تصدیق کے بعد رسید ملتی ہے۔']],
    ] : [
      ['🤝 Membership', [`Everyone aged 18 or more can join. Registration fee Rs ${num(c.regFee)}.`, `Monthly: Rs ${num(c.monthlyStandard)} for earners; Rs ${num(c.monthlyReduced)} for students, housewives, the unemployed and under 18.`, `Pay by the ${c.dueDay}th of every month. With more than ${c.maxOverdueMonths} months unpaid, no help is given.`]],
      ['💰 Where the money goes', [`${pc(c.commonPct)} of every monthly payment goes to the common fund, ${pc(1 - c.commonPct)} to your own personal fund.`, `${pc(c.reservePct)} of the common fund is a Reserve that is never spent.`, 'Your personal fund is only for a serious medical emergency or marriage. You may give it to the common fund at any time.']],
      ['🩺 How help works', ['Ask in the app. For marriage or a medical emergency, first your own personal fund is used, then the close family\'s (husband or wife, parents, children, brothers and sisters), then the common fund.', 'Death help comes from the common fund.', `Limits (first year): marriage Rs ${num(o.marriage.cap)}, medical Rs ${num(o.medical.cap)}, death Rs ${num(o.death.cap)}. They rise every year with prices.`, `Help above Rs ${num(c.voteAbove)} is decided by the ${A.en}s first. If all say yes, it is approved by itself. The admin has a veto.`, 'Help for someone outside the family: only the main admin decides.']],
      ['🛡️ Safe for 100 years', [`At most ${pc(c.yearCapPct)} of the common fund is paid as help in one year.`, `${pc(c.protectPct)} of the Help Pool is kept only for death and serious medical help.`]],
      [`👑 Founders and ${A.en}s`, [`Founders and ${A.en}s see the whole fund and vote on big decisions.`, `To become an ${A.en}, give Rs ${num(c.votingFee)} to the common fund once. Then give at least Rs ${num(c.councilYearly)} every year; otherwise the screens become a normal member's until it is given.`, 'Founders keep their rights always.', 'CNIC numbers, phones, addresses and receipt pictures are seen only by the admin.']],
      ['🐂 Qurbani', ['Bull shares only, 7 shares in one bull. Families can share one bull.', 'Pay in the app; the receipt says "Qurbani, Eid ul Adha". You can also save for it month by month.']],
      ['🎓 Education appeals', ['A student or the parents can ask the family for university or college fees. After the admin approves, everyone can see it and give. The money goes only to those fees.']],
      ['🤲 Personal fund after death', ['Every member names a nominee.', 'On death the personal fund is divided by Islamic inheritance. The app makes a draft; the admin checks it with a scholar and confirms.']],
      ['🧾 Paying', ['Send by JazzCash, Easypaisa or bank, then add the transaction ID and screenshot in the app. You get a receipt when the admin verifies it.']],
    ];
    return `<div data-notr${ur ? ' lang="ur"' : ''}><h2 style="margin-bottom:6px">${ur ? 'قواعد' : 'Rules'}</h2><p class="mute sm" style="margin-top:0">${ur ? 'فنڈ کے قواعد مختصر اور آسان الفاظ میں۔ رقم ہمیشہ موجودہ سیٹنگز کے مطابق ہوتی ہے۔' : 'The fund\'s rules in short, plain words. The amounts always follow the current settings.'}</p>
      ${S.map(([h, pts]) => `<div class="card rules"><h3>${esc(h)}</h3><ul>${pts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  };
  return api;
}
