import type { CorrigeCurriculumData } from "@/data/curriculum";
import { isCurriculumReviewPreview } from "@/lib/curriculumPreviewGuard";
import { UNIFIED_REFUSAL_MESSAGE } from "@/lib/educationalGuard";
import type {
  AiSettingsConfig,
  EducationalSettingsConfig,
  ManagedBranchItem,
  ManagedLevelItem,
  PublicPlatformConfig,
  SubscriptionSettingsConfig,
} from "@/lib/adminTypes";

export const DEFAULT_AI_SETTINGS: AiSettingsConfig = {
  id: "default",
  primary_provider: "gemini",
  fallback_enabled: true,
  auto_select_by_difficulty: true,
  gemini_model: "gemini-3.5-flash-lite",
  openai_model: "gpt-4o-mini",
  approved_gemini_models: [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
    "gemini-2.5-pro",
  ],
  approved_openai_models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
  daily_token_limit: 500000,
  monthly_token_limit: 10000000,
  daily_request_limit: 3000,
  monthly_budget_usd: 50,
  simplification_style: "balanced",
  teaching_language_policy: "official_per_grade",
  custom_tutor_instructions: "",
  refusal_message: UNIFIED_REFUSAL_MESSAGE,
};

export const DEFAULT_SUBSCRIPTION_SETTINGS: SubscriptionSettingsConfig = {
  id: "default",
  monthly_price_dt: 25,
  trimester_price_dt: 60,
  free_messages_limit: 3,
};

