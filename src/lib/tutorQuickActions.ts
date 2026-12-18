export interface QuickActionItem {
  id: string;
  label: string;
  prompt: string;
  variant: "exam" | "cheatsheet" | "simplify" | "visual";
}

/**
 * أزرار التحضير السريع للفروض والمراجعة فوق مربع الرسالة
 */
export function getExamQuickActions(topic: string): QuickActionItem[] {
  const safeTopic = topic.trim() || "الدرس الحالي";

  return [
    {
      id: "exam-mode",
      label: "📝 اختبرني في فرض (/20)",
      variant: "exam",
      prompt: `اختبرني في فرض حول "${safeTopic}": اطرح عليّ تمريناً تطبيقياً على نمط الفروض التونسية (بتدرّج من السهل جداً إلى المتوسط وسُلّم تنقيط على 20)، وانتظر إجابتي ثم صحّح لي وفق منهجية التحرير التونسية وامنحني عدداً من 20 مع تفسير سبب خصم أي نقطة إن وجد.`,
    },
    {
      id: "exam-cheatsheet",
      label: "⚡ ورقة مراجعة ليلة الفرض",
      variant: "cheatsheet",
      prompt: `أعدّ لي ورقة مراجعة ليلة الفرض حول "${safeTopic}": لخّص الدرس في 3 قوانين ذهبية فقط، واذكر أهم فخ يجب تجنّبه في الامتحان.`,
    },
    {
      id: "concrete-example",
      label: "🔍 تبسيط أكثر بمثال ملموس",
      variant: "simplify",
      prompt: `أعد شرح آخر فكرة في "${safeTopic}" بأسلوب أبسط وخطوة قصيرة، مع مثال ملموس من الحياة اليومية في تونس.`,
    },
    {
      id: "visual-diagram",
      label: "🎨 اشرح لي بالرسم",
      variant: "visual",
      prompt: `اشرح لي آخر فكرة أو مفهوم في "${safeTopic}" بالرسم التوضيحي. أعطِ الأولوية لمحاكاة أو صورة من المكتبة المرئية التفاعلية (visual) أو الخريطة الجغرافية (map) إذا وُجد عنصر مطابق، وإلا فاستعمل مخطط SVG بسيطاً وآمناً مع توضيح البيانات والرموز بوضوح.`,
    },
  ];
}
