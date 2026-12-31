"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, ChevronDown, ChevronUp, Loader2, RefreshCw } from "lucide-react";
import type { AdminApiCaller, WeeklyBilanLog, WeeklyBilanResponse } from "@/components/admin/AdminClientTypes";

interface WeeklyBilanTabProps {
  apiCall: AdminApiCaller;
}

function localDay(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function defaultRange() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  return { from: localDay(start), to: localDay(end) };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ar-TN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function label(value: string) {
  return value.replaceAll("_", " ").trim() || "غير محدد";
}

function Detail({ log }: { log: WeeklyBilanLog }) {
  const items = [
    ["المحرك والنموذج", `${label(log.provider)} · ${label(log.model)}`],
    ["حالة الفلتر التربوي", label(log.guard_status)],
    ["الرمز", log.error_code ? label(log.error_code) : "لا يوجد"],
    ["رموز الإدخال / الإخراج", `${log.prompt_tokens} / ${log.completion_tokens}`],
    ["الكلفة التقديرية", `$${Number(log.estimated_cost_usd || 0).toFixed(6)}`],
    ["المدة", `${Number(log.latency_ms || 0)} ms`],
  ];
  return (
    <dl className="grid gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([name, value]) => (
        <div key={name}>
          <dt className="text-[10px] font-bold text-slate-500">{name}</dt>
          <dd className="mt-0.5 break-words text-xs font-bold text-slate-800" dir="auto">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function WeeklyBilanTab({ apiCall }: WeeklyBilanTabProps) {
  const [range, setRange] = useState(defaultRange);
  const [data, setData] = useState<WeeklyBilanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [grade, setGrade] = useState("all");
  const [subject, setSubject] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ from: range.from, to: range.to });
      const response = await apiCall<WeeklyBilanResponse>(`/api/admin/bilan?${params}`);
      setData(response);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "تعذر تحميل التقرير الأسبوعي.");
    } finally {
      setLoading(false);
    }
  }, [apiCall, range.from, range.to]);

  useEffect(() => {
    void load();
  }, [load]);

  const grades = useMemo(() => [...new Set((data?.logs ?? []).map((row) => row.grade_id).filter(Boolean))].sort(), [data]);
  const subjects = useMemo(() => [...new Set((data?.logs ?? []).map((row) => row.subject_id).filter(Boolean))].sort(), [data]);
  const filtered = useMemo(
    () => (data?.logs ?? []).filter((row) =>
      (grade === "all" || row.grade_id === grade) &&
      (subject === "all" || row.subject_id === subject) &&
      (outcome === "all" || String(row.success) === outcome)
    ),
    [data, grade, subject, outcome]
  );
  const summary = useMemo(() => ({
    count: filtered.length,
    successful: filtered.filter((row) => row.success).length,
    failed: filtered.filter((row) => !row.success).length,
    tokens: filtered.reduce((sum, row) => sum + Number(row.total_tokens || 0), 0),
    cost: filtered.reduce((sum, row) => sum + Number(row.estimated_cost_usd || 0), 0),
  }), [filtered]);

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));
    setRange({ from: localDay(start), to: localDay(end) });
  };

  return (
    <section className="space-y-5" dir="rtl">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><BarChart3 className="h-5 w-5" /></div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">البيلان التربوي الأسبوعي</h2>
              <p className="mt-1 text-xs text-slate-500">ملخص تفاعلات المعلّم الذكي المسجلة حسب المستوى والمادة.</p>
            </div>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> تحديث
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => applyPreset(7)} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">7 أيام</button>
          <button type="button" onClick={() => applyPreset(14)} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">14 يوماً</button>
          <button type="button" onClick={() => applyPreset(30)} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">30 يوماً</button>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600">من <input aria-label="من تاريخ" type="date" value={range.from} max={range.to} onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))} className="bg-transparent text-xs text-slate-900" /></label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600">إلى <input aria-label="إلى تاريخ" type="date" value={range.to} min={range.from} max={localDay(new Date())} onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))} className="bg-transparent text-xs text-slate-900" /></label>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-[11px] font-bold text-slate-600">المستوى
            <select value={grade} onChange={(event) => setGrade(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"><option value="all">كل المستويات</option>{grades.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
          </label>
          <label className="text-[11px] font-bold text-slate-600">المادة
            <select value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"><option value="all">كل المواد</option>{subjects.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
          </label>
          <label className="text-[11px] font-bold text-slate-600">النتيجة
            <select value={outcome} onChange={(event) => setOutcome(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"><option value="all">كل النتائج</option><option value="true">ناجحة</option><option value="false">متعذّرة</option></select>
          </label>
        </div>
      </div>

      {loading && <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm font-bold text-slate-600"><Loader2 className="h-5 w-5 animate-spin text-teal-600" /> جارٍ تحميل التقرير…</div>}
      {!loading && error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-900"><div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> تعذّر تحميل التقرير</div><p className="mt-2 text-xs font-medium">{error}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-xl bg-rose-900 px-3 py-2 text-xs font-bold text-white">إعادة المحاولة</button></div>}

      {!loading && !error && data && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["التفاعلات المسجلة", summary.count.toLocaleString("ar-TN")],
            ["ناجحة / متعذّرة", `${summary.successful.toLocaleString("ar-TN")} / ${summary.failed.toLocaleString("ar-TN")}`],
            ["الرموز المستخدمة", summary.tokens.toLocaleString("ar-TN")],
            ["الكلفة التقديرية", `$${summary.cost.toFixed(4)}`],
          ].map(([title, value]) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"><p className="text-[11px] font-bold text-slate-500">{title}</p><p className="mt-2 text-xl font-extrabold text-slate-900" dir="auto">{value}</p></div>)}
        </div>
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-4 sm:px-5">
            <div><h3 className="text-sm font-extrabold text-slate-900">سجل الفترة</h3><p className="mt-1 text-[11px] text-slate-500" dir="ltr">{data.from} — {data.to}</p></div>
            <span className="text-[11px] font-bold text-slate-500">{filtered.length.toLocaleString("ar-TN")} نتيجة بعد التصفية</span>
          </div>
          {data.truncated && <p className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">عُرضت أول 1000 نتيجة فقط. قلّص الفترة لعرض سجل كامل.</p>}
          {filtered.length === 0 ? <div className="p-10 text-center"><p className="text-sm font-extrabold text-slate-700">لا توجد تفاعلات مطابقة</p><p className="mt-1 text-xs text-slate-500">جرّب فترة أو فلاتر مختلفة.</p></div> : <div className="divide-y divide-slate-100">
            {filtered.map((log) => <div key={log.id}>
              <button type="button" aria-expanded={expandedId === log.id} onClick={() => setExpandedId((current) => current === log.id ? null : log.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-right hover:bg-slate-50 sm:grid-cols-[1.5fr_1fr_1fr_auto_auto] sm:px-5">
                <span className="text-xs font-bold text-slate-800">{formatDate(log.created_at)}</span>
                <span className="text-xs text-slate-600">{label(log.grade_id)}</span>
                <span className="text-xs text-slate-600">{label(log.subject_id)}</span>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${log.success ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{log.success ? "ناجح" : "متعذّر"}</span>
                {expandedId === log.id ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
              </button>
              {expandedId === log.id && <Detail log={log} />}
            </div>)}
          </div>}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">يعرض هذا التقرير سجلات استخدام المعلّم الذكي فقط؛ لا يحتوي على درجات أو قياسات إتقان للتلاميذ، ولا يعرض معرف الجلسة المجهّل.</p>
      </>}
    </section>
  );
}
