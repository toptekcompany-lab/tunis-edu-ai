"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import RafiqiMap from "./RafiqiMap";
import VisualCard from "./VisualCard";

const LazyModel3DCard = lazy(() => import("./lab3d/Model3DCard"));

function Model3DCardSlot({ raw }: { raw: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) {
    return (
      <div
        dir="rtl"
        className="my-3 flex h-[220px] items-center justify-center rounded-2xl border border-teal-100 bg-slate-50 text-xs font-bold text-slate-600"
      >
        جاري تحميل العارض ثلاثي الأبعاد...
      </div>
    );
  }
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="my-3 flex h-[220px] items-center justify-center rounded-2xl border border-teal-100 bg-slate-50 text-xs font-bold text-slate-600"
        >
          جاري تحميل العارض ثلاثي الأبعاد...
        </div>
      }
    >
      <LazyModel3DCard raw={raw} />
    </Suspense>
  );
}
import { parseVisualCommand, simpleCircuitFallback } from "./visualCatalog";
import { splitVisualBlocks, type VisualSegment } from "./visualBlocks";
import type { Components } from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import katex from "katex";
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

  if (arabicMatches.length === 0 && (latinMatches.length > 0 || /\d/.test(proseOnly))) {
    return "ltr";
  }

  if (
    arabicMatches.length > 0 &&
    latinMatches.length > arabicMatches.length * 2 &&
    /^[\dA-Za-zÀ-ÖØ-öø-ÿ"«(\s\-•*]/.test(proseOnly.trim())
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
  const protectedCode = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`+[^`\n]+?`+)/g;
  return text.split(protectedCode).map((part, index) => {
    if (index % 2 === 1) return part;
    return part
      .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr: string) => "\n\n$$\n" + expr.trim() + "\n$$\n\n")
      .replace(/\\\(([^\n]*?)\\\)/g, (_, expr: string) => "$" + expr.trim() + "$")
      .replace(/\$\$([^$\n]+?)\$\$/g, (_, expr: string) => "\n\n$$\n" + expr.trim() + "\n$$\n\n");
  }).join("");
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

/** Repair unsupported array spacing/decimal directives and \cline for KaTeX while preserving values. */
export function repairKatexExpression(value: string): string {
  return value
    .replace(
      /\\begin\{array\}\s*\{((?:[lcr|: ]|@\{[^}]*\})+)\}/g,
      (original, cols: string) => {
        const repaired = cols.replace(/@\{[^}]*\}/g, "");
        return /[lcr]/.test(repaired)
          ? "\\begin{array}{" + repaired + "}"
          : original;
      }
    )
    .replace(/\\cline\{[0-9\-,\s]+\}/g, "\\hline");
}

function rehypeRepairMath() {
  return (tree: HastLikeNode) => {
    function walk(node: HastLikeNode) {
      const classes = node.properties?.className;
      const classList = Array.isArray(classes) ? classes : (classes ?? "").split(/\s+/);
      if (classList.includes("math-inline") || classList.includes("math-display")) {
        for (const child of node.children ?? []) {
          if (child.type === "text" && typeof child.value === "string") {
            child.value = repairKatexExpression(child.value);
            try {
              katex.renderToString(child.value, { strict: false, throwOnError: true, displayMode: classList.includes("math-display") });
            } catch {
              node.tagName = "span";
              node.properties = { className: ["math-render-notice"] };
              node.children = [{ type: "text", value: "تعذّر عرض هذه المعادلة. اطلب إعادة شرحها." }];
              return;
            }
          }
        }
      }
      for (const child of node.children ?? []) walk(child);
    }
    walk(tree);
  };
}

function rehypeFriendlyMathErrors() {
  return (tree: HastLikeNode) => {
    function walk(node: HastLikeNode) {
      const classes = node.properties?.className;
      const classList = Array.isArray(classes) ? classes : (classes ?? "").split(/\s+/);
      if (classList.includes("katex-error")) {
        node.properties = { className: ["math-render-notice"] };
        node.children = [{ type: "text", value: "تعذّر عرض هذه المعادلة. اطلب إعادة شرحها." }];
        return;
      }
      for (const child of node.children ?? []) walk(child);
    }
    walk(tree);
  };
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



/**
 * تنظيف كود SVG من أي وسوم أو خصائص غير آمنة قبل عرضه بصرياً للتلميذ
 */
// SVG labels are plain XML text, not Markdown or KaTeX. Convert only known
// math tokens in label text; never touch SVG attributes, paths or styles.
const SVG_MATH_SYMBOLS: Record<string, string> = {
  times: "×", div: "÷", cdot: "·", pm: "±", mp: "∓",
  le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
  approx: "≈", equiv: "≡", pi: "π", alpha: "α", beta: "β",
  theta: "θ", Delta: "Δ", infty: "∞", degree: "°",
  rightarrow: "→", leftarrow: "←", to: "→", perp: "⊥", parallel: "∥",
};

export function normalizeSvgMathLabels(markup: string): string {
  function normalizeLabel(value: string): string {
    const convert = (part: string) => part
      .replace(/\\([A-Za-z]+)(?![A-Za-z])/g, (full, cmd: string) => Object.prototype.hasOwnProperty.call(SVG_MATH_SYMBOLS, cmd) ? SVG_MATH_SYMBOLS[cmd] : full)
      .replace(/\\frac\{([\d.,]+)\}\{([\d.,]+)\}/g, "($1/$2)")
      .replace(/\\sqrt\{([\d.,]+)\}/g, "√($1)")
      .replace(/\^(?:\{(\d+)\}|(\d))/g, (_, braced: string | undefined, single: string | undefined) => [...(braced ?? single ?? "")].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join(""))
      .replace(/_(?:\{(\d+)\}|(\d))/g, (_, braced: string | undefined, single: string | undefined) => [...(braced ?? single ?? "")].map(d => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).join(""));
    const unwrap = (full: string, expression: string) => {
      const converted = convert(expression);
      if (/^[\s\d.,+−×÷·±∓=≤≥≠≈≡πθαβΔ∞°→←⊥∥√()/^%\-]+$/.test(converted) ||
          (converted !== expression && !/[\\{}]/.test(converted))) return converted;
      return full;
    };
    let normalized = value
      .replace(/\$\$([^$\n]+)\$\$|\$([^$\n]+)\$(?!\d)/g,
        (full, display: string | undefined, inline: string | undefined) => unwrap(full, display ?? inline ?? ""))
      .replace(/\\\(([^\n]*?)\\\)|\\\[([^\n]*?)\\\]/g,
        (full, inline: string | undefined, display: string | undefined) => unwrap(full, inline ?? display ?? ""));
    normalized = convert(normalized);
    // Numeric operations in Arabic or RTL SVG remain in left-to-right order.
    if (!/[\u2066\u2069]/.test(normalized)) {
      normalized = normalized.replace(
        /[0-9٠-٩۰-۹]+(?:[.,٫][0-9٠-٩۰-۹]+)?(?:\s*[+−×÷·=≤≥≠≈-]\s*[0-9٠-٩۰-۹]+(?:[.,٫][0-9٠-٩۰-۹]+)?)+/g,
        (expression) => "\u2066" + expression + "\u2069"
      );
    }
    return normalized;
  }
  return markup.replace(/<(text|tspan|textPath)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    (label) => label.split(/(<[^>]*>)/g).map((part, i) => i % 2 ? part : normalizeLabel(part)).join(""));
}

export function sanitizeSvgMarkup(raw: string): string | null {
  const match = raw.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (!match || match[0].length > 60000) return null;

  let svg = match[0]
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<(iframe|object|embed|use)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(?:iframe|object|embed)\b[^>]*\/?>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?@import[\s\S]*?<\/style>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\s(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript:|vbscript:|data:text\/html|https?:)[^"]*"|'\s*(?:javascript:|vbscript:|data:text\/html|https?:)[^']*')/gi,
      ""
    )
    .replace(/\s(?:attributeName\s*=\s*(?:"(?:xlink:)?href"|'(?:xlink:)?href'))/gi, "");

  // ضمان تناسب العرض داخل البطاقة على الهواتف والشاشات الكبيرة
  if (!/\bstyle\s*=/.test(svg.slice(0, svg.indexOf(">")))) {
    svg = svg.replace(
      /<svg\b/i,
      '<svg style="max-width: 100%; height: auto; display: block;"'
    );
  }

  if (!/\bxmlns\s*=/.test(svg.slice(0, svg.indexOf(">")))) svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return normalizeSvgMathLabels(svg);
}

/**
 * تقسيم الرسالة إلى مقاطع نصية وكتل رسوم SVG مستقلة
 */
export function splitSvgSegments(content: string): VisualSegment[] {
  const segments = splitVisualBlocks(content);
  const prose = segments.filter(segment => segment.type === "markdown").map(segment => segment.value).join("\n");
  const fallback = simpleCircuitFallback(prose);
  return segments.map((segment): VisualSegment => {
    if (segment.type === "visual" && !parseVisualCommand(segment.value) && fallback) return { type: "visual", value: fallback };
    if (segment.type !== "svg") return segment;
    const sanitized = sanitizeSvgMarkup(segment.value);
    return sanitized
      ? { type: "svg", value: sanitized }
      : fallback ? { type: "visual", value: fallback }
      : { type: "visual", value: "" };
  });
}

function SvgDiagramCard({ svgMarkup }: { svgMarkup: string }) {
  return (
    <div
      dir="ltr"
      data-testid="tutor-svg-diagram"
      className="my-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4"
    >
      <div
        dir="rtl"
        className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-500"
      >
        <span>🎨 رسم توضيحي</span>
      </div>
      {/* SVG is loaded as an isolated image, never executable page markup. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgMarkup)} alt="رسم توضيحي للدرس" className="mx-auto block h-auto w-full max-w-full" />
    </div>
  );
}

export default function MathText({
  content,
  className = "",
  dir = "auto",
  inline = false,
}: MathTextProps) {
  const segments = inline
    ? [{ type: "markdown" as const, value: content }]
    : splitSvgSegments(content);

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
      const rawCode = String(children ?? "");
      if (codeClassName?.includes("language-svg")) {
        const sanitized = sanitizeSvgMarkup(rawCode);
        if (sanitized) {
          return <SvgDiagramCard svgMarkup={sanitized} />;
        }
        return (
          <p className="my-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-600">
            هذا الرسم غير متاح حاليًا. يمكنك متابعة الشرح النصي أو طلب تبسيطه.
          </p>
        );
      }
      const isBlock = Boolean(codeClassName?.includes("language-"));
      if (isBlock) {
        return (
          <code dir="ltr" className="block font-mono text-xs !text-slate-100">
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
    pre: ({ children }) => {
      if (
        children &&
        typeof children === "object" &&
        "props" in children &&
        ((typeof (children as { props?: { className?: string } }).props?.className ===
          "string" &&
          (children as { props: { className: string } }).props.className.includes(
            "language-svg"
          )) ||
          (children as { type?: unknown }).type === SvgDiagramCard)
      ) {
        return <>{children}</>;
      }
      return (
        <pre
          dir="ltr"
          className="my-2 overflow-x-auto rounded-xl !bg-slate-900 p-3 text-left text-xs !text-slate-100"
        >
          {children}
        </pre>
      );
    },
  };

  if (inline) {
    const normalizedInline = normalizeLatexDelimiters(content);
    const inlineRootDir =
      dir === "auto" ? detectTextDirection(normalizedInline) : dir;
    return (
      <span
        dir={inlineRootDir}
        className={`inline ${
          inlineRootDir === "ltr" ? "text-left" : "text-right"
        } ${className}`}
      >
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeRepairMath, [rehypeKatex, KATEX_OPTIONS], rehypeFriendlyMathErrors]}
          components={components}
        >
          {normalizedInline}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className={`max-w-none leading-relaxed ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === "model3d") {
          return <Model3DCardSlot key={`model3d-${idx}`} raw={seg.value} />;
        }
        if (seg.type === "visual") {
          return <VisualCard key={`visual-${idx}`} raw={seg.value} />;
        }
        if (seg.type === "map") {
          return <RafiqiMap key={`map-${idx}`} raw={seg.value} />;
        }
        if (seg.type === "svg") {
          return <SvgDiagramCard key={`svg-${idx}`} svgMarkup={seg.value} />;
        }
        const normalized = normalizeLatexDelimiters(seg.value);
        const segDir = dir === "auto" ? detectTextDirection(normalized) : dir;
        return (
          <div
            key={`md-${idx}`}
            dir={segDir}
            className={segDir === "ltr" ? "text-left" : "text-right"}
          >
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeRepairMath, [rehypeKatex, KATEX_OPTIONS], rehypeFriendlyMathErrors]}
              components={components}
            >
              {normalized}
            </ReactMarkdown>
          </div>
        );
      })}
    </div>
  );
}
