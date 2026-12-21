"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileJson,
  GitBranch,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import type { CorrigeCurriculumData, CorrigeLessonNode } from "@/data/curriculum";
import { getSec2AuditNotesForAdminOnly } from "@/data/curriculum2Sec";
import type {
  AdminApiCaller,
  AdminOverviewResponse,
} from "@/components/admin/AdminClientTypes";
import type {
  CurriculumPublishStatus,
  CurriculumVersionRecord,
  ManagedBranchItem,
  ManagedLevelItem,
  SchoolCycle,
} from "@/lib/adminTypes";

interface EducationalSettingsTabProps {
  overview: AdminOverviewResponse;
  apiCall: AdminApiCaller;
  onRefresh: () => Promise<void>;
  onNotice: (type: "success" | "error", msg: string) => void;
}

const STATUS_BADGES: Record<
  CurriculumPublishStatus,
  { label: string; cls: string }
> = {
  draft: { label: "مسودة", cls: "bg-slate-100 text-slate-700" },
  in_review: { label: "قيد المراجعة", cls: "bg-amber-100 text-amber-800" },
  approved: { label: "معتمد", cls: "bg-emerald-100 text-emerald-800" },
  archived: { label: "مؤرشف", cls: "bg-slate-200 text-slate-600" },
};

