import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { GRADES, RAW_CORRIGE_CURRICULA, applyPublicConfigToGrades, getLessonVerificationBadge, matchesLessonTrimester, toTutorLessonPayload } from "../src/data/curriculum.ts";
import { DEFAULT_MANAGED_LEVELS, DEFAULT_MANAGED_BRANCHES, validateCurriculumJsonPayload, withActiveCurriculumAvailability } from "../src/lib/adminDefaults.ts";

const allLessons = (grade) => grade.subjects.flatMap((s) => s.trimesters.flatMap((t) => t.lessons));
const sample = () => structuredClone(RAW_CORRIGE_CURRICULA["6-primary"]);
const missing = ["1-primary", "2-primary", "3-primary", "5-primary", "7-basic", "9-basic", "3-secondary", "baccalaureate"];
const assertPreviewOverrideIgnored = (config, gradeId) => {
  const expected = allLessons(GRADES.find((grade) => grade.id === gradeId));
  const actual = allLessons(applyPublicConfigToGrades(config).find((grade) => grade.id === gradeId));
  assert.deepEqual(actual, expected);
};

test("all thirteen school years are available, draft lessons have evidence-only terms, and IDs remain unique", () => {
  assert.deepEqual(GRADES.map((g) => g.id), ["1-primary","2-primary","3-primary","4-primary","5-primary","6-primary","7-basic","8-basic","9-basic","1-secondary","2-secondary","3-secondary","baccalaureate"]);
  const expectedDraftCounts = {"1-primary":79,"2-primary":104,"3-primary":82,"5-primary":137,"7-basic":101,"9-basic":117,"3-secondary":994,baccalaureate:869};
  assert.equal(Object.values(expectedDraftCounts).reduce((sum,count)=>sum+count,0),2483);
  const review = JSON.parse(fs.readFileSync("data/curriculum-drafts/student-trimester-review-v1.json", "utf8"));
  let assigned = 0;
  for (const [gradeId,count] of Object.entries(expectedDraftCounts)) {
    const lessons = allLessons(GRADES.find((g) => g.id === gradeId));
    assert.equal(lessons.length,count);
    for (const lesson of lessons) {
      const record = review.assignments[lesson.lesson_id];
      assert.equal(lesson.verified_for_2026_2027, false);
      assert.equal(lesson.content_verified, false);
      if (record) {
        assigned++;
        assert.equal(lesson.trimesterNumber, record.trimesters[0]);
        assert.deepEqual(lesson.trimester_reference.trimesters, record.trimesters);
        assert.equal(lesson.trimester_status, "source_supported_proposed");
        for (const term of [1,2,3]) assert.equal(matchesLessonTrimester(lesson, `t${term}`), record.trimesters.includes(term));
      } else {
        assert.equal(lesson.trimesterId, "unassigned");
        assert.equal(lesson.trimester, "غير مثبت");
      }
    }
    assert.ok(lessons.every((lesson) => lesson.worked_example && lesson.practice?.question && lesson.practice?.answer));
    const payload=toTutorLessonPayload(lessons[0]);
    assert.equal(payload.example,lessons[0].worked_example);
    assert.deepEqual(payload.practice,lessons[0].practice);
  }
  assert.equal(assigned, Object.keys(review.assignments).length);
  assert.deepEqual(GRADES.filter((g) => expectedDraftCounts[g.id]).map((g) => g.id), Object.keys(expectedDraftCounts));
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

test("active curriculum availability flags keep enabled status and avoid mutating config", () => {
  const payload = { ...sample(), level_id: "4eme_primaire", level_name: "الرابعة ابتدائي" };
  const config = { subscription: {}, educational: { levels: DEFAULT_MANAGED_LEVELS, branches: DEFAULT_MANAGED_BRANCHES, hidden_subjects: {} }, active_curricula: [{ level_id: payload.level_id, version_label: "test", payload }] };
  const fixed = withActiveCurriculumAvailability(config);
  const initial = config.educational.levels.find((l) => l.id === "4-primary");
  const result = fixed.educational.levels.find((l) => l.id === "4-primary");
  assert.equal(initial.hasCurriculumData, true);
  assert.equal(result.hasCurriculumData, true);
  assert.equal(result.enabled, initial.enabled);
  const empty = { ...payload, trimesters: payload.trimesters.map((t) => ({ ...t, subjects: [] })) };
  const rejected = withActiveCurriculumAvailability({ ...config, active_curricula: [{ level_id: payload.level_id, payload: empty }] });
  assert.equal(rejected.educational.levels.find((l) => l.id === "4-primary").hasCurriculumData, true);
});

test("eight draft inventories remain guarded from DB import but are active in the built-in student catalog", () => {
  const ids = new Set(); let topics = 0;
  const grades = applyPublicConfigToGrades({ educational: { levels: DEFAULT_MANAGED_LEVELS } });
  for (const slug of missing) {
    const draft = JSON.parse(fs.readFileSync(`data/curriculum-drafts/${slug}.json`, "utf8"));
    const managed = DEFAULT_MANAGED_LEVELS.find((l) => l.id === slug);
    assert.equal(draft.level_id, managed.levelId);
    assert.equal(managed.enabled, true);
    assert.equal(managed.hasCurriculumData, true);
    assert.equal(grades.some((g) => g.id === slug), true);
    assert.ok(allLessons(grades.find((g) => g.id === slug)).length > 0);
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
    assert.equal(GRADES.some(g => g.id === l.grade_id), true);
    assert.ok(allLessons(GRADES.find(g => g.id === l.grade_id)).some(lesson => lesson.lesson_id === l.draft_id));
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

test("phase 3 expands all 58 second-primary math references without overwriting five original drafts", async () => {
  const {buildReviewCatalog}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase4:false});
  assert.equal(c.lessons.length,94);
  assert.equal(new Set(c.lessons.map(l=>l.lesson_id)).size,94);
  assert.equal(new Set(c.lessons.map(l=>l.reference_id)).size,94);
  assert.equal(new Set(c.lessons.map(l=>l.grade_id)).size,8);
  const second=c.lessons.filter(l=>l.grade_id==="2-primary");
  assert.equal(second.length,58);
  assert.equal(second.filter(l=>l.lesson_id.startsWith("draft-v3:")).length,53);
  assert.equal(second.filter(l=>l.lesson_id.startsWith("draft-v2:")).length,5);
  assert.deepEqual([1,2,3,4,5,6].map(p=>second.filter(l=>l.historical_period===p).length),[10,10,10,11,9,8]);
  assert.equal(c.consolidation_stations.length,6);
  assert.deepEqual(c.consolidation_stations.map(s=>s.guide_period),[1,2,3,4,5,6]);
  assert.ok(second.every(l=>l.historical_source.url.includes("cnp.com.tn")&&l.historical_source.pages.length>0));
  assert.ok(c.lessons.every(l=>l.documented_trimester===null && !l.verified_for_2026_2027 && !l.content_verified && !l.publication_ready));
  assert.equal(second.filter(l=>l.suggested_trimester!==null).length,5);
  assert.equal(c.lessons.filter(l=>l.suggested_trimester!==null).length,12);
  assert.ok(second.find(l=>l.reference_id.endsWith(":43")).key_rule.includes("مائة"));
  const ref=JSON.parse(fs.readFileSync("data/curriculum-reference/2-primary.json"));
  const math=ref.sections[0].subjects.find(s=>s.subject_code==="MATH");
  assert.deepEqual(second.map(l=>l.reference_id),math.chapters.map(c=>c.reference_id));
});

test("phase 3 tests the actual runtime grade builder and tutor payload only for sourced trimester suggestions",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const catalog=buildReviewCatalog({includePhase4:false}), results=buildPreviewPayloads(catalog);
  assert.deepEqual(results.map(r=>r.grade_id),["1-primary","2-primary","3-primary"]);
  const expected=catalog.lessons.filter(l=>l.suggested_trimester!==null);
  const actual=results.flatMap(r=>r.tutorLessons);
  assert.equal(actual.length,12);
  for(const t of actual){
    const l=expected.find(l=>l.lesson_id===t.lesson_id);
    assert.ok(l);
    assert.equal(t.payload.lesson_id,l.lesson_id);
    assert.equal(t.payload.title,l.title);
    assert.equal(t.payload.language_of_instruction,l.teaching_language);
    assert.equal(t.payload.key_rule,l.key_rule);
    assert.deepEqual(t.payload.core_concepts,l.core_concepts);
    assert.equal(t.payload.trimester,["الثلاثي الأول","الثلاثي الثاني","الثلاثي الثالث"][l.suggested_trimester-1]);
    assert.notEqual(t.badge,"موثّق 2026-2027");
  }
  assert.ok(results.every(r=>!validateCurriculumJsonPayload(r.raw).valid));
});

test("phase 3 preview marker blocks DB overrides while built-in student drafts stay available",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const {isCurriculumReviewPreview}=await import("../src/lib/curriculumPreviewGuard.ts");
  const preview=buildPreviewPayloads(buildReviewCatalog({includePhase4:false}))[1].raw;
  assert.ok(isCurriculumReviewPreview(preview));
  assert.match(validateCurriculumJsonPayload(preview).error,/معاينة/);
  const withoutMarker=structuredClone(preview); delete withoutMarker.preview_only; delete withoutMarker.documentation;
  assert.ok(isCurriculumReviewPreview(withoutMarker));
  assert.equal(validateCurriculumJsonPayload(withoutMarker).valid,false);
  const legacy=sample();
  assert.equal(isCurriculumReviewPreview(legacy),false);
  assert.equal(validateCurriculumJsonPayload(legacy).valid,true);
  const marked=structuredClone(legacy); marked.documentation={...marked.documentation,status:"preview_only"};
  assert.equal(validateCurriculumJsonPayload(marked).valid,false);
  const config={educational:{levels:DEFAULT_MANAGED_LEVELS.map(l=>l.id==="2-primary"?{...l,enabled:true}:l),branches:DEFAULT_MANAGED_BRANCHES,hidden_subjects:{}},active_curricula:[{level_id:preview.level_id,payload:preview}]};
  const result=applyPublicConfigToGrades(config);
  assert.equal(allLessons(result.find(g=>g.id==="2-primary")).length,104);
  assert.ok(result.find(g=>g.id==="2-primary").subjects.flatMap(s=>s.trimesters.flatMap(t=>t.lessons)).some(l=>l.lesson_id==="draft-v5:2eme-primaire:ARAB:1"));
  assert.equal(withActiveCurriculumAvailability(config).educational.levels.find(l=>l.id==="2-primary").hasCurriculumData,true);
  // A preview for an existing level must similarly not replace its 128 lessons.
  const tampered={...preview,level_id:"6eme_primaire"};
  const original=applyPublicConfigToGrades({active_curricula:[{level_id:"6eme_primaire",payload:tampered}]});
  assert.equal(allLessons(original.find(g=>g.id==="6-primary")).length,128);
});

test("phase 3 offline renderer includes all lessons, exercises and evidence and escapes arbitrary lesson text",async()=>{
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase4:false});
  const html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,94);
  assert.equal((html.match(/class="station"/g)||[]).length,6);
  assert.ok(html.includes("الثلاثي غير مثبت"));
  assert.ok(html.includes("فترة الدليل التاريخي"));
  assert.ok(html.includes("إظهار الإصلاح"));
  assert.ok(!html.includes("api/chat")&&!html.includes("fetch("));
  const tampered=structuredClone(c);
  tampered.lessons.find(l=>l.suggested_trimester===null).title='<img src=x onerror="alert(1)">';
  const escaped=renderReviewHtml(tampered);
  assert.ok(!escaped.includes('<img src=x'));
  assert.ok(escaped.includes('&lt;img src=x onerror='));
});

