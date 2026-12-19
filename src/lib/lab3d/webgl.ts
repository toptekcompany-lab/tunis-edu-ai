export function detectWebGLSupport(): { supported: boolean; reason?: string } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { supported: false, reason: "SSR" };
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl", { failIfMajorPerformanceCaveat: false });
    if (!gl) {
      return {
        supported: false,
        reason: "متصفحك أو جهازك لا يفعّل WebGL لعرض التصميم ثلاثي الأبعاد.",
      };
    }
    return { supported: true };
  } catch {
    return {
      supported: false,
      reason: "تعذّر تهيئة محرك WebGL في هذا المتصفح.",
    };
  }
}
