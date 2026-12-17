/**
 * تنظيف رقم الهاتف التونسي وإرجاع 8 أرقام صافية (بعد إزالة الفراغات ورمز الدولة +216/00216 إن وُجد)
 */
export function normalizeTunisianPhone(raw?: string | null): string {
  if (!raw) return "";
  const compact = raw.replace(/[\s\-().]/g, "");
  const withoutPrefix = compact.replace(/^(?:\+|00)?216(?=\d{8}$)/, "");
  return withoutPrefix;
}

/**
 * التحقق من صحة رقم الهاتف التونسي (8 أرقام)
 */
export function isValidTunisianPhone(raw?: string | null): boolean {
  const normalized = normalizeTunisianPhone(raw);
  return /^\d{8}$/.test(normalized);
}
