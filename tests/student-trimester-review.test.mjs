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

test("secondary round reconciles all seven sections at both levels", () => {
  const audit = JSON.parse(fs.readFileSync(new URL("../data/curriculum-drafts/existing-trimester-audit-2026-12-31.json", import.meta.url), "utf8"));
  const round = audit.secondary_round3;
  const special = {management:"eco",review_eco:"eco",review_algo:"info",review_sti:"info",technology:"tech",biology:"sport",review_sportspec:"sport",geography:"sport",history:"sport",islamic:"let"};
  const sections = ["eco","info","let","math","scexp","sport","tech"];
  assert.equal(round.total,1863);
  assert.equal(round.before,204);
  assert.equal(round.added,142);
  assert.equal(round.after,346);
  assert.equal(round.pending,1517);
  let n = 0, assigned = 0;
  for (const level of ["3-secondary","baccalaureate"]) {
    assert.deepEqual(Object.keys(round.by_branch[level]).sort(), sections.slice().sort());
    for (const section of sections) {
      const group = round.by_branch[level][section];
      const records = entries.filter(r => r.level.id === level && (r.subject.subject_id.split("__")[1] || special[r.subject.subject_id]) === section);
      assert.equal(group.total, records.length);
      assert.equal(group.after, records.filter(r=>r.term.trimester_number>0).length);
      assert.equal(group.pending, records.filter(r=>r.term.trimester_number===0).length);
      assert.equal(group.after, group.before + group.added);
      assert.ok(group.added>0, "No new reviewed records for "+level+" "+section);
      for (const [subject, stats] of Object.entries(group.by_subject)) {
        const sr=records.filter(r=>r.subject.subject_id===subject);
        assert.equal(stats.total,sr.length);
        assert.equal(stats.assigned,sr.filter(r=>r.term.trimester_number>0).length);
        assert.equal(stats.pending,sr.filter(r=>r.term.trimester_number===0).length);
      }
      n+=group.total; assigned+=group.after;
    }
  }
  assert.equal(n,round.total);
  assert.equal(assigned,round.after);
});

import { getDraftTrackOptions, getDraftTrackSubjects } from "../src/data/draftSecondaryTracks.ts";
test("all secondary curriculum subjects and lessons are reachable by exactly one track", () => {
  const expected = { "3-secondary": 0, baccalaureate: 0 };
  for (const level of runtime.levels.filter(l => Object.hasOwn(expected, l.id))) {
    const subjects = [...new Map(level.trimesters.flatMap(term => term.subjects).map(s => [s.subject_id, { id: s.subject_id }])).values()];
    const options = getDraftTrackOptions(level.id, subjects);
    assert.equal(options.length, 7);
    const shown = options.flatMap(track => getDraftTrackSubjects(level.id, subjects, track.id).map(s => s.id));
    assert.equal(shown.length, subjects.length);
    assert.equal(new Set(shown).size, subjects.length);
    assert.deepEqual(new Set(shown), new Set(subjects.map(s => s.id)));
    if (level.id === "baccalaureate") {
      const sports = getDraftTrackSubjects(level.id, subjects, "sport").map(s => s.id);
      for (const id of ["geography", "history", "biology", "review_sportspec"]) assert.ok(sports.includes(id));
      assert.ok(getDraftTrackSubjects(level.id, subjects, "let").some(s => s.id === "islamic"));
    }
  }
});
