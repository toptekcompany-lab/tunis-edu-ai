# تقرير التدقيق الشامل واختبارات الارتداد — Rafiqi Smart

**المشروع:** Rafiqi Smart — by TopTek Company  
**الفرع المفحوص:** `main` (`5c4987d`)  
**فرع الإصلاح والتحقق:** `fix/full-project-audit`  
**تاريخ التدقيق:** 2026-12-18

---

## 1. المشاكل المكتشفة وتصنيفها (`Critical / High / Medium / Low`)

| التصنيف | المشكلة | السبب الجذري | الملفات المعنية |
|---|---|---|---|
| **Critical** | إمكانية تجاوز فلتر النطاق التربوي والدفع عبر تمرير `isAutoStart: true` مع رسالة مخصصة | كان `classifyEducationalInput` يعتمد `isAutoStart && lessonData` فقط دون التأكد من خلوّ `message` و`image`، وكان `/api/chat` يعفي الطلب كاملاً من فحص الاشتراك عند `isAutoStart: true`. | `src/lib/educationalGuard.ts`<br>`src/app/api/chat/route.ts` |
| **Critical** | قبول كوكي `rafiqi_sub` مزوّر أو لمفتاح محذوف عند استعلام `/api/chat` | في `checkServerActivation` كان السطر `if (error || !data) return hasVerifiedCookie;` يعيد `true` عند عدم العثور على المفتاح في Supabase. | `src/app/api/chat/route.ts` |
| **High** | تعذّر قراءة إعدادات الذكاء الاصطناعي الحية (`ai_settings`) لطلبات التلاميذ في غياب `SUPABASE_SERVICE_ROLE_KEY` | سياسات RLS على `ai_settings` محصورة بدور `authenticated` الإداري، وعند غياب `SUPABASE_SERVICE_ROLE_KEY` في بيئة Vercel يعتمد `/api/chat` على `anon key` فيفشل الاستعلام بصمت ويعود إلى `DEFAULT_AI_SETTINGS`. | `src/lib/adminConfigStore.ts`<br>`supabase/migrations/20261217_admin_control_center.sql` |
| **High** | تعارض زر «🎨 اشرح لي بالرسم» مع المكتبة التفاعلية والخرائط | كان نص الأمر في `getExamQuickActions` يفرض توليد `SVG` صراحةً حتى عند وجود محاكاة جاهزة (`circuit`، `plant-cell`...) أو خريطة (`map`). | `src/lib/tutorQuickActions.ts` |
| **High** | فشل عرض القسمة العمودية (`\cline`) ومحاذاة الفاصلة العشرية (`@{,}`) في KaTeX، وانعكاس العمليات الرقمية الصرفة في RTL | `repairKatexExpression` لم يكن يعالج `\cline{...}` ولا `@{,}`/ `@{.}`، و`detectTextDirection` كان يعيد `rtl` للنصوص الرقمية الصرفة مثل `12 - 5 = 7`، كما كانت `normalizeLatexDelimiters` تتطلب بداية سطر لـ `$$...$$`. | `src/components/MathText.tsx` |
| **High** | تعرّف خاطئ على «الدارة الكهربائية البسيطة» عند وجود `الـ` التعريف (`الدارة الكهربائية`) وتسرب كود `<svg>` الخام عند تلف السياج | التعبير النظامي في `simpleCircuitFallback` كان يفتقر إلى `(?:ال)?` قبل `كهربائي[ةه]`، ومكوّن `code` في `MathText.tsx` كان يسقط إلى `<pre>` إذا فشل تطهير `language-svg`. | `src/components/visualCatalog.ts`<br>`src/components/MathText.tsx` |
| **Medium** | انزياح أفقي على الهواتف (`390px`) في شريط `Navbar` (وصل إلى `80px` في `/pricing`) | عدم التفاف أزرار الرأس (`العودة للدروس` + `الأسعار` + `تفعيل الاشتراك` + النجوم) في صف ضيّق على شاشة `390px`. | `src/components/Navbar.tsx` |
| **Medium** | غياب مهلة زمنية (`Timeout`) في محركات AI وواجهات المحادثة، وتكسر `SpeechRecognition.start()` في متصفحات WebView المقيّدة | عدم تمرير `AbortSignal.timeout` في `aiEngine.ts` و`fetch` في `TutorChat`/`LessonTutorWidget`، واستدعاء `recognition.start()` دون `try/catch`، وافتراض `res.json()` نجاح الاستجابة عند أخطاء الشبكة/HTML. | `src/lib/aiEngine.ts`<br>`src/components/TutorChat.tsx`<br>`src/components/LessonTutorWidget.tsx` |
| **Medium** | نصوص ثابتة لحد الـ `3` رسائل والأسعار `(25 د أو 60 د)` داخل النوافذ وتعليمات الدفع | قيم نصية مكتوبة يدوياً لا تتغيّر عند تحديثها من لوحة الإدارة. | `src/components/ActivationModal.tsx`<br>`src/app/pricing/page.tsx` |
| **Medium** | ضعف التباين في أزرار `VisualCard` عند تفعيل الوضع الليلي على نظام التشغيل (`prefers-color-scheme: dark`) | احتواء `VisualCard.tsx` على أصناف `dark:` جزئية وسط تصميم موحّد فاتح لبقية المنصة مما يجعل أزرار `teal-200` باهتة على الخلفية الفاتحة أو متنافرة مع بقية الواجهة. | `src/components/VisualCard.tsx` |
| **Low** | حساسية حالة الأحرف عند إدخال مفتاح التفعيل، وصمت أخطاء `activation_keys` في `/api/admin/overview`، وعدم وجود `eslint` في المشروع | `.eq("key_code", rawKey)` لا يطابق الحروف الصغيرة، و`overview/route.ts` لا يُرجع `keysRes.error`، وسكربت `lint` يشير إلى `eslint` غير المثبت في `devDependencies`. | `src/app/api/verify-key/route.ts`<br>`src/app/api/admin/overview/route.ts`<br>`package.json` |
| **Low** | حلقة بحث غير ضرورية عبر 403 دروس عند استدعاء `findLessonWithOverrides` بمعرّف درس فارغ | عدم الخروج المبكر عند `!lessonId.trim()`. | `src/data/curriculum.ts` |

