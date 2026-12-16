"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  GraduationCap,
  Languages,
  Landmark,
  Lightbulb,
  MoonStar,
  Scale,
  Sparkles,
  Star,
  Trophy,
  Wrench,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MathText, { detectTextDirection } from "@/components/MathText";
import LessonTutorWidget, {
  SixthGradeLesson,
} from "@/components/LessonTutorWidget";
import { getLessonsByGrade, GRADES, GradeId } from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";

interface SubjectVisualConfig {
  subtitle: string;
  langNote?: string;
  icon: React.ReactNode;
  accentBg: string;
  softBg: string;
  border: string;
  text: string;
}

const lessons6 = getLessonsByGrade("6-primary") as SixthGradeLesson[];
const lessons8 = getLessonsByGrade("8-basic") as SixthGradeLesson[];
const lessons1sec = getLessonsByGrade("1-secondary") as SixthGradeLesson[];

const GRADE_SELECTOR_OPTIONS: Array<{
  id: GradeId;
  label: string;
  subLabel: string;
  badge: string;
  gradient: string;
  lessons: SixthGradeLesson[];
}> = [
  {
    id: "6-primary",
    label: "السادسة ابتدائي",
    subLabel: "التحضير لمناظرة السيزيام",
    badge: `${lessons6.length} درساً • 3 ثلاثيات`,
    gradient: "from-teal-500 to-emerald-600",
    lessons: lessons6,
  },
  {
    id: "8-basic",
    label: "الثامنة أساسي",
    subLabel: "المرحلة الإعدادية",
    badge: `${lessons8.length} درساً • 3 ثلاثيات`,
    gradient: "from-sky-500 to-indigo-600",
    lessons: lessons8,
  },
  {
    id: "1-secondary",
    label: "الأولى ثانوي",
    subLabel: "جذع مشترك • تعليم ثانوي",
    badge: `${lessons1sec.length} درساً • 3 ثلاثيات`,
    gradient: "from-violet-600 to-purple-700",
    lessons: lessons1sec,
  },
];

