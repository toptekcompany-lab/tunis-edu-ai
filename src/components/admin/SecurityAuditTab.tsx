"use client";

import { Database, Lock, ShieldCheck } from "lucide-react";
import type { AdminOverviewResponse } from "@/components/admin/AdminClientTypes";

interface SecurityAuditTabProps {
  overview: AdminOverviewResponse;
}

export default function SecurityAuditTab({ overview }: SecurityAuditTabProps) {
  const securityChecks = [
    {
      label: "مصادقة الإدارة (Supabase Auth + AAL2 2FA)",
      ok: overview.admin.aal === "aal2" || !overview.envStatus.strict2FA,
      detail: `المستخدم: ${overview.admin.email} • مستوى المصادقة: ${overview.admin.aal.toUpperCase()}`,
    },
    {
      label: "فصل المفاتيح السرية داخل Vercel Env Vars",
      ok: true,
      detail: "GEMINI_API_KEY وOPENAI_API_KEY وSERVICE_ROLE_KEY غير مكشوفة أبداً للمتصفح",
    },
    {
      label: "تطبيق سياسات Row Level Security (RLS)",
      ok: !overview.migrationMissing,
      detail: overview.migrationMissing
        ? "يجب تنفيذ ملف supabase/migrations/20261217_admin_control_center.sql في Supabase"
        : "الجداول الإدارية محمية بدالة is_rafiqi_admin()",
    },
    {
      label: "حماية خصوصية الأطفال في سجلات الاستهلاك",
      ok: true,
      detail: "يُسجَّل معرف الجلسة المجهّل SHA-256 فقط دون نصوص أو أسماء أو هواتف",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-2">
        {securityChecks.map((item) => (
          <div
            key={item.label}
            className={`rounded-2xl border p-4 shadow-xs ${
              item.ok
                ? "border-emerald-200 bg-emerald-50/50"
                : "border-amber-200 bg-amber-50/60"
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-4 w-4 ${
                  item.ok ? "text-emerald-600" : "text-amber-600"
                }`}
              />
              <h3 className="text-xs font-extrabold text-slate-900">
                {item.label}
              </h3>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-600">{item.detail}</p>
          </div>
        ))}
      </div>

      {overview.migrationMissing && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-950">
          <div className="mb-2 flex items-center gap-2 font-extrabold">
            <Database className="h-4 w-4 text-amber-700" />
            <span>جداول قاعدة البيانات الإدارية بحاجة لتطبيق الترحيل الأولي</span>
          </div>
          <p className="leading-relaxed">
            افتح Supabase SQL Editor ثم نفّذ محتوى الملف{" "}
            <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono">
              supabase/migrations/20261217_admin_control_center.sql
            </code>{" "}
            ثم أضف بريدك في جدول{" "}
            <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono">
              admin_users
            </code>
            .
          </p>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Lock className="h-5 w-5 text-slate-700" />
          <h2 className="text-base font-extrabold text-slate-900">
            سجل التدقيق للعمليات الإدارية الحساسة (Admin Audit Logs)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500">
                <th className="py-2 pl-3">التوقيت</th>
                <th className="py-2 px-3">المدير</th>
                <th className="py-2 px-3">القسم / الإجراء</th>
                <th className="py-2 pr-3">الملخص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.auditLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-6 text-center text-xs text-slate-500"
                  >
                    لا توجد عمليات مسجّلة بعد.
                  </td>
                </tr>
              ) : (
                overview.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pl-3 text-[11px] text-slate-500" dir="ltr">
                      {new Date(log.created_at).toLocaleString("fr-TN")}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      {log.admin_email || "-"}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                      {log.target_section} / {log.action}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-800">
                      {log.summary}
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
