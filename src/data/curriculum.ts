import grade6AnnualRaw from "../../data/التوزيع_السنوي_السنة_السادسة_ابتدائي_تونس.json";
import grade8AnnualRaw from "../../data/التوزيع_السنوي_السنة_الثامنة_أساسي_تونس.json";
import grade1SecAnnualRaw from "../../data/التوزيع_السنوي_السنة_الأولى_ثانوي_تونس.json";

export type GradeId = "6-primary" | "8-basic" | "1-secondary";
export type LevelId = "6eme_primaire" | "8eme_base" | "1ere_secondaire";
export type TrimesterId = "t1" | "t2" | "t3";
export type TrimesterKey =
  | "الثلاثي الأول (1er Trimestre)"
  | "الثلاثي الثاني (2ème Trimestre)"
  | "الثلاثي الثالث (3ème Trimestre)";
export type TrimesterName = "الثلاثي الأول" | "الثلاثي الثاني" | "الثلاثي الثالث";
export type InstructionLanguage = "ar" | "fr" | "en";
export type TextDirection = "rtl" | "ltr";

/**
 * البنية الخام الدقيقة لملفات التوزيع السنوي الثلاثة في مجلد data/
 */
export type RawAxisValue = string | string[];
export type RawTrimesterAxes = Record<string, RawAxisValue>;

export interface RawAnnualSubject {
  subject: string;
  trimesters: Record<string, RawTrimesterAxes>;
}

export interface RawAnnualCurriculum {
  title: string;
  subtitle: string;
  source_file: string;
  subjects: RawAnnualSubject[];
}

export interface AxisEntry {
  id: string;
  axisName: string;
  rawValue: RawAxisValue;
  isArray: boolean;
  items: string[];
  dir: TextDirection;
}

/**
 * النموذج الموحّد للدرس/المحور المستخرج حرفياً من ملفات التوزيع السنوي الرسمية
 */
export interface Lesson {
  lesson_id: string;
  id: string;
  gradeId: GradeId;
  level_id: LevelId;
  level_name: string;
  subjectId: string;
  /** الاسم الرسمي للمادة تماماً كما ورد في ملف التوزيع السنوي */
  subject: string;
  trimesterId: TrimesterId;
  trimesterNumber: 1 | 2 | 3;
  trimester: TrimesterKey;
  trimesterShort: TrimesterName;
  language: InstructionLanguage;
  language_of_instruction: InstructionLanguage;
  dir: TextDirection;
  /** عنوان المحور كما ورد حرفياً في الملف */
  title: string;
  axisName: string;
  rawValue: RawAxisValue;
  isArray: boolean;
  /** عناصر الدرس سواء كان قيمة نصية مفردة أو مصفوفة دروس */
  core_concepts: string[];
  /** النص التلخيصي الرسمي للمحور كما ورد في الملف */
  key_rule: string;
  summary: string;
  rules: string[];
  difficulty: "سهل" | "متوسط" | "متقدم";
  durationMinutes: number;
  samplePrompt: string;
  source: string;
}

export interface TrimesterContent {
  id: TrimesterId;
  number: 1 | 2 | 3;
  key: TrimesterKey;
  name: TrimesterName;
  axes: AxisEntry[];
  lessons: Lesson[];
}

export interface Subject {
  id: string;
  /** الاسم الرسمي للمادة تماماً كما هو في ملف JSON */
  name: string;
  language: InstructionLanguage;
  dir: TextDirection;
  hasExplanation: boolean;
  explanationPath: string;
  iconName:
    | "calculator"
    | "atom"
    | "flask"
    | "leaf"
    | "book"
    | "globe"
    | "landmark"
    | "cpu"
    | "wrench"
    | "languages"
    | "scale";
  accentColor: string;
  bgSoft: string;
  borderSoft: string;
  textAccent: string;
  trimesters: TrimesterContent[];
}

