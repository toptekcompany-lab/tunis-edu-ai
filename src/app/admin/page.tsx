"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BarChart3,
  CheckCircle2,
  Cpu,
  CreditCard,
  FileText,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import AdminAuthGate, {
  type AdminGateStage,
  getFreshAdminAccessToken,
} from "@/components/admin/AdminAuthGate";
import type {
  AdminApiCaller,
  AdminOverviewResponse,
} from "@/components/admin/AdminClientTypes";
import AiSettingsTab from "@/components/admin/AiSettingsTab";
import EducationalSettingsTab from "@/components/admin/EducationalSettingsTab";
import SystemPromptTab from "@/components/admin/SystemPromptTab";
import SubscriptionsTab from "@/components/admin/SubscriptionsTab";
import SecurityAuditTab from "@/components/admin/SecurityAuditTab";
import WeeklyBilanTab from "@/components/admin/WeeklyBilanTab";

type AdminTabId =
  | "ai"
  | "educational"
  | "prompts"
  | "subscriptions"
  | "security"
  | "bilan";

const ADMIN_TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: typeof Cpu;
}> = [
  { id: "ai", label: "الذكاء الاصطناعي والمراقبة", icon: Cpu },
  { id: "educational", label: "المناهج والمستويات", icon: BookOpen },
  { id: "prompts", label: "تعليمات المعلم الذكي", icon: FileText },
  { id: "subscriptions", label: "الاشتراكات والمفاتيح", icon: CreditCard },
  { id: "security", label: "الأمان وسجل التدقيق", icon: ShieldCheck },
  { id: "bilan", label: "البيلان الأسبوعي", icon: BarChart3 },
];

