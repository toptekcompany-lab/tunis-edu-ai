"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";

export type AdminGateStage =
  | "checking"
  | "login"
  | "mfa_enroll"
  | "mfa_verify"
  | "ready";

interface AdminAuthGateProps {
  stage: AdminGateStage;
  emailInput: string;
  setEmailInput: (v: string) => void;
  passwordInput: string;
  setPasswordInput: (v: string) => void;
  totpCode: string;
  setTotpCode: (v: string) => void;
  enrollQrSvg: string | null;
  enrollSecret: string | null;
  authError: string | null;
  busy: boolean;
  currentEmail?: string | null;
  onLogin: (e: React.FormEvent) => void;
  onStartEnroll: () => void;
  onVerifyTotp: (e: React.FormEvent) => void;
  onSignOut: () => void;
}

export default function AdminAuthGate({
  stage,
  emailInput,
  setEmailInput,
  passwordInput,
  setPasswordInput,
  totpCode,
  setTotpCode,
  enrollQrSvg,
  enrollSecret,
  authError,
  busy,
  currentEmail,
  onLogin,
  onStartEnroll,
  onVerifyTotp,
  onSignOut,
}: AdminAuthGateProps) {
  const supabaseReady = isSupabaseConfigured();
  const [showQrImageFallback, setShowQrImageFallback] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 transition hover:border-teal-500/40 hover:text-white"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة للمنصة</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            حماية Supabase Auth + 2FA
          </span>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-900/40">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">
                مركز إدارة منصة رفيقي الذكي
              </h1>
              <p className="text-xs text-slate-400">
                دخول مقصور على الإدارة المخوّلة مع مصادقة ثنائية إلزامية
              </p>
            </div>
          </div>

          {!supabaseReady && (
            <div className="mb-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              متغيرات Supabase غير مضبوطة بعد في البيئة المحلية.
            </div>
          )}

          {authError && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-semibold text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          {stage === "checking" && (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
              <p className="mt-3 text-xs font-bold text-slate-400">
                جارٍ التحقق من الجلسة الأمنية والصلاحيات...
              </p>
            </div>
          )}

          {stage === "login" && (
            <form onSubmit={onLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  البريد الإلكتروني الإداري
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin@rafiqismart.online"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-left text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-300">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-left text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !supabaseReady}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-teal-500 to-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                <span>تسجيل الدخول والمتابعة للمصادقة الثنائية</span>
              </button>
            </form>
          )}

          {(stage === "mfa_enroll" || stage === "mfa_verify") && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs">
                <span className="truncate text-slate-300" dir="ltr">
                  {currentEmail}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  خروج
                </button>
              </div>

              {stage === "mfa_enroll" && (
                <div className="space-y-3 rounded-2xl border border-teal-500/30 bg-teal-500/5 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-teal-300">
                    <Smartphone className="h-4 w-4" />
                    <span>تفعيل المصادقة الثنائية (2FA TOTP) لأول مرة</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    امسح رمز الاستجابة عبر تطبيق Google Authenticator أو Authy،
                    ثم أدخل الرمز السداسي لتأمين حساب الإدارة.
                  </p>

                  {!enrollQrSvg ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartEnroll}
                      className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-500 disabled:opacity-50"
                    >
                      {busy ? "جارٍ التجهيز..." : "توليد رمز 2FA QR"}
                    </button>
                  ) : (
                    <div className="space-y-2.5 text-center">
                      {!showQrImageFallback && (
                        <div className="mx-auto inline-block rounded-2xl bg-white p-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={enrollQrSvg}
                            alt="2FA QR Code"
                            className="h-40 w-40"
                            onError={() => setShowQrImageFallback(true)}
                          />
                        </div>
                      )}
                      {enrollSecret && (
                        <div
                          dir="ltr"
                          className="rounded-xl border border-slate-700 bg-slate-950 p-2 font-mono text-[11px] break-all text-teal-300"
                        >
                          {enrollSecret}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={onVerifyTotp} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-300">
                    رمز التحقق السداسي (6 أرقام من تطبيق المصادقة)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    dir="ltr"
                    value={totpCode}
                    onChange={(e) =>
                      setTotpCode(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="123456"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-lg tracking-[0.4em] text-white placeholder:text-slate-600 focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy || totpCode.length < 6}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-teal-500 to-emerald-600 px-5 py-3 text-sm font-extrabold text-white transition hover:opacity-95 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>تأكيد الرمز وفتح لوحة الإدارة</span>
                </button>
              </form>
            </div>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          جميع العمليات الإدارية محمية بخوارزميات RLS وموثّقة في سجل التدقيق
          الإداري.
        </p>
      </div>
    </div>
  );
}

export async function getFreshAdminAccessToken(): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
