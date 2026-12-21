import raw2SecData from "../../data/منهاج_السنة_الثانية_ثانوي_تونس_منظم_للمنصة.json";

export type Sec2TrimesterId = "t1" | "t2" | "t3";
export type Sec2SubjectScope = "common" | "specialized";
export type Sec2LessonStatus = "ready_to_author" | "draft" | "published";

export interface Sec2TrimesterMeta {
  id: Sec2TrimesterId;
  order: 1 | 2 | 3;
  label_ar: string;
  label_fr: string;
}

export interface Sec2EvaluationGuidelines {
  title_ar: string;
  text_ar: string;
  bac_orientation_tracks: string[];
}

export interface Sec2Metadata {
  id: string;
  country: string;
  authority: string;
  grade_level_ar: string;
  grade_level_fr: string;
  source_pdf: string;
  pages: number;
  schema_version: string;
  trimesters: Sec2TrimesterMeta[];
  evaluation_guidelines: Sec2EvaluationGuidelines;
}

export interface Sec2Track {
  track_id: string;
  name_ar: string;
  name_fr: string;
  source_page: number;
  has_dedicated_table: boolean;
  common_subject_ids: string[];
  specialized_subject_ids: string[];
  notes_ar: string | null;
}

export interface Sec2LessonRaw {
  lesson_id: string;
  order: number;
  domain: string;
  title: string;
  subtopics: string[];
  explanation_ar?: string;
  status: Sec2LessonStatus | string;
}

export interface Sec2SubjectRaw {
  subject_id: string;
  scope: Sec2SubjectScope;
  track_id: string | null;
  name_ar: string;
  subtitle_ar: string | null;
  name_fr: string;
  language: "ar" | "fr" | "en";
  direction: "rtl" | "ltr";
  source_page: number;
  trimesters: Record<Sec2TrimesterId, Sec2LessonRaw[]>;
}

export interface Sec2AuditNote {
  id: string;
  severity: "info" | "warning" | string;
  topic: string;
  detail: string;
}

export interface Sec2CurriculumDocument {
  metadata: Sec2Metadata;
  tracks: Sec2Track[];
  subjects: Sec2SubjectRaw[];
  audit_notes: Sec2AuditNote[];
}

const curriculumDoc = raw2SecData as unknown as Sec2CurriculumDocument;

/**
 * المصدر العام الآمن للسنة الثانية ثانوي (دون تعريض ملاحظات التدقيق الداخلي للتلاميذ)
 */
export interface Sec2PublicCurriculum {
  metadata: Sec2Metadata;
  tracks: Sec2Track[];
  subjects: Sec2SubjectRaw[];
  subjectsById: Record<string, Sec2SubjectRaw>;
  trimesters: Sec2TrimesterMeta[];
}

const sortedTrimesters = [...curriculumDoc.metadata.trimesters].sort(
  (a, b) => a.order - b.order
);

const normalizedSubjects: Sec2SubjectRaw[] = curriculumDoc.subjects.map((sub) => ({
  ...sub,
  trimesters: {
    t1: [...(sub.trimesters.t1 ?? [])].sort((a, b) => a.order - b.order),
    t2: [...(sub.trimesters.t2 ?? [])].sort((a, b) => a.order - b.order),
    t3: [...(sub.trimesters.t3 ?? [])].sort((a, b) => a.order - b.order),
  },
}));

const subjectsById: Record<string, Sec2SubjectRaw> = Object.fromEntries(
  normalizedSubjects.map((s) => [s.subject_id, s])
);

export const SEC2_CURRICULUM_PUBLIC: Sec2PublicCurriculum = {
  metadata: curriculumDoc.metadata,
  tracks: curriculumDoc.tracks,
  subjects: normalizedSubjects,
  subjectsById,
  trimesters: sortedTrimesters,
};

/**
 * استرجاع المواد المشتركة ومواد الاختصاص لشعبة محددة دون تكرار بيانات المواد
 */
export function getSubjectsFor2SecTrack(trackId: string): {
  track: Sec2Track;
  commonSubjects: Sec2SubjectRaw[];
  specializedSubjects: Sec2SubjectRaw[];
  allSubjects: Sec2SubjectRaw[];
} {
  const track =
    curriculumDoc.tracks.find((t) => t.track_id === trackId) ??
    curriculumDoc.tracks[0];

  const commonSubjects = track.common_subject_ids
    .map((id) => subjectsById[id])
    .filter((s): s is Sec2SubjectRaw => Boolean(s));

  const specializedSubjects = track.specialized_subject_ids
    .map((id) => subjectsById[id])
    .filter((s): s is Sec2SubjectRaw => Boolean(s));

  return {
    track,
    commonSubjects,
    specializedSubjects,
    allSubjects: [...commonSubjects, ...specializedSubjects],
  };
}

/**
 * ملاحظات المراجعة الداخلية للاستعمال في لوحة الإدارة فقط — لا تُعرض للتلاميذ أبداً
 */
export function getSec2AuditNotesForAdminOnly(): Sec2AuditNote[] {
  return curriculumDoc.audit_notes ?? [];
}