export default function AdminDashboardPage() {
  const [stage, setStage] = useState<AdminGateStage>("checking");
  const [activeTab, setActiveTab] = useState<AdminTabId>("ai");

  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [currentEmail, setCurrentEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [enrollFactorId, setEnrollFactorId] = useState<string | null>(null);
  const [enrollQrSvg, setEnrollQrSvg] = useState<string | null>(null);
  const [enrollSecret, setEnrollSecret] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const showNotice = useCallback((type: "success" | "error", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 6000);
  }, []);

  const apiCall: AdminApiCaller = useCallback(async (url, options) => {
    const token = await getFreshAdminAccessToken();
    if (!token) {
      throw new Error("انتهت الجلسة. يرجى إعادة تسجيل الدخول.");
    }

    const res = await fetch(url, {
      method: options?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    const data = (await res.json()) as {
      error?: string;
      requires2FA?: boolean;
    };

    if (!res.ok) {
      if (data.requires2FA) {
        setStage("mfa_verify");
      }
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    return data as never;
  }, []);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await apiCall<AdminOverviewResponse>("/api/admin/overview");
      setOverview(data);
      setStage("ready");
      setAuthError(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "تعذر التحقق من صلاحية المدير";
      setAuthError(msg);
    } finally {
      setLoadingOverview(false);
    }
  }, [apiCall]);

  const evaluateSessionAndMfa = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setStage("login");
      return;
    }

    setStage("checking");
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setCurrentEmail(null);
      setStage("login");
      return;
    }

    setCurrentEmail(session.user.email ?? null);

    try {
      const [{ data: aalData }, { data: factorsData }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);

      const verifiedTotp = factorsData?.totp?.filter(
        (f) => f.status === "verified"
      );

      if (aalData?.currentLevel === "aal2") {
        await loadOverview();
        return;
      }

      if (verifiedTotp && verifiedTotp.length > 0) {
        setEnrollFactorId(verifiedTotp[0].id);
        setStage("mfa_verify");
        return;
      }

      // أول دخول: إمكانية التفعيل السريع لـ 2FA أو محاولة الفتح إذا لم يكن إجبارياً في البيئة
      setStage("mfa_enroll");
    } catch {
      await loadOverview();
    }
  }, [loadOverview]);

  useEffect(() => {
    evaluateSessionAndMfa();
  }, [evaluateSessionAndMfa]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      });
      if (error) {
        setAuthError("بيانات الدخول غير صحيحة أو الحساب غير مفعّل.");
        return;
      }
      await evaluateSessionAndMfa();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartEnroll = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setAuthBusy(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Rafiqi Admin 2FA",
      });
      if (error || !data) {
        setAuthError(error?.message || "تعذر تجهيز رمز 2FA QR.");
        return;
      }
      setEnrollFactorId(data.id);
      setEnrollQrSvg(data.totp.qr_code);
      setEnrollSecret(data.totp.secret);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || totpCode.length < 6) return;

    setAuthBusy(true);
    setAuthError(null);
    try {
      let factorId = enrollFactorId;
      if (!factorId) {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        factorId = factors?.totp?.[0]?.id ?? null;
      }

      if (!factorId) {
        setAuthError("لم يتم العثور على عامل مصادقة TOTP. أنشئ رمز QR أولاً.");
        return;
      }

      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: totpCode.trim(),
      });

      if (error) {
        setAuthError("الرمز غير صحيح أو انتهت صلاحيته. حاول برمز جديد.");
        return;
      }

      setTotpCode("");
      await loadOverview();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setOverview(null);
    setEnrollQrSvg(null);
    setEnrollSecret(null);
    setEnrollFactorId(null);
    setTotpCode("");
    setAuthError(null);
    setStage("login");
  };

  if (stage !== "ready" || !overview) {
    return (
      <AdminAuthGate
        stage={stage}
        emailInput={emailInput}
        setEmailInput={setEmailInput}
        passwordInput={passwordInput}
        setPasswordInput={setPasswordInput}
        totpCode={totpCode}
        setTotpCode={setTotpCode}
        enrollQrSvg={enrollQrSvg}
        enrollSecret={enrollSecret}
        authError={authError}
        busy={authBusy || loadingOverview}
        currentEmail={currentEmail}
        onLogin={handleLogin}
        onStartEnroll={handleStartEnroll}
        onVerifyTotp={handleVerifyTotp}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-slate-900">
      {/* شريط علوي إداري متجاوب */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold sm:text-base">
                مركز التحكم الإداري — Rafiqi Smart
              </h1>
              <p className="text-[11px] text-slate-400" dir="ltr">
                {overview.admin.email} • {overview.admin.role} •{" "}
                {overview.admin.aal.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadOverview}
              disabled={loadingOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-teal-500/50 hover:text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingOverview ? "animate-spin text-teal-400" : ""
                }`}
              />
              <span>تحديث</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-teal-500/50 hover:text-white"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>واجهة التلميذ</span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/20 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-600/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* شريط التبويبات المتجاوب */}
        <nav className="border-t border-slate-800/80 bg-slate-900/90">
          <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-teal-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {overview.migrationMissing && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              تنبيه التجهيز الأولي: جداول لوحة التحكم غير مفعّلة بعد في
              Supabase. نفّذ ملف{" "}
              <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono">
                supabase/migrations/20261217_admin_control_center.sql
              </code>{" "}
              لتفعيل الحفظ الدائم في قاعدة البيانات.
            </div>
          </div>
        )}

        {notice && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-extrabold shadow-xs ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{notice.msg}</span>
          </div>
        )}

        {activeTab === "ai" && (
          <AiSettingsTab
            key={`ai-${overview.aiSettings.updated_at || "init"}`}
            overview={overview}
            apiCall={apiCall}
            onRefresh={loadOverview}
            onNotice={showNotice}
          />
        )}

        {activeTab === "educational" && (
          <EducationalSettingsTab
            key={`edu-${overview.educationalSettings.updated_at || "init"}-${overview.curriculumVersions.length}`}
            overview={overview}
            apiCall={apiCall}
            onRefresh={loadOverview}
            onNotice={showNotice}
          />
        )}

        {activeTab === "prompts" && (
          <SystemPromptTab
            key={`prompt-${overview.aiSettings.updated_at || "init"}-${overview.promptVersions.length}`}
            overview={overview}
            apiCall={apiCall}
            onRefresh={loadOverview}
            onNotice={showNotice}
          />
        )}

        {activeTab === "subscriptions" && (
          <SubscriptionsTab
            key={`sub-${overview.subscriptionSettings.updated_at || "init"}-${overview.activationKeys.length}`}
            overview={overview}
            apiCall={apiCall}
            onRefresh={loadOverview}
            onNotice={showNotice}
          />
        )}

        {activeTab === "security" && <SecurityAuditTab overview={overview} />}
        {activeTab === "bilan" && <WeeklyBilanTab apiCall={apiCall} />}
      </main>
    </div>
  );
}
