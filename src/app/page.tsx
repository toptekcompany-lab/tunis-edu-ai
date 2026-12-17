"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Compass,
  FolderOpen,
  GraduationCap,
  Layers,
  MessageSquareText,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SubjectIcon from "@/components/SubjectIcon";
import LessonTutorWidget, {
  SixthGradeLesson,
} from "@/components/LessonTutorWidget";
import {
  GRADES,
  GradeId,
  Subject,
  TRIMESTERS,
  TrimesterId,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";

export default function HomePage() {
  const { state, mounted, getLessonProgress } = useGamification();

  // 1. المستوى الدراسي (السادسة ابتدائي / الثامنة أساسي / الأولى ثانوي جذع مشترك)
  const [selectedGradeId, setSelectedGradeId] = useState<GradeId>("6-primary");
  // 2. الثلاثي (الأول / الثاني / الثالث)
  const [selectedTrimesterId, setSelectedTrimesterId] =
    useState<TrimesterId>("t1");
  // 3. المادة (بالاسم الرسمي كما هو في ملف JSON)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    GRADES[0].subjects[0].id
  );
  // 4. المحور أو الدرس المختار للشرح في المعلم الذكي
  const [selectedLesson, setSelectedLesson] =
    useState<SixthGradeLesson | null>(null);

  const axesSectionRef = useRef<HTMLElement | null>(null);
  const lessonWorkspaceRef = useRef<HTMLElement | null>(null);

  const activeGrade = useMemo(
    () => GRADES.find((g) => g.id === selectedGradeId) ?? GRADES[0],
    [selectedGradeId]
  );

  const activeTrimesterMeta = useMemo(
    () =>
      TRIMESTERS.find((t) => t.id === selectedTrimesterId) ?? TRIMESTERS[0],
    [selectedTrimesterId]
  );

  const activeSubject: Subject = useMemo(
    () =>
      activeGrade.subjects.find((s) => s.id === selectedSubjectId) ??
      activeGrade.subjects[0],
    [activeGrade, selectedSubjectId]
  );

  const activeTrimesterContent = useMemo(
    () =>
      activeSubject.trimesters.find((t) => t.id === selectedTrimesterId) ??
      activeSubject.trimesters[0],
    [activeSubject, selectedTrimesterId]
  );

  const handleSelectGrade = (gradeId: GradeId) => {
    const nextGrade = GRADES.find((g) => g.id === gradeId) ?? GRADES[0];
    setSelectedGradeId(gradeId);
    setSelectedSubjectId(nextGrade.subjects[0]?.id ?? "arabic");
    setSelectedLesson(null);
  };

  const handleSelectTrimester = (trimId: TrimesterId) => {
    setSelectedTrimesterId(trimId);
    setSelectedLesson(null);
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedLesson(null);
    setTimeout(() => {
      axesSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const handleOpenAxisOrSubLesson = (
    baseLesson: SixthGradeLesson,
    focusedSubItem?: string
  ) => {
    if (!focusedSubItem) {
      setSelectedLesson(baseLesson);
    } else {
      setSelectedLesson({
        ...baseLesson,
        id: `${baseLesson.id}::${focusedSubItem}`,
        title: `${baseLesson.axisName} — ${focusedSubItem}`,
        key_rule: focusedSubItem,
        summary: focusedSubItem,
        core_concepts: [focusedSubItem],
      });
    }

    setTimeout(() => {
      lessonWorkspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const activeAxes = activeTrimesterContent?.axes ?? [];
  const hasSubjectExplanation =
    activeSubject.hasExplanation && activeAxes.length > 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeGradeLabel={`${activeGrade.name} • ${activeTrimesterMeta.name}`}
      />

      <main className="flex-1">
        {/* الترويسة + اختيار المستوى الدراسي + اختيار الثلاثي */}
        <section className="border-b border-teal-100/80 bg-gradient-to-b from-white via-[#f3faf8] to-[#f4f7f6] px-4 py-6 sm:px-6 sm:py-9">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  <span>التوزيع السنوي الرسمي — الجمهورية التونسية</span>
                </div>

                <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
                  مرحباً بك مع{" "}
                  <span className="bg-gradient-to-l from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                    معلّمك الذكي
                  </span>
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  اختر المستوى الدراسي، ثم الثلاثي والمادة للوصول إلى المحاور
                  والدروس الرسمية وبدء الشرح التفاعلي.
                </p>
              </div>

              {/* شريط النجوم والأوسمة */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-white px-4 py-2.5 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <Star className="h-5 w-5 fill-amber-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      نجومك المكتسبة
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {mounted ? `${state.stars} نجمة` : "..."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-white px-4 py-2.5 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      وسامك الحالي
                    </p>
                    <p className="text-sm font-extrabold text-slate-900">
                      {mounted
                        ? state.badges[state.badges.length - 1]
                        : "بداية موفقة"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* الخطوة 1: المستوى الدراسي */}
            <div className="rounded-3xl border border-teal-100 bg-white p-4 shadow-xs sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-teal-600" />
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  1. اختر المستوى الدراسي:
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {GRADES.map((grade) => {
                  const isActive = selectedGradeId === grade.id;
                  return (
                    <button
                      key={grade.id}
                      type="button"
                      onClick={() => handleSelectGrade(grade.id)}
                      className={`relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-right transition-all ${
                        isActive
                          ? "border-transparent bg-slate-900 text-white shadow-md ring-2 ring-teal-500/30"
                          : "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-teal-300 hover:bg-white"
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 right-0 w-1.5 bg-gradient-to-b ${grade.gradient}`}
                      />
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-extrabold sm:text-base">
                          {grade.name}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-xs ${
                            isActive ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {grade.badge}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                          isActive
                            ? "bg-teal-500/20 text-teal-200"
                            : "border border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        {grade.subjects.length} مادة
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* الخطوة 2: الثلاثي */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-teal-600" />
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    2. اختر الثلاثي:
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {TRIMESTERS.map((trim) => {
                    const active = selectedTrimesterId === trim.id;
                    return (
                      <button
                        key={trim.id}
                        type="button"
                        onClick={() => handleSelectTrimester(trim.id)}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-right text-xs font-extrabold transition sm:text-sm ${
                          active
                            ? "border-teal-600 bg-teal-600 text-white shadow-xs"
                            : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-teal-300 hover:bg-white"
                        }`}
                      >
                        <span>{trim.key}</span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-white text-slate-500 border border-slate-200"
                          }`}
                        >
                          {trim.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* الخطوة 3: المواد الدراسية للثلاثي المختار (9 للسادسة، 11 للثامنة، 11 للأولى ثانوي) */}
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                3. المواد الدراسية — {activeGrade.name} (
                {activeTrimesterMeta.name})
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                جميع المواد الرسمية ({activeGrade.subjects.length} مواد) موزّعة
                حسب الثلاثي
              </p>
            </div>
            <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-extrabold text-teal-800">
              المادة المختارة:{" "}
              <bdi dir={activeSubject.dir}>{activeSubject.name}</bdi>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeGrade.subjects.map((subject) => {
              const trimContent = subject.trimesters.find(
                (t) => t.id === selectedTrimesterId
              );
              const trimAxes = trimContent?.axes ?? [];
              const trimLessons = trimContent?.lessons ?? [];
              const isLinkedWithContent =
                subject.hasExplanation && trimAxes.length > 0;
              const isSelected = activeSubject.id === subject.id;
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
                  key={`${activeGrade.id}-${subject.id}-${subject.name}`}
                  type="button"
                  dir={subject.dir}
                  onClick={() => handleSelectSubject(subject.id)}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all duration-150 ${
                    subject.dir === "ltr" ? "text-left" : "text-right"
                  } ${
                    isSelected
                      ? "border-teal-500 bg-white ring-2 ring-teal-500/25 shadow-md -translate-y-0.5"
                      : "border-slate-200/90 bg-white hover:border-teal-300 hover:shadow-sm"
                  }`}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs ${subject.accentColor}`}
                      >
                        <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                      </div>

                      <div className="flex items-center gap-1.5" dir="rtl">
                        {!isLinkedWithContent ? (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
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
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                      {trimAxes.map((a) => a.axisName).join(" • ")}
                    </p>
                  </div>

                  {/* شريط تقدم المادة في الثلاثي المختار */}
                  <div
                    className="mt-3 w-full border-t border-slate-100 pt-2"
                    dir="rtl"
                  >
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500">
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

        {/* الخطوة 4: المحاور والدروس الفرعية للمادة المختارة في الثلاثي المختار */}
        <section
          ref={axesSectionRef}
          className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
        >
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${activeSubject.accentColor}`}
                >
                  <SubjectIcon name={activeSubject.iconName} className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    4. محاور ودروس{" "}
                    <bdi dir={activeSubject.dir}>{activeSubject.name}</bdi>
                  </h2>
                  <p className="text-xs font-semibold text-slate-500">
                    {activeGrade.name} • {activeTrimesterMeta.key}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!hasSubjectExplanation ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    <AlertCircle className="h-4 w-4" />
                    <span>لا يوجد محتوى</span>
                  </span>
                ) : (
                  <Link
                    href={activeSubject.explanationPath}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-900"
                  >
                    <MessageSquareText className="h-4 w-4 text-teal-600" />
                    <span>صفحة المعلم الذكي الكاملة</span>
                  </Link>
                )}
              </div>
            </div>

            {activeAxes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-bold text-slate-700">
                  لا يوجد محتوى مسجل لهذه المادة في {activeTrimesterMeta.name}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {activeAxes.map((axis, idx) => {
                  const baseLesson = activeTrimesterContent?.lessons[idx] as
                    | SixthGradeLesson
                    | undefined;
                  const isAxisActive =
                    Boolean(baseLesson) &&
                    selectedLesson?.id.startsWith(baseLesson?.id ?? "__none__");
                  const progress =
                    mounted && baseLesson
                      ? getLessonProgress(baseLesson.id)
                      : 0;

                  return (
                    <div
                      key={axis.id}
                      dir={axis.dir}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-all sm:p-5 ${
                        axis.dir === "ltr" ? "text-left" : "text-right"
                      } ${
                        isAxisActive
                          ? "border-teal-600 bg-teal-50/50 ring-2 ring-teal-500/20 shadow-sm"
                          : "border-slate-200 bg-slate-50/50 hover:border-teal-300 hover:bg-white"
                      }`}
                    >
                      <div>
                        <div
                          className="flex items-center justify-between gap-2"
                          dir="rtl"
                        >
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-teal-800 border border-teal-100">
                            <Layers className="h-3.5 w-3.5 text-teal-600" />
                            <span>المحور {idx + 1}</span>
                          </span>

                          {progress >= 75 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              متقن ({progress}%)
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-slate-500">
                              {progress}%
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 text-base font-extrabold text-slate-900">
                          {axis.axisName}
                        </h3>

                        {axis.isArray ? (
                          <ul className="mt-3 space-y-2">
                            {axis.items.map((item, itemIdx) => {
                              const isSubActive =
                                selectedLesson?.id ===
                                `${baseLesson?.id}::${item}`;
                              return (
                                <li key={itemIdx}>
                                  {hasSubjectExplanation && baseLesson ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenAxisOrSubLesson(
                                          baseLesson,
                                          item
                                        )
                                      }
                                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                                        axis.dir === "ltr"
                                          ? "text-left"
                                          : "text-right"
                                      } ${
                                        isSubActive
                                          ? "border-teal-500 bg-teal-600 text-white"
                                          : "border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:bg-teal-50/70"
                                      }`}
                                    >
                                      <span>{item}</span>
                                      <Sparkles
                                        className={`h-3.5 w-3.5 shrink-0 ${
                                          isSubActive
                                            ? "text-amber-200"
                                            : "text-teal-600"
                                        }`}
                                      />
                                    </button>
                                  ) : (
                                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 sm:text-sm">
                                      {item}
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="mt-2.5 rounded-xl border border-slate-200/80 bg-white p-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                            {axis.items[0]}
                          </p>
                        )}
                      </div>

                      <div
                        className="mt-4 border-t border-slate-200/70 pt-3"
                        dir="rtl"
                      >
                        {hasSubjectExplanation && baseLesson ? (
                          <button
                            type="button"
                            onClick={() => handleOpenAxisOrSubLesson(baseLesson)}
                            className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                          >
                            <span>
                              {isAxisActive
                                ? "مفتوح حالياً في المعلم الذكي"
                                : "اشرح المحور مع المعلم الذكي"}
                            </span>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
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

        {/* الخطوة 5: بطاقة تفاصيل المحور الرسمي + المعلم الذكي */}
        {selectedLesson && (
          <section
            ref={lessonWorkspaceRef}
            className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
          >
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              {/* بطاقة عرض التوزيع الرسمي للمحور المختار */}
              <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    dir={activeSubject.dir}
                    className={`rounded-xl border px-3 py-1 text-xs font-extrabold ${activeSubject.bgSoft} ${activeSubject.borderSoft} ${activeSubject.textAccent}`}
                  >
                    {selectedLesson.subject}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {selectedLesson.trimester ?? activeTrimesterMeta.key} •{" "}
                    {activeGrade.name}
                  </span>
                </div>

                <div>
                  <h2
                    dir={activeSubject.dir}
                    className={`text-lg font-extrabold leading-snug text-slate-900 sm:text-xl ${
                      activeSubject.dir === "ltr" ? "text-left" : "text-right"
                    }`}
                  >
                    {selectedLesson.title}
                  </h2>
                </div>

                {/* شريط تقدم المحور */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">
                      تقدّمك في المحور
                    </span>
                    <span className="font-extrabold text-teal-700">
                      {mounted ? getLessonProgress(selectedLesson.id) : 0}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all duration-500"
                      style={{
                        width: `${mounted ? getLessonProgress(selectedLesson.id) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                {/* المحتوى الرسمي من ملف JSON */}
                <div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-teal-900">
                    <Layers className="h-4 w-4 text-teal-600" />
                    محتوى التوزيع الرسمي
                  </h3>
                  {(selectedLesson.core_concepts?.length ?? 0) > 1 ? (
                    <ul
                      dir={activeSubject.dir}
                      className={`space-y-2 ${
                        activeSubject.dir === "ltr"
                          ? "text-left"
                          : "text-right"
                      }`}
                    >
                      {selectedLesson.core_concepts?.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-xl bg-white/90 px-3 py-2 text-xs font-bold text-slate-700 sm:text-sm"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p
                      dir={activeSubject.dir}
                      className={`text-sm leading-relaxed text-slate-700 ${
                        activeSubject.dir === "ltr"
                          ? "text-left"
                          : "text-right"
                      }`}
                    >
                      {selectedLesson.key_rule || selectedLesson.summary}
                    </p>
                  )}
                </div>

                {selectedLesson.source && (
                  <p className="text-[11px] font-semibold text-slate-400">
                    المصدر الرسمي: {selectedLesson.source}
                  </p>
                )}
              </div>

              {/* فضاء المعلم الذكي التفاعلي */}
              <div className="lg:col-span-7 lg:sticky lg:top-24">
                <LessonTutorWidget
                  lesson={selectedLesson}
                  gradeId={selectedGradeId}
                />
              </div>
            </div>
          </section>
        )}

        {/* قسم التصفح السريع للمستويات */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Compass className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                تصفّح التوزيع السنوي حسب المستوى في صفحة مخصّصة
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {GRADES.map((grade) => (
                <Link
                  key={grade.id}
                  href={`/grade/${grade.id}`}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right transition hover:border-teal-400 hover:bg-teal-50/40"
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {grade.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{grade.badge}</p>
                  </div>
                  <ArrowLeft className="h-4 w-4 text-teal-600" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 py-5 text-center text-xs text-slate-500">
        رفيقي التونسي — التوزيع السنوي الرسمي (6 ابتدائي، 8 أساسي، 1 ثانوي) •
        يعمل بتقنية Google Gemini
      </footer>
    </div>
  );
}
