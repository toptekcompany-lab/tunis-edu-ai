"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Point2D, ProjectionMode, SceneNode3D, Vec3 } from "@/lib/lab3d/schema";
import { snapValueCm, type UnitType } from "@/lib/lab3d/units";
import {
  buildMaterialForNode,
  buildNodeGeometryWithCuts,
  buildSketchOutlineObject,
} from "@/lib/lab3d/threeBuilder";
import { detectWebGLSupport } from "@/lib/lab3d/webgl";

export type ActiveTool =
  | "select"
  | "move"
  | "push_pull"
  | "sketch_rect"
  | "sketch_circle"
  | "sketch_line";

export interface ThreeViewportHandle {
  getCanvas: () => HTMLCanvasElement | null;
  getExportRoot: () => THREE.Group | null;
  frameScene: () => void;
  renderNow: () => void;
}

interface ThreeViewportProps {
  nodes: SceneNode3D[];
  selectedIds: string[];
  tool: ActiveTool;
  projection: ProjectionMode;
  unit: UnitType;
  gridSizeCm: number;
  snapCm: number;
  snapEnabled: boolean;
  darkMode: boolean;
  showAxes?: boolean;
  polyDraft: Point2D[];
  onPolyAddPoint: (pt: Point2D) => void;
  onSelectNode: (id: string | null) => void;
  onUpdateNodeTransform: (updates: Array<{ id: string; position?: Vec3; size?: Vec3 }>) => void;
  onExtrudeTarget: (nodeId: string, newHeightCm?: number) => void;
  onCreateSketch: (sketch: Omit<SceneNode3D, "id" | "name">) => void;
  onWebGLError?: (msg: string) => void;
}

function disposeHierarchy(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        for (const m of mat) m.dispose();
      } else if (mat) {
        mat.dispose();
      }
    }
  });
}

const DEG2RAD = Math.PI / 180;

