import { isCurriculumReviewPreview } from "@/lib/curriculumPreviewGuard";
import grade6CorrigeRaw from "../../data/6eme_primaire_corrige.json";
import grade8CorrigeRaw from "../../data/8eme_base_corrige.json";
import grade1SecCorrigeRaw from "../../data/1ere_secondaire_corrige.json";
import studentRuntimeRaw from "../../data/curriculum-drafts/student-runtime-curricula-v1.json";
import {
  SEC2_CURRICULUM_PUBLIC,
  type Sec2PublicCurriculum,
} from "./curriculum2Sec";

export type BuiltInGradeId = "6-primary" | "8-basic" | "1-secondary";
export type GradeId = string;
export type LevelId = string;
export type TrimesterId = "t1" | "t2" | "t3" | "unassigned";
export type TrimesterName = "الثلاثي الأول" | "الثلاثي الثاني" | "الثلاثي الثالث" | "غير مثبت";
export type InstructionLanguage = "ar" | "fr" | "en" | "es" | "de" | "it" | "pt" | "ru" | "zh" | "tr";
export type TextDirection = "rtl" | "ltr";

/**
 * البنية الخام للدرس داخل ملفات *_corrige.json في مجلد data/
 */
export interface StudentTrimesterReference {
  trimesters: Array<1 | 2 | 3>;
  sources: Array<{ id: string; url: string; label: string; year: number | null; type: string }>;
  review_date: string;
  note?: string;
}

export interface CorrigeLessonNode {
  trimester_reference?: StudentTrimesterReference;
  order?: number;
  lesson_id: string;
  title: string;
  core_concepts: string[];
  key_rule: string;
  trimester: 0 | 1 | 2 | 3;
  source_id: string;
  source_type: string;
  source_title: string;
  source_url: string | null;
  source_year: number | string | null;
  source_page: number | string | null;
  curriculum_status: string;
  documented_trimester: number | string | null;
  trimester_status: string;
  verified_for_2026_2027: boolean;
  content_verified: boolean;
  teaching_language: InstructionLanguage;
  verification_note: string;
  previous_trimester?: number | string | null;
  previous_title?: string | null;
  alternative_source_id?: string | null;
  worked_example?: string;
  practice?: { question: string; answer: string };
}

export interface CorrigeSubjectNode {
  subject_id: string;
  subject_name: string;
  lessons: CorrigeLessonNode[];
}

export interface CorrigeTrimesterNode {
  trimester_number: 0 | 1 | 2 | 3;
  trimester_name: TrimesterName;
  subjects: CorrigeSubjectNode[];
}

export interface CurriculumDocumentation {
  schema_version: string;
  audit_date: string;
  target_school_year: string;
  status: string;
  sources?: Record<string, unknown>;
  count?: Record<string, unknown>;
  tri_status_counts?: Record<string, number>;
  summary?: string;
  retired_or_replaced_ids?: string[];
  scope?: string;
  integration_warning?: string;
  publication_ready?: boolean;
  official_full_coverage_verified?: boolean;
}

export interface CorrigeCurriculumData {
  subject_order?: string[];
  platform: string;
  level_id: LevelId;
  level_name: string;
  trimesters: CorrigeTrimesterNode[];
  documentation?: CurriculumDocumentation;
}

/**
 * النموذج الموحّد للدرس المستعمل في الواجهات مع الحفاظ على جميع حقول التوثيق
 */
export interface Lesson {
  trimester_reference?: StudentTrimesterReference;
  lesson_id: string;
  id: string;
  platform: string;
  level_id: LevelId;
  level_name: string;
  gradeId: GradeId;
  subjectId: string;
  subject: string;
  trimesterId: TrimesterId;
  trimesterNumber: 0 | 1 | 2 | 3;
  trimester: TrimesterName;
  trimesterShort: TrimesterName;
  key: TrimesterName;
  teaching_language: InstructionLanguage;
  language: InstructionLanguage;
  language_of_instruction: InstructionLanguage;
  dir: TextDirection;
  title: string;
  core_concepts: string[];
  key_rule: string;
  summary: string;
  rules: string[];
  durationMinutes: number;
  difficulty: "سهل" | "متوسط" | "متقدم";
  samplePrompt: string;
  worked_example?: string;
  practice?: { question: string; answer: string };
  // حقول التوثيق والتدقيق المحفوظة من ملفات JSON الجديدة
  source: string;
  source_id: string;
  source_type: string;
  source_title: string;
  source_url: string | null;
  source_year: number | string | null;
  source_page: number | string | null;
  curriculum_status: string;
  documented_trimester: number | string | null;
  trimester_status: string;
  verified_for_2026_2027: boolean;
  content_verified: boolean;
  verification_note: string;
  previous_trimester?: number | string | null;
  previous_title?: string | null;
  alternative_source_id?: string | null;
  // حقول السنة الثانية ثانوي (المسالك والمجالات وحالة التحرير)
  order?: number;
  domain?: string;
  subtopics?: string[];
  explanation_ar?: string;
  lessonStatus?: string;
  trackId?: string | null;
  scope?: "common" | "specialized";
}

