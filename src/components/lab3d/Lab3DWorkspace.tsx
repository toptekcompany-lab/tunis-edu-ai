"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Box,
  Camera,
  CheckCircle2,
  Circle,
  Copy,
  Cylinder,
  Download,
  Eye,
  FolderOpen,
  GraduationCap,
  Grid,
  Group,
  Layers,
  Maximize2,
  Minimize2,
  MinusCircle,
  Moon,
  Move,
  MousePointer,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  Scissors,
  Sliders,
  Square,
  Sun,
  Trash2,
  Triangle,
  Undo2,
  Ungroup,
  Upload,
} from "lucide-react";
import {
  computeNodeVolumeCm3,
  computeSceneMetrics,
  createDefaultLabScene,
  createEmptyScene,
  parseScene3DJson,
  SAFE_COLORS,
  type MaterialPreset,
  type Point2D,
  type ProjectionMode,
  type Scene3DDocument,
  type SceneNode3D,
  type Vec3,
} from "@/lib/lab3d/schema";
import {
  cmToUnit,
  defaultGridStepCm,
  formatLength,
  formatVolume,
  snapValueCm,
  unitToCm,
  type UnitType,
} from "@/lib/lab3d/units";
import { computeRelativeCutSpec } from "@/lib/lab3d/threeBuilder";
import {
  exportCanvasPng,
  exportProjectJson,
  exportSceneToObj,
  exportSceneToStl,
} from "@/lib/lab3d/exporters";
import {
  evaluateExercise,
  LAB3D_EXERCISES,
  type CurriculumExercise,
  type ExerciseCheckResult,
} from "@/lib/lab3d/curriculumExercises";
import type { ActiveTool, ThreeViewportHandle } from "./ThreeViewport";

const ThreeViewport = dynamic(() => import("./ThreeViewport"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[300px] items-center justify-center text-sm font-bold text-slate-500">
      جاري تحميل محرك التصميم ثلاثي الأبعاد...
    </div>
  ),
});

const STORAGE_CURRENT_KEY = "rafiqi-3d-lab-current-v1";
const STORAGE_HISTORY_LIST_KEY = "rafiqi-3d-lab-projects-v1";
const STORAGE_AI_IMPORT_KEY = "rafiqi-3d-lab-import";

type UiLang = "ar" | "fr";

interface SavedProjectMeta {
  id: string;
  title: string;
  updatedAt: string;
  doc: Scene3DDocument;
}

const LABELS = {
  ar: {
    back: "العودة للدروس",
    title: "مخبر التصميم ثلاثي الأبعاد",
    subtitle: "صمّم المجسمات والمساقط والقطع الهندسية مجاناً داخل متصفحك",
    select: "تحديد",
    move: "تحريك",
    pushPull: "بثق 3D",
    line: "خطوط",
    rect: "مستطيل 2D",
    circle: "دائرة 2D",
    box: "مكعب",
    cylinder: "أسطوانة",
    cone: "مخروط",
    sphere: "كرة",
    holeCyl: "ثقب أسطواني",
    holeBox: "ثقب مكعب",
    subtract: "تطبيق الثقب",
    group: "تجميع",
    ungroup: "فصل",
    duplicate: "نسخ",
    delete: "حذف",
    undo: "تراجع",
    redo: "إعادة",
    snap: "التقاط الشبكة",
    persp: "منظور 3D",
    iso: "متساوي القياس",
    front: "أمامي",
    top: "علوي",
    side: "جانبي",
    objects: "قائمة المجسمات",
    properties: "خصائص المجسم",
    exercises: "تمارين البرنامج التونسي",
    verify: "تحقق من التمرين",
    projects: "المشاريع المحفوظة",
    exportJson: "JSON مشروع",
    exportStl: "STL للطباعة",
    exportObj: "OBJ مجسم",
    exportPng: "PNG صورة",
    importJson: "استيراد JSON",
    multiSelect: "تحديد متعدد",
    landscapeMode: "وضع أفقي / موسّع",
    unit: "الوحدة",
    volume: "الحجم",
    noSelection: "اضغط على أي مجسم لتعديل أبعاده أو لونه أو خامته.",
  },
  fr: {
    back: "Retour aux cours",
    title: "Atelier 3D — Rafiqi",
    subtitle: "Concevez solides, esquisses et vues techniques dans le navigateur",
    select: "Sélection",
    move: "Déplacer",
    pushPull: "Extrusion",
    line: "Lignes",
    rect: "Rectangle 2D",
    circle: "Cercle 2D",
    box: "Pavé",
    cylinder: "Cylindre",
    cone: "Cône",
    sphere: "Sphère",
    holeCyl: "Perçage Cyl.",
    holeBox: "Perçage Boîte",
    subtract: "Couper (CSG)",
    group: "Grouper",
    ungroup: "Dégrouper",
    duplicate: "Dupliquer",
    delete: "Supprimer",
    undo: "Annuler",
    redo: "Rétablir",
    snap: "Aimant grille",
    persp: "Perspective 3D",
    iso: "Isométrique",
    front: "Vue de face",
    top: "Vue de dessus",
    side: "Vue de côté",
    objects: "Objets de la scène",
    properties: "Propriétés",
    exercises: "Exercices (Programme Tunisien)",
    verify: "Vérifier l'exercice",
    projects: "Projets enregistrés",
    exportJson: "Projet JSON",
    exportStl: "Export STL",
    exportObj: "Export OBJ",
    exportPng: "Image PNG",
    importJson: "Importer JSON",
    multiSelect: "Multi-sélection",
    landscapeMode: "Plein écran / Paysage",
    unit: "Unité",
    volume: "Volume",
    noSelection: "Touchez un objet pour modifier ses cotes, sa couleur ou sa matière.",
  },
} as const;

