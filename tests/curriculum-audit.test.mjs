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

test("phase 2 reference inventory covers 13 grades and 30 branch-levels, but is never importable as a verified curriculum", () => {
  const directory = "data/curriculum-reference";
  const files = fs.readdirSync(directory).filter(f => f.endsWith(".json") && f !== "comparison.json");
  assert.equal(files.length, 13);
  const all = new Map();
  let sections = 0, subjectCount = 0, withChapters = 0, withoutChapters = 0;
  const expected = new Set(DEFAULT_MANAGED_LEVELS.map(l => l.id));
  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(directory + "/" + file));
    assert.ok(expected.delete(doc.grade_id));
    assert.equal(doc.publication_ready, false);
    assert.equal(doc.verified_for_2026_2027, false);
    assert.equal(doc.official_full_coverage_verified, false);
    assert.equal(doc.documented_trimester, null);
    assert.equal(validateCurriculumJsonPayload(doc).valid, false);
    assert.equal(doc.attribution.license, "CC BY 4.0");
    assert.ok(doc.attribution.repository_url.includes("Israaelhouch"));
    if (doc.grade_id === "3-secondary" || doc.grade_id === "baccalaureate") assert.equal(doc.sections.length, 7);
    for (const section of doc.sections) {
      sections++;
      assert.ok(section.upstream_section_sources.length > 0);
      const codes = new Set();
      for (const subject of section.subjects) {
        subjectCount++;
        assert.ok(!codes.has(subject.subject_code)); codes.add(subject.subject_code);
        assert.equal(typeof subject.optional, "boolean");
        assert.ok(subject.language);
        assert.equal(subject.chapter_count, subject.chapters.length);
        if (subject.chapters.length) withChapters++; else {
          withoutChapters++;
          assert.equal(subject.status, "no_titles_in_source_not_evidence_of_absence");
        }
        for (const [i, chapter] of subject.chapters.entries()) {
          assert.ok(chapter.title.trim());
          assert.equal(chapter.source_order, i+1);
          assert.equal(chapter.reference_id, [section.class_key, subject.subject_code, chapter.source_order].join(":"));
          assert.ok(!all.has(chapter.reference_id));
          all.set(chapter.reference_id, chapter);
        }
      }
    }
  }
  assert.equal(expected.size, 0);
  assert.deepEqual([sections, subjectCount, withChapters, withoutChapters, all.size], [30,442,289,153,2892]);
});

test("phase 2 self-contained original lesson drafts retain reference titles, unset official terms, and remain isolated", () => {
  const docs = fs.readdirSync("data/curriculum-reference").filter(f => f.endsWith(".json") && f !== "comparison.json").map(f => JSON.parse(fs.readFileSync("data/curriculum-reference/"+f)));
  const refs = new Map(docs.flatMap(doc=>doc.sections.flatMap(section=>section.subjects.flatMap(subject=>subject.chapters.map(ch=>[ch.reference_id,{doc,section,subject,ch}])))));
  const draft = JSON.parse(fs.readFileSync("data/curriculum-drafts/lesson-drafts-v2.json"));
  assert.equal(draft.publication_ready, false);
  assert.equal(validateCurriculumJsonPayload(draft).valid, false);
  const gradeIds = new Set(), draftIds = new Set(), referenceIds = new Set();
  const branches = new Map(), suggestions = [];
  for (const l of draft.lessons) {
    const ref = refs.get(l.reference_id);
    assert.ok(ref);
    assert.equal(ref.doc.grade_id, l.grade_id);
    assert.equal(ref.section.class_key, l.class_key);
    assert.equal(ref.subject.subject_code, l.subject_code);
    assert.equal(ref.subject.language, l.teaching_language);
    assert.equal(ref.ch.title, l.title);
    assert.equal(ref.ch.source_order, l.source_order);
    assert.ok(!draftIds.has(l.draft_id)); draftIds.add(l.draft_id);
    assert.ok(!referenceIds.has(l.reference_id)); referenceIds.add(l.reference_id);
    assert.equal(l.publication_ready, false);
    assert.equal(l.content_verified, false);
    assert.equal(l.verified_for_2026_2027, false);
    assert.equal(l.documented_trimester, null);
    assert.ok(l.core_concepts.length > 0 && l.key_rule.trim() && l.worked_example.trim() && l.practice.question.trim() && l.practice.answer.trim());
    assert.ok(l.source_ids.every(id => draft.sources[id]?.url.startsWith("https://")));
    if (l.suggested_trimester !== null) {
      assert.ok([1,2,3].includes(l.suggested_trimester));
      assert.ok(draft.sources[l.suggested_trimester_source_id]?.role.includes("supplementary"));
      assert.ok(l.source_ids.includes(l.suggested_trimester_source_id));
      suggestions.push(l.draft_id);
    } else assert.equal(l.suggested_trimester_source_id, null);
    gradeIds.add(l.grade_id);
    if (!branches.has(l.grade_id)) branches.set(l.grade_id, new Set());
    branches.get(l.grade_id).add(l.section_code);
    assert.equal(GRADES.some(g => g.id === l.grade_id), false);
  }
  assert.deepEqual([...gradeIds].sort(), [...missing].sort());
  assert.deepEqual([draftIds.size, suggestions.length], [41,12]);
  for (const grade of ["3-secondary","baccalaureate"]) assert.equal(branches.get(grade).size, 7);
});

test("phase 2 comparison does not equate unmatched titles with missing lessons, and keeps fourth-primary live-only", () => {
  const audit = JSON.parse(fs.readFileSync("data/curriculum-reference/comparison.json"));
  assert.equal(audit.levels.length, 13);
  assert.equal(audit.live_read_only_observation.fourth_primary.active_version, "V3-26");
  assert.equal(audit.levels.find(l=>l.level_code==="4P").sections[0].comparison_status,"live_payload_not_compared");
  let exactMatches=0;
  for (const l of audit.levels) for (const sec of l.sections) {
    const compared=sec.comparison_status==="static_json_compared";
    for (const sub of sec.subjects) {
      assert.ok(sub.exact_title_matches.every(m=>m.platform_lesson_ids.length));
      assert.equal(sub.reference_titles_not_exactly_matched,compared?sub.reference_title_count-sub.exact_title_matches.length:null);
      if (!compared) assert.equal(sub.platform_lesson_count,null);
      exactMatches+=sub.exact_title_matches.length;
    }
  }
  assert.equal(exactMatches,50);
});

test("phase 2 classification mapping preserves the 12 original second-secondary IDs, terms and order", () => {
  const d=JSON.parse(fs.readFileSync("data/curriculum-drafts/sec2-classification-review.json"));
  const raw=JSON.parse(fs.readFileSync("data/منهاج_السنة_الثانية_ثانوي_تونس_منظم_للمنصة.json"));
  assert.equal(d.publication_ready,false);
  assert.equal(validateCurriculumJsonPayload(d).valid,false);
  assert.equal(d.mapping.length,12);
  assert.equal(new Set(d.mapping.map(l=>l.lesson_id)).size,12);
  assert.equal(new Set(d.mapping.map(l=>l.proposed_subject_id)).size,4);
  for (const m of d.mapping) {
    const current=raw.subjects.find(s=>s.subject_id===m.current_subject_id).trimesters[m.existing_trimester].find(l=>l.lesson_id===m.lesson_id);
    assert.equal(current.title,m.title);
    assert.equal(current.domain,m.current_domain);
    assert.equal(current.order,m.existing_order);
    assert.equal(m.status,"proposal_only_keep_runtime_id_and_url");
  }
});
