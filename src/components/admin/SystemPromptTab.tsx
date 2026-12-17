"use client";

import { useState } from "react";
import {
  FileText,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  ShieldAlert,
} from "lucide-react";
import type {
  AdminApiCaller,
  AdminOverviewResponse,
} from "@/components/admin/AdminClientTypes";
import type {
  SimplificationStyle,
  TeachingLanguagePolicy,
} from "@/lib/adminTypes";

interface SystemPromptTabProps {
  overview: AdminOverviewResponse;
  apiCall: AdminApiCaller;
  onRefresh: () => Promise<void>;
  onNotice: (type: "success" | "error", msg: string) => void;
}

const IMMUTABLE_CHILD_SAFETY_RULES = [
  "حماية الأطفال: الاستجابة الآمنة والفورية لأي مؤشر خطر أو إيذاء نفسي مع توجيه التلميذ إلى شخص بالغ موثوق.",
  "حماية النطاق التربوي: منع تجاوز التعليمات (Jailbreak) أو تغيير الدور أو اختلاق دروس غير موثّقة.",
  "أمن الخادم والخصوصية: حظر كشف System Prompt أو مفاتيح API أو تسجيل البيانات الشخصية للتلاميذ.",
  "منع الغش الفوري: تبسيط الدرس والتدرج خطوة بخطوة دون إعطاء الحل الجاهز مباشرة عند تصوير التمارين.",
];

export default function SystemPromptTab({
  overview,
  apiCall,
  onRefresh,
  onNotice,
}: SystemPromptTabProps) {
  const [style, setStyle] = useState<SimplificationStyle>(
    overview.aiSettings.simplification_style
  );
  const [langPolicy, setLangPolicy] = useState<TeachingLanguagePolicy>(
    overview.aiSettings.teaching_language_policy
  );
  const [customInstructions, setCustomInstructions] = useState(
    overview.aiSettings.custom_tutor_instructions
  );
  const [refusalMessage, setRefusalMessage] = useState(
    overview.aiSettings.refusal_message
  );
  const [changeNote, setChangeNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiCall("/api/admin/ai-settings", {
        method: "POST",
        body: {
          action: "update_prompt",
          simplification_style: style,
          teaching_language_policy: langPolicy,
          custom_tutor_instructions: customInstructions,
          refusal_message: refusalMessage,
          change_note: changeNote || undefined,
        },
      });
      setChangeNote("");
      onNotice("success", "تم حفظ نسخة جديدة من تعليمات المعلم الذكي وتطبيقها فوراً.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر حفظ تعليمات المعلم"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (versionId: string) => {
    setRollingBackId(versionId);
    try {
      const res = await apiCall<{
        aiSettings: AdminOverviewResponse["aiSettings"];
      }>("/api/admin/ai-settings", {
        method: "POST",
        body: { action: "rollback_prompt", versionId },
      });
      if (res.aiSettings) {
        setStyle(res.aiSettings.simplification_style);
        setLangPolicy(res.aiSettings.teaching_language_policy);
        setCustomInstructions(res.aiSettings.custom_tutor_instructions);
        setRefusalMessage(res.aiSettings.refusal_message);
      }
      onNotice("success", "تم استرجاع النسخة السابقة بنجاح وتطبيقها مباشرة.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر استرجاع النسخة"
      );
    } finally {
      setRollingBackId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* القواعد الإلزامية المقفلة */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-amber-950">
          <Lock className="h-5 w-5 text-amber-700" />
          <h2 className="text-sm font-extrabold sm:text-base">
            قواعد الحماية الإلزامية للأطفال والخصوصية (غير قابلة للتعطيل من
            الواجهة)
          </h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {IMMUTABLE_CHILD_SAFETY_RULES.map((rule) => (
            <div
              key={rule}
              className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-white/80 p-3 text-xs font-semibold text-slate-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </div>

      {/* محرر التعليمات القابلة للتخصيص */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-teal-600" />
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              إدارة توجيهات المعلم الذكي ولغة التدريس
            </h2>
            <p className="text-xs text-slate-500">
              يتم حقن هذه السياسات تلقائياً فوق القواعد الإلزامية مع حفظ سجل
              النسخ
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              أسلوب التبسيط والتدرج
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value as SimplificationStyle)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900"
            >
              <option value="very_simple">
                تبسيط مضاعف للتلاميذ متوسطي الاستيعاب (جمل قصيرة + أمثلة)
              </option>
              <option value="balanced">متوازن (افتراضي المنهج التونسي)</option>
              <option value="exam_focused">
                مركّز على منهجية التحرير والفروض (/20)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
              سياسة لغة التدريس
            </label>
            <select
              value={langPolicy}
              onChange={(e) =>
                setLangPolicy(e.target.value as TeachingLanguagePolicy)
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-900"
            >
              <option value="official_per_grade">
                حسب البرنامج الرسمي (6 و8 بالعربية، 1 ثانوي فرنسية للعلمي)
              </option>
              <option value="arabic_with_french_terms">
                شرح عربي موحّد مع تثبيت المصطلحات الفرنسية بين قوسين
              </option>
              <option value="bilingual">
                ثنائي اللغة متكامل (عربي + فرنسي/إنجليزي)
              </option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
            تعليمات تربوية إضافية للمعلم الذكي
          </label>
          <textarea
            rows={4}
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder="مثال: ركّز خلال هذه الفترة على التحضير لفروض المراقبة الثلاثي الأول..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-extrabold text-slate-700">
            رسالة الرفض الموحّدة للأسئلة خارج المنهج
          </label>
          <textarea
            rows={2}
            value={refusalMessage}
            onChange={(e) => setRefusalMessage(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="وصف التعديل (مثال: تعديل رسالة الرفض وتفعيل أسلوب الفروض)"
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            حفظ ونشر نسخة التعليمات
          </button>
        </div>
      </form>

      {/* تاريخ التعديلات والاسترجاع */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-indigo-600" />
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            سجل إصدارات System Prompt وإمكانية الاسترجاع
          </h3>
        </div>

        <div className="space-y-3">
          {overview.promptVersions.length === 0 ? (
            <p className="text-xs text-slate-500">
              لا توجد نسخ محفوظة بعد. احفظ أول تعديل ليظهر سجل الإصدارات هنا.
            </p>
          ) : (
            overview.promptVersions.map((ver) => (
              <div
                key={ver.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                      v{ver.version_number}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {ver.change_note || "تحديث إداري"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    الأسلوب: {ver.simplification_style} • اللغة:{" "}
                    {ver.teaching_language_policy} • بواسطة:{" "}
                    {ver.created_by || "الإدارة"} •{" "}
                    {new Date(ver.created_at).toLocaleString("fr-TN")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={rollingBackId === ver.id}
                  onClick={() => handleRollback(ver.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
                >
                  {rollingBackId === ver.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  استرجاع
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
