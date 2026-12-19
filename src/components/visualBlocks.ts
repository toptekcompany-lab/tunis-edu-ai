import { isVisualEnvelope } from "./visualCatalog";
import { is3DBlockEnvelope } from "@/lib/lab3d/schema";

/** Recognize only the map command shape, not arbitrary JSON/programming examples.
 * Region and highlight values are still validated by RafiqiMap before rendering.
 */
export function isMapCommand(raw: string): boolean {
  if (raw.length > 1000) return false;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const obj = value as Record<string, unknown>;
    return Object.hasOwn(obj, "region") && Object.keys(obj).every(key => key === "region" || key === "highlight");
  } catch {
    return false;
  }
}

export interface VisualSegment {
  type: "markdown" | "svg" | "map" | "visual" | "model3d";
  value: string;
}

/** Find the end of a bounded JSON object, respecting quoted braces and escapes. */
function objectEnd(text: string, start: number, maxLen = 16_000): number {
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < Math.min(text.length, start + maxLen); i++) {
    const ch = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return i + 1;
  }
  return -1;
}

function appendMarkdown(segments: VisualSegment[], value: string) {
  if (!value) return;
  const previous = segments[segments.length - 1];
  if (previous?.type === "markdown") previous.value += value;
  else segments.push({ type: "markdown", value });
}

/** Bare maps must be standalone lines or standalone inline-code paragraphs.
 * Never scan inside fenced examples of other programming languages.
 */
function appendBareCommands(segments: VisualSegment[], text: string) {
  const candidate = /^[ \t]*(`?)(\{)/gm;
  let cursor = 0;
  for (let match = candidate.exec(text); match; match = candidate.exec(text)) {
    const start = candidate.lastIndex - 1;
    const end = objectEnd(text, start);
    if (end < 0) continue;
    const raw = text.slice(start, end);
    const closing = match[1] ? end + 1 : end;
    if ((match[1] && text[end] !== "`") || !/^[ \t]*(?:\r?\n|$)/.test(text.slice(closing))) continue;
    if (!isMapCommand(raw) && !isVisualEnvelope(raw) && !is3DBlockEnvelope(raw)) continue;
    appendMarkdown(segments, text.slice(cursor, match.index));
    const kind = is3DBlockEnvelope(raw)
      ? "model3d"
      : isVisualEnvelope(raw)
      ? "visual"
      : "map";
    segments.push({ type: kind, value: raw });
    cursor = closing;
    candidate.lastIndex = closing;
  }
  appendMarkdown(segments, text.slice(cursor));
}

/** Recover standalone raw SVG without treating programming fences or inline code as diagrams. */
function appendPlain(segments: VisualSegment[], text: string) {
  const svg = /^[ \t]*<svg\b[\s\S]*?<\/svg\s*>[ \t]*(?=\r?\n|$)/gim;
  let cursor = 0;
  for (let match = svg.exec(text); match; match = svg.exec(text)) {
    appendBareCommands(segments, text.slice(cursor, match.index));
    segments.push({ type: "svg", value: match[0].trim() });
    cursor = svg.lastIndex;
  }
  appendBareCommands(segments, text.slice(cursor));
}

/** Tokenize fenced code before inspecting bare map commands, so normal Python,
 * JavaScript, JSON data or Markdown examples remain untouched.
 */
export function splitVisualBlocks(content: string): VisualSegment[] {
  if (!content) return [];
  const segments: VisualSegment[] = [];
  const opening = /(?:^[ \t]{0,3}(`{3,}|~{3,})[ \t]*([^\r\n]*)(?:\r?\n|$)|(`{3,}|~{3,})[ \t]*((?:svg|map|visual|3d|model3d)\b[^\r\n]*)(?:\r?\n|$))/gim;
  let cursor = 0;
  for (let match = opening.exec(content); match; match = opening.exec(content)) {
    appendPlain(segments, content.slice(cursor, match.index));
    const marker = match[1] ?? match[3];
    const header = (match[2] ?? match[4]).trim();
    const tag = header.match(/^([a-z0-9][\w-]*)\b/i)?.[1]?.toLowerCase() ?? "";
    const afterTag = tag ? header.slice(tag.length).trim() : header;
    // Allow a compact one-line map/SVG fence, e.g. three backticks + map + JSON.
    const inlineEnd = afterTag.endsWith(marker);
    const close = new RegExp("^[ \\t]{0,3}" + marker[0] + "{" + marker.length + ",}[ \\t]*(?:\\r?$)", "gm");
    close.lastIndex = opening.lastIndex;
    const endMatch = inlineEnd ? null : close.exec(content);
    const end = inlineEnd ? opening.lastIndex : endMatch ? close.lastIndex : content.length;
    const isStructuredTag =
      tag === "map" ||
      tag === "visual" ||
      tag === "svg" ||
      tag === "json" ||
      tag === "3d" ||
      tag === "model3d" ||
      !tag;
    let raw = inlineEnd
      ? afterTag.slice(0, -marker.length).trim()
      : ((afterTag && isStructuredTag ? afterTag + "\n" : "") + content.slice(opening.lastIndex, endMatch ? endMatch.index : content.length)).trim();
    // If a reply was cut off before its closing fence, a complete command
    // followed by normal prose can still be rendered without swallowing the prose.
    let trailing = "";
    if (!inlineEnd && !endMatch && (tag === "map" || tag === "visual" || tag === "json" || tag === "3d" || tag === "model3d" || !tag) && raw.startsWith("{")) {
      const endOfObject = objectEnd(raw, 0);
      if (endOfObject > 0 && (isMapCommand(raw.slice(0, endOfObject)) || isVisualEnvelope(raw.slice(0, endOfObject)) || is3DBlockEnvelope(raw.slice(0, endOfObject))) && /^\s*(?:\r?\n|$)/.test(raw.slice(endOfObject))) {
        trailing = raw.slice(endOfObject);
        raw = raw.slice(0, endOfObject);
      }
    }
    if (tag === "3d" || tag === "model3d" || ((tag === "json" || !tag) && is3DBlockEnvelope(raw))) {
      segments.push({ type: "model3d", value: raw });
      if (trailing) appendPlain(segments, trailing);
    } else if (tag === "visual" || ((tag === "json" || !tag) && isVisualEnvelope(raw))) {
      segments.push({ type: "visual", value: raw });
      if (trailing) appendPlain(segments, trailing);
    } else if (tag === "map" || ((tag === "json" || !tag) && isMapCommand(raw))) {
      segments.push({ type: "map", value: raw });
      if (trailing) appendPlain(segments, trailing);
    } else if (tag === "svg" || ((!tag || tag === "xml" || tag === "html") && /^<svg\b/i.test(raw) && /<\/svg\s*>\s*$/i.test(raw))) {
      segments.push({ type: "svg", value: raw });
    } else {
      appendMarkdown(segments, content.slice(match.index, end));
    }
    cursor = end;
    opening.lastIndex = end;
  }
  appendPlain(segments, content.slice(cursor));
  return segments;
}

/** The speech engine should read explanations, never map command syntax. */
export function omitVisualBlocksForSpeech(text: string): string {
  return splitVisualBlocks(text).map(segment => segment.type === "markdown" ? segment.value : " ").join("");
}
