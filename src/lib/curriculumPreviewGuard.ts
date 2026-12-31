/**
 * A preview may mimic the runtime JSON shape to exercise the real grade builder.
 * It must never become a learner-facing curriculum or an importable DB version.
 * Existing legacy documentation.publication_ready=false is NOT this marker.
 */
export function isCurriculumReviewPreview(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const doc = item.documentation as Record<string, unknown> | undefined;
  if (item.preview_only === true || doc?.status === "preview_only") return true;

  // Fail closed for the reserved review-ID namespace, even if the marker is lost.
  if (!Array.isArray(item.trimesters)) return false;
  return item.trimesters.some((term) =>
    Array.isArray(term?.subjects) && term.subjects.some((subject: { lessons?: unknown }) =>
      Array.isArray(subject?.lessons) && subject.lessons.some((lesson: { lesson_id?: unknown }) =>
        typeof lesson?.lesson_id === "string" &&
        /^(draft-v\d+:|review-v\d+:)/.test(lesson.lesson_id)
      )
    )
  );
}
