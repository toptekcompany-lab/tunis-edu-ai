import { NextRequest, NextResponse } from "next/server";
import { RAW_CORRIGE_CURRICULA } from "@/data/curriculum";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import {
  getRuntimeAiSettings,
  getUsageQuotaTotalsServer,
} from "@/lib/adminConfigStore";
import {
  DEFAULT_EDUCATIONAL_SETTINGS,
  DEFAULT_SUBSCRIPTION_SETTINGS,
} from "@/lib/adminDefaults";
import type {
  ActivationKeyAdminRow,
  AdminAuditLogRecord,
  CurriculumVersionRecord,
  EducationalSettingsConfig,
  SubscriptionSettingsConfig,
  SystemPromptVersionRecord,
  UsageLogRecord,
} from "@/lib/adminTypes";

export const dynamic = "force-dynamic";

function isMissingTableError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const msg = error.message?.toLowerCase() || "";
  return (
    error.code === "42P01" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const db = session.db;

    const [
      aiSettings,
      quotaTotals,
      promptRes,
      eduRes,
      curRes,
      subRes,
      keysRes,
      usageRes,
      auditRes,
    ] = await Promise.all([
      getRuntimeAiSettings(db),
      getUsageQuotaTotalsServer(),
      db
        .from("system_prompt_versions")
        .select("*")
        .order("version_number", { ascending: false })
        .limit(20),
      db
        .from("educational_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle<EducationalSettingsConfig>(),
      db
        .from("curriculum_versions")
        .select(
          "id, level_id, version_label, status, is_active, payload, lesson_count, change_note, created_by, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(25),
      db
        .from("subscription_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle<SubscriptionSettingsConfig>(),
      db
        .from("activation_keys")
        .select(
          "id, key_code, student_name, parent_phone, is_active, expires_at, device_id, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(120),
      db
        .from("usage_logs")
        .select(
          "id, session_hash, provider, model, grade_id, subject_id, guard_status, prompt_tokens, completion_tokens, total_tokens, estimated_cost_usd, success, error_code, latency_ms, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(60),
      db
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

    const migrationMissing =
      isMissingTableError(promptRes.error) ||
      isMissingTableError(eduRes.error) ||
      isMissingTableError(curRes.error) ||
      isMissingTableError(subRes.error) ||
      isMissingTableError(usageRes.error) ||
      isMissingTableError(auditRes.error);

    const baselineCurricula = Object.entries(RAW_CORRIGE_CURRICULA).map(
      ([gradeKey, raw]) => ({
        gradeKey,
        level_id: raw.level_id,
        level_name: raw.level_name,
        payload: raw,
      })
    );

    return NextResponse.json({
      admin: {
        userId: session.userId,
        email: session.email,
        role: session.role,
        aal: session.aal,
      },
      envStatus: {
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
        supabaseServiceRoleConfigured: Boolean(
          process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
        ),
        strict2FA:
          process.env.ADMIN_REQUIRE_2FA?.trim().toLowerCase() !== "false",
      },
      migrationMissing,
      aiSettings,
      quotaTotals,
      promptVersions: (promptRes.data ?? []) as SystemPromptVersionRecord[],
      educationalSettings: {
        ...DEFAULT_EDUCATIONAL_SETTINGS,
        ...eduRes.data,
        levels: eduRes.data?.levels?.length
          ? eduRes.data.levels
          : DEFAULT_EDUCATIONAL_SETTINGS.levels,
        branches: eduRes.data?.branches?.length
          ? eduRes.data.branches
          : DEFAULT_EDUCATIONAL_SETTINGS.branches,
      },
      curriculumVersions: (curRes.data ?? []) as CurriculumVersionRecord[],
      baselineCurricula,
      subscriptionSettings: subRes.data ?? DEFAULT_SUBSCRIPTION_SETTINGS,
      activationKeys: (keysRes.data ?? []) as ActivationKeyAdminRow[],
      activationKeysError: keysRes.error?.message || null,
      usageLogs: (usageRes.data ?? []) as UsageLogRecord[],
      auditLogs: (auditRes.data ?? []) as AdminAuditLogRecord[],
    });
  } catch (err) {
    return adminErrorResponse(err, "تعذر تحميل بيانات لوحة التحكم");
  }
}
