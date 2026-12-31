"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Star,
  Award,
  GraduationCap,
  KeyRound,
  CheckCircle2,
  Code2,
  Box,
  Puzzle,
  CreditCard,
  FileCheck2,
} from "lucide-react";
import { useGamification } from "@/lib/gamification";
import { useSubscription } from "@/lib/subscription";
import LivePresenceBanner from "@/components/LivePresenceBanner";
import ActivationModal from "@/components/ActivationModal";

interface NavbarProps {
  activeGradeLabel?: string;
  backHref?: string;
  backLabel?: string;
}

export default function Navbar({
  activeGradeLabel,
  backHref,
  backLabel,
}: NavbarProps) {
  const { state, mounted } = useGamification();
  const {
    mounted: subMounted,
    isActivated,
    remainingFree,
  } = useSubscription();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-teal-100/80 bg-white/90 backdrop-blur-md">
        {/* لافتة عدد التلاميذ المتصلين مباشرة عبر Supabase Realtime Presence */}
        <LivePresenceBanner />

        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-2xl transition-opacity hover:opacity-90"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-200">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                    رفيقي التونسي
                  </span>
                  <span className="hidden rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 sm:inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    ذكي
                  </span>
                </div>
                <p className="hidden text-xs text-slate-500 sm:block">
                  المعلّم الذكي لتبسيط الدروس
                </p>
              </div>
            </Link>

            {activeGradeLabel && (
              <span className="hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 md:inline-block">
                {activeGradeLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5">
            {backHref && backLabel && (
              <Link
                href={backHref}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 sm:px-3 sm:text-sm"
              >
                {backLabel}
              </Link>
            )}

            <Link
              href="/code-lab"
              className="inline-flex items-center gap-1 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-2 py-1.5 text-[11px] font-extrabold text-indigo-800 transition hover:bg-indigo-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              title="المخبر البرمجي (Python / JS / HTML / CSS / SQL)"
            >
              <Code2 className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">المخبر البرمجي</span>
              <span className="sm:hidden">البرمجة</span>
            </Link>

            <Link
              href="/3d-lab"
              className="inline-flex items-center gap-1 rounded-2xl border border-amber-200 bg-amber-50/80 px-2 py-1.5 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              title="مخبر التصميم الهندسي ثلاثي الأبعاد (Rafiqi 3D Lab)"
            >
              <Box className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden sm:inline">مخبر 3D</span>
              <span className="sm:hidden">3D</span>
            </Link>

            <Link
              href="/scratch-lab"
              className="inline-flex items-center gap-1 rounded-2xl border border-violet-200 bg-violet-50/80 px-2 py-1.5 text-[11px] font-extrabold text-violet-800 transition hover:bg-violet-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              title="مخبر البرمجة بالكتل"
            >
              <Puzzle className="h-3.5 w-3.5 text-violet-600" />
              <span>Scratch</span>
            </Link>

            <Link
              href="/pricing"
              className="inline-flex items-center gap-1 rounded-2xl border border-teal-200 bg-teal-50/80 px-2.5 py-1.5 text-[11px] font-extrabold text-teal-800 transition hover:bg-teal-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              title="باقات الاشتراك وطرق الدفع"
            >
              <CreditCard className="h-3.5 w-3.5 text-teal-600" />
              <span>الأسعار</span>
            </Link>

            <a
              href="/curriculum-review.html"
              className="inline-flex items-center gap-1 rounded-2xl border border-orange-200 bg-orange-50/80 px-2 py-1.5 text-[11px] font-extrabold text-orange-900 transition hover:bg-orange-100 sm:gap-1.5 sm:px-3 sm:text-xs"
              title="مسودات دروس إضافية قيد المراجعة، غير معتمدة رسمياً"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-orange-700" />
              <span className="hidden sm:inline">مسودات المناهج</span>
              <span className="sm:hidden">مسودات</span>
            </a>

            {/* زر تفعيل الاشتراك أو شارة التفعيل */}
            {subMounted && isActivated ? (
              <span
                className="inline-flex items-center gap-1 rounded-2xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-800 sm:gap-1.5 sm:px-3 sm:text-xs"
                title="اشتراكك مفعّل بلا حدود"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">اشتراك مفعّل</span>
                <span className="sm:hidden">مفعّل</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-2xl bg-gradient-to-l from-indigo-600 to-teal-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition hover:opacity-95 sm:gap-1.5 sm:px-3 sm:text-xs"
                title={
                  subMounted
                    ? `متبقي ${remainingFree} رسائل مجانية`
                    : "تفعيل الاشتراك"
                }
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">تفعيل الاشتراك</span>
                <span className="sm:hidden">تفعيل</span>
              </button>
            )}

            {/* شارة التحفيز والنجوم */}
            <div
              className="flex items-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-2.5 py-1.5 shadow-xs sm:px-3"
              title="مجموع نجومك المكتسبة من حل التمارين"
            >
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span className="text-sm font-extrabold text-amber-900">
                {mounted ? state.stars : "..."}
              </span>
              <span className="hidden text-xs font-semibold text-amber-700 sm:inline">
                نجمة
              </span>
            </div>

            <div
              className="hidden items-center gap-1.5 rounded-2xl border border-indigo-100 bg-indigo-50/80 px-3 py-1.5 md:flex"
              title="التمارين المحلولة بنجاح"
            >
              <Award className="h-4 w-4 text-indigo-600" />
              <span className="text-xs font-bold text-indigo-900">
                {mounted ? state.solvedExercises : 0} تمرين
              </span>
            </div>
          </div>
        </div>
      </header>

      <ActivationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        reason="manual"
      />
    </>
  );
}
