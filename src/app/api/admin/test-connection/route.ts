import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import { recordAdminAuditLog } from "@/lib/adminConfigStore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const body = (await req.json()) as {
      provider?: "gemini" | "openai";
      model?: string;
    };

    const provider = body.provider === "openai" ? "openai" : "gemini";
    const startedAt = Date.now();

    if (provider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return NextResponse.json({
          ok: false,
          provider: "gemini",
          message: "GEMINI_API_KEY غير مضبوط في متغيرات بيئة الخادم.",
        });
      }

      const model =
        body.model?.trim() ||
        process.env.GEMINI_MODEL?.trim() ||
        "gemini-2.5-flash";

      const ai = new GoogleGenAI({ apiKey });
      const res = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [{ text: "أجب بكلمة واحدة فقط: جاهز" }],
          },
        ],
        config: {
          maxOutputTokens: 20,
          temperature: 0,
        },
      });

      const latencyMs = Date.now() - startedAt;
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "test_ai_connection",
        targetSection: "ai_settings",
        summary: `اختبار اتصال Gemini (${model}) نجح خلال ${latencyMs}ms`,
        metadata: { provider: "gemini", model, latencyMs },
      });

      return NextResponse.json({
        ok: true,
        provider: "gemini",
        model,
        latencyMs,
        sampleReply: res.text?.trim() || "جاهز",
        message: `تم الاتصال بمحرك Gemini (${model}) بنجاح خلال ${latencyMs}ms دون كشف أي مفاتيح.`,
      });
    }

    // OpenAI connectivity check using env var only
    const openAiKey = process.env.OPENAI_API_KEY?.trim();
    if (!openAiKey) {
      return NextResponse.json({
        ok: false,
        provider: "openai",
        message: "OPENAI_API_KEY غير مضبوط بعد في Vercel Environment Variables.",
      });
    }

    const model =
      body.model?.trim() ||
      process.env.OPENAI_MODEL?.trim() ||
      "gpt-4o-mini";

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with one word: OK" }],
        max_tokens: 10,
        temperature: 0,
      }),
    });

    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      return NextResponse.json({
        ok: false,
        provider: "openai",
        model,
        latencyMs,
        message: `فشل اختبار OpenAI برمز HTTP ${response.status}`,
      });
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    await recordAdminAuditLog(session.db, {
      adminUserId: session.userId,
      adminEmail: session.email,
      action: "test_ai_connection",
      targetSection: "ai_settings",
      summary: `اختبار اتصال OpenAI (${model}) نجح خلال ${latencyMs}ms`,
      metadata: { provider: "openai", model, latencyMs },
    });

    return NextResponse.json({
      ok: true,
      provider: "openai",
      model,
      latencyMs,
      sampleReply: payload.choices?.[0]?.message?.content?.trim() || "OK",
      message: `تم الاتصال بمحرك OpenAI (${model}) بنجاح خلال ${latencyMs}ms.`,
    });
  } catch (err) {
    return adminErrorResponse(err, "فشل اختبار الاتصال بالمحرك");
  }
}
