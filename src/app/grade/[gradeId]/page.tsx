"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Atom,
  Book,
  Calculator,
  Clock,
  Cpu,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Leaf,
  MessageSquareText,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Wrench,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MathText, { detectTextDirection } from "@/components/MathText";
import {
  getGradeById,
  Subject,
  TRIMESTERS,
  TrimesterId,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";

function SubjectIcon({
  name,
  className = "h-5 w-5",
}: {
  name: Subject["iconName"];
  className?: string;
}) {
  switch (name) {
    case "calculator":
      return <Calculator className={className} />;
    case "atom":
      return <Atom className={className} />;
    case "flask":
      return <FlaskConical className={className} />;
    case "leaf":
      return <Leaf className={className} />;
    case "book":
      return <Book className={className} />;
    case "landmark":
      return <Landmark className={className} />;
    case "cpu":
      return <Cpu className={className} />;
    case "wrench":
      return <Wrench className={className} />;
    case "languages":
      return <Languages className={className} />;
    default:
      return <Globe className={className} />;
  }
}

export default function GradeSubjectsPage() {
  const params = useParams<{ gradeId: string }>();
  const grade = getGradeById(params.gradeId);
  const { getLessonProgress, mounted } = useGamification();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    grade?.subjects[0]?.id ?? "math"
  );
  const [selectedTrimester, setSelectedTrimester] = useState<TrimesterId>("t1");

  const activeSubject = useMemo(() => {
    if (!grade) return undefined;
    return (
      grade.subjects.find((s) => s.id === selectedSubjectId) ?? grade.subjects[0]
    );
  }, [grade, selectedSubjectId]);

  const activeTrimesterContent = useMemo(() => {
    return activeSubject?.trimesters.find((t) => t.id === selectedTrimester);
  }, [activeSubject, selectedTrimester]);

  if (!grade) {
    return (
      <div className="min-h-screen flex flex-col">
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

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeGradeLabel={grade.name}
        backHref="/"
        backLabel="تغيير المستوى"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* ترويسة المستوى */}
        <div
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-l ${grade.gradient} p-6 text-white shadow-md sm:p-8`}
        >
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white/85 hover:text-white"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>المستويات الدراسية</span>
              </Link>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {grade.name}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-white/90">
                {grade.description}
              </p>
            </div>

            {activeSubject && (
              <Link
                href={`/tutor?grade=${grade.id}&subject=${activeSubject.id}`}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 shadow-sm transition hover:bg-teal-50"
              >
                <Sparkles className="h-4 w-4 text-teal-600" />
                <span>اسأل المعلم الذكي مباشرة</span>
              </Link>
            )}
          </div>
        </div>

        {/* اختيار المادة */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">
            1. اختر المادة الدراسية
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {grade.subjects.map((subject) => {
              const isSelected = activeSubject?.id === subject.id;
              const allLessons = subject.trimesters.flatMap((t) => t.lessons);
              const avgProgress =
                mounted && allLessons.length > 0
                  ? Math.round(
                      allLessons.reduce(
                        (sum, l) => sum + getLessonProgress(l.id),
                        0
                      ) / allLessons.length
                    )
                  : 0;

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-right transition-all ${
                    isSelected
                      ? "border-teal-500 bg-white ring-2 ring-teal-500/20 shadow-sm"
                      : "border-slate-200 bg-white/80 hover:border-teal-300 hover:bg-white"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${subject.accentColor}`}
                  >
                    <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900 sm:text-base">
                    {subject.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {subject.shortDesc}
                  </p>

                  {/* شريط تقدم مصغر للمادة */}
                  <div className="mt-3 w-full">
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

        {/* تقسيم الثلاثيات والدروس */}
        {activeSubject && (
          <section className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                2. دروس مادة {activeSubject.name} حسب الثلاثي
              </h2>

              {/* أزرار الثلاثيات */}
              <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
                {TRIMESTERS.map((trim) => {
                  const active = selectedTrimester === trim.id;
                  return (
                    <button
                      key={trim.id}
                      type="button"
                      onClick={() => setSelectedTrimester(trim.id)}
                      className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                        active
                          ? "bg-teal-600 text-white shadow-xs"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      {trim.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* قائمة الدروس */}
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {activeTrimesterContent?.lessons.map((lesson, idx) => {
                const progress = mounted ? getLessonProgress(lesson.id) : 0;
                const isDone = progress >= 75;

                return (
                  <div
                    key={lesson.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-xs font-extrabold text-teal-700">
                            {idx + 1}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              lesson.difficulty === "سهل"
                                ? "bg-emerald-50 text-emerald-700"
                                : lesson.difficulty === "متوسط"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {lesson.difficulty}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {lesson.durationMinutes} دق
                        </span>
                      </div>

                      {(() => {
                        const lessonDir: "ltr" | "rtl" =
                          lesson.language_of_instruction === "fr" ||
                          lesson.language_of_instruction === "en"
                            ? "ltr"
                            : detectTextDirection(lesson.title);
                        return (
                          <>
                            <h3
                              dir={lessonDir}
                              className={`mt-3 text-base font-extrabold text-slate-900 sm:text-lg ${
                                lessonDir === "ltr" ? "text-left" : "text-right"
                              }`}
                            >
                              <MathText content={lesson.title} dir={lessonDir} inline />
                            </h3>
                            {lesson.title_ar && (
                              <p
                                dir="rtl"
                                className="mt-1 text-right text-xs font-bold text-teal-800"
                              >
                                {lesson.title_ar}
                              </p>
                            )}
                            <div className="mt-2 rounded-xl bg-teal-50/60 px-3 py-2">
                              <p className="mb-0.5 text-[11px] font-extrabold text-teal-900">
                                القاعدة الجوهرية
                              </p>
                              <MathText
                                content={lesson.key_rule || lesson.summary}
                                dir={lessonDir}
                                className="text-sm text-slate-700"
                              />
                            </div>
                            {(lesson.core_concepts?.length ?? 0) > 0 && (
                              <ul
                                dir={lessonDir}
                                className={`mt-2.5 space-y-1 text-xs text-slate-600 ${
                                  lessonDir === "ltr" ? "text-left" : "text-right"
                                }`}
                              >
                                {lesson.core_concepts.map((concept, cIdx) => (
                                  <li key={cIdx} className="flex items-start gap-1.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                                    <div className="min-w-0 flex-1">
                                      <MathText content={concept} dir={lessonDir} inline />
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {lesson.explanation_ar && (
                              <div
                                dir="rtl"
                                className="mt-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-right text-xs text-emerald-900"
                              >
                                <MathText content={lesson.explanation_ar} dir="rtl" inline />
                              </div>
                            )}
                            <p className="mt-2 text-[11px] font-semibold text-slate-400">
                              المصدر: {lesson.source}
                            </p>
                          </>
                        );
                      })()}
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      {/* شريط التقدم للدرس */}
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-semibold text-slate-500">
                          {isDone && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          نسبة الإتقان
                        </span>
                        <span className="font-bold text-teal-700">
                          {progress}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isDone ? "bg-emerald-500" : "bg-teal-500"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <Link
                        href={`/tutor?grade=${grade.id}&subject=${activeSubject.id}&lesson=${lesson.id}`}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
                      >
                        <MessageSquareText className="h-4 w-4" />
                        <span>ابدأ الدرس مع المعلم الذكي</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
