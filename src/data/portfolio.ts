import type { Locale } from "@/i18n/config";

/** Content entities carry their own translations; UI chrome lives in src/i18n. */
export type Localized<T = string> = Record<Locale, T>;

export const personalInfo = {
  name: "Ziyad Alhdriti",
  role: {
    en: "Software Engineering student, Full-Stack & Mobile Application Engineer",
    ar: "طالب هندسة برمجيات، مهندس تطبيقات ويب وجوال",
  } as Localized,
  location: {
    en: "Makkah, Saudi Arabia",
    ar: "مكة المكرمة، المملكة العربية السعودية",
  } as Localized,
  linkedin: "https://www.linkedin.com/in/ziyad-alhdriti",
  linkedinDisplay: "www.linkedin.com/in/ziyad-alhdriti",
  github: "https://github.com/ziyadalhd",
  githubDisplay: "github.com/ziyadalhd",
  email: "ziyadalhdriti@gmail.com",
  phone: "+966 56 926 4771",
  phoneHref: "tel:+966569264771",
  whatsapp: "https://wa.me/966569264771",
  /** Served from /public; see README. Must be the phone-free revision. */
  resume: "/ziyad-jaber-alhdriti-cv.pdf",
  gpa: "3.73 / 4.00",
  expectedGraduation: "2027",
  volunteerHours: "262+",
} as const;

export const education = {
  university: { en: "Umm Al-Qura University", ar: "جامعة أم القرى" },
  degree: { en: "B.S. Software Engineering", ar: "بكالوريوس هندسة البرمجيات" },
  period: "2023 - 2027",
  gpa: { en: "GPA 3.73 of 4.00", ar: "المعدل التراكمي 3.73 من 4.00" },
};

export type Experience = {
  id: string;
  role: Localized;
  detail: Localized;
  place?: Localized;
  period?: Localized;
  hours?: Localized;
};

const internship = {
  id: "municipality",
  role: { en: "Software Engineering Intern", ar: "متدرب هندسة برمجيات" },
  place: { en: "Holy Makkah Municipality", ar: "أمانة العاصمة المقدسة" },
  period: { en: "Jun 2026 - Dec 2026", ar: "يونيو 2026 - ديسمبر 2026" },
  detail: {
    en: "Rotated through 5 departments, rated Outstanding every month. Reviewed SRS documents, wrote business analysis for the inspection sector and the Certificates Platform, and built a task management system in Laravel.",
    ar: "تنقّلت بين 5 إدارات، وحصلت على تقدير «ممتاز» كل شهر. راجعت وثائق المتطلبات SRS، وشاركت في تحليل أعمال قطاع الرقابة ومنصة الشهادات، وبنيت نظامًا لإدارة المهام باستخدام Laravel.",
  },
} satisfies Experience;

const volunteering = {
  id: "volunteering",
  role: { en: "Community Volunteer", ar: "متطوع مجتمعي" },
  place: {
    en: "National Volunteering Platform",
    ar: "المنصة الوطنية للعمل التطوعي",
  },
  period: { en: "2024 - Present", ar: "2024 - حتى الآن" },
  hours: { en: "262+ hours", ar: "أكثر من 262 ساعة" },
  detail: {
    en: "Verified hours in community initiatives and in organising events.",
    ar: "ساعات موثّقة في المبادرات المجتمعية وتنظيم الفعاليات.",
  },
} satisfies Experience;

const degree = {
  id: "degree",
  role: education.degree,
  place: education.university,
  period: { en: education.period, ar: education.period },
  detail: {
    en: `${education.gpa.en}, graduating in 2027.`,
    ar: `${education.gpa.ar}، والتخرج المتوقع في 2027.`,
  },
} satisfies Experience;

export const kaust = {
  id: "kaust",
  role: { en: "AI Specialization", ar: "التخصص في الذكاء الاصطناعي" },
  place: { en: "KAUST Academy", ar: "KAUST Academy" },
  period: { en: "2026 - 2027", ar: "2026 - 2027" },
  detail: {
    en: "Completed Stage 1 (introduction to AI, Python and linear algebra), passed the exam and qualified for Stage 2.",
    ar: "أكملت المرحلة الأولى (مقدمة في الذكاء الاصطناعي وPython والجبر الخطي)، واجتزت الاختبار وتأهلت للمرحلة الثانية.",
  },
} satisfies Experience;