test("phase 3 executes the browser filter script against local DOM doubles",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const catalog=buildReviewCatalog({includePhase4:false});
  const html=renderReviewHtml(catalog);
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const cards=catalog.lessons.map(l=>({
    textContent:l.title+" "+l.key_rule+" "+l.worked_example+" "+l.practice.question,
    dataset:{grade:l.grade_id,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none")},hidden:false
  }));
  const ids=new Map(["search","grade","subject","branch","evidence","period","term","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(script,{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("grade","2-primary");assert.equal(shown(),58);
  select("period","4");assert.equal(shown(),11);
  select("search","المضلعات");assert.equal(shown(),1);
  select("search","not-a-real-title-2026");assert.equal(shown(),0);assert.equal(ids.get("empty").hidden,false);
  select("search","");select("period","");select("grade","baccalaureate");
  assert.equal(shown(),7); assert.equal(ids.get("stations").hidden,true);
});

test("phase 4 adds 173 indexed drafts and 12 distinct historical topics while preserving the complete phase 3 catalog",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase5:false}), old=buildReviewCatalog({includePhase4:false});
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/primary-expansion-v4.json"));
  assert.equal(doc.lessons.length,173);
  assert.equal(doc.historical_topics.length,12);
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  assert.equal(c.lessons.length,279);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v4:")),old.lessons);
  for(const field of ["lesson_id","reference_id"]) assert.equal(new Set(c.lessons.map(l=>l[field])).size,279);
  for(const g of ["1-primary","3-primary","5-primary"]){
    const ref=JSON.parse(fs.readFileSync("data/curriculum-reference/"+g+".json"));
    for(const sub of ref.sections[0].subjects.filter(s=>["ARAB","MATH","EVEIL"].includes(s.subject_code))){
      const indexed=c.lessons.filter(l=>l.grade_id===g&&l.subject_code===sub.subject_code&&!l.historical_plan);
      assert.deepEqual(indexed.map(l=>l.reference_id),sub.chapters.map(l=>l.reference_id));
      assert.deepEqual(indexed.map(l=>l.title),sub.chapters.map(l=>l.title));
    }
  }
  const historical=c.lessons.filter(l=>l.historical_plan);
  assert.equal(historical.length,12);
  assert.ok(historical.every(l=>l.grade_id==="1-primary" && l.subject_code==="EVEIL" && l.reference_source.role==="historical_reduced_program_mirrored_third_party" && l.reference_id.includes(":historical:")));
  assert.equal(historical.filter(l=>l.historical_plan.conflict&&l.historical_plan.trimester===null).length,2);
  assert.ok(c.lessons.every(l=>l.documented_trimester===null&&!l.publication_ready&&!l.content_verified&&!l.verified_for_2026_2027));
  assert.ok(c.lessons.filter(l=>l.lesson_id.startsWith("draft-v4:")).every(l=>l.suggested_trimester===null));
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(old));
});

