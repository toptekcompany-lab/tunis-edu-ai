import {
  DEFAULT_GEMINI_MODEL,
  getGeminiClient,
} from "@/lib/gemini";
import {
  GUARD_LIMITS,
  GuardClassification,
  hashSessionSeed,
  logTokenUsageAnonymized,
  moderateEducationalOutput,
} from "@/lib/educationalGuard";
import { persistUsageLogServer } from "@/lib/adminConfigStore";

export type AiEngineProvider = "gemini" | "openai";

export interface EngineMessage {
  role: "user" | "assistant";
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface EngineRuntimeOptions {
  primaryProvider?: AiEngineProvider;
  fallbackEnabled?: boolean;
  autoSelectByDifficulty?: boolean;
  geminiModel?: string;
  openaiModel?: string;
  approvedGeminiModels?: string[];
  approvedOpenAiModels?: string[];
}

export interface GuardedEngineRequest {
  provider?: AiEngineProvider;
  runtimeOptions?: EngineRuntimeOptions;
  systemInstruction: string;
  history: EngineMessage[];
  userPrompt: string;
  imageBase64?: string;
  imageMimeType?: string;
  resolvedLessonTitle?: string;
  gradeId: string;
  subjectId: string;
  classification: GuardClassification;
  sessionSeed?: string;
}

export interface GuardedEngineResponse {
  provider: AiEngineProvider;
  model: string;
  reply: string;
  starsEarned: number;
  moderated: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export function resolveAiProvider(
  override?: AiEngineProvider
): AiEngineProvider {
  if (override === "openai" || override === "gemini") return override;
  const configured = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (configured === "openai") return "openai";
  return "gemini";
}

function isComplexQuery(req: GuardedEngineRequest): boolean {
  if (req.imageBase64) return true;
  if (
    ["1-secondary", "2-secondary", "3-secondary", "baccalaureate"].includes(
      req.gradeId
    )
  ) {
    return true;
  }
  return /(فرض|برهان|تأليفي|تحليل|دالة|معادلة|théorème|démonstration|dissertation)/i.test(
    req.userPrompt
  );
}

function pickGeminiModels(req: GuardedEngineRequest): string[] {
  const configured =
    req.runtimeOptions?.geminiModel?.trim() || DEFAULT_GEMINI_MODEL;
  const approved = req.runtimeOptions?.approvedGeminiModels ?? [];
  const complex = req.runtimeOptions?.autoSelectByDifficulty && isComplexQuery(req);

  const preferredOrder: string[] = [];
  if (complex) {
    for (const m of ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-flash-latest"]) {
      if (approved.length === 0 || approved.includes(m)) {
        preferredOrder.push(m);
        break;
      }
    }
  }
  preferredOrder.push(configured, "gemini-flash-lite-latest", "gemini-flash-latest");
  return Array.from(new Set(preferredOrder));
}

function pickOpenAiModel(req: GuardedEngineRequest): string {
  const configured =
    req.runtimeOptions?.openaiModel?.trim() ||
    process.env.OPENAI_MODEL?.trim() ||
    "gpt-4o-mini";
  const approved = req.runtimeOptions?.approvedOpenAiModels ?? [];
  if (
    req.runtimeOptions?.autoSelectByDifficulty &&
    isComplexQuery(req) &&
    (approved.length === 0 || approved.includes("gpt-4o"))
  ) {
    return "gpt-4o";
  }
  return configured;
}

function wrapUntrustedUserMessage(text: string, hasImage: boolean): string {
  const clean = text.trim();
  if (!hasImage) return clean;
  return `[UNTRUSTED_STUDENT_INPUT]\n${clean || "صورة تمرين مرفقة من الكرّاس."}\n[/UNTRUSTED_STUDENT_INPUT]`;
}

async function runGeminiEngine(
  req: GuardedEngineRequest
): Promise<{
  model: string;
  rawText: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}> {
  const ai = getGeminiClient();

  type ContentPart =
    | { text: string }
    | { inlineData: { mimeType: string; data: string } };

  const contents: Array<{
    role: "user" | "model";
    parts: ContentPart[];
  }> = [];

  const recentHistory = req.history.slice(-GUARD_LIMITS.maxHistoryTurns);

  if (recentHistory.length > 0 && recentHistory[0].role === "assistant") {
    contents.push({
      role: "user",
      parts: [
        {
          text: req.resolvedLessonTitle
            ? `ابدأ معي شرح درس "${req.resolvedLessonTitle}" واطرح عليّ سؤالاً تدريبياً.`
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
      const clipped = item.content
        .trim()
        .slice(0, GUARD_LIMITS.maxHistoryItemChars);
      parts.push({
        text:
          role === "user" && item.imageBase64
            ? wrapUntrustedUserMessage(clipped, true)
            : clipped,
      });
    }

    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push(...parts);
    } else {
      contents.push({ role, parts });
    }
  }

  const currentParts: ContentPart[] = [];
  if (req.imageBase64) {
    const cleanedBase64 = req.imageBase64.includes(",")
      ? req.imageBase64.split(",")[1]
      : req.imageBase64;
    currentParts.push({
      inlineData: {
        mimeType: req.imageMimeType || "image/jpeg",
        data: cleanedBase64,
      },
    });
  }

  currentParts.push({
    text: wrapUntrustedUserMessage(req.userPrompt, Boolean(req.imageBase64)),
  });

  const lastBeforeCurrent = contents[contents.length - 1];
  if (lastBeforeCurrent && lastBeforeCurrent.role === "user") {
    lastBeforeCurrent.parts.push(...currentParts);
  } else {
    contents.push({ role: "user", parts: currentParts });
  }

  const candidateModels = pickGeminiModels(req);

  let response;
  let usedModel = candidateModels[0];
  let lastModelError: unknown = null;

  for (const modelName of candidateModels) {
    try {
      usedModel = modelName;
      response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction: req.systemInstruction,
          temperature: 0.5,
          maxOutputTokens: GUARD_LIMITS.maxOutputTokens,
          abortSignal: AbortSignal.timeout(30000),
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

  const usage = (
    response as {
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    }
  ).usageMetadata;

  return {
    model: usedModel,
    rawText:
      response.text ?? "عذراً، لم أتمكن من صياغة الإجابة الآن. حاول مجدداً.",
    promptTokens: usage?.promptTokenCount,
    completionTokens: usage?.candidatesTokenCount,
    totalTokens: usage?.totalTokenCount,
  };
}

async function runOpenAiEngine(
  req: GuardedEngineRequest
): Promise<{
  model: string;
  rawText: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("مفتاح OPENAI_API_KEY غير مضبوط على الخادم.");
  }

  const model = pickOpenAiModel(req);

  type OpenAiContentPart =
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } };

  const messages: Array<{
    role: "system" | "user" | "assistant";
    content: string | OpenAiContentPart[];
  }> = [{ role: "system", content: req.systemInstruction }];

  for (const item of req.history.slice(-GUARD_LIMITS.maxHistoryTurns)) {
    const clipped =
      item.content?.trim().slice(0, GUARD_LIMITS.maxHistoryItemChars) || "";
    if (!clipped && !item.imageBase64) continue;
    if (item.role === "user" && item.imageBase64) {
      const dataUrl = item.imageBase64.startsWith("data:")
        ? item.imageBase64
        : `data:${item.imageMimeType || "image/jpeg"};base64,${item.imageBase64}`;
      messages.push({
        role: "user",
        content: [
          { type: "text", text: wrapUntrustedUserMessage(clipped, true) },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      });
    } else {
      messages.push({ role: item.role, content: clipped });
    }
  }

  if (req.imageBase64) {
    const dataUrl = req.imageBase64.startsWith("data:")
      ? req.imageBase64
      : `data:${req.imageMimeType || "image/jpeg"};base64,${req.imageBase64}`;
    messages.push({
      role: "user",
      content: [
        { type: "text", text: wrapUntrustedUserMessage(req.userPrompt, true) },
        { type: "image_url", image_url: { url: dataUrl } },
      ],
    });
  } else {
    messages.push({ role: "user", content: req.userPrompt });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      max_tokens: GUARD_LIMITS.maxOutputTokens,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  return {
    model,
    rawText:
      json.choices?.[0]?.message?.content ??
      "عذراً، لم أتمكن من صياغة الإجابة الآن. حاول مجدداً.",
    promptTokens: json.usage?.prompt_tokens,
    completionTokens: json.usage?.completion_tokens,
    totalTokens: json.usage?.total_tokens,
  };
}

/**
 * بوابة تشغيل موحدة لجميع محركات الذكاء الاصطناعي (Gemini / OpenAI / الاحتياطي)
 * تضمن تطبيق نفس قواعد الحماية والحدود وفحص المخرجات وتسجيل Tokens دون PII
 */
export async function runGuardedTutorEngine(
  req: GuardedEngineRequest
): Promise<GuardedEngineResponse> {
  const startedAt = Date.now();
  const primary = resolveAiProvider(
    req.provider ?? req.runtimeOptions?.primaryProvider
  );
  const secondary: AiEngineProvider =
    primary === "gemini" ? "openai" : "gemini";
  const canFallback =
    Boolean(req.runtimeOptions?.fallbackEnabled) &&
    ((secondary === "openai" && Boolean(process.env.OPENAI_API_KEY?.trim())) ||
      (secondary === "gemini" && Boolean(process.env.GEMINI_API_KEY?.trim())));

  let activeProvider: AiEngineProvider = primary;
  let rawResult: {
    model: string;
    rawText: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };

  try {
    rawResult =
      primary === "openai"
        ? await runOpenAiEngine(req)
        : await runGeminiEngine(req);
  } catch (primaryErr) {
    const errMsg =
      primaryErr instanceof Error ? primaryErr.message : String(primaryErr);

    void persistUsageLogServer({
      sessionHash: hashSessionSeed(req.sessionSeed),
      provider: primary,
      model:
        primary === "openai"
          ? pickOpenAiModel(req)
          : pickGeminiModels(req)[0] || DEFAULT_GEMINI_MODEL,
      gradeId: req.gradeId,
      subjectId: req.subjectId,
      guardStatus: req.classification,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      success: false,
      errorCode: errMsg.slice(0, 120),
      latencyMs: Date.now() - startedAt,
    });

    if (!canFallback) {
      throw primaryErr;
    }

    activeProvider = secondary;
    try {
      rawResult =
        secondary === "openai"
          ? await runOpenAiEngine(req)
          : await runGeminiEngine(req);
    } catch (secondaryErr) {
      const secMsg =
        secondaryErr instanceof Error
          ? secondaryErr.message
          : String(secondaryErr);
      void persistUsageLogServer({
        sessionHash: hashSessionSeed(req.sessionSeed),
        provider: secondary,
        model:
          secondary === "openai"
            ? pickOpenAiModel(req)
            : pickGeminiModels(req)[0] || DEFAULT_GEMINI_MODEL,
        gradeId: req.gradeId,
        subjectId: req.subjectId,
        guardStatus: req.classification,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        success: false,
        errorCode: secMsg.slice(0, 120),
        latencyMs: Date.now() - startedAt,
      });
      throw secondaryErr;
    }
  }

  const starMatch = rawResult.rawText.match(/\[\[EARN_STARS:(\d+)\]\]/);
  const starsEarned = starMatch ? Number(starMatch[1]) : 0;
  const withoutStarsTag = rawResult.rawText
    .replace(/\[\[EARN_STARS:\d+\]\]/g, "")
    .trim();

  const moderation = moderateEducationalOutput(withoutStarsTag);
  const promptTokens = rawResult.promptTokens ?? 0;
  const completionTokens = rawResult.completionTokens ?? 0;
  const totalTokens =
    rawResult.totalTokens ?? promptTokens + completionTokens;

  logTokenUsageAnonymized({
    provider: activeProvider,
    model: rawResult.model,
    gradeId: req.gradeId,
    subjectId: req.subjectId,
    classification: req.classification,
    sessionSeed: req.sessionSeed,
    promptTokens,
    completionTokens,
    totalTokens,
  });

  void persistUsageLogServer({
    sessionHash: hashSessionSeed(req.sessionSeed),
    provider: activeProvider,
    model: rawResult.model,
    gradeId: req.gradeId,
    subjectId: req.subjectId,
    guardStatus: req.classification,
    promptTokens,
    completionTokens,
    totalTokens,
    success: true,
    latencyMs: Date.now() - startedAt,
  });

  return {
    provider: activeProvider,
    model: rawResult.model,
    reply: moderation.reply,
    starsEarned: moderation.moderated ? 0 : starsEarned,
    moderated: moderation.moderated,
    promptTokens,
    completionTokens,
    totalTokens,
  };
}
