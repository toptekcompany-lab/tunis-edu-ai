// Local review tool. Never imported into Next.js routes or the public bundle.
// Run with: node --import ./tests/register-alias.mjs scripts/curriculum-review.mjs /tmp/rafiqi-review.html
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGradeFromCorrige, toTutorLessonPayload, getLessonVerificationBadge } from "../src/data/curriculum.ts";
import { DEFAULT_MANAGED_LEVELS, validateCurriculumJsonPayload } from "../src/lib/adminDefaults.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => JSON.parse(fs.readFileSync(path.join(root,rel),"utf8"));
const trimNames = ["الثلاثي الأول","الثلاثي الثاني","الثلاثي الثالث"];
const subjectIds = { INFO:"informatics", ISLAM:"islamic", CIVIQ:"civic", HIST:"history", GEO:"geography", MATH:"math", EVEIL:"science", PHYS:"physics", SVT:"svt", ANGL:"english", FRAN:"french", GEST:"management", ARAB:"arabic", BIO:"biology", TECHNO:"technology", PHILO:"philosophy" };
const grades = new Map(DEFAULT_MANAGED_LEVELS.map(g=>[g.id,g]));
const assert = (ok, msg) => {if(!ok) throw new Error(msg);};

export function buildReviewCatalog({includePhase4=true,includePhase5=includePhase4,includePhase6=includePhase5,includePhase7=includePhase6,includePhase8=includePhase7,includePhase9=includePhase8,includePhase10=includePhase9,includePhase11=includePhase10}={}) {
  const v2=read("data/curriculum-drafts/lesson-drafts-v2.json");
  const v3=read("data/curriculum-drafts/2-primary-math-v3.json");
  const v4=includePhase4?read("data/curriculum-drafts/primary-expansion-v4.json"):null;
  const v5=includePhase5?read("data/curriculum-drafts/expansion-v5.json"):null;
  const v6=includePhase6?read("data/curriculum-drafts/secondary-expansion-v6.json"):null;
  assert(!includePhase5||includePhase4,"Phase 5 requires phase 4");
  assert(!includePhase6||includePhase5,"Phase 6 requires phase 5");
  const v7=includePhase7?read("data/curriculum-drafts/humanities-languages-v7.json"):null;
  assert(!includePhase7||includePhase6,"Phase 7 requires phase 6");
  const v8=includePhase8?read("data/curriculum-drafts/gap-supplements-v8.json"):null;
  assert(!includePhase8||includePhase7,"Phase 8 requires phase 7");
  const v9=includePhase9?read("data/curriculum-drafts/gap-supplements-v9.json"):null;
  assert(!includePhase9||includePhase8,"Phase 9 requires phase 8");
  const v10=includePhase10?read("data/curriculum-drafts/term-and-option-review-v10.json"):null;
  assert(!includePhase10||includePhase9,"Phase 10 requires phase 9");
  const v11=includePhase11?read("data/curriculum-drafts/science-audit-v11.json"):null;
  assert(!includePhase11||includePhase10,"Phase 11 requires phase 10");
  const v11Extra=(v11?.supplementary_topics??[]).map(l=>{
    const activity=v11.modules[l.module_id];
    assert(activity&&!("teaching_language" in l),"Invalid phase 11 module "+l.module_id);
    return {...activity,...l};
  });
  const v10Extra=(v10?.supplementary_topics??[]).map(l=>{
    const activity=v10.modules[l.module_id];
    assert(activity&&!("teaching_language" in l),"Invalid phase 10 module "+l.module_id);
    return {...activity,...l};
  });
  const v9Extra=(v9?.supplementary_topics??[]).map(l=>{
    const activity=v9.modules[l.module_id];
    assert(activity&&!("teaching_language" in l),"Invalid phase 9 module "+l.module_id);
    return {...activity,...l};
  });
  const v8Extra=(v8?.supplementary_topics??[]).map(l=>{
    const activity=v8.modules[l.module_id];
    assert(activity&&!("teaching_language" in l),"Invalid phase 8 module "+l.module_id);
    return {...activity,...l};
  });
  const v7Indexed=(v7?.lessons??[]).map(l=>{
    const activity=v7.modules[l.module_id];
    assert(activity&&!("teaching_language" in l),"Invalid phase 7 module "+l.module_id);
    return {...activity,...l};
  });
  const expand6=l=>{
    const activity=v6.modules[l.module_id];
    assert(activity,"Unknown phase 6 module "+l.module_id);
    assert(!("teaching_language" in l),"Entry must use module language");
    return {...activity,...l};
  };
  const v6Indexed=(v6?.lessons??[]).map(expand6),v6Extra=(v6?.supplementary_topics??[]).map(expand6);
  const sourceDoc=l=>l.draft_id?.startsWith("draft-v11:")?v11:l.draft_id?.startsWith("draft-v10:")?v10:l.draft_id?.startsWith("draft-v9:")?v9:l.draft_id?.startsWith("draft-v8:")?v8:l.draft_id?.startsWith("draft-v7:")?v7:l.draft_id?.startsWith("draft-v6:")?v6:l.draft_id?.startsWith("draft-v5:")?v5:null;
  const refs=new Map();
  for(const level of grades.values()){
    const doc=read("data/curriculum-reference/"+level.id+".json");
    for(const sec of doc.sections) for(const subject of sec.subjects) for(const c of subject.chapters){
      assert(!refs.has(c.reference_id),"Duplicate reference ID "+c.reference_id);
      refs.set(c.reference_id,{doc,sec,subject,c});
    }
  }
  // The historical plan supplements an empty index; keep its own namespace and provenance.
  for (const l of v4?.historical_topics??[]) {
    const doc=read("data/curriculum-reference/"+l.grade_id+".json");
    const sec=doc.sections.find(s=>s.class_key===l.class_key), subject=sec.subjects.find(s=>s.subject_code===l.subject_code);
    assert(subject.chapter_count===0 && l.reference_id.startsWith(l.class_key+":"+l.subject_code+":historical:") && !refs.has(l.reference_id),"Historical topic must not masquerade as index entry");
    refs.set(l.reference_id,{doc,sec,subject,c:{title:l.title,source_order:l.source_order,source_theme:null}});
  }
  // Source-backed supplementary activities are not fabricated licensed-index entries.
  for (const l of [...(v5?.supplementary_topics??[]),...v6Extra,...v8Extra,...v9Extra,...v10Extra,...v11Extra]) {
    const owner=sourceDoc(l),phase=owner===v11?11:owner===v10?10:owner===v9?9:owner===v8?8:owner===v6?6:5;
    const doc=read("data/curriculum-reference/"+l.grade_id+".json");
    const sec=doc.sections.find(s=>s.class_key===l.class_key);
    const indexedSubject=sec.subjects.find(s=>s.subject_code===l.subject_code);
    const actualGap=!indexedSubject?"subject_absent_from_index":indexedSubject.chapter_count===0?"no_index_titles":"topic_not_in_partial_index";
    assert(actualGap===l.index_gap_status && l.reference_id.startsWith(l.class_key+":"+l.subject_code+":supplement-v"+phase+":") && !refs.has(l.reference_id),"Invalid independent supplementary topic");
    assert(!indexedSubject?.chapters.some(c=>c.title===l.title),"Supplement duplicates indexed title");
    assert(l.source_ids.length>0 && l.source_ids.every(id=>owner.sources[id]?.url.startsWith("https://")) && l.source_ids[0]!=="index","Supplement requires its own evidence");
    const subject=indexedSubject??{subject_code:l.subject_code,name_ar:l.subject_name_ar,name_fr:l.subject_name_fr,language:l.teaching_language};
    refs.set(l.reference_id,{doc,sec,subject,c:{title:l.title,source_order:l.source_order,source_theme:null}});
  }
  const entries=new Map(v3.entries.map(e=>[e.reference_id,e]));
  assert(entries.size===v3.entries.length,"Duplicate guide entry");
  const originals=[...v2.lessons,...(v4?.lessons??[]),...(v4?.historical_topics??[]),...(v5?.lessons??[]),...(v5?.supplementary_topics??[]),...v6Indexed,...v6Extra,...v7Indexed,...v8Extra,...v9Extra,...v10Extra,...v11Extra];
  const prior = new Map(originals.map(l=>[l.reference_id,l]));
  assert(prior.size===originals.length,"Duplicate draft ID");
  const all=[];
  for(const referenceId of new Set([...prior.keys(),...entries.keys()])){
    const original=prior.get(referenceId), guide=entries.get(referenceId), ref=refs.get(referenceId);
    const content=original ?? guide;
    assert(ref && content,"Missing reference/content "+referenceId);
    assert(!guide?.existing_draft_id || guide.existing_draft_id===original?.draft_id,"Invalid existing draft link "+referenceId);
    assert(content.title===ref.c.title && (!guide || guide.title===ref.c.title),"Title mismatch "+referenceId);
    const sourceOwner=sourceDoc(content), phase6=sourceOwner===v6&&v6!==null,phase7=sourceOwner===v7&&v7!==null,phase8=sourceOwner===v8&&v8!==null,phase9=sourceOwner===v9&&v9!==null,phase10=sourceOwner===v10&&v10!==null,phase11=sourceOwner===v11&&v11!==null;
    const proposedCorrection=phase6&&["ECO","GEST"].includes(ref.subject.subject_code)&&ref.subject.language==="ar"&&content.reference_language==="ar"&&content.teaching_language==="fr"&&content.classification_note&&content.source_ids.some(id=>id!=="index"&&sourceOwner.sources[id]?.role==="supplementary_tunisian_course_index");
    assert(content.teaching_language===ref.subject.language||proposedCorrection,"Language mismatch "+referenceId);
    if(phase6||phase7||phase8||phase9||phase10||phase11){
      assert(content.grade_id===ref.doc.grade_id&&content.class_key===ref.sec.class_key&&content.section_code===ref.sec.section_code&&content.subject_code===ref.subject.subject_code&&content.source_order===ref.c.source_order,"Phase 6/7 mapping mismatch "+referenceId);
      assert(content.suggested_trimester===null&&content.source_ids.length&&content.source_ids.every(id=>sourceOwner.sources[id]?.url.startsWith("https://")),"Phase 6/7 evidence invalid "+referenceId);
      assert(content.source_origin==="independent_reference_supplement"||content.source_ids[0]==="index","Indexed activity requires index");
      if(phase11){
        const physics=content.section_code==="SPORT"&&content.subject_code==="PHYS"&&["3-secondary","baccalaureate"].includes(content.grade_id);
        const algorithm=content.grade_id==="baccalaureate"&&content.section_code==="INFO"&&content.subject_code==="ALGO";
        assert((physics||algorithm)&&ref.subject.chapter_count===0&&content.index_gap_status==="no_index_titles"&&content.source_origin==="independent_reference_supplement"&&content.draft_id==="draft-v11:"+referenceId,"Phase 11 must remain independent");
        assert(content.teaching_language==="fr"&&content.reference_language==="fr"&&content.indexed_optional===false&&!ref.subject.optional&&content.applicability_status===null&&content.source_order_meaning==="local_activity_order_not_official"&&content.classification_note&&content.activity_type==="original_independent_review_activity","Phase 11 mapping error");
        assert(content.evidence_scope===(physics?"historical_plan_topic_only":"secondary_teacher_topic_only")&&v11.sources[content.source_ids[0]].role===(physics?"historical_ministry_attributed_plan_mirror":"secondary_teacher_plan_undated"),"Phase 11 evidence scope mismatch");
      }
      if(phase10){
        assert(content.grade_id==="baccalaureate"&&content.section_code!=="SPORT"&&content.subject_code==="TURC"&&ref.subject.chapter_count===undefined&&content.index_gap_status==="subject_absent_from_index"&&content.source_origin==="independent_reference_supplement"&&content.draft_id==="draft-v10:"+referenceId,"Phase 10 must remain independent Bac Turkish");
        assert(content.reference_language==="tr"&&content.teaching_language==="tr"&&content.indexed_optional===null&&content.applicability_status==="optional_language_review"&&content.evidence_scope==="historical_exam_and_2026_orientation_not_current_programme"&&content.source_order_meaning==="local_activity_order_not_official"&&content.classification_note&&content.activity_type==="original_exam_skill_activity","Phase 10 incorrect classification");
        assert(["official_exam_2026_mirror_direct_visual_review","historical_official_exam_mirror"].includes(v10.sources[content.source_ids[0]].role)&&content.source_ids.includes("opt26"),"Phase 10 exam and orientation evidence required");
      }
      if(phase9){
        const previous=v8.gap_audit.find(g=>g.class_key===content.class_key&&g.subject_code===content.subject_code);
        const optional=Boolean(ref.subject.optional), status=optional?(ref.subject.subject_code==="PORT"?"optional_language_review":"optional_subject_review"):null;
        assert(previous?.status==="no_topic_evidence"&&content.source_origin==="independent_reference_supplement"&&content.index_gap_status==="no_index_titles"&&ref.subject.chapter_count===0&&content.draft_id==="draft-v9:"+referenceId,"Phase 9 must address previous unresolved groups only");
        assert(content.indexed_optional===optional&&content.applicability_status===status&&content.reference_language===ref.subject.language&&content.source_order_meaning==="local_activity_order_not_official"&&content.classification_note,"Phase 9 option/language/order mismatch");
        const method=content.phase9_support_kind==="assessment_method_only";
        assert((method||content.phase9_support_kind==="topic_focused_partial_support")&&method===(content.evidence_scope==="assessment_method_support")&&method===(content.activity_type==="original_assessment_method_activity"),"Phase 9 methodological evidence mismatch");
        assert(method?sourceOwner.sources[content.source_ids[0]].role==="historical_official_assessment_mirror":["historical_official_exam_support","regional_official_revision_support","school_assessment_partial_preview","secondary_exam_summary_support"].includes(content.evidence_scope),"Phase 9 evidence scope mismatch");
      }
      if(phase8){
        assert(content.source_origin==="independent_reference_supplement"&&content.index_gap_status==="no_index_titles"&&ref.subject.chapter_count===0&&content.draft_id==="draft-v8:"+referenceId,"Phase 8 must remain independent of the index");
        const optional=Boolean(ref.subject.optional), status=optional?(ref.subject.subject_code==="RUSSE"?"optional_language_review":"optional_subject_review"):null;
        assert(content.indexed_optional===optional&&content.applicability_status===status&&content.reference_language===ref.subject.language,"Phase 8 option/language mismatch");
        assert(content.source_order_meaning==="local_activity_order_not_official"&&typeof content.evidence_scope==="string"&&content.evidence_scope&&content.classification_note,"Phase 8 evidence scope required");
      }
      if(phase7){
        assert(content.draft_id==="draft-v7:"+referenceId&&content.source_ids[0]==="index"&&!content.source_origin,"Phase 7 is index-only");
        const optional=["ALLEM","ESPA","ITAL","RUSSE","CHIN"].includes(ref.subject.subject_code);
        assert(optional===Boolean(ref.subject.optional)&&optional===(content.applicability_status==="optional_language_review"),"Phase 7 option flag mismatch "+referenceId);
        if(ref.subject.subject_code==="HISTGEO"){
          const geo=["مجال عالمي مترابط ومتفاوت","الشمال","الجنوب"].includes(ref.c.source_theme);
          const rotated=["الولايات المتحدة الأمريكية","الاتحاد الأوروبي: تكتل اقتصادي"].includes(ref.c.title);
          assert(content.proposed_subdiscipline===(geo?"geography":"history"),"Phase 7 subdiscipline mismatch");
          assert(geo===(content.current_geography_applicability==="review_required_notice_full_text_unavailable"),"Phase 7 geography status mismatch");
          assert(rotated===(content.rotation_status==="unresolved_2026_2027")&&(!rotated||content.source_ids.includes("rotation26")&&content.source_ids.includes("rotation24")),"Phase 7 rotation evidence mismatch");
        }
      }
    }
    assert(content.publication_ready===false && content.content_verified===false && content.verified_for_2026_2027===false && content.documented_trimester===null,"Unexpected approval "+referenceId);
    assert(Array.isArray(content.core_concepts) && content.core_concepts.length && content.core_concepts.every(x=>typeof x==="string" && x.trim()),"Empty concepts "+referenceId);
    assert([content.key_rule,content.worked_example,content.practice?.question,content.practice?.answer].every(x=>typeof x==="string" && x.trim()),"Incomplete lesson "+referenceId);
    const level=grades.get(ref.doc.grade_id);
    assert(level && !level.enabled,"Review must not overwrite enabled level "+referenceId);
    const language=content.teaching_language;
    const supplementaryTopic=content.source_origin==="independent_reference_supplement";
    assert(!supplementaryTopic || content.suggested_trimester===null,"Supplement cannot establish current trimester");
    const historicalTopic=content.source_origin==="historical_mirror_new_topic";
    assert(!historicalTopic || content.suggested_trimester===null, "Historical evidence cannot set current trimester");
    assert(!historicalTopic || (content.historical_pages.length>0 && (content.historical_trimester_conflict?content.historical_trimester===null:[1,2,3].includes(content.historical_trimester))),"Invalid historical evidence");
    const sourceTheme=ref.c.source_theme;
    const periodMatch=typeof sourceTheme==="string"?sourceTheme.match(/^الفترة (\d+)$/):null;

    const suggested=content.suggested_trimester;
    const suggestionSource=suggested==null?null:v2.sources[content.suggested_trimester_source_id] ?? v3.sources[content.suggested_trimester_source_id];
    assert(suggested==null || ([1,2,3].includes(suggested)&&suggestionSource?.role?.includes("supplementary")),"Unclear trimester evidence "+referenceId);
    all.push({
      lesson_id:content.draft_id, reference_id:referenceId,
      grade_id:level.id, level_id:level.levelId, level_name:level.name, level_order:level.order,
      section_code:ref.sec.section_code, section_name:ref.sec.name_ar, class_key:ref.sec.class_key,
      subject_code:ref.subject.subject_code, subject_id:subjectIds[ref.subject.subject_code] ?? ("review_"+ref.subject.subject_code.toLowerCase()),
      subject_name:language==="ar"?ref.subject.name_ar:ref.subject.name_fr || ref.subject.name_ar,
      title:content.title, teaching_language:language, source_order:ref.c.source_order,
      core_concepts:content.core_concepts, key_rule:guide?.pedagogical_extension?content.key_rule+" "+guide.pedagogical_extension:content.key_rule,
      worked_example:content.worked_example, practice:content.practice,
      activity_type:content.activity_type??"original_topic_draft",
      supplementary_evidence:supplementaryTopic?{...sourceOwner.sources[content.source_ids[0]],gap_status:content.index_gap_status}:null,
      additional_sources:sourceOwner?content.source_ids.filter(id=>id!=="index"&&(!supplementaryTopic||id!==content.source_ids[0])).map(id=>sourceOwner.sources[id]):[],
      classification_note:content.classification_note??null,
      reference_theme:sourceTheme??null, reference_period:periodMatch?Number(periodMatch[1]):null,
      historical_plan:historicalTopic?{...v4.sources.historical_plan,pages:content.historical_pages,trimester:content.historical_trimester,conflict:content.historical_trimester_conflict,note:content.historical_evidence_note}:null,
      historical_period:guide?.guide_period??null, historical_period_position:guide?.guide_period_position??null,
      historical_source:guide?{...v3.sources.cnp_historical_guide, pages:guide.guide_pdf_pages, student_book_page:guide.student_book_page_in_guide, note:guide.evidence_note}:null,
      suggested_trimester:suggested??null, suggested_trimester_source:suggestionSource??null,
      documented_trimester:null, verified_for_2026_2027:false, content_verified:false, publication_ready:false,
      reference_source:historicalTopic?v4.sources.historical_plan:supplementaryTopic?sourceOwner.sources[content.source_ids[0]]:v2.sources.index,
      ...(phase6||phase7||phase8||phase9||phase10||phase11?{shared_activity_id:content.module_id,reference_language:ref.subject.language}:{}),
      ...((phase8||phase9||phase10||phase11)?{applicability_status:content.applicability_status,indexed_optional:content.indexed_optional,evidence_scope:content.evidence_scope,source_order_meaning:content.source_order_meaning}:{}),
      ...(phase9?{phase9_support_kind:content.phase9_support_kind}:{}),
      ...(phase7?{applicability_status:content.applicability_status??null,proposed_subdiscipline:content.proposed_subdiscipline??null,current_geography_applicability:content.current_geography_applicability??null,rotation_status:content.rotation_status??null}:{}),
    });
  }
  all.sort((a,b)=>a.level_order-b.level_order||a.class_key.localeCompare(b.class_key)||a.subject_code.localeCompare(b.subject_code)||a.source_order-b.source_order);
  assert(new Set(all.map(l=>l.lesson_id)).size===all.length,"Duplicate lesson ID");
  if(v8){
    const ledger=v8.gap_audit, seen=new Set(), expected=new Set();
    for(const grade of ["1-primary","2-primary","3-primary","5-primary","7-basic","9-basic","3-secondary","baccalaureate"]){
      const doc=read("data/curriculum-reference/"+grade+".json");
      for(const sec of doc.sections) for(const sub of sec.subjects){
        if(sub.chapter_count!==0)continue;
        if(grade.endsWith("primary")&&!["TECHNO","MUSIQ","ARTPL","EPS"].includes(sub.subject_code))continue;
        if(grade.endsWith("basic")&&!["MUSIQ","ARTPL","EPS","THEATRE"].includes(sub.subject_code))continue;
        expected.add(sec.class_key+":"+sub.subject_code);
      }
    }
    for(const g of ledger){
      const key=g.class_key+":"+g.subject_code;
      assert(expected.has(key)&&!seen.has(key),"Invalid/duplicate gap ledger entry "+key);seen.add(key);
      const ref=read("data/curriculum-reference/"+g.grade_id+".json");
      const sec=ref.sections.find(s=>s.class_key===g.class_key&&s.section_code===g.section_code);
      const sub=sec?.subjects.find(s=>s.subject_code===g.subject_code);
      const matching=all.filter(l=>l.class_key===g.class_key&&l.subject_code===g.subject_code&&l.supplementary_evidence);
      const newCount=matching.filter(l=>l.lesson_id.startsWith("draft-v8:")).length;
      const prevCount=matching.filter(l=>l.lesson_id.startsWith("draft-v6:")).length;
      assert(sub?.chapter_count===0&&g.indexed_optional===Boolean(sub.optional)&&g.indexed_title_count===0&&g.new_supplement_count===newCount&&g.previous_supplement_count===prevCount,"Gap ledger count/option mismatch "+key);
      assert(g.status===(newCount?"new_partial_support":prevCount?"previous_partial_support":"no_topic_evidence")&&g.documented_trimester===null&&!g.publication_ready&&!g.content_verified&&!g.verified_for_2026_2027&&g.source_ids.every(id=>v8.sources[id]),"Invalid gap ledger evidence/approval");
    }
    assert(seen.size===expected.size&&ledger.length===v8.summary.target_groups&&ledger.filter(g=>g.status==="new_partial_support").length===v8.summary.new_groups&&ledger.filter(g=>g.status==="previous_partial_support").length===v8.summary.previous_groups&&ledger.filter(g=>g.status==="no_topic_evidence").length===v8.summary.unresolved_groups&&v8Extra.length===v8.summary.new_cards&&Object.keys(v8.modules).length===v8.summary.new_modules&&v8.summary.official_curriculum_coverage===null,"Phase 8 summary mismatch");
  }
  if(v9){
    assert(v9.preview_only===true&&v9.publication_ready===false&&v9.official_full_coverage_verified===false&&v9.verified_for_2026_2027===false&&v9.documented_trimester===null,"Phase 9 document must remain unapproved");
    const prior=new Map(v8.gap_audit.filter(g=>g.status==="no_topic_evidence").map(g=>[g.class_key+":"+g.subject_code,g]));
    const ledger=v9.phase9_gap_audit, seen=new Set(), stats={topic_focused_partial_support:0,assessment_method_only:0,no_topic_evidence:0};
    for(const g of ledger){
      const key=g.class_key+":"+g.subject_code,prev=prior.get(key);
      assert(prev&&!seen.has(key)&&g.prior_status===prev.status&&g.grade_id===prev.grade_id&&g.section_code===prev.section_code&&g.indexed_optional===prev.indexed_optional,"Invalid Phase 9 ledger row "+key);seen.add(key);
      const cards=v9Extra.filter(l=>l.class_key===g.class_key&&l.subject_code===g.subject_code);
      assert(cards.length===g.phase9_supplement_count&&(cards.length?cards.every(l=>l.phase9_support_kind===g.phase9_support_kind&&l.source_ids.every(id=>g.source_ids.includes(id))):g.phase9_support_kind==="no_topic_evidence")&&Object.hasOwn(stats,g.phase9_support_kind),"Phase 9 group count/evidence mismatch "+key);
      assert(g.publication_ready===false&&g.content_verified===false&&g.verified_for_2026_2027===false&&g.documented_trimester===null&&g.source_ids.every(id=>v9.sources[id]),"Phase 9 invalid approval/sources");stats[g.phase9_support_kind]++;
    }
    const classificationKeys=new Set();
    for(const g of v9.classification_audit){
      const ref=read("data/curriculum-reference/"+g.grade_id+".json");
      const sec=ref.sections.find(s=>s.class_key===g.class_key&&s.section_code===g.section_code);
      const key=g.class_key;
      assert(["3-secondary","baccalaureate"].includes(g.grade_id)&&sec&&sec.section_code!=="SPORT"&&!sec.subjects.some(s=>/turc|تركي/i.test(s.name_fr+" "+s.name_ar))&&!classificationKeys.has(key)&&g.status==="possible_optional_subject_absent_from_reference_index"&&g.publication_ready===false&&g.verified_for_2026_2027===false&&g.source_ids.every(id=>v9.sources[id]),"Invalid separate optional classification gap");classificationKeys.add(key);
    }
    const s=v9.summary;
    assert(seen.size===prior.size&&ledger.length===s.target_groups&&s.official_topic_verification_pending===ledger.length&&stats.topic_focused_partial_support===s.topic_supported_groups&&stats.assessment_method_only===s.method_only_groups&&stats.no_topic_evidence===s.without_activities&&v9Extra.length===s.new_cards&&Object.keys(v9.modules).length===s.new_modules&&classificationKeys.size===s.potential_optional_classification_gaps&&s.official_curriculum_coverage===null,"Phase 9 summary mismatch");
    assert(v9Extra.every(l=>seen.has(l.class_key+":"+l.subject_code)),"Phase 9 card without ledger entry");
  }
  if(v10){
    assert(v10.preview_only===true&&!v10.publication_ready&&!v10.official_full_coverage_verified&&!v10.verified_for_2026_2027&&v10.documented_trimester===null,"Phase 10 must remain unapproved");
    const math=all.filter(l=>["3-secondary","baccalaureate"].includes(l.grade_id)&&l.subject_code==="MATH"&&!l.supplementary_evidence&&!l.historical_plan);
    const expected=new Map(math.map(l=>[l.reference_id,l])), seen=new Set(), groups=new Set(), stats={historical_single_term:0,historical_multi_term:0,scope_mismatch_review:0};
    for(const t of v10.term_audit){
      const l=expected.get(t.reference_id);
      assert(l&&!seen.has(t.reference_id)&&l.title===t.title&&l.class_key===t.class_key&&l.grade_id===t.grade_id&&l.section_code===t.section_code&&l.source_order===t.source_order,"Invalid historical mapping "+t.reference_id);
      seen.add(t.reference_id);groups.add(t.class_key);
      const terms=t.historical_terms;
      assert(Array.isArray(terms)&&terms.every((n,i)=>[1,2,3].includes(n)&&(!i||n>terms[i-1]))&&t.status===(terms.length===0?"scope_mismatch_review":terms.length===1?"historical_single_term":"historical_multi_term")&&t.source_ids.length&&t.source_ids.every(id=>v10.sources[id])&&v10.sources[t.source_ids[0]].role.startsWith("historical_ministry_plan")&&t.note&&t.source_locator&&t.documented_trimester===null&&!t.verified_for_2026_2027&&!t.publication_ready&&l.documented_trimester===null&&l.suggested_trimester===null,"Historical term must not certify current term");
      stats[t.status]++;
    }
    const optionKeys=new Set(), oldOptions=new Set(v9.classification_audit.map(g=>g.class_key));
    for(const g of v10.optional_audit){
      const prior=v9.classification_audit.find(x=>x.class_key===g.class_key);
      const bac=g.grade_id==="baccalaureate", count=v10Extra.filter(l=>l.class_key===g.class_key).length;
      assert(prior&&g.grade_id===prior.grade_id&&g.section_code===prior.section_code&&!optionKeys.has(g.class_key)&&g.subject_code==="TURC"&&g.new_cards===count&&count===(bac?8:0)&&g.status===(bac?"exam_supported_partial_optional_review":"classification_candidate_no_grade_specific_programme")&&g.source_ids.every(id=>v10.sources[id])&&g.documented_trimester===null&&!g.verified_for_2026_2027&&!g.publication_ready,"Invalid option audit");
      optionKeys.add(g.class_key);
    }
    const s=v10.summary;
    assert(seen.size===expected.size&&seen.size===s.reviewed&&groups.size===s.term_groups&&stats.historical_single_term===s.historical_single&&stats.historical_multi_term===s.historical_multi&&stats.scope_mismatch_review===s.scope_mismatch&&s.mapped===s.historical_single+s.historical_multi&&v10.term_audit.filter(t=>t.secondary_term_conflict).length===s.secondary_conflicts&&optionKeys.size===oldOptions.size&&optionKeys.size===s.optional_groups&&v10.optional_audit.filter(g=>g.new_cards>0).length===s.bac_supported&&v10.optional_audit.filter(g=>g.new_cards===0).length===s.third_pending&&v10Extra.length===s.new_cards&&Object.keys(v10.modules).length===s.new_modules&&s.current_term_verified===0&&s.official_curriculum_coverage===null,"Phase 10 summary mismatch");
  }
  if(v11){
    assert(v11.preview_only===true&&v11.publication_ready===false&&v11.official_full_coverage_verified===false&&v11.verified_for_2026_2027===false&&v11.documented_trimester===null,"Phase 11 must remain unapproved");
    const expected=new Map(all.filter(l=>["3-secondary","baccalaureate"].includes(l.grade_id)&&["PHYS","SVT","BIO","ALGO","STI","TECHNO","INFO"].includes(l.subject_code)).map(l=>[l.reference_id,l]));
    const seen=new Set(),groups=new Set(),stats={};
    const allowed=["historical_term_candidate","historical_scope_only","official_textbook_topic_match","current_year_mirror_scope_match","secondary_scope_supported","secondary_term_candidate","needs_scope_review","not_reverified_this_stage"];
    const terms=a=>Array.isArray(a)&&a.every((n,i)=>[1,2,3].includes(n)&&(!i||n>a[i-1]));
    for(const t of v11.science_audit){
      const l=expected.get(t.reference_id);
      assert(l&&!seen.has(t.reference_id)&&["lesson_id","grade_id","section_code","class_key","subject_code","title","source_order"].every(k=>l[k]===t[k]),"Invalid Phase 11 mapping "+t.reference_id);
      assert(t.is_new===l.lesson_id.startsWith("draft-v11:")&&allowed.includes(t.status)&&t.discipline&&t.note&&t.source_locator&&terms(t.historical_terms)&&terms(t.secondary_terms)&&t.documented_trimester===null&&t.verified_for_2026_2027===false&&t.publication_ready===false&&l.documented_trimester===null&&l.suggested_trimester===null,"Invalid Phase 11 approval or period");
      const roles=t.source_ids.map(id=>v11.sources[id]?.role);
      assert(roles.every(Boolean)&&roles.every((role,i)=>v11.sources[t.source_ids[i]].url.startsWith("https://"))&&(t.status==="not_reverified_this_stage"?roles.length===0:roles.length>0),"Phase 11 source required");
      assert((t.historical_terms.length>0)===(t.status==="historical_term_candidate")&&(!t.historical_terms.length||roles[0].startsWith("historical_"))&&(!t.secondary_terms.length||roles.includes("secondary_teacher_plan_undated"))&&(!t.secondary_term_conflict||t.historical_terms.length&&t.secondary_terms.length&&!t.historical_terms.some(n=>t.secondary_terms.includes(n))),"Phase 11 term evidence mismatch");
      assert(t.status!=="official_textbook_topic_match"||roles[0]==="official_cnp_textbook_topic","CNP topic cannot be inferred");
      assert(t.status!=="current_year_mirror_scope_match"||roles[0]==="current_year_ministry_attributed_mirror","Mirror cannot certify an official programme");
      seen.add(t.reference_id);groups.add(t.class_key+":"+t.subject_code);stats[t.status]=(stats[t.status]??0)+1;
    }
    const s=v11.summary,sp=v11.sport_specialty;
    assert(seen.size===expected.size&&s.reviewed===seen.size&&s.previous_science_cards===seen.size-v11Extra.length&&s.new_cards===v11Extra.length&&Object.keys(v11.modules).length===v11Extra.length&&s.groups===groups.size&&Object.keys(stats).length===Object.keys(s.by_status).length&&Object.keys(stats).every(k=>stats[k]===s.by_status[k])&&s.historical_mapped===v11.science_audit.filter(t=>t.historical_terms.length).length&&s.secondary_mapped===v11.science_audit.filter(t=>t.secondary_terms.length).length&&s.secondary_conflicts===v11.science_audit.filter(t=>t.secondary_term_conflict).length&&s.current_term_verified===0&&s.official_curriculum_coverage===null,"Phase 11 summary mismatch");
    assert(sp.grade_id==="3-secondary"&&sp.section_code==="SPORT"&&sp.subject_code==="SPORTSPEC"&&sp.status==="no_grade_specific_topic_evidence"&&sp.documented_trimester===null&&!sp.publication_ready&&!sp.verified_for_2026_2027&&sp.source_ids.every(id=>v11.sources[id])&&!all.some(l=>l.grade_id===sp.grade_id&&l.section_code===sp.section_code&&l.subject_code===sp.subject_code),"Do not equate EPS and sports specialty");
  }
  return {publication_ready:false,preview_only:true,lessons:all,consolidation_stations:v3.consolidation_stations,...(v8?{gap_audit:v8.gap_audit,gap_summary:v8.summary}:{}),...(v9?{phase9_gap_audit:v9.phase9_gap_audit,phase9_summary:v9.summary,classification_audit:v9.classification_audit}: {}),...(v10?{phase10_term_audit:v10.term_audit,phase10_optional_audit:v10.optional_audit,phase10_summary:v10.summary,phase10_sources:v10.sources}:{}),...(v11?{phase11_audit:v11.science_audit,phase11_summary:v11.summary,phase11_sources:v11.sources,phase11_specialty:v11.sport_specialty}:{})};
}