test("phase 4 reserved IDs are rejected even without preview marker",async()=>{
  const {isCurriculumReviewPreview}=await import("../src/lib/curriculumPreviewGuard.ts");
  const raw=sample();
  delete raw.documentation;
  raw.trimesters[0].subjects[0].lessons[0].lesson_id="draft-v4:1ere-primaire:EVEIL:historical:1";
  assert.ok(isCurriculumReviewPreview(raw));
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  const config={active_curricula:[{level_id:raw.level_id,payload:raw}]};
  assertPreviewOverrideIgnored(config,"6-primary");
});

test("phase 4 offline subject filter distinguishes historical evidence and independent reading exercises",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const catalog=buildReviewCatalog({includePhase5:false}), html=renderReviewHtml(catalog);
  assert.equal((html.match(/class="lesson"/g)||[]).length,279);
  assert.equal((html.match(/نشاط قراءة أو لغة أصلي مستقل/g)||[]).length,36);
  assert.equal((html.match(/توزيع تاريخي متعارض/g)||[]).length,2);
  assert.equal((html.match(/توزيع تاريخي مخفف – نسخة Classi.tn/g)||[]).length,12);
  const cards=catalog.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none")},hidden:false}));
  const ids=new Map(["search","grade","subject","branch","evidence","period","term","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("grade","1-primary");select("subject","EVEIL");assert.equal(shown(),12);
  select("grade","3-primary");assert.equal(shown(),8);
  select("grade","5-primary");assert.equal(shown(),4);
  select("subject","ARAB");assert.equal(shown(),38);
  select("subject","MATH");assert.equal(shown(),37);
  select("grade","2-primary");assert.equal(shown(),58);
  select("subject","EVEIL");assert.equal(ids.get("stations").hidden,true);
});

test("phase 5 completes all licensed index titles for six targeted levels without modifying previous drafts",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase6:false}), old=buildReviewCatalog({includePhase5:false});
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/expansion-v5.json"));
  assert.equal(doc.lessons.length,230);
  assert.equal(doc.supplementary_topics.length,62);
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  assert.equal(c.lessons.length,571);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v5:")),old.lessons);
  for(const f of ["lesson_id","reference_id"]) assert.equal(new Set(c.lessons.map(l=>l[f])).size,571);
  const coverage={"1-primary":52,"2-primary":66,"3-primary":55,"5-primary":110,"7-basic":92,"9-basic":108};
  for(const [g,total] of Object.entries(coverage)){
    const ref=JSON.parse(fs.readFileSync("data/curriculum-reference/"+g+".json"));
    let count=0;
    for(const subject of ref.sections[0].subjects){
      const entries=c.lessons.filter(l=>l.grade_id===g&&l.subject_code===subject.subject_code&&!l.historical_plan&&!l.supplementary_evidence);
      assert.deepEqual(entries.map(l=>l.reference_id),subject.chapters.map(l=>l.reference_id));
      assert.deepEqual(entries.map(l=>l.title),subject.chapters.map(l=>l.title));
      count+=entries.length;
    }
    assert.equal(count,total);
  }
  assert.ok(c.lessons.every(l=>l.documented_trimester===null&&!l.publication_ready&&!l.content_verified&&!l.verified_for_2026_2027));
  assert.ok(c.lessons.filter(l=>l.lesson_id.startsWith("draft-v5:")).every(l=>l.suggested_trimester===null));
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(old));
});

test("phase 5 independent evidence and classification flags remain separate from title-index evidence",async()=>{
  const {buildReviewCatalog}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase6:false});
  const extra=c.lessons.filter(l=>l.supplementary_evidence);
  assert.equal(extra.length,62);
  assert.equal(extra.filter(l=>l.supplementary_evidence.gap_status==="subject_absent_from_index").length,6);
  assert.equal(extra.filter(l=>l.supplementary_evidence.gap_status==="topic_not_in_partial_index").length,1);
  assert.equal(extra.filter(l=>l.supplementary_evidence.gap_status==="no_index_titles").length,55);
  assert.ok(extra.every(l=>l.reference_id.includes(":supplement-v5:")&&l.reference_source.role!=="title_index_only"));
  const fr3=extra.filter(l=>l.grade_id==="3-primary"&&l.subject_code==="FRAN");
  assert.equal(fr3.length,8);
  assert.ok(fr3.every(l=>l.reference_source.url.includes("cnp.com.tn")&&l.teaching_language==="fr"));
  assert.ok(extra.filter(l=>l.grade_id==="5-primary"&&l.subject_code==="ANGL").every(l=>l.reference_source.url.includes("clicksschool.com")&&l.additional_sources.some(s=>s.url.includes("cnp.com.tn"))&&l.teaching_language==="en"));
  const info=c.lessons.filter(l=>l.subject_code==="INFO"&&l.lesson_id.startsWith("draft-v5:"));
  assert.equal(info.length,9);assert.ok(info.every(l=>l.teaching_language==="ar"&&l.classification_note));
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=extra[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});

