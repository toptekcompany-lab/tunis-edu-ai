"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  MessageCircle,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import ActivationModal from "@/components/ActivationModal";
import { usePublicPlatformConfig } from "@/lib/subscription";

interface PricingPlan {
  id: "free" | "monthly" | "trimester";
  name: string;
  price: string;
  period: string;
  badge?: string;
  description: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
}

function buildDynamicPlans(
  monthlyPriceDt: number,
  trimesterPriceDt: number,
  freeMessagesLimit: number
): PricingPlan[] {
  const equivMonthly = Math.max(1, Math.round(trimesterPriceDt / 3));
  return [
    {
      id: "free",
      name: "الباقة المجانية",
      price: "0",
      period: "دينار تونسي (DT)",
      description: "تجربة سريعة لاكتشاف أسلوب المعلم الذكي ومراجعة الدروس.",
      features: [
        `${freeMessagesLimit} رسائل مجانية تفاعلية مع المعلم الذكي`,
        "الاطلاع على ملخصات وقواعد جميع الدروس",
        "دعم السادسة ابتدائي، الثامنة أساسي والأولى ثانوي والمستويات المفعّلة",
        "عرض منسّق للمعادلات الرياضية والعلمية",
      ],
      ctaLabel: "جرّب مجاناً الآن",
    },
    {
      id: "monthly",
      name: "الباقة الشهرية",
      price: String(monthlyPriceDt),
      period: "دينار / شهر (DT)",
      description: "مثالية للمراجعة اليومية والتحضير للفروض طيلة الشهر.",
      features: [
        "وصول غير محدود لجميع المواد والدروس",
        "تصوير تمارين الكرّاس بالكاميرا وتحليلها خطوة بخطوة",
        "إملاء صوتي باللغة العربية والفرنسية والإنجليزية",
        "تشغيل الاشتراك على جهازين في نفس العائلة",
        "نظام النجوم والأوسمة لتتبع التقدّم",
      ],
      ctaLabel: "اختر الباقة الشهرية",
    },
    {
      id: "trimester",
      name: "باقة الثلاثي الكامل",
      price: String(trimesterPriceDt),
      period: "دينار / ثلاثي (DT)",
      badge: "الأكثر توفيراً",
      description: "مرافقة متواصلة طيلة الثلاثي كامل مع أفضل قيمة وتوفير.",
      features: [
        "جميع مزايا الباقة الشهرية طيلة الثلاثي كامل",
        `توفير مالي مقارنة بالاشتراك الشهري (${equivMonthly} DT/شهر فقط)`,
        "أولوية الدعم والمتابعة الفورية عبر واتساب",
        "مراجعة مركّزة لمناظرة السيزيام وفروض التأليفي",
        "تشغيل الاشتراك على جهازين في نفس العائلة",
      ],
      ctaLabel: "اختر باقة الثلاثي الكامل",
      highlighted: true,
    },
  ];
}

const WHATSAPP_BASE_MESSAGE =
  "مرحباً، قمت بدفع اشتراك منصة رفيقي التونسي وهذا وصل الدفع، أرجو إرسال مفتاح التفعيل";

