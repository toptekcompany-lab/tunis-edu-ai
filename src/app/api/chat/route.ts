import { NextRequest, NextResponse } from "next/server";
import {
  buildSystemInstruction,
  DEFAULT_GEMINI_MODEL,
  getGeminiClient,
  LessonContextData,
} from "@/lib/gemini";
import { getGradeById, getLessonById, getSubjectById } from "@/data/curriculum";
import lessons6t2 from "@/data/lessons6t2.json";
import lessons8t2 from "@/data/lessons8t2.json";
import lessons1sect2 from "@/data/lessons1sect2.json";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";

const ALL_JSON_LESSONS: LessonContextData[] = [
  ...(lessons6t2 as LessonContextData[]),
  ...(lessons8t2 as LessonContextData[]),
  ...(lessons1sect2 as LessonContextData[]),
];

const FREE_MESSAGES_LIMIT = 3;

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
      return hasVerifiedCookie;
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

    // التحقق من حد الـ 3 رسائل مجانية في الخلفية عند إرسال رسائل التلميذ
    let isActivated = false;
    const freeUsed = Number(req.cookies.get("rafiqi_free_used")?.value || "0");
    if (!isAutoStart) {
      isActivated = await checkServerActivation(req, activationKey, deviceId);
      if (!isActivated && freeUsed >= FREE_MESSAGES_LIMIT) {
        return NextResponse.json(
          {
            error:
              "انتهت الرسائل المجانية الثلاث للتجربة. يرجى إدخال مفتاح التفعيل للمتابعة.",
            requiresActivation: true,
          },
          { status: 402 }
        );
      }
    }

    // البحث في ملفات دروس الثلاثي الثاني (6 ابتدائي، 8 أساسي، 1 ثانوي) إذا وُجد lessonId مطابق
    const jsonLesson = lessonId
      ? ALL_JSON_LESSONS.find((l) => l.id === lessonId)
      : undefined;

    const resolvedLessonData = incomingLessonData ?? jsonLesson;

    if (!message?.trim() && !imageBase64 && !resolvedLessonData && !isAutoStart) {
      return NextResponse.json(
        { error: "الرجاء كتابة سؤال أو اختيار درس أو إرفاق صورة التمرين." },
        { status: 400 }
      );
    }

    const grade = getGradeById(gradeId);
    const subject = getSubjectById(gradeId, subjectId);
    const lessonInfo = lessonId
      ? getLessonById(gradeId, subjectId, lessonId)
      : undefined;

    const resolvedSubjectName =
      resolvedLessonData?.subject ??
      incomingSubjectName ??
      subject?.name ??
      "مادة دراسية";

    const resolvedLessonTitle =
      resolvedLessonData?.title ?? lessonInfo?.lesson.title;

    const hasAnyImageInConversation =
      Boolean(imageBase64) ||
      history.some((item) => Boolean(item.imageBase64));

    const systemInstruction = buildSystemInstruction({
      gradeId,
      gradeName: grade?.name ?? "السنة السادسة ابتدائي",
      subjectId,
      subjectName: resolvedSubjectName,
      trimesterName:
        resolvedLessonData?.trimester ??
        (jsonLesson ? "الثلاثي الثاني" : lessonInfo?.trimester.name),
      lessonTitle: resolvedLessonTitle,
      lessonData: resolvedLessonData,
      hasImage: hasAnyImageInConversation,
    });

    const ai = getGeminiClient();

    // بناء سجل المحادثة بصيغة Google GenAI SDK مع الحفاظ على ترتيب الأدوار (user -> model)
    type ContentPart =
      | { text: string }
      | { inlineData: { mimeType: string; data: string } };

    const contents: Array<{
      role: "user" | "model";
      parts: ContentPart[];
    }> = [];

    const recentHistory = history.slice(-20);

    // إذا بدأت المصفوفة برد المعلم (نتيجة الشرح التلقائي للدرس)، نضيف رسالة بدء من التلميذ ليبدأ الحوار بدور user الصحيح
    if (recentHistory.length > 0 && recentHistory[0].role === "assistant") {
      contents.push({
        role: "user",
        parts: [
          {
            text: resolvedLessonTitle
              ? `ابدأ معي شرح درس "${resolvedLessonTitle}" واطرح عليّ سؤالاً تدريبياً.`
              : "ابدأ معي الشرح والتدريب من فضلك.",
          },
        ],
      });
    }

    for (const item of recentHistory) {
      if (!item.content?.trim() && !item.imageBase64) continue;
      const role: "user" | "model" =
        item.role === "assistant" ? "model" : "user";
      const parts: ContentPart[] = [];

      if (item.imageBase64) {
        const cleaned = item.imageBase64.includes(",")
          ? item.imageBase64.split(",")[1]
          : item.imageBase64;
        parts.push({
          inlineData: {
            mimeType: item.imageMimeType || "image/jpeg",
            data: cleaned,
          },
        });
      }

      if (item.content?.trim()) {
        parts.push({ text: item.content.trim() });
      }

      // دمج الرسائل المتتالية من نفس الدور لضمان تناوب صارم مقبول من Gemini API
      const prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    }

    // بناء رسالة المستخدم الحالية (نص أو بدء تلقائي للدرس + صورة إن وجدت)
    const currentParts: ContentPart[] = [];

    if (imageBase64) {
      const cleanedBase64 = imageBase64.includes(",")
        ? imageBase64.split(",")[1]
        : imageBase64;
      currentParts.push({
        inlineData: {
          mimeType: imageMimeType || "image/jpeg",
          data: cleanedBase64,
        },
      });
    }

    let userPrompt = message?.trim() || "";
    if (!userPrompt && isAutoStart && resolvedLessonData) {
      userPrompt = `لقد اخترتُ للتو درس "${resolvedLessonData.title}" في مادة ${resolvedSubjectName}. قدّم لي شرحاً مبسطاً وسريعاً لفكرة الدرس وقواعده الأساسية، نبّهني باختصار لأهم خطأ شائع أتجنبه، ثم اطرح عليّ سؤالاً تدريبياً قصيراً لأبدأ الإجابة والتدرّب معك.`;
    } else if (!userPrompt && imageBase64) {
      userPrompt =
        "هذه صورة لتمرين من كرّاسي، أرجو قراءته وتبسيطه لي ومساعدتي على حلّه خطوة بخطوة.";
    }

    currentParts.push({ text: userPrompt });

    const lastBeforeCurrent = contents[contents.length - 1];
    if (lastBeforeCurrent && lastBeforeCurrent.role === "user") {
      lastBeforeCurrent.parts.push(...currentParts);
    } else {
      contents.push({
        role: "user",
        parts: currentParts,
      });
    }

    const candidateModels = Array.from(
      new Set([
        DEFAULT_GEMINI_MODEL,
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
      ])
    );

    let response;
    let lastModelError: unknown = null;

    for (const modelName of candidateModels) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            temperature: 0.5,
          },
        });
        break;
      } catch (err) {
        lastModelError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes("503") ||
          msg.includes("UNAVAILABLE") ||
          msg.includes("429") ||
          msg.includes("NOT_FOUND");
        if (!isTransient) {
          throw err;
        }
      }
    }

    if (!response) {
      throw lastModelError ?? new Error("تعذر الاتصال بنموذج Gemini.");
    }

    const rawText =
      response.text ?? "عذراً، لم أتمكن من صياغة الإجابة الآن. حاول مجدداً.";

    // التحقق من علامة منح النجوم عند نجاح التلميذ في حل تمرين
    const starMatch = rawText.match(/\[\[EARN_STARS:(\d+)\]\]/);
    const starsEarned = starMatch ? Number(starMatch[1]) : 0;
    const cleanReply = rawText.replace(/\[\[EARN_STARS:\d+\]\]/g, "").trim();

    const res = NextResponse.json({
      reply: cleanReply,
      starsEarned,
    });

    if (!isAutoStart && !isActivated) {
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
    console.error("Gemini Chat API Error:", error);
    const errMessage =
      error instanceof Error ? error.message : "حدث خطأ غير متوقع";

    const isMissingKey = errMessage.includes("GEMINI_API_KEY");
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
        "مفتاح Google Gemini API غير مفعّل بعد. أضف GEMINI_API_KEY داخل ملف .env.local ثم أعد تشغيل الخادم.";
    } else if (isModelNotFound) {
      userFriendlyError =
        "اسم نموذج Gemini المستخدم غير متاح حالياً. تأكد من ضبط GEMINI_MODEL=gemini-3.5-flash-lite في ملف .env.local.";
    } else if (isAuthError) {
      userFriendlyError =
        "مفتاح GEMINI_API_KEY غير صالح أو لا يملك الصلاحية. يرجى التحقق منه في Google AI Studio.";
    }

    return NextResponse.json(
      {
        error: userFriendlyError,
        details: errMessage,
      },
      { status: isMissingKey ? 503 : 500 }
    );
  }
}
