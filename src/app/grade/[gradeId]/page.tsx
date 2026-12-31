"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MathText from "@/components/MathText";
import SubjectIcon from "@/components/SubjectIcon";
import Sec2TrackSection from "@/components/Sec2TrackSection";
import {
  applyPublicConfigToGrades,
  getLessonVerificationBadge,
  matchesLessonTrimester,
  TRIMESTERS,
  TrimesterId,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";
import { usePublicPlatformConfig } from "@/lib/subscription";
import { getDraftTrackOptions, getDraftTrackSubjects } from "@/data/draftSecondaryTracks";

export default function GradeSubjectsPage() {
  const params = useParams<{ gradeId: string }>();
  const { config: publicConfig } = usePublicPlatformConfig();
  const dynamicGrades = useMemo(
    () => applyPublicConfigToGrades(publicConfig),
    [publicConfig]
  );
  const grade = useMemo(
    () =>
      dynamicGrades.find(
        (g) => g.id === params.gradeId || g.levelId === params.gradeId
      ),
    [dynamicGrades, params.gradeId]
  );
  const { getLessonProgress, mounted } = useGamification();

  const [selectedTrackId, setSelectedTrackId] = useState<string>("sciences");
  const [selectedDraftTrackId, setSelectedDraftTrackId] = useState("scexp");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    grade?.subjects[0]?.id ?? "arabic"
  );
  const [selectedTrimester, setSelectedTrimester] = useState<TrimesterId>("t1");

  const activeSec2Track = useMemo(() => {
    if (!grade?.sec2Meta) return undefined;
    return (
      grade.sec2Meta.tracks.find((t) => t.track_id === selectedTrackId) ??
      grade.sec2Meta.tracks[0]
    );
  }, [grade, selectedTrackId]);

  const draftTrackOptions = grade ? getDraftTrackOptions(grade.id, grade.subjects) : [];
  const activeDraftTrack = draftTrackOptions.find(track => track.id === selectedDraftTrackId) ?? draftTrackOptions[0];
  const visibleSubjects = grade && activeDraftTrack
    ? getDraftTrackSubjects(grade.id, grade.subjects, activeDraftTrack.id)
    : grade?.subjects ?? [];

  const activeSubject = useMemo(() => {
    if (!grade) return undefined;
    const allowedIds = activeSec2Track
      ? new Set([
          ...activeSec2Track.common_subject_ids,
          ...activeSec2Track.specialized_subject_ids,
        ])
      : null;
    const candidate = visibleSubjects.find(
      (s) => s.id === selectedSubjectId && (!allowedIds || allowedIds.has(s.id))
    );
    if (candidate) return candidate;
    if (allowedIds) {
      const fallbackId =
        activeSec2Track?.specialized_subject_ids[0] ??
        activeSec2Track?.common_subject_ids[0];
      return grade.subjects.find((s) => s.id === fallbackId) ?? grade.subjects[0];
    }
    return visibleSubjects[0];
  }, [grade, selectedSubjectId, activeSec2Track, visibleSubjects]);

  const activeTrimesterContent = useMemo(() => {
    const found = activeSubject?.trimesters.find((t) => t.id === selectedTrimester);
    if (!found || !activeSubject) return undefined;
    return {
      ...found,
      lessons: activeSubject.trimesters.flatMap(t => t.lessons).filter(l => matchesLessonTrimester(l, selectedTrimester)).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
    };
  }, [activeSubject, selectedTrimester]);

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

  return (
    <div className="flex min-h-screen flex-col">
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

        {grade.documentation &&
          !grade.documentation.official_full_coverage_verified && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                ملاحظة توثيقية: هذا الترتيب مقترح للموسم{" "}
                {grade.documentation.target_school_year} وقيد التثبت التربوي
                وليس توزيعاً وزارياً مؤكداً بعد.
              </span>
            </div>
          )}

        {/* اختيار المسلك (للسنة الثانية ثانوي) والمادة */}
        <section className="mt-8">
          {grade.sec2Meta ? (
            <div className="space-y-4">
              {activeSubject && /تكنولوج|تقني|هندس|رياضي|إعلامي|خوارزم|برمجة|tech|math|info/i.test(`${activeSubject.name} ${activeSubject.nameFr ?? ""}`) && (
                <Link href="/3d-lab" className="block rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-950">
                  فتح مخبر التصميم ثلاثي الأبعاد (Rafiqi 3D Lab) — صمّم المجسمات والمساقط
                </Link>
              )}
              {activeSubject && /إعلامية|الاعلامية|خوارزم|برمجة|تكنولوجيات المعلومات|informatique|python|sti|computer/i.test(`${activeSubject.name} ${activeSubject.nameFr ?? ""}`) && (
                <Link href="/code-lab" className="block rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm font-bold text-teal-900">
                  فتح المخبر البرمجي — جرّب كود Python وHTML/CSS/JS/SQL مباشرة
                </Link>
              )}
              <Sec2TrackSection
                grade={grade}
                selectedTrackId={selectedTrackId}
                onSelectTrack={(trackId, defaultSubId) => {
                  setSelectedTrackId(trackId);
                  if (defaultSubId) setSelectedSubjectId(defaultSubId);
                }}
                activeSubjectId={activeSubject?.id ?? ""}
                onSelectSubject={(subId) => setSelectedSubjectId(subId)}
                mounted={mounted}
                getLessonProgress={getLessonProgress}
              />
            </div>
          ) : (
            <>
              {draftTrackOptions.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <label htmlFor="draft-track-selector" className="text-sm font-bold text-slate-900">اختر الشعبة</label>
                  <select id="draft-track-selector" value={activeDraftTrack?.id ?? ""}
                    onChange={event => { setSelectedDraftTrackId(event.target.value); setSelectedSubjectId(""); setSelectedTrimester("t1"); }}
                    className="rounded-xl border border-teal-200 bg-white px-4 py-2 text-sm font-bold">
                    {draftTrackOptions.map(track => <option key={track.id} value={track.id}>{track.name}</option>)}
                  </select>
                </div>
              )}
              <h2 className="mb-3 text-lg font-extrabold text-slate-900">
                1. اختر المادة الدراسية ({visibleSubjects.length} مواد)
              </h2>
              {activeSubject && /إعلامية|الاعلامية|informatique|computer/i.test(activeSubject.name) && (
                <Link href="/code-lab" className="mb-3 block rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm font-bold text-teal-900">فتح المخبر البرمجي — جرّب كودك مباشرة</Link>
              )}
              {activeSubject && /تكنولوج|تقني|هندس|رياضي|إعلامي|tech|math|info/i.test(activeSubject.name) && (
                <Link href="/3d-lab" className="mb-4 block rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-950">فتح مخبر التصميم ثلاثي الأبعاد (Rafiqi 3D Lab) — صمّم المجسمات والمساقط</Link>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleSubjects.map((subject) => {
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
                      <div className="flex w-full items-center justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${subject.accentColor}`}
                        >
                          <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${subject.bgSoft} ${subject.borderSoft} ${subject.textAccent}`}
                        >
                          {allLessons.length} دروس
                        </span>
                      </div>

                      <h3 className="mt-3 text-sm font-extrabold text-slate-900 sm:text-base">
                        {subject.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {subject.language === "fr"
                          ? "تدريس بالفرنسية + تبسيط بالعربية"
                          : subject.language === "en"
                          ? "تدريس بالإنجليزية + تبسيط بالعربية"
                          : "دروس باللغة العربية • 3 ثلاثيات"}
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
            </>
          )}
        </section>

        {/* تقسيم الثلاثيات والدروس */}
        {activeSubject && (
          <section className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                2. دروس مادة {activeSubject.name} حسب الثلاثي
              </h2>

              <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
                {(grade.sec2Meta
                  ? grade.sec2Meta.trimesters.map((tm) => ({
                      id: tm.id as TrimesterId,
                      name: tm.label_ar,
                      labelFr: tm.label_fr,
                    }))
                  : TRIMESTERS.map((t) => ({ id: t.id, name: t.name, labelFr: "" }))
                ).map((trim) => {
                  const active = selectedTrimester === trim.id;
                  return (
                    <button
                      key={trim.id}
                      type="button"
                      onClick={() => setSelectedTrimester(trim.id)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                        active
                          ? "bg-teal-600 text-white shadow-xs"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <span>{trim.name}</span>
                      {trim.labelFr && activeSubject.language !== "ar" && (
                        <span
                          dir="ltr"
                          className={`mr-1.5 text-[10px] font-semibold ${
                            active ? "text-teal-100" : "text-slate-400"
                          }`}
                        >
                          ({trim.labelFr})
                        </span>
                      )}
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
                const docBadge = getLessonVerificationBadge(lesson);

                return (
                  <div
                    key={lesson.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-xs font-extrabold text-teal-700">
                            {lesson.order ?? idx + 1}
                          </span>
                          {lesson.domain && (
                            <span
                              dir={lesson.dir}
                              lang={lesson.language}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
                            >
                              {lesson.domain}
                            </span>
                          )}
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${docBadge.className}`}
                          >
                            {docBadge.label}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {lesson.durationMinutes} دق
                        </span>
                      </div>

                      <h3
                        dir={lesson.dir}
                        lang={lesson.language}
                        className={`mt-3 text-base font-extrabold text-slate-900 sm:text-lg ${
                          lesson.dir === "ltr" ? "text-left" : "text-right"
                        }`}
                      >
                        <MathText content={lesson.title} dir={lesson.dir} inline />
                      </h3>

                      {lesson.explanation_ar && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="mt-1 text-right text-xs font-semibold text-teal-800"
                        >
                          التبسيط بالعربية: {lesson.explanation_ar}
                        </p>
                      )}

                      {lesson.key_rule && (
                        <div className="mt-2 rounded-xl bg-teal-50/60 px-3 py-2">
                          <p className="mb-0.5 text-[11px] font-extrabold text-teal-900">
                            القاعدة الجوهرية
                          </p>
                          <MathText
                            content={lesson.key_rule}
                            dir={lesson.dir}
                            className="text-sm text-slate-700"
                          />
                        </div>
                      )}

                      {lesson.core_concepts.length > 0 && (
                        <ul
                          dir={lesson.dir}
                          lang={lesson.language}
                          className={`mt-2.5 space-y-1 text-xs text-slate-600 ${
                            lesson.dir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          {lesson.core_concepts.map((concept, cIdx) => (
                            <li key={cIdx} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                              <div className="min-w-0 flex-1">
                                <MathText
                                  content={concept}
                                  dir={lesson.dir}
                                  inline
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-3 space-y-1 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-[11px] text-slate-500">
                        <p className="font-semibold text-slate-600">
                          المصدر: {lesson.source_title}
                        </p>
                        {lesson.trimester_reference?.sources.map((ref) => (
                          <a key={ref.id} href={ref.url} target="_blank" rel="noreferrer"
                            className="block font-bold text-teal-700 hover:underline">
                            مرجع توزيع الثلاثي: {ref.label}
                          </a>
                        ))}
                        {lesson.verification_note && (
                          <p>{lesson.verification_note}</p>
                        )}
                        {lesson.source_url && (
                          <a
                            href={lesson.source_url}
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

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 font-semibold text-slate-500">
                          {isDone && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          نسبة الإتقان
                        </span>
                        <span className="font-extrabold text-teal-700">
                          {progress}%
                        </span>
                      </div>
                      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <Link
                        href={`/tutor?grade=${grade.id}&subject=${activeSubject.id}&lesson=${lesson.lesson_id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
                      >
                        <MessageSquareText className="h-4 w-4" />
                        <span>ابدأ الشرح مع المعلم الذكي</span>
                        <ArrowLeft className="h-4 w-4" />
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
