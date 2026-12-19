import { type UnitType } from "./units";

export type ProjectionMode = "perspective" | "isometric" | "front" | "top" | "side";
export type MaterialPreset = "matte" | "metal" | "wood" | "glass" | "plastic";
export type ShapeRole = "solid" | "hole";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Point2D {
  x: number;
  z: number;
}

/**
 * Boolean subtraction cutter baked onto a target solid node via BVH CSG.
 */
export interface BooleanCutSpec {
  id: string;
  kind: "box" | "cylinder" | "sphere" | "cone" | "extrude";
  /** Relative position inside parent solid's local space (in cm). */
  position: Vec3;
  /** Relative rotation in degrees. */
  rotation: Vec3;
  size: Vec3; // w, h, d in cm
  points2D?: Point2D[];
}

export type PrimitiveKind = "box" | "cylinder" | "sphere" | "cone" | "extrude";
export type SketchKind = "sketch_rect" | "sketch_circle" | "sketch_polygon";

export interface SceneNode3D {
  id: string;
  name: string;
  kind: PrimitiveKind | SketchKind;
  role: ShapeRole;
  /** Center-bottom or center? In Rafiqi 3D Lab: position.y is center Y of the node (cm). */
  position: Vec3;
  /** Euler XYZ angles in degrees. */
  rotation: Vec3;
  /** Bounding dimensions (width X, height Y, depth Z) in cm. */
  size: Vec3;
  color: string;
  material: MaterialPreset;
  /** Optional group ID linking nodes manipulated together. */
  groupId?: string;
  /** 2D contour points (local XZ around node origin) for extrude or sketch_polygon. */
  points2D?: Point2D[];
  /** Applied subtractive CSG holes carved from this node. */
  cuts?: BooleanCutSpec[];
  visible?: boolean;
}

export interface Scene3DDocument {
  version: 1;
  title: string;
  unit: UnitType;
  gridSizeCm: number;
  snapCm: number;
  snapEnabled: boolean;
  nodes: SceneNode3D[];
}

export const SAFE_COLORS = [
  "#0f766e", // teal
  "#0284c7", // sky
  "#d97706", // amber
  "#dc2626", // red
  "#7c3aed", // violet
  "#059669", // emerald
  "#475569", // slate steel
  "#b45309", // wood brown
  "#e2e8f0", // light aluminum
] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_UNITS = new Set<UnitType>(["mm", "cm", "m"]);
const VALID_MATERIALS = new Set<MaterialPreset>(["matte", "metal", "wood", "glass", "plastic"]);
const VALID_KINDS = new Set<SceneNode3D["kind"]>([
  "box",
  "cylinder",
  "sphere",
  "cone",
  "extrude",
  "sketch_rect",
  "sketch_circle",
  "sketch_polygon",
]);

function clampFinite(val: unknown, fallback: number, min: number, max: number): number {
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 1000) / 1000));
}

function sanitizeVec3(raw: unknown, fallback: Vec3, min: number, max: number): Vec3 {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const r = raw as Record<string, unknown>;
  return {
    x: clampFinite(r.x, fallback.x, min, max),
    y: clampFinite(r.y, fallback.y, min, max),
    z: clampFinite(r.z, fallback.z, min, max),
  };
}

function sanitizePoints2D(raw: unknown): Point2D[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const pts: Point2D[] = [];
  for (const item of raw.slice(0, 64)) {
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;
    pts.push({
      x: clampFinite(p.x, 0, -5000, 5000),
      z: clampFinite(p.z, 0, -5000, 5000),
    });
  }
  return pts.length >= 2 ? pts : undefined;
}

function sanitizeCut(raw: unknown, idx: number): BooleanCutSpec | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const kind = c.kind;
  if (kind !== "box" && kind !== "cylinder" && kind !== "sphere" && kind !== "cone" && kind !== "extrude") {
    return null;
  }
  return {
    id: typeof c.id === "string" && c.id.trim() ? c.id.trim().slice(0, 48) : `cut-${idx + 1}`,
    kind,
    position: sanitizeVec3(c.position, { x: 0, y: 0, z: 0 }, -5000, 5000),
    rotation: sanitizeVec3(c.rotation, { x: 0, y: 0, z: 0 }, -360, 360),
    size: sanitizeVec3(c.size, { x: 2, y: 4, z: 2 }, 0.1, 5000),
    points2D: sanitizePoints2D(c.points2D),
  };
}

