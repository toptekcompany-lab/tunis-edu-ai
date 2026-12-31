import type { GradeLevel, Lesson, Subject, TrimesterContent } from "@/data/curriculum";

export interface TutorSelection {
  grade: GradeLevel;
  subject: Subject;
  activeLesson: Lesson | undefined;
  activeTrimester: TrimesterContent | undefined;
  /** Stable across a rebuilt curriculum or any unrelated state update. */
  conversationKey: string;
}

/**
 * Never silently replace an unavailable grade, subject or explicit lesson with
 * an unrelated one. The caller can wait for public config and then show a
 * clear unavailable state. A general subject link still selects its first lesson.
 */
export function resolveTutorSelection(
  grades: GradeLevel[],
  gradeId: string,
  subjectId: string,
  lessonId?: string
): TutorSelection | undefined {
  const grade = grades.find((g) => g.id === gradeId || g.levelId === gradeId);
  const subject = grade?.subjects.find((s) => s.id === subjectId || s.name === subjectId);
  if (!grade || !subject) return undefined;
  const explicitLesson = lessonId
    ? subject.trimesters.flatMap((t) => t.lessons).find(
        (l) => l.id === lessonId || l.lesson_id === lessonId
      )
    : undefined;
  if (lessonId && !explicitLesson) return undefined;
  const activeLesson = explicitLesson ?? subject.trimesters[0]?.lessons[0];
  const activeTrimester = activeLesson
    ? subject.trimesters.find((t) => t.id === activeLesson.trimesterId)
    : subject.trimesters[0];
  return {
    grade,
    subject,
    activeLesson,
    activeTrimester,
    conversationKey: JSON.stringify([grade.id, subject.id, activeLesson?.id ?? null]),
  };
}

/** Preserve questions and answers even if the welcome effect runs again. */
export function replaceTutorWelcome<T extends { id: string }>(
  messages: T[],
  welcome: T
): T[] {
  return [welcome, ...messages.filter((message) => !message.id.startsWith("welcome-"))];
}
