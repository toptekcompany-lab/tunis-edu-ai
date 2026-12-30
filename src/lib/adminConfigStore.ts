import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_EDUCATIONAL_SETTINGS,
  DEFAULT_SUBSCRIPTION_SETTINGS,
  withActiveCurriculumAvailability,
} from "@/lib/adminDefaults";
import type {
  AiSettingsConfig,
  CurriculumVersionRecord,
  EducationalSettingsConfig,
  PublicPlatformConfig,
  SubscriptionSettingsConfig,
} from "@/lib/adminTypes";
import { UNIFIED_REFUSAL_MESSAGE } from "@/lib/educationalGuard";

export interface UsageQuotaTotals {
  daily_tokens: number;
  daily_requests: number;
  monthly_tokens: number;
  monthly_cost_usd: number;
}

const MODEL_PRICING_PER_1M: Record<string, { input: number; output: number }> = {
  "gemini-3.5-flash-lite": { input: 0.075, output: 0.3 },
  "gemini-2.5-flash": { input: 0.15, output: 0.6 },
  "gemini-flash-latest": { input: 0.15, output: 0.6 },
  "gemini-flash-lite-latest": { input: 0.075, output: 0.3 },
  "gemini-2.5-pro": { input: 1.25, output: 5.0 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-4o": { input: 2.5, output: 10.0 },
  "gpt-4.1-mini": { input: 0.4, output: 1.6 },
  "gpt-4.1": { input: 2.0, output: 8.0 },
};

const CACHE_TTL_MS = 10 * 1000;
let cachedAiSettings: { data: AiSettingsConfig; expiresAt: number } | null = null;
let cachedPublicConfig: {
  data: PublicPlatformConfig;
  expiresAt: number;
} | null = null;

export function invalidateAdminRuntimeCaches(): void {
  cachedAiSettings = null;
  cachedPublicConfig = null;
}

export function estimateTokenCostUsd(
  model: string,
  promptTokens = 0,
  completionTokens = 0
): number {
  const rate = MODEL_PRICING_PER_1M[model] ?? { input: 0.15, output: 0.6 };
  const cost =
    (promptTokens / 1_000_000) * rate.input +
    (completionTokens / 1_000_000) * rate.output;
  return Number(cost.toFixed(6));
}

function normalizeAiRow(row?: Partial<AiSettingsConfig> | null): AiSettingsConfig {
  if (!row) return { ...DEFAULT_AI_SETTINGS };
  return {
    id: row.id || "default",
    primary_provider:
      row.primary_provider === "openai" ? "openai" : "gemini",
    fallback_enabled:
      typeof row.fallback_enabled === "boolean"
        ? row.fallback_enabled
        : DEFAULT_AI_SETTINGS.fallback_enabled,
    auto_select_by_difficulty:
      typeof row.auto_select_by_difficulty === "boolean"
        ? row.auto_select_by_difficulty
        : DEFAULT_AI_SETTINGS.auto_select_by_difficulty,
    gemini_model: row.gemini_model || DEFAULT_AI_SETTINGS.gemini_model,
    openai_model: row.openai_model || DEFAULT_AI_SETTINGS.openai_model,
    approved_gemini_models: Array.isArray(row.approved_gemini_models)
      ? row.approved_gemini_models
      : DEFAULT_AI_SETTINGS.approved_gemini_models,
    approved_openai_models: Array.isArray(row.approved_openai_models)
      ? row.approved_openai_models
      : DEFAULT_AI_SETTINGS.approved_openai_models,
    daily_token_limit: Number(
      row.daily_token_limit ?? DEFAULT_AI_SETTINGS.daily_token_limit
    ),
    monthly_token_limit: Number(
      row.monthly_token_limit ?? DEFAULT_AI_SETTINGS.monthly_token_limit
    ),
    daily_request_limit: Number(
      row.daily_request_limit ?? DEFAULT_AI_SETTINGS.daily_request_limit
    ),
    monthly_budget_usd: Number(
      row.monthly_budget_usd ?? DEFAULT_AI_SETTINGS.monthly_budget_usd
    ),
    simplification_style:
      row.simplification_style || DEFAULT_AI_SETTINGS.simplification_style,
    teaching_language_policy:
      row.teaching_language_policy ||
      DEFAULT_AI_SETTINGS.teaching_language_policy,
    custom_tutor_instructions: row.custom_tutor_instructions || "",
    refusal_message: row.refusal_message?.trim() || UNIFIED_REFUSAL_MESSAGE,
    updated_at: row.updated_at,
    updated_by: row.updated_by,
  };
}

/**
 * قراءة إعدادات AI الحية للخادم (بدون إعادة نشر Vercel)
 */
export async function getRuntimeAiSettings(
  clientOverride?: SupabaseClient
): Promise<AiSettingsConfig> {
  if (!clientOverride && cachedAiSettings && cachedAiSettings.expiresAt > Date.now()) {
    return cachedAiSettings.data;
  }

  if (!isSupabaseConfigured()) {
    return { ...DEFAULT_AI_SETTINGS };
  }

  try {
    const supabase = clientOverride ?? getSupabaseServerClient();
    const { data, error } = await supabase
      .from("ai_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle<Partial<AiSettingsConfig>>();

    const normalized = !error && data ? normalizeAiRow(data) : { ...DEFAULT_AI_SETTINGS };
    if (!clientOverride) {
      cachedAiSettings = {
        data: normalized,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
    }
    return normalized;
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

/**
 * قراءة الإعدادات العامة للمنصة (الأسعار، الرسائل المجانية، المستويات/الشعب المفعّلة، والمناهج المعتمدة)
 */
export async function getPublicPlatformConfigServer(): Promise<PublicPlatformConfig> {
  if (cachedPublicConfig && cachedPublicConfig.expiresAt > Date.now()) {
    return cachedPublicConfig.data;
  }

  const fallback: PublicPlatformConfig = {
    subscription: {
      monthly_price_dt: DEFAULT_SUBSCRIPTION_SETTINGS.monthly_price_dt,
      trimester_price_dt: DEFAULT_SUBSCRIPTION_SETTINGS.trimester_price_dt,
      free_messages_limit: DEFAULT_SUBSCRIPTION_SETTINGS.free_messages_limit,
    },
    educational: {
      levels: DEFAULT_EDUCATIONAL_SETTINGS.levels,
      branches: DEFAULT_EDUCATIONAL_SETTINGS.branches,
      hidden_subjects: {},
    },
    active_curricula: [],
  };

  if (!isSupabaseConfigured()) {
    return fallback;
  }

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_platform_config");

    if (!error && data && typeof data === "object") {
      const rpc = data as Partial<PublicPlatformConfig>;
      const merged: PublicPlatformConfig = {
        subscription: {
          monthly_price_dt: Number(
            rpc.subscription?.monthly_price_dt ??
              fallback.subscription.monthly_price_dt
          ),
          trimester_price_dt: Number(
            rpc.subscription?.trimester_price_dt ??
              fallback.subscription.trimester_price_dt
          ),
          free_messages_limit: Number(
            rpc.subscription?.free_messages_limit ??
              fallback.subscription.free_messages_limit
          ),
        },
        educational: {
          levels:
            Array.isArray(rpc.educational?.levels) &&
            rpc.educational.levels.length > 0
              ? rpc.educational.levels.map((lvl) =>
                  lvl.id === "2-secondary" && lvl.hasCurriculumData === false
                    ? {
                        ...lvl,
                        enabled: true,
                        hasCurriculumData: true,
                        badge: "5 شعب • 16 مادة",
                        description:
                          "برنامج السنة الثانية ثانوي (تونس) موزّع حسب المسالك والشعب والثلاثيات الثلاث مع إرشادات التوجيه.",
                      }
                    : lvl
                )
              : fallback.educational.levels,
          branches:
            Array.isArray(rpc.educational?.branches) &&
            rpc.educational.branches.length > 0
              ? rpc.educational.branches
              : fallback.educational.branches,
          hidden_subjects: rpc.educational?.hidden_subjects ?? {},
        },
        active_curricula: Array.isArray(rpc.active_curricula)
          ? rpc.active_curricula
          : [],
      };
      const available = withActiveCurriculumAvailability(merged);
      cachedPublicConfig = { data: available, expiresAt: Date.now() + CACHE_TTL_MS };
      return available;
    }

    // محاولة القراءة المباشرة في حال ضبط SERVICE_ROLE_KEY بدون تفعيل دالة RPC
    const [subRes, eduRes, curRes] = await Promise.all([
      supabase
        .from("subscription_settings")
        .select("monthly_price_dt, trimester_price_dt, free_messages_limit")
        .eq("id", "default")
        .maybeSingle<Partial<SubscriptionSettingsConfig>>(),
      supabase
        .from("educational_settings")
        .select("levels, branches, hidden_subjects")
        .eq("id", "default")
        .maybeSingle<Partial<EducationalSettingsConfig>>(),
      supabase
        .from("curriculum_versions")
        .select("level_id, version_label, payload")
        .eq("status", "approved")
        .eq("is_active", true)
        .returns<
          Array<Pick<CurriculumVersionRecord, "level_id" | "version_label" | "payload">>
        >(),
    ]);

    const merged: PublicPlatformConfig = {
      subscription: {
        monthly_price_dt: Number(
          subRes.data?.monthly_price_dt ??
            fallback.subscription.monthly_price_dt
        ),
        trimester_price_dt: Number(
          subRes.data?.trimester_price_dt ??
            fallback.subscription.trimester_price_dt
        ),
        free_messages_limit: Number(
          subRes.data?.free_messages_limit ??
            fallback.subscription.free_messages_limit
        ),
      },
      educational: {
        levels:
          Array.isArray(eduRes.data?.levels) && eduRes.data.levels.length > 0
            ? eduRes.data.levels
            : fallback.educational.levels,
        branches:
          Array.isArray(eduRes.data?.branches) && eduRes.data.branches.length > 0
            ? eduRes.data.branches
            : fallback.educational.branches,
        hidden_subjects: eduRes.data?.hidden_subjects ?? {},
      },
      active_curricula: Array.isArray(curRes.data) ? curRes.data : [],
    };

    const available = withActiveCurriculumAvailability(merged);
    cachedPublicConfig = { data: available, expiresAt: Date.now() + CACHE_TTL_MS };
    return available;
  } catch {
    return fallback;
  }
}

export async function getUsageQuotaTotalsServer(): Promise<UsageQuotaTotals> {
  const zero: UsageQuotaTotals = {
    daily_tokens: 0,
    daily_requests: 0,
    monthly_tokens: 0,
    monthly_cost_usd: 0,
  };
  if (!isSupabaseConfigured()) return zero;

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_usage_quota_totals");
    if (!error && data && typeof data === "object") {
      const parsed = data as Partial<UsageQuotaTotals>;
      return {
        daily_tokens: Number(parsed.daily_tokens ?? 0),
        daily_requests: Number(parsed.daily_requests ?? 0),
        monthly_tokens: Number(parsed.monthly_tokens ?? 0),
        monthly_cost_usd: Number(parsed.monthly_cost_usd ?? 0),
      };
    }
    return zero;
  } catch {
    return zero;
  }
}

/**
 * حفظ سجل استخدام محرّك الذكاء الاصطناعي في usage_logs (دون بيانات شخصية)
 */
export async function persistUsageLogServer(entry: {
  sessionHash: string;
  provider: string;
  model: string;
  gradeId: string;
  subjectId: string;
  guardStatus: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  success: boolean;
  errorCode?: string;
  latencyMs: number;
}): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const costUsd = estimateTokenCostUsd(
    entry.model,
    entry.promptTokens,
    entry.completionTokens
  );
  try {
    const supabase = getSupabaseServerClient();
    await supabase.rpc("log_ai_usage_safe", {
      p_session_hash: entry.sessionHash,
      p_provider: entry.provider,
      p_model: entry.model,
      p_grade_id: entry.gradeId,
      p_subject_id: entry.subjectId,
      p_guard_status: entry.guardStatus,
      p_prompt_tokens: entry.promptTokens,
      p_completion_tokens: entry.completionTokens,
      p_total_tokens: entry.totalTokens,
      p_estimated_cost_usd: costUsd,
      p_success: entry.success,
      p_error_code: entry.errorCode ?? null,
      p_latency_ms: entry.latencyMs,
    });
  } catch {
    // لا نُعطّل استجابة التلميذ إذا لم يُنشأ جدول usage_logs بعد
  }
}

/**
 * تسجيل العمليات الإدارية الحساسة في admin_audit_logs
 */
export async function recordAdminAuditLog(
  db: SupabaseClient,
  entry: {
    adminUserId: string;
    adminEmail: string;
    action: string;
    targetSection: string;
    summary: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    await db.from("admin_audit_logs").insert({
      admin_user_id: entry.adminUserId,
      admin_email: entry.adminEmail,
      action: entry.action,
      target_section: entry.targetSection,
      summary: entry.summary,
      metadata: entry.metadata ?? {},
    });
  } catch {
    // تجاهل بصمت إذا لم يُفعّل جدول التدقيق بعد
  }
}