/** Build a real app-shaped sample only where a separate trimester suggestion exists.
 * No guesses for other lessons, and no conversion of the 6 periods into 3 trimesters. */
export function buildPreviewPayloads(catalog) {
  const results = new Map();
  for (const l of catalog.lessons) {
    if (l.suggested_trimester==null) continue;
    assert(l.documented_trimester===null && l.suggested_trimester_source?.role.includes("supplementary"),"Preview does not certify terms");
    assert(l.section_code==="TC","Unverified branch-specific runtime grouping");
    if(!results.has(l.grade_id)) results.set(l.grade_id,{
      platform:"Rafiqi Smart",level_id:l.level_id,level_name:l.level_name,preview_only:true,
      documentation:{schema_version:"preview-v3",audit_date:"2026-12-31",target_school_year:"2026-2027",status:"preview_only",publication_ready:false,official_full_coverage_verified:false},
      trimesters:trimNames.map((name,i)=>({trimester_number:i+1,trimester_name:name,subjects:[]})),
    });
    const raw=results.get(l.grade_id),term=raw.trimesters[l.suggested_trimester-1];
    let sub=term.subjects.find(s=>s.subject_id===l.subject_id);
    if(!sub){sub={subject_id:l.subject_id,subject_name:l.subject_name,lessons:[]};term.subjects.push(sub);}
    sub.lessons.push({
      lesson_id:l.lesson_id,title:l.title,core_concepts:l.core_concepts,key_rule:l.key_rule,trimester:l.suggested_trimester,
      source_id:l.historical_source?"cnp_historical_guide":"index",source_type:"historical_or_secondary_reference",
      source_title:l.historical_source?.title??"Tunisian Official Curriculum — Israaelhouch (CC BY 4.0)",
      source_url:l.historical_source?.url??l.reference_source.url,source_year:null,source_page:l.historical_source?.pages.join(", ")??null,
      curriculum_status:"reference_topic_supported",documented_trimester:null,trimester_status:"proposed",
      verified_for_2026_2027:false,content_verified:false,teaching_language:l.teaching_language,
      verification_note:"معاينة محلية فقط. الثلاثي اقتراح من مصدر مساند، وليس قراراً رسمياً.",
    });
  }
  return [...results].map(([grade_id,raw])=>{
    const level=grades.get(grade_id);
    assert(!validateCurriculumJsonPayload(raw).valid,"Preview import guard failed");
    const grade=buildGradeFromCorrige({id:grade_id,levelId:level.levelId,shortLabel:level.shortLabel,badge:"معاينة محلية",description:"غير منشور",gradient:"from-emerald-500 to-teal-600",rawOverride:raw});
    const tutorLessons=grade.subjects.flatMap(s=>s.trimesters.flatMap(t=>t.lessons.map(l=>({
      lesson_id:l.lesson_id, payload:toTutorLessonPayload(l), badge:getLessonVerificationBadge(l).label
    }))));
    return {grade_id,raw,grade,tutorLessons};
  });
}

