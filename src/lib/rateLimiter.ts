interface RateBucket {
  timestamps: number[];
  rejectedTimestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  reason?: string;
}

const MINUTE_WINDOW_MS = 60 * 1000;
const HOUR_WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_MINUTE = 20;
const MAX_REQUESTS_PER_HOUR = 150;
const MAX_REJECTED_PER_10_MIN = 12;
const REJECTED_WINDOW_MS = 10 * 60 * 1000;

const buckets = new Map<string, RateBucket>();

function pruneOlderThan(list: number[], cutoff: number): number[] {
  return list.filter((ts) => ts > cutoff);
}

function getBucket(key: string, now: number): RateBucket {
  const existing = buckets.get(key);
  if (!existing) {
    const created: RateBucket = { timestamps: [], rejectedTimestamps: [] };
    buckets.set(key, created);
    return created;
  }
  existing.timestamps = pruneOlderThan(existing.timestamps, now - HOUR_WINDOW_MS);
  existing.rejectedTimestamps = pruneOlderThan(
    existing.rejectedTimestamps,
    now - REJECTED_WINDOW_MS
  );
  return existing;
}

/**
 * التحقق من حد الطلبات لكل معرّف (جهاز / مفتاح تفعيل / عنوان شبكة)
 * يشمل الطلبات المرفوضة لمنع الاستغلال وإغراق الخادم
 */
export function checkGuardRateLimit(identifiers: string[]): RateLimitResult {
  const now = Date.now();
  const keys = Array.from(
    new Set(identifiers.map((id) => id.trim()).filter(Boolean))
  );

  if (keys.length === 0) {
    keys.push("anonymous");
  }

  for (const key of keys) {
    const bucket = getBucket(key, now);

    if (bucket.rejectedTimestamps.length >= MAX_REJECTED_PER_10_MIN) {
      const oldest = bucket.rejectedTimestamps[0];
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          10,
          Math.ceil((oldest + REJECTED_WINDOW_MS - now) / 1000)
        ),
        reason:
          "تم تسجيل عدة طلبات متتالية خارج النطاق التربوي. يرجى الانتظار قليلاً ثم طرح سؤال دراسي.",
      };
    }

    const lastMinuteCount = bucket.timestamps.filter(
      (ts) => ts > now - MINUTE_WINDOW_MS
    ).length;
    if (lastMinuteCount >= MAX_REQUESTS_PER_MINUTE) {
      return {
        allowed: false,
        retryAfterSeconds: 30,
        reason:
          "تم إرسال عدد كبير من الطلبات في وقت قصير. يرجى الانتظار لحظات قبل المحاولة مجدداً.",
      };
    }

    if (bucket.timestamps.length >= MAX_REQUESTS_PER_HOUR) {
      return {
        allowed: false,
        retryAfterSeconds: 120,
        reason:
          "تم بلوغ الحد الأقصى المؤقت للطلبات في هذه الساعة. يرجى المتابعة بعد قليل.",
      };
    }
  }

  for (const key of keys) {
    const bucket = getBucket(key, now);
    bucket.timestamps.push(now);
  }

  // تنظيف دوري للذاكرة عند تضخم الخريطة
  if (buckets.size > 5000) {
    for (const [k, b] of buckets.entries()) {
      if (
        b.timestamps.length === 0 &&
        b.rejectedTimestamps.length === 0
      ) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true };
}

/**
 * تسجيل الطلبات المرفوضة أيضاً ضمن نافذة الحماية لمنع التحايل المتكرر
 */
export function recordRejectedAttempt(identifiers: string[]): void {
  const now = Date.now();
  const keys = Array.from(
    new Set(identifiers.map((id) => id.trim()).filter(Boolean))
  );
  for (const key of keys.length > 0 ? keys : ["anonymous"]) {
    const bucket = getBucket(key, now);
    bucket.rejectedTimestamps.push(now);
  }
}
