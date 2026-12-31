import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildReviewCatalog, renderReviewHtml } from "./curriculum-review.mjs";
import { applyStudentTrimesterReview } from "./apply-student-trimester-review.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public", "curriculum-review.html");
const runtimeOutput = path.join(root, "data", "curriculum-drafts", "student-runtime-curricula-v1.json");
const catalog = buildReviewCatalog();
if (!catalog.lessons.length) throw new Error("Curriculum draft preview is empty.");
const html = renderReviewHtml(catalog);
for (const required of ["مسودات المناهج للطلاب", "غير معتمدة", "لا تدخل في المنهج النشط أو المساعد الذكي"]) {
  if (!html.includes(required)) throw new Error(`Student draft page is missing required disclosure: ${required}`);
}
fs.writeFileSync(output, html, "utf8");
const levels = [...new Map(catalog.lessons.map((lesson) => [lesson.grade_id, {
  id: lesson.grade_id,
  level_id: lesson.level_id,
  level_name: lesson.level_name,
  level_order: lesson.level_order,
}])).values()];
const runtime = {
  schema_version: "student-runtime-v1",
  generated_at: "2026-12-31",
  publication_ready: false,
  official_full_coverage_verified: false,
  levels: levels.map((level) => {
    const lessons = catalog.lessons.filter((lesson) => lesson.grade_id === level.id);
    const subjectGroups = new Map();
    for (const lesson of lessons) {
      const key = `${lesson.section_code}:${lesson.subject_code}`;
      if (!subjectGroups.has(key)) subjectGroups.set(key, []);
      subjectGroups.get(key).push(lesson);
    }
    const sectionsPerSubject = new Map();
    for (const lesson of lessons) {
      if (!sectionsPerSubject.has(lesson.subject_code)) sectionsPerSubject.set(lesson.subject_code, new Set());
      sectionsPerSubject.get(lesson.subject_code).add(lesson.section_code);
    }
    const subjects = [...subjectGroups.entries()].map(([key, entries]) => {
      const [sectionCode, subjectCode] = key.split(":");
      const first = entries[0];
      const multiSection = sectionsPerSubject.get(subjectCode).size > 1;
      return {
        subject_id: multiSection ? `${first.subject_id}__${sectionCode.toLowerCase()}` : first.subject_id,
        subject_name: multiSection ? `${first.section_name} — ${first.subject_name}` : first.subject_name,
        lessons: entries.map((lesson) => ({
          lesson_id: lesson.lesson_id,
          title: lesson.title,
          core_concepts: lesson.core_concepts,
          key_rule: lesson.key_rule,
          worked_example: lesson.worked_example,
          practice: lesson.practice,
          teaching_language: lesson.teaching_language,
          source_id: lesson.reference_id,
          source_type: "reference_title_index_plus_original_student_draft",
          source_title: "عنوان مرجعي ومحتوى تعليمي أولي غير معتمد",
          source_url: lesson.reference_source.url,
          source_year: null,
          source_page: null,
          curriculum_status: "student_visible_draft",
          documented_trimester: null,
          trimester_status: "unverified",
          verified_for_2026_2027: false,
          content_verified: false,
          verification_note: "مسودة تعليمية ظاهرة للطلاب بناءً على عنوان مرجعي أو مصدر مساند؛ لم تُعتمد رسمياً، والثلاثي غير مثبت.",
        })),
      };
    });
    return {
      ...level,
      publication_ready: false,
      official_full_coverage_verified: false,
      trimesters: [{ trimester_number: 0, trimester_name: "غير مثبت", subjects }],
      documentation: {
        schema_version: "student-runtime-v1",
        audit_date: "2026-12-31",
        target_school_year: "2026-2027",
        status: "student_visible_drafts",
        publication_ready: false,
        official_full_coverage_verified: false,
        summary: `${lessons.length} مادة/درس أولي متاح للعرض ومساعدة التلميذ؛ لا يثبت اكتمال المنهج أو توزيع الثلاثيات.`,
      },
    };
  }),
};
const review = JSON.parse(fs.readFileSync(path.join(root, "data", "curriculum-drafts", "student-trimester-review-v1.json"), "utf8"));
const reviewedRuntime = applyStudentTrimesterReview(runtime, review);
const runtimeCount = reviewedRuntime.levels.reduce((count, level) => count + level.trimesters.reduce((total, term) => total + term.subjects.reduce((sum, subject) => sum + subject.lessons.length, 0), 0), 0);
if (runtimeCount !== catalog.lessons.length || runtime.levels.length !== levels.length) throw new Error("Generated student runtime catalog count mismatch.");
fs.writeFileSync(runtimeOutput, `${JSON.stringify(reviewedRuntime, null, 2)}\n`, "utf8");
console.log(`Generated public student preview and active runtime source: ${runtimeCount} lessons across ${levels.length} levels.`);