test("phase 5 filters 571 offline cards by subject, grade, source evidence and no network requests",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase6:false}), html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,571);
  assert.equal((html.match(/class="station"/g)||[]).length,6);
  assert.equal((html.match(/data-evidence="supplement"/g)||[]).length,62);
  assert.ok(html.includes("Curriculum de français")&&html.includes("clicksschool.com")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index"},hidden:false}));
  const ids=new Map(["search","grade","subject","branch","evidence","period","term","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("evidence","supplement");assert.equal(shown(),62);
  select("grade","5-primary");select("subject","ANGL");assert.equal(shown(),6);
  select("evidence","index");assert.equal(shown(),0);
  select("subject","");select("grade","7-basic");assert.equal(shown(),92);
  select("grade","9-basic");assert.equal(shown(),108);
  select("grade","2-primary");select("subject","MATH");assert.equal(shown(),58);
  select("period","4");assert.equal(shown(),11);
});

test("phase 6 maps new activities only to exact indexed titles, preserving all 571 previous entries and all seven branches",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const current=buildReviewCatalog({includePhase7:false}),old=buildReviewCatalog({includePhase6:false});
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/secondary-expansion-v6.json","utf8"));
  assert.equal(Object.keys(doc.modules).length,243);
  assert.equal(doc.lessons.length,792);assert.equal(doc.supplementary_topics.length,46);
  assert.equal(current.lessons.length,1409);assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  assert.deepEqual(current.lessons.filter(l=>!l.lesson_id.startsWith("draft-v6:")),old.lessons);
  assert.deepEqual(buildPreviewPayloads(current),buildPreviewPayloads(old));
  for(const field of ["lesson_id","reference_id"]) assert.equal(new Set(current.lessons.map(l=>l[field])).size,1409);
  const targets=["MATH","PHYS","SVT","BIO","GEST","TECHNO","PHILO","FRAN","ARAB","ANGL"];
  let indexed=0,total=0;
  for(const grade of ["3-secondary","baccalaureate"]){
    const d=JSON.parse(fs.readFileSync("data/curriculum-reference/"+grade+".json"));
    assert.equal(d.sections.length,7);
    for(const section of d.sections){
      const entries=current.lessons.filter(l=>l.class_key===section.class_key&&!l.supplementary_evidence);
      assert.ok(entries.length>1);
      for(const subject of section.subjects){
        total+=subject.chapters.length;
        const items=entries.filter(l=>l.subject_code===subject.subject_code);
        indexed+=items.length;
        if(targets.includes(subject.subject_code)) assert.deepEqual(items.map(l=>[l.reference_id,l.title,l.source_order]),subject.chapters.map(l=>[l.reference_id,l.title,l.source_order]));
      }
    }
  }
  assert.equal(total,1475);assert.equal(indexed,806);
  assert.ok(current.lessons.filter(l=>l.lesson_id.startsWith("draft-v6:")).every(l=>l.shared_activity_id&&l.suggested_trimester===null&&l.documented_trimester===null&&!l.content_verified&&!l.publication_ready&&!l.verified_for_2026_2027));
});

test("phase 6 keeps evidence of empty specialized subjects separate and flags French language proposals",async()=>{
  const {buildReviewCatalog}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase7:false}),extras=c.lessons.filter(l=>l.reference_id.includes(":supplement-v6:"));
  assert.equal(extras.length,46);
  assert.ok(extras.every(l=>l.supplementary_evidence.gap_status==="no_index_titles"&&l.reference_source.role==="supplementary_tunisian_course_index"));
  for(const g of ["3-secondary","baccalaureate"]) for(const sub of ["ALGO","STI","ECO"]) assert.ok(extras.some(l=>l.grade_id===g&&l.subject_code===sub));
  const corrected=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v6:")&&["ECO","GEST"].includes(l.subject_code));
  assert.ok(corrected.length>13&&corrected.every(l=>l.reference_language==="ar"&&l.teaching_language==="fr"&&l.classification_note&&(l.additional_sources.length||l.supplementary_evidence)));
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=extras[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});

test("phase 6 preview filters all 14 paths by branch, grade, subject and independent evidence",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase7:false}),html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,1409);
  assert.equal((html.match(/data-evidence="supplement"/g)||[]).length,108);
  assert.ok(html.includes("algorithmefacile.tn")&&html.includes("gobac.tn")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,branch:l.section_code,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index"},hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("grade","baccalaureate");select("branch","INFO");
  assert.equal(shown(),69);assert.equal(ids.get("stations").hidden,true);
  select("subject","STI");select("evidence","supplement");assert.equal(shown(),8);
  select("branch","MATH");assert.equal(shown(),0);assert.equal(ids.get("empty").hidden,false);
  select("branch","");select("subject","");select("evidence","");select("grade","2-primary");assert.equal(shown(),93);
});

