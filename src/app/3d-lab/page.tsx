import type { Metadata } from "next";
import Lab3DWorkspace from "@/components/lab3d/Lab3DWorkspace";

export const metadata: Metadata = {
  title: "مخبر التصميم ثلاثي الأبعاد | رفيقي الذكي",
  description:
    "مخبر تصميم هندسي تفاعلي ثلاثي الأبعاد للتلاميذ في تونس (المجسمات، البثق، الثقوب الهندسية CSG، والمساقط التقنية).",
};

export default function Lab3DPage() {
  return <Lab3DWorkspace />;
}