export interface GradeLevel {
  id: GradeId;
  levelId: LevelId;
  name: string;
  shortLabel: string;
  officialTitle: string;
  officialSubtitle: string;
  sourceFile: string;
  badge: string;
  description: string;
  gradient: string;
  subjects: Subject[];
}

export const RAW_ANNUAL_DATA: Record<GradeId, RawAnnualCurriculum> = {
  "6-primary": grade6AnnualRaw as unknown as RawAnnualCurriculum,
  "8-basic": grade8AnnualRaw as unknown as RawAnnualCurriculum,
  "1-secondary": grade1SecAnnualRaw as unknown as RawAnnualCurriculum,
};

export const TRIMESTERS: {
  id: TrimesterId;
  number: 1 | 2 | 3;
  key: TrimesterKey;
  name: TrimesterName;
}[] = [
  {
    id: "t1",
    number: 1,
    key: "الثلاثي الأول (1er Trimestre)",
    name: "الثلاثي الأول",
  },
  {
    id: "t2",
    number: 2,
    key: "الثلاثي الثاني (2ème Trimestre)",
    name: "الثلاثي الثاني",
  },
  {
    id: "t3",
    number: 3,
    key: "الثلاثي الثالث (3ème Trimestre)",
    name: "الثلاثي الثالث",
  },
];

const SUBJECT_META_BY_OFFICIAL_NAME: Record<
  string,
  {
    id: string;
    language: InstructionLanguage;
    iconName: Subject["iconName"];
    accentColor: string;
    bgSoft: string;
    borderSoft: string;
    textAccent: string;
  }