test("phase 7 covers every remaining indexed title for third secondary and all seven Bac branches without touching earlier entries",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase8:false}),before=buildReviewCatalog({includePhase7:false});
  const d=JSON.parse(fs.readFileSync("data/curriculum-drafts/humanities-languages-v7.json","utf8"));
  assert.equal(Object.keys(d.modules).length,160);assert.equal(d.lessons.length,669);
  assert.equal(validateCurriculumJsonPayload(d).valid,false);
  assert.equal(c.lessons.length,2078);
  const added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v7:"));
  assert.equal(added.length,669);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v7:")),before.lessons);
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(before));
  for(const field of ["lesson_id","reference_id"]) assert.equal(new Set(c.lessons.map(l=>l[field])).size,2078);
  for(const [grade,total] of [["3-secondary",836],["baccalaureate",639]]){
    const ref=JSON.parse(fs.readFileSync("data/curriculum-reference/"+grade+".json","utf8"));
    let n=0;
    for(const sec of ref.sections) for(const s of sec.subjects){
      const entries=c.lessons.filter(l=>l.class_key===sec.class_key&&l.subject_code===s.subject_code&&!l.supplementary_evidence);
      assert.deepEqual(entries.map(l=>[l.reference_id,l.title,l.source_order]),s.chapters.map(ch=>[ch.reference_id,ch.title,ch.source_order]));
      n+=entries.length;
    }
    assert.equal(n,total);
  }
  assert.ok(added.every(l=>l.shared_activity_id&&!l.publication_ready&&!l.content_verified&&!l.verified_for_2026_2027&&l.suggested_trimester===null&&l.documented_trimester===null&&l.teaching_language===l.reference_language));
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=added[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});
test("phase 7 preserves optional language status, exact original titles and unresolved Bac geography rotation",async()=>{
  const {buildReviewCatalog}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase8:false}),added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v7:"));
  const opts=added.filter(l=>l.applicability_status==="optional_language_review");
  assert.equal(opts.length,480);
  assert.deepEqual([...new Set(opts.map(l=>l.teaching_language))].sort(),["de","es","it","ru","zh"]);
  const hs=added.filter(l=>l.subject_code==="HISTGEO");
  assert.equal(hs.length,52);assert.equal(hs.filter(l=>l.proposed_subdiscipline==="history").length,32);assert.equal(hs.filter(l=>l.proposed_subdiscipline==="geography").length,20);
  assert.ok(hs.filter(l=>l.proposed_subdiscipline==="geography").every(l=>l.current_geography_applicability==="review_required_notice_full_text_unavailable"&&l.additional_sources.some(s=>s.role==="official_notice_listed_full_text_unavailable")));
  const r=hs.filter(l=>l.rotation_status==="unresolved_2026_2027");
  assert.equal(r.length,4);assert.deepEqual([...new Set(r.map(l=>l.title))].sort(),["الاتحاد الأوروبي: تكتل اقتصادي","الولايات المتحدة الأمريكية"].sort());
  assert.ok(r.every(l=>l.additional_sources.some(s=>s.role==="supplementary_historical_rotation_notice")&&!l.verified_for_2026_2027));
});
test("phase 7 preview localizes language labels and filters option and history/geography review without network calls",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase8:false}),html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,2078);
  assert.equal((html.match(/data-evidence="supplement"/g)||[]).length,108);
  for(const label of ["Schlüsselbegriffe","Conceptos clave","Concetti chiave","Основные понятия","核心概念"])assert.ok(html.includes(label));
  assert.ok(html.includes("education.gov.tn/?m=202607&amp;paged=3")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,branch:l.section_code,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index",applicability:l.rotation_status?"rotation":l.current_geography_applicability?"geo-review":l.applicability_status?"optional":"other",subdiscipline:l.proposed_subdiscipline??(l.subject_code==="HIST"?"history":l.subject_code==="GEO"?"geography":"other")},hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","applicability","subdiscipline","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("applicability","optional");assert.equal(shown(),480);
  select("grade","baccalaureate");assert.equal(shown(),198);
  select("applicability","rotation");assert.equal(shown(),4);
  select("branch","ECO");assert.equal(shown(),2);
  select("branch","");select("applicability","geo-review");assert.equal(shown(),20);
  select("applicability","");select("subject","HISTGEO");select("subdiscipline","history");assert.equal(shown(),32);
  select("subdiscipline","geography");assert.equal(shown(),20);
  select("subdiscipline","");select("subject","");select("grade","2-primary");assert.equal(shown(),93);
});

test("phase 8 supplements 66 empty index groups without changing any of 2078 previous cards or tutor payloads",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const before=buildReviewCatalog({includePhase8:false}),c=buildReviewCatalog({includePhase9:false});
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/gap-supplements-v8.json","utf8"));
  assert.equal(c.lessons.length,2285);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v8:")),before.lessons);
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(before));
  assert.equal(Object.keys(doc.modules).length,101);assert.equal(doc.supplementary_topics.length,207);
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  for(const field of ["lesson_id","reference_id"])assert.equal(new Set(c.lessons.map(l=>l[field])).size,2285);
  const added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v8:"));
  assert.ok(added.every(l=>l.supplementary_evidence.gap_status==="no_index_titles"&&l.evidence_scope&&l.shared_activity_id&&l.classification_note&&l.teaching_language===l.reference_language&&l.source_order_meaning==="local_activity_order_not_official"&&l.suggested_trimester===null&&l.documented_trimester===null&&!l.publication_ready&&!l.verified_for_2026_2027&&!l.content_verified));
  assert.equal(c.lessons.filter(l=>!l.supplementary_evidence&&!l.historical_plan).length,1958);
  assert.equal(c.lessons.filter(l=>l.supplementary_evidence).length,315);
  assert.equal(c.lessons.filter(l=>l.historical_plan).length,12);
  assert.deepEqual(c.gap_summary,{target_groups:108,previous_groups:6,new_groups:66,unresolved_groups:36,new_modules:101,new_cards:207,official_curriculum_coverage:null});
  assert.equal(c.gap_audit.filter(g=>g.status==="no_topic_evidence"&&!g.indexed_optional).length,7);
  assert.ok(added.filter(l=>l.grade_id==="baccalaureate"&&l.subject_code==="EPS").every(l=>l.evidence_scope==="general_competency_support"));
  assert.equal(added.filter(l=>l.subject_code==="INFO").length,60);
  assert.equal(added.filter(l=>l.applicability_status==="optional_subject_review").length,24);
  assert.equal(added.filter(l=>l.applicability_status==="optional_language_review").length,24);
  assert.ok(added.filter(l=>l.subject_code==="RUSSE").every(l=>l.teaching_language==="ru"&&l.indexed_optional));
  assert.equal(added.filter(l=>l.grade_id==="baccalaureate"&&l.section_code==="SPORT"&&l.subject_code==="PHYS").length,5);
  assert.equal(added.filter(l=>l.grade_id==="baccalaureate"&&l.section_code==="SPORT"&&l.subject_code==="INFO").length,0);
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=added[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});