const ThreeViewport = forwardRef<ThreeViewportHandle, ThreeViewportProps>(function ThreeViewport(
  {
    nodes,
    selectedIds,
    tool,
    projection,
    gridSizeCm,
    snapCm,
    snapEnabled,
    darkMode,
    polyDraft,
    onPolyAddPoint,
    onSelectNode,
    onUpdateNodeTransform,
    onExtrudeTarget,
    onCreateSketch,
    onWebGLError,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglStatus, setWebglStatus] = useState<{ supported: boolean; reason?: string }>(() => ({
    supported: true,
  }));

  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const previewRootRef = useRef<THREE.Group | null>(null);
  const gridGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null);
  const activeCamRef = useRef<THREE.Camera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const orthoExtentRef = useRef<number>(20);
  const needsRenderRef = useRef<boolean>(true);

  const propsRef = useRef({
    nodes,
    selectedIds,
    tool,
    projection,
    gridSizeCm,
    snapCm,
    snapEnabled,
    polyDraft,
    onPolyAddPoint,
    onSelectNode,
    onUpdateNodeTransform,
    onExtrudeTarget,
    onCreateSketch,
  });
  propsRef.current = {
    nodes,
    selectedIds,
    tool,
    projection,
    gridSizeCm,
    snapCm,
    snapEnabled,
    polyDraft,
    onPolyAddPoint,
    onSelectNode,
    onUpdateNodeTransform,
    onExtrudeTarget,
    onCreateSketch,
  };

  const renderNow = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const cam = activeCamRef.current;
    if (renderer && scene && cam) {
      renderer.render(scene, cam);
      needsRenderRef.current = false;
    }
  }, []);

  const applyCameraProjection = useCallback((mode: ProjectionMode) => {
    const container = containerRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    const controls = controlsRef.current;
    if (!container || !persp || !ortho || !controls) return;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const aspect = width / height;
    const dist = Math.max(propsRef.current.gridSizeCm * 1.35, 30);

    // Center roughly on models if present
    const box = new THREE.Box3();
    if (modelRootRef.current && modelRootRef.current.children.length > 0) {
      box.setFromObject(modelRootRef.current);
    }
    const center = new THREE.Vector3(0, 2, 0);
    let extent = Math.max(propsRef.current.gridSizeCm * 0.45, 12);
    if (!box.isEmpty()) {
      box.getCenter(center);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      extent = Math.max(sz.x, sz.y, sz.z, 8) * 1.1;
    }
    orthoExtentRef.current = extent;

    ortho.left = -extent * aspect;
    ortho.right = extent * aspect;
    ortho.top = extent;
    ortho.bottom = -extent;
    ortho.zoom = 1;

    if (mode === "perspective") {
      persp.aspect = aspect;
      persp.position.set(center.x + dist * 0.52, center.y + dist * 0.42, center.z + dist * 0.58);
      persp.up.set(0, 1, 0);
      persp.updateProjectionMatrix();
      controls.object = persp;
      controls.enableRotate = true;
      controls.target.copy(center);
      activeCamRef.current = persp;
    } else if (mode === "isometric") {
      const isoD = dist * 0.7;
      ortho.position.set(center.x + isoD, center.y + isoD, center.z + isoD);
      ortho.up.set(0, 1, 0);
      ortho.updateProjectionMatrix();
      controls.object = ortho;
      controls.enableRotate = true;
      controls.target.copy(center);
      activeCamRef.current = ortho;
    } else if (mode === "front") {
      ortho.position.set(center.x, center.y, center.z + dist);
      ortho.up.set(0, 1, 0);
      ortho.updateProjectionMatrix();
      controls.object = ortho;
      controls.enableRotate = false;
      controls.target.copy(center);
      activeCamRef.current = ortho;
    } else if (mode === "top") {
      ortho.position.set(center.x, center.y + dist, center.z);
      ortho.up.set(0, 0, -1);
      ortho.updateProjectionMatrix();
      controls.object = ortho;
      controls.enableRotate = false;
      controls.target.copy(center);
      activeCamRef.current = ortho;
    } else {
      // side
      ortho.position.set(center.x + dist, center.y, center.z);
      ortho.up.set(0, 1, 0);
      ortho.updateProjectionMatrix();
      controls.object = ortho;
      controls.enableRotate = false;
      controls.target.copy(center);
      activeCamRef.current = ortho;
    }

    controls.update();
    needsRenderRef.current = true;
    renderNow();
  }, [renderNow]);

  useImperativeHandle(
    ref,
    () => ({
      getCanvas: () => rendererRef.current?.domElement ?? null,
      getExportRoot: () => modelRootRef.current,
      frameScene: () => applyCameraProjection(propsRef.current.projection),
      renderNow,
    }),
    [applyCameraProjection, renderNow]
  );

  // Initialize WebGL Scene, Renderer, Cameras, Lights, OrbitControls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const support = detectWebGLSupport();
    if (!support.supported) {
      setWebglStatus(support);
      onWebGLError?.(support.reason || "WebGL غير مدعوم");
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      const msg = "تعذّر إنشاء سياق WebGL ثلاثي الأبعاد على هذا الجهاز.";
      setWebglStatus({ supported: false, reason: msg });
      onWebGLError?.(msg);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(container.clientWidth, 1), Math.max(container.clientHeight, 1), false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkMode ? "#0f172a" : "#f1f5f9");
    sceneRef.current = scene;

    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight1.position.set(40, 70, 50);
    const dirLight2 = new THREE.DirectionalLight(0xe2e8f0, 0.4);
    dirLight2.position.set(-40, 30, -40);
    scene.add(ambient, dirLight1, dirLight2);

    const gridGroup = new THREE.Group();
    const modelRoot = new THREE.Group();
    const previewRoot = new THREE.Group();
    scene.add(gridGroup, modelRoot, previewRoot);
    gridGroupRef.current = gridGroup;
    modelRootRef.current = modelRoot;
    previewRootRef.current = previewRoot;

    const aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
    const perspCam = new THREE.PerspectiveCamera(45, aspect, 0.1, 20000);
    perspCam.position.set(22, 18, 25);
    const orthoCam = new THREE.OrthographicCamera(-20 * aspect, 20 * aspect, 20, -20, -2000, 20000);
    orthoCam.position.set(22, 22, 22);
    perspCamRef.current = perspCam;
    orthoCamRef.current = orthoCam;
    activeCamRef.current = perspCam;

    const controls = new OrbitControls(perspCam, renderer.domElement);
    controls.enableDamping = false;
    controls.minDistance = 3;
    controls.maxDistance = 5000;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.addEventListener("change", () => {
      needsRenderRef.current = true;
    });
    controlsRef.current = controls;

    // ResizeObserver for mobile portrait/landscape responsiveness
    const ro = new ResizeObserver(() => {
      if (!containerRef.current || !rendererRef.current) return;
      const w = Math.max(containerRef.current.clientWidth, 1);
      const h = Math.max(containerRef.current.clientHeight, 1);
      const a = w / h;
      rendererRef.current.setSize(w, h, false);
      if (perspCamRef.current) {
        perspCamRef.current.aspect = a;
        perspCamRef.current.updateProjectionMatrix();
      }
      if (orthoCamRef.current) {
        const ext = orthoExtentRef.current;
        orthoCamRef.current.left = -ext * a;
        orthoCamRef.current.right = ext * a;
        orthoCamRef.current.top = ext;
        orthoCamRef.current.bottom = -ext;
        orthoCamRef.current.updateProjectionMatrix();
      }
      needsRenderRef.current = true;
    });
    ro.observe(container);

    // Interactive Pointer handler for Select / Move / Sketch / Push-Pull
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const ndc = new THREE.Vector2();

    let dragMode: null | "move" | "sketch_rect" | "sketch_circle" | "push_pull" = null;
    let dragStartHit = new THREE.Vector3();
    let dragStartClientY = 0;
    let moveOriginals: Array<{ id: string; position: Vec3 }> = [];
    let pushNode: SceneNode3D | null = null;
    let sketchPreview: { start: Point2D; current: Point2D } | null = null;

    const getPointerGroundHit = (ev: PointerEvent): Point2D | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      const cam = activeCamRef.current;
      if (!cam) return null;
      raycaster.setFromCamera(ndc, cam);
      const hit = raycaster.ray.intersectPlane(groundPlane, hitPoint);
      if (!hit) return null;
      const { snapCm: step, snapEnabled: snapOn } = propsRef.current;
      return {
        x: snapValueCm(hit.x, step, snapOn),
        z: snapValueCm(hit.z, step, snapOn),
      };
    };

    const pickNodeId = (ev: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || !modelRootRef.current || !activeCamRef.current) {
        return null;
      }
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, activeCamRef.current);
      const hits = raycaster.intersectObjects(modelRootRef.current.children, true);
      for (const h of hits) {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (typeof cur.userData?.nodeId === "string") {
            return cur.userData.nodeId;
          }
          cur = cur.parent;
        }
      }
      return null;
    };

    const updatePreviewMesh = () => {
      const root = previewRootRef.current;
      if (!root) return;
      disposeHierarchy(root);
      root.clear();
      if (!sketchPreview) {
        needsRenderRef.current = true;
        return;
      }
      const { start, current } = sketchPreview;
      if (propsRef.current.tool === "sketch_rect") {
        const w = Math.max(0.2, Math.abs(current.x - start.x));
        const d = Math.max(0.2, Math.abs(current.z - start.z));
        const cx = (start.x + current.x) / 2;
        const cz = (start.z + current.z) / 2;
        const geom = new THREE.PlaneGeometry(w, d);
        geom.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(cx, 0.05, cz);
        root.add(mesh);
      } else if (propsRef.current.tool === "sketch_circle") {
        const r = Math.max(0.2, Math.hypot(current.x - start.x, current.z - start.z));
        const geom = new THREE.CircleGeometry(r, 40);
        geom.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(start.x, 0.05, start.z);
        root.add(mesh);
      }
      needsRenderRef.current = true;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const curTool = propsRef.current.tool;

      if (curTool === "sketch_line") {
        const pt = getPointerGroundHit(ev);
        if (pt) propsRef.current.onPolyAddPoint(pt);
        return;
      }

      if (curTool === "sketch_rect" || curTool === "sketch_circle") {
        const pt = getPointerGroundHit(ev);
        if (!pt) return;
        dragMode = curTool;
        sketchPreview = { start: pt, current: pt };
        controls.enabled = false;
        renderer.domElement.setPointerCapture(ev.pointerId);
        updatePreviewMesh();
        return;
      }

      const hitId = pickNodeId(ev);
      if (curTool === "select") {
        propsRef.current.onSelectNode(hitId);
        return;
      }

      if (curTool === "push_pull") {
        if (!hitId) return;
        propsRef.current.onSelectNode(hitId);
        const target = propsRef.current.nodes.find((n) => n.id === hitId) ?? null;
        if (!target) return;
        if (target.kind.startsWith("sketch_")) {
          // Extrude 2D sketch immediately on tap
          propsRef.current.onExtrudeTarget(target.id);
          return;
        }
        dragMode = "push_pull";
        pushNode = target;
        dragStartClientY = ev.clientY;
        controls.enabled = false;
        renderer.domElement.setPointerCapture(ev.pointerId);
        return;
      }

      if (curTool === "move") {
        if (!hitId) {
          propsRef.current.onSelectNode(null);
          return;
        }
        propsRef.current.onSelectNode(hitId);
        const target = propsRef.current.nodes.find((n) => n.id === hitId);
        const pt = getPointerGroundHit(ev);
        if (!target || !pt) return;
        dragMode = "move";
        dragStartHit.set(pt.x, 0, pt.z);
        const movingNodes = target.groupId
          ? propsRef.current.nodes.filter((n) => n.groupId === target.groupId)
          : [target];
        moveOriginals = movingNodes.map((n) => ({ id: n.id, position: { ...n.position } }));
        controls.enabled = false;
        renderer.domElement.setPointerCapture(ev.pointerId);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!dragMode) return;
      if (dragMode === "sketch_rect" || dragMode === "sketch_circle") {
        const pt = getPointerGroundHit(ev);
        if (pt && sketchPreview) {
          sketchPreview.current = pt;
          updatePreviewMesh();
        }
      } else if (dragMode === "move") {
        const pt = getPointerGroundHit(ev);
        if (!pt || !modelRootRef.current) return;
        const dx = pt.x - dragStartHit.x;
        const dz = pt.z - dragStartHit.z;
        for (const orig of moveOriginals) {
          const obj = modelRootRef.current.children.find((c) => c.userData?.nodeId === orig.id);
          if (obj) {
            obj.position.x = orig.position.x + dx;
            obj.position.z = orig.position.z + dz;
          }
        }
        needsRenderRef.current = true;
      } else if (dragMode === "push_pull" && pushNode && modelRootRef.current) {
        const dyPx = dragStartClientY - ev.clientY;
        const deltaCm = snapValueCm(dyPx * 0.08, propsRef.current.snapCm, propsRef.current.snapEnabled);
        const nextH = Math.max(0.4, Math.round((pushNode.size.y + deltaCm) * 100) / 100);
        const obj = modelRootRef.current.children.find((c) => c.userData?.nodeId === pushNode!.id);
        if (obj) {
          const scaleY = nextH / Math.max(0.2, pushNode.size.y);
          obj.scale.y = scaleY;
          const baseBottom = pushNode.position.y - pushNode.size.y / 2;
          obj.position.y = baseBottom + nextH / 2;
        }
        needsRenderRef.current = true;
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!dragMode) return;
      const mode = dragMode;
      dragMode = null;
      controls.enabled = true;
      if (renderer.domElement.hasPointerCapture(ev.pointerId)) {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      }

      if (mode === "sketch_rect" && sketchPreview) {
        const { start, current } = sketchPreview;
        const w = Math.max(propsRef.current.snapCm * 2, Math.abs(current.x - start.x));
        const d = Math.max(propsRef.current.snapCm * 2, Math.abs(current.z - start.z));
        const cx = Math.abs(current.x - start.x) < 0.1 ? start.x : (start.x + current.x) / 2;
        const cz = Math.abs(current.z - start.z) < 0.1 ? start.z : (start.z + current.z) / 2;
        sketchPreview = null;
        updatePreviewMesh();
        propsRef.current.onCreateSketch({
          kind: "sketch_rect",
          role: "solid",
          position: { x: cx, y: 0.02, z: cz },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: w, y: 0.05, z: d },
          color: "#0f766e",
          material: "matte",
        });
      } else if (mode === "sketch_circle" && sketchPreview) {
        const { start, current } = sketchPreview;
        const r = Math.max(propsRef.current.snapCm * 2, Math.hypot(current.x - start.x, current.z - start.z));
        sketchPreview = null;
        updatePreviewMesh();
        propsRef.current.onCreateSketch({
          kind: "sketch_circle",
          role: "solid",
          position: { x: start.x, y: 0.02, z: start.z },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: r * 2, y: 0.05, z: r * 2 },
          color: "#059669",
          material: "matte",
        });
      } else if (mode === "move") {
        const pt = getPointerGroundHit(ev);
        if (pt) {
          const dx = pt.x - dragStartHit.x;
          const dz = pt.z - dragStartHit.z;
          if (Math.abs(dx) > 0.001 || Math.abs(dz) > 0.001) {
            propsRef.current.onUpdateNodeTransform(
              moveOriginals.map((o) => ({
                id: o.id,
                position: { x: o.position.x + dx, y: o.position.y, z: o.position.z + dz },
              }))
            );
          }
        }
        moveOriginals = [];
      } else if (mode === "push_pull" && pushNode) {
        const dyPx = dragStartClientY - ev.clientY;
        const deltaCm = snapValueCm(dyPx * 0.08, propsRef.current.snapCm, propsRef.current.snapEnabled);
        const nextH = Math.max(0.4, Math.round((pushNode.size.y + deltaCm) * 100) / 100);
        if (Math.abs(nextH - pushNode.size.y) > 0.01) {
          propsRef.current.onExtrudeTarget(pushNode.id, nextH);
        }
        pushNode = null;
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    let rafId = 0;
    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (needsRenderRef.current && sceneRef.current && activeCamRef.current && rendererRef.current) {
        rendererRef.current.render(sceneRef.current, activeCamRef.current);
        needsRenderRef.current = false;
      }
    };
    tick();

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      controls.dispose();
      if (gridGroupRef.current) disposeHierarchy(gridGroupRef.current);
      if (modelRootRef.current) disposeHierarchy(modelRootRef.current);
      if (previewRootRef.current) disposeHierarchy(previewRootRef.current);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      modelRootRef.current = null;
      previewRootRef.current = null;
      gridGroupRef.current = null;
      controlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme background cleanly without destroying renderer
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.background = new THREE.Color(darkMode ? "#0f172a" : "#f1f5f9");
    needsRenderRef.current = true;
  }, [darkMode]);

  // Rebuild grid & axes cleanly when gridSizeCm or snapCm or darkMode changes
  useEffect(() => {
    const gridGroup = gridGroupRef.current;
    if (!gridGroup) return;
    disposeHierarchy(gridGroup);
    gridGroup.clear();

    const divisions = Math.min(80, Math.max(8, Math.round(gridSizeCm / Math.max(snapCm, 0.25))));
    const grid = new THREE.GridHelper(
      gridSizeCm,
      divisions,
      darkMode ? 0x38bdf8 : 0x0f766e,
      darkMode ? 0x334155 : 0xcbd5e1
    );
    gridGroup.add(grid);

    const axes = new THREE.AxesHelper(gridSizeCm * 0.35);
    axes.position.y = 0.02;
    gridGroup.add(axes);

    needsRenderRef.current = true;
  }, [gridSizeCm, snapCm, darkMode]);

  // Rebuild 3D meshes & sketches cleanly when nodes or selection change
  useEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;
    disposeHierarchy(root);
    root.clear();

    for (const node of nodes) {
      if (node.visible === false) continue;
      const isSelected = selectedIds.includes(node.id);

      if (node.kind.startsWith("sketch_")) {
        const sketchGroup = buildSketchOutlineObject(node, isSelected);
        sketchGroup.position.set(node.position.x, node.position.y, node.position.z);
        sketchGroup.rotation.set(
          node.rotation.x * DEG2RAD,
          node.rotation.y * DEG2RAD,
          node.rotation.z * DEG2RAD
        );
        sketchGroup.userData.nodeId = node.id;
        root.add(sketchGroup);
        continue;
      }

      const geom = buildNodeGeometryWithCuts(node);
      const mat = buildMaterialForNode(node, isSelected);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(node.position.x, node.position.y, node.position.z);
      mesh.rotation.set(
        node.rotation.x * DEG2RAD,
        node.rotation.y * DEG2RAD,
        node.rotation.z * DEG2RAD
      );
      mesh.userData.nodeId = node.id;

      // Clean wireframe edges to mimic technical CAD crispness
      const edges = new THREE.EdgesGeometry(geom, 24);
      const edgeMat = new THREE.LineBasicMaterial({
        color: isSelected ? 0x38bdf8 : darkMode ? 0x94a3b8 : 0x1e293b,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.45,
      });
      const wireframe = new THREE.LineSegments(edges, edgeMat);
      mesh.add(wireframe);

      root.add(mesh);
    }

    needsRenderRef.current = true;
  }, [nodes, selectedIds, darkMode]);

  // Render active polyline sketch draft vertices on grid
  useEffect(() => {
    const preview = previewRootRef.current;
    if (!preview) return;
    disposeHierarchy(preview);
    preview.clear();

    if (polyDraft.length > 0) {
      const pts = polyDraft.map((p) => new THREE.Vector3(p.x, 0.06, p.z));
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
      preview.add(new THREE.Line(lineGeom, lineMat));

      for (let i = 0; i < pts.length; i++) {
        const dotGeom = new THREE.SphereGeometry(0.25, 12, 8);
        const dotMat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x10b981 : 0xf59e0b });
        const dot = new THREE.Mesh(dotGeom, dotMat);
        dot.position.copy(pts[i]);
        preview.add(dot);
      }
    }
    needsRenderRef.current = true;
  }, [polyDraft]);

  // Switch camera projection on demand
  useEffect(() => {
    applyCameraProjection(projection);
  }, [projection, applyCameraProjection]);

  if (!webglStatus.supported) {
    return (
      <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center text-amber-900">
        <p className="text-base font-extrabold">محرك العرض ثلاثي الأبعاد (WebGL) غير متاح</p>
        <p className="mt-2 max-w-md text-xs leading-relaxed">
          {webglStatus.reason || "يرجى تفعيل تسريع الرسوميات أو فتح المنصة عبر Chrome أو Safari."}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full min-w-0 overflow-hidden select-none"
      aria-label="مساحة التصميم ثلاثية الأبعاد"
    />
  );
});

export default ThreeViewport;
