"use client";

import { BookMarked, Compass, Info, Layers } from "lucide-react";
import SubjectIcon from "@/components/SubjectIcon";
import type { GradeLevel, Subject } from "@/data/curriculum";

interface Sec2TrackSectionProps {
  grade: GradeLevel;
  selectedTrackId: string;
  onSelectTrack: (trackId: string, defaultSubjectId: string) => void;
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  mounted: boolean;
  getLessonProgress: (lessonId: string) => number;
}

/**
 * مكوّن اختيار الشعبة (المسلك) والمواد المشتركة/الاختصاصية للسنة الثانية ثانوي
 * بالإضافة إلى قسم «إرشادات تنظيمية للتلميذ» وبطاقة التوضيح الخاصة بمسلك الآداب وشعبة الرياضة.
 */
export default function Sec2TrackSection({
  grade,
  selectedTrackId,
  onSelectTrack,
  activeSubjectId,
  onSelectSubject,
  mounted,
  getLessonProgress,
}: Sec2TrackSectionProps) {
  const meta = grade.sec2Meta;
  if (!meta) return null;

  const activeTrack =
    meta.tracks.find((t) => t.track_id === selectedTrackId) ?? meta.tracks[0];

  const subjectMap = new Map<string, Subject>(
    grade.subjects.map((s) => [s.id, s])
  );

  const commonSubjects = activeTrack.common_subject_ids
    .map((id) => subjectMap.get(id))
    .filter((s): s is Subject => Boolean(s));

  const specializedSubjects = activeTrack.specialized_subject_ids
    .map((id) => subjectMap.get(id))
    .filter((s): s is Subject => Boolean(s));

  const renderSubjectCard = (subject: Subject, scopeLabel: string) => {
    const allSubLessons = subject.trimesters.flatMap((t) => t.lessons);
    const isSelected = activeSubjectId === subject.id;
    const avgProgress =
      mounted && allSubLessons.length > 0
        ? Math.round(
            allSubLessons.reduce((sum, l) => sum + getLessonProgress(l.id), 0) /
              allSubLessons.length
          )
        : 0;

    return (
      <button
        key={`${activeTrack.track_id}-${subject.id}`}
        type="button"
        onClick={() => onSelectSubject(subject.id)}
        dir={subject.dir}
        lang={subject.language}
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
              className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${subject.accentColor}`}
            >
              <SubjectIcon name={subject.iconName} className="h-5 w-5" />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1">
              <span
                dir="rtl"
                lang="ar"
                className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600"
              >
                {scopeLabel}
              </span>
              <span
                dir="rtl"
                lang="ar"
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${subject.bgSoft} ${subject.borderSoft} ${subject.textAccent}`}
              >
                {allSubLessons.length} دروس
              </span>
            </div>
          </div>

          <h3
            dir="rtl"
            lang="ar"
            className="mt-3 text-right text-sm font-extrabold text-slate-900 sm:text-base"
          >
            {subject.name}
          </h3>
          {subject.subtitleAr && (
            <p dir="rtl" lang="ar" className="text-right text-[11px] font-semibold text-slate-500">
              {subject.subtitleAr}
            </p>
          )}
          {subject.nameFr && subject.language !== "ar" && (
            <p
              dir={subject.dir}
              lang={subject.language}
              className="mt-0.5 text-xs font-bold text-slate-600"
            >
              {subject.nameFr}
            </p>
          )}
          <p
            dir="rtl"
            lang="ar"
            className="mt-1 text-right text-[11px] font-semibold text-slate-500"
          >
            {subject.language === "fr"
              ? "تدريس بالفرنسية • تبسيط بالعربية"
              : subject.language === "en"
              ? "تدريس بالإنجليزية • تبسيط بالعربية"
              : "تدريس باللغة العربية • 3 ثلاثيات"}
          </p>
        </div>

        <div dir="rtl" lang="ar" className="mt-3 w-full border-t border-slate-100 pt-2">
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
  };

  return (
    <div className="space-y-6">
      {/* اختيار المسلك / الشعبة */}
      <div className="rounded-3xl border border-emerald-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              اختر المسلك / الشعبة ({meta.tracks.length} شعب):
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
            {activeTrack.name_ar} • {activeTrack.name_fr}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {meta.tracks.map((track) => {
            const isSelected = activeTrack.track_id === track.track_id;
            const totalTrackSubs =
              track.common_subject_ids.length + track.specialized_subject_ids.length;
            const firstSubId =
              track.specialized_subject_ids[0] ?? track.common_subject_ids[0] ?? "";
            return (
              <button
                key={track.track_id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTrack(track.track_id, firstSubId)}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 text-right transition-all ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-emerald-300 hover:bg-white"
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold sm:text-sm">{track.name_ar}</p>
                  <p
                    dir="ltr"
                    className={`mt-0.5 text-left text-[11px] font-semibold ${
                      isSelected ? "text-emerald-100" : "text-slate-500"
                    }`}
                  >
                    {track.name_fr}
                  </p>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[10px] font-bold">
                  <span
                    className={`rounded-lg px-2 py-0.5 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {totalTrackSubs} مواد
                  </span>
                  {!track.has_dedicated_table && (
                    <span
                      className={isSelected ? "text-amber-200" : "text-amber-700"}
                    >
                      مشترك
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* إرشادات تنظيمية للتلميذ */}
      <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-l from-teal-50/90 via-white to-emerald-50/80 p-4 shadow-xs sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <BookMarked className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="text-sm font-extrabold text-teal-950 sm:text-base">
              {meta.metadata.evaluation_guidelines.title_ar}
            </h3>
            <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
              {meta.metadata.evaluation_guidelines.text_ar}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-extrabold text-teal-900">
                شعب البكالوريا المرتبطة بالتوجيه:
              </span>
              {meta.metadata.evaluation_guidelines.bac_orientation_tracks.map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-teal-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-teal-800"
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* بطاقة توضيحية خاصة عند عدم وجود جدول اختصاص منفصل (مسلك الآداب / شعبة الرياضة) */}
      {!activeTrack.has_dedicated_table && activeTrack.notes_ar && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950 shadow-xs sm:text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-extrabold">
              ملاحظة خاصة بـ {activeTrack.name_ar} ({activeTrack.name_fr}):
            </p>
            <p className="mt-1">{activeTrack.notes_ar}</p>
          </div>
        </div>
      )}

      {/* مواد الاختصاص للمسلك (إن وجدت) */}
      {specializedSubjects.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
              مواد الاختصاص — {activeTrack.name_ar} ({specializedSubjects.length} مواد)
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {specializedSubjects.map((sub) =>
              renderSubjectCard(sub, "مادة اختصاص")
            )}
          </div>
        </div>
      )}

      {/* المواد المشتركة */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-teal-600" />
          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
            المواد المشتركة ({commonSubjects.length} مواد)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {commonSubjects.map((sub) => renderSubjectCard(sub, "مادة مشتركة"))}
        </div>
      </div>
    </div>
  );
}