export const certificates = [
  {
    id: "agile",
    role: { en: "KICKOFF Agile badge", ar: "شارة KICKOFF Agile" },
    place: { en: "PMI", ar: "PMI" },
    period: { en: "2026", ar: "2026" },
    detail: {
      en: "Fundamentals of agile project management.",
      ar: "أساسيات إدارة المشاريع بمنهجية Agile.",
    },
  },
  {
    id: "flutter",
    role: {
      en: "Flutter Development Bootcamp",
      ar: "معسكر تطوير تطبيقات Flutter",
    },
    place: { en: "Hash Plus", ar: "Hash Plus" },
    period: { en: "2025", ar: "2025" },
    hours: { en: "30 hours", ar: "30 ساعة" },
    detail: {
      en: "Building apps with Flutter, the framework behind Wasl.",
      ar: "بناء التطبيقات بإطار Flutter الذي بنيت به واجهة وصل.",
    },
  },
  {
    id: "python",
    role: { en: "Python 101", ar: "Python 101" },
    place: { en: "Satr", ar: "سطر" },
    period: { en: "2023", ar: "2023" },
    detail: {
      en: "An introduction to programming with Python.",
      ar: "دورة تمهيدية في البرمجة بلغة Python.",
    },
  },
] satisfies Experience[];

const inOneLine = ({
  role,
  place,
}: Record<"role" | "place", Localized>): Localized => ({
  en: `${role.en} - ${place.en}`,
  ar: `${role.ar} - ${place.ar}`,
});

export const journey: {
  period: Localized;
  title: Localized;
  detail: Localized;
  /** Small accent chip; marks professional work apart from study and volunteering. */
  tag?: Localized;
  /** Renders a "specified in full at §x.y" cross-reference to a requirement. */
  refClause?: string;
}[] = [
  {
    period: internship.period,
    tag: { en: "Professional experience", ar: "خبرة مهنية" },
    title: inOneLine(internship),
    detail: internship.detail,
  },
  {
    period: { en: "2025 - 2026", ar: "2025 - 2026" },
    title: {
      en: "WASL Graduation Project - Mobile + Backend Platform",
      ar: "مشروع التخرج وصل - منصة جوال وخدمات خلفية",
    },
    detail: {
      en: "Built the Flutter front-end of a student transport and housing platform from Figma designs, and connected it to the team's Spring Boot API.",
      ar: "بنيت واجهة Flutter لمنصة النقل والسكن الطلابي من تصاميم Figma، وربطتها بواجهات Spring Boot التي بناها الفريق.",
    },
    refClause: "4.3",
  },
  {
    period: volunteering.period,
    title: inOneLine(volunteering),
    detail: volunteering.detail,
  },
  {
    period: { en: "2023 - 2027", ar: "2023 - 2027" },
    title: {
      en: `${education.degree.en} - ${education.university.en}`,
      ar: `${education.degree.ar} - ${education.university.ar}`,
    },
    detail: {
      en: "Building a strong foundation in software architecture, data structures, requirements engineering, UML modelling and testing. Current GPA: 3.73/4.00.",
      ar: "أبني أساسًا متينًا في معمارية البرمجيات وهياكل البيانات وهندسة المتطلبات ونمذجة UML والاختبار. المعدل التراكمي الحالي 3.73 من 4.00.",
    },
  },
];

export type PlanetArt = {
  color: string;
  /** Picture name in /public/space, as in `bayn-surface.webp`. */
  art?: string;
  /** Strength of the night lights in `<art>-glow.webp`. */
  lights?: number;
  /** Wet gloss, from 0 to 1. */
  shine?: number;
  ring?: boolean;
};