---

## 2. الإصلاحات المنجزة على فرع `fix/full-project-audit`

1. **إغلاق ثغرتي التجاوز الأمني (`src/lib/educationalGuard.ts`, `src/app/api/chat/route.ts`)**:
   - تقييد مسار `verified_lesson_autostart` وإعفاء الرصيد في `/api/chat` بالحالة الصرفة فقط (`isAutoStart && !trimmedMessage && !imageBase64 && resolvedLessonData`).
   - تعديل `checkServerActivation` ليرفض الطلبات فوراً (`false`) عند عدم وجود سجل مطابق في Supabase أو حدوث خطأ قاعدة بيانات.
2. **إصلاح KaTeX والعمليات العمودية واتجاه الأرقام وSVG (`src/components/MathText.tsx`)**:
   - توسيع `repairKatexExpression` لإصلاح `@{,}` و`@{.}` و`\cline{...}` مع الحفاظ التام على الأرقام والعلامات.
   - توسيع `normalizeLatexDelimiters` لمعالجة `$$...$$` حتى عند ورودها داخل السطر خارج الكتل البرمجية.
   - تحسين `detectTextDirection` لإعطاء `ltr` للتعابير الرقمية الصرفة التي لا تحوي حروفاً عربية.
   - تقوية `sanitizeSvgMarkup` لحظر `<style>@import` و`<use>` والروابط الخارجية `http(s)://` و`vbscript:` و`data:text/html`، ومنع تسرب أكواد `<svg>` غير الصالحة داخل `<pre><code>`.
3. **توحيد توجيه المكتبة المرئية (`src/lib/tutorQuickActions.ts`, `src/components/visualCatalog.ts`, `src/components/VisualCard.tsx`)**:
   - تحديث زر «🎨 اشرح لي بالرسم» لإعطاء الأولوية للمكتبة التفاعلية (`visual`) والخرائط (`map`) قبل `SVG`.
   - إصلاح مطابقة «الدارة الكهربائية» في `simpleCircuitFallback` بدعم `(?:ال)?كهربائي[ةه]`.
   - توحيد تباين `VisualCard.tsx` لضمان وضوح الأزرار والبطاقات في وضعي النظام النهاري والليلي.
