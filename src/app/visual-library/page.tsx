import Link from "next/link";
import VisualCard from "@/components/VisualCard";
import { photos, simulations } from "@/components/visualCatalog";
export const metadata = { title: "المكتبة المرئية | رفيقي الذكي" };
export default function VisualLibraryPage() {
  return <main dir="rtl" className="mx-auto max-w-5xl p-4 sm:p-8">
    <Link href="/" className="text-teal-700 dark:text-teal-200 underline">العودة إلى واجهة التلميذ</Link>
    <h1 className="mt-4 text-2xl font-bold">المكتبة المرئية</h1>
    <p className="my-3">صور تعليمية ذات مصادر وتراخيص موثقة ورسوم علمية تفاعلية. اختر موضوعًا واستكشفه.</p>
    <h2 className="text-xl font-bold mt-6">رسوم تفاعلية</h2>
    <div className="grid gap-4 sm:grid-cols-2">{Object.keys(simulations).map(id=><VisualCard key={id} raw={JSON.stringify({visual:id})}/>)}</div>
    <h2 className="text-xl font-bold mt-6">صور حقيقية مرخصة</h2>
    <div className="grid gap-4 sm:grid-cols-2">{Object.keys(photos).map(id=><VisualCard key={id} raw={JSON.stringify({visual:id})}/>)}</div>
  </main>;
}