test("phase 8 preview displays the gap ledger and filters optional subjects separately from optional languages",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase9:false}),html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,2285);
  assert.equal((html.match(/data-evidence="supplement"/g)||[]).length,315);
  assert.equal((html.match(/data-applicability="option-subject"/g)||[]).length,24);
  assert.equal((html.match(/data-applicability="optional"/g)||[]).length,504);
  assert.equal((html.match(/<tr>/g)||[]).length,109);
  assert.ok(html.includes("href=\"https://www.mjs.tn/")&&html.includes("href=\"https://media.almouin.com/")&&html.includes("href=\"https://www.ecoles.com.tn/")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,branch:l.section_code,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index",applicability:l.rotation_status?"rotation":l.current_geography_applicability?"geo-review":l.applicability_status==="optional_language_review"?"optional":l.applicability_status==="optional_subject_review"?"option-subject":"other",subdiscipline:l.proposed_subdiscipline??(l.subject_code==="HIST"?"history":l.subject_code==="GEO"?"geography":"other")},hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","applicability","subdiscipline","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("applicability","option-subject");assert.equal(shown(),24);
  select("grade","baccalaureate");assert.equal(shown(),12);
  select("applicability","optional");assert.equal(shown(),222);
  select("applicability","");select("branch","INFO");assert.equal(shown(),110);
  select("subject","STI");select("evidence","supplement");assert.equal(shown(),8);
  select("branch","SPORT");select("subject","PHYS");assert.equal(shown(),5);
  select("subject","INFO");assert.equal(shown(),0);
  select("grade","3-secondary");assert.ok(shown()>0);
  select("grade","1-primary");select("branch","TC");select("subject","TECHNO");assert.equal(shown(),3);
  select("term","1");assert.equal(shown(),0);
});

test("phase 9 preserves phase 8 and distinguishes topic support, assessment methodology and unverified gaps",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const before=buildReviewCatalog({includePhase9:false}),c=buildReviewCatalog({includePhase10:false});
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/gap-supplements-v9.json","utf8"));
  const added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v9:"));
  assert.equal(c.lessons.length,2422);assert.equal(added.length,137);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v9:")),before.lessons);
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(before));
  assert.deepEqual(c.gap_audit,before.gap_audit);assert.deepEqual(c.gap_summary,before.gap_summary);
  assert.deepEqual(c.phase9_summary,{target_groups:36,topic_supported_groups:17,method_only_groups:18,without_activities:1,official_topic_verification_pending:36,new_modules:47,new_cards:137,potential_optional_classification_gaps:12,official_curriculum_coverage:null});
  assert.equal(c.classification_audit.length,12);
  assert.ok(c.classification_audit.every(g=>g.section_code!=="SPORT"&&!g.publication_ready&&!g.verified_for_2026_2027));
  assert.equal(new Set(c.lessons.map(l=>l.lesson_id)).size,2422);
  assert.equal(new Set(c.lessons.map(l=>l.reference_id)).size,2422);
  assert.equal(c.lessons.filter(l=>l.supplementary_evidence).length,452);
  assert.equal(c.lessons.filter(l=>!l.supplementary_evidence&&!l.historical_plan).length,1958);
  assert.equal(c.lessons.filter(l=>l.historical_plan).length,12);
  assert.ok(added.every(l=>l.supplementary_evidence.gap_status==="no_index_titles"&&l.teaching_language===l.reference_language&&l.documented_trimester===null&&l.suggested_trimester===null&&!l.publication_ready&&!l.content_verified&&!l.verified_for_2026_2027));
  assert.equal(added.filter(l=>l.phase9_support_kind==="assessment_method_only").length,61);
  assert.equal(added.filter(l=>l.phase9_support_kind==="topic_focused_partial_support").length,76);
  assert.ok(added.filter(l=>l.subject_code==="PORT").every(l=>l.teaching_language==="pt"&&l.applicability_status==="optional_language_review"));
  assert.ok(added.filter(l=>l.phase9_support_kind==="assessment_method_only").every(l=>l.supplementary_evidence.role==="historical_official_assessment_mirror"&&l.activity_type==="original_assessment_method_activity"));
  assert.ok(added.filter(l=>l.section_code==="SPORT"&&l.grade_id==="baccalaureate"&&["HIST","GEO"].includes(l.subject_code)).every(l=>l.supplementary_evidence.role==="secondary_exam_summary_unconfirmed_direct_access"&&l.applicability_status==="optional_subject_review"));
  const missing=c.phase9_gap_audit.filter(g=>g.phase9_support_kind==="no_topic_evidence");
  assert.equal(missing.length,1);assert.equal(missing[0].grade_id,"3-secondary");assert.equal(missing[0].section_code,"SPORT");assert.equal(missing[0].subject_code,"SPORTSPEC");
  assert.equal(added.filter(l=>l.grade_id==="3-secondary"&&l.section_code==="SPORT"&&l.subject_code==="SPORTSPEC").length,0);
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=added[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});
test("phase 9 offline review includes separate evidence and classification ledgers and Portuguese labels",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase10:false}),html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,2422);
  assert.equal((html.match(/data-support="assessment_method_only"/g)||[]).length,61);
  assert.equal((html.match(/data-support="topic_focused_partial_support"/g)||[]).length,76);
  assert.ok(html.includes("Conceitos-chave")&&html.includes("فجوات تصنيف مستقلة")&&html.includes("منهجية تقييم فقط")&&html.includes("https://sfax2.edunet.tn/")&&html.includes("https://tawjih.tn/")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,branch:l.section_code,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index",applicability:l.rotation_status?"rotation":l.current_geography_applicability?"geo-review":l.applicability_status==="optional_language_review"?"optional":l.applicability_status==="optional_subject_review"?"option-subject":"other",subdiscipline:l.proposed_subdiscipline??(l.subject_code==="HIST"?"history":l.subject_code==="GEO"?"geography":"other"),support:l.phase9_support_kind??"prior"},hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","applicability","subdiscipline","support","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("support","assessment_method_only");assert.equal(shown(),61);
  select("subject","PORT");assert.equal(shown(),24);
  select("support","topic_focused_partial_support");assert.equal(shown(),30);
  select("subject","");select("grade","baccalaureate");assert.equal(shown(),73);
  select("branch","SPORT");assert.equal(shown(),13);
  select("applicability","option-subject");assert.equal(shown(),10);
  select("term","1");assert.equal(shown(),0);
  select("term","");select("applicability","");select("branch","");select("grade","");select("support","prior");assert.equal(shown(),2285);
});

