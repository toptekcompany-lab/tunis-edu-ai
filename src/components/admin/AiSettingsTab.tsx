"use client";

import { useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Cpu,
  DollarSign,
  Loader2,
  PlugZap,
  Save,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type {
  AdminApiCaller,
  AdminOverviewResponse,
} from "@/components/admin/AdminClientTypes";
import type { AiSettingsConfig } from "@/lib/adminTypes";

interface AiSettingsTabProps {
  overview: AdminOverviewResponse;
  apiCall: AdminApiCaller;
  onRefresh: () => Promise<void>;
  onNotice: (type: "success" | "error", msg: string) => void;
}

export default function AiSettingsTab({
  overview,
  apiCall,
  onRefresh,
  onNotice,
}: AiSettingsTabProps) {
  const [form, setForm] = useState<AiSettingsConfig>(overview.aiSettings);
  const [approvedGeminiText, setApprovedGeminiText] = useState(
    overview.aiSettings.approved_gemini_models.join(", ")
  );
  const [approvedOpenaiText, setApprovedOpenaiText] = useState(
    overview.aiSettings.approved_openai_models.join(", ")
  );
  const [saving, setSaving] = useState(false);
  const [testingProvider, setTestingProvider] = useState<
    "gemini" | "openai" | null
  >(null);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const approvedGemini = approvedGeminiText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const approvedOpenai = approvedOpenaiText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await apiCall("/api/admin/ai-settings", {
        method: "POST",
        body: {
          action: "update_ai_settings",
          primary_provider: form.primary_provider,
          fallback_enabled: form.fallback_enabled,
          auto_select_by_difficulty: form.auto_select_by_difficulty,
          gemini_model: form.gemini_model,
          openai_model: form.openai_model,
          approved_gemini_models: approvedGemini,
          approved_openai_models: approvedOpenai,
          daily_token_limit: Number(form.daily_token_limit),
          monthly_token_limit: Number(form.monthly_token_limit),
          daily_request_limit: Number(form.daily_request_limit),
          monthly_budget_usd: Number(form.monthly_budget_usd),
        },
      });
      onNotice("success", "تم حفظ إعدادات محركات الذكاء الاصطناعي وتطبيقها فوراً.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر حفظ الإعدادات"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async (provider: "gemini" | "openai") => {
    setTestingProvider(provider);
    setTestResult(null);
    try {
      const model =
        provider === "gemini" ? form.gemini_model : form.openai_model;
      const res = await apiCall<{ ok: boolean; message: string }>(
        "/api/admin/test-connection",
        {
          method: "POST",
          body: { provider, model },
        }
      );
      setTestResult(res);
      await onRefresh();
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : "فشل اختبار الاتصال",
      });
    } finally {
      setTestingProvider(null);
    }
  };

  const quota = overview.quotaTotals;
  const dailyReqPct = Math.min(
    100,
    Math.round(
      (quota.daily_requests / Math.max(1, form.daily_request_limit)) * 100
    )
  );
  const dailyTokPct = Math.min(
    100,
    Math.round((quota.daily_tokens / Math.max(1, form.daily_token_limit)) * 100)
  );
  const monthlyBudgetPct = Math.min(
    100,
    Math.round(
      (quota.monthly_cost_usd / Math.max(0.01, form.monthly_budget_usd)) * 100
    )
  );

  const errorCount = overview.usageLogs.filter((l) => !l.success).length;

  return (
    <div className="space-y-6">
      {/* حالة مفاتيح البيئة دون كشف الأسرار */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              GEMINI_API_KEY
            </span>
            <ShieldCheck
              className={`h-4 w-4 ${
                overview.envStatus.geminiConfigured
                  ? "text-emerald-600"
                  : "text-rose-500"
              }`}
            />
          </div>
          <p className="mt-2 text-sm font-extrabold text-slate-900">
            {overview.envStatus.geminiConfigured
              ? "مضبوط ومخفي في Vercel Env"
              : "غير مفعّل في البيئة"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              OPENAI_API_KEY
            </span>
            <ShieldCheck
              className={`h-4 w-4 ${
                overview.envStatus.openaiConfigured
                  ? "text-emerald-600"
                  : "text-amber-500"
              }`}
            />
          </div>
          <p className="mt-2 text-sm font-extrabold text-slate-900">
            {overview.envStatus.openaiConfigured
              ? "مضبوط ومخفي في Vercel Env"
              : "غير مضاف (اختياري)"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              طلبات اليوم / السقف
            </span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-sm font-extrabold text-slate-900" dir="ltr">
            {quota.daily_requests.toLocaleString()} /{" "}
            {form.daily_request_limit.toLocaleString()} ({dailyReqPct}%)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              تكلفة الشهر / الأخطاء
            </span>
            <DollarSign className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-sm font-extrabold text-slate-900" dir="ltr">
            ${quota.monthly_cost_usd.toFixed(3)} / ${form.monthly_budget_usd} •{" "}
            <span className={errorCount > 0 ? "text-rose-600" : "text-emerald-700"}>
              {errorCount} err
            </span>
          </p>
        </div>
      </div>

      {/* نموذج إعدادات المحركات والحدود */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                توجيه محركات الذكاء الاصطناعي والنماذج المعتمدة
              </h2>
              <p className="text-xs text-slate-500">
                يُطبَّق فوراً على /api/chat دون إعادة نشر Vercel
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={testingProvider !== null}
              onClick={() => handleTestConnection("gemini")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
            >
              {testingProvider === "gemini" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlugZap className="h-3.5 w-3.5" />
              )}
              اختبار Gemini
            </button>
            <button
              type="button"
              disabled={testingProvider !== null}
              onClick={() => handleTestConnection("openai")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
            >
              {testingProvider === "openai" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlugZap className="h-3.5 w-3.5" />
              )}
              اختبار OpenAI
            </button>
          </div>
        </div>

        {testResult && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
              testResult.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              المحرك الرئيسي (Primary Provider)
            </label>
            <select
              value={form.primary_provider}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  primary_provider:
                    e.target.value === "openai" ? "openai" : "gemini",
                }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              <option value="gemini">Google Gemini (الافتراضي التربوي)</option>
              <option value="openai">OpenAI GPT</option>
            </select>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={form.fallback_enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    fallback_enabled: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-teal-600"
              />
              <div>
                <p className="text-xs font-extrabold text-slate-800">
                  تفعيل المحرك الاحتياطي
                </p>
                <p className="text-[10px] text-slate-500">
                  التحوّل التلقائي عند تعطل المحرك الأول
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={form.auto_select_by_difficulty}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    auto_select_by_difficulty: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-teal-600"
              />
              <div>
                <p className="text-xs font-extrabold text-slate-800">
                  اختيار النموذج حسب الصعوبة
                </p>
                <p className="text-[10px] text-slate-500">
                  ترقية تلقائية للصور والامتحانات
                </p>
              </div>
            </label>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              نموذج Gemini الافتراضي
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.gemini_model}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, gemini_model: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left font-mono text-xs font-bold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              نموذج OpenAI الافتراضي
            </label>
            <input
              type="text"
              dir="ltr"
              value={form.openai_model}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, openai_model: e.target.value }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left font-mono text-xs font-bold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              نماذج Gemini المعتمدة (مفصولة بفاصلة)
            </label>
            <input
              type="text"
              dir="ltr"
              value={approvedGeminiText}
              onChange={(e) => setApprovedGeminiText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left font-mono text-[11px] text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              نماذج OpenAI المعتمدة (مفصولة بفاصلة)
            </label>
            <input
              type="text"
              dir="ltr"
              value={approvedOpenaiText}
              onChange={(e) => setApprovedOpenaiText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left font-mono text-[11px] text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* حدود الاستهلاك */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              حد Tokens اليومي
            </label>
            <input
              type="number"
              dir="ltr"
              value={form.daily_token_limit}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  daily_token_limit: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              حد Tokens الشهري
            </label>
            <input
              type="number"
              dir="ltr"
              value={form.monthly_token_limit}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  monthly_token_limit: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              حد الطلبات اليومي
            </label>
            <input
              type="number"
              dir="ltr"
              value={form.daily_request_limit}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  daily_request_limit: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-600">
              الميزانية الشهرية (USD)
            </label>
            <input
              type="number"
              step="0.5"
              dir="ltr"
              value={form.monthly_budget_usd}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  monthly_budget_usd: Number(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs font-bold text-slate-900"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            حفظ وتطبيق إعدادات المحركات
          </button>
        </div>
      </form>

      {/* مؤشرات الاستهلاك وسجل الطلبات المجهّلة (بدون أي بيانات شخصية للأطفال) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
              مراقبة استهلاك Tokens والتكاليف (مجهّلة الهوية تماماً)
            </h3>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
            Zero-PII Child Safe Logging
          </span>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>Tokens اليوم</span>
              <span dir="ltr">{dailyTokPct}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-teal-600"
                style={{ width: `${dailyTokPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>طلبات اليوم</span>
              <span dir="ltr">{dailyReqPct}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${dailyReqPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>الميزانية الشهرية</span>
              <span dir="ltr">{monthlyBudgetPct}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${monthlyBudgetPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500">
                <th className="py-2 pl-3">المحرك / النموذج</th>
                <th className="py-2 px-3">المستوى والمادة</th>
                <th className="py-2 px-3">الحماية</th>
                <th className="py-2 px-3">Tokens</th>
                <th className="py-2 px-3">التكلفة</th>
                <th className="py-2 px-3">الزمن</th>
                <th className="py-2 pr-3">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.usageLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-6 text-center text-xs text-slate-500"
                  >
                    لا توجد سجلات استخدام بعد في usage_logs.
                  </td>
                </tr>
              ) : (
                overview.usageLogs.slice(0, 20).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pl-3 font-mono text-[11px]" dir="ltr">
                      <span className="font-bold text-slate-900">
                        {log.provider}
                      </span>{" "}
                      / {log.model}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {log.grade_id} • {log.subject_id}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      {log.guard_status}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      {log.total_tokens.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      ${Number(log.estimated_cost_usd).toFixed(5)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      {log.latency_ms}ms
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.success
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {log.success ? "ناجح" : log.error_code || "خطأ"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
