"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FolderOpen,
  Layers,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SubjectIcon from "@/components/SubjectIcon";
import {
  getGradeById,
  TRIMESTERS,
  TrimesterId,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";

export default function GradeSubjectsPage() {
  const params = useParams<{ gradeId: string }>();
  const grade = getGradeById(params.gradeId);
  const { getLessonProgress, mounted } = useGamification();

  const [selectedTrimesterId, setSelectedTrimesterId] =
    useState<TrimesterId>("t1");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    grade?.subjects[0]?.id ?? "arabic"
  );

  const activeTrimesterMeta = useMemo(
    () =>
      TRIMESTERS.find((t) => t.id === selectedTrimesterId) ?? TRIMESTERS[0],
    [selectedTrimesterId]
  );

  const activeSubject = useMemo(() => {
    if (!grade) return undefined;
    return (
      grade.subjects.find((s) => s.id === selectedSubjectId) ??
      grade.subjects[0]
    );
  }, [grade, selectedSubjectId]);

  const activeTrimesterContent = useMemo(() => {
    return activeSubject?.trimesters.find((t) => t.id === selectedTrimesterId);
  }, [activeSubject, selectedTrimesterId]);

  if (!grade) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar backHref="/" backLabel="العودة للرئيسية" />
        <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            المستوى الدراسي غير موجود
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            يرجى العودة إلى الصفحة الرئيسية واختيار أحد المستويات المتوفرة.
          </p>
          <Link
            href="/"
            className="mt-5 rounded-2xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
          >
            العودة إلى الرئيسية
          </Link>
        </main>
      </div>
    );
  }

  const activeAxes = activeTrimesterContent?.axes ?? [];
  const hasSubjectContent = Boolean(
    activeSubject?.hasExplanation && activeAxes.length > 0
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeGradeLabel={`${grade.name} • ${activeTrimesterMeta.name}`}
        backHref="/"
        backLabel="تغيير المستوى"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* 1. ترويسة المستوى الدراسي */}
        <div
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-l ${grade.gradient} p-5 text-white shadow-md sm:p-8`}
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-white"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>المستويات الدراسية</span>
              </Link>
              <h1 className="text-xl font-extrabold sm:text-3xl">
                {grade.name}
              </h1>
              <p className="max-w-2xl text-xs text-white/90 sm:text-sm">
                {grade.officialTitle}
              </p>
              <p className="text-[11px] text-white/80">{grade.officialSubtitle}</p>
            </div>

            {activeSubject && activeSubject.hasExplanation && (
              <Link
                href={activeSubject.explanationPath}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 shadow-sm transition hover:bg-teal-50"
              >
                <Sparkles className="h-4 w-4 text-teal-600" />
                <span>اسأل المعلم الذكي مباشرة</span>
              </Link>
            )}
          </div>
        </div>

        {/* 2. اختيار الثلاثي */}
        <section className="mt-7">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              1. اختر الثلاثي
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {TRIMESTERS.map((trim) => {
              const isSelected = selectedTrimesterId === trim.id;
              return (
                <button
                  key={trim.id}
                  type="button"
                  onClick={() => setSelectedTrimesterId(trim.id)}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-right transition ${
                    isSelected
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50/40"
                  }`}
                >
                  <span className="text-sm font-extrabold">{trim.key}</span>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {grade.subjects.length} مواد
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. اختيار المادة بالاسم الرسمي والاتجاه التلقائي */}
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              2. اختر المادة الدراسية ({grade.subjects.length} مواد) —{" "}
              {activeTrimesterMeta.name}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {grade.subjects.map((subject) => {
              const isSelected = activeSubject?.id === subject.id;
              const trimContent = subject.trimesters.find(
                (t) => t.id === selectedTrimesterId
              );
              const trimAxes = trimContent?.axes ?? [];
              const trimLessons = trimContent?.lessons ?? [];
              const isLinkedWithContent =
                subject.hasExplanation && trimAxes.length > 0;
              const avgProgress =
                mounted && trimLessons.length > 0
                  ? Math.round(
                      trimLessons.reduce(
                        (sum, l) => sum + getLessonProgress(l.id),
                        0
                      ) / trimLessons.length
                    )
                  : 0;

              return (
                <button
                  key={`${subject.id}-${subject.name}`}
                  type="button"
                  dir={subject.dir}
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                    subject.dir === "ltr" ? "text-left" : "text-right"
                  } ${
                    isSelected
                      ? "border-teal-500 bg-white ring-2 ring-teal-500/20 shadow-sm"
                      : "border-slate-200 bg-white/90 hover:border-teal-300 hover:bg-white"
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${subject.accentColor}`}
                      >
                        <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                      </div>

                      <div className="flex items-center gap-1.5" dir="rtl">
                        {!isLinkedWithContent ? (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            لا يوجد محتوى
                          </span>
                        ) : (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${subject.bgSoft} ${subject.borderSoft} ${subject.textAccent}`}
                          >
                            {trimAxes.length}{" "}
                            {trimAxes.length === 1 ? "محور" : "محاور"}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-3 text-sm font-extrabold text-slate-900 sm:text-base">
                      {subject.name}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {trimAxes.map((a) => a.axisName).join(" • ")}
                    </p>
                  </div>

                  {/* شريط تقدم مصغر للمادة في هذا الثلاثي */}
                  <div className="mt-3 w-full border-t border-slate-100 pt-2.5" dir="rtl">
                    <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-500">
                      <span>التقدّم</span>
                      <span className="text-teal-700">{avgProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${subject.accentColor} transition-all duration-300`}
                        style={{ width: `${avgProgress}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. المحاور والدروس الفرعية الخاصة بالمادة المختارة في الثلاثي المختار */}
        {activeSubject && (
          <section className="mt-8">
            <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${activeSubject.accentColor}`}
                  >
                    <SubjectIcon name={activeSubject.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                      3. محاور ودروس{" "}
                      <bdi dir={activeSubject.dir}>{activeSubject.name}</bdi>
                    </h2>
                    <p className="text-xs font-semibold text-slate-500">
                      {activeTrimesterMeta.key}
                    </p>
                  </div>
                </div>

                {!hasSubjectContent ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    <AlertCircle className="h-4 w-4" />
                    <span>لا يوجد محتوى شرح مرتبط حالياً</span>
                  </span>
                ) : (
                  <Link
                    href={activeSubject.explanationPath}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                  >
                    <MessageSquareText className="h-4 w-4" />
                    <span>فتح صفحة الشرح والتدريب</span>
                  </Link>
                )}
              </div>

              {activeAxes.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                  <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    لا يوجد محتوى لهذه المادة في هذا الثلاثي
                  </p>
                </div>
              ) : (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {activeAxes.map((axis, idx) => {
                    const matchedLesson = activeTrimesterContent?.lessons[idx];
                    const progress =
                      mounted && matchedLesson
                        ? getLessonProgress(matchedLesson.id)
                        : 0;
                    const isDone = progress >= 75;

                    return (
                      <div
                        key={axis.id}
                        dir={axis.dir}
                        className={`flex flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50/50 p-5 transition hover:border-teal-300 hover:bg-white hover:shadow-sm ${
                          axis.dir === "ltr" ? "text-left" : "text-right"
                        }`}
                      >
                        <div>
                          <div
                            className="flex items-center justify-between gap-2"
                            dir="rtl"
                          >
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-800">
                              <Layers className="h-3.5 w-3.5" />
                              <span>المحور {idx + 1}</span>
                            </span>

                            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                              {isDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              <span>{progress}%</span>
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-extrabold text-slate-900 sm:text-lg">
                            {axis.axisName}
                          </h3>

                          {axis.isArray ? (
                            <ul className="mt-3 space-y-2">
                              {axis.items.map((item, itemIdx) => (
                                <li
                                  key={itemIdx}
                                  className="flex items-start gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700"
                                >
                                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                                  <span className="leading-relaxed">{item}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-sm leading-relaxed text-slate-700">
                              {axis.items[0]}
                            </div>
                          )}
                        </div>

                        <div
                          className="mt-4 border-t border-slate-200/80 pt-3"
                          dir="rtl"
                        >
                          {hasSubjectContent && matchedLesson ? (
                            <Link
                              href={`/tutor?grade=${grade.id}&subject=${activeSubject.id}&lesson=${matchedLesson.id}`}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-700 sm:text-sm"
                            >
                              <MessageSquareText className="h-4 w-4" />
                              <span>اشرح هذا المحور مع المعلم الذكي</span>
                              <ArrowLeft className="h-4 w-4" />
                            </Link>
                          ) : (
                            <div className="rounded-xl bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-800">
                              لا يوجد محتوى شرح مرتبط حالياً
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
