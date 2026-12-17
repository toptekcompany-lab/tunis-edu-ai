-- ============================================================================
-- Rafiqi Smart: Central Admin Control Panel Schema & Strict RLS Policies
-- ============================================================================

-- 1. جدول المدراء المخوّلين
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'super_admin',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. إعدادات الذكاء الاصطناعي وتوجيهات المعلم الذكي
CREATE TABLE IF NOT EXISTS public.ai_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  primary_provider TEXT NOT NULL DEFAULT 'gemini' CHECK (primary_provider IN ('gemini', 'openai')),
  fallback_enabled BOOLEAN NOT NULL DEFAULT true,
  auto_select_by_difficulty BOOLEAN NOT NULL DEFAULT true,
  gemini_model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
  openai_model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
  approved_gemini_models JSONB NOT NULL DEFAULT '["gemini-3.5-flash-lite","gemini-2.5-flash","gemini-flash-latest","gemini-flash-lite-latest","gemini-2.5-pro"]'::jsonb,
  approved_openai_models JSONB NOT NULL DEFAULT '["gpt-4o-mini","gpt-4o","gpt-4.1-mini","gpt-4.1"]'::jsonb,
  daily_token_limit INTEGER NOT NULL DEFAULT 500000,
  monthly_token_limit INTEGER NOT NULL DEFAULT 10000000,
  daily_request_limit INTEGER NOT NULL DEFAULT 3000,
  monthly_budget_usd NUMERIC(10, 2) NOT NULL DEFAULT 50.00,
  simplification_style TEXT NOT NULL DEFAULT 'balanced' CHECK (simplification_style IN ('very_simple', 'balanced', 'exam_focused')),
  teaching_language_policy TEXT NOT NULL DEFAULT 'official_per_grade' CHECK (teaching_language_policy IN ('official_per_grade', 'arabic_with_french_terms', 'bilingual')),
  custom_tutor_instructions TEXT NOT NULL DEFAULT '',
  refusal_message TEXT NOT NULL DEFAULT 'أنا رفيقي الذكي، هنا باش نعاونك في قرايتك ونبسّطلك الدروس حسب البرنامج التونسي. اختار المادة واسألني على الدرس اللي تحب تفهمه 😊',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

-- 3. تاريخ تعديلات System Prompt واسترجاع النسخ السابقة
CREATE TABLE IF NOT EXISTS public.system_prompt_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_number INTEGER NOT NULL,
  simplification_style TEXT NOT NULL,
  teaching_language_policy TEXT NOT NULL,
  custom_tutor_instructions TEXT NOT NULL DEFAULT '',
  refusal_message TEXT NOT NULL,
  change_note TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. الإعدادات التربوية (المستويات من 1 ابتدائي إلى البكالوريا، الشعب، المواد)
CREATE TABLE IF NOT EXISTS public.educational_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  levels JSONB NOT NULL DEFAULT '[]'::jsonb,
  branches JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_subjects JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

-- 5. نسخ المناهج وإدارة الحالات (مسودة، قيد المراجعة، معتمد، مؤرشف)
CREATE TABLE IF NOT EXISTS public.curriculum_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level_id TEXT NOT NULL,
  version_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'archived')),
  is_active BOOLEAN NOT NULL DEFAULT false,
  payload JSONB NOT NULL,
  lesson_count INTEGER NOT NULL DEFAULT 0,
  change_note TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. إعدادات الأسعار والرسائل المجانية
CREATE TABLE IF NOT EXISTS public.subscription_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  monthly_price_dt NUMERIC(10, 2) NOT NULL DEFAULT 25.00,
  trimester_price_dt NUMERIC(10, 2) NOT NULL DEFAULT 60.00,
  free_messages_limit INTEGER NOT NULL DEFAULT 3,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

-- 7. سجل استهلاك المحركات (بدون أي بيانات شخصية للتلاميذ - No PII)
CREATE TABLE IF NOT EXISTS public.usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_hash TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  grade_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  guard_status TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd NUMERIC(12, 6) NOT NULL DEFAULT 0,
  success BOOLEAN NOT NULL DEFAULT true,
  error_code TEXT,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. سجل تدقيق العمليات الإدارية الحساسة
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id TEXT,
  admin_email TEXT,
  action TEXT NOT NULL,
  target_section TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ضمان وجود عمود هاتف الولي في جدول مفاتيح التفعيل
ALTER TABLE public.activation_keys
  ADD COLUMN IF NOT EXISTS parent_phone TEXT;

-- إدراج السجلات الافتراضية الأولية
INSERT INTO public.ai_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.educational_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.subscription_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

-- دالة التحقق من صفة المدير (تعمل مع RLS دون كشف جدول admin_users)
CREATE OR REPLACE FUNCTION public.is_rafiqi_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.is_active = true
      AND (
        au.user_id = auth.uid()
        OR lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

-- دالة آمنة لإرجاع الإعدادات العامة غير الحساسة للمنصة دون كشف الجداول الإدارية
CREATE OR REPLACE FUNCTION public.get_public_platform_config()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'subscription', (
      SELECT jsonb_build_object(
        'monthly_price_dt', ss.monthly_price_dt,
        'trimester_price_dt', ss.trimester_price_dt,
        'free_messages_limit', ss.free_messages_limit
      )
      FROM public.subscription_settings ss
      WHERE ss.id = 'default'
      LIMIT 1
    ),
    'educational', (
      SELECT jsonb_build_object(
        'levels', es.levels,
        'branches', es.branches,
        'hidden_subjects', es.hidden_subjects
      )
      FROM public.educational_settings es
      WHERE es.id = 'default'
      LIMIT 1
    ),
    'active_curricula', (
      SELECT coalesce(
        jsonb_agg(
          jsonb_build_object(
            'level_id', cv.level_id,
            'version_label', cv.version_label,
            'payload', cv.payload
          )
        ),
        '[]'::jsonb
      )
      FROM public.curriculum_versions cv
      WHERE cv.status = 'approved' AND cv.is_active = true
    )
  );
