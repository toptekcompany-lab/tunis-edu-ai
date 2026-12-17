import type { AiEngineProvider } from "@/lib/aiEngine";
import type { CorrigeCurriculumData } from "@/data/curriculum";

export type SimplificationStyle = "very_simple" | "balanced" | "exam_focused";
export type TeachingLanguagePolicy =
  | "official_per_grade"
  | "arabic_with_french_terms"
  | "bilingual";

export interface AiSettingsConfig {
  id: string;
  primary_provider: AiEngineProvider;
  fallback_enabled: boolean;
  auto_select_by_difficulty: boolean;
  gemini_model: string;
  openai_model: string;
  approved_gemini_models: string[];
  approved_openai_models: string[];
  daily_token_limit: number;
  monthly_token_limit: number;
  daily_request_limit: number;
  monthly_budget_usd: number;
  simplification_style: SimplificationStyle;
  teaching_language_policy: TeachingLanguagePolicy;
  custom_tutor_instructions: string;
  refusal_message: string;
  updated_at?: string;
  updated_by?: string | null;
}

export interface SystemPromptVersionRecord {
  id: string;
  version_number: number;
  simplification_style: SimplificationStyle;
  teaching_language_policy: TeachingLanguagePolicy;
  custom_tutor_instructions: string;
  refusal_message: string;
  change_note: string | null;
  created_by: string | null;
  created_at: string;
}

export type SchoolCycle = "primary" | "preparatory" | "secondary";

export interface ManagedLevelItem {
  id: string;
  levelId: string;
  name: string;
  shortLabel: string;
  cycle: SchoolCycle;
  order: number;
  enabled: boolean;
  hasCurriculumData: boolean;
  badge: string;
  description: string;
  branchIds?: string[];
}

export interface ManagedBranchItem {
  id: string;
  name: string;
  applicableLevelIds: string[];
  enabled: boolean;
}

export interface EducationalSettingsConfig {
  id: string;
  levels: ManagedLevelItem[];
  branches: ManagedBranchItem[];
  /** خريطة المواد المخفية: مفتاحها level_id وتضم قائمة subject_id المخفية */
  hidden_subjects: Record<string, string[]>;
  updated_at?: string;
  updated_by?: string | null;
}

export type CurriculumPublishStatus =
  | "draft"
  | "in_review"
  | "approved"
  | "archived";

export interface CurriculumVersionRecord {
  id: string;
  level_id: string;
  version_label: string;
  status: CurriculumPublishStatus;
  is_active: boolean;
  payload: CorrigeCurriculumData;
  lesson_count: number;
  change_note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface SubscriptionSettingsConfig {
  id: string;
  monthly_price_dt: number;
  trimester_price_dt: number;
  free_messages_limit: number;
  updated_at?: string;
  updated_by?: string | null;
}

export interface UsageLogRecord {
  id: string;
  session_hash: string;
  provider: string;
  model: string;
  grade_id: string;
  subject_id: string;
  guard_status: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  success: boolean;
  error_code: string | null;
  latency_ms: number;
  created_at: string;
}

export interface AdminAuditLogRecord {
  id: string;
  admin_user_id: string | null;
  admin_email: string | null;
  action: string;
  target_section: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ActivationKeyAdminRow {
  id: string | number;
  key_code: string;
  student_name: string | null;
  parent_phone: string | null;
  is_active: boolean;
  expires_at: string | null;
  device_id: string | null;
  created_at?: string | null;
}

export interface PublicPlatformConfig {
  subscription: {
    monthly_price_dt: number;
    trimester_price_dt: number;
    free_messages_limit: number;
  };
  educational: {
    levels: ManagedLevelItem[];
    branches: ManagedBranchItem[];
    hidden_subjects: Record<string, string[]>;
  };
  active_curricula: Array<{
    level_id: string;
    version_label: string;
    payload: CorrigeCurriculumData;
  }>;
}
