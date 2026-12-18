"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  getOrCreateDeviceId,
  saveActivationRecord,
  useSubscription,
} from "@/lib/subscription";
import { isValidTunisianPhone, normalizeTunisianPhone } from "@/lib/phone";

interface ActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: "limit-reached" | "manual";
  onSuccess?: () => void;
}

export default function ActivationModal({
  isOpen,
  onClose,
  reason = "manual",
  onSuccess,
}: ActivationModalProps) {
  const { freeMessagesLimit } = useSubscription();
  const [keyInput, setKeyInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    devicesUsed: number;
    maxDevices: number;
  } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedKey = keyInput.trim();
    const normalizedPhone = normalizeTunisianPhone(phoneInput);
    if (!cleanedKey || loading) return;

    if (!isValidTunisianPhone(normalizedPhone)) {
      setErrorMsg(
        "يرجى إدخال رقم هاتف تونسي صحيح مكوّن من 8 أرقام (مثال: 20123456 أو 55123456)."
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const deviceId = getOrCreateDeviceId();
      const res = await fetch("/api/verify-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: cleanedKey,
          keyCode: cleanedKey,
          deviceId,
          parentPhone: normalizedPhone,
        }),
      });

      const data = (await res.json()) as {
        valid?: boolean;
        expiresAt?: string | null;
        devicesUsed?: number;
        maxDevices?: number;
        error?: string;
      };

      if (!res.ok || !data.valid) {
        throw new Error(data.error || "تعذر التحقق من مفتاح التفعيل.");
      }

      saveActivationRecord({
        activated: true,
        activationKey: cleanedKey,
        parentPhone: normalizedPhone,
        expiresAt: data.expiresAt ?? null,
        activatedAt: new Date().toISOString(),
        devicesUsed: data.devicesUsed,
      });

      setSuccessInfo({
        devicesUsed: data.devicesUsed ?? 1,
        maxDevices: data.maxDevices ?? 2,
      });

      setTimeout(() => {
        onSuccess?.();
        onClose();
        setSuccessInfo(null);
        setKeyInput("");
        setPhoneInput("");
      }, 1400);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "حدث خطأ أثناء تفعيل المفتاح."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-teal-100 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute left-4 top-4 rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-200">
            <KeyRound className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-slate-900">
            {reason === "limit-reached"
              ? `انتهت الرسائل المجانية (${freeMessagesLimit})`
              : "تفعيل اشتراك رفيقي التونسي"}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {reason === "limit-reached"
              ? `لقد استعملت رسائلك المجانية (${freeMessagesLimit}) للتجربة. أدخل مفتاح التفعيل للمتابعة مع المعلم الذكي بلا حدود.`
              : "أدخل مفتاح التفعيل الخاص بك لفتح جميع المحادثات والتمارين بالذكاء الاصطناعي بلا حدود."}
          </p>
        </div>

        {successInfo ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-2 text-sm font-extrabold text-emerald-900">
              تم تفعيل اشتراكك بنجاح! 🎉
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              الأجهزة المرتبطة بالمفتاح: {successInfo.devicesUsed} من{" "}
              {successInfo.maxDevices}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="parent-phone-input"
                className="mb-1.5 block text-xs font-extrabold text-slate-700"
              >
                رقم هاتف الولي (واتساب) - لحفظ اشتراكك واسترجاعه عند الضياع
              </label>
              <div className="relative flex items-center" dir="ltr">
                <span className="flex h-11 shrink-0 items-center gap-1.5 rounded-l-2xl border border-r-0 border-slate-200 bg-slate-100 px-3 text-xs font-extrabold text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  +216
                </span>
                <input
                  id="parent-phone-input"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={14}
                  value={phoneInput}
                  onChange={(e) =>
                    setPhoneInput(e.target.value.replace(/[^\d+\s-]/g, ""))
                  }
                  placeholder="20123456 / 55123456"
                  className="h-11 w-full rounded-r-2xl border border-slate-200 bg-slate-50 px-3.5 text-left font-mono text-sm font-bold tracking-wider text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-500">
                أدخل 8 أرقام تونسية (مثال: 20123456 أو 55123456)
              </p>
            </div>

            <div>
              <label
                htmlFor="activation-key-input"
                className="mb-1.5 block text-xs font-extrabold text-slate-700"
              >
                مفتاح التفعيل
              </label>
              <input
                id="activation-key-input"
                type="text"
                dir="ltr"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="مثال: RAFIQI-2026-XXXX"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-sm font-bold tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !keyInput.trim() || !phoneInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جاري التحقق من المفتاح...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>تفعيل الآن</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600" />
              <span>
                يُربط المفتاح تلقائياً بجهازك ويُسمح بتفعيله على جهازين كحد أقصى.
              </span>
            </div>

            <div className="text-center pt-1">
              <Link
                href="/pricing"
                onClick={onClose}
                className="text-xs font-extrabold text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                ليس لديك مفتاح؟ اطّلع على الأسعار وطرق الدفع (D17 / Flouci)
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