export const DEFAULT_MANAGED_BRANCHES: ManagedBranchItem[] = [
  {
    id: "tronc_commun",
    name: "جذع مشترك",
    applicableLevelIds: ["1ere_secondaire"],
    enabled: true,
  },
  {
    id: "lettres",
    name: "آداب",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "sciences_exp",
    name: "علوم تجريبية",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "math",
    name: "رياضيات",
    applicableLevelIds: ["3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "tech",
    name: "علوم تقنية",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "info",
    name: "علوم الإعلامية",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "eco",
    name: "اقتصاد وتصرف",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
  {
    id: "sport",
    name: "رياضة",
    applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
    enabled: true,
  },
];

export const DEFAULT_MANAGED_LEVELS: ManagedLevelItem[] = [
  {
    id: "1-primary",
    levelId: "1ere_primaire",
    name: "السنة الأولى ابتدائي",
    shortLabel: "1 ابتدائي",
    cycle: "primary",
    order: 1,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • مسودات تعليمية قيد التثبت",
    description: "المرحلة الأولى من التعليم الابتدائي التونسي.",
  },
  {
    id: "2-primary",
    levelId: "2eme_primaire",
    name: "السنة الثانية ابتدائي",
    shortLabel: "2 ابتدائي",
    cycle: "primary",
    order: 2,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • مسودات تعليمية قيد التثبت",
    description: "المرحلة الثانية من التعليم الابتدائي التونسي.",
  },
  {
    id: "3-primary",
    levelId: "3eme_primaire",
    name: "السنة الثالثة ابتدائي",
    shortLabel: "3 ابتدائي",
    cycle: "primary",
    order: 3,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • مسودات تعليمية قيد التثبت",
    description: "المرحلة الثالثة من التعليم الابتدائي التونسي.",
  },
  {
    id: "4-primary",
    levelId: "4eme_primaire",
    name: "السنة الرابعة ابتدائي",
    shortLabel: "4 ابتدائي",
    cycle: "primary",
    order: 4,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • 10 مواد",
    description: "المرحلة الرابعة من التعليم الابتدائي التونسي.",
  },
  {
    id: "5-primary",
    levelId: "5eme_primaire",
    name: "السنة الخامسة ابتدائي",
    shortLabel: "5 ابتدائي",
    cycle: "primary",
    order: 5,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • مسودات تعليمية قيد التثبت",
    description: "المرحلة الخامسة من التعليم الابتدائي التونسي.",
  },
  {
    id: "6-primary",
    levelId: "6eme_primaire",
    name: "السنة السادسة ابتدائي",
    shortLabel: "6 ابتدائي",
    cycle: "primary",
    order: 6,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الابتدائي • 9 مواد",
    description:
      "دروس السنة السادسة ابتدائي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
  },
  {
    id: "7-basic",
    levelId: "7eme_base",
    name: "السنة السابعة أساسي",
    shortLabel: "7 أساسي",
    cycle: "preparatory",
    order: 7,
    enabled: true,
    hasCurriculumData: true,
    badge: "المرحلة الإعدادية • مسودات تعليمية قيد التثبت",
    description: "السنة السابعة من التعليم الأساسي التونسي.",
  },
  {
    id: "8-basic",
    levelId: "8eme_base",
    name: "السنة الثامنة أساسي",
    shortLabel: "8 أساسي",
    cycle: "preparatory",
    order: 8,
    enabled: true,
    hasCurriculumData: true,
    badge: "المرحلة الإعدادية • 12 مادة",
    description:
      "دروس السنة الثامنة أساسي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
  },
  {
    id: "9-basic",
    levelId: "9eme_base",
    name: "السنة التاسعة أساسي",
    shortLabel: "9 أساسي",
    cycle: "preparatory",
    order: 9,
    enabled: true,
    hasCurriculumData: true,
    badge: "التحضير للنوفيام • مسودات تعليمية قيد التثبت",
    description: "شهادة ختم التعليم الأساسي التونسي.",
  },
  {
    id: "1-secondary",
    levelId: "1ere_secondaire",
    name: "السنة الأولى ثانوي",
    shortLabel: "1 ثانوي",
    cycle: "secondary",
    order: 10,
    enabled: true,
    hasCurriculumData: true,
    badge: "جذع مشترك • 13 مادة",
    description:
      "دروس السنة الأولى ثانوي موزّعة على الثلاثيات الثلاث مع بيانات التوثيق والمراجعة.",
    branchIds: ["tronc_commun"],
  },
  {
    id: "2-secondary",
    levelId: "2eme_secondaire",
    name: "السنة الثانية ثانوي",
    shortLabel: "2 ثانوي",
    cycle: "secondary",
    order: 11,
    enabled: true,
    hasCurriculumData: true,
    badge: "5 شعب • 16 مادة",
    description:
      "برنامج السنة الثانية ثانوي (تونس) موزّع حسب المسالك والشعب والثلاثيات الثلاث مع إرشادات التوجيه.",
    branchIds: ["sciences_exp", "eco", "info", "lettres", "sport"],
  },
  {
    id: "3-secondary",
    levelId: "3eme_secondaire",
    name: "السنة الثالثة ثانوي",
    shortLabel: "3 ثانوي",
    cycle: "secondary",
    order: 12,
    enabled: true,
    hasCurriculumData: true,
    badge: "التعليم الثانوي • مسودات تعليمية قيد التثبت",
    description: "السنة الثالثة ثانوي حسب الشعب التونسية.",
    branchIds: ["lettres", "sciences_exp", "math", "tech", "info", "eco", "sport"],
  },
  {
    id: "baccalaureate",
    levelId: "4eme_bac",
    name: "البكالوريا (الرابعة ثانوي)",
    shortLabel: "البكالوريا",
    cycle: "secondary",
    order: 13,
    enabled: true,
    hasCurriculumData: true,
    badge: "البكالوريا الوطنية • مسودات تعليمية قيد التثبت",
    description: "التحضير للامتحان الوطني للبكالوريا حسب جميع الشعب.",
    branchIds: ["lettres", "sciences_exp", "math", "tech", "info", "eco", "sport"],
  },
];

export const DEFAULT_EDUCATIONAL_SETTINGS: EducationalSettingsConfig = {
  id: "default",
  levels: DEFAULT_MANAGED_LEVELS,
  branches: DEFAULT_MANAGED_BRANCHES,
  hidden_subjects: {},
};

/**
 * التحقق الصارم من سلامة بنية ملف JSON المستورد للمنهج قبل حفظه أو اعتماده
 */
export function validateCurriculumJsonPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  lessonCount: number;
  subjectCount: number;
  data?: CorrigeCurriculumData;
} {
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      error: "صيغة JSON غير صالحة: يجب أن يكون الجذر كائناً (Object).",
      lessonCount: 0,
      subjectCount: 0,
    };
  }

  if (isCurriculumReviewPreview(raw)) {
    return {
      valid: false,
      error: "هذه نسخة معاينة تربوية غير قابلة للاستيراد أو الاعتماد.",
      lessonCount: 0,
      subjectCount: 0,
    };
  }

  const obj = raw as Partial<CorrigeCurriculumData>;
  if (!obj.level_id || typeof obj.level_id !== "string") {
    return {
      valid: false,
      error: "الحقل الإلزامي level_id مفقود أو غير نصي.",
      lessonCount: 0,
      subjectCount: 0,
    };
  }
  if (!obj.level_name || typeof obj.level_name !== "string") {
    return {
      valid: false,
      error: "الحقل الإلزامي level_name مفقود أو غير نصي.",
      lessonCount: 0,
      subjectCount: 0,
    };
  }
  if (!Array.isArray(obj.trimesters) || obj.trimesters.length === 0) {
    return {
      valid: false,
      error: "مصفوفة trimesters مفقودة أو فارغة.",
      lessonCount: 0,
      subjectCount: 0,
    };
  }

  let lessonCount = 0;
  const seenLessonIds = new Set<string>();
  const subjectIds = new Set<string>();
  const trimesterNumbers = new Set<number>();

  for (const trim of obj.trimesters) {
    if (!trim || ![1, 2, 3].includes(Number(trim.trimester_number))) {
      return {
        valid: false,
        error: "كل ثلاثي يجب أن يحتوي على trimester_number (1 أو 2 أو 3).",
        lessonCount: 0,
        subjectCount: 0,
      };
    }
    const trimesterNumber = Number(trim.trimester_number);
    if (trimesterNumbers.has(trimesterNumber)) {
      return { valid: false, error: `ثلاثي مكرر: ${trimesterNumber}`, lessonCount: 0, subjectCount: 0 };
    }
    trimesterNumbers.add(trimesterNumber);
    const trimesterSubjectIds = new Set<string>();
    if (!Array.isArray(trim.subjects)) {
      return {
        valid: false,
        error: `المواد (subjects) مفقودة في الثلاثي ${trim.trimester_number}.`,
        lessonCount: 0,
        subjectCount: 0,
      };
    }

    for (const sub of trim.subjects) {
      if (!sub || typeof sub.subject_id !== "string" || !sub.subject_id.trim() ||
          typeof sub.subject_name !== "string" || !sub.subject_name.trim() || !Array.isArray(sub.lessons)) {
        return {
          valid: false,
          error: `بنية المادة غير مكتملة في الثلاثي ${trim.trimester_number}.`,
          lessonCount: 0,
          subjectCount: 0,
        };
      }
      if (trimesterSubjectIds.has(sub.subject_id)) {
        return { valid: false, error: `مادة مكررة في الثلاثي ${trimesterNumber}: ${sub.subject_id}`, lessonCount: 0, subjectCount: 0 };
      }
      trimesterSubjectIds.add(sub.subject_id);
      subjectIds.add(sub.subject_id);

      for (const lesson of sub.lessons) {
        if (!lesson || typeof lesson.lesson_id !== "string" || !lesson.lesson_id.trim() ||
            typeof lesson.title !== "string" || !lesson.title.trim() ||
            typeof lesson.key_rule !== "string" || !lesson.key_rule.trim()) {
          return {
            valid: false,
            error: `درس ناقص (lesson_id / title / key_rule) في مادة ${sub.subject_name}.`,
            lessonCount: 0,
            subjectCount: 0,
          };
        }
        if (lesson.trimester != null && Number(lesson.trimester) !== trimesterNumber) {
          return { valid: false, error: `ثلاثي الدرس لا يطابق موضعه: ${lesson.lesson_id}`, lessonCount: 0, subjectCount: 0 };
        }
        if (seenLessonIds.has(lesson.lesson_id)) {
          return {
            valid: false,
            error: `معرّف الدرس مكرر: ${lesson.lesson_id}`,
            lessonCount: 0,
            subjectCount: 0,
          };
        }
        if (!Array.isArray(lesson.core_concepts)) {
          return {
            valid: false,
            error: `المفاهيم الأساسية core_concepts يجب أن تكون مصفوفة للدرس ${lesson.lesson_id}.`,
            lessonCount: 0,
            subjectCount: 0,
          };
        }
        seenLessonIds.add(lesson.lesson_id);
        lessonCount++;
      }
    }
  }

  return {
    valid: true,
    lessonCount,
    subjectCount: subjectIds.size,
    data: obj as CorrigeCurriculumData,
  };
}

/** Correct stale availability flags without changing enablement or writing to Supabase. */
export function withActiveCurriculumAvailability(config: PublicPlatformConfig): PublicPlatformConfig {
  const nonemptyLevels = new Set(
    config.active_curricula.filter(({ level_id, payload }) => {
      if (!payload || payload.level_id !== level_id) return false;
      const check = validateCurriculumJsonPayload(payload);
      return check.valid && check.lessonCount > 0;
    }).map(({ level_id }) => level_id)
  );
  return {
    ...config,
    educational: {
      ...config.educational,
      levels: config.educational.levels.map((level) =>
        !level.hasCurriculumData && nonemptyLevels.has(level.levelId)
          ? { ...level, hasCurriculumData: true }
          : level
      ),
    },
  };
}