const e=(s)=>String(s??"").replace(/[&<>"']/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
const dir=(l)=>l.teaching_language==="ar"?"rtl":"ltr";
const languageLabels={
 ar:["المفاهيم الأساسية","مثال","تمرّن","إظهار الإصلاح"],fr:["Notions clés","Exemple","Exercice","Afficher la correction"],en:["Key concepts","Example","Practice","Show answer"],
 de:["Schlüsselbegriffe","Beispiel","Übung","Lösung anzeigen"],es:["Conceptos clave","Ejemplo","Ejercicio","Ver solución"],it:["Concetti chiave","Esempio","Esercizio","Mostra soluzione"],ru:["Основные понятия","Пример","Упражнение","Показать ответ"],zh:["核心概念","例子","练习","显示答案"],pt:["Conceitos-chave","Exemplo","Exercício","Mostrar resposta"],tr:["Temel kavramlar","Örnek","Alıştırma","Yanıtı göster"]
};
const safeSource=(url)=>typeof url==="string"&&/^https:\/\/(?:www\.)?(?:cnp\.com\.tn|github\.com|feridaroundtheworld\.com|classi\.tn|clicksschool\.com|lapresse\.tn|who\.int|gobac\.tn|algorithmefacile\.tn|mathinfo\.tn|education\.gov\.tn|orientini\.com|emploi\.nat\.tn|constitutionnet\.org|un\.org|sdgs\.un\.org|algopython\.tn|jort\.tn|mjs\.tn|media\.almouin\.com|abderrazekmkaouar\.wixsite\.com|scribd\.com|fr\.scribd\.com|examens\.tn|ecoles\.com\.tn|tawjih\.tn|bac\.mourajaa\.com|sfax2\.edunet\.tn|docsity\.com|page-svt-benguerdene-91\.webself\.net|missioncarthage\.tn|jurisitetunisie\.com|sport\.tn)(?:\/|$)/.test(url);
function link(url,label){return safeSource(url)?`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`:e(label);}

export function renderReviewHtml(catalog) {
  const previews=buildPreviewPayloads(catalog), tutorById=new Map(previews.flatMap(p=>p.tutorLessons.map(t=>[t.lesson_id,t])));
  const levels=[...new Map(catalog.lessons.map(l=>[l.grade_id,l.level_name]))];
  const options=levels.map(([id,name])=>`<option value="${e(id)}">${e(name)}</option>`).join("");
  const subjects=[...new Map(catalog.lessons.map(l=>[l.subject_code,l.subject_name]))];
  const branchOptions=[...new Map(catalog.lessons.map(l=>[l.section_code,l.section_name]))].map(([id,name])=>`<option value="${e(id)}">${e(name)}</option>`).join("");
  const subjectOptions=subjects.map(([id,name])=>`<option value="${e(id)}">${e(name)}</option>`).join("");
  const termMap=new Map((catalog.phase10_term_audit??[]).map(t=>[t.reference_id,t]));
  const scienceMap=new Map((catalog.phase11_audit??[]).map(t=>[t.reference_id,t]));
  const scienceLabels={historical_term_candidate:"ثلاثي تاريخي مرشح",historical_scope_only:"نطاق تاريخي فقط",official_textbook_topic_match:"مطابقة فهرس CNP الرسمي",current_year_mirror_scope_match:"نسخة سبتمبر 2026 غير مصادق عليها",secondary_scope_supported:"دعم موضوعي مساند",secondary_term_candidate:"ثلاثي مرشح من مدرس",needs_scope_review:"اختلاف نطاق — تحقق مطلوب",not_reverified_this_stage:"لم تُعد المطابقة في هذه المرحلة"};
  const cards=catalog.lessons.map(l=>{
    const historical=termMap.get(l.reference_id),science=scienceMap.get(l.reference_id);
    const guide=l.historical_source, tutor=tutorById.get(l.lesson_id), labels=languageLabels[l.teaching_language]??languageLabels.en;
    return `<article class="lesson" data-grade="${e(l.grade_id)}" data-subject="${e(l.subject_code)}" data-branch="${e(l.section_code)}" data-science-status="${e(science?.status??"outside")}" data-science-historical="${e(science?.historical_terms.join(",")??"")}" data-science-secondary="${e(science?.secondary_terms.join(",")??"")}" data-support="${e(l.lesson_id.startsWith("draft-v11:")?"phase11":l.lesson_id.startsWith("draft-v10:")?"phase10":l.phase9_support_kind??"prior")}" data-historical-term="${e(historical?.historical_terms.join(",")??"")}" data-historical-status="${e(historical?.status??"unmapped")}" data-evidence="${l.supplementary_evidence?"supplement":l.historical_plan?"historical":"index"}" data-period="${e(l.historical_period??"none")}" data-term="${e(l.suggested_trimester??"none")}" data-subdiscipline="${e(l.proposed_subdiscipline??(l.subject_code==="HIST"?"history":l.subject_code==="GEO"?"geography":"other"))}" data-applicability="${l.rotation_status?"rotation":l.current_geography_applicability?"geo-review":l.applicability_status==="optional_language_review"?"optional":l.applicability_status==="optional_subject_review"?"option-subject":"other"}">
      <div class="meta">${e(l.level_name)} · ${e(l.section_name)} · <bdi>${e(l.subject_name)}</bdi></div>
      <h2 lang="${e(l.teaching_language)}" dir="${dir(l)}">${e(l.title)}</h2>
      <div class="chips">${science?'<span>'+e(scienceLabels[science.status])+'</span>'+ (science.historical_terms.length?'<span>تاريخي مرشح: '+e(science.historical_terms.join("، "))+'</span>':'')+(science.secondary_terms.length?'<span>موقع مدرس: '+e(science.secondary_terms.join("، "))+'</span>':'')+(science.secondary_term_conflict?'<span>تعارض مصادر</span>':''):""}${historical?"<span>"+(historical.historical_terms.length?"توزيع تاريخي 2024: "+e(historical.historical_terms.join("، ")):"اختلاف نطاق — تحقق مطلوب")+"</span>":""}${historical?.secondary_term_conflict?"<span>تعارض مصدر مساند</span>":""}${l.reference_theme&&!l.reference_period?`<span>المحور: ${e(l.reference_theme)}</span>`:""}${l.supplementary_evidence?'<span>محور مستقل عن الفهرس</span>':""}${l.reference_period&&!l.historical_period?`<span>فترة في الفهرس: ${l.reference_period}</span>`:""}${l.historical_plan?`<span>${l.historical_plan.conflict?"توزيع تاريخي متعارض":"ثلاثي تاريخي فقط: "+l.historical_plan.trimester}</span>`:""}${l.historical_period?`<span>فترة الدليل التاريخي: ${l.historical_period}</span>`:""}<span>${l.suggested_trimester?`ثلاثي مقترح: ${l.suggested_trimester}`:"الثلاثي غير مثبت"}</span> <span>مسودة معروضة — غير معتمدة</span>${l.applicability_status==="optional_language_review"?'<span>لغة اختيارية — تحقق مطلوب</span>':""}${l.applicability_status==="optional_subject_review"?'<span>مادة اختيارية — تحقق مطلوب</span>':""}${l.phase9_support_kind==="assessment_method_only"?'<span>منهجية تقييم فقط — ليس عنوان درس مثبتاً</span>':l.phase9_support_kind==="topic_focused_partial_support"?'<span>دعم موضوعي جزئي — غير معتمد</span>':""}${l.rotation_status?'<span>محور تداول غير محسوم</span>':""}</div>
      ${l.activity_type==="independent_reading_activity_not_textbook_text"?'<p class="notice">نشاط قراءة أو لغة أصلي مستقل؛ لا يمثّل محتوى النص المدرسي.</p>':""}
      ${l.shared_activity_id?'<p class="notice">نشاط أساسي أصلي قصير؛ قد يشترك بين عناوين متقاربة، ويحتاج إلى مراجعة العمق الخاص بكل شعبة.</p>':""}
      ${l.classification_note?`<p class="notice">${e(l.classification_note)}</p>`:""}
      <div lang="${e(l.teaching_language)}" dir="${dir(l)}"><p><strong>${labels[0]}:</strong> ${e(l.core_concepts.join(" · "))}</p>
      <p>${e(l.key_rule)}</p><div class="example"><strong>${labels[1]}</strong><p>${e(l.worked_example)}</p></div>
      <div class="practice"><strong>${labels[2]}</strong><p>${e(l.practice.question)}</p>
      <details><summary>${labels[3]}</summary><p>${e(l.practice.answer)}</p></details></div></div>
      <details class="sources"><summary>المراجع وحالة التحقق</summary><p>${link(l.reference_source.url,l.historical_plan?"توزيع تاريخي مخفف – نسخة Classi.tn":l.supplementary_evidence?l.supplementary_evidence.title:"فهرس Israaelhouch (CC BY 4.0)")}</p>
      ${l.supplementary_evidence?`<p>${e(l.supplementary_evidence.note)}${l.supplementary_evidence.pages?" الصفحات: "+e(l.supplementary_evidence.pages.join("، ")):""}</p>`:""}
      ${historical?"<p>"+e(historical.note)+"</p>"+historical.source_ids.map(id=>"<p>"+link(catalog.phase10_sources[id].url,catalog.phase10_sources[id].title)+" — "+e(historical.source_locator)+"</p>").join(""):""}
      ${science?'<p>'+e(science.note)+'</p>'+science.source_ids.map(id=>'<p>'+link(catalog.phase11_sources[id].url,catalog.phase11_sources[id].title)+' — '+e(science.source_locator)+' · '+e(catalog.phase11_sources[id].note)+'</p>').join(""):""}
      ${l.additional_sources.map(source=>`<p>${link(source.url,source.title)} — ${e(source.note)}</p>`).join("")}
      ${l.historical_plan?`<p>الصفحات: ${e(l.historical_plan.pages.join("، "))}. ${e(l.historical_plan.note)}</p>`:""}
      ${guide?`<p>${link(guide.url+"#page="+guide.pages[0],"دليل المدرس – المركز الوطني البيداغوجي")}، صفحات الدليل: ${e(guide.pages.join("، "))}. ${guide.student_book_page?`صفحة كتاب المتعلم المشار إليها: ${guide.student_book_page}.`:"صفحة كتاب المتعلم غير مثبتة."}</p><p dir="ltr" lang="en">${e(guide.note)}</p>`:""}
      ${l.suggested_trimester_source?`<p>${link(l.suggested_trimester_source.url,"مصدر مساند للثلاثي المقترح")} (غير رسمي).</p>`:""}
      ${tutor?`<p>هذه البطاقة للعرض والمراجعة فقط، ولا تُرسل إلى المساعد ولا تُفعّل ضمن المنهج. ${e(tutor.badge)}.</p>`:""}<p><code dir="ltr">${e(l.reference_id)}</code></p></details>
    </article>`;
  }).join("");
  const gapLedger=catalog.gap_audit?'<section class="gap-ledger"><details><summary>سجل المواد بلا عناوين في الفهرس: '+catalog.gap_summary.target_groups+' مجموعة</summary><p>'+catalog.gap_summary.new_groups+' مجموعات أضيف لها دعم أولي جديد، '+catalog.gap_summary.previous_groups+' لها دعم سابق، '+catalog.gap_summary.unresolved_groups+' ما زالت دون دليل على موضوعات. هذه أعداد مجموعات وليست نسبة تغطية رسمية؛ الثلاثي غير مثبت للجميع.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>المادة</th><th>المسودات السابقة / الجديدة</th><th>حالة التحقق</th></tr></thead><tbody>'+catalog.gap_audit.map(g=>'<tr><td>'+e(g.grade_name_ar)+' · '+e(g.section_name_ar)+'</td><td>'+e(g.subject_name_ar)+(g.indexed_optional?" (اختيارية حسب الفهرس)":"")+'</td><td>'+g.previous_supplement_count+' / '+g.new_supplement_count+'</td><td>'+(g.status==="no_topic_evidence"?"لا دليل على عناوين الدروس":g.status==="previous_partial_support"?"دعم سابق جزئي":"دعم جديد جزئي")+'</td></tr>').join("")+'</tbody></table></div></details></section>':"";
  const v9Ledger=catalog.phase9_gap_audit?'<section class="gap-ledger"><details><summary>المرحلة التاسعة — مراجعة '+catalog.phase9_summary.target_groups+' فجوة سابقة</summary><p>'+catalog.phase9_summary.topic_supported_groups+' دعم موضوعي جزئي، '+catalog.phase9_summary.method_only_groups+' منهجية تقييم فقط، '+catalog.phase9_summary.without_activities+' دون أنشطة. لا يزال البرنامج الرسمي الحالي غير مثبت لجميع المجموعات؛ لا تحسب كنسبة تغطية.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>المادة</th><th>الأنشطة الجديدة</th><th>نوع الدعم</th></tr></thead><tbody>'+catalog.phase9_gap_audit.map(g=>'<tr><td>'+e(g.grade_name_ar)+' · '+e(g.section_name_ar)+'</td><td>'+e(g.subject_name_ar)+(g.indexed_optional?' (اختيارية حسب الفهرس)':'')+'</td><td>'+g.phase9_supplement_count+'</td><td>'+(g.phase9_support_kind==="assessment_method_only"?"منهجية تقييم فقط":g.phase9_support_kind==="topic_focused_partial_support"?"دعم موضوعي جزئي":"لا دليل خاص بالمستوى")+'</td></tr>').join("")+'</tbody></table></div></details><details><summary>فجوات تصنيف مستقلة — '+catalog.classification_audit.length+' خيار لغة تركية محتمل غائب من الفهرس</summary><p>مصدر توجيه تكميلي 2026؛ لا يعني أن الخيار متاح في كل معهد. لم تُضف دروس أو معرفات في المرحلة التاسعة، ولا تدخل في مقام 108 مجموعة.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>الخيار المحتمل</th></tr></thead><tbody>'+catalog.classification_audit.map(g=>'<tr><td>'+e(g.grade_name_ar)+' · '+e(g.section_name_ar)+'</td><td>'+e(g.subject_name_ar)+'</td></tr>').join("")+'</tbody></table></div></details></section>':"";
  const v11Ledger=(()=>{
    if(!catalog.phase11_summary)return "";
    const s=catalog.phase11_summary, groups=new Map();
    for(const t of catalog.phase11_audit){const k=t.class_key+":"+t.subject_code;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}
    const rows=[...groups.values()].map(ts=>'<tr><td>'+e(ts[0].grade_id==="3-secondary"?"الثالثة ثانوي":"البكالوريا")+' · '+e(catalog.lessons.find(l=>l.class_key===ts[0].class_key)?.section_name)+'</td><td>'+e(ts[0].subject_code)+'</td><td>'+ts.length+'</td><td>'+ts.filter(t=>t.is_new).length+'</td><td>'+[1,2,3].map(n=>ts.filter(t=>t.historical_terms.includes(n)).length).join(" / ")+'</td><td>'+[1,2,3].map(n=>ts.filter(t=>t.secondary_terms.includes(n)).length).join(" / ")+'</td><td>'+e([...new Set(ts.map(t=>scienceLabels[t.status]))].join("؛ "))+'</td></tr>').join("");
    return '<section class="gap-ledger"><details open><summary>المرحلة الحادية عشرة — تدقيق العلوم والإعلامية والتكنولوجيا</summary><p>'+s.previous_science_cards+' بطاقة سابقة، '+s.new_cards+' أنشطة جديدة، '+s.historical_mapped+' مطابقة تاريخية مرشحة و'+s.secondary_mapped+' مرشحة من مواقع مدرسين. لا ثلاثي حالي مثبت. الفئات قد تتداخل؛ الأرقام ليست نسبة تغطية رسمية.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>المادة</th><th>البطاقات</th><th>جديد</th><th>تاريخي 1 / 2 / 3</th><th>مساند 1 / 2 / 3</th><th>الحالة</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>'+e(catalog.phase11_specialty.note)+'</p><p>'+Object.values(catalog.phase11_sources).map(src=>link(src.url,src.title)).join(" · ")+'</p></details></section>';
  })();
  const v10Ledger=(()=>{
    if(!catalog.phase10_summary)return "";
    const s=catalog.phase10_summary, groups=new Map();
    for(const t of catalog.phase10_term_audit){
      if(!groups.has(t.class_key))groups.set(t.class_key,[]);
      groups.get(t.class_key).push(t);
    }
    const rows=[...groups.values()].map(ts=>"<tr><td>"+e(ts[0].grade_id==="3-secondary"?"الثالثة ثانوي":"البكالوريا")+" · "+e(catalog.lessons.find(l=>l.class_key===ts[0].class_key)?.section_name)+"</td><td>"+ts.length+"</td><td>"+[1,2,3].map(n=>ts.filter(t=>t.historical_terms.includes(n)).length).join("</td><td>")+"</td><td>"+ts.filter(t=>t.historical_terms.length>1).length+"</td><td>"+ts.filter(t=>!t.historical_terms.length).length+"</td></tr>").join("");
    return '<section class="gap-ledger"><details open><summary>المرحلة العاشرة — توزيع رياضيات تاريخي فقط (سبتمبر 2024)</summary><p>'+s.mapped+' من '+s.reviewed+' عنواناً مطابقاً جزئياً أو كلياً للتوزيع التاريخي، منها '+s.historical_multi+' متعددة الثلاثيات؛ '+s.scope_mismatch+' اختلاف نطاق، '+s.secondary_conflicts+' تعارض مع موقع مدرّس. لا يُثبت أي ثلاثي حالي. الأعمدة 1–3 تتداخل للموضوعات الممتدة.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>عناوين</th><th>ث1</th><th>ث2</th><th>ث3</th><th>متعدد</th><th>اختلاف</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>'+["math24","math24b","mathsi24","mathsc","mathtech"].map(id=>link(catalog.phase10_sources[id].url,catalog.phase10_sources[id].title)).join(" · ")+'</p></details><details><summary>التركية: 48 نشاطاً أصلياً للبكالوريا — اختيارية محتملة</summary><p>دعم مهارات امتحان 2026 و2020؛ لا برنامج معتمد أو توزيع حالي. لم يُضف محتوى للثالثة.</p><div class="gap-table"><table><thead><tr><th>المستوى والشعبة</th><th>الأنشطة</th><th>الحالة</th></tr></thead><tbody>'+catalog.phase10_optional_audit.map(g=>'<tr><td>'+e(g.grade_name_ar)+' · '+e(g.section_name_ar)+'</td><td>'+g.new_cards+'</td><td>'+e(g.note)+'</td></tr>').join("")+'</tbody></table></div><p>'+["turc26","turc20","opt26","presse26","lang18"].map(id=>link(catalog.phase10_sources[id].url,catalog.phase10_sources[id].title)).join(" · ")+'</p></details></section>';
  })();
  const stations=catalog.consolidation_stations.map(s=>`<article class="station"><h3>الفترة ${s.guide_period}: ${e(s.title)}</h3><p>${e(s.objective)}</p><p>${e(s.practice.question)}</p><details><summary>إظهار الإصلاح</summary><p>${e(s.practice.answer)}</p></details></article>`).join("");
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>رفيقي سمارت — مراجعة المناهج</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eff5f4;color:#18322e;font:16px/1.65 system-ui,sans-serif}main{max-width:980px;margin:auto;padding:20px}header{background:#123c36;color:white;border-radius:18px;padding:22px;margin-bottom:16px}h1{font-size:25px;margin:0 0 6px}header p{margin:6px 0;color:#d7e9e4}.notice{background:#fff3d2;color:#694900;padding:11px 13px;border-radius:10px;line-height:1.5}.filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;background:white;padding:12px;border-radius:14px;margin:14px 0;position:sticky;top:0;z-index:1;border:1px solid #d4e4df}label{font-size:13px;display:block}input,select{width:100%;font:inherit;color:#173b35;padding:9px;border:1px solid #bdd4cd;border-radius:8px;background:white}article{background:#fff;border:1px solid #d2e3dd;padding:17px;border-radius:14px;margin:12px 0}.meta{color:#55736b;font-size:13px}h2{font-size:20px;margin:6px 0 10px;line-height:1.45}.chips{display:flex;gap:6px;flex-wrap:wrap}.chips span{border:1px solid #c5dcd4;background:#f2fbf8;color:#27584d;padding:2px 8px;font-size:12px;border-radius:12px}.example,.practice{border-radius:10px;padding:12px;background:#eef8f4;margin:10px 0}.practice{background:#f7f4ed}.example p,.practice p{margin:4px 0 0}summary{cursor:pointer;color:#17684e;font-weight:650}details p{margin:8px 0}a{color:#16684e}code{overflow-wrap:anywhere}.sources{font-size:13px}#count{color:#40605a}.gap-ledger{background:white;border:1px solid #d2e3dd;padding:14px;border-radius:12px}.gap-table{overflow-x:auto;max-width:100%}.gap-table table{border-collapse:collapse;width:100%;font-size:14px}.gap-table th,.gap-table td{text-align:start;border-bottom:1px solid #d2e3dd;padding:8px;vertical-align:top}#empty{padding:14px;background:white;border-radius:8px}[hidden]{display:none!important}@media(max-width:700px){main{padding:12px}.filters{grid-template-columns:1fr 1fr;position:static}.filters label:first-child{grid-column:1/-1}header{padding:18px}h1{font-size:22px}h2{font-size:18px}}
</style></head><body><main><header><h1>رفيقي سمارت | مسودات المناهج للطلاب</h1><p>${catalog.lessons.length} مسودة درس عبر ${levels.length} مستويات · ${catalog.consolidation_stations.length} أنشطة مراجعة للثانية ابتدائي</p><div class="notice"><strong>تنبيه للطلاب والأولياء:</strong> هذه مواد أولية للمراجعة والتجربة، وليست برنامجاً رسمياً أو تغطية كاملة للسنة. قد تنقص مواد أو شعب، والثلاثيات المقترحة غير مثبتة. لم تُعتمد هذه المسودات رسمياً لعام 2026-2027، ولا تدخل في المنهج النشط أو المساعد الذكي.</div><p><a href="/">العودة إلى دروس المنهج النشط</a></p></header>${v11Ledger}${v10Ledger}${v9Ledger}${gapLedger}
<section class="filters" aria-label="البحث والتصفية"><label>بحث في العناوين أو الدروس<input id="search" type="search" placeholder="مثال: الأعداد"></label><label>المستوى<select id="grade"><option value="">جميع المستويات</option>${options}</select></label><label>الشعبة<select id="branch"><option value="">جميع الشعب</option>${branchOptions}</select></label><label>المادة<select id="subject"><option value="">جميع المواد</option>${subjectOptions}</select></label><label>فترة الدليل<select id="period"><option value="">كل الفترات</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}">الفترة ${n}</option>`).join("")}<option value="none">غير محددة</option></select></label><label>الثلاثي المقترح<select id="term"><option value="">الجميع</option>${[1,2,3].map(n=>`<option value="${n}">الثلاثي ${n}</option>`).join("")}<option value="none">غير مثبت</option></select></label>${catalog.phase10_summary?'<label>ثلاثي الرياضيات التاريخي 2024<select id="historicalTerm"><option value="">الجميع</option><option value="mapped">مطابق تاريخياً</option><option value="1">الثلاثي 1 (تاريخي)</option><option value="2">الثلاثي 2 (تاريخي)</option><option value="3">الثلاثي 3 (تاريخي)</option><option value="multi">أكثر من ثلاثي</option><option value="scope_mismatch_review">اختلاف نطاق</option><option value="unmapped">دون مطابقة تاريخية جديدة</option></select></label>':""}${catalog.phase11_summary?'<label>تدقيق العلوم<select id="scienceAudit"><option value="">الجميع</option>'+Object.entries(scienceLabels).map(([k,v])=>'<option value="'+e(k)+'">'+e(v)+'</option>').join("")+'</select></label><label>ثلاثي العلوم المرشح<select id="scienceTerm"><option value="">الجميع</option>'+[1,2,3].map(n=>'<option value="h'+n+'">تاريخي '+n+'</option><option value="s'+n+'">مساند '+n+'</option>').join("")+'<option value="none">دون ثلاثي مرشح</option></select></label>':""}<label>نوع المرجع<select id="evidence"><option value="">جميع المراجع</option><option value="index">عناوين الفهرس</option><option value="historical">ملحق تاريخي سابق</option><option value="supplement">محاور مستقلة جديدة</option></select></label>${catalog.phase9_gap_audit?'<label>دليل المراحل<select id="support"><option value="">الجميع</option><option value="topic_focused_partial_support">دعم موضوعي جزئي</option><option value="assessment_method_only">منهجية تقييم فقط</option><option value="prior">قبل المرحلة التاسعة</option>'+(catalog.phase11_summary?'<option value="phase11">المرحلة الحادية عشرة — أنشطة العلوم</option>':"")+(catalog.phase10_summary?'<option value="phase10">المرحلة العاشرة — التركية</option>':"")+'</select></label>':""}<label>التصنيف الفرعي<select id="subdiscipline"><option value="">الكل</option><option value="history">تاريخ</option><option value="geography">جغرافيا</option></select></label><label>حالة التطبيق<select id="applicability"><option value="">جميع الحالات</option><option value="optional">لغات اختيارية</option>${catalog.gap_audit?'<option value="option-subject">مواد اختيارية</option>':""}<option value="rotation">تداول غير محسوم</option><option value="geo-review">جغرافيا تحتاج تحققاً</option><option value="other">بقية المسودات</option></select></label></section>
<p id="count" aria-live="polite">${catalog.lessons.length} درساً</p><p id="empty" hidden>لا توجد دروس تطابق البحث.</p><section id="lessons">${cards}</section><section id="stations"><h2>أنشطة توظيف ومراجعة — رياضيات الثانية ابتدائي</h2><p>ستة أنشطة أصلية إضافية، وليست دروساً مكررة.</p>${stations}</section>
<script>const search=document.getElementById('search'),grade=document.getElementById('grade'),subject=document.getElementById('subject'),branch=document.getElementById('branch'),evidence=document.getElementById('evidence'),period=document.getElementById('period'),term=document.getElementById('term'),applicability=document.getElementById('applicability'),subdiscipline=document.getElementById('subdiscipline'),support=document.getElementById('support'),historicalTerm=document.getElementById('historicalTerm'),scienceAudit=document.getElementById('scienceAudit'),scienceTerm=document.getElementById('scienceTerm'),cards=[...document.querySelectorAll('.lesson')];const norm=s=>s.normalize('NFKC').toLocaleLowerCase().trim();function update(){let count=0;const q=norm(search.value);for(const c of cards){const ok=(!q||norm(c.textContent).includes(q))&&(!grade.value||c.dataset.grade===grade.value)&&(!subject.value||c.dataset.subject===subject.value)&&(!branch.value||c.dataset.branch===branch.value)&&(!evidence.value||c.dataset.evidence===evidence.value)&&(!period.value||c.dataset.period===period.value)&&(!term.value||c.dataset.term===term.value)&&(!applicability?.value||c.dataset.applicability===applicability.value||(applicability.value==='geo-review'&&c.dataset.applicability==='rotation'))&&(!subdiscipline?.value||c.dataset.subdiscipline===subdiscipline.value)&&(!support?.value||c.dataset.support===support.value)&&(!scienceAudit?.value||c.dataset.scienceStatus===scienceAudit.value)&&(!scienceTerm?.value||(c.dataset.scienceStatus!=="outside"&&(scienceTerm.value==="none"?!c.dataset.scienceHistorical&&!c.dataset.scienceSecondary:scienceTerm.value[0]==="h"?c.dataset.scienceHistorical?.split(",").includes(scienceTerm.value[1]):c.dataset.scienceSecondary?.split(",").includes(scienceTerm.value[1]))))&&(!historicalTerm?.value||(historicalTerm.value==="mapped"?!!c.dataset.historicalTerm:historicalTerm.value==="multi"?c.dataset.historicalStatus==="historical_multi_term":["1","2","3"].includes(historicalTerm.value)?c.dataset.historicalTerm?.split(",").includes(historicalTerm.value):c.dataset.historicalStatus===historicalTerm.value));c.hidden=!ok;if(ok)count++;}document.getElementById('count').textContent=count+' درساً';document.getElementById('empty').hidden=count!==0;document.getElementById('stations').hidden=!!q||(!!grade.value&&grade.value!=='2-primary')||!!branch.value||!!applicability?.value||!!subdiscipline?.value||!!support?.value||!!historicalTerm?.value||!!scienceAudit?.value||!!scienceTerm?.value||!!period.value||!!term.value||!!evidence.value||(!!subject.value&&subject.value!=='MATH');}for(const el of [search,grade,subject,branch,evidence,period,term,applicability,subdiscipline,support,historicalTerm,scienceAudit,scienceTerm].filter(Boolean))el.addEventListener('input',update);</script>
</main></body></html>`;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const output=path.resolve(process.argv[2] || "/tmp/rafiqi-curriculum-review.html");
  if(!output.endsWith(".html") || output.startsWith(root+path.sep)) throw new Error("Write review HTML only outside the repository (never under public/data/src).");
  const catalog=buildReviewCatalog(), previews=buildPreviewPayloads(catalog);
  fs.writeFileSync(output,renderReviewHtml(catalog),"utf8");
  console.log(JSON.stringify({output,lessons:catalog.lessons.length,consolidation_stations:catalog.consolidation_stations.length,previewGradeCount:previews.length,tutorPayloads:previews.reduce((n,p)=>n+p.tutorLessons.length,0),publication_ready:false}));
}
