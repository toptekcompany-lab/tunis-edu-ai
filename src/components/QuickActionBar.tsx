"use client";

import { useMemo } from "react";
import { getExamQuickActions, QuickActionItem } from "@/lib/tutorQuickActions";

const VARIANT_CLASSES: Record<QuickActionItem["variant"], string> = {
  exam: "border-indigo-200 bg-indigo-50/80 text-indigo-900 hover:border-indigo-300 hover:bg-indigo-100",
  cheatsheet:
    "border-amber-200 bg-amber-50/80 text-amber-900 hover:border-amber-300 hover:bg-amber-100",
  simplify:
    "border-teal-200 bg-teal-50/80 text-teal-900 hover:border-teal-300 hover:bg-teal-100",
  visual:
    "border-sky-200 bg-sky-50/80 text-sky-900 hover:border-sky-300 hover:bg-sky-100",
};

export default function QuickActionBar({
  topic,
  disabled,
  onSelect,
}: {
  topic: string;
  disabled?: boolean;
  onSelect: (prompt: string) => void;
}) {
  const actions = useMemo(() => getExamQuickActions(topic), [topic]);

  return (
    <div
      aria-label="أزرار التحضير السريع للفروض"
      className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5"
    >
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(action.prompt)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[action.variant]}`}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
