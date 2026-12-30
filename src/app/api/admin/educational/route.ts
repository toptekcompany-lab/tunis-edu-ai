import { NextRequest, NextResponse } from "next/server";
import { RAW_CORRIGE_CURRICULA, type CorrigeCurriculumData } from "@/data/curriculum";
import { adminErrorResponse, requireAdminSession } from "@/lib/adminAuth";
import {
  invalidateAdminRuntimeCaches,
  recordAdminAuditLog,
} from "@/lib/adminConfigStore";
import { validateCurriculumJsonPayload } from "@/lib/adminDefaults";
import type {
  CurriculumPublishStatus,
  CurriculumVersionRecord,
  ManagedBranchItem,
  ManagedLevelItem,
} from "@/lib/adminTypes";

export const dynamic = "force-dynamic";

interface EducationalBody {
  action?:
    | "save_structure"
    | "import_json"
    | "create_draft_from_baseline"
    | "save_version_payload"
    | "transition_version";
  levels?: ManagedLevelItem[];
  branches?: ManagedBranchItem[];
  hidden_subjects?: Record<string, string[]>;
  level_id?: string;
  version_label?: string;
  change_note?: string;
  raw_json?: unknown;
  status?: CurriculumPublishStatus;
  version_id?: string;
  activate?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAdminSession(req);
    const body = (await req.json()) as EducationalBody;
    const action = body.action;

