import lessons6Raw from "./lessons_6.json";
import lessons8Raw from "./lessons_8.json";
import lessons1SecRaw from "./lessons_1sec.json";

export type GradeId = "6-primary" | "8-basic" | "1-secondary";
export type TrimesterId = "t1" | "t2" | "t3";
export type TrimesterName = "الثلاثي الأول" | "الثلاثي الثاني" | "الثلاثي الثالث";
export type InstructionLanguage = "ar" | "fr" | "en";

export interface Lesson {
  id: string;
  gradeId: GradeId;
  subjectId: string;
  subject: string;
  subject_fr?: string;
  trimester: TrimesterName;
  trimesterId: TrimesterId;
  language_of_instruction: InstructionLanguage;
  module?: string;
  title: string;
  title_ar?: string;
  title_fr?: string;
  summary: string;
  rules: string[];
  example?: string;
  explanation_ar?: string;
  common_mistakes?: string;
  durationMinutes: number;
  difficulty: "سهل" | "متوسط" | "متقدم";
  samplePrompt: string;
  source: string;
}

export interface TrimesterContent {
  id: TrimesterId;
  name: TrimesterName;
  lessons: Lesson[];
}

export interface Subject {
  id: string;
  name: string;
  nameFr?: string;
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

export const TRIMESTERS: { id: TrimesterId; name: TrimesterName }[] = [
  { id: "t1", name: "الثلاثي الأول" },
  { id: "t2", name: "الثلاثي الثاني" },
  { id: "t3", name: "الثلاثي الثالث" },
];

interface RawJsonLesson {
  id: string;
  gradeId: GradeId;
  subjectId: string;
  subject: string;
  subject_fr?: string;
  trimester: TrimesterName;
  trimesterId: TrimesterId;
  language_of_instruction: InstructionLanguage;
  module?: string;
  title: string;
  title_ar?: string;
  title_fr?: string;
  summary: string;
  rules: string[];
  example?: string;
  explanation_ar?: string;
  common_mistakes?: string;
  durationMinutes?: number;
  difficulty?: "سهل" | "متوسط" | "متقدم";
  source: string;
}

function normalizeLesson(raw: RawJsonLesson): Lesson {
  const isUpperLang = raw.language_of_instruction === "fr" || raw.language_of_instruction === "en";
  return {
    ...raw,
    durationMinutes: raw.durationMinutes ?? 25,
    difficulty: raw.difficulty ?? "متوسط",
    samplePrompt: isUpperLang
      ? `اشرح لي درس "${raw.title}" خطوة بخطوة مع تبسيط المصطلحات بالعربية وإعطائي تمريناً تطبيقياً.`
      : `اشرح لي درس "${raw.title}" بأسلوب مبسط مع مثال تطبيقي من البرنامج التونسي.`,
  };
}

export const LESSONS_BY_GRADE: Record<GradeId, Lesson[]> = {
  "6-primary": (lessons6Raw as unknown as RawJsonLesson[]).map(normalizeLesson),
  "8-basic": (lessons8Raw as unknown as RawJsonLesson[]).map(normalizeLesson),
  "1-secondary": (lessons1SecRaw as unknown as RawJsonLesson[]).map(normalizeLesson),
};

export const ALL_LESSONS: Lesson[] = [
  ...LESSONS_BY_GRADE["6-primary"],
  ...LESSONS_BY_GRADE["8-basic"],
  ...LESSONS_BY_GRADE["1-secondary"],
];

const SUBJECT_STYLES: Record<
  string,
  Omit<Subject, "id" | "name" | "nameFr" | "trimesters">
> = {
  math: {
    shortDesc: "الحساب، الجبر، الهندسة، الدوال والإحصاء",
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  physics: {
    shortDesc: "الكهرباء، المادة، الميكانيك، الكيمياء والضوء",
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  science: {
    shortDesc: "التغذية، التكاثر، البيئة، المناعة والجيولوجيا",
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  info: {
    shortDesc: "الشبكات، الوسائط المتعددة، الخوارزميات وبايثون",
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
  technology: {
    shortDesc: "التحليل الوظيفي، الرسم التقني والأنظمة الآلية",
    iconName: "cpu",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
  french: {
    shortDesc: "Compréhension, grammaire, conjugaison et expression écrite",
    iconName: "languages",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  english: {
    shortDesc: "Reading comprehension, grammar, vocabulary and writing",
    iconName: "globe",
    accentColor: "bg-sky-600",
    bgSoft: "bg-sky-50",
    borderSoft: "border-sky-200",
    textAccent: "text-sky-700",
  },
  arabic: {
    shortDesc: "النحو والصرف، دراسة النصوص والإنتاج الكتابي",
    iconName: "book",
    accentColor: "bg-amber-600",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-800",
  },
  "history-geo": {
    shortDesc: "التاريخ التونسي والعالمي والمجال الجغرافي",
    iconName: "globe",
    accentColor: "bg-orange-600",
    bgSoft: "bg-orange-50",
    borderSoft: "border-orange-200",
    textAccent: "text-orange-800",
  },
  islamic: {
    shortDesc: "القيم الأخلاقية، العبادات وتحليل النصوص الشرعية",
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  civic: {
    shortDesc: "المواطنة، المؤسسات، الحقوق والواجبات",
    iconName: "book",
    accentColor: "bg-violet-600",
    bgSoft: "bg-violet-50",
    borderSoft: "border-violet-200",
    textAccent: "text-violet-800",
  },
};

function buildSubjectsFromLessons(lessons: Lesson[]): Subject[] {
  const bySubject = new Map<string, Lesson[]>();
  for (const lesson of lessons) {
    const existing = bySubject.get(lesson.subjectId) ?? [];
    existing.push(lesson);
    bySubject.set(lesson.subjectId, existing);
  }

  const subjects: Subject[] = [];
  for (const [subjectId, subLessons] of bySubject.entries()) {
    const first = subLessons[0];
    const style = SUBJECT_STYLES[subjectId] ?? SUBJECT_STYLES.arabic;
    const trimesters: TrimesterContent[] = TRIMESTERS.map((trim) => ({
      id: trim.id,
      name: trim.name,
      lessons: subLessons.filter((l) => l.trimesterId === trim.id),
    }));

    subjects.push({
      id: subjectId,
      name: first.subject,
      nameFr: first.subject_fr,
      ...style,
      trimesters,
    });
  }
  return subjects;
}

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
    subjects: buildSubjectsFromLessons(LESSONS_BY_GRADE["6-primary"]),
  },
  {
    id: "8-basic",
    name: "السنة الثامنة أساسي",
    shortLabel: "8 أساسي",
    badge: "المرحلة الإعدادية",
    description:
      "المواد العلمية والتقنية باللغة الفرنسية المعتمدة في الكتاب المدرسي التونسي مع شرح عربي مبسّط.",
    ageRange: "13 - 14 سنة",
    gradient: "from-sky-500 to-indigo-600",
    subjects: buildSubjectsFromLessons(LESSONS_BY_GRADE["8-basic"]),
  },
  {
    id: "1-secondary",
    name: "السنة الأولى ثانوي",
    shortLabel: "1 ثانوي",
    badge: "جذع مشترك • تعليم ثانوي",
    description:
      "المواد العلمية والتقنية باللغة الفرنسية المعتمدة في البرنامج التونسي مع تبسيط منهجي بالعربية نحو التوجيه.",
    ageRange: "15 - 16 سنة",
    gradient: "from-violet-600 to-purple-700",
    subjects: buildSubjectsFromLessons(LESSONS_BY_GRADE["1-secondary"]),
  },
];

export function getLessonsByGrade(gradeId: string): Lesson[] {
  return LESSONS_BY_GRADE[gradeId as GradeId] ?? LESSONS_BY_GRADE["6-primary"];
}

export function findLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === lessonId);
}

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