test("phase 10 adds historical term overlay without modifying old lessons or runtime previews",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const before=buildReviewCatalog({includePhase10:false}),c=buildReviewCatalog({includePhase11:false}),added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v10:"));
  assert.equal(c.lessons.length,2470);assert.equal(added.length,48);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v10:")),before.lessons);
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(before));
  for(const k of ["gap_audit","gap_summary","phase9_gap_audit","phase9_summary","classification_audit"])assert.deepEqual(c[k],before[k]);
  assert.deepEqual(c.phase10_summary,{reviewed:194,mapped:193,historical_single:180,historical_multi:13,scope_mismatch:1,secondary_conflicts:2,term_groups:14,optional_groups:12,bac_supported:6,third_pending:6,new_cards:48,new_modules:8,current_term_verified:0,official_curriculum_coverage:null});
  assert.equal(new Set(c.lessons.map(l=>l.lesson_id)).size,2470);
  assert.equal(new Set(c.lessons.map(l=>l.reference_id)).size,2470);
  assert.equal(c.lessons.filter(l=>l.supplementary_evidence).length,500);
  assert.equal(c.lessons.filter(l=>l.suggested_trimester!==null).length,12);
  assert.ok(c.lessons.every(l=>l.documented_trimester===null&&!l.publication_ready&&!l.verified_for_2026_2027));
  assert.ok(added.every(l=>l.subject_code==="TURC"&&l.grade_id==="baccalaureate"&&l.section_code!=="SPORT"&&l.teaching_language==="tr"&&l.reference_language==="tr"&&l.indexed_optional===null&&l.applicability_status==="optional_language_review"&&l.supplementary_evidence.gap_status==="subject_absent_from_index"&&l.suggested_trimester===null));
  assert.equal(new Set(added.map(l=>l.section_code)).size,6);
  assert.equal(c.phase10_optional_audit.filter(g=>g.grade_id==="3-secondary"&&g.new_cards===0).length,6);
  const mismatch=c.phase10_term_audit.filter(t=>t.status==="scope_mismatch_review");
  assert.equal(mismatch.length,1);assert.equal(mismatch[0].title,"Divisibilité dans ℤ");assert.deepEqual(mismatch[0].historical_terms,[]);
  assert.deepEqual(c.phase10_term_audit.filter(t=>t.secondary_term_conflict).map(t=>t.title),["Nombres complexes","Suites réelles"]);
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/term-and-option-review-v10.json","utf8"));
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=added[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});
test("phase 10 offline filters isolate historical periods and Turkish option candidates",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog({includePhase11:false}),html=renderReviewHtml(c),terms=new Map(c.phase10_term_audit.map(t=>[t.reference_id,t]));
  assert.equal((html.match(/class="lesson"/g)||[]).length,2470);
  assert.equal((html.match(/data-support="phase10"/g)||[]).length,48);
  assert.ok(html.includes("Temel kavramlar")&&html.includes("Yanıtı göster")&&html.includes("توزيع رياضيات تاريخي فقط")&&html.includes("https://fr.scribd.com/")&&html.includes("https://www.orientini.com/view_pdf.php")&&!html.includes("fetch("));
  const cards=c.lessons.map(l=>({textContent:l.title,dataset:{grade:l.grade_id,branch:l.section_code,subject:l.subject_code,period:String(l.historical_period??"none"),term:String(l.suggested_trimester??"none"),evidence:l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index",applicability:l.rotation_status?"rotation":l.current_geography_applicability?"geo-review":l.applicability_status==="optional_language_review"?"optional":l.applicability_status==="optional_subject_review"?"option-subject":"other",subdiscipline:l.proposed_subdiscipline??(l.subject_code==="HIST"?"history":l.subject_code==="GEO"?"geography":"other"),support:l.lesson_id.startsWith("draft-v10:")?"phase10":l.phase9_support_kind??"prior",historicalTerm:terms.get(l.reference_id)?.historical_terms.join(",")??"",historicalStatus:terms.get(l.reference_id)?.status??"unmapped"},hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","applicability","subdiscipline","support","historicalTerm","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("historicalTerm","mapped");assert.equal(shown(),193);
  select("term","1");assert.equal(shown(),0);select("term","");
  select("historicalTerm","multi");assert.equal(shown(),13);
  for(const n of [1,2,3]){select("historicalTerm",String(n));assert.equal(shown(),c.phase10_term_audit.filter(t=>t.historical_terms.includes(n)).length);}
  select("historicalTerm","scope_mismatch_review");assert.equal(shown(),1);
  select("historicalTerm","");select("support","phase10");assert.equal(shown(),48);
  select("grade","3-secondary");assert.equal(shown(),0);
  select("grade","baccalaureate");select("branch","INFO");assert.equal(shown(),8);
  select("branch","SPORT");assert.equal(shown(),0);
  select("branch","");select("grade","");select("support","prior");assert.equal(shown(),2285);
});

test("phase 11 science overlay preserves every prior card and runtime payload",async()=>{
  const {buildReviewCatalog,buildPreviewPayloads}=await import("../scripts/curriculum-review.mjs");
  const before=buildReviewCatalog({includePhase11:false}),c=buildReviewCatalog(),added=c.lessons.filter(l=>l.lesson_id.startsWith("draft-v11:"));
  assert.equal(c.lessons.length,2483);assert.equal(added.length,13);
  assert.deepEqual(c.lessons.filter(l=>!l.lesson_id.startsWith("draft-v11:")),before.lessons);
  assert.deepEqual(buildPreviewPayloads(c),buildPreviewPayloads(before));
  for(const k of Object.keys(before).filter(k=>k!=="lessons"))assert.deepEqual(c[k],before[k]);
  assert.equal(c.phase11_summary.reviewed,435);assert.equal(c.phase11_summary.previous_science_cards,422);
  assert.equal(c.phase11_summary.groups,36);assert.equal(c.phase11_summary.historical_mapped,213);
  assert.equal(c.phase11_summary.secondary_mapped,19);assert.equal(c.phase11_summary.by_status.official_textbook_topic_match,16);
  assert.equal(c.phase11_summary.by_status.current_year_mirror_scope_match,34);assert.equal(c.phase11_summary.by_status.not_reverified_this_stage,112);
  assert.equal(c.phase11_summary.by_status.needs_scope_review,12);
  assert.deepEqual(c.phase11_audit.filter(t=>t.secondary_term_conflict).map(t=>t.title),["Energie cinétique"]);
  for(const field of ["lesson_id","reference_id"])assert.equal(new Set(c.lessons.map(l=>l[field])).size,2483);
  assert.equal(c.lessons.filter(l=>l.supplementary_evidence).length,513);
  assert.ok(added.every(l=>l.teaching_language==="fr"&&l.supplementary_evidence.gap_status==="no_index_titles"&&l.suggested_trimester===null&&!l.publication_ready));
  assert.equal(added.filter(l=>l.grade_id==="3-secondary"&&l.section_code==="SPORT"&&l.subject_code==="PHYS").length,9);
  assert.equal(added.filter(l=>l.grade_id==="baccalaureate"&&l.section_code==="SPORT"&&l.subject_code==="PHYS").length,3);
  assert.equal(added.filter(l=>l.grade_id==="baccalaureate"&&l.section_code==="INFO"&&l.subject_code==="ALGO").length,1);
  assert.equal(c.phase11_specialty.status,"no_grade_specific_topic_evidence");
  assert.ok(c.phase11_audit.every(t=>t.documented_trimester===null&&!t.verified_for_2026_2027&&!t.publication_ready));
  const doc=JSON.parse(fs.readFileSync("data/curriculum-drafts/science-audit-v11.json","utf8"));
  assert.equal(validateCurriculumJsonPayload(doc).valid,false);
  const raw=sample();delete raw.documentation;raw.trimesters[0].subjects[0].lessons[0].lesson_id=added[0].lesson_id;
  assert.equal(validateCurriculumJsonPayload(raw).valid,false);
  assertPreviewOverrideIgnored({active_curricula:[{level_id:raw.level_id,payload:raw}]},"6-primary");
});
test("phase 11 offline science filters distinguish historical and secondary candidates",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {buildReviewCatalog,renderReviewHtml}=await import("../scripts/curriculum-review.mjs");
  const c=buildReviewCatalog(),html=renderReviewHtml(c);
  assert.equal((html.match(/class="lesson"/g)||[]).length,2483);
  assert.equal((html.match(/data-support="phase11"/g)||[]).length,13);
  assert.ok(html.includes("https://cnp.com.tn/arabic/PDF/228362P01.pdf")&&html.includes("https://missioncarthage.tn/")&&html.includes("https://page-svt-benguerdene-91.webself.net/")&&!html.includes("fetch("));
  assert.ok(html.includes("مسودات المناهج للطلاب")&&html.includes("هذه مواد أولية للمراجعة والتجربة")&&html.includes("لا تدخل في المنهج النشط أو المساعد الذكي"));
  assert.ok(html.includes("مسودة معروضة — غير معتمدة")&&!html.includes("نسخة محلية للمراجعة فقط")&&!html.includes("مسودة غير منشورة"));
  // Test actual rendered attributes, not an independently constructed dataset.
  const cards=[...html.matchAll(/<article class="lesson" ([^>]+)>/g)].map(m=>({textContent:"",dataset:Object.fromEntries([...m[1].matchAll(/data-([a-z-]+)="([^"]*)"/g)].map(x=>[x[1].replace(/-([a-z])/g,(_,a)=>a.toUpperCase()),x[2]])),hidden:false}));
  const ids=new Map(["search","grade","branch","subject","evidence","period","term","applicability","subdiscipline","support","historicalTerm","scienceAudit","scienceTerm","count","empty","stations"].map(k=>[k,{value:"",hidden:false,textContent:"",addEventListener(type,callback){this.callback=callback;}}]));
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>ids.get(id),querySelectorAll:()=>cards}});
  const select=(id,value)=>{const el=ids.get(id);el.value=value;el.callback();};
  const shown=()=>cards.filter(c=>!c.hidden).length;
  select("scienceAudit","official_textbook_topic_match");assert.equal(shown(),16);
  select("scienceTerm","h1");assert.equal(shown(),0);
  select("scienceTerm","");select("scienceAudit","current_year_mirror_scope_match");assert.equal(shown(),34);
  select("scienceAudit","");for(const n of [1,2,3]){
    select("scienceTerm","h"+n);assert.equal(shown(),c.phase11_audit.filter(t=>t.historical_terms.includes(n)).length);
    select("scienceTerm","s"+n);assert.equal(shown(),c.phase11_audit.filter(t=>t.secondary_terms.includes(n)).length);
  }
  select("scienceTerm","none");assert.equal(shown(),c.phase11_audit.filter(t=>!t.historical_terms.length&&!t.secondary_terms.length).length);
  select("scienceTerm","");select("support","phase11");assert.equal(shown(),13);
  select("grade","3-secondary");assert.equal(shown(),9);select("term","1");assert.equal(shown(),0);
  select("term","");select("grade","baccalaureate");select("branch","INFO");assert.equal(shown(),1);
});

test("tutor selection stays stable across reconstructed curricula and rejects unavailable routes", async () => {
  const {resolveTutorSelection}=await import("../src/lib/tutorSelection.ts");
  const config={educational:{levels:DEFAULT_MANAGED_LEVELS}};
  const before=applyPublicConfigToGrades(config),after=applyPublicConfigToGrades(structuredClone(config));
  const grade=before.find(g=>g.id==="6-primary"),sub=grade.subjects.find(s=>s.id==="math");
  const lessons=sub.trimesters.flatMap(t=>t.lessons);
  const first=resolveTutorSelection(before,grade.id,sub.id,lessons[0].id);
  const rebuilt=resolveTutorSelection(after,grade.id,sub.id,lessons[0].id);
  assert.ok(first&&rebuilt);
  assert.notEqual(first.activeLesson,rebuilt.activeLesson);
  assert.equal(first.conversationKey,rebuilt.conversationKey);
  assert.notEqual(first.conversationKey,resolveTutorSelection(after,grade.id,sub.id,lessons[1].id).conversationKey);
  assert.equal(resolveTutorSelection(after,grade.id,sub.id,lessons[0].id).activeTrimester.id,lessons[0].trimesterId);
  assert.equal(resolveTutorSelection(after,"3-secondary","math"),undefined);
  assert.equal(resolveTutorSelection(after,grade.id,"not-a-subject"),undefined);
  assert.equal(resolveTutorSelection(after,grade.id,sub.id,"missing-lesson"),undefined);
  assert.ok(resolveTutorSelection(after,grade.id,sub.id));
});
test("tutor welcome refresh preserves both question and answer without duplicate welcome",async()=>{
  const {replaceTutorWelcome}=await import("../src/lib/tutorSelection.ts");
  const previous=[{id:"welcome-1",role:"assistant",content:"first welcome"},{id:"u-1",role:"user",content:"245123 أم 245213؟"},{id:"a-1",role:"assistant",content:"245213 أكبر"}];
  const welcome={id:"welcome-1",role:"assistant",content:"updated welcome"};
  assert.deepEqual(replaceTutorWelcome(previous,welcome),[welcome,...previous.slice(1)]);
  assert.deepEqual(replaceTutorWelcome(replaceTutorWelcome(previous,welcome),welcome),[welcome,...previous.slice(1)]);
  assert.equal(previous[0].content,"first welcome");
});
