import * as THREE from "three";
import { type Scene3DDocument } from "./schema";

function collectMeshGroup(exportRoot: THREE.Object3D): THREE.Group {
  const cleanGroup = new THREE.Group();
  exportRoot.updateMatrixWorld(true);
  exportRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      const mat = obj.material;
      // Exclude helper wireframe/translucent hole markers or sketch fill planes if not solid
      if (mat instanceof THREE.MeshBasicMaterial) return;
      const cloned = new THREE.Mesh(obj.geometry, mat);
      cloned.applyMatrix4(obj.matrixWorld);
      cleanGroup.add(cloned);
    }
  });
  return cleanGroup;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportProjectJson(doc: Scene3DDocument) {
  const payload = JSON.stringify(doc, null, 2);
  triggerDownload(
    new Blob([payload], { type: "application/json;charset=utf-8" }),
    `${safeSlug(doc.title)}.rafiqi3d.json`
  );
}

export async function exportSceneToStl(exportRoot: THREE.Object3D, title: string) {
  const { STLExporter } = await import("three/examples/jsm/exporters/STLExporter.js");
  const exporter = new STLExporter();
  const data = exporter.parse(collectMeshGroup(exportRoot), { binary: true });
  const buffer = data instanceof DataView ? data.buffer : data;
  triggerDownload(
    new Blob([buffer as ArrayBuffer], { type: "model/stl" }),
    `${safeSlug(title)}.stl`
  );
}

export async function exportSceneToObj(exportRoot: THREE.Object3D, title: string) {
  const { OBJExporter } = await import("three/examples/jsm/exporters/OBJExporter.js");
  const exporter = new OBJExporter();
  const objText = exporter.parse(collectMeshGroup(exportRoot));
  triggerDownload(
    new Blob([objText], { type: "text/plain;charset=utf-8" }),
    `${safeSlug(title)}.obj`
  );
}

export function exportCanvasPng(canvas: HTMLCanvasElement, title: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerDownload(blob, `${safeSlug(title)}.png`);
  }, "image/png");
}

function safeSlug(raw: string): string {
  const cleaned = raw.trim().replace(/[^\w\u0600-\u06FF-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned || "rafiqi-3d-model";
}
