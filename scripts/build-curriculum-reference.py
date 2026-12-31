#!/usr/bin/env python3
"""Build a non-runtime reference and title-match audit, from the pinned CC BY index.

Usage: python scripts/build-curriculum-reference.py /path/to/upstream/data
Run from any directory. No network access, no writes to runtime curriculum files.
"""
import collections
import csv
import hashlib
import json
import pathlib
import re
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "data/curriculum-reference"
PINNED = {
    "curriculum_chapters.csv": "e0a81297f2a3ec6e2434414a5726ce2d1c3c1806",
    "curriculum_subjects.csv": "e26d0521965111536316e951cdb447af0705c491",
    "curriculum.json": "c47e97d01e4e0951679c71c97260238a42bc9e06",
}
SLUGS = dict(zip(
    ["1P","2P","3P","4P","5P","6P","7B","8B","9B","1S","2S","3S","BAC"],
    ["1-primary","2-primary","3-primary","4-primary","5-primary","6-primary","7-basic","8-basic","9-basic","1-secondary","2-secondary","3-secondary","baccalaureate"],
))
ATTRIBUTION = {
    "author": "Israaelhouch / israa-elhouch",
    "title": "Tunisian Official Curriculum (extracted index, 2026-10-09)",
    "repository_url": "https://github.com/Israaelhouch/tunisian-official-curriculum",
    "dataset_url": "https://huggingface.co/datasets/israa-elhouch/tunisian-official-curriculum",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0/",
    "adaptation": "Reorganized CSV metadata and original-title fields by platform grade/branch, adding reference IDs and review flags. No copied textbook lesson explanations or translations.",
    "pinned_git_blob_sha1": PINNED,
}
STATIC = {"6P": "6eme_primaire_corrige.json", "8B": "8eme_base_corrige.json", "1S": "1ere_secondaire_corrige.json"}
SIMPLE = {"ARAB":["arabic"],"FRAN":["french"],"ANGL":["english"],"MATH":["math"],"EVEIL":["science"],"PHYS":["physics","chemistry"],"SVT":["svt"],"TECHNO":["technology"],"INFO":["computer_science"],"ISLAM":["islamic_education","islamic_thinking"],"CIVIQ":["civic_education"],"HIST":["history"],"GEO":["geography"],"MUSIQ":["music"],"ARTPL":["arts"],"EPS":["physical_education"],"THEATRE":["theatre"]}
SEC2_BRANCH = {"SCI":"sciences","ECOSERV":"economie_services","TI":"technologies_info","LET":"lettres","SPORT":"sport"}
SEC2_MAP = {"ARAB":["2s_arabic"],"FRAN":["2s_french"],"ANGL":["2s_english"],"HIST":["2s_history"],"GEO":["2s_geography"],"ISLAM":["2s_islamic_civic"],"CIVIQ":["2s_islamic_civic"],"MATH":["2s_sci_math","2s_eco_math","2s_ti_math_physics"],"PHYS":["2s_sci_physics","2s_ti_math_physics"],"SVT":["2s_sci_svt"],"TECHNO":["2s_sci_tech","2s_ti_sti"],"INFO":["2s_ti_algo_python"],"ECO":["2s_eco_economie"],"GEST":["2s_eco_gestion"],"BIO":[],"EPS":[],"SPORTSPEC":[]}
DOMAIN = {("2s_islamic_civic","ISLAM"):"الإسلامية",("2s_islamic_civic","CIVIQ"):"المدنية",("2s_ti_math_physics","MATH"):"Maths",("2s_ti_math_physics","PHYS"):"Physique"}

def read_csv(p):
    with p.open(encoding="utf-8", newline="") as f: return list(csv.DictReader(f))

def dump(p, data):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def norm(s):
    s = unicodedata.normalize("NFC", s).casefold()
    # Remove only diacritics and punctuation/whitespace, retain letters and digits.
    return "".join(c for c in s if c.isalnum())

def repeats(rows, id_field):
    grouped=collections.defaultdict(list)
    for row in rows:
        key=norm(row["title"])
        if key: grouped[key].append(row)
    return [{"title":group[0]["title"],"ids":[r[id_field] for r in group],"status":"review_possible_intentional_repetition"} for group in grouped.values() if len(group)>1]

