import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildReviewCatalog, renderReviewHtml } from "./curriculum-review.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "public", "curriculum-review.html");
const catalog = buildReviewCatalog();
if (!catalog.lessons.length) throw new Error("Curriculum draft preview is empty.");
const html = renderReviewHtml(catalog);
for (const required of ["مسودات المناهج للطلاب", "غير معتمدة", "لا تدخل في المنهج النشط أو المساعد الذكي"]) {
  if (!html.includes(required)) throw new Error(`Student draft page is missing required disclosure: ${required}`);
}
fs.writeFileSync(output, html, "utf8");
console.log(`Generated public student draft preview: ${catalog.lessons.length} lessons across ${new Set(catalog.lessons.map((lesson) => lesson.grade_id)).size} levels.`);