export interface TrimesterContent {
  id: TrimesterId;
  number: 0 | 1 | 2 | 3;
  key: TrimesterName;
  name: TrimesterName;
  labelFr?: string;
  lessons: Lesson[];
}

export interface Subject {
  id: string;
  name: string;
  nameFr?: string;
  subtitleAr?: string | null;
  scope?: "common" | "specialized";
  trackId?: string | null;
  language: InstructionLanguage;
  dir: TextDirection;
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
  platform: string;
  name: string;
  shortLabel: string;
  badge: string;
  description: string;
  gradient: string;
  documentation?: CurriculumDocumentation;
  sec2Meta?: Sec2PublicCurriculum;
  subjects: Subject[];
}

export const TRIMESTERS: {
  id: TrimesterId;
  number: 0 | 1 | 2 | 3;
  name: TrimesterName;
}[] = [
  { id: "unassigned", number: 0, name: "غير مثبت" },
  { id: "t1", number: 1, name: "الثلاثي الأول" },
  { id: "t2", number: 2, name: "الثلاثي الثاني" },
  { id: "t3", number: 3, name: "الثلاثي الثالث" },
];

export function matchesLessonTrimester(lesson: Pick<Lesson, "trimesterId" | "trimester" | "trimester_reference">, filter: string): boolean {
  if (filter === "الكل" || lesson.trimesterId === filter || lesson.trimester === filter) return true;
  const number = TRIMESTERS.find(term => term.id === filter || term.name === filter)?.number;
  return number !== undefined && number !== 0 && Boolean(lesson.trimester_reference?.trimesters.includes(number));
}

export function getLessonTrimesterLabel(lesson: Pick<Lesson, "trimester" | "trimester_reference">): string {
  return lesson.trimester_reference?.trimesters.map(n => TRIMESTERS.find(t => t.number === n)?.name).join(" / ") ?? lesson.trimester;
}

export const RAW_CORRIGE_CURRICULA: Record<GradeId, CorrigeCurriculumData> = {
  "6-primary": grade6CorrigeRaw as unknown as CorrigeCurriculumData,
  "8-basic": grade8CorrigeRaw as unknown as CorrigeCurriculumData,
  "1-secondary": grade1SecCorrigeRaw as unknown as CorrigeCurriculumData,
};

const TRIMESTER_ID_BY_NUMBER: Record<number, TrimesterId> = {
  0: "unassigned",
  1: "t1",
  2: "t2",
  3: "t3",
};

const TRIMESTER_NAME_BY_NUMBER: Record<number, TrimesterName> = {
  0: "غير مثبت",
  1: "الثلاثي الأول",
  2: "الثلاثي الثاني",
  3: "الثلاثي الثالث",
};

const SUBJECT_STYLES: Record<
  string,
  Omit<Subject, "id" | "name" | "language" | "dir" | "trimesters">
