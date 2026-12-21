import { NextRequest, NextResponse } from "next/server";
import {
  buildSystemInstruction,
  LessonContextData,
} from "@/lib/gemini";
import {
  findLessonWithOverrides,
  toTutorLessonPayload,
} from "@/data/curriculum";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  classifyEducationalInput,
  GUARD_LIMITS,
  UNIFIED_REFUSAL_MESSAGE,
  validateImageAttachment,
} from "@/lib/educationalGuard";
import { checkGuardRateLimit, recordRejectedAttempt } from "@/lib/rateLimiter";
import { runGuardedTutorEngine } from "@/lib/aiEngine";
import {
  getPublicPlatformConfigServer,
  getRuntimeAiSettings,
  getUsageQuotaTotalsServer,
} from "@/lib/adminConfigStore";

function sanitizeErrorDetails(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{15,}/g, "[REDACTED_KEY]")
    .replace(/sk-[0-9A-Za-z_-]{15,}/g, "[REDACTED_KEY]");
}

interface IncomingHistoryMessage {
  role: "user" | "assistant";
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
}

interface ChatRequestBody {
  message?: string;
  history?: IncomingHistoryMessage[];
  gradeId?: string;
  subjectId?: string;
  subjectName?: string;
  lessonId?: string;
  lessonData?: LessonContextData;
  isAutoStart?: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  activationKey?: string;
  deviceId?: string;
}