export default function EducationalSettingsTab({
  overview,
  apiCall,
  onRefresh,
  onNotice,
}: EducationalSettingsTabProps) {
  const [levels, setLevels] = useState<ManagedLevelItem[]>(
    overview.educationalSettings.levels
  );
  const [branches, setBranches] = useState<ManagedBranchItem[]>(
    overview.educationalSettings.branches
  );
  const [hiddenSubjects, setHiddenSubjects] = useState<
    Record<string, string[]>
  >(overview.educationalSettings.hidden_subjects ?? {});
  const [savingStructure, setSavingStructure] = useState(false);

  // إضافة مستوى أو شعبة جديدة
  const [newLevelName, setNewLevelName] = useState("");
  const [newLevelSlug, setNewLevelSlug] = useState("");
  const [newLevelCycle, setNewLevelCycle] = useState<SchoolCycle>("secondary");
  const [newBranchName, setNewBranchName] = useState("");

  // استيراد JSON
  const [importLevelId, setImportLevelId] = useState("6eme_primaire");
  const [importVersionLabel, setImportVersionLabel] = useState("");
  const [importChangeNote, setImportChangeNote] = useState("");
  const [importStatus, setImportStatus] = useState<"draft" | "in_review">(
    "draft"
  );
  const [importJsonText, setImportJsonText] = useState("");
  const [importFileName, setImportFileName] = useState("");
  const [importing, setImporting] = useState(false);

  // تحرير نسخة ودروسها
  const [editingVersionId, setEditingVersionId] = useState<string>(
    overview.curriculumVersions[0]?.id ?? ""
  );
  const [editorPayload, setEditorPayload] =
    useState<CorrigeCurriculumData | null>(
      overview.curriculumVersions[0]?.payload ?? null
    );
  const [selectedTrimNum, setSelectedTrimNum] = useState<1 | 2 | 3>(1);
  const [selectedSubId, setSelectedSubId] = useState<string>("");
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [savingPayload, setSavingPayload] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const selectedVersion: CurriculumVersionRecord | undefined = useMemo(
    () =>
      overview.curriculumVersions.find((v) => v.id === editingVersionId) ??
      overview.curriculumVersions[0],
    [overview.curriculumVersions, editingVersionId]
  );

  const selectVersionForEditing = (v: CurriculumVersionRecord) => {
    setEditingVersionId(v.id);
    setEditorPayload(JSON.parse(JSON.stringify(v.payload)) as CorrigeCurriculumData);
    setSelectedTrimNum(1);
    const firstSub = v.payload.trimesters[0]?.subjects[0];
    setSelectedSubId(firstSub?.subject_id ?? "");
    setSelectedLessonId(firstSub?.lessons[0]?.lesson_id ?? "");
  };

  const activeEditorPayload = editorPayload ?? selectedVersion?.payload ?? null;
  const currentTrimNode = activeEditorPayload?.trimesters.find(
    (t) => t.trimester_number === selectedTrimNum
  );
  const currentSubNode =
    currentTrimNode?.subjects.find((s) => s.subject_id === selectedSubId) ??
    currentTrimNode?.subjects[0];
  const currentLessonNode: CorrigeLessonNode | undefined =
    currentSubNode?.lessons.find((l) => l.lesson_id === selectedLessonId) ??
    currentSubNode?.lessons[0];

  const updateCurrentLessonField = (
    updater: (lesson: CorrigeLessonNode) => CorrigeLessonNode
  ) => {
    if (!activeEditorPayload || !currentTrimNode || !currentSubNode || !currentLessonNode) {
      return;
    }
    const nextPayload = JSON.parse(
      JSON.stringify(activeEditorPayload)
    ) as CorrigeCurriculumData;
    const t = nextPayload.trimesters.find(
      (x) => x.trimester_number === currentTrimNode.trimester_number
    );
    const s = t?.subjects.find((x) => x.subject_id === currentSubNode.subject_id);
    if (!s) return;
    s.lessons = s.lessons.map((l) =>
      l.lesson_id === currentLessonNode.lesson_id ? updater(l) : l
    );
    setEditorPayload(nextPayload);
  };

  const handleSaveStructure = async () => {
    setSavingStructure(true);
    try {
      await apiCall("/api/admin/educational", {
        method: "POST",
        body: {
          action: "save_structure",
          levels,
          branches,
          hidden_subjects: hiddenSubjects,
        },
      });
      onNotice("success", "تم حفظ المستويات والشعب والمواد المخفية بنجاح.");
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر حفظ الهيكلة التربوية"
      );
    } finally {
      setSavingStructure(false);
    }
  };

  const handleAddLevel = () => {
    if (!newLevelName.trim() || !newLevelSlug.trim()) return;
    const slug = newLevelSlug.trim().toLowerCase().replace(/\s+/g, "-");
    const levelId = slug.replace(/-/g, "_");
    if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(slug)) {
      onNotice("error", "استعمل الحروف اللاتينية والأرقام والشرطة في معرّف المستوى.");
      return;
    }
    if (levels.some((l) => l.id === slug || l.levelId === levelId)) {
      onNotice("error", "معرّف المستوى موجود مسبقاً.");
      return;
    }
    setLevels((prev) => [
      ...prev,
      {
        id: slug,
        levelId,
        name: newLevelName.trim(),
        shortLabel: newLevelName.trim().slice(0, 14),
        cycle: newLevelCycle,
        order: Math.max(0, ...prev.map((l) => l.order)) + 1,
        enabled: false,
        hasCurriculumData: false,
        badge: "مضاف حديثاً",
        description: `منهج ${newLevelName.trim()}`,
      },
    ]);
    setNewLevelName("");
    setNewLevelSlug("");
    setImportLevelId(levelId);
    onNotice("success", "أُضيف المستوى إلى القائمة. احفظ الهيكلة ثم ارفع المنهج وفعّل المستوى بعد المراجعة.");
  };

  const handleAddBranch = () => {
    if (!newBranchName.trim()) return;
    const id = `branch_${Date.now().toString().slice(-4)}`;
    setBranches((prev) => [
      ...prev,
      {
        id,
        name: newBranchName.trim(),
        applicableLevelIds: ["2eme_secondaire", "3eme_secondaire", "4eme_bac"],
        enabled: true,
      },
    ]);
    setNewBranchName("");
  };

  const toggleSubjectHidden = (levelId: string, subjectId: string) => {
    setHiddenSubjects((prev) => {
      const current = new Set(prev[levelId] ?? []);
      if (current.has(subjectId)) current.delete(subjectId);
      else current.add(subjectId);
      return { ...prev, [levelId]: Array.from(current) };
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const text = await file.text();
      const parsed = JSON.parse(text.replace(/^\uFEFF/, "")) as Partial<CorrigeCurriculumData> | null;
      if (!parsed || typeof parsed.level_id !== "string" || !Array.isArray(parsed.trimesters)) {
        throw new Error("يجب أن يتضمن الملف level_id وقائمة trimesters.");
      }
      const match = levels.find((l) => l.levelId === parsed.level_id);
      if (!match) {
        throw new Error("معرّف المستوى في الملف غير موجود في الهيكلة التربوية.");
      }
      setImportLevelId(match.levelId);
      setImportFileName(file.name);
      setImportJsonText(text.replace(/^\uFEFF/, ""));
    } catch (err) {
      setImportFileName("");
      setImportJsonText("");
      onNotice("error", err instanceof Error ? err.message : "تعذر قراءة ملف JSON.");
    }
  };

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJsonText.trim()) return;
    setImporting(true);
    try {
      const res = await apiCall<{
        ok: boolean;
        lessonCount: number;
        subjectCount: number;
        version: CurriculumVersionRecord;
      }>("/api/admin/educational", {
        method: "POST",
        body: {
          action: "import_json",
          level_id: importLevelId,
          version_label: importVersionLabel || undefined,
          change_note: importChangeNote || undefined,
          status: importStatus,
          raw_json: importJsonText,
        },
      });
      onNotice(
        "success",
        `تم التحقق واستيراد المنهج بنجاح (${res.lessonCount} درساً، ${res.subjectCount} مادة) بحالة ${importStatus}.`
      );
      setImportJsonText("");
      setImportFileName("");
      setImportVersionLabel("");
      setImportChangeNote("");
      await onRefresh();
      if (res.version) selectVersionForEditing(res.version);
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "فشل التحقق أو استيراد JSON"
      );
    } finally {
      setImporting(false);
    }
  };

  const handleCreateDraftFromBaseline = async (levelId: string) => {
    setActionBusyId(`draft:${levelId}`);
    try {
      const res = await apiCall<{ version: CurriculumVersionRecord }>(
        "/api/admin/educational",
        {
          method: "POST",
          body: {
            action: "create_draft_from_baseline",
            level_id: levelId,
          },
        }
      );
      onNotice("success", `تم إنشاء مسودة تحرير جديدة لـ ${levelId}.`);
      await onRefresh();
      if (res.version) selectVersionForEditing(res.version);
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر إنشاء مسودة"
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveEditedPayload = async () => {
    if (!selectedVersion || !activeEditorPayload) return;
    setSavingPayload(true);
    try {
      const res = await apiCall<{
        version: CurriculumVersionRecord;
        forked?: boolean;
      }>("/api/admin/educational", {
        method: "POST",
        body: {
          action: "save_version_payload",
          version_id: selectedVersion.id,
          raw_json: activeEditorPayload,
        },
      });
      onNotice(
        "success",
        res.forked
          ? "تم حفظ التعديلات كمسودة جديدة مع الاحتفاظ بالنسخة المعتمدة للرجوع إليها."
          : "تم حفظ تعديلات المسودة في قاعدة البيانات بنجاح."
      );
      await onRefresh();
      if (res.version) selectVersionForEditing(res.version);
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر حفظ تعديلات الدرس"
      );
    } finally {
      setSavingPayload(false);
    }
  };

  const handleTransitionVersion = async (
    versionId: string,
    status: CurriculumPublishStatus,
    activate = true
  ) => {
    setActionBusyId(versionId);
    try {
      await apiCall("/api/admin/educational", {
        method: "POST",
        body: {
          action: "transition_version",
          version_id: versionId,
          status,
          activate,
        },
      });
      onNotice("success", `تم تحديث حالة النسخة إلى "${STATUS_BADGES[status].label}".`);
      await onRefresh();
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "تعذر تغيير حالة النسخة"
      );
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. إدارة المستويات (1 ابتدائي إلى البكالوريا) والشعب */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              المستويات الدراسية التونسية (من الأولى ابتدائي إلى البكالوريا)
            </h2>
            <p className="text-xs text-slate-500">
              تفعيل/إخفاء المستويات وتعديل التسميات دون المساس بملفات JSON
              الأصلية
            </p>
          </div>
          <a
            href="#curriculum-json-import"
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
          >
            <Upload className="h-4 w-4" /> رفع ملف JSON للمنهج
          </a>
          <button
            type="button"
            disabled={savingStructure}
            onClick={handleSaveStructure}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingStructure ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            حفظ الهيكلة التربوية
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {levels.map((lvl) => (
            <div
              key={lvl.id}
              className={`rounded-2xl border p-3.5 transition ${
                lvl.enabled
                  ? "border-teal-200 bg-teal-50/30"
                  : "border-slate-200 bg-slate-50/70 opacity-80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={lvl.name}
                    onChange={(e) =>
                      setLevels((prev) =>
                        prev.map((x) =>
                          x.id === lvl.id ? { ...x, name: e.target.value } : x
                        )
                      )
                    }
                    className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-extrabold text-slate-900 focus:border-teal-300 focus:bg-white focus:outline-none"
                  />
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500" dir="ltr">
                    {lvl.levelId} • {lvl.cycle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setLevels((prev) =>
                      prev.map((x) =>
                        x.id === lvl.id ? { ...x, enabled: !x.enabled } : x
                      )
                    )
                  }
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold ${
                    lvl.enabled
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {lvl.enabled ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> مفعّل
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> مخفي
                    </>
                  )}
                </button>
              </div>

              <input
                type="text"
                value={lvl.badge}
                onChange={(e) =>
                  setLevels((prev) =>
                    prev.map((x) =>
                      x.id === lvl.id ? { ...x, badge: e.target.value } : x
                    )
                  )
                }
                placeholder="الشارة التوضيحية"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
              />
              <a
                href="#curriculum-json-import"
                onClick={() => setImportLevelId(lvl.levelId)}
                className="mt-2 inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-bold text-teal-800"
              >
                <Upload className="h-4 w-4" /> رفع JSON لهذا المستوى
              </a>
            </div>
          ))}
        </div>

        {/* إضافة مستوى جديد */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
          <input
            type="text"
            value={newLevelName}
            onChange={(e) => setNewLevelName(e.target.value)}
            placeholder="اسم مستوى جديد (مثال: التحضيري)"
            className="min-w-[180px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          />
          <input
            type="text"
            dir="ltr"
            value={newLevelSlug}
            onChange={(e) => setNewLevelSlug(e.target.value)}
            placeholder="slug (e.g. prep-class)"
            className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
          />
          <select
            value={newLevelCycle}
            onChange={(e) => setNewLevelCycle(e.target.value as SchoolCycle)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
          >
            <option value="primary">ابتدائي</option>
            <option value="preparatory">إعدادي</option>
            <option value="secondary">ثانوي</option>
          </select>
          <button
            type="button"
            onClick={handleAddLevel}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
          >
            <Plus className="h-3.5 w-3.5" /> إضافة مستوى
          </button>
        </div>

        {/* الشعب الثانوية والمواد المخفية */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-extrabold text-slate-900">
                الشعب الثانوية (الثانية والثالثة والبكالوريا)
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {branches.map((br) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() =>
                    setBranches((prev) =>
                      prev.map((x) =>
                        x.id === br.id ? { ...x, enabled: !x.enabled } : x
                      )
                    )
                  }
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    br.enabled
                      ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                      : "border-slate-200 bg-white text-slate-400 line-through"
                  }`}
                >
                  {br.name}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="اسم شعبة جديدة..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddBranch}
                className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                إضافة شعبة
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="mb-2 text-xs font-extrabold text-slate-900">
              إظهار / إخفاء المواد في المناهج الحالية
            </h3>
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {overview.baselineCurricula.map((cur) => {
                const seenSubs = new Map<string, string>();
                cur.payload.trimesters.forEach((t) =>
                  t.subjects.forEach((s) => seenSubs.set(s.subject_id, s.subject_name))
                );
                const hiddenSet = new Set(hiddenSubjects[cur.level_id] ?? []);
                return (
                  <div key={cur.level_id}>
                    <p className="mb-1 text-[11px] font-bold text-slate-600">
                      {cur.level_name}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(seenSubs.entries()).map(([sid, sname]) => {
                        const isHidden = hiddenSet.has(sid);
                        return (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => toggleSubjectHidden(cur.level_id, sid)}
                            className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                              isHidden
                                ? "border-rose-200 bg-rose-50 text-rose-700 line-through"
                                : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {sname}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. ملاحظات التدقيق الداخلي للسنة الثانية ثانوي (للمراجعة الإدارية فقط) */}
      <div className="rounded-3xl border border-amber-200/80 bg-amber-50/50 p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-amber-950">
              ملاحظات المراجعة الداخلية — منهاج السنة الثانية ثانوي (لا تظهر للتلاميذ)
            </h2>
            <p className="text-xs text-amber-900/80">
              مستخرجة من audit_notes داخل ملف منهاج_السنة_الثانية_ثانوي_تونس_منظم_للمنصة.json للمراجعة التربوية قبل تحرير الدروس.
            </p>
          </div>
          <span className="rounded-full border border-amber-300 bg-white px-3 py-1 text-[11px] font-extrabold text-amber-900">
            {getSec2AuditNotesForAdminOnly().length} ملاحظات تدقيق
          </span>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {getSec2AuditNotesForAdminOnly().map((note) => (
            <div
              key={note.id}
              className="rounded-2xl border border-amber-200/70 bg-white p-3.5 text-xs"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-900">{note.topic}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    note.severity === "warning"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {note.severity}
                </span>
              </div>
              <p className="leading-relaxed text-slate-600">{note.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. استيراد ملفات JSON والتحقق منها دون لمس data/*.json */}
      <form
        id="curriculum-json-import"
        onSubmit={handleImportJson}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-teal-600" />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                استيراد ملفات JSON للمناهج (التحقق قبل الاعتماد)
              </h2>
              <p className="text-xs text-slate-500">
                يُحفظ في Supabase curriculum_versions (مسودة أو قيد المراجعة)
                ولا يكتب فوق ملفات الخادم
              </p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-800 hover:bg-teal-100">
            <Upload className="h-3.5 w-3.5" />
            <span>اختيار ملف JSON</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {importFileName && (
          <p className="mb-3 break-all text-xs font-semibold text-teal-800" dir="ltr">{importFileName}</p>
        )}
        <p className="mb-3 text-xs text-slate-600">
          احفظ الهيكلة أولاً إن أضفت مستوى جديداً. اختر ملفاً يحتوي على معرّف المستوى المطابق، ثم احفظه كمسودة قبل الاعتماد والتفعيل.
        </p>
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            aria-label="المستوى الدراسي"
            value={importLevelId}
            onChange={(e) => setImportLevelId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
          >
            {levels.map((l) => (
              <option key={l.levelId} value={l.levelId}>
                {l.name} ({l.levelId})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={importVersionLabel}
            onChange={(e) => setImportVersionLabel(e.target.value)}
            placeholder="اسم النسخة (مثال: 2026-v2)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={importChangeNote}
            onChange={(e) => setImportChangeNote(e.target.value)}
            placeholder="ملاحظة المراجعة..."
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <select
            value={importStatus}
            onChange={(e) =>
              setImportStatus(
                e.target.value === "in_review" ? "in_review" : "draft"
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
          >
            <option value="draft">حفظ كمسودة (Draft)</option>
            <option value="in_review">إرسال للمراجعة (In Review)</option>
          </select>
        </div>

        <textarea
          dir="ltr"
          rows={5}
          value={importJsonText}
          onChange={(e) => setImportJsonText(e.target.value)}
          placeholder='{"platform": "Rafiqi Smart", "level_id": "6eme_primaire", "level_name": "...", "trimesters": [...]}'
          className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-950 p-3 text-left font-mono text-[11px] text-teal-200 focus:border-teal-500 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {overview.baselineCurricula.map((b) => (
              <button
                key={b.level_id}
                type="button"
                disabled={actionBusyId === `draft:${b.level_id}`}
                onClick={() => handleCreateDraftFromBaseline(b.level_id)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-teal-300 hover:bg-white"
              >
                + مسودة من {b.level_name}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={importing || !importJsonText.trim()}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            فحص سلامة JSON وحفظه
          </button>
        </div>
      </form>

      {/* 3. إصدارات المناهج، الاعتماد، والرجوع إلى الإصدار السابق */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            إصدارات المناهج، حالات النشر، والنسخ الاحتياطية (Rollback)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500">
                <th className="py-2 pl-3">المستوى</th>
                <th className="py-2 px-3">النسخة</th>
                <th className="py-2 px-3">الدروس</th>
                <th className="py-2 px-3">الحالة</th>
                <th className="py-2 pr-3">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.curriculumVersions.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-xs text-slate-500"
                  >
                    تعمل المنصة حالياً على ملفات JSON الموثقة الأصلية. أنشئ
                    مسودة أعلاه لبدء التعديل مع حفظ نسخة احتياطية.
                  </td>
                </tr>
              ) : (
                overview.curriculumVersions.map((ver) => {
                  const badge = STATUS_BADGES[ver.status] ?? STATUS_BADGES.draft;
                  return (
                    <tr key={ver.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pl-3 font-bold text-slate-900">
                        {ver.level_id}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                        {ver.version_label}
                        {ver.is_active && (
                          <span className="mr-2 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-sans font-bold text-white">
                            نشطة الآن
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]" dir="ltr">
                        {ver.lesson_count}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => selectVersionForEditing(ver)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-teal-400"
                          >
                            تحرير الدروس
                          </button>
                          {ver.status === "draft" && (
                            <button
                              type="button"
                              disabled={actionBusyId === ver.id}
                              onClick={() =>
                                handleTransitionVersion(ver.id, "in_review", false)
                              }
                              className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-200"
                            >
                              للمراجعة
                            </button>
                          )}
                          {!ver.is_active && ver.status !== "archived" && (
                            <button
                              type="button"
                              disabled={actionBusyId === ver.id}
                              onClick={() =>
                                handleTransitionVersion(ver.id, "approved", true)
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              اعتماد وتفعيل
                            </button>
                          )}
                          {!ver.is_active && ver.status === "approved" && (
                            <button
                              type="button"
                              disabled={actionBusyId === ver.id}
                              onClick={() =>
                                handleTransitionVersion(ver.id, "approved", true)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                            >
                              <RotateCcw className="h-3 w-3" /> رجوع لهذه النسخة
                            </button>
                          )}
                          {!ver.is_active && ver.status !== "archived" && (
                            <button
                              type="button"
                              disabled={actionBusyId === ver.id}
                              onClick={() =>
                                handleTransitionVersion(ver.id, "archived", false)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100"
                            >
                              <Archive className="h-3 w-3" /> أرشفة
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. محرر الدروس والثلاثيات والمراجع وحقول التوثيق */}
      {selectedVersion && activeEditorPayload && (
        <div className="rounded-3xl border border-teal-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-teal-600" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  محرر الدروس والتوثيق: {selectedVersion.version_label}
                </h3>
                <p className="text-[11px] text-slate-500">
                  عدّل عنوان الدرس، القاعدة الجوهرية، الثلاثي، أو المرجع وحقول
                  التوثيق
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={savingPayload}
              onClick={handleSaveEditedPayload}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {savingPayload ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              حفظ تعديلات النسخة
            </button>
          </div>

          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <select
              value={selectedTrimNum}
              onChange={(e) => {
                const n = Number(e.target.value) as 1 | 2 | 3;
                setSelectedTrimNum(n);
                const trim = activeEditorPayload.trimesters.find(
                  (t) => t.trimester_number === n
                );
                const sub = trim?.subjects[0];
                setSelectedSubId(sub?.subject_id ?? "");
                setSelectedLessonId(sub?.lessons[0]?.lesson_id ?? "");
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
            >
              {activeEditorPayload.trimesters.map((t) => (
                <option key={t.trimester_number} value={t.trimester_number}>
                  {t.trimester_name} ({t.trimester_number})
                </option>
              ))}
            </select>

            <select
              value={currentSubNode?.subject_id ?? ""}
              onChange={(e) => {
                setSelectedSubId(e.target.value);
                const sub = currentTrimNode?.subjects.find(
                  (s) => s.subject_id === e.target.value
                );
                setSelectedLessonId(sub?.lessons[0]?.lesson_id ?? "");
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
            >
              {(currentTrimNode?.subjects ?? []).map((s) => (
                <option key={s.subject_id} value={s.subject_id}>
                  {s.subject_name} ({s.lessons.length})
                </option>
              ))}
            </select>

            <select
              value={currentLessonNode?.lesson_id ?? ""}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
            >
              {(currentSubNode?.lessons ?? []).map((l) => (
                <option key={l.lesson_id} value={l.lesson_id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>

          {currentLessonNode && (
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  عنوان الدرس
                </label>
                <input
                  type="text"
                  value={currentLessonNode.title}
                  onChange={(e) =>
                    updateCurrentLessonField((l) => ({
                      ...l,
                      title: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  المرجع / المصدر التوثيقي (source_title)
                </label>
                <input
                  type="text"
                  value={currentLessonNode.source_title}
                  onChange={(e) =>
                    updateCurrentLessonField((l) => ({
                      ...l,
                      source_title: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  القاعدة الجوهرية (key_rule)
                </label>
                <textarea
                  rows={2}
                  value={currentLessonNode.key_rule}
                  onChange={(e) =>
                    updateCurrentLessonField((l) => ({
                      ...l,
                      key_rule: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  رابط المصدر (source_url)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={currentLessonNode.source_url ?? ""}
                  onChange={(e) =>
                    updateCurrentLessonField((l) => ({
                      ...l,
                      source_url: e.target.value || null,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  ملاحظة التحقق التوثيقي (verification_note)
                </label>
                <input
                  type="text"
                  value={currentLessonNode.verification_note}
                  onChange={(e) =>
                    updateCurrentLessonField((l) => ({
                      ...l,
                      verification_note: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-4 md:col-span-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={currentLessonNode.verified_for_2026_2027}
                    onChange={(e) =>
                      updateCurrentLessonField((l) => ({
                        ...l,
                        verified_for_2026_2027: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-600"
                  />
                  موثّق 2026-2027
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={currentLessonNode.content_verified}
                    onChange={(e) =>
                      updateCurrentLessonField((l) => ({
                        ...l,
                        content_verified: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-teal-600"
                  />
                  محتوى مُراجع تربوياً
                </label>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