> = {
  arabic: {
    iconName: "book",
    accentColor: "bg-amber-600",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-800",
  },
  french: {
    iconName: "languages",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  english: {
    iconName: "globe",
    accentColor: "bg-sky-600",
    bgSoft: "bg-sky-50",
    borderSoft: "border-sky-200",
    textAccent: "text-sky-700",
  },
  math: {
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  science: {
    iconName: "flask",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  svt: {
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  physics: {
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  chemistry: {
    iconName: "flask",
    accentColor: "bg-purple-600",
    bgSoft: "bg-purple-50",
    borderSoft: "border-purple-200",
    textAccent: "text-purple-700",
  },
  history: {
    iconName: "landmark",
    accentColor: "bg-orange-600",
    bgSoft: "bg-orange-50",
    borderSoft: "border-orange-200",
    textAccent: "text-orange-800",
  },
  geography: {
    iconName: "globe",
    accentColor: "bg-amber-700",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-900",
  },
  islamic_education: {
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  islamic_thinking: {
    iconName: "book",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  civic_education: {
    iconName: "scale",
    accentColor: "bg-violet-600",
    bgSoft: "bg-violet-50",
    borderSoft: "border-violet-200",
    textAccent: "text-violet-800",
  },
  computer_science: {
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
  technology: {
    iconName: "wrench",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
  // أنماط مواد السنة الثانية ثانوي (16 مادة: 6 مشتركة + 10 اختصاص)
  "2s_arabic": {
    iconName: "book",
    accentColor: "bg-amber-600",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-800",
  },
  "2s_french": {
    iconName: "languages",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  "2s_english": {
    iconName: "globe",
    accentColor: "bg-sky-600",
    bgSoft: "bg-sky-50",
    borderSoft: "border-sky-200",
    textAccent: "text-sky-700",
  },
  "2s_history": {
    iconName: "landmark",
    accentColor: "bg-orange-600",
    bgSoft: "bg-orange-50",
    borderSoft: "border-orange-200",
    textAccent: "text-orange-800",
  },
  "2s_geography": {
    iconName: "globe",
    accentColor: "bg-amber-700",
    bgSoft: "bg-amber-50",
    borderSoft: "border-amber-200",
    textAccent: "text-amber-900",
  },
  "2s_islamic_civic": {
    iconName: "scale",
    accentColor: "bg-cyan-700",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-900",
  },
  "2s_sci_math": {
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  "2s_sci_physics": {
    iconName: "atom",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  "2s_sci_svt": {
    iconName: "leaf",
    accentColor: "bg-emerald-600",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-700",
  },
  "2s_sci_tech": {
    iconName: "wrench",
    accentColor: "bg-slate-700",
    bgSoft: "bg-slate-100",
    borderSoft: "border-slate-300",
    textAccent: "text-slate-800",
  },
  "2s_eco_economie": {
    iconName: "landmark",
    accentColor: "bg-emerald-700",
    bgSoft: "bg-emerald-50",
    borderSoft: "border-emerald-200",
    textAccent: "text-emerald-800",
  },
  "2s_eco_gestion": {
    iconName: "scale",
    accentColor: "bg-violet-600",
    bgSoft: "bg-violet-50",
    borderSoft: "border-violet-200",
    textAccent: "text-violet-800",
  },
  "2s_eco_math": {
    iconName: "calculator",
    accentColor: "bg-teal-600",
    bgSoft: "bg-teal-50",
    borderSoft: "border-teal-200",
    textAccent: "text-teal-700",
  },
  "2s_ti_algo_python": {
    iconName: "cpu",
    accentColor: "bg-cyan-600",
    bgSoft: "bg-cyan-50",
    borderSoft: "border-cyan-200",
    textAccent: "text-cyan-700",
  },
  "2s_ti_sti": {
    iconName: "cpu",
    accentColor: "bg-indigo-600",
    bgSoft: "bg-indigo-50",
    borderSoft: "border-indigo-200",
    textAccent: "text-indigo-700",
  },
  "2s_ti_math_physics": {
    iconName: "atom",
    accentColor: "bg-sky-600",
    bgSoft: "bg-sky-50",
    borderSoft: "border-sky-200",
    textAccent: "text-sky-700",
  },
};

export function buildGrade2Secondary(overrides?: {
  nameOverride?: string;
  shortLabel?: string;
  badge?: string;
  description?: string;
  gradient?: string;
}): GradeLevel {
  const { metadata, subjects: rawSubjects, trimesters: metaTrimesters } =
    SEC2_CURRICULUM_PUBLIC;

  const subjects: Subject[] = rawSubjects.map((sub) => {
    const style = SUBJECT_STYLES[sub.subject_id] ?? SUBJECT_STYLES.arabic;
    const trimesters: TrimesterContent[] = metaTrimesters.map((trimMeta) => {
      const trimesterId = trimMeta.id;
      const trimesterName = trimMeta.label_ar as TrimesterName;
      const rawLessons = [...(sub.trimesters[trimesterId] ?? [])].sort(
        (a, b) => a.order - b.order
      );

      const lessons: Lesson[] = rawLessons.map((l) => ({
        lesson_id: l.lesson_id,
        id: l.lesson_id,
        platform: "Rafiqi Smart",
        level_id: "2eme_secondaire",
        level_name: metadata.grade_level_ar,
        gradeId: "2-secondary",
        subjectId: sub.subject_id,
        subject: sub.name_ar,
        trimesterId,
        trimesterNumber: trimMeta.order,
        trimester: trimesterName,
        trimesterShort: trimesterName,
        key: trimesterName,
        teaching_language: sub.language,
        language: sub.language,
        language_of_instruction: sub.language,
        dir: sub.direction,
        title: l.title,
        core_concepts: l.subtopics,
        key_rule: "",
        summary: l.subtopics.length > 0 ? l.subtopics.join(" • ") : l.domain,
        rules: l.subtopics,
        durationMinutes: 35,
        difficulty:
          trimMeta.order === 1 ? "سهل" : trimMeta.order === 2 ? "متوسط" : "متقدم",
        samplePrompt: `اشرح لي محور "${l.title}" (${l.domain}) في مادة ${sub.name_ar} للسنة الثانية ثانوي بأسلوب مبسط مع أمثلة تطبيقية.`,
        source: `${metadata.authority} (${metadata.source_pdf})`,
        source_id: metadata.id,
        source_type: "unverified_curriculum_reference",
        source_title: `${metadata.authority} • ${metadata.source_pdf}`,
        source_url: null,
        source_year: null,
        source_page: sub.source_page,
        curriculum_status: l.status,
        documented_trimester: null,
        trimester_status: "proposed",
        verified_for_2026_2027: false,
        content_verified: false,
        verification_note: "التوزيع من الملف المرجعي الحالي؛ لم تُثبت مطابقته للبرنامج الرسمي أو توزيع الثلاثيات للسنة 2026-2027. حالة التحرير ليست توثيقاً بيداغوجياً.",
        order: l.order,
        domain: l.domain,
        subtopics: l.subtopics,
        explanation_ar: l.explanation_ar,
        lessonStatus: l.status,
        trackId: sub.track_id,
        scope: sub.scope,
      }));

      return {
        id: trimesterId,
        number: trimMeta.order,
        key: trimesterName,
        name: trimesterName,
        labelFr: trimMeta.label_fr,
        lessons,
      };
    });

    return {
      id: sub.subject_id,
      name: sub.name_ar,
      nameFr: sub.name_fr,
      subtitleAr: sub.subtitle_ar,
      scope: sub.scope,
      trackId: sub.track_id,
      language: sub.language,
      dir: sub.direction,
      ...style,
      trimesters,
    };
  });

  return {
    id: "2-secondary",
    levelId: "2eme_secondaire",
    platform: "Rafiqi Smart",
    name: overrides?.nameOverride || metadata.grade_level_ar,
    shortLabel: overrides?.shortLabel || "2 ثانوي",
    badge: overrides?.badge || "5 شعب • 16 مادة",
    description:
      overrides?.description ||
      "برنامج السنة الثانية ثانوي (تونس) موزّع حسب المسالك والشعب والثلاثيات الثلاث مع إرشادات التوجيه نحو البكالوريا.",
    gradient: overrides?.gradient || "from-emerald-600 to-teal-700",
    sec2Meta: SEC2_CURRICULUM_PUBLIC,
    subjects,
  };
}

export function buildGradeFromCorrige(config: {
  id: GradeId;
  levelId?: LevelId;
  nameOverride?: string;
  shortLabel: string;
  badge: string;
  description: string;
  gradient: string;
  rawOverride?: CorrigeCurriculumData;
}): GradeLevel {
  const raw =
    config.rawOverride ??
    RAW_CORRIGE_CURRICULA[config.id] ?? {
      platform: "Rafiqi Smart",
      level_id: config.levelId ?? config.id,
      level_name: config.nameOverride ?? config.shortLabel,
      trimesters: [],
    };
  const bySubject = new Map<
    string,
    {
      name: string;
      lessonsByTrim: Record<TrimesterId, Lesson[]>;
    }
  >();

  for (const trimNode of raw.trimesters) {
    const trimesterId = TRIMESTER_ID_BY_NUMBER[trimNode.trimester_number] ?? "unassigned";
    const trimesterName =
      TRIMESTER_NAME_BY_NUMBER[trimNode.trimester_number] ??
      "غير مثبت";

    for (const subNode of trimNode.subjects) {
      let bucket = bySubject.get(subNode.subject_id);
      if (!bucket) {
        bucket = {
          name: subNode.subject_name,
          lessonsByTrim: { t1: [], t2: [], t3: [], unassigned: [] },
        };
        bySubject.set(subNode.subject_id, bucket);
      }

      for (const l of subNode.lessons) {
        const lang: InstructionLanguage = l.teaching_language || "ar";
        const dir: TextDirection = lang === "ar" ? "rtl" : "ltr";
        const difficulty: Lesson["difficulty"] =
          trimNode.trimester_number === 1
            ? "سهل"
            : trimNode.trimester_number === 3
            ? "متقدم"
            : "متوسط";

        bucket.lessonsByTrim[trimesterId].push({
          lesson_id: l.lesson_id,
          id: l.lesson_id,
          platform: raw.platform,
          level_id: raw.level_id,
          level_name: raw.level_name,
          gradeId: config.id,
          subjectId: subNode.subject_id,
          subject: subNode.subject_name,
          trimesterId,
          trimesterNumber: trimNode.trimester_number,
          trimester: trimesterName,
          trimesterShort: trimesterName,
          key: trimesterName,
          teaching_language: lang,
          language: lang,
          language_of_instruction: lang,
          dir,
          title: l.title,
          core_concepts: l.core_concepts,
          key_rule: l.key_rule,
          summary: l.key_rule,
          rules: l.core_concepts,
          durationMinutes: config.id === "1-secondary" ? 35 : 25,
          difficulty,
          samplePrompt: `اشرح لي درس "${l.title}" في مادة ${subNode.subject_name} بأسلوب مبسط مع مثال تطبيقي.`,
          worked_example: l.worked_example,
          practice: l.practice,
          source: l.source_title || l.source_id,
          source_id: l.source_id,
          source_type: l.source_type,
          source_title: l.source_title,
          source_url: l.source_url,
          source_year: l.source_year,
          source_page: l.source_page,
          curriculum_status: l.curriculum_status,
          documented_trimester: l.documented_trimester,
          trimester_status: l.trimester_status,
          verified_for_2026_2027: l.verified_for_2026_2027,
          content_verified: l.content_verified,
          verification_note: l.verification_note,
          previous_trimester: l.previous_trimester,
          previous_title: l.previous_title,
          alternative_source_id: l.alternative_source_id,
          trimester_reference: l.trimester_reference,
          order: l.order,
        });
      }
    }
  }

  const subjects: Subject[] = [];
  for (const [subjectId, bucket] of bySubject.entries()) {
    const style = SUBJECT_STYLES[subjectId] ?? SUBJECT_STYLES.arabic;
    const trimesters: TrimesterContent[] = TRIMESTERS.map((t) => ({
      id: t.id,
      number: t.number,
      key: t.name,
      name: t.name,
      lessons: bucket.lessonsByTrim[t.id],
    }));

    const firstLesson =
      trimesters.flatMap((t) => t.lessons)[0] ?? undefined;
    const language: InstructionLanguage = firstLesson?.teaching_language ?? "ar";
    const dir: TextDirection =
      language === "fr" || language === "en" ? "ltr" : "rtl";

    subjects.push({
      id: subjectId,
      name: bucket.name,
      language,
      dir,
      ...style,
      trimesters,
    });
  }

  if (raw.subject_order) {
    const ranks = new Map(raw.subject_order.map((id, index) => [id, index]));
    subjects.sort((a, b) => (ranks.get(a.id) ?? 9999) - (ranks.get(b.id) ?? 9999));
  }
  return {
    id: config.id,
    levelId: raw.level_id || config.levelId || config.id,
    platform: raw.platform || "Rafiqi Smart",
    name: config.nameOverride || raw.level_name,
    shortLabel: config.shortLabel,
    badge: config.badge,
    description: config.description,
    gradient: config.gradient,
    documentation: raw.documentation,
    subjects,
  };
}

const studentRuntime = studentRuntimeRaw as unknown as {
  levels: Array<CorrigeCurriculumData & { id: GradeId; level_id: LevelId; level_name: string }>;
};
const studentDraftMetadata: Record<string, { shortLabel: string; gradient: string }> = {
  "1-primary": { shortLabel: "1 ابتدائي", gradient: "from-emerald-500 to-teal-600" },
  "2-primary": { shortLabel: "2 ابتدائي", gradient: "from-emerald-500 to-teal-600" },
  "3-primary": { shortLabel: "3 ابتدائي", gradient: "from-emerald-500 to-teal-600" },
  "5-primary": { shortLabel: "5 ابتدائي", gradient: "from-emerald-500 to-teal-600" },
  "7-basic": { shortLabel: "7 أساسي", gradient: "from-sky-600 to-indigo-600" },
  "9-basic": { shortLabel: "9 أساسي", gradient: "from-sky-600 to-indigo-600" },
  "3-secondary": { shortLabel: "3 ثانوي", gradient: "from-violet-600 to-purple-700" },
  baccalaureate: { shortLabel: "البكالوريا", gradient: "from-violet-600 to-purple-700" },
};
function buildStudentDraftGrade(id: string): GradeLevel {
  const raw = studentRuntime.levels.find((level) => level.id === id);
  const meta = studentDraftMetadata[id];
  if (!raw || !meta) throw new Error(`Missing student curriculum data for ${id}`);
  return buildGradeFromCorrige({
    id,
    levelId: raw.level_id,
    nameOverride: raw.level_name,
    shortLabel: meta.shortLabel,
    badge: "مسودات تعليمية • قيد التثبت",
    description: "محتوى تعليمي أولي متاح للطلاب؛ غير معتمد رسمياً واكتمال التغطية والثلاثيات غير مثبت.",
    gradient: meta.gradient,
    rawOverride: raw,
  });
}

export const GRADES: GradeLevel[] = [
  ...(["1-primary", "2-primary", "3-primary"] as const).map((id) =>
    buildStudentDraftGrade(id)
  ),
  buildGradeFromCorrige({
    id: "4-primary",
    levelId: "4eme_primaire",
    shortLabel: "4 ابتدائي",
    badge: "التعليم الابتدائي • 10 مواد",
    description: "دروس السنة الرابعة ابتدائي المفعّلة في إعدادات المنصة.",
    gradient: "from-amber-500 to-orange-600",
  }),
  buildStudentDraftGrade("5-primary"),
  buildGradeFromCorrige({
    id: "6-primary",
    shortLabel: "6 ابتدائي",
    badge: "التعليم الابتدائي • 9 مواد",
    description:
      "دروس السنة السادسة ابتدائي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
    gradient: "from-teal-500 to-emerald-600",
  }),
  buildStudentDraftGrade("7-basic"),
  buildGradeFromCorrige({
    id: "8-basic",
    shortLabel: "8 أساسي",
    badge: "المرحلة الإعدادية • 12 مادة",
    description:
      "دروس السنة الثامنة أساسي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
    gradient: "from-sky-500 to-indigo-600",
  }),
  buildStudentDraftGrade("9-basic"),
  buildGradeFromCorrige({
    id: "1-secondary",
    shortLabel: "1 ثانوي",
    badge: "جذع مشترك • 13 مادة",
    description:
      "دروس السنة الأولى ثانوي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
    gradient: "from-violet-600 to-purple-700",
  }),
  buildGrade2Secondary(),
  buildStudentDraftGrade("3-secondary"),
  buildStudentDraftGrade("baccalaureate"),
];

export const LESSONS_BY_GRADE: Record<GradeId, Lesson[]> = Object.fromEntries(
  GRADES.map((grade) => [
    grade.id,
    grade.subjects.flatMap((subject) => subject.trimesters.flatMap((trimester) => trimester.lessons)),
  ])
);

export const ALL_LESSONS: Lesson[] = GRADES.flatMap((grade) => LESSONS_BY_GRADE[grade.id]);

const RETIRED_IDS_BY_GRADE: Record<GradeId, Set<string>> = {
  "6-primary": new Set(
    RAW_CORRIGE_CURRICULA["6-primary"].documentation?.retired_or_replaced_ids ??
      []
  ),
  "8-basic": new Set(
    RAW_CORRIGE_CURRICULA["8-basic"].documentation?.retired_or_replaced_ids ?? []
  ),
  "1-secondary": new Set(
    RAW_CORRIGE_CURRICULA["1-secondary"].documentation
      ?.retired_or_replaced_ids ?? []
  ),
};

const GRADE_ID_BY_CODE_PREFIX: Record<string, GradeId> = {
  "6": "6-primary",
  "8": "8-basic",
  "1s": "1-secondary",
};

const SUBJECT_IDS_BY_CODE_PREFIX: Record<string, string[]> = {
  arab: ["arabic"],
  fr: ["french"],
  en: ["english"],
  math: ["math"],
  sci: ["science"],
  svt: ["svt"],
  phy: ["physics"],
  chem: ["chemistry"],
  hist: ["history"],
  geo: ["geography"],
  civ: ["civic_education"],
  isl: ["islamic_education", "islamic_thinking"],
  cs: ["computer_science"],
  tech: ["technology"],
};

/**
 * ترحيل المعرّفات القديمة أو المستبدلة (retired_or_replaced_ids) إلى أقرب درس مطابق في نفس المستوى والمادة والثلاثي
 */
function resolveMigratedLessonId(
  lessonId: string,
  candidates: Lesson[]
): Lesson | undefined {
  const exact = candidates.find(
    (l) => l.lesson_id === lessonId || l.id === lessonId
  );
  if (exact) return exact;

  // محاولة مطابقة نمط مثل 6_t1_arab_01 -> 6_t1_arab_r01 أو داخل نفس المستوى والمادة والثلاثي
  const match = lessonId.match(/^(6|8|1s)_(t[123])_([a-z]+)_(?:r)?(\d+)$/i);
  if (!match) return undefined;

  const [, rawPrefix, rawTrim, rawSubCode, numStr] = match;
  const levelPrefix = rawPrefix.toLowerCase();
  const trimPart = rawTrim.toLowerCase() as TrimesterId;
  const subCode = rawSubCode.toLowerCase();

  const rCandidateId = `${levelPrefix}_${trimPart}_${subCode}_r${numStr}`;
  const byRPrefix = candidates.find((l) => l.lesson_id === rCandidateId);
  if (byRPrefix) return byRPrefix;

  const isRetired = Object.values(RETIRED_IDS_BY_GRADE).some((set) =>
    set.has(lessonId)
  );
  if (!isRetired) return undefined;

  const expectedGrade = GRADE_ID_BY_CODE_PREFIX[levelPrefix];
  const expectedSubjects = SUBJECT_IDS_BY_CODE_PREFIX[subCode] ?? [];
  const scoped = candidates.filter(
    (l) =>
      (!expectedGrade || l.gradeId === expectedGrade) &&
      (expectedSubjects.length === 0 || expectedSubjects.includes(l.subjectId)) &&
      l.trimesterId === trimPart
  );

  const indexNum = Math.max(0, Number(numStr) - 1);
  return scoped[indexNum] ?? scoped[0];
}

export function getLessonsByGrade(gradeId: string): Lesson[] {
  return LESSONS_BY_GRADE[gradeId as GradeId] ?? LESSONS_BY_GRADE["6-primary"];
}

export function findLessonById(lessonId: string): Lesson | undefined {
  return resolveMigratedLessonId(lessonId, ALL_LESSONS);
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

  const allSubjectLessons = subject.trimesters.flatMap((t) => t.lessons);
  const resolved = resolveMigratedLessonId(lessonId, allSubjectLessons);
  if (!resolved) return undefined;

  const trimester = subject.trimesters.find(
    (t) => t.id === resolved.trimesterId
  );
  return trimester ? { lesson: resolved, trimester } : undefined;
}

/**
 * استخراج حقول الدرس البيداغوجية فقط لإرسالها للمعلم الذكي دون إرسال وثائق المصادر كـ whitelist
 */
export function toTutorLessonPayload(lesson: {
  id: string;
  lesson_id?: string;
  subject?: string;
  trimester?: string | number;
  language_of_instruction?: string;
  title: string;
  domain?: string;
  subtopics?: string[];
  explanation_ar?: string;
  lessonStatus?: string;
  key_rule?: string;
  core_concepts?: string[];
  summary?: string;
  rules?: string[];
  worked_example?: string;
  practice?: { question: string; answer: string };
  curriculum_status?: string;
}) {
  return {
    id: lesson.id,
    lesson_id: lesson.lesson_id,
    subject: lesson.subject,
    trimester:
      typeof lesson.trimester === "number"
        ? TRIMESTER_NAME_BY_NUMBER[lesson.trimester] ?? String(lesson.trimester)
        : lesson.trimester,
    language_of_instruction: lesson.language_of_instruction,
    title: lesson.title,
    domain: lesson.domain,
    subtopics: lesson.subtopics,
    explanation_ar: lesson.explanation_ar,
    lessonStatus: lesson.lessonStatus,
    key_rule: lesson.key_rule,
    core_concepts: lesson.core_concepts,
    summary: lesson.summary,
    rules: lesson.rules,
    example: lesson.worked_example,
    practice: lesson.practice,
    curriculum_status: lesson.curriculum_status,
  };
}

/**
 * شارة حالة التوثيق والمراجعة التربوية لكل درس
 */
export function getLessonVerificationBadge(lesson: {
  verified_for_2026_2027?: boolean;
  content_verified?: boolean;
  curriculum_status?: string;
  trimester_status?: string;
  lessonStatus?: string;
}): {
  label: string;
  className: string;
} {
  if (
    lesson.lessonStatus === "ready_to_author" ||
    lesson.curriculum_status === "ready_to_author"
  ) {
    return {
      label: "قيد الإعداد",
      className: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  if (lesson.verified_for_2026_2027 && lesson.content_verified) {
    return {
      label: "موثّق 2026-2027",
      className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    };
  }
  if (lesson.trimester_status === "conflict") {
    return {
      label: "تعارض ثلاثي • قيد المراجعة",
      className: "border-rose-200 bg-rose-50 text-rose-800",
    };
  }
  if (lesson.trimester_status === "source_supported_proposed") {
    return {
      label: "توزيع مرجعي • غير معتمد رسمياً",
      className: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  if (lesson.curriculum_status === "reference_topic_supported") {
    return {
      label: "مرجع داعم • غير مثبت رسمياً",
      className: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  return {
      label: "مقترح • قيد التثبت",
      className: "border-amber-200 bg-amber-50 text-amber-800",
    };
}

export interface CurriculumRuntimeOverrideConfig {
  educational?: {
    levels?: Array<{
      id: string;
      levelId: string;
      name: string;
      shortLabel: string;
      cycle?: string;
      order?: number;
      enabled: boolean;
      hasCurriculumData?: boolean;
      badge?: string;
      description?: string;
      branchIds?: string[];
    }>;
    hidden_subjects?: Record<string, string[]>;
  };
  active_curricula?: Array<{
    level_id: string;
    version_label?: string;
    payload: CorrigeCurriculumData;
  }>;
}

const DEFAULT_LEVEL_GRADIENTS: Record<string, string> = {
  "6-primary": "from-teal-500 to-emerald-600",
  "8-basic": "from-blue-600 to-indigo-700",
  "1-secondary": "from-violet-600 to-purple-700",
  "2-secondary": "from-emerald-600 to-teal-700",
};

/**
 * تطبيق الإعدادات التربوية ونسخ المناهج المعتمدة من قاعدة البيانات على قائمة المستويات
 * دون الكتابة فوق ملفات JSON الثابتة
 */
export function applyPublicConfigToGrades(
  publicConfig?: CurriculumRuntimeOverrideConfig | null
): GradeLevel[] {
  if (!publicConfig) return GRADES;

  const activeByLevel = new Map<string, CorrigeCurriculumData>();
  for (const item of publicConfig.active_curricula ?? []) {
    if (item?.level_id && item?.payload && !isCurriculumReviewPreview(item.payload)) {
      activeByLevel.set(item.level_id, item.payload);
    }
  }

  const hiddenMap = publicConfig.educational?.hidden_subjects ?? {};
  const managedLevels = publicConfig.educational?.levels;

  if (!managedLevels || managedLevels.length === 0) {
    return GRADES.map((grade) => {
      const overrideRaw = activeByLevel.get(grade.levelId);
      const hidden = new Set(hiddenMap[grade.levelId] ?? []);
      const rebuilt = overrideRaw
        ? buildGradeFromCorrige({
            id: grade.id,
            levelId: grade.levelId,
            nameOverride: grade.name,
            shortLabel: grade.shortLabel,
            badge: grade.badge,
            description: grade.description,
            gradient: grade.gradient,
            rawOverride: overrideRaw,
          })
        : grade;
      return hidden.size > 0
        ? {
            ...rebuilt,
            subjects: rebuilt.subjects.filter((s) => !hidden.has(s.id)),
          }
        : rebuilt;
    });
  }

  const sortedLevels = [...managedLevels]
    .filter((lvl) => lvl.enabled)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  const builtGrades: GradeLevel[] = sortedLevels.map((lvl) => {
    const baseGrade = GRADES.find(
      (g) => g.id === lvl.id || g.levelId === lvl.levelId
    );
    const overrideRaw =
      activeByLevel.get(lvl.levelId) ?? activeByLevel.get(lvl.id);
    const hidden = new Set([
      ...(hiddenMap[lvl.levelId] ?? []),
      ...(hiddenMap[lvl.id] ?? []),
    ]);

    const gradient =
      baseGrade?.gradient ??
      DEFAULT_LEVEL_GRADIENTS[lvl.id] ??
      (lvl.cycle === "primary"
        ? "from-emerald-500 to-teal-600"
        : lvl.cycle === "preparatory"
        ? "from-sky-600 to-indigo-600"
        : "from-violet-600 to-fuchsia-700");

    const built =
      lvl.id === "2-secondary" && !overrideRaw
        ? buildGrade2Secondary({
            nameOverride: lvl.name,
            shortLabel: lvl.shortLabel || "2 ثانوي",
            badge:
              lvl.badge && !lvl.badge.includes("قريباً")
                ? lvl.badge
                : "5 شعب • 16 مادة",
            description: lvl.description || baseGrade?.description,
            gradient,
          })
        : baseGrade && !overrideRaw
        ? {
            ...baseGrade,
            subjects: baseGrade.subjects.map((subject) => ({
              ...subject,
              trimesters: subject.trimesters.map((trimester) => ({
                ...trimester,
                lessons: trimester.lessons.map((lesson) => ({ ...lesson })),
              })),
            })),
            levelId: lvl.levelId,
            name: lvl.name || baseGrade.name,
            shortLabel: lvl.shortLabel || baseGrade.shortLabel,
            badge: lvl.badge || baseGrade.badge,
            description: lvl.description || baseGrade.description,
            gradient,
          }
        : buildGradeFromCorrige({
            id: lvl.id,
            levelId: lvl.levelId,
            nameOverride: lvl.name,
            shortLabel: lvl.shortLabel || lvl.name,
            badge: lvl.badge || baseGrade?.badge || "المنهج التونسي",
            description: lvl.description || baseGrade?.description || "",
            gradient,
            rawOverride:
              overrideRaw ??
              RAW_CORRIGE_CURRICULA[lvl.id] ??
              (baseGrade ? RAW_CORRIGE_CURRICULA[baseGrade.id] : undefined),
          });

    if (hidden.size === 0) return built;
    return {
      ...built,
      subjects: built.subjects.filter((s) => !hidden.has(s.id)),
    };
  });

  return builtGrades.length > 0 ? builtGrades : GRADES;
}

/**
 * البحث عن درس ومادته ومستواه مع دعم نسخ المناهج المعتمدة ديناميكياً في Supabase
 */
export function findLessonWithOverrides(
  lessonId: string,
  gradeId?: string,
  subjectId?: string,
  publicConfig?: CurriculumRuntimeOverrideConfig | null
): {
  grade?: GradeLevel;
  subject?: Subject;
  lesson?: Lesson;
} {
  const grades = applyPublicConfigToGrades(publicConfig);
  const targetGrade = gradeId
    ? grades.find((g) => g.id === gradeId || g.levelId === gradeId)
    : undefined;
  const targetSubject =
    targetGrade && subjectId
      ? targetGrade.subjects.find(
          (s) => s.id === subjectId || s.name === subjectId
        )
      : undefined;

  if (!lessonId.trim()) {
    return {
      grade: targetGrade ?? (gradeId ? getGradeById(gradeId) : undefined),
      subject:
        targetSubject ??
        (gradeId && subjectId ? getSubjectById(gradeId, subjectId) : undefined),
      lesson: undefined,
    };
  }

  if (targetSubject) {
    const subLessons = targetSubject.trimesters.flatMap((t) => t.lessons);
    const found = resolveMigratedLessonId(lessonId, subLessons);
    if (found) return { grade: targetGrade, subject: targetSubject, lesson: found };
  }

  for (const g of grades) {
    for (const s of g.subjects) {
      const subLessons = s.trimesters.flatMap((t) => t.lessons);
      const found = resolveMigratedLessonId(lessonId, subLessons);
      if (found) return { grade: g, subject: s, lesson: found };
    }
  }

  const staticFound =
    gradeId && subjectId
      ? getLessonById(gradeId, subjectId, lessonId)?.lesson
      : findLessonById(lessonId);
  return {
    grade: targetGrade ?? (gradeId ? getGradeById(gradeId) : undefined),
    subject:
      targetGrade?.subjects.find((s) => s.id === subjectId) ??
      (gradeId && subjectId ? getSubjectById(gradeId, subjectId) : undefined),
    lesson: staticFound,
  };
}
