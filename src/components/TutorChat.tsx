"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  SendHorizontal,
  Sparkles,
  Star,
  BookOpen,
  Lightbulb,
  CheckCircle2,
  X,
  PanelRightOpen,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MathText, { detectTextDirection } from "@/components/MathText";
import ActivationModal from "@/components/ActivationModal";
import QuickActionBar from "@/components/QuickActionBar";
import {
  SpeakMessageButton,
  useTutorSpeech,
} from "@/components/SpeakMessageButton";
import {
  applyPublicConfigToGrades,
  getLessonVerificationBadge,
  toTutorLessonPayload,
} from "@/data/curriculum";
import { useGamification } from "@/lib/gamification";
import { resolveTutorSelection, replaceTutorWelcome, type TutorSelection } from "@/lib/tutorSelection";
import {
  usePublicPlatformConfig,
  useSubscription,
} from "@/lib/subscription";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreview?: string;
  imageMimeType?: string;
  starsEarned?: number;
}

interface TutorChatProps {
  gradeId: string;
  subjectId: string;
  lessonId?: string;
}

// تعريف مبسط لـ Web Speech API لدعم TypeScript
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

export default function TutorChat({
  gradeId,
  subjectId,
  lessonId,
}: TutorChatProps) {
  const { config: publicConfig, loaded } = usePublicPlatformConfig();
  const dynamicGrades = useMemo(
    () => applyPublicConfigToGrades(publicConfig),
    [publicConfig]
  );
  const selection = useMemo(
    () => resolveTutorSelection(dynamicGrades, gradeId, subjectId, lessonId),
    [dynamicGrades, gradeId, subjectId, lessonId]
  );

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7f6] text-sm font-bold text-slate-600" role="status">
        جاري فتح فضاء المعلم الذكي...
      </div>
    );
  }

  if (!selection) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar backHref="/" backLabel="العودة للرئيسية" />
        <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">الدرس أو المادة غير متاح حالياً</h1>
          <p className="text-sm text-slate-600">اختر مستوى ومادة ودرساً من القائمة المتوفرة حتى لا تتلقى شرحاً لدرس مختلف.</p>
          <Link href="/" className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white">العودة إلى المستويات الدراسية</Link>
        </main>
      </div>
    );
  }

  // Key by stable curriculum IDs, not object identity. A state update must
  // never recreate the conversation; selecting a different lesson must.
  return <TutorConversation key={selection.conversationKey} {...selection} />;
}

