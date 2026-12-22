-- BUILDEX Safe Additive Migration: Project Version History for Restore & Audit
-- Preserves all 10 existing tables, records, foreign keys, and RLS policies.

CREATE TABLE IF NOT EXISTS public.project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  label TEXT NOT NULL DEFAULT 'Saved Snapshot',
  summary TEXT NOT NULL DEFAULT '',
  config_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_versions_project_id
  ON public.project_versions(project_id, version_number DESC);

ALTER TABLE public.project_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "project_versions_select_own" ON public.project_versions;
CREATE POLICY "project_versions_select_own" ON public.project_versions
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "project_versions_insert_own" ON public.project_versions;
CREATE POLICY "project_versions_insert_own" ON public.project_versions
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "project_versions_delete_own" ON public.project_versions;
CREATE POLICY "project_versions_delete_own" ON public.project_versions
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);
