import lessons6NewRaw from "./lessons_6new.json";
import lessons8NewRaw from "./lessons_8new.json";
import lessons1SecNewRaw from "./lessons_1secnew.json";

export type GradeId = "6-primary" | "8-basic" | "1-secondary";
export type LevelId = "6eme_primaire" | "8eme_base" | "1ere_secondaire";
export type TrimesterId = "t1" | "t2" | "t3";
export type TrimesterName = "الثلاثي الأول" | "الثلاثي الثاني" | "الثلاثي الثالث";
export type InstructionLanguage = "ar" | "fr" | "en";

/**
 * البنية الخام للدرس داخل ملفات المنهاج الجديدة (lessons_*new.json)
 */
export interface CurriculumLessonNode {
  lesson_id: string;
  title: string;
  title_ar?: string;
  trimester?: TrimesterName;
  language?: InstructionLanguage;
  language_of_instruction?: InstructionLanguage;
  core_concepts: string[];
  key_rule: string;
  example?: string;
  explanation_ar?: string;
  common_mistakes?: string;
  source?: string;
}

export interface CurriculumSubjectNode {
  subject_id: string;
  subject_name: string;
  lessons: CurriculumLessonNode[];
}

export interface CurriculumTrimesterNode {
  trimester_number: 1 | 2 | 3;
  trimester_name: TrimesterName;
  subjects: CurriculumSubjectNode[];
}

export interface LevelCurriculumData {
  platform: string;
  level_id: LevelId;
  level_name: string;
  trimesters: CurriculumTrimesterNode[];
}

/**
 * النموذج الموحّد للدرس المستعمل عبر الواجهات وواجهات الذكاء الاصطناعي
 */
export interface Lesson {
  lesson_id: string;
  id: string;
  platform: string;
  level_id: LevelId;
  level_name: string;
  gradeId: GradeId;
  subjectId: string;
  subject: string;
  subject_fr?: string;
  trimester: TrimesterName;
  trimesterId: TrimesterId;
  trimesterNumber: 1 | 2 | 3;
  language: InstructionLanguage;
  language_of_instruction: InstructionLanguage;
  title: string;
  title_ar?: string;
  core_concepts: string[];
  key_rule: string;
  // حقول متوافقة مع مكونات المحادثة والملخصات الحالية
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
  number: 1 | 2 | 3;
  name: TrimesterName;
  lessons: Lesson[];
}

export interface Subject {
  id: string;
  name: string;
  nameFr?: string;
  shortDesc: string;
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
    | "languages";
  accentColor: string;
  bgSoft: string;
  borderSoft: string;
  textAccent: string;
  trimesters: TrimesterContent[];
}

export interface GradeLevel {
  id: GradeId;
  levelId: LevelId;
  platform: string;
  name: string;
  shortLabel: string;
  badge: string;
  description: string;
  ageRange: string;
  gradient: string;
  subjects: Subject[];
}

export const TRIMESTERS: { id: TrimesterId; number: 1 | 2 | 3; name: TrimesterName }[] = [
  { id: "t1", number: 1, name: "الثلاثي الأول" },
  { id: "t2", number: 2, name: "الثلاثي الثاني" },
  { id: "t3", number: 3, name: "الثلاثي الثالث" },
];

export const RAW_CURRICULA: Record<GradeId, LevelCurriculumData> = {
  "6-primary": lessons6NewRaw as unknown as LevelCurriculumData,
  "8-basic": lessons8NewRaw as unknown as LevelCurriculumData,
  "1-secondary": lessons1SecNewRaw as unknown as LevelCurriculumData,
};

const TRIMESTER_ID_BY_NUMBER: Record<number, TrimesterId> = {
  1: "t1",
  2: "t2",
  3: "t3",
};

const SUBJECT_FR_NAMES: Record<string, string> = {
  arabic: "Langue arabe",
  french: "Français",
  english: "Anglais",
  math: "Mathématiques",
  science: "Éveil scientifique",
  svt: "Sciences de la vie et de la terre",
  physics: "Sciences physiques",
  chemistry: "Chimie",
  history: "Histoire",
  geography: "Géographie",
  islamic_education: "Éducation islamique",
  islamic_thinking: "Pensée islamique",
  civic_education: "Éducation civique",
  computer_science: "Informatique",
  technology: "Technologie",
};

