export type GradeId = "6-primary" | "8-basic" | "1-secondary";
export type TrimesterId = "t1" | "t2" | "t3";

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  durationMinutes: number;
  difficulty: "سهل" | "متوسط" | "متقدم";
  samplePrompt: string;
}

export interface TrimesterContent {
  id: TrimesterId;
  name: string;
  lessons: Lesson[];
}

export interface Subject {
  id: string;
  name: string;
  shortDesc: string;
  iconName: "calculator" | "atom" | "leaf" | "book" | "globe" | "cpu" | "languages";
  accentColor: string;
  bgSoft: string;
  borderSoft: string;
  textAccent: string;
  trimesters: TrimesterContent[];
}

export interface GradeLevel {
  id: GradeId;
  name: string;
  shortLabel: string;
  badge: string;
  description: string;
  ageRange: string;
  gradient: string;
  subjects: Subject[];
}

export const TRIMESTERS: { id: TrimesterId; name: string }[] = [
  { id: "t1", name: "الثلاثي الأول" },
  { id: "t2", name: "الثلاثي الثاني" },
  { id: "t3", name: "الثلاثي الثالث" },
];

export const GRADES: GradeLevel[] = [
  {
    id: "6-primary",
    name: "السنة السادسة ابتدائي",
    shortLabel: "6 ابتدائي",
    badge: "التحضير لمناظرة السيزيام",
    description:
      "تبسيط المفاهيم الأساسية وبناء الثقة لحلّ المسائل والمناظرات خطوة بخطوة.",
    ageRange: "11 - 12 سنة",
    gradient: "from-teal-500 to-emerald-600",
    subjects: [
      {
        id: "math",
        name: "الرياضيات",
        shortDesc: "الأعداد الكسرية، التناسبية، الهندسة ومسائل السيزيام",
        iconName: "calculator",
        accentColor: "bg-teal-600",
        bgSoft: "bg-teal-50",
        borderSoft: "border-teal-200",
        textAccent: "text-teal-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "6-math-t1-1",
                title: "الأعداد الصحيحة الطبيعية والعمليات",
                summary: "الجمع والطرح والضرب والقسمة الإقليدية وتفكيك الأعداد.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "بسّط لي درس القسمة الإقليدية مع مثال عددي من الحياة اليومية.",
              },
              {
                id: "6-math-t1-2",
                title: "الأعداد العشرية والمقارنة",
                summary: "كتابة وقراءة الأعداد العشرية والعمليات عليها بدقة.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "كيف أضرب عددين عشريين وأين أضع الفاصلة؟",
              },
              {
                id: "6-math-t1-3",
                title: "التناسبية الطردية ومعامل التناسب",
                summary: "حلّ وضعيات التناسبية بالجدول والطريقة الثلاثية.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي الطريقة الثلاثية في التناسبية بمثال حول شراء الغلال.",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "6-math-t2-1",
                title: "الأعداد الكسرية والاختزال",
                summary: "توحيد المقامات، جمع وطرح وضرب الأعداد الكسرية.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "لماذا نوحّد المقامات عند جمع كسرين؟ أعطني مثالاً سهلاً.",
              },
              {
                id: "6-math-t2-2",
                title: "النسبة المئوية والتخفيضات",
                summary: "حساب النسبة المئوية، الزيادة والتخفيض في المسائل.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "إذا كان سعر محفظة 60 ديناراً وعليها تخفيض 20%، كيف أحسب الثمن الجديد؟",
              },
              {
                id: "6-math-t2-3",
                title: "مساحات ومحيطات الأشكال الهندسية",
                summary: "المربع، المستطيل، المثلث، متوازي الأضلاع والقرص الدائري.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "ما الفرق بين المحيط والمساحة في الدائرة والقرص؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "6-math-t3-1",
                title: "وحدات قيس السعة والحجم والكتل",
                summary: "التحويل بين المتر المكعب واللتر والأجزاء والمضاعفات.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "كيف أحوّل من $m^3$ إلى اللتر بسهولة دون أخطاء؟",
              },
              {
                id: "6-math-t3-2",
                title: "منهجية حلّ مسائل مناظرة السيزيام",
                summary: "استراتيجيات تفكيك المسائل المركبة والبحث عن المعطيات المخفية.",
                durationMinutes: 35,
                difficulty: "متقدم",
                samplePrompt: "درّبني على مسألة مناظرة سيزيام خطوة بخطوة.",
              },
            ],
          },
        ],
      },
      {
        id: "science",
        name: "الإيقاظ العلمي",
        shortDesc: "جسم الإنسان، الدارات الكهربائية، البيئة والطاقة",
        iconName: "leaf",
        accentColor: "bg-emerald-600",
        bgSoft: "bg-emerald-50",
        borderSoft: "border-emerald-200",
        textAccent: "text-emerald-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "6-sci-t1-1",
                title: "التنفس والدورة الدموية عند الإنسان",
                summary: "مسار الهواء في الجهاز التنفسي ودور القلب في ضخ الدم.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "اشرح لي رحلة الهواء داخل الرئتين بأسلوب مبسط.",
              },
              {
                id: "6-sci-t1-2",
                title: "السلاسل والشبكات الغذائية",
                summary: "المنتجون والمستهلكون والمفككون والتوازن البيئي.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "ما هو دور الكائنات المفككة في السلسلة الغذائية؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "6-sci-t2-1",
                title: "الدارة الكهربائية البسيطة",
                summary: "المولد، القاطعة، المصباح، النواقل والعوازل.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "متى يضيء المصباح في الدارة الكهربائية ومتى ينطفئ؟",
              },
              {
                id: "6-sci-t2-2",
                title: "تحولات المادة وحالاتها",
                summary: "الانصهار، التبخر، التكثف والتجمد.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "أعطني أمثلة من المنزل على التبخر والتكثف.",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "6-sci-t3-1",
                title: "التربة وحمايتها من التصحر",
                summary: "مكونات التربة وأسباب انجرافها وطرق المحافظة عليها.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "كيف نساهم في حماية التربة من الانجراف في تونس؟",
              },
            ],
          },
        ],
      },
      {
        id: "arabic",
        name: "اللغة العربية",
        shortDesc: "النحو والصرف، فهم المقروء والإنتاج الكتابي",
        iconName: "book",
        accentColor: "bg-amber-600",
        bgSoft: "bg-amber-50",
        borderSoft: "border-amber-200",
        textAccent: "text-amber-800",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "6-ar-t1-1",
                title: "الفعل المجرد والمزيد",
                summary: "التمييز بين أحرف الزيادة والأحرف الأصلية للفعل.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "كيف أميّز بين الفعل المجرد والفعل المزيد؟",
              },
              {
                id: "6-ar-t1-2",
                title: "إنتاج نص سردي متكامل",
                summary: "بناء الوضع الابتدائي، سياق التحول، والوضع النهائي.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "ساعدني في كتابة مقدمة جميلة لقصة قصيرة.",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "6-ar-t2-1",
                title: "النواسخ الفعلية والحرفية",
                summary: "كان وأخواتها وإنّ وأخواتها وتأثيرها على المبتدأ والخبر.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "لخّص لي عمل كان وأخواتها وإنّ وأخواتها في جدول بسيط.",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "6-ar-t3-1",
                title: "الحال والتمييز",
                summary: "التفريق بين الحال والتمييز وإعرابهما.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "كيف أفرّق بسهولة بين الحال والتمييز في الجملة؟",
              },
            ],
          },
        ],
      },
      {
        id: "french",
        name: "اللغة الفرنسية",
        shortDesc: "Grammaire, conjugaison et production écrite",
        iconName: "languages",
        accentColor: "bg-indigo-600",
        bgSoft: "bg-indigo-50",
        borderSoft: "border-indigo-200",
        textAccent: "text-indigo-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "6-fr-t1-1",
                title: "Le présent de l'indicatif",
                summary: "تصريف أفعال المجموعات الثلاث في الحاضر.",
                durationMinutes: 20,
                difficulty: "سهل",
                samplePrompt: "اشرح لي قاعدة تصريف أفعال المجموعة الأولى والثانية في الحاضر.",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "6-fr-t2-1",
                title: "Le passé composé",
                summary: "اختيار المساعد être أو avoir والتطابق.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "ما هي الأفعال التي تُصرّف مع المساعد être في الماضي المركب؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "6-fr-t3-1",
                title: "Rédiger un court récit",
                summary: "كتابة فقرة سردية بسيطة ومترابطة بالفرنسية.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "علّمني جملاً مفيدة لبدء قصة قصيرة بالفرنسية.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "8-basic",
    name: "السنة الثامنة أساسي",
    shortLabel: "8 أساسي",
    badge: "المرحلة الإعدادية",
    description:
      "ترسيخ المنهجية العلمية والرياضية والاستعداد الأمثل للمرحلة الإعدادية العليا.",
    ageRange: "13 - 14 سنة",
    gradient: "from-sky-500 to-indigo-600",
    subjects: [
      {
        id: "math",
        name: "الرياضيات",
        shortDesc: "الأعداد النسبية، المعادلات، التناظر المركزي والهندسة",
        iconName: "calculator",
        accentColor: "bg-sky-600",
        bgSoft: "bg-sky-50",
        borderSoft: "border-sky-200",
        textAccent: "text-sky-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "8-math-t1-1",
                title: "الأعداد الصحيحة النسبية (Z) والقوى",
                summary: "العمليات على الأعداد السالبة والموجبة وخواص القوى.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي قواعد الإشارات في ضرب وقسمة الأعداد النسبية.",
              },
              {
                id: "8-math-t1-2",
                title: "المستقيمات المعتبرة في المثلث",
                summary: "الموسط العمودي، المنصف، الارتفاع والموسّط ومراكزها.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "ما الفرق بين الموسط العمودي والارتفاع في المثلث؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "8-math-t2-1",
                title: "الأعداد الكسرية النسبية (Q)",
                summary: "الجمع والطرح والضرب والقسمة والمقلوب في Q.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "كيف أحسب عبارة تحتوي على كسور موجبة وسالبة؟",
              },
              {
                id: "8-math-t2-2",
                title: "المعادلات من الدرجة الأولى بمجهول واحد",
                summary: "حل معادلات من الشكل $ax + b = cx + d$ وترييض المسائل.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "حل معي المعادلة $3x - 5 = x + 7$ خطوة بخطوة.",
              },
              {
                id: "8-math-t2-3",
                title: "التناظر المركزي ومتوازي الأضلاع",
                summary: "خواص التناظر المركزي والبرهنة على متوازي الأضلاع.",
                durationMinutes: 30,
                difficulty: "متقدم",
                samplePrompt: "كيف أبرهن أن رباعياً هو متوازي أضلاع باستعمال القطرين؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "8-math-t3-1",
                title: "الإحصاء والتمثيلات البيانية",
                summary: "التكرار، التواتر، المعدل الحسابي والمدرج التكراري.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "كيف أحسب المعدل الحسابي لسلسلة إحصائية؟",
              },
              {
                id: "8-math-t3-2",
                title: "الموشور القائم والأسطوانة الدائرية",
                summary: "حساب المساحة الجانبية والكلية والحجم.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "ما هي قاعدة حساب حجم الأسطوانة الدائرية؟",
              },
            ],
          },
        ],
      },
      {
        id: "physics",
        name: "العلوم الفيزيائية",
        shortDesc: "الكهرباء، الكتلة الحجمية، التفاعل الكيميائي والضوء",
        iconName: "atom",
        accentColor: "bg-indigo-600",
        bgSoft: "bg-indigo-50",
        borderSoft: "border-indigo-200",
        textAccent: "text-indigo-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "8-phy-t1-1",
                title: "الكتلة الحجمية والكثافة",
                summary: "العلاقة $\\rho = \\frac{m}{V}$ وتطبيقاتها في الطفو والغوص.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي قانون الكتلة الحجمية ووحداتها الدولية.",
              },
              {
                id: "8-phy-t1-2",
                title: "النموذج الذري والجزيئي",
                summary: "الفرق بين الذرة والجزيئة والتمثيل الرمزي.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "ما الفرق بين الذرة والجزيئة بأمثلة كيميائية بسيطة؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "8-phy-t2-1",
                title: "شدة التيار الكهربائي والتوتر",
                summary: "قانون العقد وقانون إضافية التوترات واستعمال الأمبيرمتر والفولطمتر.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "كيف نقيس شدة التيار في دارة على التوازي؟",
              },
              {
                id: "8-phy-t2-2",
                title: "التفاعل الكيميائي وانحفاظ الكتلة",
                summary: "المتفاعلات والنواتج وموازنة معادلة كيميائية بسيطة.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "لماذا تنحفظ الكتلة أثناء التفاعل الكيميائي؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "8-phy-t3-1",
                title: "انتشار الضوء وتبدده",
                summary: "الانتشار المستقيمي للضوء، الظل والظليل والألوان.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "كيف يتكوّن الظل المحمول والظليل؟",
              },
            ],
          },
        ],
      },
      {
        id: "science",
        name: "علوم الحياة والأرض",
        shortDesc: "الهضم والامتصاص، الدوران، الإطراح والجهاز العصبي",
        iconName: "leaf",
        accentColor: "bg-emerald-600",
        bgSoft: "bg-emerald-50",
        borderSoft: "border-emerald-200",
        textAccent: "text-emerald-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "8-svt-t1-1",
                title: "الهضم والتحولات الكيميائية للأغذية",
                summary: "دور الأنزيمات الهاضمة وتحوّل المغذيات إلى مواد بسيطة.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "ما دور اللعاب والعصارة المعدية في هضم الأغذية؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "8-svt-t2-1",
                title: "الدوران والقلب والأوعية الدموية",
                summary: "الدورة الدموية الصغرى والكبرى ومكونات الدم.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "قارن لي بين الدورة الدموية الصغرى والكبرى.",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "8-svt-t3-1",
                title: "الجهاز العصبي والانعكاس الشوكي",
                summary: "السيالة العصبية، القوس الانعكاسية وسلامة الجهاز العصبي.",
                durationMinutes: 30,
                difficulty: "متقدم",
                samplePrompt: "ما هي العناصر المتدخلة في الانعكاس الشوكي؟",
              },
            ],
          },
        ],
      },
      {
        id: "arabic",
        name: "اللغة العربية",
        shortDesc: "الصرف والنحو، تحليل النصوص والكتابة الحجاجية",
        iconName: "book",
        accentColor: "bg-amber-600",
        bgSoft: "bg-amber-50",
        borderSoft: "border-amber-200",
        textAccent: "text-amber-800",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "8-ar-t1-1",
                title: "المشتقات: اسم الفاعل واسم المفعول",
                summary: "صياغة اسم الفاعل واسم المفعول من الثلاثي وغير الثلاثي.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "كيف أصوغ اسم الفاعل واسم المفعول من الفعل غير الثلاثي؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "8-ar-t2-1",
                title: "أسلوب الشرط وأدواته",
                summary: "أدوات الشرط الجازمة وغير الجازمة وإعراب جملة الشرط.",
                durationMinutes: 25,
                difficulty: "متوسط",
                samplePrompt: "ما الفرق بين أدوات الشرط الجازمة وغير الجازمة؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "8-ar-t3-1",
                title: "منهجية المقال التفسيري والحجاجي",
                summary: "بناء الأطروحة، الحجج والأمثلة والاستنتاج.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "كيف أبني فقرة حجاجية متماسكة؟",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "1-secondary",
    name: "السنة الأولى ثانوي",
    shortLabel: "1 ثانوي",
    badge: "جذع مشترك - التعليم الثانوي",
    description:
      "بناء الأساس العلمي المتين في الرياضيات، الفيزياء، العلوم والإعلامية نحو التوجيه.",
    ageRange: "15 - 16 سنة",
    gradient: "from-violet-600 to-purple-700",
    subjects: [
      {
        id: "math",
        name: "الرياضيات",
        shortDesc: "المجالات والقيمة المطلقة، الأشعة، الدوال والهندسة التحليلية",
        iconName: "calculator",
        accentColor: "bg-violet-600",
        bgSoft: "bg-violet-50",
        borderSoft: "border-violet-200",
        textAccent: "text-violet-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "1s-math-t1-1",
                title: "المجموعات العددية والمجالات في R",
                summary: "الترتيب في $\\mathbb{R}$، الحصر، التقاطع والاتحاد.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي الفرق بين المجال المفتوح والمغلق وكيفية إيجاد تقاطعهما.",
              },
              {
                id: "1s-math-t1-2",
                title: "القيمة المطلقة والمسافة",
                summary: "حل معادلات ومتراجحات تتضمن $|x - a| \\le r$.",
                durationMinutes: 35,
                difficulty: "متقدم",
                samplePrompt: "كيف أحل المتراجحة $|x - 2| \\le 3$ هندسياً وجبرياً؟",
              },
              {
                id: "1s-math-t1-3",
                title: "الحساب الشعاعي في المستوي",
                summary: "تساوي شعاعين، علاقة شال، والارتباط الخطي.",
                durationMinutes: 40,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي علاقة شال وكيف أستعملها في البرهان الشعاعي.",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "1s-math-t2-1",
                title: "الدوال الخطية والدوال التآلفية",
                summary: "تحديد العبارة الجبرية، اتجاه التغير والتمثيل البياني.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "كيف أجد عبارة دالة تآلفية انطلاقاً من نقطتين على تمثيلها البياني؟",
              },
              {
                id: "1s-math-t2-2",
                title: "معادلة المستقيم في معلم",
                summary: "معامل التوجيه، شرط التوازي والتعامد بين مستقيمين.",
                durationMinutes: 35,
                difficulty: "متقدم",
                samplePrompt: "كيف نتحقق من توازي مستقيمين من معادلتيهما الديكارتيتين؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "1s-math-t3-1",
                title: "المتراجحات ودراسة الإشارة",
                summary: "جدول إشارة عبارة من الدرجة الأولى وجداء عبارات.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "علّمني رسم جدول الإشارة لحلّ المتراجحة $(2x-4)(x+1) \\ge 0$.",
              },
              {
                id: "1s-math-t3-2",
                title: "الإحصاء والاحتمالات",
                summary: "التشتت، الانحراف المعياري والتجارب العشوائية البسيطة.",
                durationMinutes: 30,
                difficulty: "سهل",
                samplePrompt: "ما معنى الوسيط والربعيات في سلسلة إحصائية؟",
              },
            ],
          },
        ],
      },
      {
        id: "physics",
        name: "العلوم الفيزيائية والكيمياء",
        shortDesc: "المول، بنية الذرة، القوى والطاقة والتيار المستمر",
        iconName: "atom",
        accentColor: "bg-indigo-600",
        bgSoft: "bg-indigo-50",
        borderSoft: "border-indigo-200",
        textAccent: "text-indigo-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "1s-phy-t1-1",
                title: "كمية المادة والمول",
                summary: "الكتلة المولية، عدد أفوغادرو والعلاقة $n = \\frac{m}{M}$.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي مفهوم المول وكيف أحسب كمية المادة.",
              },
              {
                id: "1s-phy-t1-2",
                title: "بنية الذرة والجدول الدوري",
                summary: "البروتونات والنيوترونات والإلكترونات والتوزيع الإلكتروني.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "كيف أحدد موقع عنصر كيميائي في الجدول الدوري من عدده الذري $Z$؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "1s-phy-t2-1",
                title: "القوة وتوازن جسم صلب",
                summary: "تمثيل القوى، الثقل $P = m \\cdot g$ وردّ فعل السطح.",
                durationMinutes: 35,
                difficulty: "متقدم",
                samplePrompt: "ما هي شروط توازن جسم خاضع لقوتين أو ثلاث قوى؟",
              },
              {
                id: "1s-phy-t2-2",
                title: "المحاليل المائية والتركيز المولي",
                summary: "حساب التركيز المولي $C = \\frac{n}{V}$ وعملية التمديد.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "ما هي علاقة التمديد $C_1 V_1 = C_2 V_2$ ومتى نستعملها؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "1s-phy-t3-1",
                title: "قانون أوم للناقل الأومي والمولد",
                summary: "المنحنى المميّز للناقل الأومي واستطاعة التحويل الكهربائي.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "كيف أستنتج قيمة المقاومة $R$ من البيان $U = f(I)$؟",
              },
            ],
          },
        ],
      },
      {
        id: "science",
        name: "علوم الحياة والأرض",
        shortDesc: "الخلية، الانقسام الخلوي، التركيب الضوئي والنظام البيئي",
        iconName: "leaf",
        accentColor: "bg-emerald-600",
        bgSoft: "bg-emerald-50",
        borderSoft: "border-emerald-200",
        textAccent: "text-emerald-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "1s-svt-t1-1",
                title: "الخلية الحيوانية والنباتية",
                summary: "العضيات الخلوية ودور النواة والميتوكوندريا والصانعات الخضراء.",
                durationMinutes: 30,
                difficulty: "سهل",
                samplePrompt: "ما الفروق الأساسية بين الخلية النباتية والخلية الحيوانية؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "1s-svt-t2-1",
                title: "التركيب الضوئي وإنتاج المادة العضوية",
                summary: "معادلة التركيب الضوئي والعوامل المؤثرة فيه.",
                durationMinutes: 30,
                difficulty: "متوسط",
                samplePrompt: "اشرح لي المراحل الكبرى للتركيب الضوئي ودور اليخضور.",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "1s-svt-t3-1",
                title: "النظام البيئي وتدفق الطاقة",
                summary: "الأهرام البيئية، دورة الكربون والتنوع البيولوجي.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "لماذا تتناقص الطاقة عند الانتقال من مستوى غذائي إلى آخر؟",
              },
            ],
          },
        ],
      },
      {
        id: "info",
        name: "الإعلامية",
        shortDesc: "الخوارزميات، لغة بايثون وهيكلة البيانات",
        iconName: "cpu",
        accentColor: "bg-cyan-600",
        bgSoft: "bg-cyan-50",
        borderSoft: "border-cyan-200",
        textAccent: "text-cyan-700",
        trimesters: [
          {
            id: "t1",
            name: "الثلاثي الأول",
            lessons: [
              {
                id: "1s-inf-t1-1",
                title: "تمثيل الأعداد والنظام الثنائي",
                summary: "التحويل بين النظام العشري والثنائي والست عشري.",
                durationMinutes: 25,
                difficulty: "سهل",
                samplePrompt: "كيف أحوّل العدد 45 من النظام العشري إلى النظام الثنائي؟",
              },
            ],
          },
          {
            id: "t2",
            name: "الثلاثي الثاني",
            lessons: [
              {
                id: "1s-inf-t2-1",
                title: "الهياكل الشرطية والتكرارية في بايثون",
                summary: "استعمال if / elif / else وحلقات for و while.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "متى أستعمل حلقة for ومتى أستعمل while في بايثون؟",
              },
            ],
          },
          {
            id: "t3",
            name: "الثلاثي الثالث",
            lessons: [
              {
                id: "1s-inf-t3-1",
                title: "الجداول والمصفوفات",
                summary: "تخزين القوائم والبحث عن أكبر قيمة وحساب المعدل.",
                durationMinutes: 35,
                difficulty: "متوسط",
                samplePrompt: "اكتب لي خوارزمية مبسطة للبحث عن أكبر عدد في قائمة.",
              },
            ],
          },
        ],
      },
    ],
  },
];

export function getGradeById(gradeId: string): GradeLevel | undefined {
  return GRADES.find((g) => g.id === gradeId);
}

export function getSubjectById(
  gradeId: string,
  subjectId: string
): Subject | undefined {
  return getGradeById(gradeId)?.subjects.find((s) => s.id === subjectId);
}

export function getLessonById(
  gradeId: string,
  subjectId: string,
  lessonId: string
) {
  const subject = getSubjectById(gradeId, subjectId);
  if (!subject) return undefined;
  for (const trimester of subject.trimesters) {
    const lesson = trimester.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      return { lesson, trimester };
    }
  }
  return undefined;
}
