export type Lang = 'ur' | 'roman';

export interface Dictionary {
  dir: 'rtl' | 'ltr';
  brand: {
    name: string;
    short: string;
    subtitle: string;
  };
  nav: {
    promotions: string;
    hub: string;
    challenge: string;
    topDrivers: string;
    offices: string;
    admin: string;
    langToggleFull: string;
    langToggleShort: string;
    darkMode: string;
    lightMode: string;
  };
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    ctaRegister: string;
    ctaWhatsApp: string;
    ctaGift: string;
    showcaseCaption: string;
    showcaseSub: string;
    promos: {
      title: string;
      desc: string;
      metric: string;
    }[];
  };
  trust: {
    sealTitle: string;
    heading: string;
    subheading: string;
    pillars: {
      title: string;
      desc: string;
    }[];
    testimonialsTitle: string;
    testimonials: {
      name: string;
      vehicle: string;
      area: string;
      quote: string;
    }[];
    trackerTitle: string;
    trackerSubtitle: string;
    trackerPlaceholder: string;
    trackerBtn: string;
    trackerChecking: string;
    trackerNotFound: string;
    trackerLabels: {
      driver: string;
      vehicle: string;
      city: string;
      license: string;
      status: string;
    };
  };
  hub: {
    sectionTitle: string;
    sectionSubtitle: string;
    regCard: {
      kicker: string;
      title: string;
      subtitle: string;
      fullName: string;
      fullNamePlaceholder: string;
      whatsapp: string;
      whatsappPlaceholder: string;
      vehicleLabel: string;
      vehicles: { id: 'Bike' | 'Rickshaw' | 'Car'; label: string }[];
      licenseRuleRequired: string;
      licenseRuleExempt: string;
      licenseTypeLabel: string;
      licenseTypes: { id: 'Permanent' | 'Learner'; label: string }[];
      cnicFile: string;
      vehicleDocsFile: string;
      licenseFile: string;
      fileSelected: string;
      city: string;
      cityPlaceholder: string;
      notes: string;
      notesPlaceholder: string;
      submit: string;
      submitting: string;
      successTitle: string;
      successSub: string;
      whatsappConfirmBtn: string;
      registerAnother: string;
    };
    unblockCard: {
      kicker: string;
      title: string;
      subtitle: string;
      reasonLabel: string;
      reasons: {
        id: 'low_rating' | 'balance_hold' | 'doc_expiry' | 'duplicate_id' | 'selfie_blur';
        label: string;
        checklist: string[];
      }[];
      checklistTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      phoneLabel: string;
      phonePlaceholder: string;
      detailsLabel: string;
      detailsPlaceholder: string;
      submit: string;
      submitting: string;
      successTitle: string;
      whatsappAppealBtn: string;
      newAppealBtn: string;
    };
    topupCard: {
      kicker: string;
      title: string;
      subtitle: string;
      explanation: string;
      cnicWarning: string;
      officesNotice: string;
      toggleBookingBtn: string;
      closeBookingBtn: string;
      nameLabel: string;
      phoneLabel: string;
      officeLabel: string;
      offices: string[];
      issueLabel: string;
      issuePlaceholder: string;
      submit: string;
      submitting: string;
      successTitle: string;
      whatsappBtn: string;
    };
  };
  challenge: {
    kicker: string;
    title: string;
    subtitle: string;
    highlights: string[];
    liveFeedTitle: string;
    ridesUnit: string;
    enrollTitle: string;
    nameLabel: string;
    phoneLabel: string;
    vehicleLabel: string;
    weeklyRidesLabel: string;
    submit: string;
    submitting: string;
    successTitle: string;
    whatsappBtn: string;
  };
  topDrivers: {
    kicker: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    noResults: string;
    rankCol: string;
    driverCol: string;
    vehicleCol: string;
    ridesCol: string;
    ratingCol: string;
    levelCol: string;
    levels: Record<'Legend' | 'Platinum' | 'Gold' | 'Silver' | 'Bronze', string>;
  };
  faq: {
    kicker: string;
    title: string;
    subtitle: string;
    categories: { id: 'all' | 'registration' | 'unblock' | 'topup'; label: string }[];
    items: {
      category: 'registration' | 'unblock' | 'topup';
      q: string;
      a: string;
    }[];
    ctaText: string;
    ctaBtn: string;
  };
  offices: {
    kicker: string;
    title: string;
    subtitle: string;
    timingsLabel: string;
    gpsLabel: string;
    mapsBtn: string;
    callBtn: string;
    whatsappBtn: string;
    qrBtn: string;
    qrModalTitle: string;
    qrModes: {
      registration: string;
      maps: string;
      whatsapp: string;
    };
    qrInstruction: string;
    copyLinkBtn: string;
    linkCopied: string;
    closeBtn: string;
    list: {
      id: string;
      name: string;
      area: string;
      address: string;
      landmark: string;
      timings: string;
      gps: string;
      phone: string;
      mapsUrl: string;
    }[];
  };
  bubble: {
    launcherLabel: string;
    headerTitle: string;
    headerSub: string;
    welcomeMsg: string;
    topics: {
      id: 'registration' | 'unblock' | 'topup';
      label: string;
      answer: string;
    }[];
    trackerPrompt: string;
    trackerPlaceholder: string;
    trackerBtn: string;
    noteLabel: string;
    notePlaceholder: string;
    whatsappCta: string;
  };
  footer: {
    tagline: string;
    rights: string;
    quickLinks: string;
    supportHours: string;
  };
  errors: {
    requiredFields: string;
    invalidPhone: string;
    submitFailed: string;
  };
  liveActivity: {
    verifiedBadge: string;
    timeAgo: string[];
    actions: {
      registration_completed: string;
      unblock_submitted: string;
      id_unblocked: string;
      topup_resolved: string;
      challenge_joined: string;
    };
  };
  social: {
    kicker: string;
    title: string;
    subtitle: string;
    tiktokLabel: string;
    facebookLabel: string;
    openTiktokBtn: string;
    openFacebookBtn: string;
    previewBadge: string;
    popupTitle: string;
    popupSubtitle: string;
    popupHint: string;
    popupFollowBoth: string;
    popupCopyHandle: string;
    popupHandleCopied: string;
    popupCloseBtn: string;
  };
  vipFastTrack: {
    kicker: string;
    headline: string;
    urgencyLine: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    vehicleLabel: string;
    vehicles: { id: 'Bike' | 'Rickshaw' | 'Car'; label: string }[];
    serviceLabel: string;
    services: { id: 'new_id' | 'id_unblock' | 'topup_setup'; label: string }[];
    submitBtn: string;
    perksLine: string;
    errorName: string;
    errorPhone: string;
    successTitle: string;
    successSub: string;
    tokenLabel: string;
    whatsappOpenBtn: string;
    bookAnotherBtn: string;
  };
}

