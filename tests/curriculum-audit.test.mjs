import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { GRADES, RAW_CORRIGE_CURRICULA, applyPublicConfigToGrades, getLessonVerificationBadge } from "../src/data/curriculum.ts";
import { DEFAULT_MANAGED_LEVELS, DEFAULT_MANAGED_BRANCHES, validateCurriculumJsonPayload, withActiveCurriculumAvailability } from "../src/lib/adminDefaults.ts";

const allLessons = (grade) => grade.subjects.flatMap((s) => s.trimesters.flatMap((t) => t.lessons));
const sample = () => structuredClone(RAW_CORRIGE_CURRICULA["6-primary"]);
const missing = ["1-primary", "2-primary", "3-primary", "5-primary", "7-basic", "9-basic", "3-secondary", "baccalaureate"];

test("preserve baseline lesson counts, unique IDs, languages, trimester assignment and validation", () => {
  assert.deepEqual(GRADES.map((g) => allLessons(g).length), [128, 184, 149, 120]);
  const ids = GRADES.flatMap((g) => allLessons(g).map((l) => l.lesson_id));
  assert.equal(new Set(ids).size, ids.length);
  for (const raw of Object.values(RAW_CORRIGE_CURRICULA)) {
    assert.equal(validateCurriculumJsonPayload(raw).valid, true);
    for (const trim of raw.trimesters) for (const subject of trim.subjects) for (const lesson of subject.lessons) {
      assert.equal(lesson.trimester, trim.trimester_number);
      assert.ok(lesson.teaching_language);
    }
  }
});

test("second-secondary reference is never marked officially verified without evidence", () => {
  const lessons = allLessons(GRADES.find((g) => g.id === "2-secondary"));
  for (const lesson of lessons) {
    assert.equal(lesson.verified_for_2026_2027, false);
    assert.equal(lesson.content_verified, false);
    assert.equal(lesson.source_year, null);
    assert.equal(lesson.documented_trimester, null);
    assert.equal(lesson.trimester_status, "proposed");
    assert.notEqual(getLessonVerificationBadge(lesson).label, "موثّق 2026-2027");
    assert.equal(lesson.lessonStatus, "ready_to_author");
  }
});

test("reject duplicate trimesters, duplicate subjects, misplaced and empty lessons; preserve empty draft creation", () => {
  let raw = sample(); raw.trimesters.push(structuredClone(raw.trimesters[0]));
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); raw.trimesters[0].subjects.push({ ...raw.trimesters[0].subjects[0], lessons: [] });
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); raw.trimesters[0].subjects[0].lessons[0].trimester = 2;
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); raw.trimesters[0].subjects[0].lessons[0].title = " ";
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); raw.trimesters[0].subjects[0].lessons[0] = null;
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); raw.trimesters[0].subjects[0] = null;
  assert.equal(validateCurriculumJsonPayload(raw).valid, false);
  raw = sample(); for (const t of raw.trimesters) t.subjects = [];
  assert.deepEqual([validateCurriculumJsonPayload(raw).valid, validateCurriculumJsonPayload(raw).lessonCount], [true, 0]);
});

test("active curriculum availability flags reflect valid data, without enabling levels or mutating config", () => {
  const payload = { ...sample(), level_id: "4eme_primaire", level_name: "الرابعة ابتدائي" };
  const config = { subscription: {}, educational: { levels: DEFAULT_MANAGED_LEVELS, branches: DEFAULT_MANAGED_BRANCHES, hidden_subjects: {} }, active_curricula: [{ level_id: payload.level_id, version_label: "test", payload }] };
  const fixed = withActiveCurriculumAvailability(config);
  const initial = config.educational.levels.find((l) => l.id === "4-primary");
  const result = fixed.educational.levels.find((l) => l.id === "4-primary");
  assert.equal(initial.hasCurriculumData, false);
  assert.equal(result.hasCurriculumData, true);
  assert.equal(result.enabled, initial.enabled);
  const empty = { ...payload, trimesters: payload.trimesters.map((t) => ({ ...t, subjects: [] })) };
  const rejected = withActiveCurriculumAvailability({ ...config, active_curricula: [{ level_id: payload.level_id, payload: empty }] });
  assert.equal(rejected.educational.levels.find((l) => l.id === "4-primary").hasCurriculumData, false);
});

test("eight draft inventories remain non-importable, sourced, inactive; all 7 branches represented", () => {
  const ids = new Set(); let topics = 0;
  const grades = applyPublicConfigToGrades({ educational: { levels: DEFAULT_MANAGED_LEVELS } });
  for (const slug of missing) {
    const draft = JSON.parse(fs.readFileSync(`data/curriculum-drafts/${slug}.json`, "utf8"));
    const managed = DEFAULT_MANAGED_LEVELS.find((l) => l.id === slug);
    assert.equal(draft.level_id, managed.levelId);
    assert.equal(managed.enabled, false);
    assert.equal(managed.hasCurriculumData, false);
    assert.equal(grades.some((g) => g.id === slug), false);
    assert.equal(draft.publication_ready, false);
    assert.equal(draft.official_full_coverage_verified, false);
    assert.equal(validateCurriculumJsonPayload(draft).valid, false);
    if (draft.tracks.length) {
      assert.equal(draft.tracks.length, 7);
      assert.equal(new Set(draft.tracks.map((t) => t.branch_id)).size, 7);
      assert.deepEqual([...draft.tracks.map((t) => t.branch_id)].sort(), [...managed.branchIds].sort());
      for (const t of draft.tracks) {
        const subjects = [...t.required_subjects, ...t.optional_subjects].map((s) => s.subject_id);
        assert.equal(new Set(subjects).size, subjects.length);
        assert.ok(t.source_ids.every((id) => draft.sources[id]));
      }
    }
    for (const topic of draft.annual_topic_candidates) {
      assert.ok(draft.sources[topic.source_id]?.url.startsWith("https://"));
      assert.equal(topic.documented_trimester, null);
      assert.ok(topic.core_concepts.length > 0 && topic.key_rule.trim());
      assert.equal(topic.content_verified, false);
      assert.equal(topic.verified_for_2026_2027, false);
      assert.equal(ids.has(topic.candidate_id), false);
      ids.add(topic.candidate_id); topics++;
    }
  }
  assert.equal(topics, 26);
});
