"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

interface MathTextProps {
  content: string;
  className?: string;
}

/**
 * مكوّن لعرض النصوص العربية (RTL) مع دعم كامل لمعادلات LaTeX/KaTeX
 * يحوّل تلقائياً الصيغ من الشكل \( ... \) و \[ ... \] إلى $ ... $ و $$ ... $$
 */
function normalizeLatexDelimiters(text: string): string {
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `$$${expr}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr}$`);
}

export default function MathText({ content, className = "" }: MathTextProps) {
  const normalized = normalizeLatexDelimiters(content);

  return (
    <div
      className={`prose prose-slate max-w-none text-right leading-relaxed prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-headings:font-bold prose-headings:text-slate-900 prose-strong:text-slate-900 prose-code:rounded prose-code:bg-slate-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-teal-800 ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
