import { NextRequest, NextResponse } from "next/server";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import type { UsageLogRecord } from "@/lib/adminTypes";

export const dynamic = "force-dynamic";

const MAX_DAYS = 31;
const MAX_ROWS = 1000;

function parseDay(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const params = req.nextUrl.searchParams;
    const todayParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Tunis",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const todayPart = (type: string) => todayParts.find((part) => part.type === type)?.value ?? "";
    const tunisianToday = `${todayPart("year")}-${todayPart("month")}-${todayPart("day")}`;
    const defaultEnd = parseDay(tunisianToday)!;
    const defaultStart = new Date(defaultEnd);
    defaultStart.setUTCDate(defaultStart.getUTCDate() - 6);

    const fromParam = params.get("from");
    const toParam = params.get("to");
    const parsedFrom = parseDay(fromParam);
    const parsedTo = parseDay(toParam);
    if ((fromParam && !parsedFrom) || (toParam && !parsedTo)) {
      return NextResponse.json({ error: "صيغة التاريخ غير صالحة." }, { status: 400 });
    }
    const from = parsedFrom ?? defaultStart;
    const through = parsedTo ?? defaultEnd;
    const days = Math.floor((through.getTime() - from.getTime()) / 86_400_000) + 1;
    if (days < 1 || days > MAX_DAYS || through > defaultEnd) {
      return NextResponse.json(
        { error: `اختر فترة من يوم إلى ${MAX_DAYS} يوماً لا تتجاوز اليوم.` },
        { status: 400 }
      );
    }

    const endExclusive = new Date(through);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);

    const { data, error } = await session.db
      .from("usage_logs")
      .select(
        "id, provider, model, grade_id, subject_id, guard_status, prompt_tokens, completion_tokens, total_tokens, estimated_cost_usd, success, error_code, latency_ms, created_at"
      )
      .gte("created_at", from.toISOString())
      .lt("created_at", endExclusive.toISOString())
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS + 1);

    if (error) {
      return NextResponse.json(
        { error: "تعذر جلب سجل التقرير الأسبوعي من قاعدة البيانات." },
        { status: 500 }
      );
    }

    const rows = (data ?? []) as Array<Omit<UsageLogRecord, "session_hash">>;
    return NextResponse.json({
      logs: rows.slice(0, MAX_ROWS),
      truncated: rows.length > MAX_ROWS,
      from: from.toISOString().slice(0, 10),
      to: through.toISOString().slice(0, 10),
    });
  } catch (err) {
    return adminErrorResponse(err, "تعذر تحميل التقرير التربوي الأسبوعي");
  }
}