def main():
    source = pathlib.Path(sys.argv[1])
    for filename, expected in PINNED.items():
        content = (source/filename).read_bytes()
        actual = hashlib.sha1(b"blob "+str(len(content)).encode()+b"\0"+content).hexdigest()
        if actual != expected: raise ValueError(f"Changed source {filename}: {actual}")
    sj = json.loads((source/"curriculum.json").read_text())
    subjects = read_csv(source/"curriculum_subjects.csv")
    titles = read_csv(source/"curriculum_chapters.csv")
    by_subject = collections.defaultdict(list)
    for row in titles:
        key=(row["class_key"],row["subject_code"])
        ref_id=f'{row["class_key"]}:{row["subject_code"]}:{row["chapter_order"]}'
        by_subject[key].append({"reference_id":ref_id,"source_order":int(row["chapter_order"]),"title":row["chapter"],"source_theme":row["theme"] or None})
    if sum(map(len,by_subject.values())) != 2892: raise ValueError("Unexpected upstream chapter count")
    refs = {}
    for level in sj["levels"]:
        code=level["code"]
        entry={"schema_version":"reference-index-v2","level_code":code,"grade_id":SLUGS[code],"level_name_ar":level["name_ar"],"level_name_fr":level["name_fr"],"status":"secondary_index_needs_original_book_review","publication_ready":False,"official_full_coverage_verified":False,"verified_for_2026_2027":False,"documented_trimester":None,"attribution":ATTRIBUTION,"sections":[]}
        for section in level["sections"]:
            k=section["class_key"]
            sec={"class_key":k,"section_code":section["code"],"name_ar":section["name_ar"],"name_fr":section["name_fr"],"upstream_section_sources":section["sources"],"subjects":[]}
            for row in (r for r in subjects if r["class_key"]==k):
                chapters=by_subject[(k,row["subject_code"])]
                if len(chapters)!=int(row["chapter_count"]): raise ValueError(k)
                sec["subjects"].append({"subject_code":row["subject_code"],"name_ar":row["subject_ar"],"name_fr":row["subject_fr"],"language":row["language"],"optional":row["optional"]=="True","chapter_count":len(chapters),"status":"requires_title_review" if chapters else "no_titles_in_source_not_evidence_of_absence","chapters":chapters})
            entry["sections"].append(sec)
        dump(OUT/(SLUGS[code]+".json"),entry)
        refs[code]=entry
    # Compare exact normalized titles only; granularity differences are not omissions.
    result={"schema_version":"reference-match-audit-v2","as_of":"2026-12-31","publication_ready":False,"method":"Exact normalized title within a manually mapped subject and section, annual comparison only; not a semantic equivalence test or percentage of official coverage. A missing subject means only no mapped subject in the inspected static JSON. Branches and titles with no source titles are unassessable.","source_title_scope":"OCR/AI extracted CNP index, not verified against each original book.","live_read_only_observation":{"url":"https://rafiqismart.online/api/public-config","managed_levels":13,"enabled_levels":5,"fourth_primary":{"enabled":True,"hasCurriculumData_reported":False,"active_version":"V3-26","assessment":"active payload exists; static repository does not contain it; no full per-lesson parity claimed"}}, "levels":[]}
    sec2=json.loads((ROOT/"data/منهاج_السنة_الثانية_ثانوي_تونس_منظم_للمنصة.json").read_text())
    sec2_subjects={s["subject_id"]:s for s in sec2["subjects"]}
    for code,entry in refs.items():
        lev={"level_code":code,"grade_id":entry["grade_id"],"sections":[]}
        static_rows=None
        if code in STATIC:
            raw=json.loads((ROOT/"data"/STATIC[code]).read_text())
            static_rows=collections.defaultdict(list)
            for t in raw["trimesters"]:
                for s in t["subjects"]: static_rows[s["subject_id"]].extend(s["lessons"])
        for sec in entry["sections"]:
            compared=(static_rows is not None and sec["section_code"]=="TC") or code=="2S"
            sec_out={"class_key":sec["class_key"],"comparison_status":"static_json_compared" if compared else ("live_payload_not_compared" if code=="4P" else "no_static_runtime_curriculum_for_section"),"subjects":[]}
            for subject in sec["subjects"]:
                sc=subject["subject_code"]; ch=subject["chapters"]; mapped=[]; lessons=[]
                if compared and static_rows is not None:
                    mapped=[s for s in SIMPLE.get(sc,[]) if s in static_rows]
                    lessons=[l for s in mapped for l in static_rows[s]]
                elif compared and code=="2S":
                    track=next(t for t in sec2["tracks"] if t["track_id"]==SEC2_BRANCH[sec["section_code"]])
                    available=track["common_subject_ids"]+track["specialized_subject_ids"]
                    mapped=[s for s in SEC2_MAP.get(sc,[]) if s in available]
                    lessons=[l for s in mapped for arr in sec2_subjects[s]["trimesters"].values() for l in arr if (s,sc) not in DOMAIN or l["domain"]==DOMAIN[(s,sc)]]
                matches=[]
                if compared:
                    by_title=collections.defaultdict(list)
                    for l in lessons: by_title[norm(l["title"])].append(l["lesson_id"])
                    for c in ch:
                        if norm(c["title"]) in by_title:
                            matches.append({"reference_id":c["reference_id"],"platform_lesson_ids":by_title[norm(c["title"])]})
                classification = "not_compared" if not compared else ("no_mapped_subject_in_static_json" if not mapped else ("merged_subject_needs_review" if any((m,sc) in DOMAIN for m in mapped) else "mapped"))
                sec_out["subjects"].append({"subject_code":sc,"optional":subject["optional"],"reference_title_count":len(ch),"mapped_platform_subject_ids":mapped,"platform_lesson_count":len(lessons) if compared else None,"classification":classification,"exact_title_matches":matches,"reference_titles_not_exactly_matched":len(ch)-len(matches) if compared else None,"reference_repeated_title_groups":repeats(ch,"reference_id"),"platform_repeated_title_groups":repeats(lessons,"lesson_id") if compared else None})
            lev["sections"].append(sec_out)
        result["levels"].append(lev)
    dump(OUT/"comparison.json",result)
    mapping=[]
    for src,new in [("2s_islamic_civic",{"الإسلامية":"2s_islamic_thinking","المدنية":"2s_civic_education"}),("2s_ti_math_physics",{"Maths":"2s_ti_math","Physique":"2s_ti_physics"})]:
        for term,lessons in sec2_subjects[src]["trimesters"].items():
            for lesson in lessons:
                mapping.append({"lesson_id":lesson["lesson_id"],"title":lesson["title"],"current_subject_id":src,"current_domain":lesson["domain"],"proposed_subject_id":new[lesson["domain"]],"existing_trimester":term,"existing_order":lesson["order"],"status":"proposal_only_keep_runtime_id_and_url"})
    dump(ROOT/"data/curriculum-drafts/sec2-classification-review.json",{"schema_version":"classification-review-v2","publication_ready":False,"note":"The existing domain identifies the proposed subject; trimester, title, ID and order are preserved as-is, not verified. No route or stored progress changes until a backward-compatible mapping is approved.","mapping":mapping})

if __name__ == "__main__": main()
