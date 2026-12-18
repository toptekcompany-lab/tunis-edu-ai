import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import {
  invalidateAdminRuntimeCaches,
  recordAdminAuditLog,
} from "@/lib/adminConfigStore";

export const dynamic = "force-dynamic";

interface SubscriptionBody {
  action?:
    | "update_settings"
    | "create_key"
    | "toggle_key"
    | "extend_key"
    | "reset_devices";
  monthly_price_dt?: number;
  trimester_price_dt?: number;
  free_messages_limit?: number;
  key_code?: string;
  student_name?: string;
  parent_phone?: string;
  duration_days?: number;
  key_id?: string | number;
  is_active?: boolean;
}

function generateKeyCode(): string {
  const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
  const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `RAFIQI-${part1}-${part2}`;
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const body = (await req.json()) as SubscriptionBody;
    const action = body.action;

    if (action === "update_settings") {
      const rawMonthly = Number(body.monthly_price_dt);
      const rawTrimester = Number(body.trimester_price_dt);
      const rawFree = Number(body.free_messages_limit);
      const monthly = Math.max(
        1,
        Number.isFinite(rawMonthly) ? rawMonthly : 25
      );
      const trimester = Math.max(
        1,
        Number.isFinite(rawTrimester) ? rawTrimester : 60
      );
      const freeLimit = Math.max(
        0,
        Math.round(Number.isFinite(rawFree) ? rawFree : 3)
      );

      const { data, error } = await session.db
        .from("subscription_settings")
        .upsert(
          {
            id: "default",
            monthly_price_dt: monthly,
            trimester_price_dt: trimester,
            free_messages_limit: freeLimit,
            updated_at: new Date().toISOString(),
            updated_by: session.email,
          },
          { onConflict: "id" }
        )
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "update_subscription_settings",
        targetSection: "subscriptions",
        summary: `تحديث الأسعار (شهري: ${monthly} د.ت، ثلاثي: ${trimester} د.ت، مجاني: ${freeLimit} رسائل)`,
      });

      return NextResponse.json({ ok: true, subscriptionSettings: data });
    }

    if (action === "create_key") {
      const keyCode = (body.key_code?.trim() || generateKeyCode()).toUpperCase();
      const durationDays = Math.max(1, Math.round(Number(body.duration_days ?? 30)));
      const expiresAt = new Date(
        Date.now() + durationDays * 24 * 60 * 60 * 1000
      ).toISOString();

      const cleanedPhone = body.parent_phone?.replace(/\D/g, "") || null;
      const studentName =
        body.student_name?.trim() || cleanedPhone || "مشترك جديد";

      const { data, error } = await session.db
        .from("activation_keys")
        .insert({
          key_code: keyCode,
          student_name: studentName,
          parent_phone: cleanedPhone,
          is_active: true,
          expires_at: expiresAt,
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "create_activation_key",
        targetSection: "subscriptions",
        summary: `إنشاء مفتاح تفعيل جديد (${keyCode}) لمدة ${durationDays} يوماً`,
        metadata: { keyCode, durationDays },
      });

      return NextResponse.json({ ok: true, key: data });
    }

    if (action === "toggle_key") {
      if (body.key_id === undefined) {
        return NextResponse.json({ error: "معرّف المفتاح مطلوب." }, { status: 400 });
      }

      const nextActive = Boolean(body.is_active);
      const { data, error } = await session.db
        .from("activation_keys")
        .update({ is_active: nextActive })
        .eq("id", body.key_id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "toggle_activation_key",
        targetSection: "subscriptions",
        summary: `${nextActive ? "تفعيل" : "إيقاف"} المفتاح ${data?.key_code ?? body.key_id}`,
      });

      return NextResponse.json({ ok: true, key: data });
    }

    if (action === "extend_key") {
      if (body.key_id === undefined) {
        return NextResponse.json({ error: "معرّف المفتاح مطلوب." }, { status: 400 });
      }

      const addDays = Math.max(1, Math.round(Number(body.duration_days ?? 30)));
      const { data: existing, error: fetchErr } = await session.db
        .from("activation_keys")
        .select("id, key_code, expires_at")
        .eq("id", body.key_id)
        .single();

      if (fetchErr || !existing) {
        return NextResponse.json({ error: "المفتاح غير موجود." }, { status: 404 });
      }

      const baseTime = existing.expires_at
        ? Math.max(Date.now(), new Date(existing.expires_at).getTime())
        : Date.now();
      const newExpiresAt = new Date(
        baseTime + addDays * 24 * 60 * 60 * 1000
      ).toISOString();

      const { data, error } = await session.db
        .from("activation_keys")
        .update({ expires_at: newExpiresAt, is_active: true })
        .eq("id", body.key_id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "extend_activation_key",
        targetSection: "subscriptions",
        summary: `تمديد صلاحية المفتاح ${existing.key_code} بمقدار ${addDays} يوماً`,
      });

      return NextResponse.json({ ok: true, key: data });
    }

    if (action === "reset_devices") {
      if (body.key_id === undefined) {
        return NextResponse.json({ error: "معرّف المفتاح مطلوب." }, { status: 400 });
      }

      const { data, error } = await session.db
        .from("activation_keys")
        .update({ device_id: null })
        .eq("id", body.key_id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "reset_activation_devices",
        targetSection: "subscriptions",
        summary: `إعادة ضبط الأجهزة المرتبطة بالمفتاح ${data?.key_code ?? body.key_id}`,
      });

      return NextResponse.json({ ok: true, key: data });
    }

    return NextResponse.json({ error: "إجراء غير مدعوم." }, { status: 400 });
  } catch (err) {
    return adminErrorResponse(err, "تعذر تنفيذ عملية الاشتراك");
  }
}