export const DICTIONARY: Record<Lang, Dictionary> = {
  ur: {
    dir: 'rtl',
    brand: {
      name: 'inDrive AsaanHub',
      short: 'IAH',
      subtitle: 'ڈرائیور پارٹنر اور رجسٹریشن پورٹل',
    },
    nav: {
      promotions: 'آفرز',
      hub: 'ٹاپ اپ سپورٹ',
      challenge: '100 رائیڈز گفٹ',
      topDrivers: 'ٹاپ ڈرائیورز',
      offices: 'لاہور دفاتر',
      admin: 'ایڈمن',
      langToggleFull: 'اردو | Roman Urdu',
      langToggleShort: 'اردو | Roman',
      darkMode: 'ڈارک',
      lightMode: 'لائٹ',
    },
    hero: {
      badge: 'لاہور آفیشل ڈرائیور سپورٹ ہب',
      headline: 'اپنی سواری چلاؤ، اپنا ریٹ خود بناؤ',
      subheadline:
        'بائیک، رکشہ یا کار — صرف چند منٹ میں تصدیق شدہ رجسٹریشن، بند آئی ڈی کی بحالی، اور بینک ٹاپ اپ سیٹ اپ لاہور کے دونوں دفاتر میں۔',
      ctaRegister: 'ابھی رجسٹر کریں',
      ctaWhatsApp: 'واٹس ایپ پر رابطہ کریں',
      ctaGift: '100 رائیڈز گفٹ',
      showcaseCaption: 'تصدیق شدہ پارٹنر نیٹ ورک',
      showcaseSub: 'بائیک · رکشہ · کار | لاہور',
      promos: [
        {
          title: '0% سٹارٹر فیس ونڈو',
          desc: 'نئے پارٹنرز کے لیے ابتدائی رائیڈز پر زیرو سروس کمیشن کی خصوصی سہولت۔',
          metric: '0% فیس',
        },
        {
          title: 'لرنر لائسنس قابلِ قبول',
          desc: 'بائیک اور کار کے لیے مستقل یا لرنر لائسنس دونوں قبول ہیں؛ رکشہ بغیر لائسنس۔',
          metric: 'لرنر OK',
        },
        {
          title: '100 رائیڈز = آفس گفٹ',
          desc: '2 ہفتے میں 100 رائیڈز مکمل کریں اور آفس آ کر خصوصی گفٹ اور آئی ڈی پروموشن لیں۔',
          metric: '14 دن ٹارگٹ',
        },
      ],
    },
    trust: {
      sealTitle: 'مکمل ڈرائیور اعتماد اور تصدیق',
      heading: 'ڈرائیور بھائی ہم پر اعتماد کیوں کرتے ہیں؟',
      subheading:
        'آپ کا شناختی کارڈ اور دستاویزات انکرپٹڈ والٹ میں محفوظ رہتے ہیں۔ کوئی ایڈوانس فیس نہیں، اور لاہور میں 2 حقیقی دفاتر موجود ہیں۔',
      pillars: [
        {
          title: 'انکرپٹڈ شناختی والٹ',
          desc: 'تمام شناختی کارڈ اور گاڑی کے کاغذات AES-256 محفوظ سسٹم میں رکھے جاتے ہیں، عوامی لسٹ میں نمبر شو نہیں ہوتا۔',
        },
        {
          title: 'کوئی ایڈوانس فیس نہیں',
          desc: 'رجسٹریشن اور آئی ڈی چیک اپ بالکل مفت رہنمائی کے ساتھ، بغیر کسی پوشیدہ کٹوتی کے۔',
        },
        {
          title: 'لاہور میں 2 فزیکل دفاتر',
          desc: 'داروغہ والا ہب اور ٹھوکر / جوہر ٹاؤن آفس میں آمنے سامنے مکمل مدد اور ٹریننگ۔',
        },
      ],
      testimonialsTitle: 'لاہور کے پارٹنر ڈرائیورز کے تاثرات',
      testimonials: [
        {
          name: 'محمد بلال',
          vehicle: 'بائیک پارٹنر',
          area: 'داروغہ والا، لاہور',
          quote: 'میرا لرنر لائسنس تھا اور صرف 1 گھنٹے میں آئی ڈی ایکٹو ہو گئی، اب روزانہ اچھی کمائی ہو رہی ہے۔',
        },
        {
          name: 'عمران خان',
          vehicle: 'کار پارٹنر',
          area: 'جوہر ٹاؤن، لاہور',
          quote: 'میرا ٹاپ اپ بار بار فیل ہو رہا تھا، آفس جا کر بینک اکاؤنٹ کھلوایا اور پورا طریقہ سیکھ لیا۔',
        },
        {
          name: 'شاہد محمود',
          vehicle: 'رکشہ پارٹنر',
          area: 'شالامار، لاہور',
          quote: 'رکشہ کے لیے لائسنس کی شرط نہیں تھی، اور 100 رائیڈز ٹارگٹ پورا کر کے آفس سے گفٹ بھی ملا۔',
        },
      ],
      trackerTitle: 'لائیو ٹریکنگ آئی ڈی چیکر',
      trackerSubtitle:
        'اپنا کوڈ (جیسے REG-1042) درج کریں اور فوری اسٹیٹس دیکھیں — آپ کا فون نمبر مکمل خفیہ رہتا ہے۔',
      trackerPlaceholder: 'مثلاً REG-1001 یا UNB-1001',
      trackerBtn: 'اسٹیٹس چیک کریں',
      trackerChecking: 'چیک ہو رہا ہے...',
      trackerNotFound: 'یہ ٹریکنگ آئی ڈی سسٹم میں نہیں ملی۔ کوڈ دوبارہ چیک کریں۔',
      trackerLabels: {
        driver: 'ڈرائیور',
        vehicle: 'سواری',
        city: 'شہر',
        license: 'لائسنس',
        status: 'اسٹیٹس',
      },
    },
    hub: {
      sectionTitle: 'بینک ٹاپ اپ اور آفس سپورٹ',
      sectionSubtitle: 'اگر آپ کا ایزی پیسہ، جاز کیش یا کارڈ سے ٹاپ اپ فیل ہو رہا ہے تو آفس وزٹ بُک کریں۔',
      regCard: {
        kicker: '01. نئی ڈرائیور رجسٹریشن',
        title: 'فوری آن لائن رجسٹریشن فارم',
        subtitle: 'سب سے پہلے اپنا نام اور واٹس ایپ نمبر درج کریں تاکہ ٹیم فوری رابطہ کر سکے۔',
        fullName: 'مکمل نام',
        fullNamePlaceholder: 'اپنا پورا نام لکھیں',
        whatsapp: 'واٹس ایپ نمبر',
        whatsappPlaceholder: '03001234567',
        vehicleLabel: 'آپ نے کون سی سواری رجسٹر کروانی ہے؟',
        vehicles: [
          { id: 'Bike', label: 'بائیک' },
          { id: 'Rickshaw', label: 'رکشہ' },
          { id: 'Car', label: 'کار' },
        ],
        licenseRuleRequired:
          'بائیک اور کار کے لیے ڈرائیونگ لائسنس ضروری ہے (مستقل یا لرنر دونوں قابلِ قبول ہیں)۔',
        licenseRuleExempt: 'خوشخبری: رکشہ رجسٹریشن کے لیے ڈرائیونگ لائسنس ضروری نہیں ہے۔',
        licenseTypeLabel: 'لائسنس کی قسم منتخب کریں',
        licenseTypes: [
          { id: 'Permanent', label: 'مستقل لائسنس (Permanent)' },
          { id: 'Learner', label: 'لرنر لائسنس (Learner OK)' },
        ],
        cnicFile: 'شناختی کارڈ (CNIC) تصویر منسلک کریں',
        vehicleDocsFile: 'گاڑی کے کاغذات / کاپی منسلک کریں',
        licenseFile: 'ڈرائیونگ لائسنس (مستقل / لرنر) تصویر',
        fileSelected: 'فائل منسلک:',
        city: 'شہر / علاقہ',
        cityPlaceholder: 'لاہور',
        notes: 'اضافی نوٹ (اختیاری)',
        notesPlaceholder: 'ماڈل سال یا کوئی خاص بات لکھیں...',
        submit: 'رجسٹریشن جمع کروائیں',
        submitting: 'محفوظ ہو رہا ہے...',
        successTitle: 'رجسٹریشن موصول ہو گئی!',
        successSub: 'اپنا ٹریکنگ کوڈ محفوظ رکھیں اور واٹس ایپ پر تصدیق بھیجیں:',
        whatsappConfirmBtn: 'واٹس ایپ پر تفصیلات بھیجیں',
        registerAnother: 'نیا فارم بھریں',
      },
      unblockCard: {
        kicker: '02. بند / بلاک آئی ڈی ٹول',
        title: 'آئی ڈی ان بلاک ڈائگناسٹک اور اپیل',
        subtitle: 'اپنی آئی ڈی بلاک ہونے کی وجہ منتخب کریں، فوری حل دیکھیں اور اپیل درج کریں۔',
        reasonLabel: 'آئی ڈی بلاک ہونے کی وجہ منتخب کریں',
        reasons: [
          {
            id: 'low_rating',
            label: 'کم ریٹنگ یا کینسلیشن',
            checklist: [
              'آخری 20 رائیڈز کی کینسلیشن ہسٹری چیک کریں۔',
              'آفس وزٹ پر ریفریش ٹریننگ کے ساتھ اپیل فارم جمع کروائیں۔',
              '100 رائیڈز ٹارگٹ میں شامل ہو کر ریٹنگ دوبارہ بحال کریں۔',
            ],
          },
          {
            id: 'balance_hold',
            label: 'بیلنس / کمیشن ہولڈ',
            checklist: [
              'سروس فیس بقایا یا ٹاپ اپ فیل ہونے کی تصدیق کریں۔',
              'اصلی شناختی کارڈ کے ساتھ ٹاپ اپ کاؤنٹر سے اکاؤنٹ ویریفائی کروائیں۔',
              'بینک ایپ سے فوری کلیئرنس رسیپٹ اپلوڈ کریں۔',
            ],
          },
          {
            id: 'doc_expiry',
            label: 'شناختی کارڈ یا لائسنس زائد المیعاد',
            checklist: [
              'تجديد شدہ شناختی کارڈ یا نیا لرنر/مستقل لائسنس تیار رکھیں۔',
              'دستاویزات کی واضح اور روشنی والی تصویر اپلوڈ کریں۔',
              'ڈیش بورڈ سے 24 گھنٹے میں دستاویزات اپڈیٹ کروائیں۔',
            ],
          },
          {
            id: 'duplicate_id',
            label: 'ڈبل اکاؤنٹ / سم نمبر مسئلہ',
            checklist: [
              'پرانے نمبر اور موجودہ واٹس ایپ نمبر کی تفصیل لکھیں۔',
              'اصلی شناختی کارڈ کے ساتھ لاہور آفس میں بائیومیٹرک تصدیق کروائیں۔',
              'ایک فعال نمبر پر اکاؤنٹ مرج ریکویسٹ بھیجیں۔',
            ],
          },
          {
            id: 'selfie_blur',
            label: 'سیلفی یا شناختی کارڈ بلر ایرر',
            checklist: [
              'صاف روشنی میں عینک اور ٹوپی کے بغیر نئی سیلفی لیں۔',
              'شناختی کارڈ کے چاروں کونے واضح نظر آنے چاہئیں۔',
              'ٹیم سے فوری مینول ریویو کا لنک حاصل کریں۔',
            ],
          },
        ],
        checklistTitle: 'فوری ڈائگناسٹک چیک لسٹ',
        nameLabel: 'آپ کا نام',
        namePlaceholder: 'نام درج کریں',
        phoneLabel: 'بلاک آئی ڈی والا فون نمبر',
        phonePlaceholder: '03001234567',
        detailsLabel: 'ایپ میں کیا ایرر آ رہا ہے؟',
        detailsPlaceholder: 'بلاک میسج یا تاریخ لکھیں...',
        submit: 'ان بلاک ریکویسٹ بنائیں',
        submitting: 'اپیل تیار ہو رہی ہے...',
        successTitle: 'ان بلاک ٹکٹ جاری ہو گیا!',
        whatsappAppealBtn: 'واٹس ایپ پر ان بلاک اپیل بھیجیں',
        newAppealBtn: 'نئی اپیل درج کریں',
      },
      topupCard: {
        kicker: 'ٹاپ اپ اور بینک اکاؤنٹ سپورٹ',
        title: 'ٹاپ اپ نہیں ہو رہا؟ ہم آپ کا بینک اکاؤنٹ بنوا کر پورا طریقہ سکھائیں گے',
        subtitle:
          'اگر ایزی پیسہ، جاز کیش یا کارڈ سے ٹاپ اپ فیل ہو رہا ہے تو پریشان نہ ہوں — ہماری ٹیم آپ کا نیا بینک اکاؤنٹ کھلوا کر اسٹیپ بائی اسٹیپ ٹاپ اپ کرنا سکھائے گی۔',
        explanation:
          'ٹاپ اپ مسئلہ حل کروانے کے لیے آپ کے پاس اپنا اصلی شناختی کارڈ (Original CNIC) ہونا لازمی ہے اور لاہور کے ہمارے 2 میں سے کسی ایک آفس تشریف لانا ضروری ہے۔',
        cnicWarning: 'لازمی شرط: اصلی شناختی کارڈ (Original CNIC) ہمراہ لائیں',
        officesNotice: 'لاہور میں 2 دفاتر: داروغہ والا ہب یا ٹھوکر / جوہر ٹاؤن',
        toggleBookingBtn: 'میرا ٹاپ اپ مسئلہ حل کریں',
        closeBookingBtn: 'فارم بند کریں',
        nameLabel: 'پورا نام',
        phoneLabel: 'واٹس ایپ / موبائل نمبر',
        officeLabel: 'کون سے آفس آئیں گے؟',
        offices: ['داروغہ والا ہب (لاہور)', 'ٹھوکر / جوہر ٹاؤن آفس (لاہور)'],
        issueLabel: 'ٹاپ اپ میں کیا مسئلہ آ رہا ہے؟',
        issuePlaceholder: 'مثلاً کارڈ ڈیکلائن یا بینک اکاؤنٹ بنوانا ہے...',
        submit: 'آفس وزٹ بُک کریں',
        submitting: 'بُکنگ ہو رہی ہے...',
        successTitle: 'ٹاپ اپ سپورٹ ٹوکن جاری!',
        whatsappBtn: 'آفس وزٹ واٹس ایپ پر کنفرم کریں',
      },
    },
    challenge: {
      kicker: 'ریفریش اکاؤنٹ ٹارگٹ سسٹم',
      title: '2 ہفتے میں 100 رائیڈز چیلنج — آفس گفٹ اور آئی ڈی پروموشن',
      subtitle:
        'ہماری ٹیم ڈرائیورز کے تجربے کو بہتر بنانے کے لیے خصوصی ریفریش اکاؤنٹ پروگرام چلا رہی ہے۔ 14 دن میں 100 رائیڈز مکمل کریں اور آفس آ کر انعام حاصل کریں۔',
      highlights: [
        '2 ہفتے (14 دن) میں 100 مکمل رائیڈز کا آسان ٹارگٹ',
        'ٹارگٹ پورا کرنے پر آفس میں خصوصی گفٹ اور ڈرائیور شیلڈ',
        'آئی ڈی کی ترجیحی پروموشن اور تمام مسائل کا 1-آن-1 حل',
      ],
      liveFeedTitle: 'چیلنج میں شامل فعال ڈرائیورز',
      ridesUnit: 'رائیڈز',
      enrollTitle: 'ریفریش اکاؤنٹ میں شامل ہوں',
      nameLabel: 'ڈرائیور کا نام',
      phoneLabel: 'واٹس ایپ نمبر',
      vehicleLabel: 'سواری',
      weeklyRidesLabel: 'ہفتہ وار اوسط رائیڈز',
      submit: 'چیلنج جوائن کریں',
      submitting: 'اندراج ہو رہا ہے...',
      successTitle: 'آپ 100 رائیڈز چیلنج میں شامل ہو گئے!',
      whatsappBtn: 'واٹس ایپ پر چیلنج پاس لیں',
    },
    topDrivers: {
      kicker: 'لیول سسٹم اور نمایاں پارٹنرز',
      title: 'ٹاپ 10 ڈرائیورز لیڈربورڈ',
      subtitle:
        'ہر ڈرائیور لسٹ میں اپنا نام اور لیول تلاش کر سکتا ہے۔ ٹاپ 3 کپتانوں کے لیے خصوصی پرو فریم اعزاز۔',
      searchPlaceholder: 'اپنا نام یا شہر تلاش کریں...',
      noResults: 'اس نام سے کوئی ڈرائیور نہیں ملا۔',
      rankCol: 'درجہ',
      driverCol: 'ڈرائیور',
      vehicleCol: 'سواری',
      ridesCol: 'رائیڈز',
      ratingCol: 'ریٹنگ',
      levelCol: 'لیول',
      levels: {
        Legend: 'لیجنڈ',
        Platinum: 'پلاٹینم',
        Gold: 'گولڈ',
        Silver: 'سلور',
        Bronze: 'برونز',
      },
    },
    faq: {
      kicker: 'اکثر پوچھے جانے والے سوالات',
      title: 'ڈرائیور سپورٹ رہنمائی (FAQ)',
      subtitle: 'رجسٹریشن، لرنر لائسنس، بند آئی ڈی اور ٹاپ اپ بینک اکاؤنٹ سے متعلق تمام جوابات۔',
      categories: [
        { id: 'all', label: 'سب سوالات' },
        { id: 'registration', label: 'رجسٹریشن' },
        { id: 'unblock', label: 'آئی ڈی ان بلاک' },
        { id: 'topup', label: 'ٹاپ اپ' },
      ],
      items: [
        {
          category: 'registration',
          q: 'کیا بائیک یا کار کے لیے لرنر لائسنس پر رجسٹریشن ہو جاتی ہے؟',
          a: 'جی ہاں! بائیک اور کار کے لیے مستقل (Permanent) اور لرنر (Learner) دونوں لائسنس قابلِ قبول ہیں۔',
        },
        {
          category: 'registration',
          q: 'کیا رکشہ رجسٹریشن کے لیے ڈرائیونگ لائسنس ضروری ہے؟',
          a: 'نہیں، رکشہ رجسٹریشن کے لیے ڈرائیونگ لائسنس کی شرط نہیں ہے۔ صرف شناختی کارڈ اور رکشہ کے کاغذات درکار ہیں۔',
        },
        {
          category: 'unblock',
          q: 'اگر آئی ڈی کم ریٹنگ یا سیلفی ایرر سے بلاک ہو جائے تو کتنے وقت میں کھلتی ہے؟',
          a: 'ان بلاک ٹول میں وجہ درج کر کے ٹکٹ بنائیں اور واٹس ایپ پر بھیجیں، عام طور پر 24 سے 48 گھنٹے میں ریویو مکمل ہو جاتا ہے۔',
        },
        {
          category: 'unblock',
          q: 'ڈبل اکاؤنٹ یا پرانے نمبر کا مسئلہ کیسے حل ہوگا؟',
          a: 'اپنا پرانا اور نیا نمبر اپیل فارم میں لکھیں اور اصلی شناختی کارڈ لے کر لاہور کے کسی بھی آفس تشریف لائیں۔',
        },
        {
          category: 'topup',
          q: 'میرا ٹاپ اپ بار بار فیل ہو رہا ہے، آفس میں کیا سہولت ملے گی؟',
          a: 'ہماری ٹیم آپ کا نیا بینک اکاؤنٹ کھلوا کر آپ کو ٹاپ اپ کرنے کا مکمل طریقہ سکھاتی ہے۔ اصلی شناختی کارڈ ساتھ لانا لازمی ہے۔',
        },
        {
          category: 'registration',
          q: '2 ہفتے میں 100 رائیڈز مکمل کرنے پر کیا ملتا ہے؟',
          a: '100 رائیڈز مکمل کرنے پر آفس کی طرف سے خصوصی گفٹ، آئی ڈی پروموشن ترجیح، اور تمام مسائل کا 1-آن-1 حل ملتا ہے۔',
        },
      ],
      ctaText: 'مزید کوئی سوال ہے؟ ہماری لاہور ٹیم سے براہِ راست بات کریں۔',
      ctaBtn: 'واٹس ایپ سپورٹ کھولیں',
    },
    offices: {
      kicker: 'لاہور میں 2 فزیکل دفاتر',
      title: 'ہمارے دفاتر کا پتہ اور لوکیشن',
      subtitle: 'رجسٹریشن ویریفیکیشن، بینک ٹاپ اپ سیٹ اپ اور 100 رائیڈز گفٹ کے لیے تشریف لائیں۔',
      timingsLabel: 'اوقاتِ کار',
      gpsLabel: 'جی پی ایس',
      mapsBtn: 'گوگل میپس کھولیں',
      callBtn: 'کال کریں',
      whatsappBtn: 'آفس واٹس ایپ',
      qrBtn: 'کیو آر کوڈ / رجسٹریشن فارم',
      qrModalTitle: 'آفس کیو آر کوڈ اور فوری رجسٹریشن لنک',
      qrModes: {
        registration: 'آن لائن رجسٹریشن فارم',
        maps: 'گوگل میپس لوکیشن',
        whatsapp: 'واٹس ایپ مینیجر چیت',
      },
      qrInstruction: 'اس کیو آر کوڈ کو اپنے فون کیمرے سے اسکین کریں یا لنک کاپی کریں۔',
      copyLinkBtn: 'لنک کاپی کریں',
      linkCopied: 'لنک کاپی ہو گیا!',
      closeBtn: 'بند کریں',
      list: [
        {
          id: 'daroghawala',
          name: 'داروغہ والا ہب (مشرقی لاہور)',
          area: 'داروغہ والا چوک، جی ٹی روڈ',
          address: 'شاپ 14، المکہ پلازہ، مین جی ٹی روڈ داروغہ والا چوک، لاہور',
          landmark: 'میٹرو اورنج لائن سلامت پورہ اسٹیشن کے قریب',
          timings: 'پیر تا ہفتہ · صبح 10:00 تا شام 7:00',
          gps: '31.5916, 74.4052',
          phone: '+923001234567',
          mapsUrl: 'https://maps.google.com/?q=31.5916,74.4052',
        },
        {
          id: 'thokar',
          name: 'ٹھوکر / جوہر ٹاؤن ہب (جنوبی لاہور)',
          area: 'ٹھوکر نیاز بیگ / جوہر ٹاؤن',
          address: 'آفس 203، سیکنڈ فلور، المدینہ آرکیڈ، کینال بنک روڈ ٹھوکر، لاہور',
          landmark: 'ٹھوکر فلائی اوور اور ای ایم ای سوسائٹی کے قریب',
          timings: 'پیر تا ہفتہ · صبح 10:00 تا شام 7:00',
          gps: '31.4815, 74.2818',
          phone: '+923001234567',
          mapsUrl: 'https://maps.google.com/?q=31.4815,74.2818',
        },
      ],
    },
    bubble: {
      launcherLabel: 'فوری مدد',
      headerTitle: 'inDrive AsaanHub سپورٹ',
      headerSub: 'فوری جواب اور واٹس ایپ رابطہ',
      welcomeMsg: 'السلام علیکم! آپ کو کس معاملے میں فوری مدد چاہیے؟ نیچے سے آپشن منتخب کریں:',
      topics: [
        {
          id: 'registration',
          label: 'نئی رجسٹریشن',
          answer:
            'بائیک، رکشہ یا کار کی رجسٹریشن مفت رہنمائی کے ساتھ ہوتی ہے۔ بائیک/کار کے لیے مستقل یا لرنر لائسنس اور رکشہ بغیر لائسنس کے رجسٹر ہوتا ہے۔',
        },
        {
          id: 'unblock',
          label: 'آئی ڈی اسٹیٹس / ان بلاک',
          answer:
            'نیچے اپنا REG یا UNB کوڈ چیک کریں یا براہِ راست واٹس ایپ پر اپنی بلاک آئی ڈی کا مسئلہ بھیجیں۔',
        },
        {
          id: 'topup',
          label: 'ٹاپ اپ مسئلہ',
          answer:
            'ٹاپ اپ حل کروانے کے لیے اپنا اصلی شناختی کارڈ لے کر داروغہ والا یا ٹھوکر آفس آئیں — ہم آپ کا بینک اکاؤنٹ کھلوا کر پورا طریقہ سکھائیں گے۔',
        },
      ],
      trackerPrompt: 'ٹریکنگ کوڈ چیک کریں (اختیاری)',
      trackerPlaceholder: 'REG-1001',
      trackerBtn: 'چیک',
      noteLabel: 'اپنا پیغام لکھیں (اختیاری)',
      notePlaceholder: 'اپنا سوال یا مسئلہ مختصراً لکھیں...',
      whatsappCta: 'واٹس ایپ پر جاری رکھیں',
    },
    footer: {
      tagline: 'لاہور کے ڈرائیور پارٹنرز کے لیے تیز، شفاف اور محفوظ رجسٹریشن و سپورٹ پورٹل۔',
      rights: '© 2026 inDrive AsaanHub (IAH). جملہ حقوق محفوظ ہیں۔',
      quickLinks: 'فوری لنکس',
      supportHours: 'پیر تا ہفتہ · 10:00 AM – 7:00 PM',
    },
    errors: {
      requiredFields: 'براہِ کرم تمام ضروری خانے مکمل کریں۔',
      invalidPhone: 'براہِ کرم درست پاکستانی موبائل/واٹس ایپ نمبر درج کریں (مثلاً 03001234567)۔',
      submitFailed: 'درخواست جمع کرنے میں مسئلہ آیا، براہِ کرم دوبارہ کوشش کریں۔',
    },
    liveActivity: {
      verifiedBadge: 'لائیو پارٹنر اپڈیٹ',
      timeAgo: ['ابھی', '1 منٹ پہلے', '2 منٹ پہلے', 'چند لمحے پہلے'],
      actions: {
        registration_completed: 'نے ڈرائیور رجسٹریشن مکمل کر لی',
        unblock_submitted: 'نے ان بلاک اپیل جمع کروائی',
        id_unblocked: 'کی آئی ڈی کامیابی سے ان بلاک ہو گئی!',
        topup_resolved: 'نے بینک ٹاپ اپ سپورٹ بُک کروائی',
        challenge_joined: '100 رائیڈز چیلنج میں شامل ہو گئے',
      },
    },
    social: {
      kicker: 'آفیشل ڈرائیور کمیونٹی چینلز',
      title: 'ہمیں TikTok اور Facebook پر فالو کریں',
      subtitle:
        'روزانہ ڈرائیور بونس اپڈیٹس، 100 رائیڈز گفٹ ونرز اور آفس الرٹس دیکھنے کے لیے کسی بھی کارڈ پر کلک کریں۔',
      tiktokLabel: 'ٹک ٹاک آفیشل پیج',
      facebookLabel: 'فیس بُک آفیشل پیج',
      openTiktokBtn: 'TikTok پیج کھولیں اور فالو کریں',
      openFacebookBtn: 'Facebook پیج کھولیں اور لائیک کریں',
      previewBadge: 'لائیو پیج پریویو',
      popupTitle: 'ہمیں فالو کریں اور جڑے رہیں!',
      popupSubtitle:
        'آپ کا منتخب کردہ آفیشل پیج نئی ٹیب میں کھل رہا ہے — روزانہ گفٹ، بونس اور فوری مدد کے لیے Follow ضرور دبائیں۔',
      popupHint: 'لاہور کے ہزاروں ڈرائیور پارٹنرز روزانہ ہماری اپڈیٹس دیکھتے ہیں۔',
      popupFollowBoth: 'دونوں پیجز فالو کریں:',
      popupCopyHandle: 'ہینڈل کاپی کریں',
      popupHandleCopied: 'کاپی ہو گیا!',
      popupCloseBtn: 'ٹھیک ہے، بند کریں',
    },
    vipFastTrack: {
      kicker: 'VIP فاسٹ ٹریک آفس پاس · ترجیحی کاؤنٹر',
      headline: 'آفس میں لائن لگانے سے بچیں! ابھی اپنا VIP ٹوکن بُک کریں',
      urgencyLine:
        'صرف 30 سیکنڈ میں اپنا VIP ٹوکن حاصل کریں اور آفس آتے ہی بغیر انتظار ترجیحی کاؤنٹر اور ویلکم گفٹ پائیں۔',
      nameLabel: '1. آپ کا نام',
      namePlaceholder: 'مثلاً علی خان',
      phoneLabel: '2. موبائل نمبر',
      phonePlaceholder: '03001234567',
      vehicleLabel: '3. گاڑی کی قسم',
      vehicles: [
        { id: 'Bike', label: 'بائیک' },
        { id: 'Rickshaw', label: 'رکشہ' },
        { id: 'Car', label: 'کار' },
      ],
      serviceLabel: '4. کام کیا ہے؟',
      services: [
        { id: 'new_id', label: 'نئی فری آئی ڈی' },
        { id: 'id_unblock', label: 'آئی ڈی ان بلاک' },
        { id: 'topup_setup', label: 'ٹاپ اپ سیٹ اپ' },
      ],
      submitBtn: 'VIP سلاٹ بُک کریں اور گفٹ کلیم کریں 🎁',
      perksLine: 'کوئی لائن نہیں · براہِ راست واٹس ایپ تصدیق · آفس گفٹ شامل',
      errorName: 'براہِ کرم اپنا درست نام درج کریں۔',
      errorPhone: 'براہِ کرم درست موبائل نمبر درج کریں (مثلاً 03001234567)۔',
      successTitle: 'آپ کا VIP ٹوکن محفوظ ہو گیا!',
      successSub: 'اگر واٹس ایپ خودکار نہ کھلے تو نیچے بٹن دبا کر اپنا VIP ٹوکن اور گفٹ کنفرم کریں:',
      tokenLabel: 'VIP ٹوکن نمبر',
      whatsappOpenBtn: 'واٹس ایپ پر VIP ٹوکن بھیجیں',
      bookAnotherBtn: 'نیا ٹوکن بُک کریں',
    },
  },
  roman: {
    dir: 'ltr',
    brand: {
      name: 'inDrive AsaanHub',
      short: 'IAH',
      subtitle: 'Driver Partner & Registration Portal',
    },
    nav: {
      promotions: 'Promotions',
      hub: 'Top-Up Support',
      challenge: '100 Rides Gift',
      topDrivers: 'Top Drivers',
      offices: 'Lahore Offices',
      admin: 'Admin',
      langToggleFull: 'اردو | Roman Urdu',
      langToggleShort: 'اردو | Roman',
      darkMode: 'Dark',
      lightMode: 'Light',
    },
    hero: {
      badge: 'Lahore Driver Partner Support Hub',
      headline: 'Apni Sawari Chalao, Apna Rate Khud Banao',
      subheadline:
        'Bike, Rickshaw ya Car — sirf kuch minutes mein verified registration, blocked ID unblock appeal, aur bank top-up setup Lahore ke dono offices mein.',
      ctaRegister: 'Register Now',
      ctaWhatsApp: 'Contact Us on WhatsApp',
      ctaGift: '100 Rides Gift',
      showcaseCaption: 'Verified Partner Network',
      showcaseSub: 'Bike · Rickshaw · Car | Lahore',
      promos: [
        {
          title: '0% Starter Fee Window',
          desc: 'Naye driver partners ke liye shuruati rides par zero service commission offer.',
          metric: '0% Fee',
        },
        {
          title: 'Learner License Accepted',
          desc: 'Bike aur Car ke liye Permanent ya Learner license dono acceptable hain; Rickshaw bina license.',
          metric: 'Learner OK',
        },
        {
          title: '100 Rides = Office Gift',
          desc: '2 weeks mein 100 rides complete karein aur office aa kar gift aur ID priority promotion lein.',
          metric: '14-Day Goal',
        },
      ],
    },
    trust: {
      sealTitle: 'Driver Trust & Verification Seal',
      heading: 'Drivers Humari Website Par Trust Kyun Karte Hain?',
      subheading:
        'Aapka CNIC aur documents AES-256 encrypted vault mein mehfooz rehte hain. Koi advance fee nahi, aur Lahore mein 2 real physical offices maujood hain.',
      pillars: [
        {
          title: 'Encrypted CNIC Vault',
          desc: 'Tamam CNIC aur gari ke kagazat encrypted storage mein mehfooz rehte hain; public pages par phone ya PII show nahi hota.',
        },
        {
          title: 'Zero Advance Fee',
          desc: 'Online registration aur ID diagnostic bilkul free guidance ke sath, bina kisi hidden charges ke.',
        },
        {
          title: '2 Physical Lahore Offices',
          desc: 'Daroghawala Hub aur Thokar / Johar Town offices mein aamne saamne complete support aur training.',
        },
      ],
      testimonialsTitle: 'Lahore Driver Partners Ke Reviews',
      testimonials: [
        {
          name: 'Muhammad Bilal',
          vehicle: 'Bike Partner',
          area: 'Daroghawala, Lahore',
          quote: 'Mere paas Learner license tha aur 1 ghantay mein ID active ho gayi, ab rozana achi kamai ho rahi hai.',
        },
        {
          name: 'Imran Khan',
          vehicle: 'Car Partner',
          area: 'Johar Town, Lahore',
          quote: 'Mera top-up bar bar fail ho raha tha, Thokar office ja kar bank account banwaya aur step-by-step seekha.',
        },
        {
          name: 'Shahid Mahmood',
          vehicle: 'Rickshaw Partner',
          area: 'Shalamar, Lahore',
          quote: 'Rickshaw ke liye license ki zaroorat nahi thi, aur 100 rides target complete kar ke office se gift bhi mila.',
        },
      ],
      trackerTitle: 'Live Tracking ID Checker',
      trackerSubtitle:
        'Apna code (jaise REG-1001) enter karein aur live queue status dekhein — aapka phone number bilkul private rehta hai.',
      trackerPlaceholder: 'e.g. REG-1001 or UNB-1001',
      trackerBtn: 'Check Status',
      trackerChecking: 'Checking...',
      trackerNotFound: 'Yeh tracking ID record mein nahi mili. Code dubara check karein.',
      trackerLabels: {
        driver: 'Driver',
        vehicle: 'Vehicle',
        city: 'City',
        license: 'License',
        status: 'Status',
      },
    },
    hub: {
      sectionTitle: 'Bank Top-Up & Office Support',
      sectionSubtitle: 'Agar Easypaisa, JazzCash ya card top-up fail ho raha hai to Lahore office visit book karein.',
      regCard: {
        kicker: '01. Driver Registration',
        title: 'Online Driver Registration Form',
        subtitle: 'Sab se pehle apna Full Name aur WhatsApp number likhein taake team foran contact kare.',
        fullName: 'Full Name',
        fullNamePlaceholder: 'Apna poora naam likhein',
        whatsapp: 'WhatsApp Number',
        whatsappPlaceholder: '03001234567',
        vehicleLabel: 'Aap ne kya register karwana hai?',
        vehicles: [
          { id: 'Bike', label: 'Bike' },
          { id: 'Rickshaw', label: 'Rickshaw' },
          { id: 'Car', label: 'Car' },
        ],
        licenseRuleRequired:
          'Bike aur Car ke liye Driving License zaroori hai (Permanent ya Learner dono acceptable hain).',
        licenseRuleExempt: 'Good News: Rickshaw registration ke liye driving license zaroori nahi hai.',
        licenseTypeLabel: 'License Type Select Karein',
        licenseTypes: [
          { id: 'Permanent', label: 'Permanent License' },
          { id: 'Learner', label: 'Learner License (Accepted)' },
        ],
        cnicFile: 'CNIC (ID Card) Photo Attach Karein',
        vehicleDocsFile: 'Vehicle Documents / Registration Book',
        licenseFile: 'Driving License (Permanent / Learner)',
        fileSelected: 'Attached:',
        city: 'City / Area',
        cityPlaceholder: 'Lahore',
        notes: 'Notes (Optional)',
        notesPlaceholder: 'Vehicle model year ya koi khas note likhein...',
        submit: 'Submit Registration',
        submitting: 'Submitting...',
        successTitle: 'Registration Received!',
        successSub: 'Apna tracking code save karein aur WhatsApp par confirmation bhejein:',
        whatsappConfirmBtn: 'Confirm on WhatsApp',
        registerAnother: 'Register Another Driver',
      },
      unblockCard: {
        kicker: '02. ID Blocked Diagnostic',
        title: 'ID Blocked Appeal & Unblock Tool',
        subtitle: 'ID block hone ki reason select karein, instant checklist dekhein aur unblock appeal submit karein.',
        reasonLabel: 'ID Block Hone Ki Reason Select Karein',
        reasons: [
          {
            id: 'low_rating',
            label: 'Low Rating / High Cancellation',
            checklist: [
              'Last 20 rides ki cancellation history review karein.',
              'Office visit par refresh training ke sath appeal submit karein.',
              '100-Rides Challenge join kar ke rating dubara boost karein.',
            ],
          },
          {
            id: 'balance_hold',
            label: 'Balance / Commission Hold',
            checklist: [
              'Pending service fee ya failed top-up verify karein.',
              'Original CNIC ke sath top-up counter par account verify karwayein.',
              'Bank app se clearance receipt WhatsApp par share karein.',
            ],
          },
          {
            id: 'doc_expiry',
            label: 'CNIC / License Document Expiry',
            checklist: [
              'Renewed CNIC ya naya Learner/Permanent license ready rakhein.',
              'Clear roshni mein documents ki sharp photo upload karein.',
              'Team se 24 ghante mein document re-verification karwayein.',
            ],
          },
          {
            id: 'duplicate_id',
            label: 'Duplicate Account / Old SIM Issue',
            checklist: [
              'Purana number aur active WhatsApp number details mein likhein.',
              'Original CNIC ke sath Lahore office mein biometric confirm karwayein.',
              'Single active number par account merge request submit karein.',
            ],
          },
          {
            id: 'selfie_blur',
            label: 'Selfie / CNIC Blur Verification Error',
            checklist: [
              'Saaf roshni mein bina cap ya glasses ke fresh selfie lein.',
              'CNIC ke charon corners clear nazar aane chahiye.',
              'Manual review link hasil karne ke liye appeal bhejein.',
            ],
          },
        ],
        checklistTitle: 'Instant Diagnostic Checklist',
        nameLabel: 'Your Name',
        namePlaceholder: 'Full name likhein',
        phoneLabel: 'Blocked ID Phone Number',
        phonePlaceholder: '03001234567',
        detailsLabel: 'Error Details',
        detailsPlaceholder: 'App mein jo error message aa raha hai woh likhein...',
        submit: 'Generate Unblock Ticket',
        submitting: 'Submitting Appeal...',
        successTitle: 'Unblock Ticket Created!',
        whatsappAppealBtn: 'Send Appeal on WhatsApp',
        newAppealBtn: 'Submit Another Appeal',
      },
      topupCard: {
        kicker: 'Top-Up Issue Resolver',
        title: 'Top-Up Nahi Ho Raha? Hum Bank Account Bana Kar Step-by-Step Sikha Kar Bhejein Ge',
        subtitle:
          'Agar aapka top-up fail ho raha hai to pareshan na hon — humari team aapka naya bank account open karwa kar live top-up karne ka mukammal tarika sikhaye gi.',
        explanation:
          'Top-up issue resolve karwane ke liye aapke paas aapka Original CNIC hona zaroori hai aur humare Lahore ke 2 offices mein se kisi ek par aana laazmi hai.',
        cnicWarning: 'Mandatory: Original CNIC sath lana zaroori hai',
        officesNotice: '2 Lahore Offices: Daroghawala Hub ya Thokar / Johar Town',
        toggleBookingBtn: 'Resolve My Top-Up Issue',
        closeBookingBtn: 'Close Booking Drawer',
        nameLabel: 'Full Name',
        phoneLabel: 'WhatsApp / Mobile Number',
        officeLabel: 'Preferred Lahore Office',
        offices: ['Daroghawala Hub (Lahore)', 'Thokar / Johar Town Office (Lahore)'],
        issueLabel: 'Top-Up Issue Summary',
        issuePlaceholder: 'e.g. Easypaisa/JazzCash top-up fail ho raha hai, bank account chahiye...',
        submit: 'Book Top-Up Office Slot',
        submitting: 'Booking...',
        successTitle: 'Top-Up Support Token Issued!',
        whatsappBtn: 'Confirm Visit on WhatsApp',
      },
    },
    challenge: {
      kicker: 'Refresh Account Target System',
      title: '2-Week 100-Rides Refresh Account Challenge',
      subtitle:
        'Drivers ki earning aur experience behtar banane ke liye 14-day target program. 2 weeks mein 100 rides complete karein aur office aa kar apna gift aur ID promotion lein.',
      highlights: [
        '14 days (2 weeks) mein 100 completed rides ka clear target',
        'Target poora hone par Office Gift Box aur Driver Shield',
        'ID Priority Promotion aur 1-on-1 driver experience review',
      ],
      liveFeedTitle: 'Active Challenge Drivers',
      ridesUnit: 'rides',
      enrollTitle: 'Enroll in Refresh Challenge',
      nameLabel: 'Driver Name',
      phoneLabel: 'WhatsApp Number',
      vehicleLabel: 'Vehicle',
      weeklyRidesLabel: 'Current Weekly Rides',
      submit: 'Apply for 100-Rides Gift',
      submitting: 'Enrolling...',
      successTitle: 'Enrolled in 100-Rides Challenge!',
      whatsappBtn: 'Claim Pass on WhatsApp',
    },
    topDrivers: {
      kicker: 'Level System & Pro DP Frames',
      title: 'Top 10 Drivers Leaderboard',
      subtitle:
        'Har driver list mein apna naam aur level dekh sakta hai. Top 3 captains ke liye Pro DP Frames aur special recognition.',
      searchPlaceholder: 'Search your name or city...',
      noResults: 'Is naam se koi driver nahi mila.',
      rankCol: 'Rank',
      driverCol: 'Driver',
      vehicleCol: 'Vehicle',
      ridesCol: 'Rides',
      ratingCol: 'Rating',
      levelCol: 'Level',
      levels: {
        Legend: 'Legend',
        Platinum: 'Platinum',
        Gold: 'Gold',
        Silver: 'Silver',
        Bronze: 'Bronze',
      },
    },
    faq: {
      kicker: 'Driver Support FAQ',
      title: 'Aksar Puche Jane Wale Sawalat',
      subtitle: 'Registration, learner license, ID unblock aur bank top-up setup ke tamam jawab.',
      categories: [
        { id: 'all', label: 'All' },
        { id: 'registration', label: 'Registration' },
        { id: 'unblock', label: 'ID Unblock' },
        { id: 'topup', label: 'Top-Up' },
      ],
      items: [
        {
          category: 'registration',
          q: 'Kya Bike ya Car ke liye Learner license par registration ho jati hai?',
          a: 'Ji haan! Bike aur Car ke liye Permanent aur Learner dono driving licenses acceptable hain.',
        },
        {
          category: 'registration',
          q: 'Kya Rickshaw registration ke liye driving license zaroori hai?',
          a: 'Nahi, Rickshaw registration ke liye driving license zaroori nahi hai. Sirf CNIC aur Rickshaw documents kafi hain.',
        },
        {
          category: 'unblock',
          q: 'Low rating ya selfie error se ID block ho jaye to kitne din mein khulti hai?',
          a: 'Unblock tool mein reason select kar ke ticket banayein aur WhatsApp par bhejein; aam taur par 24–48 hours mein review complete hota hai.',
        },
        {
          category: 'unblock',
          q: 'Duplicate ID ya purane SIM number ka masla kaise hal hoga?',
          a: 'Apna purana aur naya WhatsApp number details mein likhein aur Original CNIC ke sath Lahore ke kisi bhi office visit karein.',
        },
        {
          category: 'topup',
          q: 'Mera top-up fail ho raha hai, office mein kya madad mile gi?',
          a: 'Team aapka bank account khulwa kar step-by-step top-up karna sikhaye gi. Original CNIC sath lana laazmi hai.',
        },
        {
          category: 'registration',
          q: '2 weeks mein 100 rides complete karne par kya benefits milte hain?',
          a: 'Office aa kar gift box milta hai, ID priority promote hoti hai, aur 1-on-1 driver issues resolve kiye jate hain.',
        },
      ],
      ctaText: 'Koi aur sawal hai? Humari Lahore support team se seedha WhatsApp par baat karein.',
      ctaBtn: 'Chat on WhatsApp',
    },
    offices: {
      kicker: '2 Physical Lahore Offices',
      title: 'Lahore Office Locations & Timings',
      subtitle: 'Document verification, bank top-up training aur 100-rides gift collection ke liye tashreef layein.',
      timingsLabel: 'Timings',
      gpsLabel: 'GPS',
      mapsBtn: 'Open Google Maps',
      callBtn: 'Call',
      whatsappBtn: 'WhatsApp Office',
      qrBtn: 'Office QR & Reg Form',
      qrModalTitle: 'Office QR Code & Direct Registration Link',
      qrModes: {
        registration: 'Registration Form QR',
        maps: 'Google Maps Location QR',
        whatsapp: 'WhatsApp Manager Chat QR',
      },
      qrInstruction: 'Scan this QR code with your phone camera or copy link.',
      copyLinkBtn: 'Copy Link',
      linkCopied: 'Link Copied!',
      closeBtn: 'Close',
      list: [
        {
          id: 'daroghawala',
          name: 'Daroghawala Hub (East Lahore)',
          area: 'Daroghawala Chowk, GT Road',
          address: 'Shop 14, Al-Makkah Plaza, Main GT Road Daroghawala Chowk, Lahore',
          landmark: 'Near Orange Line Salamatpura Station',
          timings: 'Mon – Sat · 10:00 AM – 7:00 PM',
          gps: '31.5916, 74.4052',
          phone: '+923001234567',
          mapsUrl: 'https://maps.google.com/?q=31.5916,74.4052',
        },
        {
          id: 'thokar',
          name: 'Thokar / Johar Town Hub (South Lahore)',
          area: 'Thokar Niaz Baig / Johar Town',
          address: 'Office 203, 2nd Floor, Al-Madina Arcade, Canal Bank Road Thokar, Lahore',
          landmark: 'Near Thokar Flyover & EME Society',
          timings: 'Mon – Sat · 10:00 AM – 7:00 PM',
          gps: '31.4815, 74.2818',
          phone: '+923001234567',
          mapsUrl: 'https://maps.google.com/?q=31.4815,74.2818',
        },
      ],
    },
    bubble: {
      launcherLabel: 'Help',
      headerTitle: 'inDrive AsaanHub Support',
      headerSub: 'Instant Answers & WhatsApp',
      welcomeMsg: 'Assalam-o-Alaikum! Aapko kis cheez mein madad chahiye? Neeche se topic select karein:',
      topics: [
        {
          id: 'registration',
          label: 'Registration',
          answer:
            'Bike, Rickshaw aur Car ki registration fast track par hoti hai. Bike/Car ke liye Permanent ya Learner license zaroori hai, aur Rickshaw bina license register hota hai.',
        },
        {
          id: 'unblock',
          label: 'ID Status / Unblock',
          answer:
            'Neeche apna REG ya UNB code check karein, ya seedha WhatsApp par apni blocked ID ki details bhejein.',
        },
        {
          id: 'topup',
          label: 'Top-Up Issue',
          answer:
            'Top-up resolve karwane ke liye apna Original CNIC le kar Daroghawala ya Thokar office aayein — hum bank account bana kar live top-up sikhayein ge.',
        },
      ],
      trackerPrompt: 'Live Tracking ID Check (Optional)',
      trackerPlaceholder: 'REG-1001',
      trackerBtn: 'Check',
      noteLabel: 'Add Custom Note (Optional)',
      notePlaceholder: 'Apna sawal ya vehicle detail likhein...',
      whatsappCta: 'Continue on WhatsApp',
    },
    footer: {
      tagline: 'Lahore driver partners ke liye fast, transparent aur secure registration & support portal.',
      rights: '© 2026 inDrive AsaanHub (IAH). All rights reserved.',
      quickLinks: 'Quick Links',
      supportHours: 'Mon – Sat · 10:00 AM – 7:00 PM',
    },
    errors: {
      requiredFields: 'Please complete all required fields.',
      invalidPhone: 'Please enter a valid Pakistani WhatsApp number (e.g. 03001234567).',
      submitFailed: 'Could not submit request. Please try again.',
    },
    liveActivity: {
      verifiedBadge: 'Live Partner Update',
      timeAgo: ['Just now', '1m ago', '2m ago', 'Moments ago'],
      actions: {
        registration_completed: 'completed driver registration',
        unblock_submitted: 'submitted an unblock appeal',
        id_unblocked: '— ID is now unblocked!',
        topup_resolved: 'booked bank top-up setup',
        challenge_joined: 'joined the 100-Rides Challenge',
      },
    },
    social: {
      kicker: 'Official Driver Community Channels',
      title: 'TikTok aur Facebook par Humein Follow Karein',
      subtitle:
        'Daily bonus guides, 100-rides gift winners aur Lahore office alerts dekhne ke liye kisi bhi page preview par click karein.',
      tiktokLabel: 'TikTok Official Page',
      facebookLabel: 'Facebook Official Page',
      openTiktokBtn: 'Open & Follow on TikTok',
      openFacebookBtn: 'Open & Follow on Facebook',
      previewBadge: 'Live Page Preview',
      popupTitle: 'Follow Us & Stay Connected!',
      popupSubtitle:
        'Hamara official page open ho raha hai — daily driver bonus aur office updates miss na karne ke liye Follow zaroor dabaein!',
      popupHint: 'Hazaron Lahore driver partners hamare official pages se juray hue hain.',
      popupFollowBoth: 'Dono Official Pages:',
      popupCopyHandle: 'Copy Handle',
      popupHandleCopied: 'Copied!',
      popupCloseBtn: 'Done / Close',
    },
    vipFastTrack: {
      kicker: 'VIP Fast-Track Office Pass · Priority Desk',
      headline: 'Office Mein Line Lagane Se Bachein! Abhi Apna VIP Token Book Karein',
      urgencyLine:
        'Sirf 30 seconds mein apna VIP Token book karein aur office aate hi bina intezar priority counter aur gift claim karein.',
      nameLabel: '1. Naam',
      namePlaceholder: 'e.g. Ali Khan',
      phoneLabel: '2. Mobile Number',
      phonePlaceholder: '03001234567',
      vehicleLabel: '3. Gari ki Qisam',
      vehicles: [
        { id: 'Bike', label: 'Bike' },
        { id: 'Rickshaw', label: 'Rickshaw' },
        { id: 'Car', label: 'Car' },
      ],
      serviceLabel: '4. Kaam kya hai?',
      services: [
        { id: 'new_id', label: 'New Free ID' },
        { id: 'id_unblock', label: 'ID Unblock' },
        { id: 'topup_setup', label: 'Top-up Setup' },
      ],
      submitBtn: 'VIP Slot Book Karein & Gift Claim Karein 🎁',
      perksLine: 'Zero Line Wait · Instant WhatsApp Token · Welcome Gift Included',
      errorName: 'Barah-e-karam apna poora Naam darj karein.',
      errorPhone: 'Barah-e-karam sahi Mobile Number darj karein (e.g. 03001234567).',
      successTitle: 'Aapka VIP Slot Book Ho Gaya!',
      successSub: 'Agar WhatsApp khud na khule to neeche button daba kar apna VIP token aur gift claim karein:',
      tokenLabel: 'VIP Token ID',
      whatsappOpenBtn: 'Open WhatsApp & Claim Gift',
      bookAnotherBtn: 'Book Another Token',
    },
  },
};
