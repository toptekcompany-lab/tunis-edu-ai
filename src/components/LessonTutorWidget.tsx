"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  SendHorizontal,
  Sparkles,
  Star,
  X,
  RefreshCw,
} from "lucide-react";
import MathText, { detectTextDirection } from "@/components/MathText";
import ActivationModal from "@/components/ActivationModal";
import QuickActionBar from "@/components/QuickActionBar";
import {
  SpeakMessageButton,
  useTutorSpeech,
} from "@/components/SpeakMessageButton";
import { useGamification } from "@/lib/gamification";
import { useSubscription } from "@/lib/subscription";
import type { LessonContextData } from "@/lib/gemini";
import { toTutorLessonPayload } from "@/data/curriculum";

export interface SixthGradeLesson extends LessonContextData {
  id: string;
  subject: string;
  dir?: "rtl" | "ltr";
  source_id?: string;
  source_type?: string;
  source_title?: string;
  source_url?: string | null;
  source_year?: number | string | null;
  source_page?: number | string | null;
  curriculum_status?: string;
  documented_trimester?: number | string | null;
  trimester_status?: string;
  verified_for_2026_2027?: boolean;
  content_verified?: boolean;
  verification_note?: string;
  lessonStatus?: string;
  domain?: string;
  subtopics?: string[];
  subjectId?: string;
  previous_trimester?: number | string | null;
  previous_title?: string | null;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreview?: string;
  imageMimeType?: string;
  starsEarned?: number;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function mapSubjectToId(subjectName: string): string {
  switch (subjectName) {
    case "الرياضيات":
    case "الرياضيات والعلوم الفيزيائية":
    case "Mathématiques":
    case "Mathématiques Éco":
    case "Maths & Physique TI":
      return "math";
    case "الإيقاظ العلمي":
    case "علوم الحياة والأرض":
    case "Sciences de la Vie et de la Terre (SVT)":
    case "SVT":
      return "science";
    case "الفيزياء":
    case "العلوم الفيزيائية":
    case "العلوم الفيزيائية والكيمياء":
    case "Sciences Physiques":
    case "Physique-Chimie":
      return "physics";
    case "الكيمياء":
      return "chemistry";
    case "التكنولوجيا":
    case "التربية التكنولوجية":
    case "Technologie":
      return "technology";
    case "الإعلامية":
    case "الخوارزميات والبرمجة":
    case "أنظمة وتكنولوجيات المعلومات":
    case "Informatique":
    case "Algorithme & Python":
    case "STI":
      return "info";
    case "الاقتصاد":
    case "Économie":
      return "economy";
    case "التصرف":
    case "Gestion":
      return "gestion";
    case "الفرنسية":
    case "اللغة الفرنسية":
    case "Français":
      return "french";
    case "الإنجليزية":
    case "الإنقليزية":
    case "اللغة الإنجليزية":
    case "English":
      return "english";
    case "العربية":
    case "اللغة العربية":
      return "arabic";
    case "التاريخ":
      return "history";
    case "الجغرافيا":
      return "geography";
    case "التاريخ والجغرافيا":
      return "history-geo";
    case "التربية الإسلامية":
    case "التفكير الإسلامي":
      return "islamic";
    case "التربية المدنية":
      return "civic";
    case "التربية الإسلامية والمدنية":
      return "islamic_civic";
    case "التفكير الإسلامي والتربية المدنية":
      return "islamic_thinking_civic";
    default:
      return "math";
  }
}

export default function LessonTutorWidget({
  lesson,
  gradeId = "6-primary",
}: {
  lesson: SixthGradeLesson;
  gradeId?: string;
}) {
  const { awardExerciseSuccess, advanceLessonReading, getLessonProgress, mounted } =
    useGamification();
  const {
    mounted: subMounted,
    isActivated,
    remainingFree,
    freeMessagesLimit,
    canSendUserMessage,
    consumeFreeMessage,
    deviceId,
    activation,
  } = useSubscription();

  const [activationModalOpen, setActivationModalOpen] = useState(false);
  const [activationModalReason, setActivationModalReason] = useState<
    "limit-reached" | "manual"
  >("limit-reached");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [starToast, setStarToast] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<{
    dataUrl: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeLessonIdRef = useRef<string>(lesson.id);
  const {
    speakingId,
    supported: speechSupported,
    toggleSpeak,
    stopSpeech,
  } = useTutorSpeech();

  const subjectId = lesson.subjectId || mapSubjectToId(lesson.subject);
  const progress = mounted ? getLessonProgress(lesson.id) : 0;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
        setVoiceSupported(false);
      }
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // إرسال محتوى الدرس تلقائياً إلى /api/chat عند الضغط على أي درس
  const triggerAutoExplain = async (targetLesson: SixthGradeLesson) => {
    stopSpeech();
    setMessages([]);
    setErrorBanner(null);
    setSelectedImage(null);
    setIsLoading(true);
    advanceLessonReading(targetLesson.id, 15);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);
      let res: Response;
      try {
        res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            gradeId,
            subjectId: targetLesson.subjectId || mapSubjectToId(targetLesson.subject),
            subjectName: targetLesson.subject,
            lessonId: targetLesson.id,
            lessonData: toTutorLessonPayload(targetLesson),
            isAutoStart: true,
          }),
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const rawText = await res.text();
      let data: { reply?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error("تعذر قراءة رد المعلم الذكي لبدء الشرح التلقائي.");
      }