async function checkServerActivation(
  req: NextRequest,
  bodyKey?: string,
  bodyDeviceId?: string
): Promise<boolean> {
  const cookieRaw = req.cookies.get("rafiqi_sub")?.value;
  let keyToCheck = bodyKey?.trim();
  let deviceToCheck = bodyDeviceId?.trim();
  let hasVerifiedCookie = false;

  if (cookieRaw) {
    try {
      const parsed = JSON.parse(cookieRaw) as {
        key?: string;
        deviceId?: string;
      };
      if (parsed.key && parsed.deviceId) {
        keyToCheck = keyToCheck || parsed.key;
        deviceToCheck = deviceToCheck || parsed.deviceId;
        hasVerifiedCookie = true;
      }
    } catch {
      // تجاهل الكوكي التالف
    }
  }

  if (!keyToCheck || !deviceToCheck) return false;

  if (!isSupabaseConfigured()) {
    return hasVerifiedCookie;
  }

  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from("activation_keys")
      .select("key_code, is_active, expires_at, device_id")
      .eq("key_code", keyToCheck)
      .maybeSingle<{
        key_code: string;
        is_active: boolean;
        expires_at: string | null;
        device_id: string | null;
      }>();

    if (error || !data) {
      return false;
    }

    if (!data.is_active) return false;
    if (
      data.expires_at &&
      new Date(data.expires_at).getTime() <= Date.now()
    ) {
      return false;
    }

    const boundDevices = (data.device_id || "")
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean);
    return boundDevices.includes(deviceToCheck);
  } catch {
    return hasVerifiedCookie;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const {
      message,
      history = [],
      gradeId = "6-primary",
      subjectId = "math",
      subjectName: incomingSubjectName,
      lessonId,
      lessonData: incomingLessonData,
      isAutoStart = false,
      imageBase64,
      imageMimeType,
      activationKey,
      deviceId,
    } = body;

    // 1. استخراج معرّفات التحكم في الاستهلاك وتطبيق Rate Limit على جميع الطلبات
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "";
    const scopedKeys = [
      deviceId ? `dev:${deviceId.trim()}` : "",
      activationKey ? `key:${activationKey.trim()}` : "",
    ].filter(Boolean);
    const rateLimitKeys =
      scopedKeys.length > 0
        ? scopedKeys
        : [clientIp ? `ip:${clientIp}` : "anonymous"];

    const rateResult = checkGuardRateLimit(rateLimitKeys);
    if (!rateResult.allowed) {
      return NextResponse.json(
        {
          error:
            rateResult.reason ||
            "تم تجاوز الحد المسموح به من الطلبات مؤقتاً. حاول بعد قليل.",
          rateLimited: true,
        },
        {
          status: 429,
          headers: rateResult.retryAfterSeconds
            ? { "Retry-After": String(rateResult.retryAfterSeconds) }
            : undefined,
        }
      );
    }

    // 2. جلب الإعدادات الحية من قاعدة البيانات وحدود الاستهلاك دون الحاجة لإعادة النشر
    const [aiSettings, publicConfig, quotaTotals] = await Promise.all([
      getRuntimeAiSettings(),
      getPublicPlatformConfigServer(),
      getUsageQuotaTotalsServer(),
    ]);

    const overDailyReq =
      aiSettings.daily_request_limit > 0 &&
      quotaTotals.daily_requests >= aiSettings.daily_request_limit;
    const overDailyTokens =
      aiSettings.daily_token_limit > 0 &&
      quotaTotals.daily_tokens >= aiSettings.daily_token_limit;
    const overMonthlyTokens =
      aiSettings.monthly_token_limit > 0 &&
      quotaTotals.monthly_tokens >= aiSettings.monthly_token_limit;
    const overMonthlyBudget =
      aiSettings.monthly_budget_usd > 0 &&
      quotaTotals.monthly_cost_usd >= aiSettings.monthly_budget_usd;

    if (
      overDailyReq ||
      overDailyTokens ||
      overMonthlyTokens ||
      overMonthlyBudget
    ) {
      return NextResponse.json(
        {
          error:
            "بلغت المنصة سقف الاستهلاك اليومي أو الشهري المحدد من الإدارة مؤقتاً. يرجى المحاولة لاحقاً.",
          quotaExceeded: true,
        },
        { status: 429 }
      );
    }

    // 3. التحقق من حدود طول المدخلات وحجم وصيغة الصورة
    const trimmedMessage = message?.trim() || "";
    if (trimmedMessage.length > GUARD_LIMITS.maxMessageChars) {
      return NextResponse.json(
        {
          error: `الرسالة طويلة جداً (الحد الأقصى ${GUARD_LIMITS.maxMessageChars} حرفاً). يرجى اختصار سؤالك لتبسيطه خطوة بخطوة.`,
        },
        { status: 400 }
      );
    }

    const imageCheck = validateImageAttachment(imageBase64, imageMimeType);
    if (!imageCheck.valid) {
      return NextResponse.json(
        { error: imageCheck.error || "الصورة المرفقة غير صالحة." },
        { status: 400 }
      );
    }

    // 4. إرسال الدرس ذي الصلة فقط (مع دعم نسخ المناهج المعتمدة في قاعدة البيانات)
    const resolvedFromCurriculum = lessonId
      ? findLessonWithOverrides(lessonId, gradeId, subjectId, publicConfig)
      : findLessonWithOverrides("", gradeId, subjectId, publicConfig);
    const directJsonLesson = resolvedFromCurriculum.lesson;

    const resolvedLessonData: LessonContextData | undefined = directJsonLesson
      ? toTutorLessonPayload(directJsonLesson)
      : incomingLessonData
      ? toTutorLessonPayload({
          id: incomingLessonData.id || lessonId || "custom",
          ...incomingLessonData,
        })
      : undefined;

    if (!trimmedMessage && !imageBase64 && !resolvedLessonData && !isAutoStart) {
      return NextResponse.json(
        { error: "الرجاء كتابة سؤال أو اختيار درس أو إرفاق صورة التمرين." },
        { status: 400 }
      );
    }

    const activeRefusalMessage =
      aiSettings.refusal_message?.trim() || UNIFIED_REFUSAL_MESSAGE;

    // 5. طبقة Educational Guard قبل استدعاء محرك الذكاء الاصطناعي الرئيسي وقبل خصم التجربة المجانية
    const guardDecision = classifyEducationalInput({
      message: trimmedMessage,
      history: history.slice(-GUARD_LIMITS.maxHistoryTurns),
      gradeId,
      subjectId,
      subjectName: incomingSubjectName,
      lessonData: resolvedLessonData,
      isAutoStart,
      hasImage: Boolean(imageBase64),
      imageBase64,
      imageMimeType,
      customRefusalMessage: activeRefusalMessage,
    });

    if (guardDecision.classification !== "EDUCATIONAL") {
      recordRejectedAttempt(rateLimitKeys);
      return NextResponse.json({
        reply: guardDecision.reply || activeRefusalMessage,
        starsEarned: 0,
        guardStatus: guardDecision.classification,
        guardReason: guardDecision.reason,
        consumeFreeQuota: false,
      });
    }

    // 6. التحقق من حد الرسائل المجانية الديناميكي في الخلفية للأسئلة التربوية فقط
    const freeMessagesLimit = Math.max(
      0,
      Math.round(publicConfig.subscription.free_messages_limit ?? 3)
    );
    const isPureAutoStart = Boolean(
      isAutoStart && !trimmedMessage && !imageBase64 && resolvedLessonData
    );
    let isActivated = false;
    const freeUsed = Number(req.cookies.get("rafiqi_free_used")?.value || "0");
    if (!isPureAutoStart) {
      isActivated = await checkServerActivation(req, activationKey, deviceId);
      if (!isActivated && freeUsed >= freeMessagesLimit) {
        return NextResponse.json(
          {
            error:
              freeMessagesLimit === 0
                ? "التجربة المجانية متوقفة حالياً. يرجى إدخال مفتاح التفعيل للمتابعة."
                : `انتهت الرسائل المجانية (${freeMessagesLimit}) للتجربة. يرجى إدخال مفتاح التفعيل للمتابعة.`,
            requiresActivation: true,
          },
          { status: 402 }
        );
      }
    }

    const grade = resolvedFromCurriculum.grade;
    const subject = resolvedFromCurriculum.subject;

    const resolvedSubjectName =
      resolvedLessonData?.subject ??
      incomingSubjectName ??
      subject?.name ??
      "مادة دراسية";

    const resolvedLessonTitle =
      resolvedLessonData?.title ?? directJsonLesson?.title;

    const resolvedTrimesterName =
      resolvedLessonData?.trimester ?? directJsonLesson?.trimester;

    const hasAnyImageInConversation =
      Boolean(imageBase64) ||
      history.some((item) => Boolean(item.imageBase64));

    const resolvedSubjectLanguage =
      resolvedLessonData?.language_of_instruction ??
      directJsonLesson?.teaching_language ??
      subject?.language;

    const systemInstruction = buildSystemInstruction({
      gradeId,
      gradeName: grade?.name ?? "السنة السادسة ابتدائي",
      subjectId,
      subjectName: resolvedSubjectName,
      subjectLanguage: resolvedSubjectLanguage,
      trimesterName: resolvedTrimesterName,
      lessonTitle: resolvedLessonTitle,
      lessonData: resolvedLessonData,
      hasImage: hasAnyImageInConversation,
      runtimePolicy: {
        simplificationStyle: aiSettings.simplification_style,
        teachingLanguagePolicy: aiSettings.teaching_language_policy,
        customTutorInstructions: aiSettings.custom_tutor_instructions,
        refusalMessage: activeRefusalMessage,
      },
    });

    let userPrompt = trimmedMessage;
    if (!userPrompt && isAutoStart && resolvedLessonData) {
      userPrompt = `لقد اخترتُ للتو درس "${resolvedLessonData.title}" في مادة ${resolvedSubjectName}. قدّم لي شرحاً مبسطاً وسريعاً لفكرة الدرس وقواعده الأساسية، نبّهني باختصار لأهم خطأ شائع أتجنبه، ثم اطرح عليّ سؤالاً تدريبياً قصيراً لأبدأ الإجابة والتدرّب معك.`;
    } else if (!userPrompt && imageBase64) {
      userPrompt =
        "هذه صورة لتمرين من كرّاسي، أرجو قراءته وتبسيطه لي ومساعدتي على حلّه خطوة بخطوة.";
    }

    // 7. تشغيل محرك الذكاء الاصطناعي الموحّد (Gemini / OpenAI) مع فحص المخرجات وتسجيل Tokens
    const engineResult = await runGuardedTutorEngine({
      systemInstruction,
      history,
      userPrompt,
      imageBase64,
      imageMimeType,
      resolvedLessonTitle,
      gradeId,
      subjectId,
      classification: guardDecision.classification,
      sessionSeed: deviceId || activationKey || clientIp,
      runtimeOptions: {
        primaryProvider: aiSettings.primary_provider,
        fallbackEnabled: aiSettings.fallback_enabled,
        autoSelectByDifficulty: aiSettings.auto_select_by_difficulty,
        geminiModel: aiSettings.gemini_model,
        openaiModel: aiSettings.openai_model,
        approvedGeminiModels: aiSettings.approved_gemini_models,
        approvedOpenAiModels: aiSettings.approved_openai_models,
      },
    });

    const isModelRefusal =
      engineResult.reply.trim() === UNIFIED_REFUSAL_MESSAGE ||
      engineResult.reply.includes(UNIFIED_REFUSAL_MESSAGE) ||
      engineResult.reply.trim() === activeRefusalMessage ||
      engineResult.reply.includes(activeRefusalMessage);

    if (isModelRefusal) {
      recordRejectedAttempt(rateLimitKeys);
    }

    const shouldConsumeFreeQuota =
      !isPureAutoStart && !isActivated && !isModelRefusal;

    const res = NextResponse.json({
      reply: engineResult.reply,
      starsEarned: engineResult.starsEarned,
      guardStatus: isModelRefusal ? "OFF_TOPIC" : guardDecision.classification,
      consumeFreeQuota: !isModelRefusal,
    });

    if (shouldConsumeFreeQuota) {
      res.cookies.set(
        "rafiqi_free_used",
        String((Number.isFinite(freeUsed) ? freeUsed : 0) + 1),
        {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        }
      );
    }

    return res;
  } catch (error) {
    console.error("Guarded Tutor Chat API Error:", error);
    const errMessage =
      error instanceof Error ? error.message : "حدث خطأ غير متوقع";

    const isMissingKey =
      errMessage.includes("GEMINI_API_KEY") ||
      errMessage.includes("OPENAI_API_KEY");
    const isModelNotFound =
      errMessage.includes("NOT_FOUND") || errMessage.includes("404");
    const isAuthError =
      errMessage.includes("API_KEY_INVALID") ||
      errMessage.includes("PERMISSION_DENIED") ||
      errMessage.includes("401") ||
      errMessage.includes("403");

    let userFriendlyError =
      "تعذر الاتصال بالمعلم الذكي حالياً. يرجى المحاولة مرة أخرى.";
    if (isMissingKey) {
      userFriendlyError =
        "مفتاح محرك الذكاء الاصطناعي غير مفعّل بعد في ملف البيئة.";
    } else if (isModelNotFound) {
      userFriendlyError =
        "اسم نموذج الذكاء الاصطناعي المستخدم غير متاح حالياً. تأكد من إعدادات النموذج في ملف البيئة.";
    } else if (isAuthError) {
      userFriendlyError =
        "مفتاح API غير صالح أو لا يملك الصلاحية. يرجى التحقق منه.";
    }

    return NextResponse.json(
      {
        error: userFriendlyError,
        details: sanitizeErrorDetails(errMessage),
      },
      { status: isMissingKey ? 503 : 500 }
    );
  }
}
