import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import { isValidTunisianPhone, normalizeTunisianPhone } from "@/lib/phone";

interface VerifyKeyBody {
  key?: string;
  keyCode?: string;
  deviceId?: string;
  parentPhone?: string;
}

interface ActivationKeyRow {
  id: string | number;
  key_code: string;
  student_name?: string | null;
  is_active: boolean;
  expires_at: string | null;
  device_id: string | null;
}

const MAX_DEVICES_PER_KEY = 2;

function isDefaultStudentName(name?: string | null): boolean {
  const trimmed = name?.trim() ?? "";
  if (!trimmed) return true;
  return /^(مشترك\s*جديد|تلميذ\s*جديد|مستخدم\s*جديد|بدون\s*اسم|default|new\s*(student|subscriber|user))$/i.test(
    trimmed
  );
}

/**
 * تحليل قائمة المعرّفات المرتبطة بالمفتاح (ندعم تخزينها مفصولة بفاصلة أو JSON أو نص واحد في حقل device_id)
 */
function parseBoundDevices(rawDeviceId: string | null | undefined): string[] {
  if (!rawDeviceId || !rawDeviceId.trim()) return [];
  const trimmed = rawDeviceId.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((d) => String(d).trim()).filter(Boolean);
      }
    } catch {
      // متابعة التحليل كنص عادي
    }
  }
  return trimmed
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VerifyKeyBody;
    const rawKey = (body.keyCode ?? body.key)?.trim();
    const deviceId = body.deviceId?.trim();
    const rawParentPhone = body.parentPhone?.trim();
    const normalizedPhone = normalizeTunisianPhone(rawParentPhone);

    if (!rawKey) {
      return NextResponse.json(
        { valid: false, error: "الرجاء إدخال مفتاح التفعيل." },
        { status: 400 }
      );
    }

    if (!deviceId) {
      return NextResponse.json(
        { valid: false, error: "تعذر التعرّف على معرّف الجهاز." },
        { status: 400 }
      );
    }

    if (rawParentPhone && !isValidTunisianPhone(normalizedPhone)) {
      return NextResponse.json(
        {
          valid: false,
          error:
            "رقم هاتف الولي يجب أن يتكوّن من 8 أرقام تونسية صحيحة (مثال: 20123456 أو 55123456).",
        },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          valid: false,
          error:
            "رابط مشروع Supabase غير مكتمل في .env.local. يجب وضع رابط مشروعك الكامل من شكل https://xxxx.supabase.co بدل https://supabase.co.",
        },
        { status: 503 }
      );
    }

    const supabase = getSupabaseServerClient();

    const keyCandidates = Array.from(new Set([rawKey, rawKey.toUpperCase()]));
    const { data: keyRow, error: fetchError } = await supabase
      .from("activation_keys")
      .select("id, key_code, student_name, is_active, expires_at, device_id")
      .in("key_code", keyCandidates)
      .limit(1)
      .maybeSingle<ActivationKeyRow>();

    if (fetchError) {
      console.error("Supabase verify-key fetch error:", fetchError);
      return NextResponse.json(
        {
          valid: false,
          error:
            "تعذر الاتصال بقاعدة بيانات التفعيل (تأكد من إعداد رابط Supabase وجدول activation_keys).",
          details: fetchError.message,
        },
        { status: 500 }
      );
    }

    if (!keyRow) {
      return NextResponse.json(
        { valid: false, error: "مفتاح التفعيل غير صحيح أو غير موجود." },
        { status: 404 }
      );
    }

    if (!keyRow.is_active) {
      return NextResponse.json(
        { valid: false, error: "مفتاح التفعيل هذا موقوف أو غير مفعّل." },
        { status: 403 }
      );
    }

    if (keyRow.expires_at) {
      const expiresTime = new Date(keyRow.expires_at).getTime();
      if (!Number.isNaN(expiresTime) && expiresTime <= Date.now()) {
        return NextResponse.json(
          { valid: false, error: "انتهت مدة صلاحية مفتاح التفعيل هذا." },
          { status: 403 }
        );
      }
    }

    const boundDevices = parseBoundDevices(keyRow.device_id);
    const alreadyBoundToThisDevice = boundDevices.includes(deviceId);

    if (!alreadyBoundToThisDevice && boundDevices.length >= MAX_DEVICES_PER_KEY) {
      return NextResponse.json(
        {
          valid: false,
          error: `تم استخدام هذا المفتاح على الحد الأقصى المسموح به (${MAX_DEVICES_PER_KEY} جهازين).`,
        },
        { status: 403 }
      );
    }

    const updatePayload: Record<string, string> = {};

    if (!alreadyBoundToThisDevice) {
      const updatedDevices = [...boundDevices, deviceId];
      updatePayload.device_id = updatedDevices.join(",");
    }

    if (normalizedPhone) {
      updatePayload.parent_phone = normalizedPhone;
      if (isDefaultStudentName(keyRow.student_name)) {
        updatePayload.student_name = normalizedPhone;
      }
    }

    if (Object.keys(updatePayload).length > 0) {
      const { error: updateError } = await supabase
        .from("activation_keys")
        .update(updatePayload)
        .eq("id", keyRow.id);

      if (updateError) {
        console.error("Supabase verify-key update error:", updateError);
        return NextResponse.json(
          {
            valid: false,
            error: "تعذر تحديث بيانات التفعيل ورقم الهاتف في قاعدة البيانات.",
            details: updateError.message,
          },
          { status: 500 }
        );
      }

      if (!alreadyBoundToThisDevice) {
        boundDevices.push(deviceId);
      }
    }

    const resolvedStudentName =
      updatePayload.student_name ?? keyRow.student_name ?? null;

    const response = NextResponse.json({
      valid: true,
      studentName: resolvedStudentName,
      parentPhone: normalizedPhone || null,
      expiresAt: keyRow.expires_at,
      devicesUsed: boundDevices.length,
      maxDevices: MAX_DEVICES_PER_KEY,
    });

    // حفظ حالة التفعيل في HttpOnly Cookie للتحقق منها في الخادم أيضاً
    response.cookies.set(
      "rafiqi_sub",
      JSON.stringify({ key: keyRow.key_code, deviceId }),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
      }
    );

    return response;
  } catch (error) {
    console.error("verify-key route error:", error);
    return NextResponse.json(
      {
        valid: false,
        error:
          error instanceof Error
            ? error.message
            : "حدث خطأ غير متوقع أثناء التحقق من المفتاح.",
      },
      { status: 500 }
    );
  }
}