4. **تحسين الاستقرار وتوافق الأجهزة والـ UX (`src/components/Navbar.tsx`, `TutorChat.tsx`, `LessonTutorWidget.tsx`, `aiEngine.ts`, `ActivationModal.tsx`, `pricing/page.tsx`, `verify-key/route.ts`, `admin/overview/route.ts`, `admin/subscriptions/route.ts`, `curriculum.ts`)**:
   - إصلاح التمرير الأفقي في `Navbar.tsx` عبر التفاف مرن وتحجيم مناسب على الهواتف (`390px`).
   - إضافة مهلة `30s` في `aiEngine.ts` (لـ Gemini وOpenAI) مع تسجيل أخطاء المحرك الاحتياطي، ومهلة `35s` مع معالجة آمنة للاستجابات غير JSON في واجهتي المحادثة، وحماية `recognition.start()` بـ `try/catch`.
   - ربط نصوص `ActivationModal` وخطوات الدفع في `/pricing` بالقيم الديناميكية، ودعم المطابقة الآمنة لمفاتيح التفعيل الكبيرة/الصغيرة دون `ilike`، وإظهار `activationKeysError` في نظرة الإدارة العامة، وإضافة اختبارات آلية في `tests/unit.test.mjs` و`tests/integration.test.mjs`.

---

## 3. نتائج الاختبارات الفعلية المنفذة

| الاختبار | الأمر / النطاق | النتيجة الفعلية |
|---|---|---|
| فحص الأنواع | `npx tsc --noEmit` | **ناجح** (`TSC_EXIT=0`) |
| فحص `ESLint` | `npm run lint` | **غير متوفر في البيئة** (`eslint` غير مثبت في `devDependencies`, Exit 1) |
| بناء الإنتاج | `npm run build` | **ناجح** (`BUILD_EXIT=0`، شمل جميع المسارات العشرة والـ APIs) |
| فحص الثغرات | `npm audit --omit=dev` | **6 تنبيهات غير حرجة في التبعيات العابرة**: `0` Critical، `1` High (`postcss <=8.5.22` ضمن `next@15.5.29`)، `1` Moderate (`next`)، `4` Low (`katex`, `remark-math`, `rehype-katex`, `micromark-extension-math`) — تتطلب ترقية Major (`next 16` / `katex 0.19`). |
| اختبارات الوحدة والارتداد | `npm run test:unit` | **9/9 ناجحة** (`UNIT_EXIT=0`): الحماية التربوية، ثغرة `isAutoStart`، سلامة الأطفال، KaTeX والعمليات العمودية، تطهير SVG، المكتبة المرئية والصور الـ 6، الخرائط، 403 درساً و validator المناهج، والهواتف وحد الطلبات. |
| اختبارات التكامل والأمان وSSR | `npm run test:integration` (على `next start`) | **5/5 ناجحة** (`INT_EXIT=0`): رفض جميع مسارات `/api/admin/**` بـ `401`، عمل `/api/public-config` دون تسريب، رفض الكوكي المزوّر `rafiqi_sub` بـ `402`، حجب `isAutoStart` الخبيث، فحص `/api/verify-key`، وعمل 8 مسارات SSR بـ `200` و`dir="rtl"`. |
| اختبارات المتصفح والاستجابة | متصفح حقيقي (`390x844` هاتف و`1280x800` حاسوب) | **ناجح بدون أخطاء Console أو Overflow**: تأكيد اختفاء انزياح `80px` في `/pricing`، عمل `/visual-library` (تحميل الصور الـ 6 بـ `200 OK` وتفاعل المحاكاة الـ 6 بما فيها إغلاق القاطع وإضاءة المصباح `#fde047`، الخلية، الجزيئات، الخوارزمية، المسننات، ودورة الماء)، `/admin`، و`/tutor`. |

---

## 4. الوظائف التي لم يمكن اختبارها والمخاطر المتبقية

