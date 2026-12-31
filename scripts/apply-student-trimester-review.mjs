// Evidence-only trimester overlay for the student-visible draft catalog.
// Stable IDs, content, source attribution and official-verification flags are preserved.
export function applyStudentTrimesterReview(runtime, review) {
  if (review.schema_version !== "student-trimester-review-v1" || review.official_current_year_verified !== false) {
    throw new Error("Unsupported or incorrectly certified trimester review");
  }
  const output = structuredClone(runtime);
  const pending = new Set(Object.keys(review.assignments));
  const seen = new Set();
  const names = ["غير مثبت", "الثلاثي الأول", "الثلاثي الثاني", "الثلاثي الثالث"];
  for (const level of output.levels) {
    const subjects = new Map();
    for (const node of level.trimesters) {
      for (const subject of node.subjects) {
        if (!subjects.has(subject.subject_id)) subjects.set(subject.subject_id, { subject_id: subject.subject_id, subject_name: subject.subject_name, entries: [] });
        const bucket = subjects.get(subject.subject_id);
        for (const lesson of subject.lessons) {
          if (seen.has(lesson.lesson_id)) throw new Error("Duplicate lesson ID: " + lesson.lesson_id);
          seen.add(lesson.lesson_id);
          bucket.entries.push({ lesson, oldTerm: node.trimester_number });
        }
      }
    }
    const order = level.subject_order ?? [...subjects.keys()];
    if (order.length !== subjects.size || new Set(order).size !== order.length || order.some(id => !subjects.has(id))) throw new Error("Invalid subject order: " + level.id);
    level.subject_order = order;
    const groups = names.map((trimester_name, trimester_number) => ({ trimester_number, trimester_name, subjects: [] }));
    let count = 0, reviewed = 0;
    for (const subjectId of order) {
      const subject = subjects.get(subjectId);
      const entries = subject.entries.sort((a,b) => (a.lesson.order ?? 999999) - (b.lesson.order ?? 999999));
      const lessonsByTerm = names.map(() => []);
      for (let i = 0; i < entries.length; i++) {
        const { lesson, oldTerm } = entries[i];
        const record = review.assignments[lesson.lesson_id];
        let term = oldTerm;
        if (record) {
          if (record.level_id !== level.id || record.subject_id !== subjectId || record.title !== lesson.title) throw new Error("Review identity changed: " + lesson.lesson_id);
          const terms = record.trimesters;
          if (!Array.isArray(terms) || !terms.length || terms.some((t,i) => ![1,2,3].includes(t) || (i > 0 && t <= terms[i-1]))) throw new Error("Invalid review terms: " + lesson.lesson_id);
          term = terms[0];
          if (oldTerm !== 0 && oldTerm !== term) throw new Error("Refusing to overwrite existing placement: " + lesson.lesson_id);
          if (!record.sources?.length) throw new Error("Missing evidence: " + lesson.lesson_id);
          const references = record.sources.map(id => {
            const reference = review.sources[id];
            if (!reference?.url?.startsWith("https://") || !reference.label) throw new Error("Missing source: " + id);
            return { id, ...reference };
          });
          lesson.trimester_reference = { trimesters: [...terms], sources: references, review_date: review.review_date, ...(record.note ? { note: record.note } : {}) };
          lesson.documented_trimester = term;
          lesson.previous_trimester ??= 0;
          lesson.trimester_status = "source_supported_proposed";
          lesson.verification_note = "مسودة تعليمية غير معتمدة رسمياً. توزيع مقترح حسب المراجع الداعمة: " + terms.map(t => names[t]).join("، ") + ". لا يثبت المطابقة الرسمية للموسم 2026-2027." + (record.note ? " " + record.note : "");
          pending.delete(lesson.lesson_id);
          reviewed++;
        }
        if (!Number.isInteger(term) || term < 0 || term > 3) throw new Error("Invalid runtime term: " + lesson.lesson_id);
        lesson.trimester = term;
        lesson.order = i + 1;
        lessonsByTerm[term].push(lesson);
        count++;
      }
      for (let term = 0; term <= 3; term++) if (lessonsByTerm[term].length) groups[term].subjects.push({ subject_id: subjectId, subject_name: subject.subject_name, lessons: lessonsByTerm[term] });
    }
    level.trimesters = groups.filter(group => group.subjects.length > 0);
    level.documentation = { ...level.documentation, trimester_review_date: review.review_date, tri_status_counts: { source_supported_proposed: reviewed, unverified: count - reviewed }, summary: count + " درساً أولياً متاحاً؛ " + reviewed + " لها توزيع مدعوم بمراجع، و" + (count - reviewed) + " غير مثبتة حسب الثلاثي. لا يثبت ذلك اعتماد المحتوى أو اكتمال المنهج." };
  }
  if (pending.size) throw new Error("Review references absent lessons: " + [...pending].slice(0,10).join(", "));
  return output;
}
