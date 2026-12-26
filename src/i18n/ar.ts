import type { Dictionary } from "./types";

export const ar: Dictionary = {
  meta: {
    title: "زياد الحضريتي",
    description:
      "زياد الحضريتي، طالب هندسة برمجيات في مكة المكرمة. مشاريع في تطوير تطبيقات الويب والجوال.",
    ogDescription:
      "مشاريع زياد الحضريتي في تطبيقات الويب والجوال. تجارب صُمّمت وبُنيت بعناية.",
  },

  localeSwitch: {
    label: "English",
    aria: "Switch to English",
  },

  skipToContent: "انتقل إلى المحتوى",

  twin: {
    panelTitle: "توأم زياد الرقمي",
    panelSubtitle: "ذكاء اصطناعي يجيب عن عملي",
    seedGreeting:
      "أهلًا، أنا النسخة الرقمية من زياد. اسألني عن مشاريعي أو خبرتي أو دراستي.",
    starterPrompts: [
      "ما أقوى مهاراتك؟",
      "حدّثني عن مشروع تخرجك",
      "ما الفرص التي تبحث عنها؟",
    ],
    askAboutProject: "اسأل توأمي عن المشروع",
    projectQuestion: "حدّثني عن مشروع {name}",
    inputLabel: "اسأل عن مسيرة زياد المهنية",
    placeholder: "اكتب سؤالك",
    send: "إرسال الرسالة",
    sending: "جارٍ الإرسال",
    reset: "محادثة جديدة",
    thinking: "يكتب الآن",
    stillWorking: "الرد يأخذ وقتًا أطول من المعتاد. انتظر قليلًا.",
    retry: "إعادة المحاولة",
    contact: "تواصل معي مباشرة",
    disclaimer: "الردود آلية وقد تخطئ.",
    errors: {
      unavailable: "تعذّر الرد الآن. أعد المحاولة أو تواصل معي مباشرة.",
      busy: "وصلتني أسئلة كثيرة. انتظر دقيقة ثم أعد المحاولة.",
      offTopic: "أجيب عن مشاريعي وخبرتي ودراستي فقط. جرّب سؤالًا آخر.",
    },
    roles: {
      user: "أنت",
      assistant: "التوأم الرقمي",
    },
  },

  space: {
    line: "أهندس التطبيقات والأنظمة، من الفكرة إلى الإطلاق.",
    orbit: "مدار المشاريع",
    launch: "نقطة الانطلاق",
    swipe: "اسحب للأعلى",
    next: "التالي:",
    station: "محطة الخبرات",
    stationLine: "الخبرات والتدريب",
    board: "ادخل المحطة",
    choose: "اختر شاشة لتقترب منك",
    leave: "العودة إلى الممر",
    orbitLine: "تطبيقات وأنظمة بنيتها",
    choosePlanet: "اختر كوكبًا لتستكشف مشروعه",
    explore: "استكشف المشروع",
    toOrbit: "العودة إلى المدار",
    signal: "أرسل إشارة",
    signalLine: "تواصل معي",
    mail: "البريد",
    resume: "السيرة",
    twin: "اسأل توأمي الرقمي",
    places: "محطات الرحلة",
    problem: "المشكلة",
    solution: "الحل",
    role: "دوري",
    stack: "التقنيات",
  },

  notFound: {
    eyebrow: "404",
    title: "الصفحة غير موجودة",
    body: "قد يكون الرابط قديمًا، أو نُقلت الصفحة إلى عنوان آخر.",
    cta: "العودة للرئيسية",
  },

  error: {
    eyebrow: "خطأ",
    title: "تعذّر تحميل الصفحة",
    body: "حاول مرة أخرى، أو تواصل معي إذا استمرت المشكلة.",
    cta: "إعادة المحاولة",
    errorIdLabel: "رقم الخطأ",
  },

  spec: {
    navigation: "التنقّل الرئيسي",
    theme: {
      switchToDark: "الوضع الداكن",
      switchToLight: "الوضع الفاتح",
    },
    hero: {
      name: "زياد الحضريتي",
      firstName: "زياد",
      available: "متاح للعمل",
    },
    s4: {
      back: "كل المشاريع",
      navigation: "أقسام المشروع",
      problem: "الفكرة",
      role: "دوري",
      outcome: "النتيجة",
      process: "خطوات التنفيذ",
      challenge: "التحدي",
      decision: "قرار في التصميم",
      dependencies: "التقنيات المستخدمة",
      engineering: "تفاصيل التنفيذ",
      next: "المشروع التالي",
      screens: "من داخل التطبيق",
      weddingScreensIntro: "من كتابة التهنئة إلى اختيار بطاقتها.",
      waslScreensIntro: "من حجز الخدمة إلى إدارة المنصة.",
      screenIntro: "تسجيل الماء ومتابعة تقدّمك اليومي.",
      screenLabels: ["ماء اليوم", "متابعة العلبة", "السجل", "التذكيرات"],
      statusLabels: {
        completed: "مكتمل",
        activeDevelopment: "قيد التطوير",
        liveEvent: "استُخدم في مناسبة حقيقية",
        graduation: "مشروع تخرج",
        prototype: "نموذج تجريبي",
      },
      irtiwa: {
        eyebrow: "تفصيل من التجربة",
        name: "ارتواء",
        tagline: "تابع شرب الماء خلال يومك",
        scroll: "مرّر لتملأ الكوب",
        artworkLabel:
          "علبة ارتواء وكوبه الأصليان، يتحرّك الماء بينهما مع التمرير.",
        screenLabel: "شاشة متابعة العلبة في ارتواء",
        screenCaption: "من داخل التطبيق",
        title: "سجّل الماء وتابع هدفك",
        body: "سجّل ما تشربه وتابع المتبقي من هدفك اليومي.",
      },
    },
    s5: {
      annexView: "عرض السيرة",
    },
    s6: {
      open: "توأمي الرقمي",
      close: "إغلاق المحادثة",
    },
    s7: {
      heading: "لنتحدث عن فكرتك",
      contact: "تواصل معي",
      emailLabel: "البريد الإلكتروني",
    },
    footer: {
      navigation: "روابط الموقع",
      contact: "التواصل",
      prepared: "من مكة المكرمة",
      backTo0: "إلى الأعلى",
    },
  },
};
