import type { CorrigeCurriculumData } from "@/data/curriculum";
import type {
  ActivationKeyAdminRow,
  AdminAuditLogRecord,
  AiSettingsConfig,
  CurriculumVersionRecord,
  EducationalSettingsConfig,
  SubscriptionSettingsConfig,
  SystemPromptVersionRecord,
  UsageLogRecord,
} from "@/lib/adminTypes";
import type { UsageQuotaTotals } from "@/lib/adminConfigStore";

export interface AdminOverviewResponse {
  admin: {
    userId: string;
    email: string;
    role: string;
    aal: "aal1" | "aal2";
  };
  envStatus: {
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    supabaseServiceRoleConfigured: boolean;
    strict2FA: boolean;
  };
  migrationMissing: boolean;
  aiSettings: AiSettingsConfig;
  quotaTotals: UsageQuotaTotals;
  promptVersions: SystemPromptVersionRecord[];
  educationalSettings: EducationalSettingsConfig;
  curriculumVersions: CurriculumVersionRecord[];
  baselineCurricula: Array<{
    gradeKey: string;
    level_id: string;
    level_name: string;
    payload: CorrigeCurriculumData;
  }>;
  subscriptionSettings: SubscriptionSettingsConfig;
  activationKeys: ActivationKeyAdminRow[];
  usageLogs: UsageLogRecord[];
  auditLogs: AdminAuditLogRecord[];
}

export type WeeklyBilanLog = Omit<UsageLogRecord, "session_hash">;

export interface WeeklyBilanResponse {
  logs: WeeklyBilanLog[];
  truncated: boolean;
  from: string;
  to: string;
}

export type AdminApiCaller = <T = unknown>(
  url: string,
  options?: { method?: "GET" | "POST"; body?: unknown }
) => Promise<T>;