const SUBJECT_STYLES: Record<
  string,
  Omit<Subject, "id" | "name" | "nameFr" | "trimesters">
> = {
  arabic: {
    shortDesc: "النحو والصرف، دراسة النصوص والإنتاج الكتابي",
    iconName: "book",
    accentColor: "bg-amber-600",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-800",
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
  math: {
    shortDesc: "الحساب، الجبر، الهندسة، الدوال والإحصاء",
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  science: {
    shortDesc: "جسم الإنسان، الدارة الكهربائية، المادة والبيئة",
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  svt: {
    shortDesc: "Nutrition, reproduction, cellule, écosystèmes et géologie",
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  physics: {
    shortDesc: "Électricité, mécanique, optique, matière et énergie",
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  chemistry: {
    shortDesc: "Atomes, ions, mole, solutions aqueuses et réactions chimiques",
    iconName: "flask",
    accentColor: "bg-purple-600",
    bgSoft: "bg-purple-50",
    borderSoft: "border-purple-200",
    textAccent: "text-purple-700",
  },
  history: {
    shortDesc: "التاريخ التونسي والعربي والعالمي عبر العصور",
    iconName: "landmark",
    accentColor: "bg-orange-600",
    bgSoft: "bg-orange-50",
    borderSoft: "border-orange-200",
    textAccent: "text-orange-800",
  },
  geography: {
    shortDesc: "المجال التونسي والمغاربي والسكان والموارد العالمية",
    iconName: "globe",
    accentColor: "bg-amber-700",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-900",
  },
  islamic_education: {
    shortDesc: "القرآن الكريم، العقيدة، العبادات والأخلاق الإسلامية",
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  islamic_thinking: {
    shortDesc: "المقاصد الشرعية، الاجتهاد، العقل والقيم الإنسانية",
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  civic_education: {
    shortDesc: "المواطنة، الدستور، المؤسسات والحقوق والواجبات",
    iconName: "book",
    accentColor: "bg-violet-600",
    bgSoft: "bg-violet-50",
    borderSoft: "border-violet-200",
    textAccent: "text-violet-800",
  },
  computer_science: {
    shortDesc: "Algorithmique, Python, tableurs, réseaux et développement Web",
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
  technology: {
    shortDesc: "Analyse fonctionnelle, dessin technique, logique et GRAFCET",
    iconName: "wrench",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
};

function inferInstructionLanguage(
  gradeId: GradeId,
  subjectId: string,
  explicit?: InstructionLanguage
): InstructionLanguage {
  if (explicit) return explicit;
  if (subjectId === "french") return "fr";
  if (subjectId === "english") return "en";
  if (
    gradeId === "1-secondary" &&
    ["math", "physics", "chemistry", "svt", "computer_science", "technology"].includes(
      subjectId
    )
  ) {
    return "fr";
  }
  return "ar";
}

function flattenCurriculumLessons(
  gradeId: GradeId,
  curriculum: LevelCurriculumData
): Lesson[] {
  const lessons: Lesson[] = [];

  for (const trim of curriculum.trimesters) {
    const trimesterId = TRIMESTER_ID_BY_NUMBER[trim.trimester_number] ?? "t1";
    const trimesterName = trim.trimester_name;

    for (const sub of trim.subjects) {
      for (const rawLesson of sub.lessons) {
        const lang = inferInstructionLanguage(
          gradeId,
          sub.subject_id,
          rawLesson.language ?? rawLesson.language_of_instruction
        );
        const isUpperLang = lang === "fr" || lang === "en";
        const difficulty: "سهل" | "متوسط" | "متقدم" =
          trim.trimester_number === 3
            ? "متقدم"
            : trim.trimester_number === 1
            ? "سهل"
            : "متوسط";

        lessons.push({
          lesson_id: rawLesson.lesson_id,
          id: rawLesson.lesson_id,
          platform: curriculum.platform,
          level_id: curriculum.level_id,
          level_name: curriculum.level_name,
          gradeId,
          subjectId: sub.subject_id,
          subject: sub.subject_name,
          subject_fr: SUBJECT_FR_NAMES[sub.subject_id],
          trimester: rawLesson.trimester ?? trimesterName,
          trimesterId,
          trimesterNumber: trim.trimester_number,
          language: lang,
          language_of_instruction: lang,
          title: rawLesson.title,
          title_ar: rawLesson.title_ar,
          core_concepts: rawLesson.core_concepts,
          key_rule: rawLesson.key_rule,
          summary: rawLesson.key_rule,
          rules: rawLesson.core_concepts,
          example: rawLesson.example,
          explanation_ar: rawLesson.explanation_ar,
          common_mistakes: rawLesson.common_mistakes,
          durationMinutes: gradeId === "1-secondary" ? 35 : 25,
          difficulty,
          samplePrompt: isUpperLang
            ? `اشرح لي درس "${rawLesson.title}" خطوة بخطوة مع تبسيط المفاهيم الأساسية بالعربية وإعطائي تمريناً تطبيقياً.`
            : `اشرح لي درس "${rawLesson.title}" بأسلوب مبسط مع مثال تطبيقي من البرنامج التونسي.`,
          source: rawLesson.source || "TakiAcademy / CNP",
        });
      }
    }
  }

  return lessons;
}

export const LESSONS_BY_GRADE: Record<GradeId, Lesson[]> = {
  "6-primary": flattenCurriculumLessons("6-primary", RAW_CURRICULA["6-primary"]),
  "8-basic": flattenCurriculumLessons("8-basic", RAW_CURRICULA["8-basic"]),
  "1-secondary": flattenCurriculumLessons("1-secondary", RAW_CURRICULA["1-secondary"]),
};

export const ALL_LESSONS: Lesson[] = [
  ...LESSONS_BY_GRADE["6-primary"],
  ...LESSONS_BY_GRADE["8-basic"],
  ...LESSONS_BY_GRADE["1-secondary"],
];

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
      number: trim.number,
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
    levelId: RAW_CURRICULA["6-primary"].level_id,
    platform: RAW_CURRICULA["6-primary"].platform,
    name: RAW_CURRICULA["6-primary"].level_name,
    shortLabel: "6 ابتدائي",
    badge: "التحضير لمناظرة السيزيام",
    description:
      "جميع مواد السادسة ابتدائي موزّعة على الثلاثيات الثلاث وفق البرنامج الرسمي التونسي.",
    ageRange: "11 - 12 سنة",
    gradient: "from-teal-500 to-emerald-600",
    subjects: buildSubjectsFromLessons(LESSONS_BY_GRADE["6-primary"]),
  },
  {
    id: "8-basic",
    levelId: RAW_CURRICULA["8-basic"].level_id,
    platform: RAW_CURRICULA["8-basic"].platform,
    name: RAW_CURRICULA["8-basic"].level_name,
    shortLabel: "8 أساسي",
    badge: "المرحلة الإعدادية",
    description:
      "جميع المواد الأساسية والعلمية والتقنية باللغة العربية وفق المنهاج الرسمي التونسي (باستثناء الفرنسية والإنجليزية).",
    ageRange: "13 - 14 سنة",
    gradient: "from-sky-500 to-indigo-600",
    subjects: buildSubjectsFromLessons(LESSONS_BY_GRADE["8-basic"]),
  },
  {
    id: "1-secondary",
    levelId: RAW_CURRICULA["1-secondary"].level_id,
    platform: RAW_CURRICULA["1-secondary"].platform,
    name: RAW_CURRICULA["1-secondary"].level_name,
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
  return ALL_LESSONS.find((l) => l.lesson_id === lessonId || l.id === lessonId);
}

export function getGradeById(gradeId: string): GradeLevel | undefined {
  return GRADES.find(
    (g) => g.id === gradeId || g.levelId === gradeId
  );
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
    const lesson = trimester.lessons.find(
      (l) => l.lesson_id === lessonId || l.id === lessonId
    );
    if (lesson) {
      return { lesson, trimester };
    }
  }
  return undefined;
}
