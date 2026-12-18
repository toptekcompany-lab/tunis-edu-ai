"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Square } from "lucide-react";
import { omitVisualBlocksForSpeech } from "./visualBlocks";

interface SpeechChunk {
  text: string;
  lang: "ar" | "fr";
}

const emptySubscribe = () => () => {};

/**
 * تنظيف النص من رموز Markdown و LaTeX لقراءته صوتياً بسلاسة
 */
export function cleanTextForSpeech(raw: string): string {
  return omitVisualBlocksForSpeech(raw)
    .replace(/\[\[EARN_STARS:\d+\]\]/g, "")
    .replace(/```\s*(?:svg|map)\b[\s\S]*?```/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1 sur $2")
    .replace(/\\sqrt\{([^{}]+)\}/g, "$1")
    .replace(/\\times/g, "×")
    .replace(/\\div/g, "÷")
    .replace(/\\pm/g, "±")
    .replace(/\\leq/g, "≤")
    .replace(/\\geq/g, "≥")
    .replace(/\\neq/g, "≠")
    .replace(/\\text\{([^{}]*)\}/g, "$1")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[$`*_#>{}\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * تحديد لغة المقطع النصي تلقائياً (عربية أو فرنسية)
 */
export function detectSpeechChunkLang(text: string): "ar" | "fr" {
  const arMatches = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latinMatches = text.match(/[A-Za-zÀ-ÿ]/g)?.length ?? 0;
  return latinMatches > arMatches ? "fr" : "ar";
}

function splitSpeechChunks(cleanedText: string): SpeechChunk[] {
  const segments = cleanedText
    .split(/(?<=[.!?؟،:;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[\u0600-\u06FFA-Za-zÀ-ÿ0-9]/.test(s));

  if (segments.length === 0) return [];

  const merged: SpeechChunk[] = [];
  for (const seg of segments) {
    const lang = detectSpeechChunkLang(seg);
    const prev = merged[merged.length - 1];
    if (prev && prev.lang === lang && prev.text.length + seg.length < 220) {
      prev.text = `${prev.text}، ${seg}`;
    } else {
      merged.push({ text: seg, lang });
    }
  }
  return merged;
}

export function useTutorSpeech() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const activeSessionRef = useRef(0);

  const supported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false
  );

  useEffect(() => {
    return () => {
      activeSessionRef.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeech = useCallback(() => {
    activeSessionRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const toggleSpeak = useCallback(
    (messageId: string, rawText: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      if (speakingId === messageId) {
        stopSpeech();
        return;
      }

      const cleaned = cleanTextForSpeech(rawText);
      const chunks = splitSpeechChunks(cleaned);
      if (chunks.length === 0) return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const sessionId = activeSessionRef.current + 1;
      activeSessionRef.current = sessionId;
      setSpeakingId(messageId);

      const voices = synth.getVoices();
      const arVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith("ar-tn")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
      const frVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith("fr-fr")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("fr"));

      const speakIndex = (idx: number) => {
        if (activeSessionRef.current !== sessionId) return;
        if (idx >= chunks.length) {
          setSpeakingId(null);
          return;
        }

        const chunk = chunks[idx];
        const utterance = new SpeechSynthesisUtterance(chunk.text);
        if (chunk.lang === "fr") {
          utterance.lang = frVoice?.lang || "fr-FR";
          if (frVoice) utterance.voice = frVoice;
        } else {
          utterance.lang = arVoice?.lang || "ar-SA";
          if (arVoice) utterance.voice = arVoice;
        }
        utterance.rate = 0.96;

        utterance.onend = () => speakIndex(idx + 1);
        utterance.onerror = () => {
          if (activeSessionRef.current === sessionId) {
            setSpeakingId(null);
          }
        };

        synth.speak(utterance);
      };

      speakIndex(0);
    },
    [speakingId, stopSpeech]
  );

  return { speakingId, supported, toggleSpeak, stopSpeech };
}

export function SpeakMessageButton({
  messageId,
  content,
  speakingId,
  supported,
  onToggle,
}: {
  messageId: string;
  content: string;
  speakingId: string | null;
  supported: boolean;
  onToggle: (messageId: string, content: string) => void;
}) {
  if (!supported || !content.trim()) return null;

  const isPlaying = speakingId === messageId;

  return (
    <button
      type="button"
      onClick={() => onToggle(messageId, content)}
      title={isPlaying ? "إيقاف القراءة الصوتية" : "استمع إلى شرح المعلم"}
      aria-label={isPlaying ? "إيقاف الاستماع" : "استمع للرسالة"}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
        isPlaying
          ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
          : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
      }`}
    >
      {isPlaying ? (
        <>
          <Square className="h-3 w-3 fill-rose-600 text-rose-600" />
          <span>إيقاف</span>
        </>
      ) : (
        <span>🔊 استمع</span>
      )}
    </button>
  );
}