export default function PricingPage() {
  const { config: publicConfig } = usePublicPlatformConfig();
  const plans = buildDynamicPlans(
    publicConfig.subscription.monthly_price_dt,
    publicConfig.subscription.trimester_price_dt,
    publicConfig.subscription.free_messages_limit
  );
  const [selectedPlanName, setSelectedPlanName] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<"d17" | "flouci" | null>(null);
  const [activationModalOpen, setActivationModalOpen] = useState(false);
  const paymentSectionRef = useRef<HTMLElement | null>(null);

  const handleCopyNumber = async (id: "d17" | "flouci", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // تجاهل في حال منع المتصفح النسخ التلقائي
    }
  };

  const handleChoosePaidPlan = (planName: string) => {
    setSelectedPlanName(planName);
    paymentSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const whatsappUrl = `https://wa.me/21655221810?text=${encodeURIComponent(
    WHATSAPP_BASE_MESSAGE
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7f6]">
      <Navbar backHref="/" backLabel="العودة للدروس" />

      <main className="flex-1">
        {/* ترويسة الصفحة */}
        <section className="border-b border-teal-100/80 bg-gradient-to-b from-white via-[#f3faf8] to-[#f4f7f6] px-4 py-8 sm:px-6 sm:py-12">
          <div className="mx-auto max-w-5xl text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>العودة إلى الدروس</span>
            </Link>

            <h1 className="mt-4 text-2xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
              باقات الاشتراك وطرق الدفع في تونس
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              استثمر في تفوّق ابنك بتكلفة رمزية ومناسبة، مع دفع محلي سهل ومؤمّن
              عبر <strong className="text-slate-900">D17</strong> أو{" "}
              <strong className="text-slate-900">Flouci</strong> واستلام مفتاح
              التفعيل فوراً على واتساب.
            </p>

            {/* ميزات سريعة للأولياء */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <Camera className="h-3.5 w-3.5 text-teal-600" />
                تصوير تمارين الكرّاس
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <Mic className="h-3.5 w-3.5 text-indigo-600" />
                إملاء صوتي للأطفال
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                يشتغل على جهازين في العائلة
              </span>
            </div>
          </div>
        </section>

        {/* قسم الباقات الثلاث */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3 md:items-stretch">
            {plans.map((plan) => {
              const isHighlighted = Boolean(plan.highlighted);
              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between rounded-3xl border p-6 transition-all ${
                    isHighlighted
                      ? "border-teal-500 bg-white shadow-xl shadow-teal-900/10 ring-2 ring-teal-500/20"
                      : "border-slate-200 bg-white shadow-xs hover:border-teal-300 hover:shadow-md"
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-amber-500 to-orange-500 px-4 py-1 text-xs font-extrabold text-white shadow-sm">
                        <Star className="h-3.5 w-3.5 fill-white" />
                        {plan.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-extrabold text-slate-900">
                        {plan.name}
                      </h2>
                      {isHighlighted && (
                        <Sparkles className="h-5 w-5 text-teal-600" />
                      )}
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
                      {plan.description}
                    </p>

                    <div className="mt-5 flex items-baseline gap-2 border-b border-slate-100 pb-5">
                      <span className="text-4xl font-extrabold text-slate-900">
                        {plan.price}
                      </span>
                      <span className="text-sm font-bold text-teal-700">
                        {plan.period}
                      </span>
                    </div>

                    <ul className="mt-5 space-y-3">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm"
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                              isHighlighted
                                ? "bg-teal-600 text-white"
                                : "bg-teal-50 text-teal-700"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    {plan.id === "free" ? (
                      <Link
                        href="/"
                        className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-extrabold text-slate-800 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-900"
                      >
                        {plan.ctaLabel}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleChoosePaidPlan(plan.name)}
                        className={`flex w-full items-center justify-center rounded-2xl px-5 py-3 text-sm font-extrabold text-white shadow-sm transition ${
                          isHighlighted
                            ? "bg-gradient-to-l from-teal-600 to-emerald-600 hover:opacity-95"
                            : "bg-slate-900 hover:bg-teal-700"
                        }`}
                      >
                        {plan.ctaLabel}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* قسم طرق الدفع المتاحة في تونس */}
        <section
          ref={paymentSectionRef}
          id="payment-methods"
          className="mx-auto max-w-5xl px-4 pb-12 sm:px-6"
        >
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-extrabold text-indigo-800">
                <Wallet className="h-4 w-4" />
                <span>الدفع الإلكتروني السريع</span>
              </div>
              <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                طرق الدفع المتاحة في تونس
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
                {selectedPlanName
                  ? `الباقة المختارة: ${selectedPlanName} — اختر وسيلة الدفع المناسبة لك ثم أرسل وصل التحويل عبر واتساب.`
                  : "اختر إحدى التطبيقات التالية وأرسل المبلغ المطلوب في أقل من دقيقة:"}
              </p>
            </div>

            <div className="mt-7 grid gap-5 md:grid-cols-2">
              {/* بطاقة D17 */}
              <div className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50/70 to-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          تطبيق D17 (البريد التونسي)
                        </h3>
                        <p className="text-xs font-semibold text-amber-800">
                          تحويل فوري من حسابك البريدي
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-amber-200/80 bg-white p-3.5">
                    <p className="text-xs font-bold text-slate-500">
                      التحويل على الرقم:
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-lg font-extrabold tracking-wide text-slate-900"
                      >
                        +21620710396
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyNumber("d17", "+21620710396")}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50"
                      >
                        {copiedId === "d17" ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ الرقم</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <ol className="mt-4 space-y-1.5 text-xs leading-relaxed text-slate-600">
                    <li>1. افتح تطبيقة D17 واختر تحويل أموال (Transfert).</li>
                    <li>
                      2. أدخل الرقم أعلاه ثم مبلغ الباقة (
                      {publicConfig.subscription.monthly_price_dt} د أو{" "}
                      {publicConfig.subscription.trimester_price_dt} د).
                    </li>
                    <li>3. التقط صورة (Screenshot) لوصل العملية الناجحة.</li>
                  </ol>
                </div>
              </div>

              {/* بطاقة Flouci */}
              <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xs">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          تطبيقة Flouci (فلوسي)
                        </h3>
                        <p className="text-xs font-semibold text-indigo-800">
                          تحويل سريع عبر الهاتف الجوال
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-indigo-200/80 bg-white p-3.5">
                    <p className="text-xs font-bold text-slate-500">
                      التحويل على الرقم:
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-lg font-extrabold tracking-wide text-slate-900"
                      >
                        +21655221810
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyNumber("flouci", "+21655221810")
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50"
                      >
                        {copiedId === "flouci" ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-emerald-700">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ الرقم</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <ol className="mt-4 space-y-1.5 text-xs leading-relaxed text-slate-600">
                    <li>1. افتح تطبيقة Flouci واضغط على إرسال أموال (Send).</li>
                    <li>
                      2. أدخل الرقم أعلاه ثم مبلغ الباقة (
                      {publicConfig.subscription.monthly_price_dt} د أو{" "}
                      {publicConfig.subscription.trimester_price_dt} د).
                    </li>
                    <li>3. التقط صورة (Screenshot) لوصل الدفع المؤكد.</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* زر الواتساب الأخضر البارز */}
            <div className="mt-8 space-y-3 text-center">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#25D366] px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-[#1ebe5d] sm:text-base"
              >
                <MessageCircle className="h-6 w-6 shrink-0 fill-white/15" />
                <span>
                  أتممت الدفع؟ أرسل الوصل عبر واتساب لاستلام مفتاح التفعيل فورًا
                </span>
              </a>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActivationModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 underline-offset-4 hover:underline sm:text-sm"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>لديك مفتاح التفعيل بالفعل؟ اضغط هنا لتفعيله الآن</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 py-5 text-center text-xs text-slate-500">
        رفيقي التونسي — منصّة تعليمية آمنة للتلاميذ والأولياء في تونس
      </footer>

      <ActivationModal
        isOpen={activationModalOpen}
        onClose={() => setActivationModalOpen(false)}
        reason="manual"
      />
    </div>
  );
}