function getSubjectVisualConfig(
  subjectName: string,
  gradeId: GradeId
): SubjectVisualConfig {
  const isUpperGrade = gradeId === "1-secondary";

  switch (subjectName) {
    case "الرياضيات":
      return {
        subtitle:
          gradeId === "1-secondary"
            ? "Calcul dans IR, valeur absolue et Thalès"
            : gradeId === "8-basic"
            ? "الأعداد النسبية، القوى، المعادلات، التناظر والهندسة"
            : "القسمة، الكسور، السلّم، المساحات والمثلثات",
        langNote: isUpperGrade
          ? "معادلات ومصطلحات فرنسية + شرح عربي"
          : undefined,
        icon: <Calculator className="h-5 w-5" />,
        accentBg: "bg-teal-600",
        softBg: "bg-teal-50",
        border: "border-teal-200",
        text: "text-teal-800",
      };
    case "الإيقاظ العلمي":
      return {
        subtitle: "التنفس، الدوران، التغذية، الاحتراق والمغنط",
        icon: <FlaskConical className="h-5 w-5" />,
        accentBg: "bg-emerald-600",
        softBg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-800",
      };
    case "الفيزياء":
    case "العلوم الفيزيائية":
      return {
        subtitle:
          gradeId === "1-secondary"
            ? "Électricité, mécanique, forces et mouvement"
            : "المادة، الكتلة الحجمية، التفاعلات، الكهرباء والضوء",
        langNote: isUpperGrade
          ? "معادلات ومصطلحات فرنسية + شرح عربي"
          : undefined,
        icon: <Atom className="h-5 w-5" />,
        accentBg: "bg-indigo-600",
        softBg: "bg-indigo-50",
        border: "border-indigo-200",
        text: "text-indigo-800",
      };
    case "الكيمياء":
      return {
        subtitle: "Atomes, ions, mole, solutions et réactions chimiques",
        langNote: isUpperGrade
          ? "معادلات ومصطلحات فرنسية + شرح عربي"
          : undefined,
        icon: <FlaskConical className="h-5 w-5" />,
        accentBg: "bg-purple-600",
        softBg: "bg-purple-50",
        border: "border-purple-200",
        text: "text-purple-800",
      };
    case "علوم الحياة والأرض":
      return {
        subtitle:
          gradeId === "1-secondary"
            ? "Nutrition, photosynthèse, cellule et écosystèmes"
            : "التربة، تكاثر النباتات الزهرية، التغذية والتوازن البيئي",
        langNote: isUpperGrade
          ? "مصطلحات علمية فرنسية + شرح عربي"
          : undefined,
        icon: <Dna className="h-5 w-5" />,
        accentBg: "bg-emerald-600",
        softBg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-800",
      };
    case "التكنولوجيا":
    case "التربية التكنولوجية":
      return {
        subtitle: isUpperGrade
          ? "Analyse fonctionnelle, dessin technique et logique"
          : "التحليل الوظيفي، الإسقاط المتعامد، المنطق ونقل الحركة",
        langNote: isUpperGrade ? "مصطلحات فرنسية + شرح عربي" : undefined,
        icon: <Wrench className="h-5 w-5" />,
        accentBg: "bg-slate-700",
        softBg: "bg-slate-100",
        border: "border-slate-300",
        text: "text-slate-800",
      };
    case "الإعلامية":
      return {
        subtitle: isUpperGrade
          ? "Programmation Python et structures itératives"
          : "الحاسوب، المجدول، الشبكات، الخوارزميات والبرمجة باللبنات",
        langNote: isUpperGrade ? "مصطلحات فرنسية + شرح عربي" : undefined,
        icon: <Cpu className="h-5 w-5" />,
        accentBg: "bg-cyan-600",
        softBg: "bg-cyan-50",
        border: "border-cyan-200",
        text: "text-cyan-800",
      };
    case "الفرنسية":
    case "اللغة الفرنسية":
      return {
        subtitle: "Compréhension, grammaire, conjugaison et rédaction",
        langNote: "مصطلحات فرنسية + شرح عربي",
        icon: <Languages className="h-5 w-5" />,
        accentBg: "bg-indigo-600",
        softBg: "bg-indigo-50",
        border: "border-indigo-200",
        text: "text-indigo-800",
      };
    case "الإنجليزية":
    case "اللغة الإنجليزية":
      return {
        subtitle: "Reading, vocabulary, grammar and guided writing",
        langNote: "مصطلحات إنجليزية + شرح عربي",
        icon: <Globe className="h-5 w-5" />,
        accentBg: "bg-sky-600",
        softBg: "bg-sky-50",
        border: "border-sky-200",
        text: "text-sky-800",
      };
    case "العربية":
    case "اللغة العربية":
      return {
        subtitle: "النحو والصرف ودراسة النصوص والإنتاج الكتابي",
        icon: <BookOpen className="h-5 w-5" />,
        accentBg: "bg-amber-600",
        softBg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-800",
      };
    case "التاريخ":
      return {
        subtitle: "تاريخ تونس والحضارات الإسلامية والعالمية",
        icon: <Landmark className="h-5 w-5" />,
        accentBg: "bg-orange-600",
        softBg: "bg-orange-50",
        border: "border-orange-200",
        text: "text-orange-800",
      };
    case "الجغرافيا":
      return {
        subtitle: "المجال التونسي والمغاربي والسكان والموارد العالمية",
        icon: <Globe className="h-5 w-5" />,
        accentBg: "bg-amber-700",
        softBg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-900",
      };
    case "التاريخ والجغرافيا":
      return {
        subtitle: "تاريخ الحضارات والمجال الجغرافي والموارد",
        icon: <Landmark className="h-5 w-5" />,
        accentBg: "bg-orange-600",
        softBg: "bg-orange-50",
        border: "border-orange-200",
        text: "text-orange-800",
      };
    case "التربية الإسلامية":
    case "التفكير الإسلامي":
      return {
        subtitle: "القيم الأخلاقية، العبادات وتحليل النصوص الشرعية",
        icon: <MoonStar className="h-5 w-5" />,
        accentBg: "bg-cyan-700",
        softBg: "bg-cyan-50",
        border: "border-cyan-200",
        text: "text-cyan-900",
      };
    case "التربية المدنية":
      return {
        subtitle: "المواطنة، المشاركة، الخدمات العمومية والقانون",
        icon: <Scale className="h-5 w-5" />,
        accentBg: "bg-violet-600",
        softBg: "bg-violet-50",
        border: "border-violet-200",
        text: "text-violet-800",
      };
    default:
      return {
        subtitle: "دروس وتمارين مبسطة حسب البرنامج التونسي",
        icon: <BookOpen className="h-5 w-5" />,
        accentBg: "bg-teal-600",
        softBg: "bg-teal-50",
        border: "border-teal-200",
        text: "text-teal-800",
      };
  }
}

