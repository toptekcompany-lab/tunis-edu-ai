import { computeNodeVolumeCm3, computeSceneMetrics, type ProjectionMode, type Scene3DDocument } from "./schema";

export interface CurriculumExercise {
  id: string;
  gradeId: "6-primary" | "8-basic" | "1-secondary";
  subjectId: "math" | "technology" | "info";
  lessonId: string;
  lessonTitle: string;
  trimester: string;
  titleAr: string;
  titleFr: string;
  goalAr: string;
  goalFr: string;
  stepsAr: string[];
  targetProjection?: ProjectionMode;
  technicalHint?: {
    front?: string;
    top?: string;
    side?: string;
  };
  starterScene: Scene3DDocument;
}

export interface ExerciseCheckResult {
  passed: boolean;
  feedbackAr: string;
  feedbackFr: string;
}

export const LAB3D_EXERCISES: CurriculumExercise[] = [
  {
    id: "ex-simple-solids",
    gradeId: "8-basic",
    subjectId: "math",
    lessonId: "8_t3_math_r04",
    lessonTitle: "الهرم والمخروط والكرة",
    trimester: "الثلاثي الثالث",
    titleAr: "1. تصميم مجسمات هندسية بسيطة",
    titleFr: "1. Solides géométriques simples",
    goalAr: "أضف مكعباً (متوازي مستطيلات) وأسطوانة ومخروطاً على الشبكة مع ضبط أبعادها بوضوح.",
    goalFr: "Créez un pavé, un cylindre et un cône sur la grille avec des dimensions précises.",
    stepsAr: [
      "اختر أداة «مكعب» لإضافة متوازي مستطيلات.",
      "أضف «أسطوانة» ثم «مخروط» وحركهما على الشبكة.",
      "افحص الأبعاد والحجم من لوحة الخصائص ثم اضغط «تحقق من التمرين».",
    ],
    starterScene: {
      version: 1,
      title: "المجسمات الهندسية الأساسية",
      unit: "cm",
      gridSizeCm: 40,
      snapCm: 1,
      snapEnabled: true,
      nodes: [
        {
          id: "ex1-box",
          name: "متوازي المستطيلات",
          kind: "box",
          role: "solid",
          position: { x: -6, y: 2, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 4, y: 4, z: 4 },
          color: "#0f766e",
          material: "matte",
        },
      ],
    },
  },
  {
    id: "ex-mechanical-part",
    gradeId: "1-secondary",
    subjectId: "technology",
    lessonId: "1s_t3_tech_r01",
    lessonTitle: "Liaisons mécaniques",
    trimester: "الثلاثي الثالث",
    titleAr: "2. تصميم قطعة ميكانيكية (حامل بمحور)",
    titleFr: "2. Pièce mécanique (Support & arbre)",
    goalAr: "صمّم قطعة ميكانيكية تتكون من قاعدة مستطيلة وأسطوانتين متمركزتين (محور/عمود).",
    goalFr: "Concevez un support mécanique avec une base et au moins deux cylindres assemblés.",
    stepsAr: [
      "تأكد من وجود القاعدة (متوازي مستطيلات) بارتفاع 20 mm.",
      "أضف أسطوانة ثانية فوق القطعة أو قم بتجميع الأجزاء معاً.",
      "انتقل إلى خامة «معدن (Metal)» وافحص النتيجة.",
    ],
    starterScene: {
      version: 1,
      title: "حامل ميكانيكي",
      unit: "mm",
      gridSizeCm: 40,
      snapCm: 0.5,
      snapEnabled: true,
      nodes: [
        {
          id: "mech-base",
          name: "Base",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 12, y: 2, z: 8 },
          color: "#475569",
          material: "metal",
        },
        {
          id: "mech-boss",
          name: "Moyeu",
          kind: "cylinder",
          role: "solid",
          position: { x: 0, y: 3, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 5, y: 2, z: 5 },
          color: "#0284c7",
          material: "metal",
        },
      ],
    },
  },
  {
    id: "ex-holes-csg",
    gradeId: "1-secondary",
    subjectId: "technology",
    lessonId: "1s_t1_tech_r04",
    lessonTitle: "Cotation dimensionnelle et coupe simple",
    trimester: "الثلاثي الأول",
    titleAr: "3. تصميم قطعة تحتوي على ثقوب (طرح هندسي CSG)",
    titleFr: "3. Pièce percée par soustraction booléenne",
    goalAr: "اثقب الصفيحة باستعمال أسطوانة ثقب ثم طبّق أداة «تطبيق الثقب/القطع» لإحداث ثقب نافذ حقيقي.",
    goalFr: "Placez un cylindre de perçage sur la plaque puis appliquez la soustraction booléenne.",
    stepsAr: [
      "حدد الصفيحة وأداة الثقب (أو أضف «ثقب أسطواني» متداخل مع الصفيحة).",
      "اضغط على زر «تطبيق الثقب/القطع (CSG)» في شريط الأدوات.",
      "أدِر المجسم أو اختر المسقط العلوي Vue de dessus للتأكد من نفاذ الثقب.",
    ],
    starterScene: {
      version: 1,
      title: "صفيحة مثقوبة",
      unit: "mm",
      gridSizeCm: 40,
      snapCm: 0.5,
      snapEnabled: true,
      nodes: [
        {
          id: "plate-target",
          name: "Plaque",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 10, y: 2, z: 8 },
          color: "#0f766e",
          material: "metal",
        },
        {
          id: "hole-cutter",
          name: "Perçage",
          kind: "cylinder",
          role: "hole",
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 3, y: 4, z: 3 },
          color: "#dc2626",
          material: "glass",
        },
      ],
    },
  },
  {
    id: "ex-read-tech-drawing",
    gradeId: "8-basic",
    subjectId: "technology",
    lessonId: "8_t1_tech_r02",
    lessonTitle: "الإسقاط المتعامد والرسم التعريفي",
    trimester: "الثلاثي الأول",
    titleAr: "4. قراءة الرسم التقني ومعاينة قطعة متدرجة",
    titleFr: "4. Lecture du dessin technique (Vue en L)",
    goalAr: "تفحّص القطعة المتدرجة (شكل L) وقارن شكلها في المسقط الأمامي والعلوي والجانبي.",
    goalFr: "Observez la pièce en L sous les vues de face, dessus et côté.",
    targetProjection: "front",
    technicalHint: {
      front: "الأمام (Face): حرف L بعرض 10 cm وارتفاع كلي 6 cm.",
      top: "الأعلى (Dessus): مستطيل مقسوم بخط فاصِل إلى جزأين.",
      side: "الجانب (Côté): مستطيل بارتفاع 6 cm مقسوم بخط أفقي عند 2 cm.",
    },
    stepsAr: [
      "بدّل الكاميرا بين: الأمامي (Face)، العلوي (Dessus)، والجانبي (Côté).",
      "لاحظ تطابق الأطوال بين المسقط الأمامي والمسقط العلوي.",
      "اضغط «تحقق من التمرين» وأنت على المسقط الأمامي (Vue de face).",
    ],
    starterScene: {
      version: 1,
      title: "قطعة متدرجة L",
      unit: "cm",
      gridSizeCm: 40,
      snapCm: 1,
      snapEnabled: true,
      nodes: [
        {
          id: "l-base",
          name: "القاعدة السفلية",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 10, y: 2, z: 6 },
          color: "#0284c7",
          material: "plastic",
        },
        {
          id: "l-wall",
          name: "الكتف العلوي",
          kind: "box",
          role: "solid",
          position: { x: -3, y: 4, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 4, y: 4, z: 6 },
          color: "#0f766e",
          material: "plastic",
        },
      ],
    },
  },
  {
    id: "ex-extract-projections",
    gradeId: "1-secondary",
    subjectId: "technology",
    lessonId: "1s_t1_tech_r03",
    lessonTitle: "Projection orthogonale et perspective",
    trimester: "الثلاثي الأول",
    titleAr: "5. استخراج المساقط الهندسية والإسقاط الإيزومتري",
    titleFr: "5. Projections orthogonales et isométrie",
    goalAr: "انتقل إلى المنظور المتساوي القياس (Isométrique) ثم تحقّق من المسقط العلوي لقطعة موشورية.",
    goalFr: "Passez en vue Isométrique puis en Vue de dessus pour analyser les correspondances.",
    targetProjection: "top",
    technicalHint: {
      front: "Vue de face : Largeur 80 mm, Hauteur 50 mm.",
      top: "Vue de dessus : Emprise 80 mm × 60 mm avec perçage central Ø20 mm.",
      side: "Vue de côté : Profondeur 60 mm, Hauteur 50 mm.",
    },
    stepsAr: [
      "شاهد القطعة بالمنظور المتساوي القياس (Isométrique).",
      "أضف مجسماً إضافياً أو قس الأبعاد بدقة.",
      "اختر المسقط العلوي (Vue de dessus) ثم اضغط «تحقق من التمرين».",
    ],
    starterScene: {
      version: 1,
      title: "كتلة الإسقاط المتعامد",
      unit: "mm",
      gridSizeCm: 40,
      snapCm: 0.5,
      snapEnabled: true,
      nodes: [
        {
          id: "proj-block",
          name: "Bloc principal",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 2.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 8, y: 5, z: 6 },
          color: "#7c3aed",
          material: "matte",
          cuts: [
            {
              id: "proj-hole",
              kind: "cylinder",
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              size: { x: 2, y: 6, z: 2 },
            },
          ],
        },
      ],
    },
  },
  {
    id: "ex-dimensions-volume",
    gradeId: "6-primary",
    subjectId: "math",
    lessonId: "6_t1_math_r03",
    lessonTitle: "وحدات قيس المساحة",
    trimester: "الثلاثي الأول",
    titleAr: "6. حساب الأبعاد والحجم والتحويل (mm / cm / m)",
    titleFr: "6. Calcul de dimensions et volume",
    goalAr: "عدّل أبعاد متوازي المستطيلات ليصبح حجمه الكلي أكبر أو يساوي 120 cm³ (مثلاً: 6 × 5 × 4 cm).",
    goalFr: "Ajustez les dimensions du pavé pour obtenir un volume total >= 120 cm³.",
    stepsAr: [
      "حدد الصندوق في المشهد.",
      "عدّل العرض والطول والارتفاع من لوحة الخصائص (مثلاً 6 و4 و5 cm).",
      "راقب تغيّر الحجم المحسوب آلياً ثم جرّب تغيير الوحدة بين mm وcm وm.",
    ],
    starterScene: {
      version: 1,
      title: "حساب الحجم والأبعاد",
      unit: "cm",
      gridSizeCm: 40,
      snapCm: 1,
      snapEnabled: true,
      nodes: [
        {
          id: "vol-box",
          name: "متوازي المستطيلات",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 1.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 4, y: 3, z: 4 },
          color: "#d97706",
          material: "wood",
        },
      ],
    },
  },
  {
    id: "ex-simple-house",
    gradeId: "6-primary",
    subjectId: "math",
    lessonId: "6_t2_math_r02",
    lessonTitle: "محيط شكل مركب",
    trimester: "الثلاثي الثاني",
    titleAr: "7. تصميم منزل بسيط (شكل مركب)",
    titleFr: "7. Maison simple (solides composés)",
    goalAr: "صمّم منزلاً بسيطاً يحتوي على هيكل رئيسي + سقف مائل أو مخروطي + مجسم ثالث (مدخنة أو عمود) وقم بتلوينه.",
    goalFr: "Construisez une maison avec corps, toit et au moins un élément complémentaire (porte/cheminée).",
    stepsAr: [
      "الجسم الرئيسي والسقف موجودان في المشهد كنقطة بداية.",
      "أضف مدخنة (مكعب أو أسطوانة فوق السقف) أو شجرة (أسطوانة + مخروط/كرة) بجانب المنزل.",
      "ارفع أو دوّر الأجزاء وادرس الأبعاد بالمتر (m) ثم تحقق من التمرين.",
    ],
    starterScene: {
      version: 1,
      title: "منزل هندسي بسيط",
      unit: "m",
      gridSizeCm: 600,
      snapCm: 50,
      snapEnabled: true,
      nodes: [
        {
          id: "house-body",
          name: "جدران المنزل",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 150, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 400, y: 300, z: 300 },
          color: "#e2e8f0",
          material: "matte",
          cuts: [
            {
              id: "door-cut",
              kind: "box",
              position: { x: 0, y: -50, z: 145 },
              rotation: { x: 0, y: 0, z: 0 },
              size: { x: 90, y: 200, z: 40 },
            },
          ],
        },
        {
          id: "house-roof",
          name: "السقف",
          kind: "cone",
          role: "solid",
          position: { x: 0, y: 390, z: 0 },
          rotation: { x: 0, y: 45, z: 0 },
          size: { x: 520, y: 180, z: 420 },
          color: "#dc2626",
          material: "wood",
        },
      ],
    },
  },
  {
    id: "ex-rebuild-from-drawing",
    gradeId: "1-secondary",
    subjectId: "technology",
    lessonId: "1s_t2_tech_r03",
    lessonTitle: "Dessin d'ensemble et filetages",
    trimester: "الثلاثي الثاني",
    titleAr: "8. إعادة بناء مجسم انطلاقًا من رسم تقني",
    titleFr: "8. Reconstruire un volume depuis un dessin technique",
    goalAr: "انطلاقاً من المواصفات التالية: مكعب عرض 8 cm × عمق 6 cm × ارتفاع 2 cm تعلوه أسطوانة بقطر 4 cm وارتفاع 4 cm، أعِد بناء المجسم كاملاً.",
    goalFr: "Reconstruisez la pièce : base 8×2×6 cm surmontée d'un cylindre Ø4×4 cm.",
    technicalHint: {
      front: "Base : 80 mm × 20 mm ; Cylindre centré au-dessus : Ø40 mm × H 40 mm.",
      top: "Rectangle 80 × 60 mm avec cercle Ø40 mm centré.",
      side: "Hauteur totale 60 mm (20 + 40 mm).",
    },
    stepsAr: [
      "اضبط أبعاد القاعدة الموجودة إلى العرض 8 cm والارتفاع 2 cm والعمق 6 cm.",
      "أضف أسطوانة بقطر 4 cm (X=4, Z=4) وارتفاع 4 cm وضعها في وسط القاعدة (Y=4).",
      "تحقق بالمساقط الأمامي والعلوي ثم اضغط «تحقق من التمرين».",
    ],
    starterScene: {
      version: 1,
      title: "إعادة بناء من الرسم التقني",
      unit: "cm",
      gridSizeCm: 40,
      snapCm: 1,
      snapEnabled: true,
      nodes: [
        {
          id: "rebuild-base",
          name: "القاعدة",
          kind: "box",
          role: "solid",
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          size: { x: 6, y: 2, z: 6 },
          color: "#0f766e",
          material: "metal",
        },
      ],
    },
  },
];

