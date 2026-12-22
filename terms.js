// v9.5: the fund's Terms & Conditions, written like a bank's account terms: defined terms, numbered clauses, version and
// effective date. Amounts come from the current settings. Officials' internal limits are not part of these terms.
export function installTerms(ctx) {
  const { L, VIEWS, esc, num, cfg, LANG } = ctx;
  const pc = v => Math.round((+v || 0) * 100) + '%';
  const T = () => {
    const c = cfg(), o = c.occasions || {}, fee = (c.txFee || {}).jazzcash ?? 35, y0 = L.startYear(c) || 2027, hf = L.fmtHelpFrom ? L.fmtHelpFrom(c) : String(y0 + 1);
    const en = [
      ['Definitions', [
        '"Fund" means the Family Welfare Fund. "App" means the Fund\'s mobile and web application.',
        '"Member" means a person registered in the Fund. "Account holder" means a Member with their own login.',
        '"Family" means a father, a mother and their children. Grandparents, married children and other relatives form families of their own. "Family tree" means the record of all families and how they are related.',
        '"Common Fund" means the shared money of the Fund. "Reserve" means the part of the Common Fund that is never spent. "Help Pool" means the part that may be used for assistance.',
        '"Personal Fund" means a Member\'s own savings in the Fund.',
        '"Chairman" means the head and Custodian of the Fund. "Officials" means the Chairman, the Trustees, the Advisors and the Verification Officers.',
        '"Qarz-e-Hasana" means an interest-free loan that must be repaid.']],
      ['Eligibility and membership', [
        `Any family member may be registered. The registration fee is Rs ${num(c.regFee)}, paid once.`,
        'Each Member\'s record holds their full name, father\'s name, mother\'s name, date of birth and CNIC or B-Form number. A record is saved only when these are complete.',
        'A Member under 18 is kept in their parents\' household. A separate account can be opened only after the Member turns 18 and the Chairman releases their record.',
        'An elder who can no longer manage their account may be added to a son\'s or daughter\'s account: the Chairman first releases the elder\'s account, the son or daughter then asks from their own account, and the Chairman approves.',
        `Founder offer: a Member who gives Rs ${num(c.founderFee)} a year to the Common Fund by ${L.trusteeWindow ? (() => { const t = L.trusteeWindow(c); if (!t) return '30 June 2027'; const d = new Date(t.to + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })() : '30 June 2027'} becomes a Trustee.`,
        `Advisor: a Member who gives Rs ${num(c.votingFee)} a year to the Common Fund is an Advisor. If the year\'s amount is not given within ${c.advisorGraceDays || 30} days after the year ends, the Advisor title ends; giving it again brings it back.`]],
      ['Contributions and fees', [
        `Monthly contribution: Rs ${num(c.monthlyStandard)} for earning Members, Rs ${num(c.monthlyReduced)} for students, housewives, the unemployed and Members under 18.`,
        `Contributions are due by the ${c.dueDay}th of each month. Unpaid dues reduce the assistance a Member can receive from the Common Fund until they are cleared in full.`,
        `A transaction fee (currently Rs ${num(fee)} for JazzCash, Easypaisa and bank transfers) is added on top of every payment and shown on the invoice. It is credited to the Transaction Fees head.`,
        'When the Fund pays out money, the transfer charge under the State Bank of Pakistan\'s rules is deducted from the amount paid. The receipt shows the gross amount, the charge and the net amount.',
        'A payment counts only after it is checked against the Fund\'s account. A receipt is issued for every checked payment.']],
      ['Allocation of funds', [
        `Of every monthly contribution, ${pc(c.commonPct)} goes to the Common Fund and ${pc(1 - c.commonPct)} to the Member\'s Personal Fund.`,
        'The registration fee and every donation go wholly to the Common Fund.',
        `At least ${pc(c.reservePct)} of the Common Fund is kept as the Reserve and is never spent.`,
        `Money not spent in a year is divided at the year end: ${pc(c.carryPct ?? 0.4)} is added to the next year\'s spending limit and ${pc(c.rolloverPct ?? 0.6)} goes to the Reserve.`,
        `${y0} is the year of collecting. During it the Common Fund gives assistance only at a death. Other assistance starts on ${hf}. Personal Funds may still be withdrawn for a medical emergency or a marriage.`]],
      ['Withdrawals and assistance', [
        'A Member may withdraw from their own Personal Fund for a serious medical emergency or a marriage.',
        'Assistance from the Common Fund is given only for the purposes and within the limits set by the Fund, and only after the case is verified and approved through the Fund\'s process.',
        `Assistance limits in the first year: marriage Rs ${num(o.marriage?.cap)}, medical Rs ${num(o.medical?.cap)}, death Rs ${num(o.death?.cap)}. Limits may rise each year.`,
        'Assistance from the Common Fund is a gift and is not repaid.',
        'When a need is larger than the assistance, a family fund-raising appeal may be opened for the rest, with a target and a closing date. It closes when the target is reached or the date passes, and every gift is recorded.',
        'Every request shows its status and the expected decision date to the Member. Officials\' remarks are not shown.']],
      ['Emergency provisions', [
        'At a death, or in a medical emergency where life is at risk, a case may be handled on a fast track with one verification and the Chairman\'s decision.',
        'At a death the Common Fund\'s death assistance may be paid at once.']],
      ['Use of family members\' accounts', [
        'For a medical emergency or a marriage, a share may be taken from the Personal Funds of close family members.',
        'For a parent, the Personal Funds of their own children may be used. The Personal Funds of grandchildren are never used.',
        'An adult child with their own account is asked in the App and must allow it before their Personal Fund is used. For a child under 18, the Chairman\'s approval is required.',
        `In an emergency a family member may object within ${c.emgObjHours ?? 24} hours. After an objection their Personal Fund is not used.`,
        `In a medical emergency where life is at risk, the Chairman may use the Personal Fund of a family member who objected, with a written reason and medical proof on the file, up to ${pc(c.overrideMaxPct ?? 0.5)} of that person\'s balance. The person is informed with the reason and a receipt.`]],
      ['Repayment (Qarz-e-Hasana)', [
        'Money taken from family members\' Personal Funds is a Qarz-e-Hasana owed by the person it was used for.',
        'It must be repaid. There is no deadline and part payments are allowed at any time, under Pay in the App.',
        'Each repayment is credited to the lender\'s Personal Fund with a receipt. The amount outstanding is shown on both records until it is cleared.']],
      ['Account transfers', [
        'A record, with its Personal Fund, receipts and history, moves with the person when accounts are linked, separated or handed over. Nothing is lost.',
        'Every transfer is made by the Chairman, is recorded, and can be reversed.']],
      ['Death and inheritance', [
        'Every Member names a nominee.',
        'A death is recorded by the Chairman with the death certificate and confirmed by two Trustees.',
        'Only the Personal Fund is inherited. It is divided by Shariah shares. The heirs are shown the share table and may object within 30 days. With no objection it is divided automatically: into the Personal Funds of heirs who are Members, and in cash to the others.',
        'Every heir receives the full receipt: the total, the number of heirs, each share and how it was paid. The Common Fund is not inherited.']],
      ['Custodianship and liability', [
        'The Chairman is the Custodian (Amanatdar) of all the Fund\'s money.',
        'If the Fund suffers any loss, the Chairman shall make it good from his own pocket.']],
      ['Privacy and data', [
        'Every Member can see the family tree: names, relations, parents\' names and membership dates. No Member can see another Member\'s balance or amounts.',
        'CNIC and B-Form numbers are seen only by the Member, the Chairman and the Verification Officers. Phone numbers and addresses are seen only by those who need them for their duty.',
        'Phone numbers of the Chairman, Trustees, Advisors and Verification Officers are shown to all Members for emergencies.']],
      ['Audit and statements', [
        'Each January two Trustees check and confirm the previous year\'s accounts in the App. The result is shown to all Members.',
        'Every Member has a yearly statement in the App.']],
      ['Disputes', [
        'No Member can leave the Fund, or be cut off from the family, over a personal grudge.',
        'A Member who disagrees with a decision may write an appeal in the App. It is answered on record.']],
      ['Amendments', [
        'These terms may be changed by the Chairman. Each change gets a new version number and effective date.',
        'Members are asked to read and accept the new version. Every payment and withdrawal records which version the Member agreed to.']],
    ];
    const ur = [
      ['تعریفات', [
        '"فنڈ" سے مراد فیملی ویلفیئر فنڈ ہے۔ "ایپ" سے مراد فنڈ کی موبائل اور ویب ایپلی کیشن ہے۔',
        '"رکن" وہ فرد ہے جو فنڈ میں رجسٹرڈ ہو۔ "اکاؤنٹ ہولڈر" وہ رکن ہے جس کا اپنا لاگ اِن ہو۔',
        '"خاندان" سے مراد باپ، ماں اور ان کے بچے ہیں۔ دادا دادی، شادی شدہ بچے اور دوسرے رشتہ دار اپنے الگ خاندان ہیں۔ "خاندانی شجرہ" سب خاندانوں اور ان کے رشتوں کا ریکارڈ ہے۔',
        '"مشترکہ فنڈ" فنڈ کی مشترکہ رقم ہے۔ "محفوظ ذخیرہ" مشترکہ فنڈ کا وہ حصہ ہے جو کبھی خرچ نہیں ہوتا۔ "امدادی پول" وہ حصہ ہے جو مدد میں استعمال ہو سکتا ہے۔',
        '"ذاتی فنڈ" رکن کی اپنی بچت ہے۔',
        '"چیئرمین" فنڈ کا سربراہ اور امانت دار ہے۔ "عہدیدار" سے مراد چیئرمین، ٹرسٹی، مشیر اور تصدیقی افسر ہیں۔',
        '"قرضِ حسنہ" بلا سود قرض ہے جو واپس کرنا لازم ہے۔']],
      ['اہلیت اور رکنیت', [
        `خاندان کا ہر فرد رجسٹر ہو سکتا ہے۔ رجسٹریشن فیس Rs ${num(c.regFee)} ہے، ایک بار۔`,
        'ہر رکن کے ریکارڈ میں پورا نام، والد کا نام، والدہ کا نام، تاریخِ پیدائش اور شناختی کارڈ یا ب فارم نمبر ہوتا ہے۔ یہ مکمل ہوں تو ہی ریکارڈ محفوظ ہوتا ہے۔',
        '18 سال سے کم عمر رکن والدین کے گھرانے میں رہتا ہے۔ 18 سال کا ہونے اور چیئرمین کے ریکارڈ ریلیز کرنے کے بعد ہی الگ اکاؤنٹ بن سکتا ہے۔',
        'جو بزرگ اپنا اکاؤنٹ نہ چلا سکیں، انہیں بیٹے یا بیٹی کے اکاؤنٹ میں شامل کیا جا سکتا ہے: پہلے چیئرمین بزرگ کا اکاؤنٹ ریلیز کرتا ہے، پھر بیٹا یا بیٹی اپنے اکاؤنٹ سے درخواست دیتے ہیں، اور چیئرمین منظور کرتا ہے۔',
        `بانی پیشکش: جو رکن 30 جون 2027 تک مشترکہ فنڈ میں سالانہ Rs ${num(c.founderFee)} دے، وہ ٹرسٹی بنتا ہے۔`,
        `مشیر: جو رکن مشترکہ فنڈ میں سالانہ Rs ${num(c.votingFee)} دے، وہ مشیر ہے۔ سال ختم ہونے کے ${c.advisorGraceDays || 30} دن کے اندر اس سال کی رقم نہ دی جائے تو مشیر کا عہدہ ختم ہو جاتا ہے؛ دوبارہ دینے پر عہدہ واپس مل جاتا ہے۔`]],
      ['ادائیگیاں اور فیس', [
        `ماہانہ ادائیگی: کمانے والے رکن Rs ${num(c.monthlyStandard)}، طالب علم، گھریلو خواتین، بے روزگار اور 18 سال سے کم Rs ${num(c.monthlyReduced)}۔`,
        `ادائیگی ہر مہینے کی ${c.dueDay} تاریخ تک واجب ہے۔ بقایا رہنے تک مشترکہ فنڈ سے ملنے والی مدد کم ہو جاتی ہے، جب تک پورا بقایا ادا نہ ہو۔`,
        `ہر ادائیگی پر ٹرانزیکشن فیس (اس وقت جاز کیش، ایزی پیسہ اور بینک کے لیے Rs ${num(fee)}) اوپر شامل ہوتی ہے اور انوائس میں لکھی ہوتی ہے۔ یہ "ٹرانزیکشن فیس" کی مد میں جاتی ہے۔`,
        'فنڈ جب رقم بھیجتا ہے تو اسٹیٹ بینک کے قواعد کے مطابق ٹرانسفر کا خرچ اسی رقم سے کٹتا ہے۔ رسید میں کل رقم، خرچ اور ملنے والی رقم لکھی ہوتی ہے۔',
        'ادائیگی فنڈ کے اکاؤنٹ سے جانچنے کے بعد ہی شمار ہوتی ہے۔ ہر جانچی گئی ادائیگی کی رسید ملتی ہے۔']],
      ['رقم کی تقسیم', [
        `ہر ماہانہ ادائیگی کا ${pc(c.commonPct)} مشترکہ فنڈ میں اور ${pc(1 - c.commonPct)} رکن کے ذاتی فنڈ میں جاتا ہے۔`,
        'رجسٹریشن فیس اور ہر عطیہ پورا مشترکہ فنڈ میں جاتا ہے۔',
        `مشترکہ فنڈ کا کم از کم ${pc(c.reservePct)} محفوظ ذخیرہ ہے جو کبھی خرچ نہیں ہوتا۔`,
        `سال میں جو رقم خرچ نہ ہو، سال کے آخر میں تقسیم ہوتی ہے: ${pc(c.carryPct ?? 0.4)} اگلے سال کی حد میں شامل، ${pc(c.rolloverPct ?? 0.6)} محفوظ ذخیرے میں۔`,
        `${y0} جمع کرنے کا سال ہے۔ اس سال مشترکہ فنڈ سے صرف وفات پر مدد ملتی ہے۔ باقی مدد ${hf} سے شروع ہوگی۔ طبی ایمرجنسی یا شادی کے لیے ذاتی فنڈ پھر بھی نکالا جا سکتا ہے۔`]],
      ['رقم نکالنا اور مدد', [
        'رکن سنگین طبی ایمرجنسی یا شادی کے لیے اپنے ذاتی فنڈ سے رقم نکال سکتا ہے۔',
        'مشترکہ فنڈ سے مدد صرف مقررہ مقاصد اور حدود میں، اور کیس کی تصدیق اور فنڈ کے طریقے سے منظوری کے بعد دی جاتی ہے۔',
        `پہلے سال کی حدیں: شادی Rs ${num(o.marriage?.cap)}، طبی Rs ${num(o.medical?.cap)}، وفات Rs ${num(o.death?.cap)}۔ حدیں ہر سال بڑھ سکتی ہیں۔`,
        'مشترکہ فنڈ سے ملنے والی مدد عطیہ ہے، واپس نہیں کی جاتی۔',
        'ضرورت مدد سے زیادہ ہو تو باقی رقم کے لیے خاندانی فنڈ ریزنگ کھل سکتی ہے، ہدف اور آخری تاریخ کے ساتھ۔ ہدف پورا ہونے یا تاریخ گزرنے پر بند، ہر عطیہ ریکارڈ میں۔',
        'ہر درخواست پر رکن کو اس کی صورتحال اور متوقع فیصلے کی تاریخ نظر آتی ہے۔ عہدیداروں کے ریمارکس نہیں دکھائے جاتے۔']],
      ['ہنگامی صورتحال', [
        'وفات پر، یا ایسی طبی ایمرجنسی میں جہاں جان کو خطرہ ہو، کیس ایک تصدیق اور چیئرمین کے فیصلے سے تیزی سے نمٹایا جا سکتا ہے۔',
        'وفات پر مشترکہ فنڈ سے وفات کی مدد فوراً دی جا سکتی ہے۔']],
      ['خاندان کے افراد کے اکاؤنٹ کا استعمال', [
        'طبی ایمرجنسی یا شادی میں قریبی خاندان کے ذاتی فنڈ سے حصہ لیا جا سکتا ہے۔',
        'والدین کے لیے ان کے اپنے بچوں کا ذاتی فنڈ استعمال ہو سکتا ہے۔ پوتے پوتیوں اور نواسے نواسیوں کا ذاتی فنڈ کبھی استعمال نہیں ہوتا۔',
        'اپنے اکاؤنٹ والے بالغ بچے سے ایپ میں پوچھا جاتا ہے؛ اس کی اجازت کے بعد ہی اس کا ذاتی فنڈ استعمال ہوتا ہے۔ 18 سال سے کم بچے کے لیے چیئرمین کی منظوری لازم ہے۔',
        `ایمرجنسی میں خاندان کا فرد ${c.emgObjHours ?? 24} گھنٹے کے اندر اعتراض کر سکتا ہے۔ اعتراض کے بعد اس کا ذاتی فنڈ استعمال نہیں ہوتا۔`,
        `ایسی طبی ایمرجنسی میں جہاں جان کو خطرہ ہو، چیئرمین فائل پر لکھی وجہ اور طبی ثبوت کے ساتھ اعتراض کرنے والے کا ذاتی فنڈ اس کے بیلنس کے ${pc(c.overrideMaxPct ?? 0.5)} تک استعمال کر سکتا ہے۔ اس فرد کو وجہ اور رسید کے ساتھ اطلاع دی جاتی ہے۔`]],
      ['واپسی (قرضِ حسنہ)', [
        'خاندان کے افراد کے ذاتی فنڈ سے لی گئی رقم اُس فرد پر قرضِ حسنہ ہے جس کے لیے استعمال ہوئی۔',
        'یہ واپس کرنا لازم ہے۔ کوئی آخری تاریخ نہیں، اور ایپ میں "ادائیگی" سے کسی بھی وقت تھوڑا تھوڑا ادا کیا جا سکتا ہے۔',
        'ہر واپسی رسید کے ساتھ قرض دینے والے کے ذاتی فنڈ میں جاتی ہے۔ باقی رقم دونوں کے ریکارڈ پر ادا ہونے تک لکھی رہتی ہے۔']],
      ['اکاؤنٹ کی منتقلی', [
        'اکاؤنٹ جوڑنے، الگ کرنے یا سپرد کرنے پر ریکارڈ، ذاتی فنڈ، رسیدیں اور تاریخ اسی فرد کے ساتھ جاتی ہیں۔ کچھ ضائع نہیں ہوتا۔',
        'ہر منتقلی چیئرمین کرتا ہے، ریکارڈ میں آتی ہے اور واپس کی جا سکتی ہے۔']],
      ['وفات اور وراثت', [
        'ہر رکن ایک نامزد (nominee) چنتا ہے۔',
        'چیئرمین ڈیتھ سرٹیفکیٹ کے ساتھ وفات درج کرتا ہے اور دو ٹرسٹی اس کی تصدیق کرتے ہیں۔',
        'صرف ذاتی فنڈ وراثت میں جاتا ہے اور شرعی حصوں کے مطابق تقسیم ہوتا ہے۔ ورثاء کو حصوں کا جدول دکھایا جاتا ہے اور وہ 30 دن میں اعتراض کر سکتے ہیں۔ اعتراض نہ ہو تو خود بخود تقسیم: رکن ورثاء کے ذاتی فنڈ میں، دوسروں کو نقد۔',
        'ہر وارث کو پوری رسید ملتی ہے: کل رقم، ورثاء کی تعداد، ہر حصہ اور ادائیگی کا طریقہ۔ مشترکہ فنڈ وراثت میں نہیں جاتا۔']],
      ['امانت داری اور ذمہ داری', [
        'چیئرمین فنڈ کی ساری رقم کا امانت دار (کسٹوڈین) ہے۔',
        'فنڈ کو کسی بھی طرح کا نقصان ہو تو چیئرمین اسے اپنی جیب سے پورا کرے گا۔']],
      ['رازداری اور ڈیٹا', [
        'ہر رکن خاندانی شجرہ دیکھ سکتا ہے: نام، رشتے، والدین کے نام اور رکنیت کی تاریخ۔ کوئی رکن کسی دوسرے کا بیلنس یا رقم نہیں دیکھ سکتا۔',
        'شناختی کارڈ اور ب فارم نمبر صرف خود رکن، چیئرمین اور تصدیقی افسر دیکھتے ہیں۔ فون نمبر اور پتہ صرف انہیں نظر آتا ہے جنہیں اپنی ذمہ داری کے لیے ضرورت ہو۔',
        'ایمرجنسی کے لیے چیئرمین، ٹرسٹیز، مشیروں اور تصدیقی افسروں کے فون نمبر سب ارکان کو دکھائے جاتے ہیں۔']],
      ['آڈٹ اور اسٹیٹمنٹ', [
        'ہر جنوری میں دو ٹرسٹی پچھلے سال کا حساب ایپ میں جانچ کر تصدیق کرتے ہیں۔ نتیجہ سب ارکان کو دکھایا جاتا ہے۔',
        'ہر رکن کا سالانہ اسٹیٹمنٹ ایپ میں موجود ہوتا ہے۔']],
      ['تنازعات', [
        'کوئی رکن ذاتی رنجش کی بنیاد پر فنڈ نہیں چھوڑ سکتا اور نہ خاندان سے کٹ سکتا ہے۔',
        'جو رکن کسی فیصلے سے اختلاف کرے، وہ ایپ میں اپیل لکھ سکتا ہے۔ اس کا جواب ریکارڈ پر دیا جاتا ہے۔']],
      ['ترامیم', [
        'چیئرمین ان شرائط میں تبدیلی کر سکتا ہے۔ ہر تبدیلی کا نیا ورژن نمبر اور نفاذ کی تاریخ ہوتی ہے۔',
        'ارکان سے نیا ورژن پڑھ کر قبول کرنے کو کہا جاتا ہے۔ ہر ادائیگی اور ہر رقم نکالنے پر لکھا جاتا ہے کہ رکن نے کون سا ورژن قبول کیا۔']],
    ];
    return LANG === 'ur' ? ur : en;
  };
  const ver = () => Math.max(1, +cfg().dastoorVersion || 1);
  const body = () => { const ur = LANG === 'ur';
    return `<div data-notr${ur ? ' lang="ur"' : ''} class="terms"><h2 style="margin-bottom:4px">${ur ? 'شرائط و ضوابط' : 'Terms and Conditions'}</h2>
      <p class="sm keep" style="margin:0 0 12px"><b>${ur ? 'ورژن' : 'Version'} ${ver()}</b> · ${ur ? 'نافذ از' : 'Effective from'} ${esc(cfg().dastoorAt || L.helpFrom?.(cfg())?.slice(0, 4) + '-01-01' || '2027-01-01')}</p>
      ${T().map(([h, pts], i) => `<div class="card rules"><h3>${i + 1}. ${esc(h)}</h3><ol class="rl">${pts.map((x, j) => `<li><span class="rn">${i + 1}.${j + 1}</span> ${esc(x)}</li>`).join('')}</ol></div>`).join('')}</div>`; };
  VIEWS.terms = body;
  return { termsHtml: body };
}
