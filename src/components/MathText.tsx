"use client";

import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import type { Options as RehypeKatexOptions } from "rehype-katex";

const KATEX_OPTIONS: RehypeKatexOptions = {
  strict: false,
};

interface MathTextProps {
  content: string;
  className?: string;
  dir?: "auto" | "ltr" | "rtl";
  inline?: boolean;
}

/**
 * تحديد اتجاه النص تلقائياً:
 * أي فقرة أو قاعدة مكتوبة بالفرنسية أو الإنجليزية (دون هيمنة عربية) تأخذ LTR حتى لا تنعكس الأرقام والفواصل والرموز الرياضية.
 */
export function detectTextDirection(text: string): "ltr" | "rtl" {
  if (!text) return "rtl";
  const proseOnly = text
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$\n]+?\$/g, " ")
    .replace(/\\\[[\s\S]*?\\\]/g, " ")
    .replace(/\\\([\s\S]*?\\\)/g, " ")
    .replace(/\\[a-zA-Z]+/g, " ");

  const arabicMatches = proseOnly.match(/[\u0600-\u06FF]/g) ?? [];
  const latinMatches = proseOnly.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? [];

  if (arabicMatches.length === 0 && latinMatches.length > 0) {
    return "ltr";
  }

  if (
    arabicMatches.length > 0 &&
    latinMatches.length > arabicMatches.length * 2 &&
    /^[A-Za-zÀ-ÖØ-öø-ÿ"«(\s]/.test(proseOnly.trim())
  ) {
    return "ltr";
  }

  return "rtl";
}

/**
 * توحيد محددات LaTeX ليدعمها remark-math و rehype-katex بشكل مستقر دون تسرب $ أو \frac كنص خام
 */
export function normalizeLatexDelimiters(text: string): string {
  if (!text) return "";
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr: string) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr: string) => `$${expr.trim()}$`)
    .replace(/\$([^$\n]+?)\$/g, (full, expr: string) => {
      const trimmed = expr.trim();
      if (!trimmed) return full;
      return `$${trimmed}$`;
    });
}

interface HastLikeNode {
  type?: string;
  value?: string;
  tagName?: string;
  properties?: {
    className?: string | string[];
  };
  children?: HastLikeNode[];
}

function extractProseFromHast(node?: HastLikeNode): string {
  if (!node) return "";
  const classes = node.properties?.className;
  const classList = Array.isArray(classes)
    ? classes
    : typeof classes === "string"
    ? classes.split(/\s+/)
    : [];

  if (
    node.tagName === "annotation" ||
    classList.includes("katex") ||
    classList.includes("katex-display") ||
    classList.includes("math-inline") ||
    classList.includes("math-display")
  ) {
    return "";
  }

  if (node.type === "text" && typeof node.value === "string") {
    return node.value;
  }

  if (Array.isArray(node.children)) {
    return node.children.map(extractProseFromHast).join(" ");
  }

  return "";
}

function resolveBlockDir(
  forcedDir: "auto" | "ltr" | "rtl",
  node?: unknown
): "ltr" | "rtl" {
  if (forcedDir === "ltr" || forcedDir === "rtl") {
    return forcedDir;
  }
  const prose = extractProseFromHast(node as HastLikeNode);
  return detectTextDirection(prose);
}

export default function MathText({
  content,
  className = "",
  dir = "auto",
  inline = false,
}: MathTextProps) {
  const normalized = normalizeLatexDelimiters(content);
  const rootDir = dir === "auto" ? detectTextDirection(normalized) : dir;

  const components: Components = {
    p: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      if (inline) {
        return (
          <span
            dir={blockDir}
            className={blockDir === "ltr" ? "text-left" : "text-right"}
          >
            {children}
          </span>
        );
      }
      return (
        <p
          dir={blockDir}
          className={`my-1.5 leading-relaxed ${
            blockDir === "ltr" ? "text-left" : "text-right"
          }`}
        >
          {children}
        </p>
      );
    },
    h1: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <h1
          dir={blockDir}
          className={`mt-3 mb-1.5 text-base font-extrabold text-slate-900 ${
            blockDir === "ltr" ? "text-left" : "text-right"
          }`}
        >
          {children}
        </h1>
      );
    },
    h2: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <h2
          dir={blockDir}
          className={`mt-3 mb-1.5 text-sm font-extrabold text-slate-900 ${
            blockDir === "ltr" ? "text-left" : "text-right"
          }`}
        >
          {children}
        </h2>
      );
    },
    h3: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <h3
          dir={blockDir}
          className={`mt-2.5 mb-1 text-sm font-bold text-slate-900 ${
            blockDir === "ltr" ? "text-left" : "text-right"
          }`}
        >
          {children}
        </h3>
      );
    },
    ul: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <ul
          dir={blockDir}
          className={`my-2 list-disc space-y-1 ${
            blockDir === "ltr" ? "pl-5 text-left" : "pr-5 text-right"
          }`}
        >
          {children}
        </ul>
      );
    },
    ol: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <ol
          dir={blockDir}
          className={`my-2 list-decimal space-y-1 ${
            blockDir === "ltr" ? "pl-5 text-left" : "pr-5 text-right"
          }`}
        >
          {children}
        </ol>
      );
    },
    li: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <li
          dir={blockDir}
          className={`leading-relaxed ${
            blockDir === "ltr" ? "text-left" : "text-right"
          }`}
        >
          {children}
        </li>
      );
    },
    blockquote: ({ node, children }) => {
      const blockDir = resolveBlockDir(dir, node);
      return (
        <blockquote
          dir={blockDir}
          className={`my-2 rounded-xl bg-slate-100/70 px-3 py-2 text-slate-700 ${
            blockDir === "ltr"
              ? "border-l-4 border-teal-500 text-left"
              : "border-r-4 border-teal-500 text-right"
          }`}
        >
          {children}
        </blockquote>
      );
    },
    strong: ({ children }) => (
      <strong className="font-extrabold text-slate-900">{children}</strong>
    ),
    code: ({ className: codeClassName, children }) => {
      const isBlock = Boolean(codeClassName?.includes("language-"));
      if (isBlock) {
        return (
          <code dir="ltr" className="block font-mono text-xs text-slate-100">
            {children}
          </code>
        );
      }
      return (
        <code
          dir="ltr"
          className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] font-semibold text-teal-800"
        >
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre
        dir="ltr"
        className="my-2 overflow-x-auto rounded-xl bg-slate-900 p-3 text-left text-xs text-slate-100"
      >
        {children}
      </pre>
    ),
  };

  if (inline) {
    return (
      <span
        dir={rootDir}
        className={`inline ${rootDir === "ltr" ? "text-left" : "text-right"} ${className}`}
      >
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[[rehypeKatex, KATEX_OPTIONS]]}
          components={components}
        >
          {normalized}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div
      dir={rootDir}
      className={`max-w-none leading-relaxed ${
        rootDir === "ltr" ? "text-left" : "text-right"
      } ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, KATEX_OPTIONS]]}
        components={components}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