export function sanitizeSceneNode(raw: unknown, idx: number): SceneNode3D | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const kind = typeof obj.kind === "string" && VALID_KINDS.has(obj.kind as SceneNode3D["kind"])
    ? (obj.kind as SceneNode3D["kind"])
    : null;
  if (!kind) return null;

  const isSketch = kind.startsWith("sketch_");
  const size = sanitizeVec3(
    obj.size,
    { x: 4, y: isSketch ? 0.05 : 4, z: 4 },
    isSketch ? 0.01 : 0.2,
    5000
  );
  if (isSketch) size.y = 0.05;

  const defaultY = isSketch ? 0.02 : size.y / 2;
  const position = sanitizeVec3(obj.position, { x: 0, y: defaultY, z: 0 }, -5000, 5000);
  const rotation = sanitizeVec3(obj.rotation, { x: 0, y: 0, z: 0 }, -360, 360);
  const color = typeof obj.color === "string" && HEX_COLOR_RE.test(obj.color.trim())
    ? obj.color.trim()
    : SAFE_COLORS[idx % SAFE_COLORS.length];
  const material = typeof obj.material === "string" && VALID_MATERIALS.has(obj.material as MaterialPreset)
    ? (obj.material as MaterialPreset)
    : "matte";
  const role: ShapeRole = obj.role === "hole" ? "hole" : "solid";
  const nameRaw = typeof obj.name === "string" ? obj.name.trim().replace(/[<>]/g, "") : "";
  const idRaw = typeof obj.id === "string" ? obj.id.trim().replace(/[^a-zA-Z0-9_-]/g, "") : "";

  const cuts = Array.isArray(obj.cuts)
    ? obj.cuts.slice(0, 20).map(sanitizeCut).filter((c): c is BooleanCutSpec => Boolean(c))
    : undefined;

  return {
    id: idRaw ? idRaw.slice(0, 48) : `node-${idx + 1}`,
    name: nameRaw ? nameRaw.slice(0, 60) : `${kind} ${idx + 1}`,
    kind,
    role,
    position,
    rotation,
    size,
    color,
    material,
    groupId: typeof obj.groupId === "string" && obj.groupId.trim() ? obj.groupId.trim().slice(0, 48) : undefined,
    points2D: sanitizePoints2D(obj.points2D),
    cuts: cuts && cuts.length > 0 ? cuts : undefined,
    visible: obj.visible !== false,
  };
}

export function createEmptyScene(title = "مشروع جديد"): Scene3DDocument {
  return {
    version: 1,
    title,
    unit: "cm",
    gridSizeCm: 40,
    snapCm: 1,
    snapEnabled: true,
    nodes: [],
  };
}

export function createDefaultLabScene(): Scene3DDocument {
  return {
    version: 1,
    title: "قطعة ميكانيكية تدريبية",
    unit: "cm",
    gridSizeCm: 40,
    snapCm: 1,
    snapEnabled: true,
    nodes: [
      {
        id: "base-plate",
        name: "القاعدة المثقوبة",
        kind: "box",
        role: "solid",
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        size: { x: 10, y: 2, z: 6 },
        color: "#0f766e",
        material: "metal",
        cuts: [
          {
            id: "center-bore",
            kind: "cylinder",
            position: { x: 2.5, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            size: { x: 2, y: 3, z: 2 },
          },
        ],
      },
      {
        id: "vertical-pillar",
        name: "العمود الأسطواني",
        kind: "cylinder",
        role: "solid",
        position: { x: -2.5, y: 4, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        size: { x: 3, y: 4, z: 3 },
        color: "#0284c7",
        material: "matte",
      },
    ],
  };
}

export function validateScene3DDocument(raw: unknown): { ok: true; doc: Scene3DDocument } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "بنية ملف JSON غير صالحة للمجسمات ثلاثية الأبعاد." };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.nodes)) {
    return { ok: false, error: "حقل nodes مفقود أو غير صالح." };
  }
  if (obj.nodes.length > 60) {
    return { ok: false, error: "الحد الأقصى هو 60 مجسمًا في المشروع الواحد." };
  }
  const nodes = obj.nodes
    .map((n, i) => sanitizeSceneNode(n, i))
    .filter((n): n is SceneNode3D => Boolean(n));

  if (obj.nodes.length > 0 && nodes.length === 0) {
    return { ok: false, error: "لم يتم التعرف على أي مجسم صالح داخل الملف." };
  }

  const unit = typeof obj.unit === "string" && VALID_UNITS.has(obj.unit as UnitType)
    ? (obj.unit as UnitType)
    : "cm";
  const title = typeof obj.title === "string" && obj.title.trim()
    ? obj.title.trim().replace(/[<>]/g, "").slice(0, 80)
    : "مشروع مستورد";

  return {
    ok: true,
    doc: {
      version: 1,
      title,
      unit,
      gridSizeCm: clampFinite(obj.gridSizeCm, 40, 10, 10000),
      snapCm: clampFinite(obj.snapCm, 1, 0.05, 500),
      snapEnabled: obj.snapEnabled !== false,
      nodes,
    },
  };
}

