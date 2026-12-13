import { Suspense } from "react";
import TutorChat from "@/components/TutorChat";

interface TutorPageProps {
  searchParams: Promise<{
    grade?: string;
    subject?: string;
    lesson?: string;
  }>;
}

export default async function TutorPage({ searchParams }: TutorPageProps) {
  const params = await searchParams;
  const gradeId = params.grade || "6-primary";
  const subjectId = params.subject || "math";
  const lessonId = params.lesson;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f7f6] text-sm font-bold text-slate-600">
          جاري فتح فضاء المعلم الذكي...
        </div>
      }
    >
      <TutorChat
        gradeId={gradeId}
        subjectId={subjectId}
        lessonId={lessonId}
      />
    </Suspense>
  );
}
