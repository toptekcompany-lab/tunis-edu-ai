-- منح الدور authenticated و service_role صلاحية إدارة مفاتيح التفعيل من لوحة الإدارة (/api/admin/overview و /api/admin/subscriptions)
GRANT SELECT, INSERT, UPDATE ON TABLE public.activation_keys TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
