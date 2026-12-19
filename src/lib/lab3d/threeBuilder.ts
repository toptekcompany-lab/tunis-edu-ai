import * as THREE from "three";
import { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";
import type {
  BooleanCutSpec,
  MaterialPreset,
  Point2D,
  PrimitiveKind,
  SceneNode3D,
  Vec3,
} from "./schema";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

let sharedEvaluator: Evaluator | null = null;
function getEvaluator(): Evaluator {
  if (!sharedEvaluator) {
    sharedEvaluator = new Evaluator();
    sharedEvaluator.useGroups = false;
  }
  return sharedEvaluator;
}

export function buildPrimitiveGeometry(
  kind: PrimitiveKind,
  size: Vec3,
  points2D?: Point2D[]
): THREE.BufferGeometry {
  const sx = Math.max(0.2, size.x);
  const sy = Math.max(0.2, size.y);
  const sz = Math.max(0.2, size.z);

  if (kind === "box") {
    return new THREE.BoxGeometry(sx, sy, sz);
  }
  if (kind === "cylinder") {
    const geom = new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1);
    geom.scale(sx, sy, sz);
    return geom;
  }
  if (kind === "cone") {
    const geom = new THREE.ConeGeometry(0.5, 1, 32, 1);
    geom.scale(sx, sy, sz);
    return geom;
  }
  if (kind === "sphere") {
    const geom = new THREE.SphereGeometry(0.5, 28, 20);
    geom.scale(sx, sy, sz);
    return geom;
  }

  // extrude from 2D XZ points
  const shape = new THREE.Shape();
  if (points2D && points2D.length >= 3) {
    shape.moveTo(points2D[0].x, -points2D[0].z);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i].x, -points2D[i].z);
    }
    shape.closePath();
  } else {
    shape.moveTo(-sx / 2, -sz / 2);
    shape.lineTo(sx / 2, -sz / 2);
    shape.lineTo(sx / 2, sz / 2);
    shape.lineTo(-sx / 2, sz / 2);
    shape.closePath();
  }
  const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
    depth: sy,
    bevelEnabled: false,
    curveSegments: 24,
  });
  extrudeGeom.rotateX(-Math.PI / 2);
  extrudeGeom.translate(0, -sy / 2, 0);
  extrudeGeom.computeVertexNormals();
  return extrudeGeom;
}

/**
 * Ensures geometry has indexed/non-indexed compatible attributes (position, normal, uv)
 * expected by three-bvh-csg without crashing on missing UVs.
 */
function ensureCsgCompatibleGeometry(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geom.attributes.normal) {
    geom.computeVertexNormals();
  }
  if (!geom.attributes.uv) {
    const count = geom.attributes.position.count;
    geom.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return geom;
}

export function buildNodeGeometryWithCuts(node: SceneNode3D): THREE.BufferGeometry {
  if (node.kind.startsWith("sketch_")) {
    return new THREE.BoxGeometry(Math.max(0.2, node.size.x), 0.05, Math.max(0.2, node.size.z));
  }

  let currentGeom = buildPrimitiveGeometry(
    node.kind as PrimitiveKind,
    node.size,
    node.points2D
  );

  if (!node.cuts || node.cuts.length === 0) {
    return currentGeom;
  }

  const evaluator = getEvaluator();
  ensureCsgCompatibleGeometry(currentGeom);
  let baseBrush = new Brush(currentGeom);
  baseBrush.updateMatrixWorld(true);

  for (const cut of node.cuts) {
    const cutGeom = ensureCsgCompatibleGeometry(
      buildPrimitiveGeometry(cut.kind, cut.size, cut.points2D)
    );
    const cutBrush = new Brush(cutGeom);
    cutBrush.position.set(cut.position.x, cut.position.y, cut.position.z);
    cutBrush.rotation.set(
      cut.rotation.x * DEG2RAD,
      cut.rotation.y * DEG2RAD,
      cut.rotation.z * DEG2RAD
    );
    cutBrush.updateMatrixWorld(true);

    try {
      const result = evaluator.evaluate(baseBrush, cutBrush, SUBTRACTION);
      baseBrush.geometry.dispose();
      cutBrush.geometry.dispose();
      baseBrush = result;
      baseBrush.position.set(0, 0, 0);
      baseBrush.rotation.set(0, 0, 0);
      baseBrush.scale.set(1, 1, 1);
      baseBrush.updateMatrixWorld(true);
    } catch {
      cutBrush.geometry.dispose();
    }
  }

  return baseBrush.geometry;
}

export function buildMaterialForNode(node: SceneNode3D, isSelected: boolean): THREE.MeshStandardMaterial {
  if (node.role === "hole") {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ef4444"),
      transparent: true,
      opacity: isSelected ? 0.65 : 0.45,
      roughness: 0.4,
      metalness: 0.05,
      depthWrite: false,
    });
  }

  const preset: Record<MaterialPreset, { roughness: number; metalness: number; opacity: number; transparent: boolean }> = {
    matte: { roughness: 0.78, metalness: 0.05, opacity: 1, transparent: false },
    plastic: { roughness: 0.35, metalness: 0.08, opacity: 1, transparent: false },
    metal: { roughness: 0.25, metalness: 0.8, opacity: 1, transparent: false },
    wood: { roughness: 0.88, metalness: 0.02, opacity: 1, transparent: false },
    glass: { roughness: 0.12, metalness: 0.1, opacity: 0.55, transparent: true },
  };
  const cfg = preset[node.material] ?? preset.matte;
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(node.color),
    roughness: cfg.roughness,
    metalness: cfg.metalness,
    opacity: cfg.opacity,
    transparent: cfg.transparent,
    emissive: isSelected ? new THREE.Color("#0ea5e9") : new THREE.Color("#000000"),
    emissiveIntensity: isSelected ? 0.18 : 0,
  });
}

