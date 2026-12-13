import { createClient, SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

export function normalizeSupabaseUrl(raw?: string): string {
  const trimmed = raw?.trim() || "";
  return trimmed.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
}

/**
 * التحقق من أن رابط Supabase مضبوط بصيغة مشروع صالحة (يجب أن يحتوي على معرّف المشروع الفرعي مثل https://xyz.supabase.co)
 */
export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key || !url.startsWith("https://")) return false;
  if (/^https:\/\/(www\.)?supabase\.co\/?$/i.test(url)) return false;
  return true;
}

/**
 * عميل Supabase للمتصفح (يُستخدم لـ Realtime Presence)
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (browserClient) return browserClient;

  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim();

  browserClient = createClient(url, anonKey, {
    realtime: {
      params: {
        eventsPerSecond: 5,
      },
    },
  });

  return browserClient;
}

/**
 * عميل Supabase للخادم (API Routes)
 * يفضّل SUPABASE_SERVICE_ROLE_KEY إن وجد لتأمين تحديث جدول activation_keys، وإلا يستخدم ANON KEY
 */
export function getSupabaseServerClient(): SupabaseClient {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const apiKey = serviceKey || anonKey;

  if (!url || !apiKey) {
    throw new Error(
      "إعدادات Supabase غير مكتملة في .env.local (NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY)."
    );
  }

  return createClient(url, apiKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