export default function HomePage() {
  const { state, mounted, getLessonProgress } = useGamification();

  const [selectedGradeId, setSelectedGradeId] = useState<GradeId>("6-primary");
  const [selectedTrimester, setSelectedTrimester] = useState<string>("الكل");
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<SixthGradeLesson | null>(
    null
  );

  const lessonsSectionRef = useRef<HTMLElement | null>(null);
  const lessonWorkspaceRef = useRef<HTMLElement | null>(null);

  const activeGradeOption = useMemo(
    () =>
      GRADE_SELECTOR_OPTIONS.find((g) => g.id === selectedGradeId) ??
      GRADE_SELECTOR_OPTIONS[0],
    [selectedGradeId]
  );

  const gradeLessons = activeGradeOption.lessons;

  // استخراج قائمة المواد المتوفرة في ملف JSON الخاص بالقسم المختار
  const gradeSubjects = useMemo(() => {
    const names: string[] = [];
    for (const lesson of gradeLessons) {
      if (!names.includes(lesson.subject)) {
        names.push(lesson.subject);
      }
    }
    return names;
  }, [gradeLessons]);

  const hasTrimesters = useMemo(
    () => gradeLessons.some((l) => Boolean(l.trimester)),
    [gradeLessons]
  );

  // تصفية الدروس حسب المادة المختارة والثلاثي
  const filteredLessons = useMemo(() => {
    if (!selectedSubject) return [];
    return gradeLessons.filter((lesson) => {
      if (lesson.subject !== selectedSubject) return false;
      if (hasTrimesters && selectedTrimester !== "الكل") {
        return lesson.trimester === selectedTrimester;
      }
      return true;
    });
  }, [gradeLessons, selectedSubject, hasTrimesters, selectedTrimester]);

  const activeSubjectConfig = useMemo(() => {
    if (!selectedSubject) return null;
    return getSubjectVisualConfig(selectedSubject, selectedGradeId);
  }, [selectedSubject, selectedGradeId]);

  const handleSelectGrade = (gradeId: GradeId) => {
    setSelectedGradeId(gradeId);
    setSelectedTrimester("الكل");
    setSelectedSubject(null);
    setSelectedLesson(null);
  };

  const handleSelectSubject = (subjectName: string) => {
    setSelectedSubject(subjectName);
    setSelectedTrimester("الكل");
    setSelectedLesson(null);
    setTimeout(() => {
      lessonsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const handleSelectLesson = (lesson: SixthGradeLesson) => {
    setSelectedLesson(lesson);
    setTimeout(() => {
      lessonWorkspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeGradeLabel={`${activeGradeOption.label} • ${
          hasTrimesters ? "جميع الثلاثيات" : "الثلاثي الثاني"
        }`}
      />

      <main className="flex-1">
        {/* قسم الترحيب الرئيسي + أزرار اختيار القسم */}
        <section className="border-b border-teal-100/80 bg-gradient-to-b from-white via-[#f3faf8] to-[#f4f7f6] px-4 py-7 sm:px-6 sm:py-9">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  <span>المنهاج الرسمي التونسي — جميع الثلاثيات</span>
                </div>

                <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
                  مرحباً بك مع{" "}
                  <span className="bg-gradient-to-l from-teal-600 to-emerald-600 bg-clip-text text-transparent">
                    معلّمك الذكي
                  </span>
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  اختر قسمك أولاً، ثم المادة والدرس لتظهر لك خلاصة القواعد ويبدأ
                  المعلم الذكي بشرحه وتدريبك عليه فوراً.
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

            {/* أزرار اختيار القسم الدراسي في الأعلى */}
            <div className="rounded-3xl border border-teal-100 bg-white p-4 shadow-xs sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-teal-600" />
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  اختر قسمك الدراسي أولاً:
                </h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {GRADE_SELECTOR_OPTIONS.map((option) => {
                  const isActive = selectedGradeId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectGrade(option.id)}
                      className={`relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 text-right transition-all ${
                        isActive
                          ? "border-transparent bg-slate-900 text-white shadow-md ring-2 ring-teal-500/30"
                          : "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-teal-300 hover:bg-white"
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 right-0 w-1.5 bg-gradient-to-b ${option.gradient}`}
                      />
                      <div className="pr-2">
                        <p className="text-base font-extrabold">{option.label}</p>
                        <p
                          className={`mt-0.5 text-xs ${
                            isActive ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {option.subLabel}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                          isActive
                            ? "bg-teal-500/20 text-teal-200"
                            : "bg-white text-slate-600 border border-slate-200"
                        }`}
                      >
                        {option.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* الخطوة 1: اختيار المادة */}
        <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                1. اختر المادة الدراسية — {activeGradeOption.label}
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                اضغط على إحدى المواد ({gradeSubjects.length} مواد) لعرض دروسها
                الخاصة
              </p>
            </div>
            {selectedSubject && (
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-extrabold text-teal-800">
                المادة المختارة: {selectedSubject}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {gradeSubjects.map((subjectName) => {
              const subj = getSubjectVisualConfig(subjectName, selectedGradeId);
              const subjLessons = gradeLessons.filter(
                (l) => l.subject === subjectName
              );
              const isSelected = selectedSubject === subjectName;
              const avgProgress =
                mounted && subjLessons.length > 0
                  ? Math.round(
                      subjLessons.reduce(
                        (sum, l) => sum + getLessonProgress(l.id),
                        0
                      ) / subjLessons.length
                    )
                  : 0;

              return (
                <button
                  key={`${selectedGradeId}-${subjectName}`}
                  type="button"
                  onClick={() => handleSelectSubject(subjectName)}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 text-right transition-all duration-150 ${
                    isSelected
                      ? "border-teal-500 bg-white ring-2 ring-teal-500/25 shadow-md -translate-y-0.5"
                      : "border-slate-200/90 bg-white hover:border-teal-300 hover:shadow-sm"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${subj.accentBg}`}
                      >
                        {subj.icon}
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${subj.softBg} ${subj.border} ${subj.text}`}
                      >
                        {subjLessons.length} دروس
                      </span>
                    </div>

                    <h3 className="mt-3 text-sm font-extrabold text-slate-900 sm:text-base">
                      {subjectName}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                      {subj.subtitle}
                    </p>
                    {subj.langNote && (
                      <span className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {subj.langNote}
                      </span>
                    )}
                  </div>

                  {/* شريط تقدم المادة */}
                  <div className="mt-3 w-full pt-2 border-t border-slate-100">
                    <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500">
                      <span>التقدّم</span>
                      <span className="text-teal-700">{avgProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${subj.accentBg} transition-all duration-300`}
                        style={{ width: `${avgProgress}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* الخطوة 2: دروس المادة المختارة فقط */}
        {selectedSubject && (
          <section
            ref={lessonsSectionRef}
            className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
          >
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${
                      activeSubjectConfig?.accentBg ?? "bg-teal-600"
                    }`}
                  >
                    {activeSubjectConfig?.icon}
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      2. دروس مادة {selectedSubject} ({activeGradeOption.label})
                    </h2>
                    <p className="text-xs text-slate-500">
                      اضغط على أي درس لعرض ملخصه وقواعده وبدء الشرح الذكي
                    </p>
                  </div>
                </div>
                <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                  {filteredLessons.length} دروس متوفرة
                </span>
              </div>

              {hasTrimesters && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {["الكل", "الثلاثي الأول", "الثلاثي الثاني", "الثلاثي الثالث"].map(
                    (trim) => {
                      const active = selectedTrimester === trim;
                      return (
                        <button
                          key={trim}
                          type="button"
                          onClick={() => {
                            setSelectedTrimester(trim);
                            setSelectedLesson(null);
                          }}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                            active
                              ? "bg-teal-600 text-white shadow-xs"
                              : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-white"
                          }`}
                        >
                          {trim}
                        </button>
                      );
                    }
                  )}
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {filteredLessons.map((lesson, idx) => {
                  const isActive = selectedLesson?.id === lesson.id;
                  const progress = mounted ? getLessonProgress(lesson.id) : 0;
                  const cleanTitle = lesson.title.replace(
                    /\s*—\s*الثلاثي\s*(الأول|الثاني|الثالث)$/,
                    ""
                  );
                  const lessonDir: "ltr" | "rtl" =
                    lesson.language_of_instruction === "fr" ||
                    lesson.language_of_instruction === "en"
                      ? "ltr"
                      : detectTextDirection(cleanTitle);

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
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-teal-700 shadow-xs">
                              {idx + 1}
                            </span>
                            {lesson.trimester && (
                              <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200/80">
                                {lesson.trimester}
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
                          dir={lessonDir}
                          className={`mt-2.5 text-sm font-extrabold leading-snug text-slate-900 ${
                            lessonDir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          <MathText content={cleanTitle} dir={lessonDir} inline />
                        </h3>
                        {lesson.title_ar && (
                          <p
                            dir="rtl"
                            className="mt-1 text-right text-[11px] font-semibold text-teal-800"
                          >
                            {lesson.title_ar}
                          </p>
                        )}
                        {lesson.title_fr && (
                          <p
                            dir="ltr"
                            className="mt-1 text-left text-[11px] font-semibold text-indigo-700"
                          >
                            {lesson.title_fr}
                          </p>
                        )}
                        <div
                          dir={lessonDir}
                          className={`mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 ${
                            lessonDir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          <MathText
                            content={lesson.key_rule || lesson.summary || ""}
                            dir={lessonDir}
                            inline
                          />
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
          </section>
        )}

        {/* الخطوة 3: بطاقة ملخص الدرس وقواعده + المعلم الذكي */}
        {selectedLesson && (
          <section
            ref={lessonWorkspaceRef}
            className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
          >
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              {/* بطاقة ملخص الدرس وقواعده */}
              <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-xl border px-3 py-1 text-xs font-extrabold ${
                      activeSubjectConfig?.softBg ?? "bg-teal-50"
                    } ${activeSubjectConfig?.border ?? "border-teal-200"} ${
                      activeSubjectConfig?.text ?? "text-teal-800"
                    }`}
                  >
                    {selectedLesson.subject}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {selectedLesson.trimester ?? "الثلاثي الثاني"} •{" "}
                    {activeGradeOption.label}
                    {selectedLesson.source ? ` • ${selectedLesson.source}` : ""}
                  </span>
                </div>

                <div>
                  {(() => {
                    const selectedDir: "ltr" | "rtl" =
                      selectedLesson.language_of_instruction === "fr" ||
                      selectedLesson.language_of_instruction === "en"
                        ? "ltr"
                        : detectTextDirection(selectedLesson.title);
                    return (
                      <>
                        <h2
                          dir={selectedDir}
                          className={`text-lg font-extrabold leading-snug text-slate-900 sm:text-xl ${
                            selectedDir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          <MathText
                            content={selectedLesson.title}
                            dir={selectedDir}
                            inline
                          />
                        </h2>
                        {selectedLesson.title_ar && (
                          <p
                            dir="rtl"
                            className="mt-1 text-right text-xs font-bold text-teal-800"
                          >
                            {selectedLesson.title_ar}
                          </p>
                        )}
                        {selectedLesson.title_fr && (
                          <p
                            dir="ltr"
                            className="mt-1 text-left text-xs font-bold text-indigo-700"
                          >
                            {selectedLesson.title_fr}
                          </p>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* شريط تقدم الدرس */}
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">تقدّمك في الدرس</span>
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

                {/* القاعدة الجوهرية */}
                <div className="rounded-2xl bg-teal-50/70 p-4 border border-teal-100">
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-teal-900">
                    <Lightbulb className="h-4 w-4 text-teal-600" />
                    القاعدة الجوهرية
                  </h3>
                  <MathText
                    content={selectedLesson.key_rule || selectedLesson.summary || ""}
                    dir={
                      selectedLesson.language_of_instruction === "fr" ||
                      selectedLesson.language_of_instruction === "en"
                        ? "ltr"
                        : "auto"
                    }
                    className="text-sm text-slate-700"
                  />
                </div>

                {/* المفاهيم الأساسية */}
                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    المفاهيم الأساسية
                  </h3>
                  <ul className="space-y-2">
                    {(selectedLesson.core_concepts ?? selectedLesson.rules ?? []).map((rule, i) => {
                      const ruleDir: "ltr" | "rtl" =
                        selectedLesson.language_of_instruction === "fr" ||
                        selectedLesson.language_of_instruction === "en"
                          ? "ltr"
                          : detectTextDirection(rule);
                      return (
                        <li
                          key={i}
                          dir={ruleDir}
                          className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700 sm:text-sm"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-bold text-white">
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <MathText content={rule} dir={ruleDir} inline />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* المثال / التطبيق */}
                {selectedLesson.example && (
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
                    <h3 className="mb-1.5 text-xs font-extrabold text-indigo-900">
                      مثال وتطبيق موجّه
                    </h3>
                    <MathText
                      content={selectedLesson.example}
                      dir={
                        selectedLesson.language_of_instruction === "fr" ||
                        selectedLesson.language_of_instruction === "en"
                          ? "ltr"
                          : "auto"
                      }
                      className="text-xs text-slate-700 sm:text-sm"
                    />
                  </div>
                )}

                {/* الشرح المبسّط بالعربية (حقل منفصل للدروس الفرنسية والإنجليزية) */}
                {selectedLesson.explanation_ar && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                    <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                      <Sparkles className="h-4 w-4 text-emerald-600" />
                      شرح مبسّط بالعربية
                    </h3>
                    <MathText
                      content={selectedLesson.explanation_ar}
                      dir="rtl"
                      className="text-xs text-emerald-950/90 sm:text-sm"
                    />
                  </div>
                )}

                {/* الأخطاء الشائعة */}
                {selectedLesson.common_mistakes && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      انتبه للأخطاء الشائعة
                    </h3>
                    <MathText
                      content={selectedLesson.common_mistakes}
                      dir="rtl"
                      className="text-xs text-amber-950/90 sm:text-sm"
                    />
                  </div>
                )}
              </div>

              {/* فضاء المعلم الذكي التفاعلي المربوط تلقائياً بالدرس والقسم */}
              <div className="lg:col-span-7 lg:sticky lg:top-24">
                <LessonTutorWidget
                  lesson={selectedLesson}
                  gradeId={selectedGradeId}
                />
              </div>
            </div>
          </section>
        )}

        {/* قسم التصفح الكامل لكل المستويات والثلاثيات */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Compass className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                تصفّح جميع الثلاثيات في صفحة مخصّصة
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
        رفيقي التونسي — جميع الثلاثيات (6 ابتدائي، 8 أساسي، 1 ثانوي) وفق البرنامج الرسمي التونسي
        • يعمل بتقنية Google Gemini
      </footer>
    </div>
  );
}