export function parseScene3DJson(jsonText: string): { ok: true; doc: Scene3DDocument } | { ok: false; error: string } {
  if (jsonText.length > 200_000) {
    return { ok: false, error: "حجم الملف يتجاوز الحد المسموح (200 KB)." };
  }
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateScene3DDocument(parsed);
  } catch {
    return { ok: false, error: "تعذّر تحليل JSON. تأكد من سلامة تنسيق الملف." };
  }
}

export interface AI3DModelPayload {
  title: string;
  description?: string;
  recommendedView?: ProjectionMode;
  doc: Scene3DDocument;
}

const VALID_PROJECTIONS = new Set<ProjectionMode>(["perspective", "isometric", "front", "top", "side"]);

/**
 * Strictly validate an AI-emitted ```3d { ... } ``` JSON block.
 * Never executes arbitrary strings/scripts; only builds numeric Three.js primitives.
 */
export function parseAI3DModelBlock(raw: string): AI3DModelPayload | null {
  if (!raw || raw.length > 16_000) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    const normalizedNodes = Array.isArray(obj.nodes)
      ? obj.nodes
      : Array.isArray(obj.objects)
      ? obj.objects
      : null;
    if (!normalizedNodes) return null;
    const checked = validateScene3DDocument({
      title: obj.title,
      unit: obj.unit ?? "cm",
      nodes: normalizedNodes,
    });
    if (!checked.ok) return null;
    const recommendedView =
      typeof obj.recommendedView === "string" && VALID_PROJECTIONS.has(obj.recommendedView as ProjectionMode)
        ? (obj.recommendedView as ProjectionMode)
        : "isometric";
    return {
      title: checked.doc.title,
      description:
        typeof obj.description === "string"
          ? obj.description.trim().replace(/[<>]/g, "").slice(0, 240)
          : undefined,
      recommendedView,
      doc: checked.doc,
    };
  } catch {
    return null;
  }
}

export function is3DBlockEnvelope(raw: string): boolean {
  return parseAI3DModelBlock(raw) !== null;
}

export function polygonAreaXZ(points: Point2D[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return Math.abs(sum) / 2;
}

function primitiveVolumeCm3(kind: PrimitiveKind | SketchKind, size: Vec3, points2D?: Point2D[]): number {
  const rx = size.x / 2;
  const rz = size.z / 2;
  const h = size.y;
  switch (kind) {
    case "box":
      return size.x * size.y * size.z;
    case "cylinder":
      return Math.PI * rx * rz * h;
    case "cone":
      return (Math.PI * rx * rz * h) / 3;
    case "sphere":
      return (4 / 3) * Math.PI * rx * (size.y / 2) * rz;
    case "extrude":
      if (points2D && points2D.length >= 3) {
        return polygonAreaXZ(points2D) * h;
      }
      return size.x * size.y * size.z;
    default:
      return 0;
  }
}

export function computeNodeVolumeCm3(node: SceneNode3D): number {
  if (node.kind.startsWith("sketch_") || node.role === "hole") return 0;
  let vol = primitiveVolumeCm3(node.kind, node.size, node.points2D);
  if (node.cuts?.length) {
    for (const cut of node.cuts) {
      vol -= primitiveVolumeCm3(cut.kind, cut.size, cut.points2D);
    }
  }
  return Math.max(0, Math.round(vol * 1000) / 1000);
}

export function computeSceneMetrics(doc: Scene3DDocument): {
  solidCount: number;
  holeCount: number;
  sketchCount: number;
  totalVolumeCm3: number;
  boundsCm: Vec3;
} {
  let solidCount = 0;
  let holeCount = 0;
  let sketchCount = 0;
  let totalVolumeCm3 = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const n of doc.nodes) {
    if (n.visible === false) continue;
    if (n.kind.startsWith("sketch_")) {
      sketchCount++;
    } else if (n.role === "hole") {
      holeCount++;
    } else {
      solidCount++;
      totalVolumeCm3 += computeNodeVolumeCm3(n);
    }
    const hx = n.size.x / 2;
    const hy = n.size.y / 2;
    const hz = n.size.z / 2;
    minX = Math.min(minX, n.position.x - hx);
    maxX = Math.max(maxX, n.position.x + hx);
    minY = Math.min(minY, n.position.y - hy);
    maxY = Math.max(maxY, n.position.y + hy);
    minZ = Math.min(minZ, n.position.z - hz);
    maxZ = Math.max(maxZ, n.position.z + hz);
  }

  const boundsCm: Vec3 =
    Number.isFinite(minX)
      ? {
          x: Math.round((maxX - minX) * 1000) / 1000,
          y: Math.round((maxY - minY) * 1000) / 1000,
          z: Math.round((maxZ - minZ) * 1000) / 1000,
        }
      : { x: 0, y: 0, z: 0 };

  return {
    solidCount,
    holeCount,
    sketchCount,
    totalVolumeCm3: Math.round(totalVolumeCm3 * 1000) / 1000,
    boundsCm,
  };
}