    if (action === "save_structure") {
      if (!Array.isArray(body.levels) || body.levels.length === 0) {
        return NextResponse.json(
          { error: "قائمة المستويات لا يمكن أن تكون فارغة." },
          { status: 400 }
        );
      }

      const payload = {
        id: "default",
        levels: body.levels,
        branches: Array.isArray(body.branches) ? body.branches : [],
        hidden_subjects: body.hidden_subjects ?? {},
        updated_at: new Date().toISOString(),
        updated_by: session.email,
      };

      const { data, error } = await session.db
        .from("educational_settings")
        .upsert(payload, { onConflict: "id" })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "save_educational_structure",
        targetSection: "educational_settings",
        summary: `تحديث هيكلة المستويات (${body.levels.length}) والشعب (${payload.branches.length}) والمواد المخفية`,
        metadata: {
          enabledLevels: body.levels.filter((l) => l.enabled).map((l) => l.id),
        },
      });

      return NextResponse.json({ ok: true, educationalSettings: data });
    }

    if (action === "import_json") {
      let parsed: unknown = body.raw_json;
      if (typeof parsed === "string") {
        try {
          parsed = JSON.parse(parsed);
        } catch {
          return NextResponse.json(
            { error: "النص المدخل ليس ملف JSON صالحاً." },
            { status: 400 }
          );
        }
      }

      const validation = validateCurriculumJsonPayload(parsed);
      if (!validation.valid || !validation.data) {
        return NextResponse.json(
          { error: validation.error || "فشل التحقق من بنية المنهج." },
          { status: 400 }
        );
      }

      const targetLevelId = body.level_id?.trim() || validation.data.level_id;
      if (targetLevelId !== validation.data.level_id) {
        return NextResponse.json(
          { error: "معرّف المستوى داخل JSON لا يطابق المستوى المختار." },
          { status: 400 }
        );
      }
      if (validation.lessonCount === 0) {
        return NextResponse.json(
          { error: "ملف المنهج لا يحتوي على دروس." },
          { status: 400 }
        );
      }
      const versionLabel =
        body.version_label?.trim() ||
        `v-${new Date().toISOString().slice(0, 10)}`;
      const status: CurriculumPublishStatus =
        body.status === "in_review" ? "in_review" : "draft";

      const { data, error } = await session.db
        .from("curriculum_versions")
        .insert({
          level_id: targetLevelId,
          version_label: versionLabel,
          status,
          is_active: false,
          payload: { ...validation.data, level_id: targetLevelId },
          lesson_count: validation.lessonCount,
          change_note:
            body.change_note?.trim() ||
            `استيراد JSON (${validation.lessonCount} درساً، ${validation.subjectCount} مادة)`,
          created_by: session.email,
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "import_curriculum_json",
        targetSection: "curriculum_versions",
        summary: `استيراد مسودة منهج لـ ${targetLevelId} (${validation.lessonCount} درساً)`,
        metadata: {
          levelId: targetLevelId,
          versionLabel,
          lessonCount: validation.lessonCount,
        },
      });

      return NextResponse.json({
        ok: true,
        version: data,
        lessonCount: validation.lessonCount,
        subjectCount: validation.subjectCount,
      });
    }

    if (action === "create_draft_from_baseline") {
      const targetLevelId = body.level_id?.trim();
      if (!targetLevelId) {
        return NextResponse.json(
          { error: "معرّف المستوى مطلوب لإنشاء مسودة." },
          { status: 400 }
        );
      }

      const baselineMatch = Object.values(RAW_CORRIGE_CURRICULA).find(
        (c) => c.level_id === targetLevelId
      );

      const starterPayload: CorrigeCurriculumData = baselineMatch ?? {
        platform: "Rafiqi Smart",
        level_id: targetLevelId,
        level_name: body.version_label?.trim() || targetLevelId,
        trimesters: [
          { trimester_number: 1, trimester_name: "الثلاثي الأول", subjects: [] },
          { trimester_number: 2, trimester_name: "الثلاثي الثاني", subjects: [] },
          { trimester_number: 3, trimester_name: "الثلاثي الثالث", subjects: [] },
        ],
      };

      const validation = validateCurriculumJsonPayload(starterPayload);
      const label = `draft-${new Date().toISOString().slice(0, 16).replace("T", "-")}`;

      const { data, error } = await session.db
        .from("curriculum_versions")
        .insert({
          level_id: targetLevelId,
          version_label: label,
          status: "draft",
          is_active: false,
          payload: starterPayload,
          lesson_count: validation.lessonCount,
          change_note:
            body.change_note?.trim() || "نسخة مسودة منشأة للتحرير والمراجعة",
          created_by: session.email,
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "create_curriculum_draft",
        targetSection: "curriculum_versions",
        summary: `إنشاء مسودة تحرير لمنهج ${targetLevelId}`,
        metadata: { levelId: targetLevelId, label },
      });

      return NextResponse.json({ ok: true, version: data });
    }

    if (action === "save_version_payload") {
      if (!body.version_id || !body.raw_json) {
        return NextResponse.json(
          { error: "بيانات النسخة والمحتوى مطلوبة." },
          { status: 400 }
        );
      }

      const validation = validateCurriculumJsonPayload(body.raw_json);
      if (!validation.valid || !validation.data) {
        return NextResponse.json(
          { error: validation.error || "بيانات المنهج المعدلة غير صالحة." },
          { status: 400 }
        );
      }

      const { data: existing, error: fetchErr } = await session.db
        .from("curriculum_versions")
        .select("*")
        .eq("id", body.version_id)
        .single<CurriculumVersionRecord>();

      if (fetchErr || !existing) {
        return NextResponse.json(
          { error: "لم يتم العثور على النسخة المطلوبة." },
          { status: 404 }
        );
      }

      if (validation.data.level_id !== existing.level_id) {
        return NextResponse.json({ error: "معرّف المستوى داخل JSON لا يطابق مستوى النسخة." }, { status: 400 });
      }

      // إذا كانت النسخة معتمدة ونشطة، نُنشئ مسودة جديدة حفاظاً على النسخة الاحتياطية والرجوع للخلف
      if (existing.is_active || existing.status === "approved") {
        const forkedLabel = `${existing.version_label}-rev-${Date.now().toString().slice(-4)}`;
        const { data: forked, error: forkErr } = await session.db
          .from("curriculum_versions")
          .insert({
            level_id: existing.level_id,
            version_label: forkedLabel,
            status: "draft",
            is_active: false,
            payload: validation.data,
            lesson_count: validation.lessonCount,
            change_note:
              body.change_note?.trim() ||
              `تعديل مشتق من النسخة ${existing.version_label}`,
            created_by: session.email,
          })
          .select("*")
          .single();

        if (forkErr) {
          return NextResponse.json({ error: forkErr.message }, { status: 400 });
        }

        await recordAdminAuditLog(session.db, {
          adminUserId: session.userId,
          adminEmail: session.email,
          action: "fork_curriculum_draft",
          targetSection: "curriculum_versions",
          summary: `إنشاء مسودة معدّلة ${forkedLabel} (${validation.lessonCount} درساً)`,
        });

        return NextResponse.json({ ok: true, version: forked, forked: true });
      }

      const { data: updated, error: updErr } = await session.db
        .from("curriculum_versions")
        .update({
          payload: validation.data,
          lesson_count: validation.lessonCount,
          change_note: body.change_note?.trim() || existing.change_note,
        })
        .eq("id", existing.id)
        .select("*")
        .single();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 400 });
      }

      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "save_curriculum_draft",
        targetSection: "curriculum_versions",
        summary: `حفظ تعديلات مسودة ${existing.version_label} (${validation.lessonCount} درساً)`,
      });

      return NextResponse.json({ ok: true, version: updated });
    }

    if (action === "transition_version") {
      if (!body.version_id || !body.status) {
        return NextResponse.json(
          { error: "معرّف النسخة والحالة الجديدة مطلوبان." },
          { status: 400 }
        );
      }

      const { data: target, error: findErr } = await session.db
        .from("curriculum_versions")
        .select("*")
        .eq("id", body.version_id)
        .single<CurriculumVersionRecord>();

      if (findErr || !target) {
        return NextResponse.json(
          { error: "لم يتم العثور على النسخة." },
          { status: 404 }
        );
      }

      const shouldActivate =
        body.status === "approved" && body.activate !== false;

      if (shouldActivate) {
        const validation = validateCurriculumJsonPayload(target.payload);
        if (!validation.valid || validation.lessonCount === 0 || validation.data?.level_id !== target.level_id) {
          return NextResponse.json(
            {
              error: `لا يمكن اعتماد نسخة غير سليمة: ${validation.error || "المنهج فارغ أو معرّف المستوى غير مطابق."}`,
            },
            { status: 400 }
          );
        }

        await session.db
          .from("curriculum_versions")
          .update({ is_active: false })
          .eq("level_id", target.level_id)
          .neq("id", target.id);
      }

      const { data: updated, error: updErr } = await session.db
        .from("curriculum_versions")
        .update({
          status: body.status,
          is_active: body.status === "archived" ? false : shouldActivate,
        })
        .eq("id", target.id)
        .select("*")
        .single();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 400 });
      }

      invalidateAdminRuntimeCaches();
      await recordAdminAuditLog(session.db, {
        adminUserId: session.userId,
        adminEmail: session.email,
        action: "transition_curriculum_version",
        targetSection: "curriculum_versions",
        summary: `تغيير حالة نسخة ${target.version_label} (${target.level_id}) إلى ${body.status}${shouldActivate ? " وتفعيلها" : ""}`,
        metadata: {
          versionId: target.id,
          levelId: target.level_id,
          status: body.status,
          activated: shouldActivate,
        },
      });

      return NextResponse.json({ ok: true, version: updated });
    }

    return NextResponse.json({ error: "إجراء غير معروف." }, { status: 400 });
  } catch (err) {
    return adminErrorResponse(err, "تعذر تنفيذ العملية التربوية");
  }
}
