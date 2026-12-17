"use client";

import { useMemo, useState } from "react";
import {
  CalendarPlus,
  CreditCard,
  KeyRound,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Search,
  Smartphone,
} from "lucide-react";
import type {
  AdminApiCaller,
  AdminOverviewResponse,
} from "@/components/admin/AdminClientTypes";
import type { SubscriptionSettingsConfig } from "@/lib/adminTypes";

interface SubscriptionsTabProps {
  overview: AdminOverviewResponse;
  apiCall: AdminApiCaller;
  onRefresh: () => Promise<void>;
  onNotice: (type: "success" | "error", msg: string) => void;
}

export default function SubscriptionsTab({
  overview,
  apiCall,
  onRefresh,
  onNotice,
}: SubscriptionsTabProps) {
  const [settings, setSettings] = useState<SubscriptionSettingsConfig>(
    overview.subscriptionSettings
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const [newKeyCode, setNewKeyCode] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newParentPhone, setNewParentPhone] = useState("");
  const [newDurationDays, setNewDurationDays] = useState(30);
  const [creatingKey, setCreatingKey] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [busyKeyId, setBusyKeyId] = useState<string | number | null>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiCall("/api/admin/subscriptions", {
        method: "POST",
        body: {
          action: "update_settings",
          monthly_price_dt: Number(settings.monthly_price_dt),
          trimester_price_dt: Number(settings.trimester_price_dt),
          free_messages_limit: Number(settings.free_messages_limit),
        },
      });
      onNotice("success", "تم تحديث الأسعار وحد الرسائل المجانية وتظهر فوراً في /pricing.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر حفظ إعدادات الاشتراك"
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKey(true);
    try {
      const res = await apiCall<{ key: { key_code: string } }>(
        "/api/admin/subscriptions",
        {
          method: "POST",
          body: {
            action: "create_key",
            key_code: newKeyCode || undefined,
            student_name: newStudentName || undefined,
            parent_phone: newParentPhone || undefined,
            duration_days: Number(newDurationDays),
          },
        }
      );
      onNotice("success", `تم إنشاء المفتاح ${res.key?.key_code || ""} بنجاح.`);
      setNewKeyCode("");
      setNewStudentName("");
      setNewParentPhone("");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر إنشاء مفتاح التفعيل"
      );
    } finally {
      setCreatingKey(false);
    }
  };

  const handleKeyAction = async (
    keyId: string | number,
    action: "toggle_key" | "extend_key" | "reset_devices",
    extra?: Record<string, unknown>
  ) => {
    setBusyKeyId(keyId);
    try {
      await apiCall("/api/admin/subscriptions", {
        method: "POST",
        body: { action, key_id: keyId, ...extra },
      });
      onNotice("success", "تم تحديث حالة المفتاح بنجاح.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر تنفيذ الإجراء على المفتاح"
      );
    } finally {
      setBusyKeyId(null);
    }
  };

  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return overview.activationKeys;
    return overview.activationKeys.filter(
      (k) =>
        k.key_code.toLowerCase().includes(q) ||
        (k.student_name ?? "").toLowerCase().includes(q) ||
        (k.parent_phone ?? "").toLowerCase().includes(q)
    );
  }, [overview.activationKeys, searchQuery]);

  return (
    <div className="space-y-6">
      {/* 1. تعديل الباقات والرسائل المجانية */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-teal-600" />
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              أسعار الباقات وحد الرسائل المجانية
            </h2>
            <p className="text-xs text-slate-500">
              تنعكس مباشرة على صفحة /pricing وعلى حد التجربة المجانية في الخادم
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              الباقة الشهرية (DT)
            </label>
            <input
              type="number"
              min={1}
              dir="ltr"
              value={settings.monthly_price_dt}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  monthly_price_dt: Number(e.target.value),
                }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left font-mono text-sm font-extrabold text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              باقة الثلاثي الكامل (DT)
            </label>
            <input
              type="number"
              min={1}
              dir="ltr"
              value={settings.trimester_price_dt}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  trimester_price_dt: Number(e.target.value),
                }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left font-mono text-sm font-extrabold text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              عدد الرسائل المجانية للزائر
            </label>
            <input
              type="number"
              min={0}
              max={50}
              dir="ltr"
              value={settings.free_messages_limit}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  free_messages_limit: Number(e.target.value),
                }))
              }
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left font-mono text-sm font-extrabold text-slate-900"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingSettings ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            حفظ الأسعار والحد المجاني
          </button>
        </div>
      </form>

      {/* 2. إنشاء مفتاح تفعيل جديد */}
      <form
        onSubmit={handleCreateKey}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            إنشاء مفتاح تفعيل جديد
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            dir="ltr"
            value={newKeyCode}
            onChange={(e) => setNewKeyCode(e.target.value)}
            placeholder="تلقائي (RAFIQI-XXXX)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs"
          />
          <input
            type="text"
            value={newStudentName}
            onChange={(e) => setNewStudentName(e.target.value)}
            placeholder="اسم التلميذ / الولي"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            type="tel"
            dir="ltr"
            value={newParentPhone}
            onChange={(e) => setNewParentPhone(e.target.value)}
            placeholder="هاتف الولي (20123456)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs"
          />
          <select
            value={newDurationDays}
            onChange={(e) => setNewDurationDays(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
          >
            <option value={30}>شهر واحد (30 يوم)</option>
            <option value={90}>ثلاثي كامل (90 يوم)</option>
            <option value={180}>6 أشهر (180 يوم)</option>
            <option value={365}>سنة دراسية (365 يوم)</option>
          </select>
          <button
            type="submit"
            disabled={creatingKey}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {creatingKey ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            توليد وتفعيل
          </button>
        </div>
      </form>

      {/* 3. متابعة المشتركين والأجهزة */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            المشتركون ومفاتيح التفعيل ({filteredKeys.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالمفتاح أو الهاتف..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-xs focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500">
                <th className="py-2 pl-3">المفتاح</th>
                <th className="py-2 px-3">المشترك / الهاتف</th>
                <th className="py-2 px-3">الأجهزة</th>
                <th className="py-2 px-3">الانتهاء</th>
                <th className="py-2 px-3">الحالة</th>
                <th className="py-2 pr-3">التحكم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredKeys.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-xs text-slate-500"
                  >
                    لا توجد مفاتيح مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filteredKeys.map((k) => {
                  const devicesCount = k.device_id
                    ? k.device_id
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean).length
                    : 0;
                  const isExpired =
                    k.expires_at && new Date(k.expires_at).getTime() <= Date.now();
                  return (
                    <tr key={String(k.id)} className="hover:bg-slate-50/70">
                      <td
                        className="py-2.5 pl-3 font-mono text-[11px] font-extrabold text-slate-900"
                        dir="ltr"
                      >
                        {k.key_code}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-slate-800">
                          {k.student_name || "مشترك"}
                        </p>
                        {k.parent_phone && (
                          <p className="font-mono text-[11px] text-slate-500" dir="ltr">
                            {k.parent_phone}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                        {devicesCount} / 2
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600">
                        {k.expires_at
                          ? new Date(k.expires_at).toLocaleDateString("fr-TN")
                          : "مفتوح"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            !k.is_active
                              ? "bg-rose-100 text-rose-800"
                              : isExpired
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {!k.is_active
                            ? "موقوف"
                            : isExpired
                            ? "منتهي"
                            : "نشط"}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={busyKeyId === k.id}
                            onClick={() =>
                              handleKeyAction(k.id, "extend_key", {
                                duration_days: 30,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[10px] font-bold text-teal-800 hover:bg-teal-100"
                          >
                            <CalendarPlus className="h-3 w-3" /> +30 يوم
                          </button>
                          <button
                            type="button"
                            disabled={busyKeyId === k.id}
                            onClick={() =>
                              handleKeyAction(k.id, "toggle_key", {
                                is_active: !k.is_active,
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                              k.is_active
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {k.is_active ? (
                              <>
                                <PauseCircle className="h-3 w-3" /> إيقاف
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-3 w-3" /> تفعيل
                              </>
                            )}
                          </button>
                          {devicesCount > 0 && (
                            <button
                              type="button"
                              disabled={busyKeyId === k.id}
                              onClick={() =>
                                handleKeyAction(k.id, "reset_devices")
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                            >
                              <Smartphone className="h-3 w-3" /> تصفير الأجهزة
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
