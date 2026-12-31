"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Info,
  Lightbulb,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MathText from "@/components/MathText";
import SubjectIcon from "@/components/SubjectIcon";
import Sec2TrackSection from "@/components/Sec2TrackSection";
import LessonTutorWidget, {
  SixthGradeLesson,
} from "@/components/LessonTutorWidget";
import {
  applyPublicConfigToGrades,
  getLessonVerificationBadge,
  getLessonTrimesterLabel,
  matchesLessonTrimester,
  GRADES,
  GradeId,
  Lesson,
  Subject,
  TRIMESTERS,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";
import { usePublicPlatformConfig } from "@/lib/subscription";

const DRAFT_SECONDARY_TRACKS = [
  { id: "eco", name: "اقتصاد وتصرف" },
  { id: "info", name: "علوم الإعلامية" },
  { id: "let", name: "آداب" },
  { id: "math", name: "رياضيات" },
  { id: "scexp", name: "علوم تجريبية" },
  { id: "sport", name: "رياضة" },
  { id: "tech", name: "علوم تقنية" },
] as const;

const DRAFT_TRACK_ONLY_SUBJECTS: Record<string, Record<string, string[]>> = {
  "3-secondary": {
    eco: ["review_eco", "management"],
    info: ["review_algo", "review_sti"],
    sport: ["biology"],
    tech: ["technology"],
  },
  baccalaureate: {
    eco: ["review_eco", "management"],
    info: ["review_algo", "review_sti"],
    sport: ["biology", "review_sportspec"],
    tech: ["technology"],
  },
};

export default function HomePage() {
  const { state, mounted, getLessonProgress } = useGamification();
  const { config: publicConfig } = usePublicPlatformConfig();

  const availableGrades = useMemo(
    () => applyPublicConfigToGrades(publicConfig),
    [publicConfig]
  );

  const [selectedGradeId, setSelectedGradeId] = useState<GradeId>("6-primary");
  const [selectedTrackId, setSelectedTrackId] = useState<string>("sciences");
  const [selectedDraftTrackId, setSelectedDraftTrackId] = useState("scexp");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    GRADES[0].subjects[0].id
  );
  const [selectedTrimester, setSelectedTrimester] = useState<string>("الكل");
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  const lessonsSectionRef = useRef<HTMLElement | null>(null);
  const lessonWorkspaceRef = useRef<HTMLElement | null>(null);

  const activeGrade = useMemo(
    () =>
      availableGrades.find((g) => g.id === selectedGradeId) ??
      availableGrades[0] ??
      GRADES[0],
    [availableGrades, selectedGradeId]
  );

  const activeSec2Track = useMemo(() => {
    if (!activeGrade.sec2Meta) return undefined;
    return (
      activeGrade.sec2Meta.tracks.find((t) => t.track_id === selectedTrackId) ??
      activeGrade.sec2Meta.tracks[0]
    );
  }, [activeGrade, selectedTrackId]);

  const draftTrackOptions = DRAFT_SECONDARY_TRACKS.filter((track) =>
    activeGrade.subjects.some(
      (subject) =>
        subject.id.endsWith(`__${track.id}`) ||
        DRAFT_TRACK_ONLY_SUBJECTS[activeGrade.id]?.[track.id]?.includes(subject.id)
    )
  );
  const activeDraftTrack = draftTrackOptions.find(
    (track) => track.id === selectedDraftTrackId
  ) ?? draftTrackOptions[0];
  const visibleGradeSubjects = activeGrade.id === "3-secondary" || activeGrade.id === "baccalaureate"
    ? activeGrade.subjects.filter(
        (subject) =>
          subject.id.endsWith(`__${activeDraftTrack?.id}`) ||
          DRAFT_TRACK_ONLY_SUBJECTS[activeGrade.id]?.[activeDraftTrack?.id ?? ""]?.includes(subject.id)
      )
    : activeGrade.subjects;

  const totalGradeLessons = useMemo(
    () =>
      activeGrade.subjects.reduce(
        (sum, s) =>
          sum + s.trimesters.reduce((tSum, t) => tSum + t.lessons.length, 0),
        0
      ),
    [activeGrade]
  );

  const activeSubject: Subject | undefined = useMemo(() => {
    if (!activeSec2Track) {
      return (
        visibleGradeSubjects.find((s) => s.id === selectedSubjectId) ??
        visibleGradeSubjects[0]
      );
    }
    const allowedIds = new Set([
      ...activeSec2Track.common_subject_ids,
      ...activeSec2Track.specialized_subject_ids,
    ]);
    const match = activeGrade.subjects.find(
      (s) => s.id === selectedSubjectId && allowedIds.has(s.id)
    );
    if (match) return match;
    const firstId =
      activeSec2Track.specialized_subject_ids[0] ??
      activeSec2Track.common_subject_ids[0];
    return (
      activeGrade.subjects.find((s) => s.id === firstId) ?? activeGrade.subjects[0]
    );
  }, [activeGrade, selectedSubjectId, activeSec2Track, visibleGradeSubjects]);

  const subjectAllLessons = useMemo(
    () =>
      (activeSubject?.trimesters.flatMap((t) => t.lessons) ?? []).sort((a, b) => {
        if (a.trimesterNumber !== b.trimesterNumber) {
          return a.trimesterNumber - b.trimesterNumber;
        }
        return (a.order ?? 999) - (b.order ?? 999);
      }),
    [activeSubject]
  );

  const filteredLessons = useMemo(() => {
    if (selectedTrimester === "الكل") return subjectAllLessons;
    return subjectAllLessons.filter(
      (l) => matchesLessonTrimester(l, selectedTrimester)
    );
  }, [subjectAllLessons, selectedTrimester]);

  const handleSelectGrade = (gradeId: GradeId) => {
    const nextGrade =
      availableGrades.find((g) => g.id === gradeId) ??
      availableGrades[0] ??
      GRADES[0];
    setSelectedGradeId(gradeId);
    const firstDraftTrack = DRAFT_SECONDARY_TRACKS.find((track) =>
      nextGrade.subjects.some((subject) => subject.id.endsWith(`__${track.id}`))
    );
    setSelectedDraftTrackId(firstDraftTrack?.id ?? "scexp");
    if (nextGrade.sec2Meta) {
      const defTrack = nextGrade.sec2Meta.tracks[0];
      setSelectedTrackId(defTrack.track_id);
      setSelectedSubjectId(
        defTrack.specialized_subject_ids[0] ??
          defTrack.common_subject_ids[0] ??
          nextGrade.subjects[0]?.id ??
          "2s_arabic"
      );
      setSelectedTrimester("t1");
    } else {
      setSelectedSubjectId(nextGrade.subjects[0]?.id ?? "arabic");
      setSelectedTrimester("الكل");
    }
    setSelectedLesson(null);
  };

  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedTrimester(activeGrade.sec2Meta ? "t1" : "الكل");
    setSelectedLesson(null);
    setTimeout(() => {
      lessonsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const handleSelectLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
    setTimeout(() => {
      lessonWorkspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const selectedDocBadge = selectedLesson
    ? getLessonVerificationBadge(selectedLesson)
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar activeGradeLabel={`${activeGrade.name} • ${activeGrade.documentation?.status === "student_visible_drafts" ? "الثلاثي غير مثبت" : "جميع الثلاثيات"}`} />

      <main className="flex-1">
        {/* الترويسة + اختيار المستوى الدراسي */}
        <section className="border-b border-teal-100/80 bg-gradient-to-b from-white via-[#f3faf8] to-[#f4f7f6] px-4 py-6 sm:px-6 sm:py-9">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  <span>
                    دروس البرنامج التونسي — جميع الثلاثيات (
                    {activeGrade.documentation?.target_school_year ?? "2026-2027"}
                    )
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
                  مرحباً بك مع{" "}
                  <span className="bg-gradient-to-l from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                    معلّمك الذكي
                  </span>
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  اختر قسمك أولاً، ثم المادة والثلاثي والدرس لتظهر لك القاعدة
                  الجوهرية والمفاهيم الأساسية ويبدأ المعلم الذكي بشرحه وتدريبك
                  عليه فوراً.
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

            {/* قائمة التنقل بين السنوات */}
            <div className="rounded-3xl border border-teal-100 bg-white p-4 shadow-xs sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-teal-600" />
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    اختر السنة الدراسية:
                </h2>
                </div>
                <label htmlFor="grade-selector" className="sr-only">التنقل بين السنوات الدراسية</label>
                <select
                  id="grade-selector"
                  value={selectedGradeId}
                  onChange={(event) => handleSelectGrade(event.target.value)}
                  className="min-w-56 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-extrabold text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  aria-label="التنقل بين السنوات الدراسية من الأولى ابتدائي إلى البكالوريا"
                >
                  {availableGrades.map((grade) => {
                    const count = grade.subjects.reduce(
                      (sum, subject) => sum + subject.trimesters.reduce((termSum, term) => termSum + term.lessons.length, 0),
                      0
                    );
                    return <option key={grade.id} value={grade.id}>{grade.name} — {count} درساً</option>;
                  })}
                </select>
              </div>
              {draftTrackOptions.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label htmlFor="secondary-track-selector" className="text-xs font-bold text-slate-700">
                    الشعبة:
                  </label>
                  <select
                    id="secondary-track-selector"
                    value={activeDraftTrack?.id ?? ""}
                    onChange={(event) => {
                      setSelectedDraftTrackId(event.target.value);
                      setSelectedSubjectId("");
                      setSelectedTrimester("الكل");
                      setSelectedLesson(null);
                    }}
                    className="min-w-52 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-extrabold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {draftTrackOptions.map((track) => (
                      <option key={track.id} value={track.id}>{track.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <p className="text-xs text-slate-500">تصفح السنوات من الأولى ابتدائي حتى البكالوريا من هذه القائمة.</p>

              {/* تنبيه توثيقي شفاف عند وجود دروس قيد المراجعة التربوية */}
              {activeGrade.documentation &&
                !activeGrade.documentation.official_full_coverage_verified && (
                  <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <span className="font-extrabold">
                        ملاحظة توثيقية ({activeGrade.name}):
                      </span>{" "}
                      هذا الترتيب مقترح تعليمياً ومستند إلى فهارس ومراجع
                      تربوية ({totalGradeLessons} درساً)، وبعض الثلاثيات قيد
                      التثبت النهائي للموسم{" "}
                      {activeGrade.documentation.target_school_year}.
                    </div>
                  </div>
                )}
            </div>
          </div>
        </section>

        {/* الخطوة 1: اختيار المادة */}
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                1. اختر المادة الدراسية — {activeGrade.name}
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                اضغط على إحدى المواد ({visibleGradeSubjects.length} مواد) لعرض
                دروسها حسب الثلاثيات
              </p>
            </div>
            {activeSubject && (
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-extrabold text-teal-800">
                المادة المختارة: {activeSubject.name}
              </span>
            )}
          </div>

          {activeGrade.sec2Meta ? (
            <Sec2TrackSection
              grade={activeGrade}
              selectedTrackId={selectedTrackId}
              onSelectTrack={(trackId, defaultSubId) => {
                setSelectedTrackId(trackId);
                if (defaultSubId) setSelectedSubjectId(defaultSubId);
                setSelectedTrimester("t1");
                setSelectedLesson(null);
              }}
              activeSubjectId={activeSubject?.id ?? ""}
              onSelectSubject={handleSelectSubject}
              mounted={mounted}
              getLessonProgress={getLessonProgress}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleGradeSubjects.map((subject) => {
                const allSubLessons = subject.trimesters.flatMap((t) => t.lessons);
                const isSelected = activeSubject?.id === subject.id;
                const avgProgress =
                  mounted && allSubLessons.length > 0
                    ? Math.round(
                        allSubLessons.reduce(
                          (sum, l) => sum + getLessonProgress(l.id),
                          0
                        ) / allSubLessons.length
                      )
                    : 0;

                return (
                  <button
                    key={`${activeGrade.id}-${subject.id}`}
                    type="button"
                    onClick={() => handleSelectSubject(subject.id)}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-right transition-all duration-150 ${
                      isSelected
                        ? "border-teal-500 bg-white ring-2 ring-teal-500/25 shadow-md -translate-y-0.5"
                        : "border-slate-200/90 bg-white hover:border-teal-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${subject.accentColor}`}
                        >
                          <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${subject.bgSoft} ${subject.borderSoft} ${subject.textAccent}`}
                        >
                          {allSubLessons.length} دروس
                        </span>
                      </div>

                      <h3 className="mt-3 text-sm font-extrabold text-slate-900 sm:text-base">
                        {subject.name}
                      </h3>
                      <p className="mt-1 text-[11px] font-semibold text-slate-500">
                        {subject.language === "fr"
                          ? "تدريس بالفرنسية + تبسيط بالعربية"
                          : subject.language === "en"
                          ? "تدريس بالإنجليزية + تبسيط بالعربية"
                          : "دروس باللغة العربية • 3 ثلاثيات"}
                      </p>
                    </div>

                    {/* شريط تقدم المادة */}
                    <div className="mt-3 w-full border-t border-slate-100 pt-2">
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
          )}
        </section>

        {/* الخطوة 2: دروس المادة حسب الثلاثي */}
        <section
          ref={lessonsSectionRef}
          className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
        >
          {activeSubject ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${activeSubject.accentColor}`}
                  >
                    <SubjectIcon name={activeSubject.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      2. دروس مادة {activeSubject.name} ({activeGrade.name})
                    </h2>
                    <p className="text-xs text-slate-500">
                      اضغط على أي درس لعرض قاعدته ومفاهيمه وتوثيقه وبدء الشرح
                      الذكي
                    </p>
                  </div>
                </div>
                <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  {filteredLessons.length} دروس متوفرة
                </span>
              </div>

              {/* أزرار التصفية حسب الثلاثي */}
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {(activeGrade.sec2Meta
                  ? [
                      ...activeGrade.sec2Meta.trimesters.map((tm) => ({
                        id: tm.id,
                        label:
                          activeSubject.language !== "ar"
                            ? `${tm.label_ar} (${tm.label_fr})`
                            : tm.label_ar,
                      })),
                      { id: "الكل", label: "كل الثلاثيات" },
                    ]
                  : ["الكل", ...TRIMESTERS.map((t) => t.name)].map((t) => ({
                      id: t,
                      label: t,
                    }))
                ).filter((trim) => trim.id !== "غير مثبت" || subjectAllLessons.some((lesson) => lesson.trimesterId === "unassigned")).map((trim) => {
                  const active = selectedTrimester === trim.id;
                  return (
                    <button
                      key={trim.id}
                      type="button"
                      onClick={() => {
                        setSelectedTrimester(trim.id);
                        setSelectedLesson(null);
                      }}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-teal-600 text-white shadow-xs"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-white"
                      }`}
                    >
                      {trim.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredLessons.map((lesson, idx) => {
                const isActive = selectedLesson?.id === lesson.id;
                const progress = mounted ? getLessonProgress(lesson.id) : 0;
                const docBadge = getLessonVerificationBadge(lesson);

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleSelectLesson(lesson)}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-right transition-all ${
                      isActive
                        ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20 shadow-sm"
                        : "border-slate-200 bg-slate-50/60 hover:border-teal-300 hover:bg-white"
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-teal-700 shadow-xs">
                            {lesson.order ?? idx + 1}
                          </span>
                          <span className="rounded-lg border border-slate-200/80 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {getLessonTrimesterLabel(lesson)}
                          </span>
                          {lesson.domain && (
                            <span
                              dir={lesson.dir}
                              lang={lesson.language}
                              className="rounded-lg border border-teal-200/70 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800"
                            >
                              {lesson.domain}
                            </span>
                          )}
                        </div>
                        {progress >= 75 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            متقن ({progress}%)
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-500">
                            {progress}%
                          </span>
                        )}
                      </div>

                      <h3
                        dir={lesson.dir}
                        lang={lesson.language}
                        className={`mt-2.5 text-sm font-extrabold leading-snug text-slate-900 ${
                          lesson.dir === "ltr" ? "text-left" : "text-right"
                        }`}
                      >
                        <MathText content={lesson.title} dir={lesson.dir} inline />
                      </h3>

                      {(lesson.key_rule || (lesson.subtopics && lesson.subtopics.length > 0)) && (
                        <div
                          dir={lesson.dir}
                          lang={lesson.language}
                          className={`mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 ${
                            lesson.dir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          <MathText
                            content={
                              lesson.key_rule ||
                              (lesson.subtopics?.join(" • ") ?? "")
                            }
                            dir={lesson.dir}
                            inline
                          />
                        </div>
                      )}

                      {/* شارة حالة التوثيق والمصدر */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${docBadge.className}`}
                        >
                          {docBadge.label}
                        </span>
                        <span className="truncate text-[10px] font-semibold text-slate-400">
                          {lesson.source_title}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs font-bold text-teal-700">
                      <span>{isActive ? "مفتوح الآن" : "اعرض القواعد وابدأ"}</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-extrabold text-slate-800">
                لا يوجد محتوى دروس معتمد لهذا المستوى بعد.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                يمكن للمدير استيراد ملف JSON واعتماده من لوحة الإدارة ليظهر هنا مباشرة.
              </p>
            </div>
          )}
        </section>

        {/* الخطوة 3: تفاصيل الدرس + التوثيق + المعلم الذكي */}
        {selectedLesson && (
          <section
            ref={lessonWorkspaceRef}
            className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
          >
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-xl border px-3 py-1 text-xs font-extrabold ${activeSubject.bgSoft} ${activeSubject.borderSoft} ${activeSubject.textAccent}`}
                  >
                    {selectedLesson.subject}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {getLessonTrimesterLabel(selectedLesson)} • {activeGrade.name}
                  </span>
                </div>

                <h2
                  dir={selectedLesson.dir}
                  lang={selectedLesson.language}
                  className={`text-lg font-extrabold leading-snug text-slate-900 sm:text-xl ${
                    selectedLesson.dir === "ltr" ? "text-left" : "text-right"
                  }`}
                >
                  <MathText
                    content={selectedLesson.title}
                    dir={selectedLesson.dir}
                    inline
                  />
                </h2>

                {selectedLesson.explanation_ar && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-1.5 text-right text-xs font-semibold text-teal-900"
                  >
                    التبسيط بالعربية: {selectedLesson.explanation_ar}
                  </p>
                )}

                {selectedLesson.worked_example && (
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
                    <h3 className="mb-1.5 text-xs font-extrabold text-indigo-900">مثال توضيحي</h3>
                    <MathText content={selectedLesson.worked_example} dir={selectedLesson.dir} className="text-sm text-slate-700" />
                  </div>
                )}

                {selectedLesson.practice && (
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                    <h3 className="mb-1.5 text-xs font-extrabold text-amber-900">تدرّب</h3>
                    <MathText content={selectedLesson.practice.question} dir={selectedLesson.dir} className="text-sm text-slate-700" />
                    <details className="mt-2 text-xs text-slate-600">
                      <summary className="cursor-pointer font-bold">إظهار إجابة المسودة</summary>
                      <MathText content={selectedLesson.practice.answer} dir={selectedLesson.dir} className="mt-2" />
                    </details>
                  </div>
                )}

                {selectedLesson.domain && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      dir={selectedLesson.dir}
                      lang={selectedLesson.language}
                      className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800"
                    >
                      {selectedLesson.domain}
                    </span>
                    {selectedDocBadge && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${selectedDocBadge.className}`}
                      >
                        {selectedDocBadge.label}
                      </span>
                    )}
                  </div>
                )}

                {/* شريط تقدم الدرس */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">
                      تقدّمك في الدرس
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

                {/* القاعدة الجوهرية (عند توفر محتوى محرّر) */}
                {selectedLesson.key_rule && (
                  <div className="rounded-2xl border border-teal-100 bg-teal-50/70 p-4">
                    <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-teal-900">
                      <Lightbulb className="h-4 w-4 text-teal-600" />
                      القاعدة الجوهرية
                    </h3>
                    <MathText
                      content={selectedLesson.key_rule}
                      dir={selectedLesson.dir}
                      className="text-sm text-slate-700"
                    />
                  </div>
                )}

                {/* المفاهيم الأساسية / العناصر الفرعية */}
                {selectedLesson.core_concepts.length > 0 && (
                  <div>
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {selectedLesson.lessonStatus === "ready_to_author"
                        ? "العناصر الفرعية للمحور"
                        : "المفاهيم الأساسية"}
                    </h3>
                    <ul className="space-y-2">
                      {selectedLesson.core_concepts.map((concept, i) => (
                        <li
                          key={i}
                          dir={selectedLesson.dir}
                          className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700 sm:text-sm"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-bold text-white">
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <MathText
                              content={concept}
                              dir={selectedLesson.dir}
                              inline
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* بطاقة التوثيق والمصدر */}
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700">
                      <FileCheck2 className="h-4 w-4 text-teal-600" />
                      بيانات التوثيق والمصدر
                    </span>
                    {selectedDocBadge && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${selectedDocBadge.className}`}
                      >
                        {selectedDocBadge.label}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600">
                    <span className="font-bold">المصدر:</span>{" "}
                    {selectedLesson.source_title} ({selectedLesson.source_id})
                  </p>
                  {selectedLesson.trimester_reference?.sources.map((ref) => (
                    <a key={ref.id} href={ref.url} target="_blank" rel="noreferrer"
                      className="block font-bold text-teal-700 hover:underline">
                      مرجع توزيع الثلاثي: {ref.label}
                    </a>
                  ))}
                  {selectedLesson.verification_note && (
                    <p className="leading-relaxed text-slate-500">
                      {selectedLesson.verification_note}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <span className="font-mono text-[10px] text-slate-400">
                      ID: {selectedLesson.lesson_id}
                    </span>
                    {selectedLesson.source_url && (
                      <a
                        href={selectedLesson.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-teal-700 hover:underline"
                      >
                        <span>رابط المرجع</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* فضاء المعلم الذكي */}
              <div className="lg:col-span-7 lg:sticky lg:top-24">
                <LessonTutorWidget
                  lesson={selectedLesson as SixthGradeLesson}
                  gradeId={selectedGradeId}
                />
              </div>
            </div>
          </section>
        )}

        {/* قسم التصفح الكامل لكل المستويات */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Compass className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                تصفّح جميع الثلاثيات في صفحة مخصّصة
              </h2>
            </div>
            <div
              className={`grid gap-3 sm:grid-cols-2 ${
                availableGrades.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
              }`}
            >
              {availableGrades.map((grade) => (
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
        <span>
          رفيقي التونسي — المنصة التعليمية الذكية للمناهج التونسية
        </span>
        <span className="mx-2 text-slate-300">•</span>
        <Link
          href="/admin"
          className="font-semibold text-slate-500 transition hover:text-teal-700"
        >
          <span dir="ltr">by TopTek Company</span>
        </Link>
      </footer>
    </div>
  );
}
