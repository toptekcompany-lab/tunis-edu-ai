import { NextRequest, NextResponse } from "next/server";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, normalizeSupabaseUrl } from "@/lib/supabase";

export interface AdminSessionContext {
  userId: string;
  email: string;
  role: string;
  aal: "aal1" | "aal2";
  db: SupabaseClient;
}

export class AdminAuthError extends Error {
  status: number;
  requires2FA?: boolean;

  constructor(message: string, status = 401, requires2FA = false) {
    super(message);
    this.status = status;
    this.requires2FA = requires2FA;
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = Buffer.from(base64, "base64").toString("utf8");
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function parseAdminAllowlist(): Set<string> {
  const raw = process.env.ADMIN_EMAILS?.trim() || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * إنشاء عميل Supabase للخادم بصلاحية المدير المُصادَق عليه (يحترم RLS عندما لا يُضبط Service Role Key)
 */
function createAuthedSupabaseClient(accessToken: string): SupabaseClient {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || (!serviceKey && !anonKey)) {
    throw new AdminAuthError("إعدادات Supabase غير مكتملة على الخادم.", 503);
  }

  return createClient(url, serviceKey || anonKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: serviceKey
      ? undefined
      : {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
  });
}

/**
 * التحقق الصارم من هوية وصلاحيات المدير والمصادقة الثنائية (2FA) على الخادم في كل عملية إدارية
 */
export async function requireAdminSession(
  req: NextRequest
): Promise<AdminSessionContext> {
  if (!isSupabaseConfigured()) {
    throw new AdminAuthError(
      "خدمة المصادقة (Supabase) غير مضبوطة في متغيرات البيئة.",
      503
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    throw new AdminAuthError(
      "يرجى تسجيل الدخول بحساب الإدارة للمتابعة.",
      401
    );
  }

  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim();

  const authVerifier = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const {
    data: { user },
    error: userError,
  } = await authVerifier.auth.getUser(token);

  if (userError || !user || !user.email) {
    throw new AdminAuthError(
      "انتهت صلاحية جلسة الإدارة أو رمز الدخول غير صالح.",
      401
    );
  }

  const db = createAuthedSupabaseClient(token);
  const emailLower = user.email.toLowerCase();
  const allowlist = parseAdminAllowlist();

  let role = (user.app_metadata?.role as string | undefined) || "";
  let authorized =
    role === "admin" ||
    role === "super_admin" ||
    allowlist.has(emailLower);

  // التحقق من جدول admin_users في قاعدة البيانات
  const { data: adminRow, error: adminErr } = await db
    .from("admin_users")
    .select("id, user_id, email, role, is_active")
    .or(`user_id.eq.${user.id},email.eq.${emailLower}`)
    .maybeSingle<{
      id: string;
      user_id: string | null;
      email: string;
      role: string;
      is_active: boolean;
    }>();

  if (!adminErr && adminRow) {
    if (!adminRow.is_active) {
      throw new AdminAuthError("تم إيقاف صلاحيات هذا الحساب الإداري.", 403);
    }
    authorized = true;
    role = adminRow.role || "admin";
  }

  if (!authorized) {
    throw new AdminAuthError(
      "غير مصرح لك بالوصول إلى لوحة الإدارة (صلاحية المدير مطلوبة).",
      403
    );
  }

  // التحقق من المصادقة الثنائية (2FA / AAL2)
  const jwtPayload = decodeJwtPayload(token);
  const aal: "aal1" | "aal2" =
    jwtPayload?.aal === "aal2" ? "aal2" : "aal1";

  const hasVerifiedMfaFactor = Array.isArray(user.factors)
    ? user.factors.some((f) => f.status === "verified")
    : false;
  const requireStrict2FA =
    process.env.ADMIN_REQUIRE_2FA?.trim().toLowerCase() !== "false";

  if ((hasVerifiedMfaFactor || requireStrict2FA) && aal !== "aal2") {
    throw new AdminAuthError(
      "يلزم إتمام المصادقة الثنائية (2FA) لإجراء العمليات الإدارية.",
      403,
      true
    );
  }

  return {
    userId: user.id,
    email: user.email,
    role: role || "admin",
    aal,
    db,
  };
}

export function adminErrorResponse(err: unknown, fallbackMsg = "خطأ في الخادم") {
  if (err instanceof AdminAuthError) {
    return NextResponse.json(
      {
        error: err.message,
        requires2FA: Boolean(err.requires2FA),
      },
      { status: err.status }
    );
  }
  console.error("[/api/admin] error:", err);
  const raw = err instanceof Error ? err.message : fallbackMsg;
  const sanitized = raw
    .replace(/AIza[0-9A-Za-z_-]{15,}/g, "[REDACTED]")
    .replace(/sk-[0-9A-Za-z_-]{15,}/g, "[REDACTED]");
  return NextResponse.json({ error: sanitized || fallbackMsg }, { status: 500 });
}
