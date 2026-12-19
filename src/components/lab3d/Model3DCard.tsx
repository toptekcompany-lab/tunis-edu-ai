"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Box, ExternalLink, Maximize2, Ruler } from "lucide-react";
import ThreeViewport, { type ThreeViewportHandle } from "./ThreeViewport";
import {
  computeSceneMetrics,
  parseAI3DModelBlock,
  type ProjectionMode,
} from "@/lib/lab3d/schema";
import { formatLength, formatVolume } from "@/lib/lab3d/units";

const IMPORT_STORAGE_KEY = "rafiqi-3d-lab-import";

const VIEW_BUTTONS: Array<{ id: ProjectionMode; label: string }> = [
  { id: "isometric", label: "Isométrique" },
  { id: "perspective", label: "3D" },
  { id: "front", label: "أمامي" },
  { id: "top", label: "علوي" },
  { id: "side", label: "جانبي" },
];

export default function Model3DCard({ raw }: { raw: string }) {
  const payload = useMemo(() => parseAI3DModelBlock(raw), [raw]);
  const [projection, setProjection] = useState<ProjectionMode>(
    payload?.recommendedView ?? "isometric"
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const viewportRef = useRef<ThreeViewportHandle | null>(null);

  const metrics = useMemo(
    () => (payload ? computeSceneMetrics(payload.doc) : null),
    [payload]
  );
  const selectedNode = useMemo(
    () => (payload ? payload.doc.nodes.find((n) => n.id === selectedId) ?? null : null),
    [payload, selectedId]
  );

  if (!payload || !metrics) {
    return (
      <div
        dir="rtl"
        className="my-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs font-medium text-amber-900"
      >
        تعذّر عرض المجسم ثلاثي الأبعاد لأن بنيته غير مكتملة. يمكنك الضغط على زر
        <span className="mx-1 font-bold">«اشرح لي بالمجسم ثلاثي الأبعاد»</span>
        لإعادة توليده بدقة.
      </div>
    );
  }

  const unit = payload.doc.unit;

  const handleOpenInLab = () => {
    try {
      window.localStorage.setItem(IMPORT_STORAGE_KEY, JSON.stringify(payload.doc));
    } catch {
      // Ignore storage quota errors
    }
  };

  return (
    <div
      dir="rtl"
      className="my-3 overflow-hidden rounded-2xl border border-teal-200/80 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-l from-teal-50/80 via-white to-sky-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
            <Box className="h-4 w-4" />
          </span>
          <div>
            <h4 className="text-xs font-extrabold text-slate-900 sm:text-sm">
              {payload.title}
            </h4>
            {payload.description && (
              <p className="text-[11px] text-slate-600">{payload.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => viewportRef.current?.frameScene()}
            title="توسيط المجسم"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Maximize2 className="h-3 w-3" />
            توسيط
          </button>
          <Link
            href="/3d-lab"
            onClick={handleOpenInLab}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-1 text-[11px] font-extrabold text-white shadow-xs transition hover:bg-teal-700"
          >
            <ExternalLink className="h-3 w-3" />
            افتح في مخبر التصميم 3D
          </Link>
        </div>
      </div>

      {/* Projections toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {VIEW_BUTTONS.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setProjection(btn.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                projection === btn.id
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div
          dir="ltr"
          className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-600"
        >
          <Ruler className="h-3.5 w-3.5 text-teal-600" />
          <span>
            {formatLength(metrics.boundsCm.x, unit)} ×{" "}
            {formatLength(metrics.boundsCm.y, unit)} ×{" "}
            {formatLength(metrics.boundsCm.z, unit)}
          </span>
          <span className="text-slate-300">|</span>
          <span>V ≈ {formatVolume(metrics.totalVolumeCm3, unit)}</span>
        </div>
      </div>

      {/* Interactive 3D Viewport */}
      <div className="h-[260px] w-full sm:h-[300px]">
        <ThreeViewport
          ref={viewportRef}
          nodes={payload.doc.nodes}
          selectedIds={selectedId ? [selectedId] : []}
          tool="select"
          projection={projection}
          unit={unit}
          gridSizeCm={payload.doc.gridSizeCm}
          snapCm={payload.doc.snapCm}
          snapEnabled={payload.doc.snapEnabled}
          darkMode={false}
          showAxes={true}
          polyDraft={[]}
          onPolyAddPoint={() => {}}
          onSelectNode={(id) => setSelectedId(id)}
          onUpdateNodeTransform={() => {}}
          onExtrudeTarget={() => {}}
          onCreateSketch={() => {}}
        />
      </div>

      {/* Footer helper / Selected element dimensions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600">
        <span>
          اسحب للدوران حول المجسم أو استخدم إصبعين للتكبير والتصغير ({metrics.solidCount}{" "}
          مجسم{metrics.holeCount > 0 ? `، ${metrics.holeCount} ثقب` : ""}).
        </span>
        {selectedNode && (
          <span dir="ltr" className="rounded-lg bg-teal-50 px-2 py-0.5 font-bold text-teal-800">
            {selectedNode.name}: {formatLength(selectedNode.size.x, unit)} ×{" "}
            {formatLength(selectedNode.size.y, unit)} ×{" "}
            {formatLength(selectedNode.size.z, unit)}
          </span>
        )}
      </div>
    </div>
  );
}