export function buildSketchOutlineObject(node: SceneNode3D, isSelected: boolean): THREE.Group {
  const group = new THREE.Group();
  const color = isSelected ? 0x0284c7 : 0x0f766e;
  const lineMat = new THREE.LineBasicMaterial({ color });

  if (node.kind === "sketch_circle") {
    const rx = Math.max(0.2, node.size.x / 2);
    const rz = Math.max(0.2, node.size.z / 2);
    const pts: THREE.Vector3[] = [];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * rx, 0.03, Math.sin(a) * rz));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  } else if (node.kind === "sketch_polygon" && node.points2D && node.points2D.length >= 2) {
    const pts = node.points2D.map((p) => new THREE.Vector3(p.x, 0.03, p.z));
    if (pts.length >= 3) pts.push(pts[0].clone());
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  } else {
    const hx = Math.max(0.2, node.size.x / 2);
    const hz = Math.max(0.2, node.size.z / 2);
    const pts = [
      new THREE.Vector3(-hx, 0.03, -hz),
      new THREE.Vector3(hx, 0.03, -hz),
      new THREE.Vector3(hx, 0.03, hz),
      new THREE.Vector3(-hx, 0.03, hz),
      new THREE.Vector3(-hx, 0.03, -hz),
    ];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }

  // Subtle translucent fill plane for raycast picking & visual clarity
  let fillGeom: THREE.BufferGeometry;
  if (node.kind === "sketch_circle") {
    fillGeom = new THREE.CircleGeometry(0.5, 36);
    fillGeom.rotateX(-Math.PI / 2);
    fillGeom.scale(Math.max(0.2, node.size.x), 1, Math.max(0.2, node.size.z));
  } else if (node.kind === "sketch_polygon" && node.points2D && node.points2D.length >= 3) {
    const shape = new THREE.Shape();
    shape.moveTo(node.points2D[0].x, -node.points2D[0].z);
    for (let i = 1; i < node.points2D.length; i++) {
      shape.lineTo(node.points2D[i].x, -node.points2D[i].z);
    }
    shape.closePath();
    fillGeom = new THREE.ShapeGeometry(shape);
    fillGeom.rotateX(-Math.PI / 2);
  } else {
    fillGeom = new THREE.PlaneGeometry(Math.max(0.2, node.size.x), Math.max(0.2, node.size.z));
    fillGeom.rotateX(-Math.PI / 2);
  }
  const fillMat = new THREE.MeshBasicMaterial({
    color: isSelected ? 0x38bdf8 : 0x14b8a6,
    transparent: true,
    opacity: isSelected ? 0.35 : 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fillMesh = new THREE.Mesh(fillGeom, fillMat);
  fillMesh.position.y = 0.02;
  group.add(fillMesh);
  return group;
}

/**
 * Converts a standalone hole node into a local BooleanCutSpec relative to target solid.
 */
export function computeRelativeCutSpec(solid: SceneNode3D, hole: SceneNode3D): BooleanCutSpec {
  const solidMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(solid.position.x, solid.position.y, solid.position.z),
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        solid.rotation.x * DEG2RAD,
        solid.rotation.y * DEG2RAD,
        solid.rotation.z * DEG2RAD
      )
    ),
    new THREE.Vector3(1, 1, 1)
  );
  const holeMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(hole.position.x, hole.position.y, hole.position.z),
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        hole.rotation.x * DEG2RAD,
        hole.rotation.y * DEG2RAD,
        hole.rotation.z * DEG2RAD
      )
    ),
    new THREE.Vector3(1, 1, 1)
  );

  const relMatrix = solidMatrix.clone().invert().multiply(holeMatrix);
  const relPos = new THREE.Vector3();
  const relQuat = new THREE.Quaternion();
  const relScale = new THREE.Vector3();
  relMatrix.decompose(relPos, relQuat, relScale);
  const relEuler = new THREE.Euler().setFromQuaternion(relQuat);

  const cutKind: BooleanCutSpec["kind"] =
    hole.kind === "box" || hole.kind === "cylinder" || hole.kind === "sphere" || hole.kind === "cone" || hole.kind === "extrude"
      ? hole.kind
      : "box";

  return {
    id: `cut-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: cutKind,
    position: {
      x: Math.round(relPos.x * 1000) / 1000,
      y: Math.round(relPos.y * 1000) / 1000,
      z: Math.round(relPos.z * 1000) / 1000,
    },
    rotation: {
      x: Math.round(relEuler.x * RAD2DEG * 100) / 100,
      y: Math.round(relEuler.y * RAD2DEG * 100) / 100,
      z: Math.round(relEuler.z * RAD2DEG * 100) / 100,
    },
    size: { ...hole.size },
    points2D: hole.points2D ? hole.points2D.map((p) => ({ ...p })) : undefined,
  };
}
