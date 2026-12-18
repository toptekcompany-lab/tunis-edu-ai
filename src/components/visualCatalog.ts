export const photos = {
  onion: { title: "خلايا بشرة البصل بالمجهر", subject: "علوم الحياة", description: "تظهر الجدران الخلوية بوضوح؛ النوى غير ظاهرة في هذه اللقطة.", author: "SaraKasa", file: "Onion_epidermis.jpg", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/" },
  breadboard: { title: "دارة على لوحة تجارب", subject: "الفيزياء", description: "مثال حقيقي لمكونات إلكترونية مثبتة على لوحة تجارب دون لحام.", author: "SAHAYA RAJAN S", file: "Breadboard_with_circuit.jpg", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
  glassware: { title: "الأواني الزجاجية المخبرية", subject: "الكيمياء", description: "أشكال مختلفة من الكؤوس والقوارير المستخدمة في المختبر.", author: "Diane A. Reid / NCI", file: "Flasks_and_beakers.jpg", license: "Public domain", licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/" },
  motherboard: { title: "اللوحة الأم للحاسوب", subject: "الإعلامية", description: "صورة حقيقية للوحة الأم ومكوناتها الإلكترونية.", author: "Kurt Kaiser", file: "Computer_motherboard.jpg", license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" },
  gears: { title: "آلية المسننات", subject: "التكنولوجيا", description: "مثال لآلية نقل الحركة بواسطة المسننات.", author: "Bteam75", file: "Simple_Gear.jpg", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
  earth: { title: "الأرض من الفضاء", subject: "الجغرافيا", description: "صورتان مركبتان من أرصاد الأقمار الصناعية؛ ليستا خريطة للحدود السياسية.", author: "NASA / Reto Stöckli / Robert Simmon / Apoc2400", file: "BlueMarble-2001-2002.jpg", license: "Public domain (NASA, US)", licenseUrl: "https://www.nasa.gov/nasa-brand-center/images-and-media/" },
} as const;

export const simulations = {
  "plant-cell": { title: "الخلية النباتية", subject: "علوم الحياة", description: "اختر جزءًا من الخلية لتتعرف إلى وظيفته." },
  "circuit": { title: "دارة كهربائية بسيطة", subject: "الفيزياء", description: "افتح القاطع وأغلقه ولاحظ المصباح." },
  "molecule": { title: "نماذج جزيئات", subject: "الكيمياء", description: "اختر الجزيء وقارن عدد الذرات وترتيبها." },
  "algorithm": { title: "خوارزمية جمع عددين", subject: "الإعلامية", description: "غيّر المدخلات وتتبع مراحل معالجة البيانات." },
  "gear-pair": { title: "نقل الحركة بالمسننات", subject: "التكنولوجيا", description: "دوّر المسنن القائد وراقب اتجاه وسرعة دوران المسنن المنقاد." },
  "water-cycle": { title: "دورة الماء", subject: "الجغرافيا والإيقاظ العلمي", description: "تتبع التبخر والتكاثف والهطول والجريان." },
} as const;

export type PhotoId = keyof typeof photos;
export type SimulationId = keyof typeof simulations;
export interface VisualCommand { visual: PhotoId | SimulationId; }

const visualAliases: Record<string, keyof typeof simulations> = {
  "simple-circuit": "circuit", "electric-circuit": "circuit", "electrical-circuit": "circuit",
  "simple-electric-circuit": "circuit", "simple-electrical-circuit": "circuit",
  "circuit-simple": "circuit", "circuit-electrique": "circuit", "basic-circuit": "circuit",
  "circuit-simulation": "circuit", "electric-circuit-simulation": "circuit",
  "cell-plant": "plant-cell", "plant-cell-diagram": "plant-cell",
  "molecules": "molecule", "molecular-model": "molecule",
  "addition-algorithm": "algorithm", "gears-simulation": "gear-pair",
  "water-cycle-diagram": "water-cycle",
};

export function parseVisualCommand(raw: string): VisualCommand | null {
  if (raw.length > 300) return null;
  try {
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object" || Array.isArray(obj) || Object.keys(obj).length !== 1 || typeof obj.visual !== "string") return null;
    const normalized = obj.visual.trim().toLowerCase().replace(/[ _]+/g, "-");
    const id = Object.hasOwn(visualAliases, normalized) ? visualAliases[normalized] : normalized;
    if (!Object.hasOwn(photos, id) && !Object.hasOwn(simulations, id)) return null;
    return { visual: id as VisualCommand["visual"] };
  } catch { return null; }
}

/** Use an existing accurate diagram only when the response explicitly describes its simple circuit. */
export function simpleCircuitFallback(prose: string): string | null {
  const normalized = prose.replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا");
  if (/(?:دار[ةه]|دائر[ةه])\s+(?:ال)?كهربائي[ةه]/.test(normalized)
    && /بسيط|منخفض[ةه] التوتر/.test(normalized)
    && /قاطع|مفتاح/.test(normalized) && /مولد|بطاري[ةه]/.test(normalized)
    && /مصباح|مستقبل/.test(normalized)
    && !/تواز|تفرع|مصباحين|مقاوم[ةه]|محرك|ثنائي|متناوب/.test(normalized)) {
    return '{"visual":"circuit"}';
  }
  return null;
}

/** Recognize the reserved visual envelope, even when the ID is unknown. */
export function isVisualEnvelope(raw: string): boolean {
  if (raw.length > 1000) return false;
  try {
    const obj = JSON.parse(raw);
    return !!obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).length === 1 && Object.hasOwn(obj, "visual");
  } catch { return false; }
}

export const visualPrompt = `13. المكتبة المرئية التفاعلية (جميع المستويات):
- أدرج صورة حقيقية أو محاكاة من المكتبة فقط إذا تطابقت مع الدرس أو طلب التلميذ ذلك. اختر صورة أو رسمًا واحدًا أو اثنين عند الحاجة وفسّر ارتباطهما بالدرس. لا تختر صورة غير ملائمة.
- الصيغة الحصرية: ثلاثة أسطر: \`\`\`visual ثم {"visual":"plant-cell"} ثم \`\`\`. لا تضف أي حقول أو روابط أو أكواد داخل JSON. استعمل المعرّفات الحرفية التالية فقط ولا تخترع أي معرّف. للدارة الكهربائية البسيطة (في الفيزياء والتربية التكنولوجية) استعمل دائمًا {"visual":"circuit"} داخل كتلة visual، وليس SVG أو أي اسم آخر.
- الصور الحقيقية: ${Object.entries(photos).map(([id, p]) => id + " (" + p.title + ")").join("، ")}.
- المحاكاة التفاعلية: ${Object.entries(simulations).map(([id, p]) => id + " (" + p.title + ")").join("، ")}.
- نماذج المحاكاة تعليمية مبسطة وليست رسوماً بمقياس حقيقي. لا تدّعِ وجود صور أخرى في المكتبة. عند عدم توفر عنصر مطابق استخدم شرحاً أو رسماً SVG آمناً وفق القواعد السابقة. بالنسبة للخرائط استخدم map وفق القاعدة 12. لا تولد روابط صور خارجية. اكتب الشرح خارج الكتلة المرئية.`;
