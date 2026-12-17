import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import {
  invalidateAdminRuntimeCaches,
  recordAdminAuditLog,
} from "@/lib/adminConfigStore";
import type {
  SimplificationStyle,
  SystemPromptVersionRecord,
  TeachingLanguagePolicy,
} from "@/lib/adminTypes";
import { UNIFIED_REFUSAL_MESSAGE } from "@/lib/educationalGuard";

export const dynamic = "force-dynamic";

interface AiSettingsBody {
  action?: "update_ai_settings" | "update_prompt" | "rollback_prompt";
  primary_provider?: "gemini" | "openai";
  fallback_enabled?: boolean;
  auto_select_by_difficulty?: boolean;
  gemini_model?: string;
  openai_model?: string;
  approved_gemini_models?: string[];
  approved_openai_models?: string[];
  daily_token_limit?: number;
  monthly_token_limit?: number;
  daily_request_limit?: number;
  monthly_budget_usd?: number;
  simplification_style?: SimplificationStyle;
  teaching_language_policy?: TeachingLanguagePolicy;
  custom_tutor_instructions?: string;
  refusal_message?: string;
  change_note?: string;
  versionId?: string;
}

function clampPositive(value: unknown, fallback: number, min = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) return fallback;
  return num;
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const body = (await req.json()) as AiSettingsBody;
    const action = body.action || "update_ai_settings";

    if (action === "update_ai_settings") {
      const primaryProvider =
        body.primary_provider === "openai" ? "openai" : "gemini";
      const approvedGemini = Array.isArray(body.approved_gemini_models)
        ? body.approved_gemini_models.map((s) => s.trim()).filter(Boolean)
        : ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.5-pro"];
      const approvedOpenai = Array.isArray(body.approved_openai_models)
        ? body.approved_openai_models.map((s) => s.trim()).filter(Boolean)
        : ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"];

      const geminiModel =
        body.gemini_model?.trim() || approvedGemini[0] || "gemini-3.5-flash-lite";
      const openaiModel =
        body.openai_model?.trim() || approvedOpenai[0] || "gpt-4o-mini";

      const updatePayload = {
        id: "default",
        primary_provider: primaryProvider,
        fallback_enabled: Boolean(body.fallback_enabled),
        auto_select_by_difficulty: Boolean(body.auto_select_by_difficulty),
        gemini_model: geminiModel,
        openai_model: openaiModel,
        approved_gemini_models: approvedGemini.includes(geminiModel)
          ? approvedGemini
          : [geminiModel, ...approvedGemini],
        approved_openai_models: approvedOpenai.includes(openaiModel)
          ? approvedOpenai
          : [openaiModel, ...approvedOpenai],
        daily_token_limit: Math.round(
          clampPositive(body.daily_token_limit, 500000, 1000)
        ),
        monthly_token_limit: Math.round(
          clampPositive(body.monthly_token_limit, 10000000, 10000)
        ),
        daily_request_limit: Math.round(
          clampPositive(body.daily_request_limit, 3000, 10)
        ),
        monthly_budget_usd: Number(
          clampPositive(body.monthly_budget_usd, 50, 1).toFixed(2)
        ),
        updated_at: new Date().toISOString(),
        updated_by: session.email,
      };

      const { data, error } = await session.db
        .from("ai_settings")
        .upsert(updatePayload, { onConflict: "id" })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "update_ai_settings",
        targetSection: "ai_settings",
        summary: `تحديث إعدادات الذكاء الاصطناعي (المحرك الرئيسي: ${primaryProvider}, Gemini: ${geminiModel}, OpenAI: ${openaiModel})`,
        metadata: { primaryProvider, geminiModel, openaiModel },
      });

      return NextResponse.json({ ok: true, aiSettings: data });
    }

    if (action === "update_prompt") {
      const style: SimplificationStyle =
        body.simplification_style === "very_simple" ||
        body.simplification_style === "exam_focused"
          ? body.simplification_style
          : "balanced";
      const languagePolicy: TeachingLanguagePolicy =
        body.teaching_language_policy === "arabic_with_french_terms" ||
        body.teaching_language_policy === "bilingual"
          ? body.teaching_language_policy
          : "official_per_grade";

      const customTutorInstructions = (
        body.custom_tutor_instructions ?? ""
      ).slice(0, 6000);
      const refusalMessage = (
        body.refusal_message?.trim() || UNIFIED_REFUSAL_MESSAGE
      ).slice(0, 500);

      const { data: latestRow } = await session.db
        .from("system_prompt_versions")
        .select("version_number")
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle<{ version_number: number }>();

      const nextVersion = (latestRow?.version_number ?? 0) + 1;

      const { data: updatedSettings, error: settingsErr } = await session.db
        .from("ai_settings")
        .upsert(
          {
            id: "default",
            simplification_style: style,
            teaching_language_policy: languagePolicy,
            custom_tutor_instructions: customTutorInstructions,
            refusal_message: refusalMessage,
            updated_at: new Date().toISOString(),
            updated_by: session.email,
          },
          { onConflict: "id" }
        )
        .select("*")
        .single();

      if (settingsErr) {
        return NextResponse.json({ error: settingsErr.message }, { status: 400 });
      }

      const { data: newVersion, error: verErr } = await session.db
        .from("system_prompt_versions")
        .insert({
          version_number: nextVersion,
          simplification_style: style,
          teaching_language_policy: languagePolicy,
          custom_tutor_instructions: customTutorInstructions,
          refusal_message: refusalMessage,
          change_note:
            body.change_note?.trim() || `تحديث التعليمات الإدارية (v${nextVersion})`,
          created_by: session.email,
        })
        .select("*")
        .single();

      if (verErr) {
        return NextResponse.json({ error: verErr.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "update_system_prompt",
        targetSection: "system_prompt",
        summary: `حفظ نسخة جديدة من تعليمات المعلم الذكي v${nextVersion}`,
        metadata: { versionNumber: nextVersion, style, languagePolicy },
      });

      return NextResponse.json({
        ok: true,
        aiSettings: updatedSettings,
        version: newVersion,
      });
    }

    if (action === "rollback_prompt") {
      if (!body.versionId) {
        return NextResponse.json(
          { error: "معرّف النسخة مطلوب للاسترجاع." },
          { status: 400 }
        );
      }

      const { data: targetVersion, error: findErr } = await session.db
        .from("system_prompt_versions")
        .select("*")
        .eq("id", body.versionId)
        .single<SystemPromptVersionRecord>();

      if (findErr || !targetVersion) {
        return NextResponse.json(
          { error: "لم يتم العثور على نسخة التعليمات المطلوبة." },
          { status: 404 }
        );
      }

      const { data: updatedSettings, error: updErr } = await session.db
        .from("ai_settings")
        .upsert(
          {
            id: "default",
            simplification_style: targetVersion.simplification_style,
            teaching_language_policy: targetVersion.teaching_language_policy,
            custom_tutor_instructions: targetVersion.custom_tutor_instructions,
            refusal_message:
              targetVersion.refusal_message || UNIFIED_REFUSAL_MESSAGE,
            updated_at: new Date().toISOString(),
            updated_by: session.email,
          },
          { onConflict: "id" }
        )
        .select("*")
        .single();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "rollback_system_prompt",
        targetSection: "system_prompt",
        summary: `استرجاع نسخة تعليمات المعلم الذكي v${targetVersion.version_number}`,
        metadata: { restoredVersionId: targetVersion.id },
      });

      return NextResponse.json({
        ok: true,
        aiSettings: updatedSettings,
        restoredVersion: targetVersion,
      });
    }

    return NextResponse.json({ error: "إجراء غير مدعوم." }, { status: 400 });
  } catch (err) {
    return adminErrorResponse(err, "تعذر حفظ إعدادات الذكاء الاصطناعي");
  }
}