export default function Lab3DWorkspace() {
  const [uiLang, setUiLang] = useState<UiLang>("ar");
  const [darkMode, setDarkMode] = useState(false);
  const [landscapeExpanded, setLandscapeExpanded] = useState(false);
  const [doc, setDoc] = useState<Scene3DDocument>(() => createDefaultLabScene());
  const [undoStack, setUndoStack] = useState<Scene3DDocument[]>([]);
  const [redoStack, setRedoStack] = useState<Scene3DDocument[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(["base-plate"]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [tool, setTool] = useState<ActiveTool>("select");
  const [projection, setProjection] = useState<ProjectionMode>("perspective");
  const [polyDraft, setPolyDraft] = useState<Point2D[]>([]);
  const [sideTab, setSideTab] = useState<"props" | "objects" | "exercises">("props");
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [exerciseCheck, setExerciseCheck] = useState<ExerciseCheckResult | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProjectMeta[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const viewportRef = useRef<ThreeViewportHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = LABELS[uiLang];

  // Hydrate autosaved project or AI handoff scene safely
  useEffect(() => {
    try {
      const aiImportRaw = localStorage.getItem(STORAGE_AI_IMPORT_KEY);
      if (aiImportRaw) {
        localStorage.removeItem(STORAGE_AI_IMPORT_KEY);
        const parsed = parseScene3DJson(aiImportRaw);
        if (parsed.ok) {
          setDoc(parsed.doc);
          setSelectedIds(parsed.doc.nodes[0] ? [parsed.doc.nodes[0].id] : []);
          setNotice("تم استيراد المجسم المقترح من المعلم الذكي بنجاح.");
        }
      } else {
        const savedRaw = localStorage.getItem(STORAGE_CURRENT_KEY);
        if (savedRaw) {
          const parsed = parseScene3DJson(savedRaw);
          if (parsed.ok && parsed.doc.nodes.length > 0) {
            setDoc(parsed.doc);
            setSelectedIds([parsed.doc.nodes[0].id]);
          }
        }
      }

      const listRaw = localStorage.getItem(STORAGE_HISTORY_LIST_KEY);
      if (listRaw) {
        const arr = JSON.parse(listRaw) as unknown[];
        if (Array.isArray(arr)) {
          const validList: SavedProjectMeta[] = [];
          for (const item of arr.slice(0, 12)) {
            if (item && typeof item === "object" && "doc" in item) {
              const rec = item as { id?: string; title?: string; updatedAt?: string; doc?: unknown };
              const v = parseScene3DJson(JSON.stringify(rec.doc));
              if (v.ok) {
                validList.push({
                  id: String(rec.id || Date.now()),
                  title: v.doc.title,
                  updatedAt: String(rec.updatedAt || ""),
                  doc: v.doc,
                });
              }
            }
          }
          setSavedProjects(validList);
        }
      }
    } catch {
      // Ignore corrupted local storage cleanly
    }
    setHydrated(true);
  }, []);

  // Autosave current scene
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(doc));
    } catch {
      // Ignore storage quota errors
    }
  }, [doc, hydrated]);

  const commitDoc = useCallback((updater: (prev: Scene3DDocument) => Scene3DDocument) => {
    setDoc((prev) => {
      const next = updater(prev);
      setUndoStack((stack) => [...stack.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setRedoStack((r) => [doc, ...r.slice(0, 29)]);
      setDoc(previous);
      setSelectedIds((cur) => cur.filter((id) => previous.nodes.some((n) => n.id === id)));
      return stack.slice(0, -1);
    });
  }, [doc]);

  const handleRedo = useCallback(() => {
    setRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const next = stack[0];
      setUndoStack((u) => [...u.slice(-29), doc]);
      setDoc(next);
      return stack.slice(1);
    });
  }, [doc]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const metrics = useMemo(() => computeSceneMetrics(doc), [doc]);
  const primaryNode = useMemo(
    () => doc.nodes.find((n) => n.id === selectedIds[0]) ?? null,
    [doc.nodes, selectedIds]
  );

  const activeExercise: CurriculumExercise | null = useMemo(
    () => LAB3D_EXERCISES.find((e) => e.id === activeExerciseId) ?? null,
    [activeExerciseId]
  );

  const addPrimitive = (kind: SceneNode3D["kind"], role: "solid" | "hole" = "solid") => {
    const id = `${kind}-${Date.now().toString(36)}`;
    const unitScale = doc.unit === "m" ? 100 : 1;
    const baseSize =
      kind === "box"
        ? { x: 4 * unitScale, y: 4 * unitScale, z: 4 * unitScale }
        : kind === "cylinder" || kind === "cone"
        ? { x: 3 * unitScale, y: 4 * unitScale, z: 3 * unitScale }
        : { x: 3.5 * unitScale, y: 3.5 * unitScale, z: 3.5 * unitScale };

    const countOffset = (doc.nodes.length % 5) * 1.5 * unitScale;
    const nameMap: Record<string, string> = {
      box: role === "hole" ? "ثقب مكعب" : "متوازي مستطيلات",
      cylinder: role === "hole" ? "ثقب أسطواني" : "أسطوانة",
      cone: "مخروط",
      sphere: "كرة",
    };

    const newNode: SceneNode3D = {
      id,
      name: `${nameMap[kind] || kind} ${doc.nodes.length + 1}`,
      kind,
      role,
      position: {
        x: role === "hole" && primaryNode ? primaryNode.position.x : snapValueCm(countOffset, doc.snapCm, doc.snapEnabled),
        y: role === "hole" && primaryNode ? primaryNode.position.y : baseSize.y / 2,
        z: role === "hole" && primaryNode ? primaryNode.position.z : 0,
      },
      rotation: { x: 0, y: 0, z: 0 },
      size: baseSize,
      color: role === "hole" ? "#dc2626" : SAFE_COLORS[doc.nodes.length % SAFE_COLORS.length],
      material: role === "hole" ? "glass" : "matte",
    };

    commitDoc((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
    setSelectedIds([id]);
    setTool("move");
    setNotice(role === "hole" ? "حرّك أداة الثقب لتتداخل مع المجسم ثم اضغط «تطبيق الثقب»." : null);
  };

  const handleSelectNode = useCallback(
    (id: string | null) => {
      if (!id) {
        if (!multiSelectMode) setSelectedIds([]);
        return;
      }
      const clicked = doc.nodes.find((n) => n.id === id);
      const groupMembers = clicked?.groupId
        ? doc.nodes.filter((n) => n.groupId === clicked.groupId).map((n) => n.id)
        : [id];

      if (multiSelectMode) {
        setSelectedIds((prev) => {
          const allSelected = groupMembers.every((m) => prev.includes(m));
          if (allSelected) return prev.filter((p) => !groupMembers.includes(p));
          return Array.from(new Set([...prev, ...groupMembers]));
        });
      } else {
        setSelectedIds(groupMembers);
      }
    },
    [doc.nodes, multiSelectMode]
  );

  const handleUpdateNodeTransform = useCallback(
    (updates: Array<{ id: string; position?: Vec3; size?: Vec3 }>) => {
      commitDoc((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => {
          const u = updates.find((item) => item.id === n.id);
          if (!u) return n;
          return {
            ...n,
            position: u.position ? { ...u.position } : n.position,
            size: u.size ? { ...u.size } : n.size,
          };
        }),
      }));
    },
    [commitDoc]
  );

  const handleCreateSketch = useCallback(
    (sketch: Omit<SceneNode3D, "id" | "name">) => {
      const id = `${sketch.kind}-${Date.now().toString(36)}`;
      const label =
        sketch.kind === "sketch_circle"
          ? "دائرة 2D"
          : sketch.kind === "sketch_polygon"
          ? "مضلع 2D"
          : "مستطيل 2D";
      commitDoc((prev) => ({
        ...prev,
        nodes: [...prev.nodes, { ...sketch, id, name: `${label} ${prev.nodes.length + 1}` }],
      }));
      setSelectedIds([id]);
      setTool("push_pull");
      setNotice("اضغط أداة «بثق 3D» أو اضغط على الرسم ثنائي الأبعاد لتحويله إلى مجسم ثلاثي الأبعاد.");
    },
    [commitDoc]
  );

  const handlePolyAddPoint = useCallback(
    (pt: Point2D) => {
      setPolyDraft((prev) => {
        if (prev.length >= 3) {
          const first = prev[0];
          const dist = Math.hypot(pt.x - first.x, pt.z - first.z);
          if (dist <= Math.max(doc.snapCm * 1.1, 0.8)) {
            // Close polygon cleanly
            let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
            for (const p of prev) {
              minX = Math.min(minX, p.x);
              maxX = Math.max(maxX, p.x);
              minZ = Math.min(minZ, p.z);
              maxZ = Math.max(maxZ, p.z);
            }
            const cx = (minX + maxX) / 2;
            const cz = (minZ + maxZ) / 2;
            const localPts = prev.map((p) => ({
              x: Math.round((p.x - cx) * 1000) / 1000,
              z: Math.round((p.z - cz) * 1000) / 1000,
            }));
            setTimeout(() => {
              handleCreateSketch({
                kind: "sketch_polygon",
                role: "solid",
                position: { x: cx, y: 0.02, z: cz },
                rotation: { x: 0, y: 0, z: 0 },
                size: {
                  x: Math.max(0.5, maxX - minX),
                  y: 0.05,
                  z: Math.max(0.5, maxZ - minZ),
                },
                color: "#0f766e",
                material: "matte",
                points2D: localPts,
              });
            }, 0);
            return [];
          }
        }
        return [...prev, pt];
      });
    },
    [doc.snapCm, handleCreateSketch]
  );

  const finishPolygonSketch = () => {
    if (polyDraft.length < 3) {
      setPolyDraft([]);
      return;
    }
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of polyDraft) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const localPts = polyDraft.map((p) => ({
      x: Math.round((p.x - cx) * 1000) / 1000,
      z: Math.round((p.z - cz) * 1000) / 1000,
    }));
    setPolyDraft([]);
    handleCreateSketch({
      kind: "sketch_polygon",
      role: "solid",
      position: { x: cx, y: 0.02, z: cz },
      rotation: { x: 0, y: 0, z: 0 },
      size: {
        x: Math.max(0.5, maxX - minX),
        y: 0.05,
        z: Math.max(0.5, maxZ - minZ),
      },
      color: "#0f766e",
      material: "matte",
      points2D: localPts,
    });
  };

  const handleExtrudeTarget = useCallback(
    (nodeId: string, newHeightCm?: number) => {
      const target = doc.nodes.find((n) => n.id === nodeId);
      if (!target) return;
      const unitScale = doc.unit === "m" ? 100 : 1;

      if (target.kind.startsWith("sketch_")) {
        const extrudeH = newHeightCm ?? 3 * unitScale;
        const convertedKind: SceneNode3D["kind"] =
          target.kind === "sketch_circle"
            ? "cylinder"
            : target.kind === "sketch_rect"
            ? "box"
            : "extrude";
        commitDoc((prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) =>
            n.id === nodeId
              ? {
                  ...n,
                  kind: convertedKind,
                  name: n.name.replace("2D", "3D"),
                  size: { ...n.size, y: extrudeH },
                  position: { ...n.position, y: extrudeH / 2 },
                }
              : n
          ),
        }));
        setNotice("تم البثق بنجاح (Push/Pull)! يمكنك تعديل الارتفاع بدقة من الخصائص.");
      } else {
        const nextH = Math.max(0.4, newHeightCm ?? target.size.y + 1 * unitScale);
        const bottomY = target.position.y - target.size.y / 2;
        commitDoc((prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) =>
            n.id === nodeId
              ? {
                  ...n,
                  size: { ...n.size, y: nextH },
                  position: { ...n.position, y: bottomY + nextH / 2 },
                }
              : n
          ),
        }));
      }
    },
    [commitDoc, doc.nodes, doc.unit]
  );

  const handleApplyHoleSubtraction = () => {
    const holes = doc.nodes.filter((n) => n.role === "hole" && n.visible !== false);
    const selectedHoles = holes.filter((h) => selectedIds.includes(h.id));
    const holesToApply = selectedHoles.length > 0 ? selectedHoles : holes;

    if (holesToApply.length === 0) {
      setNotice("أضف أولاً «ثقب أسطواني» أو «ثقب مكعب» (أو حوّل أي مجسم إلى ثقب) وضعه فوق القطعة.");
      return;
    }

    const solidCandidates = doc.nodes.filter(
      (n) => n.role === "solid" && !n.kind.startsWith("sketch_") && n.visible !== false
    );
    const selectedSolids = solidCandidates.filter((s) => selectedIds.includes(s.id));
    const targetSolids = selectedSolids.length > 0 ? selectedSolids : solidCandidates;

    if (targetSolids.length === 0) {
      setNotice("لا يوجد مجسم صلب لتطبيق الثقب عليه.");
      return;
    }

    const appliedHoleIds = new Set<string>();
    commitDoc((prev) => {
      const updatedNodes = prev.nodes.map((node) => {
        if (!targetSolids.some((s) => s.id === node.id)) return node;
        const newCuts = [...(node.cuts ?? [])];
        for (const h of holesToApply) {
          // Bounding-box intersection check so we only carve intersecting solids
          const overlapX = Math.abs(node.position.x - h.position.x) < (node.size.x + h.size.x) / 2;
          const overlapY = Math.abs(node.position.y - h.position.y) < (node.size.y + h.size.y) / 2;
          const overlapZ = Math.abs(node.position.z - h.position.z) < (node.size.z + h.size.z) / 2;
          if (overlapX && overlapY && overlapZ) {
            newCuts.push(computeRelativeCutSpec(node, h));
            appliedHoleIds.add(h.id);
          }
        }
        return newCuts.length !== (node.cuts?.length ?? 0) ? { ...node, cuts: newCuts } : node;
      });
      return {
        ...prev,
        nodes: updatedNodes.filter((n) => !appliedHoleIds.has(n.id)),
      };
    });

    if (appliedHoleIds.size > 0) {
      setSelectedIds(targetSolids[0] ? [targetSolids[0].id] : []);
      setNotice("تم حفر الثقب الهندسي (CSG) بنجاح في القطعة!");
    } else {
      setNotice("حرّك أداة الثقب لتتقاطع مع القطعة المستهدفة ثم أعد المحاولة.");
    }
  };

  const handleGroupSelected = () => {
    if (selectedIds.length < 2) {
      setNotice("فعّل «تحديد متعدد» وحدد مجسمين على الأقل لتجميعهما.");
      return;
    }
    const newGroupId = `grp-${Date.now().toString(36)}`;
    commitDoc((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (selectedIds.includes(n.id) ? { ...n, groupId: newGroupId } : n)),
    }));
    setNotice("تم تجميع المجسمات المختارة معاً.");
  };

  const handleUngroupSelected = () => {
    if (selectedIds.length === 0) return;
    commitDoc((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        selectedIds.includes(n.id) ? { ...n, groupId: undefined } : n
      ),
    }));
    setNotice("تم فصل المجموعة.");
  };

  const handleDuplicateSelected = () => {
    if (selectedIds.length === 0) return;
    const copies: SceneNode3D[] = [];
    const offsetCm = doc.unit === "m" ? 100 : 2;
    for (const id of selectedIds) {
      const src = doc.nodes.find((n) => n.id === id);
      if (!src) continue;
      copies.push({
        ...src,
        id: `${src.kind}-${Date.now().toString(36)}-${copies.length}`,
        name: `${src.name} (نسخة)`,
        position: {
          x: src.position.x + offsetCm,
          y: src.position.y,
          z: src.position.z + offsetCm,
        },
        groupId: undefined,
        cuts: src.cuts ? src.cuts.map((c) => ({ ...c, position: { ...c.position }, rotation: { ...c.rotation }, size: { ...c.size } })) : undefined,
      });
    }
    if (copies.length === 0) return;
    commitDoc((prev) => ({ ...prev, nodes: [...prev.nodes, ...copies] }));
    setSelectedIds(copies.map((c) => c.id));
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    commitDoc((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => !selectedIds.includes(n.id)),
    }));
    setSelectedIds([]);
  };

  const handleUnitChange = (nextUnit: UnitType) => {
    commitDoc((prev) => ({
      ...prev,
      unit: nextUnit,
      snapCm: defaultGridStepCm(nextUnit),
      gridSizeCm: nextUnit === "m" ? 600 : 40,
    }));
  };

  const updatePrimaryProp = (patch: Partial<SceneNode3D>) => {
    if (!primaryNode) return;
    commitDoc((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === primaryNode.id ? { ...n, ...patch } : n)),
    }));
  };

  const saveNamedProjectSnapshot = () => {
    const entry: SavedProjectMeta = {
      id: `proj-${Date.now().toString(36)}`,
      title: doc.title,
      updatedAt: new Date().toLocaleString("fr-TN"),
      doc,
    };
    const nextList = [entry, ...savedProjects.filter((p) => p.title !== doc.title)].slice(0, 12);
    setSavedProjects(nextList);
    try {
      localStorage.setItem(STORAGE_HISTORY_LIST_KEY, JSON.stringify(nextList));
    } catch {}
    setNotice("تم حفظ المشروع في قائمة مشاريعك المحلية.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 200_000) {
      setNotice("حجم الملف يتجاوز 200 KB.");
      return;
    }
    const text = await file.text();
    const res = parseScene3DJson(text);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    commitDoc(() => res.doc);
    setSelectedIds(res.doc.nodes[0] ? [res.doc.nodes[0].id] : []);
    setNotice("تم استيراد ملف المشروع بنجاح.");
  };

  const handleLoadExercise = (ex: CurriculumExercise) => {
    commitDoc(() => ex.starterScene);
    setActiveExerciseId(ex.id);
    setExerciseCheck(null);
    setSelectedIds(ex.starterScene.nodes[0] ? [ex.starterScene.nodes[0].id] : []);
    if (ex.targetProjection) setProjection(ex.targetProjection);
    setNotice(`تم فتح التمرين: ${ex.titleAr}`);
  };

  const rootBg = darkMode ? "bg-slate-950 text-slate-100" : "bg-[#f4f7f6] text-slate-900";
  const panelClass = darkMode
    ? "border-slate-800 bg-slate-900 text-slate-100"
    : "border-slate-200 bg-white text-slate-900";
  const subBtnClass = darkMode
    ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100";

  return (
    <main dir="rtl" className={`min-h-screen overflow-x-hidden ${rootBg} transition-colors`}>
      {/* Compact Header */}
      {!landscapeExpanded && (
        <header className={`border-b px-3 py-2.5 sm:px-6 ${panelClass}`}>
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${subBtnClass}`}
              >
                <ArrowRight className="h-4 w-4" />
                <span>{t.back}</span>
              </Link>
              <div>
                <h1 className="text-base font-extrabold sm:text-xl">{t.title}</h1>
                <p className="hidden text-xs opacity-75 sm:block">{t.subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setUiLang((l) => (l === "ar" ? "fr" : "ar"))}
                className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold ${subBtnClass}`}
              >
                {uiLang === "ar" ? "FR" : "عربي"}
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="تبديل الوضع الليلي والنهاري"
                className={`rounded-xl border p-2 ${subBtnClass}`}
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setProjectsOpen((o) => !o)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${subBtnClass}`}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>{t.projects}</span>
              </button>
              <button
                type="button"
                onClick={saveNamedProjectSnapshot}
                className="rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
              >
                حفظ
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Saved Projects Drawer */}
      {projectsOpen && !landscapeExpanded && (
        <section className={`mx-auto mt-3 max-w-7xl rounded-2xl border p-4 shadow-sm ${panelClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">{t.projects}</h2>
            <div className="flex flex-wrap gap-1.5">
              <input
                type="text"
                value={doc.title}
                onChange={(e) => setDoc((prev) => ({ ...prev, title: e.target.value.slice(0, 80) }))}
                aria-label="اسم المشروع"
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${subBtnClass}`}
              />
              <button
                type="button"
                onClick={() => {
                  commitDoc(() => createEmptyScene("مشروع فارغ"));
                  setSelectedIds([]);
                  setProjectsOpen(false);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${subBtnClass}`}
              >
                مشروع جديد
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${subBtnClass}`}
              >
                <Upload className="h-3.5 w-3.5" />
                {t.importJson}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>
          {savedProjects.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {savedProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    commitDoc(() => p.doc);
                    setSelectedIds(p.doc.nodes[0] ? [p.doc.nodes[0].id] : []);
                    setProjectsOpen(false);
                  }}
                  className={`rounded-xl border p-2.5 text-right text-xs ${subBtnClass}`}
                >
                  <div className="font-extrabold">{p.title}</div>
                  <div className="mt-0.5 opacity-70">{p.updatedAt || "محفوظ محلياً"}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <div className={`mx-auto max-w-7xl ${landscapeExpanded ? "p-1" : "p-2.5 sm:p-4"} space-y-2.5`}>
        {/* Top Action & Projections Ribbon */}
        <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-2 ${panelClass}`}>
          {/* Projections */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="المساقط الهندسية">
            {(
              [
                ["perspective", t.persp],
                ["isometric", t.iso],
                ["front", t.front],
                ["top", t.top],
                ["side", t.side],
              ] as Array<[ProjectionMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={projection === mode}
                onClick={() => setProjection(mode)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  projection === mode
                    ? "bg-teal-600 text-white"
                    : `border ${subBtnClass}`
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Undo / Redo / Group / Cut / Snap / Units */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              aria-label={t.undo}
              title={t.undo}
              className={`rounded-lg border p-1.5 disabled:opacity-40 ${subBtnClass}`}
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              aria-label={t.redo}
              title={t.redo}
              className={`rounded-lg border p-1.5 disabled:opacity-40 ${subBtnClass}`}
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleDuplicateSelected}
              disabled={selectedIds.length === 0}
              aria-label={t.duplicate}
              title={t.duplicate}
              className={`rounded-lg border p-1.5 disabled:opacity-40 ${subBtnClass}`}
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={selectedIds.length === 0}
              aria-label={t.delete}
              title={t.delete}
              className={`rounded-lg border p-1.5 text-red-600 disabled:opacity-40 ${subBtnClass}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleGroupSelected}
              title={t.group}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold ${subBtnClass}`}
            >
              <Group className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t.group}</span>
            </button>
            <button
              type="button"
              onClick={handleUngroupSelected}
              title={t.ungroup}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold ${subBtnClass}`}
            >
              <Ungroup className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleApplyHoleSubtraction}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-rose-700"
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>{t.subtract}</span>
            </button>
            <button
              type="button"
              aria-pressed={doc.snapEnabled}
              onClick={() => setDoc((prev) => ({ ...prev, snapEnabled: !prev.snapEnabled }))}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                doc.snapEnabled ? "bg-indigo-600 text-white" : `border ${subBtnClass}`
              }`}
              title={t.snap}
            >
              <Grid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Snap</span>
            </button>
            <select
              aria-label={t.unit}
              value={doc.unit}
              onChange={(e) => handleUnitChange(e.target.value as UnitType)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-extrabold ${subBtnClass}`}
            >
              <option value="mm">mm</option>
              <option value="cm">cm</option>
              <option value="m">m</option>
            </select>
            <button
              type="button"
              onClick={() => setLandscapeExpanded((e) => !e)}
              title={t.landscapeMode}
              className={`rounded-lg border p-1.5 ${subBtnClass}`}
            >
              {landscapeExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-900"
          >
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline">
              إغلاق
            </button>
          </div>
        )}

        {/* Main Workspace Grid */}
        <div className="grid gap-3 lg:grid-cols-[200px_minmax(0,1fr)_300px]">
          {/* Tool Palette (Left / Top scrollable on mobile) */}
          <aside className={`min-w-0 rounded-2xl border p-2.5 ${panelClass}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold opacity-80">أدوات الرسم والتصميم</span>
              <button
                type="button"
                aria-pressed={multiSelectMode}
                onClick={() => setMultiSelectMode((m) => !m)}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                  multiSelectMode ? "bg-indigo-600 text-white" : `border ${subBtnClass}`
                }`}
              >
                {t.multiSelect}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-2">
              {(
                [
                  ["select", t.select, MousePointer],
                  ["move", t.move, Move],
                  ["push_pull", t.pushPull, Layers],
                  ["sketch_line", t.line, PenTool],
                  ["sketch_rect", t.rect, Square],
                  ["sketch_circle", t.circle, Circle],
                ] as Array<[ActiveTool, string, typeof Box]>
              ).map(([toolId, label, Icon]) => (
                <button
                  key={toolId}
                  type="button"
                  aria-pressed={tool === toolId}
                  onClick={() => {
                    setTool(toolId);
                    if (toolId !== "sketch_line") setPolyDraft([]);
                  }}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold transition ${
                    tool === toolId
                      ? "border-teal-600 bg-teal-600 text-white"
                      : subBtnClass
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {tool === "sketch_line" && (
              <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-950">
                <p className="font-bold">نقاط المضلع: {polyDraft.length}</p>
                {polyDraft.length >= 3 && (
                  <button
                    type="button"
                    onClick={finishPolygonSketch}
                    className="mt-1.5 w-full rounded-lg bg-amber-600 px-2 py-1 font-bold text-white"
                  >
                    إغلاق المضلع وبثقه
                  </button>
                )}
              </div>
            )}

            <p className="mt-3 mb-1.5 text-xs font-extrabold opacity-80">إضافة مجسمات 3D</p>
            <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-2">
              <button
                type="button"
                onClick={() => addPrimitive("box", "solid")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold ${subBtnClass}`}
              >
                <Box className="h-4 w-4 text-teal-600" />
                <span>{t.box}</span>
              </button>
              <button
                type="button"
                onClick={() => addPrimitive("cylinder", "solid")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold ${subBtnClass}`}
              >
                <Cylinder className="h-4 w-4 text-sky-600" />
                <span>{t.cylinder}</span>
              </button>
              <button
                type="button"
                onClick={() => addPrimitive("cone", "solid")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold ${subBtnClass}`}
              >
                <Triangle className="h-4 w-4 text-amber-600" />
                <span>{t.cone}</span>
              </button>
              <button
                type="button"
                onClick={() => addPrimitive("sphere", "solid")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold ${subBtnClass}`}
              >
                <Circle className="h-4 w-4 text-violet-600" />
                <span>{t.sphere}</span>
              </button>
              <button
                type="button"
                onClick={() => addPrimitive("cylinder", "hole")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold text-rose-600 ${subBtnClass}`}
              >
                <MinusCircle className="h-4 w-4" />
                <span>{t.holeCyl}</span>
              </button>
              <button
                type="button"
                onClick={() => addPrimitive("box", "hole")}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-bold text-rose-600 ${subBtnClass}`}
              >
                <Plus className="h-4 w-4 rotate-45" />
                <span>{t.holeBox}</span>
              </button>
            </div>
          </aside>

          {/* Central 3D Canvas */}
          <section className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl border ${panelClass}`}>
            <div className={landscapeExpanded ? "h-[78vh]" : "h-[360px] sm:h-[480px] lg:h-[560px]"}>
              <ThreeViewport
                ref={viewportRef}
                nodes={doc.nodes}
                selectedIds={selectedIds}
                tool={tool}
                projection={projection}
                unit={doc.unit}
                gridSizeCm={doc.gridSizeCm}
                snapCm={doc.snapCm}
                snapEnabled={doc.snapEnabled}
                darkMode={darkMode}
                polyDraft={polyDraft}
                onPolyAddPoint={handlePolyAddPoint}
                onSelectNode={handleSelectNode}
                onUpdateNodeTransform={handleUpdateNodeTransform}
                onExtrudeTarget={handleExtrudeTarget}
                onCreateSketch={handleCreateSketch}
              />
            </div>

            {/* Live Measurements & Export Footer Bar */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs ${
                darkMode ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex flex-wrap items-center gap-3 font-bold" dir="ltr">
                <span>
                  {t.volume}: {formatVolume(metrics.totalVolumeCm3, doc.unit)}
                </span>
                <span>
                  Dim: {formatLength(metrics.boundsCm.x, doc.unit)} ×{" "}
                  {formatLength(metrics.boundsCm.y, doc.unit)} ×{" "}
                  {formatLength(metrics.boundsCm.z, doc.unit)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => viewportRef.current?.frameScene()}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${subBtnClass}`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>تركيز الكاميرا</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportProjectJson(doc)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${subBtnClass}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const root = viewportRef.current?.getExportRoot();
                    if (root) await exportSceneToStl(root, doc.title);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${subBtnClass}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>STL</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const root = viewportRef.current?.getExportRoot();
                    if (root) await exportSceneToObj(root, doc.title);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${subBtnClass}`}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>OBJ</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    viewportRef.current?.renderNow();
                    const canvas = viewportRef.current?.getCanvas();
                    if (canvas) exportCanvasPng(canvas, doc.title);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${subBtnClass}`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>PNG</span>
                </button>
              </div>
            </div>
          </section>

          {/* Right Side Panel: Properties / Objects / Curriculum Exercises */}
          <aside className={`rounded-2xl border p-3 ${panelClass}`}>
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-200/50 p-1">
              {(
                [
                  ["props", t.properties, Sliders],
                  ["objects", t.objects, Layers],
                  ["exercises", "التمارين", GraduationCap],
                ] as const
              ).map(([tabId, label, Icon]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setSideTab(tabId)}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-extrabold transition ${
                    sideTab === tabId ? "bg-teal-600 text-white shadow-xs" : "text-slate-700"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {sideTab === "props" && (
              <div className="space-y-3 text-xs">
                {!primaryNode ? (
                  <p className="rounded-xl border border-dashed p-4 text-center opacity-70">
                    {t.noSelection}
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block font-bold opacity-80">الاسم</label>
                      <input
                        type="text"
                        value={primaryNode.name}
                        onChange={(e) => updatePrimaryProp({ name: e.target.value.slice(0, 60) })}
                        className={`w-full rounded-lg border px-2.5 py-1.5 font-bold ${subBtnClass}`}
                      />
                    </div>

                    {/* Dimensions (W / H / D in selected unit) */}
                    <div>
                      <div className="mb-1 flex items-center justify-between font-bold opacity-80">
                        <span>الأبعاد ({doc.unit})</span>
                        <span>{formatVolume(computeNodeVolumeCm3(primaryNode), doc.unit)}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5" dir="ltr">
                        {(["x", "y", "z"] as const).map((axis, idx) => (
                          <label key={axis} className="block text-[10px] font-bold">
                            {["W (X)", "H (Y)", "D (Z)"][idx]}
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              value={cmToUnit(primaryNode.size[axis], doc.unit)}
                              onChange={(e) => {
                                const valCm = Math.max(0.2, unitToCm(Number(e.target.value), doc.unit));
                                updatePrimaryProp({
                                  size: { ...primaryNode.size, [axis]: valCm },
                                });
                              }}
                              className={`mt-0.5 w-full rounded-lg border px-2 py-1 font-mono ${subBtnClass}`}
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Position X / Y / Z */}
                    <div>
                      <span className="mb-1 block font-bold opacity-80">الموقع ({doc.unit})</span>
                      <div className="grid grid-cols-3 gap-1.5" dir="ltr">
                        {(["x", "y", "z"] as const).map((axis) => (
                          <label key={axis} className="block text-[10px] font-bold">
                            {axis.toUpperCase()}
                            <input
                              type="number"
                              step="0.5"
                              value={cmToUnit(primaryNode.position[axis], doc.unit)}
                              onChange={(e) => {
                                const valCm = unitToCm(Number(e.target.value), doc.unit);
                                updatePrimaryProp({
                                  position: { ...primaryNode.position, [axis]: valCm },
                                });
                              }}
                              className={`mt-0.5 w-full rounded-lg border px-2 py-1 font-mono ${subBtnClass}`}
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Rotation degrees */}
                    <div>
                      <span className="mb-1 block font-bold opacity-80">التدوير (°)</span>
                      <div className="grid grid-cols-3 gap-1.5" dir="ltr">
                        {(["x", "y", "z"] as const).map((axis) => (
                          <label key={axis} className="block text-[10px] font-bold">
                            R{axis.toUpperCase()}
                            <input
                              type="number"
                              step="15"
                              min="-360"
                              max="360"
                              value={primaryNode.rotation[axis]}
                              onChange={(e) =>
                                updatePrimaryProp({
                                  rotation: {
                                    ...primaryNode.rotation,
                                    [axis]: Number(e.target.value) || 0,
                                  },
                                })
                              }
                              className={`mt-0.5 w-full rounded-lg border px-2 py-1 font-mono ${subBtnClass}`}
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Push/Pull direct button for sketch */}
                    {primaryNode.kind.startsWith("sketch_") && (
                      <button
                        type="button"
                        onClick={() => handleExtrudeTarget(primaryNode.id)}
                        className="w-full rounded-xl bg-teal-600 py-2 font-extrabold text-white hover:bg-teal-700"
                      >
                        بثق الرسم إلى مجسم 3D (Push/Pull)
                      </button>
                    )}

                    {/* Role & Material */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold opacity-80">النوع</label>
                        <select
                          aria-label="نوع المجسم"
                          value={primaryNode.role}
                          onChange={(e) =>
                            updatePrimaryProp({ role: e.target.value as "solid" | "hole" })
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 font-bold ${subBtnClass}`}
                        >
                          <option value="solid">مجسم صلب (Solid)</option>
                          <option value="hole">ثقب/طرح (Hole)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-bold opacity-80">الخامة</label>
                        <select
                          aria-label="خامة المجسم"
                          value={primaryNode.material}
                          onChange={(e) =>
                            updatePrimaryProp({ material: e.target.value as MaterialPreset })
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 font-bold ${subBtnClass}`}
                        >
                          <option value="matte">غير لامع (Matte)</option>
                          <option value="metal">معدن (Metal)</option>
                          <option value="wood">خشب (Wood)</option>
                          <option value="plastic">بلاستيك (Plastic)</option>
                          <option value="glass">زجاج (Glass)</option>
                        </select>
                      </div>
                    </div>

                    {/* Color Palette */}
                    <div>
                      <span className="mb-1 block font-bold opacity-80">اللون</span>
                      <div className="flex flex-wrap gap-1.5">
                        {SAFE_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`لون ${c}`}
                            onClick={() => updatePrimaryProp({ color: c })}
                            className={`h-6 w-6 rounded-full border-2 ${
                              primaryNode.color === c ? "border-sky-500 scale-110" : "border-white"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {sideTab === "objects" && (
              <div className="max-h-[420px] space-y-1.5 overflow-y-auto text-xs">
                {doc.nodes.length === 0 ? (
                  <p className="py-6 text-center opacity-70">المشهد فارغ.</p>
                ) : (
                  doc.nodes.map((node) => {
                    const isSel = selectedIds.includes(node.id);
                    return (
                      <div
                        key={node.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2 ${
                          isSel ? "border-teal-500 bg-teal-50/70 text-slate-900" : subBtnClass
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectNode(node.id)}
                          className="min-w-0 flex-1 text-right font-bold"
                        >
                          <span className="block truncate">{node.name}</span>
                          <span className="text-[10px] opacity-75">
                            {node.role === "hole" ? "ثقب (Hole)" : node.kind}
                            {node.groupId ? " • مجمّع" : ""}
                            {node.cuts?.length ? ` • ${node.cuts.length} ثقب` : ""}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitDoc((prev) => ({
                              ...prev,
                              nodes: prev.nodes.map((n) =>
                                n.id === node.id ? { ...n, visible: n.visible === false } : n
                              ),
                            }))
                          }
                          className="rounded border px-1.5 py-0.5 text-[10px]"
                        >
                          {node.visible === false ? "إظهار" : "إخفاء"}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {sideTab === "exercises" && (
              <div className="max-h-[460px] space-y-2.5 overflow-y-auto text-xs">
                {activeExercise && (
                  <div className="rounded-xl border border-teal-300 bg-teal-50/90 p-3 text-slate-900">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-teal-900">{activeExercise.titleAr}</span>
                      <button
                        type="button"
                        onClick={() => setActiveExerciseId(null)}
                        className="text-[10px] underline"
                      >
                        القائمة
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-slate-700">
                      الدرس التونسي: {activeExercise.lessonTitle} ({activeExercise.trimester})
                    </p>
                    <p className="mt-1 leading-relaxed">{activeExercise.goalAr}</p>
                    {activeExercise.technicalHint && (
                      <div className="mt-2 space-y-0.5 rounded-lg bg-white p-2 text-[11px]">
                        {activeExercise.technicalHint.front && (
                          <p>• {activeExercise.technicalHint.front}</p>
                        )}
                        {activeExercise.technicalHint.top && (
                          <p>• {activeExercise.technicalHint.top}</p>
                        )}
                        {activeExercise.technicalHint.side && (
                          <p>• {activeExercise.technicalHint.side}</p>
                        )}
                      </div>
                    )}
                    <ul className="mt-2 list-disc space-y-0.5 pr-4 text-[11px]">
                      {activeExercise.stepsAr.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ul>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExerciseCheck(evaluateExercise(activeExercise.id, doc, projection))
                        }
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-teal-600 py-1.5 font-extrabold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t.verify}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadExercise(activeExercise)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700"
                        title="إعادة ضبط التمرين"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {exerciseCheck && (
                      <p
                        role="alert"
                        className={`mt-2 rounded-lg p-2 font-bold ${
                          exerciseCheck.passed
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-amber-100 text-amber-950"
                        }`}
                      >
                        {uiLang === "ar" ? exerciseCheck.feedbackAr : exerciseCheck.feedbackFr}
                      </p>
                    )}
                  </div>
                )}

                {LAB3D_EXERCISES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleLoadExercise(ex)}
                    className={`w-full rounded-xl border p-2.5 text-right transition ${
                      activeExerciseId === ex.id
                        ? "border-teal-500 bg-teal-50 text-slate-900"
                        : subBtnClass
                    }`}
                  >
                    <p className="font-extrabold">
                      {uiLang === "ar" ? ex.titleAr : ex.titleFr}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-75">
                      {ex.lessonTitle} • {ex.trimester}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>

        {/* Honest Standard Formats Note */}
        <p className="text-center text-[11px] opacity-70">
          يعمل محرك Rafiqi 3D Lab محلياً في متصفحك بـ Three.js (MIT) دون مفاتيح API خارجية، ويدعم التصدير القياسي المفتوح بصيغ JSON وSTL وOBJ وPNG (ولا يستخدم صيغة SKP المغلقة).
        </p>
      </div>
    </main>
  );
}