export type Project = {
  /** Stable React key and analytics id; never translated. */
  slug: string;
  name: Localized;
  tagline: Localized;
  title: Localized;
  kind: Localized;
  /** Locale-neutral, ASCII digits. */
  period: Localized;
  status:
    | "activeDevelopment"
    | "liveEvent"
    | "graduation"
    | "prototype"
    | "completed";
  summary: Localized;
  highlights: Localized<string[]>;
  caseStudy: {
    problem: Localized;
    role: Localized;
    outcome: Localized;
    process: Localized<string[]>;
    challenge: Localized;
    decision: Localized;
  };
  /** Brand names - never translated. */
  stack: string[];
  /** How its planet looks; without it, one is painted from the slug. */
  planet?: PlanetArt;
};

export const projects: Project[] = [
  {
    slug: "bayn",
    planet: { color: "#b98aff", art: "bayn", ring: true },
    name: { ar: "نادي بين الثقافي", en: "Bayn Cultural Club" },
    tagline: {
      ar: "منصة لتنظيم الفعاليات الثقافية",
      en: "A place for culture. A platform to bring it together.",
    },
    title: {
      en: "Bayn Cultural Club - Event Management Platform",
      ar: "نادي بين الثقافي - منصة إدارة الفعاليات",
    },
    kind: { en: "Product Platform", ar: "منصة رقمية" },
    period: { en: "2026", ar: "2026" },
    status: "completed",
    summary: {
      en: "An Arabic-first platform for running cultural events end to end: a public registration and booking front-end, and a protected admin console for attendance, waitlists and day-of operations. Dozens of people used it.",
      ar: "منصة عربية للتسجيل في الفعاليات الثقافية وحجزها، مع لوحة إدارة للحضور وقوائم الانتظار وتنظيم يوم الفعالية. استفاد منها عشرات الأشخاص.",
    },
    highlights: {
      en: [
        "Built the public registration and booking flow as an RTL-first interface on the Next.js App Router.",
        "Protected the admin console behind MFA and enforced per-role access inside the database with Postgres Row Level Security, so the rules hold even if the UI is bypassed.",
        "Wired Telegram and WhatsApp notifications for registrations, confirmations and waitlist movement.",
        "Covered the access policies with pgTAP tests, so a broken rule fails the suite instead of leaking data quietly.",
      ],
      ar: [
        "بنيت واجهة عربية للتسجيل والحجز باستخدام Next.js App Router.",
        "حميت لوحة الإدارة بمصادقة متعددة العوامل، وطبّقت صلاحيات الأدوار داخل قاعدة البيانات عبر Postgres Row Level Security.",
        "ربطت Telegram وWhatsApp بتنبيهات التسجيل والتأكيد وتحديث قوائم الانتظار.",
        "اختبرت صلاحيات الوصول باستخدام pgTAP لاكتشاف أخطاء القواعد قبل أن تكشف بيانات المستخدمين.",
      ],
    },
    caseStudy: {
      problem: {
        ar: "تنظيم التسجيل والحضور وقوائم الانتظار للفعاليات الثقافية في مكان واحد.",
        en: "Keep cultural-event registration, attendance and waitlists in one place.",
      },
      role: {
        ar: "بنيت واجهة التسجيل ولوحة الإدارة والصلاحيات والتنبيهات.",
        en: "Built registration, admin operations, access policies and notifications.",
      },
      outcome: {
        ar: "منصة مكتملة استفاد منها عشرات الأشخاص، وكان مشرفها سعيدًا بالنتيجة.",
        en: "A finished platform that dozens of people used, and its admin was very happy with the result.",
      },
      process: {
        ar: [
          "حوّلت احتياجات الفعالية إلى مسار تسجيل وحجز عربي.",
          "بنيت لوحة إدارة للحضور وقوائم الانتظار.",
          "طبّقت الصلاحيات داخل قاعدة البيانات وربطت التنبيهات بالتسجيل.",
          "غطّيت سياسات الوصول باختبارات pgTAP.",
        ],
        en: [
          "Translated event needs into an Arabic registration and booking flow.",
          "Built admin flows for attendance and waitlists.",
          "Enforced database access policies and connected registration notifications.",
          "Covered access policies with pgTAP tests.",
        ],
      },
      challenge: {
        ar: "حماية بيانات التسجيل حتى عند تجاوز واجهة الإدارة.",
        en: "Protect registration data even when the admin interface is bypassed.",
      },
      decision: {
        ar: "وضعت قواعد الوصول في PostgreSQL عبر RLS، وحميت الدخول إلى لوحة الإدارة بمصادقة متعددة العوامل. الواجهة وحدها لا تكفي لفرض الصلاحيات.",
        en: "Enforced access with PostgreSQL RLS and protected admin sign-in with MFA. Interface checks alone cannot enforce permissions.",
      },
    },
    stack: [
      "Next.js",
      "TypeScript",
      "Supabase",
      "PostgreSQL",
      "Row Level Security",
      "Tailwind CSS",
      "pgTAP",
      "Vercel",
    ],
  },
  {
    slug: "wedding-greetings",
    planet: { color: "#ff7f9b", art: "tahani", lights: 6 },
    name: { ar: "تهاني", en: "Wedding Greetings" },
    tagline: {
      ar: "تهنئة من الضيوف وبطاقة للذكرى",
      en: "Words from the guests. Memories beyond the evening.",
    },
    title: {
      en: "Wedding Greetings - Live Event Message Wall",
      ar: "تهاني الزواج: بطاقات من الضيوف",
    },
    kind: { en: "Live Event Build", ar: "تطبيق لحفل زفاف" },
    period: { en: "2026", ar: "2026" },
    status: "liveEvent",
    summary: {
      en: "An interactive web app designed and shipped for a real wedding: guests scan a QR code and compose a greeting that the browser renders as a 1080x1350 card, with no install and no account.",
      ar: "تطبيق ويب لحفل زفاف: يفتح الضيف رمز QR ويكتب تهنئته، ثم يحفظها بطاقة بدقة 1080×1350 دون حساب أو تثبيت تطبيق.",
    },
    highlights: {
      en: [
        "Rendered the 1080x1350 greeting cards entirely client-side with the Canvas API, including correct Arabic shaping and line breaking.",
        "Ran the whole thing on a serverless Supabase backend with Postgres Row Level Security instead of standing up a server for one evening.",
        "Persisted drafts in localStorage so a guest never lost a message when the venue Wi-Fi dropped mid-typing.",
        "Designed, built and ran it in a compressed timeline against a fixed, immovable event date.",
      ],
      ar: [
        "بنيت توليد بطاقات بدقة 1080×1350 داخل المتصفح عبر Canvas API، مع ضبط اتصال الحروف العربية وتوزيع الأسطر.",
        "استخدمت Supabase لحفظ البيانات، مع Postgres Row Level Security لضبط الوصول إليها.",
        "حفظت المسودات في localStorage ليستعيد الضيف رسالته إذا انقطع الاتصال أثناء الكتابة.",
        "صمّمت التطبيق وبنيته وجهّزته للاستخدام في موعد الحفل.",
      ],
    },
    caseStudy: {
      problem: {
        ar: "يكتب ضيوف الزفاف تهانيهم ويحفظونها بطاقات دون حساب أو تثبيت تطبيق.",
        en: "Let wedding guests write a greeting and save a card without an account or app.",
      },
      role: {
        ar: "صمّمت التطبيق وطوّرت توليد البطاقات وحفظ المسودات، وجهّزته للحفل.",
        en: "Designed and built the app, card rendering and draft storage, and ran it for the event.",
      },
      outcome: {
        ar: "تطبيق استُخدم في حفل زفاف حقيقي، وجمع أكثر من 50 تهنئة.",
        en: "An app used at a real wedding, where it collected more than 50 greetings.",
      },
      process: {
        ar: [
          "صمّمت مسارًا يبدأ بمسح رمز QR وينتهي ببطاقة تهنئة.",
          "بنيت توليد البطاقات داخل المتصفح عبر Canvas.",
          "ضبطت الحروف العربية وكسر الأسطر، وحفظت المسودات محليًا.",
          "شغّلت التطبيق للحفل ضمن الموعد المحدد.",
        ],
        en: [
          "Designed a flow from scanning a QR code to creating a greeting card.",
          "Built card rendering in the browser with Canvas.",
          "Handled Arabic shaping and line breaks, and persisted drafts locally.",
          "Ran the app for the wedding within its fixed deadline.",
        ],
      },
      challenge: {
        ar: "موعد حفل ثابت، ورسائل يجب ألا تضيع عند انقطاع شبكة القاعة.",
        en: "A fixed event date, with messages that must survive interrupted venue Wi-Fi.",
      },
      decision: {
        ar: "ولّدت البطاقات داخل المتصفح وحفظت المسودات في localStorage. استخدمت Supabase للخدمات الخلفية لتجنّب تجهيز خادم لحفل واحد.",
        en: "Rendered cards in the browser and stored drafts in localStorage. Used Supabase for the backend to avoid provisioning a server for one event.",
      },
    },
    stack: [
      "Next.js",
      "React 19",
      "TypeScript",
      "Supabase",
      "Canvas API",
      "Tailwind CSS",
      "Vercel",
    ],
  },
  {
    slug: "wasl",
    planet: { color: "#ffb04d", art: "wasl", lights: 1.05 },
    name: { ar: "وصل", en: "Wasl" },
    tagline: {
      ar: "النقل والسكن الطلابي، في مكان واحد.",
      en: "Student transport and accommodation, in one place.",
    },
    title: {
      en: "Wasl - Student Transportation & Accommodation Platform",
      ar: "وصل - منصة النقل والسكن الطلابي",
    },
    kind: { en: "Graduation Project", ar: "مشروع التخرج" },
    period: { en: "2025 - 2026", ar: "2025 - 2026" },
    status: "completed",
    summary: {
      en: "A student-focused mobile platform combining university buses, private drivers and shared housing, with booking, online payments, a wallet, notifications and ratings.",
      ar: "منصة جوال تجمع الحافلات الجامعية والسائقين والسكن المشترك للطلاب، مع الحجز والدفع الإلكتروني والمحفظة والتنبيهات والتقييمات.",
    },
    highlights: {
      en: [
        "Turned Figma designs and the SRS documentation into Flutter screens for three roles: Student, Provider and Admin, covering booking, ratings and service management.",
        "Connected the app to the Spring Boot REST API through one shared ApiClient and JSON models, with JWT-based routing in GoRouter.",
        "Managed app state with Provider across the booking and user flows, and supported QA testing.",
        "The platform includes online payments, a wallet, real-time notifications and ratings, with separate Student, Provider and Admin roles.",
      ],
      ar: [
        "حوّلت تصاميم Figma ووثيقة المتطلبات SRS إلى شاشات Flutter لثلاثة أدوار: الطالب والمزوّد والمشرف، تغطي الحجز والتقييم وإدارة الخدمات.",
        "ربطت التطبيق بواجهات Spring Boot عبر ApiClient مشترك ونماذج JSON، مع تنقّل يعتمد على JWT في GoRouter.",
        "أدرت حالة التطبيق بـ Provider في مسارات الحجز والمستخدم، وشاركت في اختبار الجودة.",
        "تضم المنصة الدفع الإلكتروني والمحفظة والتنبيهات الفورية والتقييمات، بأدوار مستقلة للطالب والمزوّد والمشرف.",
      ],
    },
    caseStudy: {
      problem: {
        ar: "منصة تجمع خدمات النقل والسكن للطلاب، مع الحجز والتقييم وإدارة الخدمات.",
        en: "Transport and housing are fragmented across platforms that do not fully address student needs around availability, cost and clear booking flows.",
      },
      role: {
        ar: "بنيت قرابة 30 شاشة Flutter من تصاميم Figma، وربطتها بواجهات Spring Boot، وأدرت حالة التطبيق بـ Provider.",
        en: "Built about 30 Flutter screens from Figma designs, connected them to the Spring Boot API and managed app state with Provider.",
      },
      outcome: {
        ar: "مشروع تخرج جماعي للنقل والسكن الطلابي، اكتمل نهاية الفصل الثاني من العام الدراسي 2025–2026، ويشمل الحجز والدفع والمحفظة والتقييمات.",
        en: "A team graduation project completed at the end of semester two, 2025–2026, combining student transport and housing with booking, payments, a wallet and ratings.",
      },
      process: {
        ar: [
          "انطلقت من تصاميم Figma ووثيقة المتطلبات SRS.",
          "بنيت شاشات Flutter لأدوار الطالب والمزوّد والمشرف.",
          "ربطت الشاشات بواجهات Spring Boot عبر ApiClient مشترك ونماذج JSON.",
          "نفّذت مسارات الحجز، وأدرت الحالة بـ Provider والتنقّل بـ GoRouter وJWT، وشاركت في اختبار الجودة.",
        ],
        en: [
          "Worked from the Figma designs and SRS documentation.",
          "Built Flutter screens for Student, Provider and Admin roles.",
          "Connected screens to the Spring Boot API through a shared ApiClient and JSON models.",
          "Implemented the booking flows, managed state with Provider and routing with GoRouter and JWT, and supported QA testing.",
        ],
      },
      challenge: {
        ar: "جمع خدمات النقل والسكن والحجز والدفع في مسارات واضحة لثلاثة أدوار، مع ربط واجهة الجوال بالخدمات الخلفية.",
        en: "Bring transport, housing, booking and payments into clear flows for three user roles, connecting the mobile interface to backend services.",
      },
      decision: {
        ar: "بنيت واجهة Flutter فوق واجهات REST في Spring Boot وفق تصميم المشروع. مساهمتي تشمل الواجهة والتكامل ومسارات الحجز ضمن عمل الفريق.",
        en: "Built Flutter flows over the project’s Spring Boot REST APIs. My contribution covers the interface, integration and booking workflows within the team.",
      },
    },
    stack: [
      "Flutter",
      "Dart",
      "Provider",
      "GoRouter",
      "Figma",
      "Spring Boot",
      "Java",
      "REST APIs",
      "PostgreSQL",
      "Supabase",
      "Flyway",
      "Moyasar",
      "Git",
      "Agile/Scrum",
    ],
  },
  {
    slug: "h2o-calm",
    planet: { color: "#35dcf2", art: "irtiwa", shine: 0.9 },
    name: { ar: "ارتواء", en: "Irtiwa" },
    tagline: { ar: "كل رشفة، خطوة لهدفك.", en: "Every sip, a little closer." },
    title: {
      en: "Irtiwa - Daily Water Intake Tracker",
      ar: "ارتواء - متابعة شرب الماء",
    },
    kind: { en: "iOS Application", ar: "تطبيق iOS" },
    period: { en: "2026", ar: "2026" },
    status: "activeDevelopment",
    summary: {
      en: "A bilingual iOS app for tracking water intake and bottles, with an adjustable daily goal, reminders and widgets. Data stays on the device, with no account required.",
      ar: "تطبيق عربي وإنجليزي لمتابعة شرب الماء والعلب، مع هدف يومي قابل للتعديل وتذكيرات وويدجت. البيانات محلية، دون حساب.",
    },
    highlights: {
      en: [
        "Designed the app in Figma, and learned Swift and SwiftUI while building it.",
        "Persisted entries locally so progress survives across sessions.",
        "Calculates daily water needs, tracks bottles, and adds reminders and a home screen widget.",
      ],
      ar: [
        "صمّمت التطبيق في Figma، وتعلّمت Swift وSwiftUI ذاتيًا أثناء بنائه.",
        "حفظت الإدخالات محليًا ليبقى تقدّم المستخدم محفوظًا بين الجلسات.",
        "يحسب التطبيق الاحتياج اليومي من الماء ويتابع العلب، مع تذكيرات وويدجت للشاشة الرئيسية.",
      ],
    },
    caseStudy: {
      problem: {
        ar: "يساعدك على تسجيل شرب الماء ومتابعة العلب وهدفك اليومي.",
        en: "Log water intake and track a daily goal without losing progress.",
      },
      role: {
        ar: "صمّمت التطبيق في Figma وبنيته بـ SwiftUI: حساب الاحتياج اليومي، ومتابعة العلب، والحفظ المحلي، والتذكيرات والويدجت.",
        en: "Designed the app in Figma and built it with SwiftUI: daily water needs, bottle tracking, local storage, reminders and widgets.",
      },
      outcome: {
        ar: "تطبيق iOS يجمع تسجيل الماء ومتابعة العلب والهدف اليومي، والعمل مستمر.",
        en: "An iOS app combining water logging, bottle tracking and a daily goal, with development ongoing.",
      },
      process: {
        ar: [
          "صمّمت الشاشات في Figma، وتعلّمت Swift وSwiftUI أثناء بناء التطبيق.",
          "بنيت حساب الاحتياج اليومي من الماء وتسجيل الكميات.",
          "حفظت الإدخالات محليًا لاستعادة التقدّم بين الجلسات.",
          "أضفت متابعة العلب والتذكيرات والويدجت.",
        ],
        en: [
          "Designed the screens in Figma, and learned Swift and SwiftUI while building the app.",
          "Built the daily water-need calculation and water-entry tracking.",
          "Persisted entries locally to retain progress across sessions.",
          "Added bottle tracking, reminders and widgets.",
        ],
      },
      challenge: {
        ar: "جمع تسجيل الماء ومتابعة العلب والتقدّم اليومي في تجربة واضحة.",
        en: "Bring water logging, bottle tracking and daily progress into one clear experience.",
      },
      decision: {
        ar: "استخدمت SwiftUI لواجهة iOS وحفظت البيانات محليًا، ليبدأ المستخدم تسجيل الماء دون إنشاء حساب.",
        en: "Used SwiftUI for the iOS interface and kept data local, so users can start logging water without creating an account.",
      },
    },
    stack: ["Swift", "SwiftUI", "Xcode", "Figma", "Local Persistence"],
  },
];