$$;

-- دالة آمنة لتسجيل استهلاك Tokens بدون معلومات شخصية من مسار المحادثة
CREATE OR REPLACE FUNCTION public.log_ai_usage_safe(
  p_session_hash TEXT,
  p_provider TEXT,
  p_model TEXT,
  p_grade_id TEXT,
  p_subject_id TEXT,
  p_guard_status TEXT,
  p_prompt_tokens INTEGER,
  p_completion_tokens INTEGER,
  p_total_tokens INTEGER,
  p_estimated_cost_usd NUMERIC,
  p_success BOOLEAN,
  p_error_code TEXT,
  p_latency_ms INTEGER
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.usage_logs (
    session_hash, provider, model, grade_id, subject_id, guard_status,
    prompt_tokens, completion_tokens, total_tokens, estimated_cost_usd,
    success, error_code, latency_ms
  ) VALUES (
    coalesce(p_session_hash, 'anon'),
    p_provider, p_model, p_grade_id, p_subject_id, p_guard_status,
    coalesce(p_prompt_tokens, 0),
    coalesce(p_completion_tokens, 0),
    coalesce(p_total_tokens, 0),
    coalesce(p_estimated_cost_usd, 0),
    coalesce(p_success, true),
    p_error_code,
    coalesce(p_latency_ms, 0)
  );
$$;

-- دالة آمنة لإرجاع مجاميع الاستهلاك اليومي والشهري لفرض الحدود دون كشف الصفوف الفردية
CREATE OR REPLACE FUNCTION public.get_usage_quota_totals()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'daily_tokens', coalesce((
      SELECT sum(total_tokens) FROM public.usage_logs
      WHERE created_at >= date_trunc('day', now())
    ), 0),
    'daily_requests', coalesce((
      SELECT count(*) FROM public.usage_logs
      WHERE created_at >= date_trunc('day', now())
    ), 0),
    'monthly_tokens', coalesce((
      SELECT sum(total_tokens) FROM public.usage_logs
      WHERE created_at >= date_trunc('month', now())
    ), 0),
    'monthly_cost_usd', coalesce((
      SELECT sum(estimated_cost_usd) FROM public.usage_logs
      WHERE created_at >= date_trunc('month', now())
    ), 0)
  );
$$;

-- تفعيل Row Level Security على جميع الجداول الإدارية والحساسة
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_prompt_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educational_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- سياسات وصول صارمة: المدراء المخوّلون فقط (منع التلاميذ والزوار تماماً)
DROP POLICY IF EXISTS admin_only_admin_users ON public.admin_users;
CREATE POLICY admin_only_admin_users ON public.admin_users
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_ai_settings ON public.ai_settings;
CREATE POLICY admin_only_ai_settings ON public.ai_settings
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_prompt_versions ON public.system_prompt_versions;
CREATE POLICY admin_only_prompt_versions ON public.system_prompt_versions
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_educational_settings ON public.educational_settings;
CREATE POLICY admin_only_educational_settings ON public.educational_settings
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_curriculum_versions ON public.curriculum_versions;
CREATE POLICY admin_only_curriculum_versions ON public.curriculum_versions
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_subscription_settings ON public.subscription_settings;
CREATE POLICY admin_only_subscription_settings ON public.subscription_settings
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_usage_logs ON public.usage_logs;
CREATE POLICY admin_only_usage_logs ON public.usage_logs
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

DROP POLICY IF EXISTS admin_only_audit_logs ON public.admin_audit_logs;
CREATE POLICY admin_only_audit_logs ON public.admin_audit_logs
  FOR ALL TO authenticated
  USING (public.is_rafiqi_admin())
  WITH CHECK (public.is_rafiqi_admin());

-- صلاحيات الوصول على مستوى الجداول والدوال
REVOKE ALL ON TABLE
  public.admin_users,
  public.ai_settings,
  public.system_prompt_versions,
  public.educational_settings,
  public.curriculum_versions,
  public.subscription_settings,
  public.usage_logs,
  public.admin_audit_logs
FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.admin_users,
  public.ai_settings,
  public.system_prompt_versions,
  public.educational_settings,
  public.curriculum_versions,
  public.subscription_settings,
  public.usage_logs,
  public.admin_audit_logs
TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_public_platform_config() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_ai_usage_safe(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, NUMERIC, BOOLEAN, TEXT, INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_usage_quota_totals() TO anon, authenticated;
REVOKE ALL ON FUNCTION public.is_rafiqi_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_rafiqi_admin() TO authenticated;

-- ============================================================================
-- ملاحظة تفعيل أول مدير:
-- أضف بريدك الإلكتروني بعد تسجيل المستخدم في Supabase Auth:
-- INSERT INTO public.admin_users (email, display_name, role)
-- VALUES ('admin@example.com', 'مدير المنصة', 'super_admin')
-- ON CONFLICT (email) DO NOTHING;
-- ============================================================================
