import type { Metadata } from "next";
import CodeLab from "@/components/code-lab/CodeLab";

export const metadata: Metadata = {
  title: "المخبر البرمجي | رفيقي الذكي",
  description: "تدرب على Python وJavaScript وHTML وCSS وSQL داخل المتصفح.",
};

export default function CodeLabPage() {
  return <CodeLab />;
}