### لم يتم اختباره في هذا الفحص:
- الجلسة الحية المصادَق عليها بعد التعديلات داخل تبويبات `/admin` (يتطلب رمز **2FA TOTP** حيّ من هاتف المدير).
- الاتصال الفعلي بالمحرك الاحتياطي **OpenAI** (لعدم ضبط `OPENAI_API_KEY` حالياً).
- التشغيل الفعلي على أجهزة iOS Safari وAndroid الحقيقية ومتصفح Facebook/Messenger المدمج (تم التحقق عبر محاكاة العرض `390x844` ومراجعة الكود الوقائية فقط).
- اختبار تفعيل حقيقي لمفتاح مدفوع يكتب في جدول الإنتاج `activation_keys` (تجنباً لتعديل بيانات المشتركين).

### المخاطر المتبقية:
1. **`SUPABASE_SERVICE_ROLE_KEY` غير مضبوط على Vercel حالياً**: مما يجعل `/api/chat` يقرأ القيم الافتراضية بدلاً من تعديلات `ai_settings` المحفوظة في Supabase، ويحول دون تفعيل RLS على `activation_keys` (التي لا تزال مكشوفة لـ `anon key`).
2. **حدّ المعدل (`rateLimiter.ts`) في الذاكرة المحلية (`Map`)**: يُعاد ضبطه عند إعادة تشغيل أو تعدد حاويات Vercel Serverless.
3. **ثغرات التبعيات (`postcss` / `next 15` / `katex`)**: تستلزم تخطيط ترقية متدرجة إلى `Next 16` و`KaTeX 0.19` في دورة صيانة منفصلة.

---

## 5. مقارنة قبل الإصلاح وبعده

| الجانب | قبل التدقيق (`main @ 5c4987d`) | بعد الإصلاح (`fix/full-project-audit`) |
|---|---|---|
| تجاوز الدفع والفلتر عبر `isAutoStart` | ممكن عند إرفاق نص غير تربوي | **مغلق تماماً** (الفصل الصارم لـ `isPureAutoStart`) |
| كوكي `rafiqi_sub` المزوّر / المحذوف | يعيد `true` عند غياب السجل من DB | **مغلق تماماً** (رفض صريح `402`) |
| القسمة العمودية `\cline` و`@{,}` في KaTeX | تعطي رسالة تعذّر عرض المعادلة | **تُعرض بنجاح** عبر `repairKatexExpression` |
| زر «اشرح لي بالرسم» و«الدارة الكهربائية» | يطلب SVG دائماً ويفشل مطابقة «الدارة الكهربائية» | **يعطي الأولوية للمكتبة المرئية** ويطابق «الدارة» و«دارة» |
| الهاتف (`390x844`) في `/pricing` و`/` | انزياح أفقي `80px` وقص زر التفعيل | **تجاوب كامل `0px` overflow** |
| التغطية الآلية للاختبارات | 0 ملفات اختبار آلية | **14 اختباراً آلياً** (`9` وحدة + `5` تكامل/أمان/SSR) |

---

## 6. توصيات التحسين وخطة الاسترجاع (Rollback Plan)

### التوصيات ذات الأولوية:
1. إضافة `SUPABASE_SERVICE_ROLE_KEY` في **Vercel Environment Variables** ثم تفعيل سياسة RLS على `public.activation_keys` (`ALTER TABLE public.activation_keys ENABLE ROW LEVEL SECURITY;`).
2. تثبيت `eslint` و`eslint-config-next` في `devDependencies` لتفعيل `npm run lint` في CI.
3. نقل `rateLimiter.ts` إلى مخزن مشترك (مثل Upstash Redis أو جدول/RPC سريع في Supabase) لضمان الصمود عبر كل Serverless Instances.

### خطة Rollback في حال ظهور مشكلة بعد النشر مستقبلاً:
1. **عبر Vercel Dashboard**: إعادة الترقية الفورية (Instant Rollback) إلى النشر المستقر السابق على `main` (`dpl_J2dZEPABYDoiJ3fhzeivmiEQLKwE` أو `5c4987d`).
2. **عبر Git**:
   ```bash
   git checkout main
   git revert -m 1 <MERGE_COMMIT_SHA>
   git push origin main
   ```
3. هذا الإصلاح لم يُجرِ أي تعديلات هدامة على قاعدة بيانات Supabase، مما يجعل التراجع عن الشيفرة فورياً وآمناً بالكامل.