export const galleryProjects = projects.toSorted(
  (a, b) => Number(b.slug === "h2o-calm") - Number(a.slug === "h2o-calm"),
);

export const skillCategories: {
  key: "mobile" | "web" | "backend" | "analysis" | "tools" | "learning";
  name: Localized;
  /** Brand names and abbreviations - never translated. */
  techs: string[];
}[] = [
  {
    key: "mobile",
    name: { en: "Mobile", ar: "الجوال" },
    techs: ["Flutter", "Dart", "Provider", "GoRouter", "Swift", "SwiftUI"],
  },
  {
    key: "web",
    name: { en: "Web", ar: "الويب" },
    techs: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
  },
  {
    key: "backend",
    name: { en: "Backend and data", ar: "الخلفية والبيانات" },
    techs: [
      "Spring Boot",
      "Java",
      "Node.js",
      "Laravel",
      "REST APIs",
      "Supabase",
      "Firebase",
      "PostgreSQL",
      "SQL",
    ],
  },
  {
    key: "analysis",
    name: { en: "Analysis and process", ar: "التحليل والمنهجيات" },
    techs: ["SRS", "UML", "ERD", "Agile (Scrum)", "SDLC"],
  },
  {
    key: "tools",
    name: { en: "Tools and testing", ar: "الأدوات والاختبار" },
    techs: ["Git", "GitHub", "Figma", "Xcode", "Playwright", "pgTAP"],
  },
  {
    key: "learning",
    name: { en: "Learning now", ar: "أتعلّم الآن" },
    techs: ["AI", "Python"],
  },
];

/** The screens inside the Experience Station, nearest first. */
export const stationScreens: {
  id: "experience" | "study" | "certificates" | "skills";
  name: Localized;
  items: Experience[];
}[] = [
  {
    id: "experience",
    name: { en: "Experience", ar: "الخبرات" },
    items: [internship, volunteering],
  },
  {
    id: "study",
    name: { en: "Study and Training", ar: "الدراسة والتدريب" },
    items: [degree, kaust],
  },
  {
    id: "certificates",
    name: { en: "Certificates", ar: "الشهادات" },
    items: certificates,
  },
  {
    id: "skills",
    name: { en: "Skills", ar: "المهارات" },
    items: skillCategories.map(({ key, name, techs }) => ({
      id: key,
      role: name,
      detail: { en: techs.join(", "), ar: techs.join("، ") },
    })),
  },
];