> = {
  "اللغة العربية": {
    id: "arabic",
    language: "ar",
    iconName: "book",
    accentColor: "bg-amber-600",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-800",
  },
  "الرياضيات": {
    id: "math",
    language: "ar",
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  Mathématiques: {
    id: "math",
    language: "fr",
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  "الإيقاظ العلمي": {
    id: "science",
    language: "ar",
    iconName: "flask",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  "العلوم الفيزيائية": {
    id: "physics",
    language: "ar",
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  "Sciences Physiques": {
    id: "physics",
    language: "fr",
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  "علوم الحياة والأرض": {
    id: "svt",
    language: "ar",
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  "Sciences de la Vie et de la Terre (SVT)": {
    id: "svt",
    language: "fr",
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  Français: {
    id: "french",
    language: "fr",
    iconName: "languages",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  English: {
    id: "english",
    language: "en",
    iconName: "globe",
    accentColor: "bg-sky-600",
    bgSoft: "bg-sky-50",
    borderSoft: "border-sky-200",
    textAccent: "text-sky-700",
  },
  "التاريخ": {
    id: "history",
    language: "ar",
    iconName: "landmark",
    accentColor: "bg-orange-600",
    bgSoft: "bg-orange-50",
    borderSoft: "border-orange-200",
    textAccent: "text-orange-800",
  },
  "الجغرافيا": {
    id: "geography",
    language: "ar",
    iconName: "globe",
    accentColor: "bg-amber-700",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-900",
  },
  "التربية الإسلامية": {
    id: "islamic_education",
    language: "ar",
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  "التربية المدنية": {
    id: "civic_education",
    language: "ar",
    iconName: "scale",
    accentColor: "bg-violet-600",
    bgSoft: "bg-violet-50",
    borderSoft: "border-violet-200",
    textAccent: "text-violet-800",
  },
  "التربية الإسلامية والمدنية": {
    id: "islamic_civic",
    language: "ar",
    iconName: "scale",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  "التفكير الإسلامي والتربية المدنية": {
    id: "islamic_thinking_civic",
    language: "ar",
    iconName: "scale",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  "التربية التكنولوجية": {
    id: "technology",
    language: "ar",
    iconName: "wrench",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
  Technologie: {
    id: "technology",
    language: "fr",
    iconName: "wrench",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
  "الإعلامية": {
    id: "computer_science",
    language: "ar",
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
  Informatique: {
    id: "computer_science",
    language: "fr",
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
};

const EXPLANATION_SUPPORTED_SUBJECT_IDS = new Set([
  "arabic",
  "math",
  "science",
  "physics",
  "svt",
  "french",
  "english",
  "history",
  "geography",
  "islamic_education",
  "civic_education",
  "islamic_civic",
  "islamic_thinking_civic",
  "technology",
  "computer_science",
]);

/**
 * تحديد لغة المادة الرسمية من اسمها كما ورد في التوزيع السنوي
 */
export function getOfficialSubjectLanguage(
  subjectName: string
): InstructionLanguage {
  const mapped = SUBJECT_META_BY_OFFICIAL_NAME[subjectName]?.language;
  if (mapped) return mapped;
  const arCount = subjectName.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latinCount = subjectName.match(/[A-Za-zÀ-ÿ]/g)?.length ?? 0;
  if (latinCount > arCount) {
    return /english/i.test(subjectName) ? "en" : "fr";
  }
  return "ar";
}

/**
 * ضبط اتجاه العرض التلقائي للمادة أو النص (LTR للفرنسية/الإنجليزية وRTL للعربية)
 */
export function getOfficialSubjectDirection(
  subjectName: string
): TextDirection {
  const lang = getOfficialSubjectLanguage(subjectName);
  return lang === "fr" || lang === "en" ? "ltr" : "rtl";
}

function buildGradeFromOfficialData(config: {
  id: GradeId;
  levelId: LevelId;
  name: string;
  shortLabel: string;
  badge: string;
  gradient: string;
}): GradeLevel {
  const raw = RAW_ANNUAL_DATA[config.id];

  const subjects: Subject[] = raw.subjects.map((rawSubject) => {
    const meta = SUBJECT_META_BY_OFFICIAL_NAME[rawSubject.subject];
    const subjectId = meta?.id ?? rawSubject.subject;
    const language = getOfficialSubjectLanguage(rawSubject.subject);
    const dir = getOfficialSubjectDirection(rawSubject.subject);
    const hasExplanation = EXPLANATION_SUPPORTED_SUBJECT_IDS.has(subjectId);
    const explanationPath = hasExplanation
      ? `/tutor?grade=${config.id}&subject=${subjectId}`
      : "";

    const trimesters: TrimesterContent[] = TRIMESTERS.map((trimMeta) => {
      const rawAxes = rawSubject.trimesters[trimMeta.key] ?? {};
      const entries = Object.entries(rawAxes);

      const axes: AxisEntry[] = entries.map(([axisName, rawValue], idx) => {
        const isArray = Array.isArray(rawValue);
        const items = isArray ? rawValue : [rawValue];
        return {
          id: `${config.id}_${subjectId}_${trimMeta.id}_ax${idx}`,
          axisName,
          rawValue,
          isArray,
          items,
          dir,
        };
      });

      const lessons: Lesson[] = axes.map((axis) => {
        const joinedText = axis.items.join(" • ");
        const difficulty: Lesson["difficulty"] =
          trimMeta.number === 1
            ? "سهل"
            : trimMeta.number === 2
            ? "متوسط"
            : "متقدم";

        return {
          lesson_id: axis.id,
          id: axis.id,
          gradeId: config.id,
          level_id: config.levelId,
          level_name: config.name,
          subjectId,
          subject: rawSubject.subject,
          trimesterId: trimMeta.id,
          trimesterNumber: trimMeta.number,
          trimester: trimMeta.key,
          trimesterShort: trimMeta.name,
          language,
          language_of_instruction: language,
          dir,
          title: axis.axisName,
          axisName: axis.axisName,
          rawValue: axis.rawValue,
          isArray: axis.isArray,
          core_concepts: axis.items,
          key_rule: joinedText,
          summary: joinedText,
          rules: axis.items,
          difficulty,
          durationMinutes: config.id === "1-secondary" ? 35 : 25,
          samplePrompt: `اشرح لي محور "${axis.axisName}" في مادة "${rawSubject.subject}" (${trimMeta.key}) مع تبسيط الدروس المذكورة: ${joinedText}`,
          source: raw.source_file,
        };
      });

      return {
        id: trimMeta.id,
        number: trimMeta.number,
        key: trimMeta.key,
        name: trimMeta.name,
        axes,
        lessons,
      };
    });

    return {
      id: subjectId,
      name: rawSubject.subject,
      language,
      dir,
      hasExplanation,
      explanationPath,
      iconName: meta?.iconName ?? "book",
      accentColor: meta?.accentColor ?? "bg-teal-600",
      bgSoft: meta?.bgSoft ?? "bg-teal-50",
      borderSoft: meta?.borderSoft ?? "border-teal-200",
      textAccent: meta?.textAccent ?? "text-teal-700",
      trimesters,
    };
  });

  return {
    id: config.id,
    levelId: config.levelId,
    name: config.name,
    shortLabel: config.shortLabel,
    officialTitle: raw.title,
    officialSubtitle: raw.subtitle,
    sourceFile: raw.source_file,
    badge: config.badge,
    description: raw.subtitle,
    gradient: config.gradient,
    subjects,
  };
}

export const GRADES: GradeLevel[] = [
  buildGradeFromOfficialData({
    id: "6-primary",
    levelId: "6eme_primaire",
    name: "السادسة ابتدائي",
    shortLabel: "6 ابتدائي",
    badge: "التعليم الابتدائي • 9 مواد",
    gradient: "from-teal-500 to-emerald-600",
  }),
  buildGradeFromOfficialData({
    id: "8-basic",
    levelId: "8eme_base",
    name: "الثامنة أساسي",
    shortLabel: "8 أساسي",
    badge: "التعليم الأساسي • 11 مادة",
    gradient: "from-sky-500 to-indigo-600",
  }),
  buildGradeFromOfficialData({
    id: "1-secondary",
    levelId: "1ere_secondaire",
    name: "الأولى ثانوي جذع مشترك",
    shortLabel: "1 ثانوي",
    badge: "التعليم الثانوي • 11 مادة",
    gradient: "from-violet-600 to-purple-700",
  }),
];

export const LESSONS_BY_GRADE: Record<GradeId, Lesson[]> = {
  "6-primary": GRADES[0].subjects.flatMap((s) =>
    s.trimesters.flatMap((t) => t.lessons)
  ),
  "8-basic": GRADES[1].subjects.flatMap((s) =>
    s.trimesters.flatMap((t) => t.lessons)
  ),
  "1-secondary": GRADES[2].subjects.flatMap((s) =>
    s.trimesters.flatMap((t) => t.lessons)
  ),
};

export const ALL_LESSONS: Lesson[] = [
  ...LESSONS_BY_GRADE["6-primary"],
  ...LESSONS_BY_GRADE["8-basic"],
  ...LESSONS_BY_GRADE["1-secondary"],
];

export function getLessonsByGrade(gradeId: string): Lesson[] {
  return LESSONS_BY_GRADE[gradeId as GradeId] ?? LESSONS_BY_GRADE["6-primary"];
}

export function findLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.lesson_id === lessonId || l.id === lessonId);
}

export function getGradeById(gradeId: string): GradeLevel | undefined {
  return GRADES.find((g) => g.id === gradeId || g.levelId === gradeId);
}

export function getSubjectById(
  gradeId: string,
  subjectId: string
): Subject | undefined {
  const grade = getGradeById(gradeId);
  if (!grade) return undefined;
  return grade.subjects.find(
    (s) => s.id === subjectId || s.name === subjectId
  );
}

export function getLessonById(
  gradeId: string,
  subjectId: string,
  lessonId: string
) {
  const subject = getSubjectById(gradeId, subjectId);
  if (!subject) return undefined;
  for (const trimester of subject.trimesters) {
    const lesson = trimester.lessons.find(
      (l) => l.lesson_id === lessonId || l.id === lessonId
    );
    if (lesson) {
      return { lesson, trimester };
    }
  }
  return undefined;
}