export function evaluateExercise(
  exerciseId: string,
  doc: Scene3DDocument,
  currentProjection: ProjectionMode
): ExerciseCheckResult {
  const solids = doc.nodes.filter((n) => n.visible !== false && !n.kind.startsWith("sketch_") && n.role === "solid");
  const metrics = computeSceneMetrics(doc);

  switch (exerciseId) {
    case "ex-simple-solids": {
      const hasBox = solids.some((n) => n.kind === "box");
      const hasCyl = solids.some((n) => n.kind === "cylinder");
      const hasCone = solids.some((n) => n.kind === "cone");
      const passed = hasBox && hasCyl && hasCone;
      return {
        passed,
        feedbackAr: passed
          ? "أحسنت! المجسمات الثلاثة (متوازي المستطيلات، الأسطوانة، والمخروط) موجودة بوضوح."
          : `ما زال ينقصك: ${[!hasBox && "مكعب", !hasCyl && "أسطوانة", !hasCone && "مخروط"].filter(Boolean).join("، ")}.`,
        feedbackFr: passed
          ? "Bravo ! Le pavé, le cylindre et le cône sont présents."
          : "Ajoutez les solides manquants (pavé, cylindre, cône).",
      };
    }
    case "ex-mechanical-part": {
      const boxes = solids.filter((n) => n.kind === "box").length;
      const cyls = solids.filter((n) => n.kind === "cylinder").length;
      const passed = boxes >= 1 && cyls >= 2;
      return {
        passed,
        feedbackAr: passed
          ? "عمل رائع! القطعة الميكانيكية تحتوي على قاعدة وأسطوانتين."
          : `أضف أسطوانة أخرى لتكوين المحور الكامل (موجود حالياً: ${boxes} قاعدة، ${cyls} أسطوانة).`,
        feedbackFr: passed
          ? "Excellent ! Base et deux cylindres assemblés."
          : `Ajoutez un second cylindre (actuel : ${boxes} base, ${cyls} cylindre).`,
      };
    }
    case "ex-holes-csg": {
      const hasCuts = solids.some((n) => (n.cuts?.length ?? 0) > 0);
      const passed = solids.length >= 1 && hasCuts;
      return {
        passed,
        feedbackAr: passed
          ? "ممتاز! تم إحداث الثقب الهندسي (CSG) بنجاح في القطعة."
          : "أضف ثقبًا متداخلاً مع القطعة ثم اضغط على زر «تطبيق الثقب/القطع (CSG)».",
        feedbackFr: passed
          ? "Parfait ! Le perçage CSG a été appliqué avec succès."
          : "Placez un cylindre de perçage puis cliquez sur Soustraction CSG.",
      };
    }
    case "ex-read-tech-drawing": {
      const passed = solids.length >= 2 && currentProjection === "front";
      return {
        passed,
        feedbackAr: passed
          ? "ممتاز! هكذا يظهر المسقط الأمامي (Vue de face) الصحيح للقطعة المتدرجة."
          : "اختر زر «المسقط الأمامي (Face)» لمعاينة الرسم التقني الأمامي ثم أعد التحقق.",
        feedbackFr: passed
          ? "Exact ! Voici la Vue de face correspondante."
          : "Passez en « Vue de face » pour valider la lecture technique.",
      };
    }
    case "ex-extract-projections": {
      const passed = solids.length >= 1 && currentProjection === "top";
      return {
        passed,
        feedbackAr: passed
          ? "أحسنت! المسقط العلوي (Vue de dessus) يبيّن الأبعاد الأفقية والثقب بدقة."
          : "انتقل إلى المسقط العلوي «علوي / Dessus» لاستخراج المسقط المطلوب.",
        feedbackFr: passed
          ? "Parfait ! La Vue de dessus révèle l'emprise et le perçage."
          : "Sélectionnez « Vue de dessus ».",
      };
    }
    case "ex-dimensions-volume": {
      const vol = metrics.totalVolumeCm3;
      const passed = vol >= 120;
      return {
        passed,
        feedbackAr: passed
          ? `رائع! الحجم الكلي للمجسم هو ${vol} cm³ (يحقق الشرط >= 120 cm³).`
          : `الحجم الحالي هو ${vol} cm³. عدّل الأبعاد (مثلاً 6 × 5 × 4 cm) ليبلغ 120 cm³ على الأقل.`,
        feedbackFr: passed
          ? `Bravo ! Volume total = ${vol} cm³ (>= 120 cm³).`
          : `Volume actuel : ${vol} cm³. Augmentez les dimensions pour atteindre >= 120 cm³.`,
      };
    }
    case "ex-simple-house": {
      const passed = solids.length >= 3;
      return {
        passed,
        feedbackAr: passed
          ? "منزل جميل! يحتوي على الهيكل والسقف والعنصر الإضافي."
          : `أضف عنصراً ثالثاً للمنزل (مثل مدخنة أو شجرة أو درج). العدد الحالي: ${solids.length}.`,
        feedbackFr: passed
          ? "Belle maquette de maison avec 3 solides ou plus !"
          : "Ajoutez au moins un 3e élément (cheminée, marche ou arbre).",
      };
    }
    case "ex-rebuild-from-drawing": {
      const hasBase = solids.some(
        (n) =>
          n.kind === "box" &&
          Math.abs(n.size.x - 8) < 0.3 &&
          Math.abs(n.size.y - 2) < 0.3 &&
          Math.abs(n.size.z - 6) < 0.3
      );
      const hasTopCyl = solids.some(
        (n) =>
          n.kind === "cylinder" &&
          Math.abs(n.size.x - 4) < 0.3 &&
          Math.abs(n.size.y - 4) < 0.3
      );
      const passed = hasBase && hasTopCyl;
      const sampleVol = computeSceneMetrics(doc).totalVolumeCm3;
      return {
        passed,
        feedbackAr: passed
          ? `إعادة بناء دقيقة 100%! الحجم المحسوب: ${sampleVol} cm³.`
          : `تحقق من القاعدة (8×2×6 cm) وإضافة الأسطوانة (قطر 4 cm × ارتفاع 4 cm).`,
        feedbackFr: passed
          ? `Reconstruction exacte ! Volume total : ${sampleVol} cm³.`
          : "Vérifiez la base (8×2×6 cm) et le cylindre (Ø4×4 cm).",
      };
    }
    default:
      return {
        passed: solids.length > 0,
        feedbackAr: "تم التحقق من المجسم.",
        feedbackFr: "Modèle vérifié.",
      };
  }
}