function TutorConversation({ grade, subject, activeLesson, activeTrimester }: TutorSelection) {
  const {
    state: gamification,
    mounted,
    awardExerciseSuccess,
    advanceLessonReading,
    getLessonProgress,
  } = useGamification();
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

  // حالة الصورة المرفوعة من الكرّاس
  const [selectedImage, setSelectedImage] = useState<{
    dataUrl: string;
    mimeType: string;
    name: string;
  } | null>(null);

  // حالة التسجيل الصوتي
  const [isRecording, setIsRecording] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const {
    speakingId,
    supported: speechSupported,
    toggleSpeak,
    stopSpeech,
  } = useTutorSpeech();

  const currentLessonId = activeLesson?.id ?? `${grade.id}-${subject.id}`;
  const activeLessonId = activeLesson?.id;
  const activeLessonTitle = activeLesson?.title;
  const lessonProgress = mounted ? getLessonProgress(currentLessonId) : 0;

  // Use scalar dependencies: the runtime grade builder may reconstruct lesson
  // objects. Those new references must not clear actual chat messages.
  useEffect(() => {
    stopSpeech();
    const welcomeText = activeLessonTitle
      ? `أهلاً بك يا بطل في درس **${activeLessonTitle}** (${subject.name} - ${grade.name})! 🌟\n\nيمكنك أن تسألني أي سؤال، أو ترفع **صورة تمرين من كرّاسك** لنحلّه معاً خطوة بخطوة، أو تستعمل **الميكروفون** للتحدّث بصوتك.`
      : `أهلاً بك في فضاء المعلم الذكي لمادة **${subject.name}** (${grade.name})! 🌟\n\nاكتب سؤالك أو صوّر تمرينك لنبدأ معاً.`;

    // Idempotent even when React re-runs effects or public config is refreshed:
    // update the welcome message, but never discard an ongoing conversation.
    setMessages((prev) => replaceTutorWelcome<ChatMessage>(prev, {
      id: `welcome-${currentLessonId}`, role: "assistant", content: welcomeText,
    }));
    if (activeLessonId) {
      advanceLessonReading(activeLessonId, 15);
    }
  }, [
    currentLessonId,
    activeLessonId,
    activeLessonTitle,
    subject.name,
    grade.name,
    advanceLessonReading,
    stopSpeech,
  ]);

  // التحقق من دعم الإملاء الصوتي في المتصفح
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

  // التمرير التلقائي لآخر رسالة
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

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
      setErrorBanner(
        "متصفحك الحالي لا يدعم التسجيل الصوتي المباشر. يمكنك استخدام متصفح Chrome أو Edge."
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang =
      subject.language === "fr"
        ? "fr-FR"
        : subject.language === "en"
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
      setErrorBanner("تعذر التقاط الصوت. تأكد من السماح للمتصفح باستعمال الميكروفون.");
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    setErrorBanner(null);
    setIsRecording(true);
    try {
      recognition.start();
    } catch {
      setIsRecording(false);
      setVoiceSupported(false);
      setErrorBanner(
        "المتصفح الحالي لا يسمح بتشغيل الميكروفون مباشرة. جرب Chrome أو Safari."
      );
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend && !selectedImage) return;
    if (isLoading) return;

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
      let lastImageIndex = -1;
      for (let i = previousMessages.length - 1; i >= 0; i--) {
        if (previousMessages[i].imagePreview) {
          lastImageIndex = i;
          break;
        }
      }

      const historyPayload = previousMessages
        .filter((m) => !m.id.startsWith("welcome-"))
        .map((m) => {
          const originalIndex = previousMessages.indexOf(m);
          return {
            role: m.role,
            content: m.content,
            ...(originalIndex === lastImageIndex && m.imagePreview
              ? {
                  imageBase64: m.imagePreview,
                  imageMimeType: m.imageMimeType || "image/jpeg",
                }
              : {}),
          };
        });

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
            gradeId: grade.id,
            subjectId: subject.id,
            subjectName: subject.name,
            lessonId: activeLesson?.id,
            lessonData: activeLesson
              ? toTutorLessonPayload(activeLesson)
              : undefined,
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
            ? "تعذر قراءة رد المعلم الذكي. يرجى إعادة المحاولة."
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

      if (data.consumeFreeQuota !== false) {
        consumeFreeMessage();
      }

      const earned = data.starsEarned ?? 0;
      if (earned > 0) {
        awardExerciseSuccess(currentLessonId, earned, 25);
        setStarToast(earned);
        setTimeout(() => setStarToast(null), 4000);
      }

      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("لم يصل نص الإجابة من المعلم الذكي. يرجى إعادة المحاولة.");
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        starsEarned: earned,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions = useMemo(
    () => [
      {
        label: "بسّط لي هذا الدرس",
        prompt:
          activeLesson?.samplePrompt ||
          `اشرح لي أساسيات درس ${activeLesson?.title ?? subject.name} بأسلوب مبسط جداً.`,
      },
      {
        label: "اعطني ملخّص القوانين",
        prompt: `لخّص لي أهم القواعد والقوانين في درس "${activeLesson?.title ?? subject.name}" في نقاط واضحة.`,
      },
      {
        label: "اختبرني بسؤال للنجوم ⭐",
        prompt: `اطرح عليّ سؤالاً أو تمريناً تطبيقياً قصيراً حول درس "${activeLesson?.title ?? subject.name}" لأحلّه وأربح نجوماً.`,
      },
    ],
    [activeLesson, subject.name]
  );

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="space-y-5">
        {/* بطاقة الدرس الحالي */}
        <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 to-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white">
              {grade.shortLabel}
            </span>
            <span className="text-xs font-bold text-teal-800">
              {subject.name}
            </span>
          </div>

          {(() => {
            const sideDir: "ltr" | "rtl" = activeLesson?.dir ?? subject.dir;
            const docBadge = activeLesson
              ? getLessonVerificationBadge(activeLesson)
              : null;
            return (
              <>
                <h2
                  dir={sideDir}
                  className={`mt-3 text-base font-extrabold text-slate-900 ${
                    sideDir === "ltr" ? "text-left" : "text-right"
                  }`}
                >
                  <MathText
                    content={activeLesson?.title ?? subject.name}
                    dir={sideDir}
                    inline
                  />
                </h2>
                {activeTrimester && (
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {activeTrimester.name}
                  </p>
                )}
                {activeLesson && (
                  <>
                    {activeLesson.domain && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          dir={sideDir}
                          lang={activeLesson.language}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700"
                        >
                          {activeLesson.domain}
                        </span>
                      </div>
                    )}
                    {(activeLesson.key_rule || activeLesson.summary) && (
                      <div className="mt-2.5 rounded-xl border border-teal-100 bg-white/90 p-3">
                        <p className="mb-1 text-[11px] font-extrabold text-teal-900">
                          {activeLesson.key_rule
                            ? "القاعدة الجوهرية"
                            : "محاور الدرس"}
                        </p>
                        <MathText
                          content={activeLesson.key_rule || activeLesson.summary}
                          dir={sideDir}
                          className="text-xs text-slate-700"
                        />
                      </div>
                    )}
                    {activeLesson.core_concepts.length > 0 && (
                      <div className="mt-2">
                        <p className="mb-1 text-[11px] font-extrabold text-slate-700">
                          المفاهيم الأساسية
                        </p>
                        <ul
                          dir={sideDir}
                          lang={activeLesson.language}
                          className={`space-y-1 text-[11px] text-slate-600 ${
                            sideDir === "ltr" ? "text-left" : "text-right"
                          }`}
                        >
                          {activeLesson.core_concepts.map((concept, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                              <div className="min-w-0 flex-1">
                                <MathText content={concept} dir={sideDir} inline />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {docBadge && (
                      <div className="mt-2.5 space-y-1 rounded-xl border border-slate-200/80 bg-white p-2.5 text-[11px]">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${docBadge.className}`}
                        >
                          {docBadge.label}
                        </span>
                        <p className="font-semibold text-slate-600">
                          المصدر: {activeLesson.source_title}
                        </p>
                        {activeLesson.source_url && (
                          <a
                            href={activeLesson.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block font-bold text-teal-700 hover:underline"
                          >
                            رابط المرجع ↗
                          </a>
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            );
          })()}

          {/* شريط التقدم للدرس */}
          <div className="mt-4 border-t border-teal-100 pt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-600">تقدّمك في الدرس</span>
              <span className="font-extrabold text-teal-700">
                {lessonProgress}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-teal-100">
              <div
                className="h-full rounded-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${lessonProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* اقتراحات سريعة */}
        <div>
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            بدايات سريعة للمحادثة
          </h3>
          <div className="space-y-2">
            {quickActions.map((action) => (
              <button
                key={action.label}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setMobileSidebarOpen(false);
                  sendMessage(action.prompt);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-right text-xs font-bold text-slate-700 transition hover:border-teal-400 hover:bg-teal-50/70 hover:text-teal-900 disabled:opacity-50"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>

        {/* دروس أخرى في نفس الثلاثي */}
        {activeTrimester && activeTrimester.lessons.length > 1 && (
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
              <BookOpen className="h-4 w-4 text-indigo-500" />
              دروس {activeTrimester.name}
            </h3>
            <div className="space-y-1.5">
              {activeTrimester.lessons.map((l) => {
                const isCurrent = l.id === activeLesson?.id;
                const p = mounted ? getLessonProgress(l.id) : 0;
                return (
                  <Link
                    key={l.id}
                    href={`/tutor?grade=${grade.id}&subject=${subject.id}&lesson=${l.id}`}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                      isCurrent
                        ? "bg-slate-900 font-bold text-white"
                        : "bg-slate-50 font-semibold text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="truncate">{l.title}</span>
                    {p >= 75 ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <span
                        className={`shrink-0 text-[10px] ${
                          isCurrent ? "text-teal-300" : "text-slate-400"
                        }`}
                      >
                        {p}%
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ملخص النجوم */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs">
        <div className="flex items-center justify-between font-bold text-amber-900">
          <span className="flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            مجموع النجوم
          </span>
          <span>{mounted ? gamification.stars : 0}</span>
        </div>
        <p className="mt-1 text-[11px] text-amber-800/80">
          أجب عن أسئلة المعلم أو حلّ تمرينك لتحصل على +10 نجوم في كل مرة!
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f7f6]">
      <Navbar
        activeGradeLabel={`${grade.shortLabel} • ${subject.name}`}
        backHref={`/grade/${grade.id}`}
        backLabel="قائمة الدروس"
      />

      {/* إشعار ربح النجوم */}
      {starToast !== null && (
        <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 animate-bounce rounded-2xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-extrabold text-amber-900 shadow-lg">
          🌟 أحسنت! ربحت +{starToast} نجوم وتقدّمت في الدرس!
        </div>
      )}

      {/* الهيكل المقسم: شريط جانبي + مساحة المحادثة */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-4 overflow-hidden px-3 py-3 sm:px-6 sm:py-5">
        {/* الشريط الجانبي على الشاشات الكبيرة */}
        <aside className="hidden w-80 shrink-0 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
          {sidebarContent}
        </aside>

        {/* الدرج الجانبي للهواتف */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900">
                  تفاصيل الدرس
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* مساحة المحادثة التفاعلية */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          {/* رأس المحادثة */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1
                  dir={activeLesson?.dir ?? subject.dir}
                  className="truncate text-sm font-extrabold text-slate-900 sm:text-base"
                >
                  {activeLesson?.title ?? `المعلم الذكي - ${subject.name}`}
                </h1>
                <p className="text-[11px] font-semibold text-slate-500">
                  {grade.name} • <bdi dir={subject.dir}>{subject.name}</bdi>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 lg:hidden"
            >
              <PanelRightOpen className="h-4 w-4 text-teal-600" />
              <span>الدرس ({lessonProgress}%)</span>
            </button>
          </div>

          {/* سجل الرسائل */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-3xl px-4 py-3 sm:max-w-[80%] sm:px-5 ${
                      isUser
                        ? "rounded-tr-md bg-teal-600 text-white shadow-xs"
                        : "rounded-tl-md border border-slate-200/80 bg-[#f8fafc] text-slate-800"
                    }`}
                  >
                    {msg.imagePreview && (
                      <div className="mb-2.5 overflow-hidden rounded-2xl border border-white/20 bg-black/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={msg.imagePreview}
                          alt="صورة التمرين المرفقة"
                          className="max-h-64 w-auto object-contain"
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
                        <MathText content={msg.content} className="text-sm sm:text-[15px]" />
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <SpeakMessageButton
                            messageId={msg.id}
                            content={msg.content}
                            speakingId={speakingId}
                            supported={speechSupported}
                            onToggle={toggleSpeak}
                          />
                          {msg.starsEarned && msg.starsEarned > 0 ? (
                            <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" />
                              <span>+{msg.starsEarned} نجوم مكتسبة!</span>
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
                <div className="flex items-center gap-2 rounded-3xl rounded-tl-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                  <span>المعلم الذكي يقرأ ويفكر في الشرح...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* شريط الأخطاء إن وجد */}
          {errorBanner && (
            <div className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="rounded-lg p-1 hover:bg-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* منطقة الإدخال السفلية */}
          <div className="border-t border-slate-100 bg-white p-3 sm:p-4">
            {subMounted && !isActivated && (
              <div className="mb-2.5 flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-900">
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
                  className="rounded-xl bg-indigo-600 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-indigo-700"
                >
                  تفعيل الاشتراك
                </button>
              </div>
            )}
            {/* معاينة الصورة قبل الإرسال */}
            {selectedImage && (
              <div className="mb-3 flex items-center justify-between rounded-2xl border border-teal-200 bg-teal-50/60 p-2.5">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedImage.dataUrl}
                      alt="معاينة صورة الكراس"
                      className="h-14 w-14 rounded-xl object-cover border border-teal-200"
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
                      صورة تمرين جاهزة للتحليل
                    </p>
                    <p className="max-w-[200px] truncate text-[11px] text-teal-700">
                      {selectedImage.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  aria-label="حذف الصورة"
                  title="حذف الصورة"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* مدخلات الملفات المخفية */}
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
              topic={activeLesson?.title ?? subject.name}
              disabled={isLoading}
              onSelect={(prompt) => sendMessage(prompt)}
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-end gap-2"
            >
              {/* أزرار الكاميرا ورفع الصورة والصوت */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isLoading}
                  title="تصوير التمرين من الكرّاس"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                >
                  <Camera className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  title="رفع صورة تمرين من الحاسوب أو المعرض"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                >
                  <ImagePlus className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  disabled={isLoading || !voiceSupported}
                  title={
                    voiceSupported
                      ? isRecording
                        ? "إيقاف التسجيل الصوتي"
                        : "تحدّث بسؤالك بالصوت"
                      : "الإملاء الصوتي غير مدعوم في هذا المتصفح"
                  }
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition disabled:opacity-40 ${
                    isRecording
                      ? "animate-pulse border-rose-400 bg-rose-500 text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                  }`}
                >
                  {isRecording ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </button>
              </div>

              {/* حقل كتابة السؤال */}
              <div className="relative flex-1">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder={
                    isRecording
                      ? "جاري الاستماع لصوتك... تكلّم الآن"
                      : "اكتب سؤالك، أو الصق معادلة، أو ارفع صورة تمرينك..."
                  }
                  className="max-h-32 min-h-[44px] w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* زر الإرسال */}
              <button
                type="submit"
                disabled={isLoading || (!input.trim() && !selectedImage)}
                className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-teal-600 px-4 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                <span className="hidden sm:inline">إرسال</span>
                <SendHorizontal className="h-4 w-4 rotate-180" />
              </button>
            </form>
          </div>
        </section>
      </div>

      <ActivationModal
        isOpen={activationModalOpen}
        onClose={() => setActivationModalOpen(false)}
        reason={activationModalReason}
      />
    </div>
  );
}