      if (activeLessonIdRef.current !== targetLesson.id) return;

      if (!res.ok) {
        throw new Error(
          data.error || "تعذر الاتصال بالمعلم الذكي لبدء الشرح التلقائي."
        );
      }

      setMessages([
        {
          id: `auto-${targetLesson.id}-${Date.now()}`,
          role: "assistant",
          content: data.reply || "",
        },
      ]);
    } catch (err) {
      if (activeLessonIdRef.current !== targetLesson.id) return;
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء تحميل شرح المعلم الذكي."
      );
    } finally {
      if (activeLessonIdRef.current === targetLesson.id) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    activeLessonIdRef.current = lesson.id;
    triggerAutoExplain(lesson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const handleImageFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorBanner("يرجى اختيار ملف صورة صالح (JPG أو PNG).");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorBanner("حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 6 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelectedImage({
          dataUrl: reader.result,
          mimeType: file.type,
          name: file.name,
        });
        setErrorBanner(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceRecording = () => {
    if (typeof window === "undefined") return;

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceSupported(false);
      setErrorBanner("متصفحك الحالي لا يدعم التسجيل الصوتي المباشر.");
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang =
      lesson.subject === "Français" ||
      lesson.subject === "الفرنسية" ||
      lesson.subject === "اللغة الفرنسية"
        ? "fr-FR"
        : lesson.subject === "English" ||
          lesson.subject === "الإنجليزية" ||
          lesson.subject === "الإنقليزية" ||
          lesson.subject === "اللغة الإنجليزية"
        ? "en-US"
        : "ar-TN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }
      const cleaned = transcript.trim();
      if (cleaned) {
        setInput((prev) => (prev ? `${prev} ${cleaned}` : cleaned));
      }
    };
    recognition.onerror = () => {
      setIsRecording(false);
      setErrorBanner("تعذر التقاط الصوت. تأكد من صلاحية الميكروفون.");
    };
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    setErrorBanner(null);
    setIsRecording(true);
    try {
      recognition.start();
    } catch {
      setIsRecording(false);
      setVoiceSupported(false);
      setErrorBanner("المتصفح الحالي لا يدعم تشغيل الميكروفون مباشرة.");
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend && !selectedImage) return;
    if (isLoading) return;

    // التحقق من حدّ الـ 3 رسائل مجانية قبل الإرسال
    if (!canSendUserMessage) {
      setActivationModalReason("limit-reached");
      setActivationModalOpen(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content:
        textToSend || "صورة تمرين من الكرّاس — أرجو الشرح والمساعدة في الحل.",
      imagePreview: selectedImage?.dataUrl,
      imageMimeType: selectedImage?.mimeType,
    };

    const imagePayload = selectedImage;
    const previousMessages = messages;
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput("");
    setSelectedImage(null);
    setErrorBanner(null);
    setIsLoading(true);

    try {
      // إرسال سجل الحوار السابق مع الحفاظ على أحدث صورة تمرين في الذاكرة ليواصل المعلم خطوات الحل
      let lastImageIndex = -1;
      for (let i = previousMessages.length - 1; i >= 0; i--) {
        if (previousMessages[i].imagePreview) {
          lastImageIndex = i;
          break;
        }
      }

      const historyPayload = previousMessages.map((m, idx) => ({
        role: m.role,
        content: m.content,
        ...(idx === lastImageIndex && m.imagePreview
          ? {
              imageBase64: m.imagePreview,
              imageMimeType: m.imageMimeType || "image/jpeg",
            }
          : {}),
      }));

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);
      let res: Response;
      try {
        res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            message: textToSend,
            history: historyPayload,
            gradeId,
            subjectId,
            subjectName: lesson.subject,
            lessonId: lesson.id,
            lessonData: toTutorLessonPayload(lesson),
            imageBase64: imagePayload?.dataUrl,
            imageMimeType: imagePayload?.mimeType,
            activationKey: activation?.activationKey,
            deviceId,
          }),
        });
      } finally {
        clearTimeout(timeoutId);
      }

      const rawText = await res.text();
      let data: {
        reply?: string;
        starsEarned?: number;
        requiresActivation?: boolean;
        consumeFreeQuota?: boolean;
        guardStatus?: string;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          res.ok
            ? "تعذر قراءة رد المعلم الذكي. يرجى المحاولة مرة أخرى."
            : "انقطع الاتصال مؤقتاً بالخادم. يرجى المحاولة مجدداً."
        );
      }

      if (res.status === 402 || data.requiresActivation) {
        setActivationModalReason("limit-reached");
        setActivationModalOpen(true);
        throw new Error(
          data.error ||
            "انتهت الرسائل المجانية الثلاث. يرجى تفعيل الاشتراك للمتابعة."
        );
      }

      if (!res.ok) {
        throw new Error(data.error || "تعذر الحصول على رد من المعلم الذكي.");
      }

      // لا نخصم من الرسائل المجانية إذا تم رفض السؤال باعتباره غير تربوي
      if (data.consumeFreeQuota !== false) {
        consumeFreeMessage();
      }

      const earned = data.starsEarned ?? 0;
      if (earned > 0) {
        awardExerciseSuccess(lesson.id, earned, 25);
        setStarToast(earned);
        setTimeout(() => setStarToast(null), 4000);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "",
          starsEarned: earned,
        },
      ]);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex h-[600px] flex-col overflow-hidden rounded-3xl border border-teal-200/80 bg-white shadow-sm">
      {starToast !== null && (
        <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2 animate-bounce rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-900 shadow-md">
          🌟 ممتاز! ربحت +{starToast} نجوم!
        </div>
      )}

      {/* ترويسة المحادثة */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-l from-teal-50 to-white px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-extrabold text-slate-900">
              المعلم الذكي — <bdi>{lesson.subject}</bdi>
            </h3>
            <p className="text-[11px] font-semibold text-slate-500">
              تقدّمك في هذا الدرس: {progress}%
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => triggerAutoExplain(lesson)}
          disabled={isLoading}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-50"
          title="إعادة شرح الدرس من البداية"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>إعادة الشرح</span>
        </button>
      </div>

      {/* سجل الرسائل */}
      <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 sm:max-w-[85%] ${
                  isUser
                    ? "rounded-tr-sm bg-teal-600 text-white shadow-xs"
                    : "rounded-tl-sm border border-slate-200/80 bg-[#f8fafc] text-slate-800"
                }`}
              >
                {msg.imagePreview && (
                  <div className="mb-2 overflow-hidden rounded-xl border border-white/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={msg.imagePreview}
                      alt="صورة التمرين المرفقة"
                      className="max-h-52 w-auto object-contain"
                    />
                  </div>
                )}

                {isUser ? (
                  <p
                    dir={detectTextDirection(msg.content)}
                    className={`whitespace-pre-wrap text-sm leading-relaxed ${
                      detectTextDirection(msg.content) === "ltr"
                        ? "text-left"
                        : "text-right"
                    }`}
                  >
                    {msg.content}
                  </p>
                ) : (
                  <>
                    <MathText content={msg.content} className="text-sm" />
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <SpeakMessageButton
                        messageId={msg.id}
                        content={msg.content}
                        speakingId={speakingId}
                        supported={speechSupported}
                        onToggle={toggleSpeak}
                      />
                      {msg.starsEarned && msg.starsEarned > 0 ? (
                        <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-600" />
                          <span>+{msg.starsEarned} نجوم!</span>
                        </div>
                      ) : null}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-end">
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              <span>المعلم الذكي يحضّر الشرح والتدريب...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {errorBanner && (
        <div className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="rounded p-0.5 hover:bg-rose-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* الإدخال السفلي */}
      <div className="border-t border-slate-100 bg-white p-3">
        {subMounted && !isActivated && (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-1.5 text-[11px] font-bold text-indigo-900">
            <span>
              {remainingFree > 0
                ? `التجربة المجانية: متبقّي ${remainingFree} من ${freeMessagesLimit} رسائل`
                : `انتهت الرسائل المجانية (${freeMessagesLimit}) للتجربة`}
            </span>
            <button
              type="button"
              onClick={() => {
                setActivationModalReason(
                  remainingFree > 0 ? "manual" : "limit-reached"
                );
                setActivationModalOpen(true);
              }}
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-indigo-700"
            >
              تفعيل الاشتراك
            </button>
          </div>
        )}
        {selectedImage && (
          <div className="mb-2.5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 p-2">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedImage.dataUrl}
                  alt="معاينة الصورة"
                  className="h-12 w-12 rounded-lg object-cover border border-teal-200"
                />
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  aria-label="حذف الصورة"
                  title="حذف الصورة"
                  className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs transition hover:bg-rose-700"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div>
                <p className="text-xs font-extrabold text-teal-900">
                  صورة التمرين جاهزة للإرسال
                </p>
                <p className="max-w-[180px] truncate text-[11px] text-teal-700">
                  {selectedImage.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              aria-label="حذف الصورة"
              title="حذف الصورة"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleImageFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            handleImageFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <QuickActionBar
          topic={lesson.title}
          disabled={isLoading}
          onSelect={(prompt) => sendMessage(prompt)}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-end gap-1.5"
        >
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={isLoading}
            title="تصوير التمرين من الكرّاس"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            title="رفع صورة تمرين من الحاسوب أو المعرض"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleVoiceRecording}
            disabled={isLoading || !voiceSupported}
            title={
              voiceSupported
                ? isRecording
                  ? "إيقاف التسجيل"
                  : "تسجيل صوتي"
                : "غير مدعوم"
            }
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition disabled:opacity-40 ${
              isRecording
                ? "animate-pulse border-rose-400 bg-rose-500 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
            }`}
          >
            {isRecording ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isRecording ? "جاري الاستماع..." : "اكتب إجابتك أو سؤالك هنا..."
            }
            className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={isLoading || (!input.trim() && !selectedImage)}
            className="flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl bg-teal-600 px-3.5 text-xs font-bold text-white transition hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400"
          >
            <span className="hidden sm:inline">إرسال</span>
            <SendHorizontal className="h-4 w-4 rotate-180" />
          </button>
        </form>
      </div>

      <ActivationModal
        isOpen={activationModalOpen}
        onClose={() => setActivationModalOpen(false)}
        reason={activationModalReason}
      />
    </div>
  );
}
