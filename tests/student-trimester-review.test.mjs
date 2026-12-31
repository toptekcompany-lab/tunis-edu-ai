import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { applyStudentTrimesterReview } from "../scripts/apply-student-trimester-review.mjs";
const runtime = JSON.parse(fs.readFileSync(new URL("../data/curriculum-drafts/student-runtime-curricula-v1.json", import.meta.url), "utf8"));
const review = JSON.parse(fs.readFileSync(new URL("../data/curriculum-drafts/student-trimester-review-v1.json", import.meta.url), "utf8"));
const entries = runtime.levels.flatMap(level => level.trimesters.flatMap(term => term.subjects.flatMap(subject => subject.lessons.map(lesson => ({level, term, subject, lesson})))));
test("source-supported placement does not change IDs, duplicate lessons, or certify drafts", () => {
  assert.equal(entries.length, 2483);
  assert.equal(new Set(entries.map(({lesson}) => lesson.lesson_id)).size, entries.length);
  let count = 0;
  for (const {level,term,subject,lesson} of entries) {
    const record = review.assignments[lesson.lesson_id];
    assert.equal(lesson.trimester,term.trimester_number);
    assert.equal(lesson.verified_for_2026_2027,false);
    assert.equal(lesson.content_verified,false);
    if (!record) { assert.equal(term.trimester_number,0); continue; }
    count++;
    assert.equal(record.level_id,level.id);
    assert.equal(record.subject_id,subject.subject_id);
    assert.equal(record.title,lesson.title);
    assert.equal(term.trimester_number,record.trimesters[0]);
    assert.deepEqual(lesson.trimester_reference.trimesters,record.trimesters);
    assert.deepEqual(lesson.trimester_reference.sources.map(ref => ref.id),record.sources);
    for (const ref of lesson.trimester_reference.sources) assert.equal(ref.url,review.sources[ref.id].url);
  }
  assert.equal(count,Object.keys(review.assignments).length);
  assert.deepEqual(applyStudentTrimesterReview(runtime,review),runtime);
});
test("reject stale assignment identities without mutating runtime", () => {
  const edited = structuredClone(review);
  const id = Object.keys(edited.assignments)[0];
  edited.assignments[id].title += "!";
  assert.throws(() => applyStudentTrimesterReview(runtime,edited),/Review identity changed/);
  assert.deepEqual(applyStudentTrimesterReview(runtime,review),runtime);
});

test("round two audit reconciles all remaining lessons without hiding them", () => {
  const audit = JSON.parse(fs.readFileSync(new URL("../data/curriculum-drafts/existing-trimester-audit-2026-12-31.json", import.meta.url), "utf8"));
  const pending = entries.filter(({term}) => term.trimester_number === 0);
  assert.equal(audit.drafts.before, 389);
  assert.equal(audit.drafts.after, Object.keys(review.assignments).length);
  assert.equal(audit.drafts.pending, pending.length);
  assert.equal(audit.drafts.after + audit.drafts.pending, entries.length);
  assert.deepEqual(new Set(audit.drafts.unresolved.map(l => l.lesson_id)), new Set(pending.map(({lesson}) => lesson.lesson_id)));
  assert.equal(Object.keys(audit.existing).length, 5);
  assert.equal(audit.official_current_year_verified, false);
});
