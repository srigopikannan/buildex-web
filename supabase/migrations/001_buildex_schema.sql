-- BUILDEX Relational Supabase Schema, Row Level Security (RLS), and Storage Policies
-- Run via Supabase SQL Editor or `supabase db push`

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END,
    avatar_url = CASE WHEN public.profiles.avatar_url = '' THEN EXCLUDED.avatar_url ELSE public.profiles.avatar_url END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. PROJECTS
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_name TEXT NOT NULL,
  website_description TEXT NOT NULL DEFAULT '',
  website_category TEXT NOT NULL DEFAULT 'Custom',
  status TEXT NOT NULL DEFAULT 'draft',
  source_type TEXT NOT NULL DEFAULT 'description',
  source_input TEXT NOT NULL DEFAULT '',
  tech_stack TEXT NOT NULL DEFAULT 'React, TypeScript, Tailwind CSS',
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. WEBSITE_PAGES
CREATE TABLE IF NOT EXISTS public.website_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  page_name TEXT NOT NULL,
  page_slug TEXT NOT NULL,
  page_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, page_slug)
);

-- 4. WEBSITE_FEATURES
CREATE TABLE IF NOT EXISTS public.website_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  feature_name TEXT NOT NULL,
  feature_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, feature_name)
);

-- 5. DESIGN_CONFIGURATIONS
CREATE TABLE IF NOT EXISTS public.design_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  typography_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  colour_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  design_system TEXT NOT NULL DEFAULT 'Modern Minimal',
  spacing_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  component_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. UX_CONFIGURATIONS
CREATE TABLE IF NOT EXISTS public.ux_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  ux_layout JSONB NOT NULL DEFAULT '{}'::jsonb,
  component_structure JSONB NOT NULL DEFAULT '[]'::jsonb,
  navigation_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  interaction_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  responsive_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ANIMATION_CONFIGURATIONS
CREATE TABLE IF NOT EXISTS public.animation_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  animation_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. SEO_CONFIGURATIONS
CREATE TABLE IF NOT EXISTS public.seo_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID UNIQUE NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  seo_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. GENERATED_PROMPTS
CREATE TABLE IF NOT EXISTS public.generated_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  generated_prompt TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. DESIGN_SYSTEM_EXPORTS
CREATE TABLE IF NOT EXISTS public.design_system_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  export_name TEXT NOT NULL,
  export_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON public.projects(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_website_pages_project_id ON public.website_pages(project_id);
CREATE INDEX IF NOT EXISTS idx_website_features_project_id ON public.website_features(project_id);
CREATE INDEX IF NOT EXISTS idx_generated_prompts_project_id ON public.generated_prompts(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_design_system_exports_project_id ON public.design_system_exports(project_id, created_at DESC);

-- Triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_website_pages_updated_at ON public.website_pages;
CREATE TRIGGER trg_website_pages_updated_at BEFORE UPDATE ON public.website_pages FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_website_features_updated_at ON public.website_features;
CREATE TRIGGER trg_website_features_updated_at BEFORE UPDATE ON public.website_features FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_design_configurations_updated_at ON public.design_configurations;
CREATE TRIGGER trg_design_configurations_updated_at BEFORE UPDATE ON public.design_configurations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_ux_configurations_updated_at ON public.ux_configurations;
CREATE TRIGGER trg_ux_configurations_updated_at BEFORE UPDATE ON public.ux_configurations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_animation_configurations_updated_at ON public.animation_configurations;
CREATE TRIGGER trg_animation_configurations_updated_at BEFORE UPDATE ON public.animation_configurations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_seo_configurations_updated_at ON public.seo_configurations;
CREATE TRIGGER trg_seo_configurations_updated_at BEFORE UPDATE ON public.seo_configurations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS trg_generated_prompts_updated_at ON public.generated_prompts;
CREATE TRIGGER trg_generated_prompts_updated_at BEFORE UPDATE ON public.generated_prompts FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ux_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.animation_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_system_exports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "projects_select_own" ON public.projects;
CREATE POLICY "projects_select_own" ON public.projects FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "projects_insert_own" ON public.projects;
CREATE POLICY "projects_insert_own" ON public.projects FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "projects_update_own" ON public.projects;
CREATE POLICY "projects_update_own" ON public.projects FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "projects_delete_own" ON public.projects;
CREATE POLICY "projects_delete_own" ON public.projects FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "website_pages_all_own" ON public.website_pages;
CREATE POLICY "website_pages_all_own" ON public.website_pages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "website_features_all_own" ON public.website_features;
CREATE POLICY "website_features_all_own" ON public.website_features FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "design_configurations_all_own" ON public.design_configurations;
CREATE POLICY "design_configurations_all_own" ON public.design_configurations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "ux_configurations_all_own" ON public.ux_configurations;
CREATE POLICY "ux_configurations_all_own" ON public.ux_configurations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "animation_configurations_all_own" ON public.animation_configurations;
CREATE POLICY "animation_configurations_all_own" ON public.animation_configurations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "seo_configurations_all_own" ON public.seo_configurations;
CREATE POLICY "seo_configurations_all_own" ON public.seo_configurations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "generated_prompts_all_own" ON public.generated_prompts;
CREATE POLICY "generated_prompts_all_own" ON public.generated_prompts FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

DROP POLICY IF EXISTS "design_system_exports_all_own" ON public.design_system_exports;
CREATE POLICY "design_system_exports_all_own" ON public.design_system_exports FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = (select auth.uid())));

-- Storage bucket for user assets & design-system assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('buildex-assets', 'buildex-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "buildex_assets_select_public" ON storage.objects;
CREATE POLICY "buildex_assets_select_public" ON storage.objects FOR SELECT
  USING (bucket_id = 'buildex-assets');

DROP POLICY IF EXISTS "buildex_assets_insert_own" ON storage.objects;
CREATE POLICY "buildex_assets_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'buildex-assets' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "buildex_assets_update_own" ON storage.objects;
CREATE POLICY "buildex_assets_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'buildex-assets' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'buildex-assets' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "buildex_assets_delete_own" ON storage.objects;
CREATE POLICY "buildex_assets_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'buildex-assets' AND (storage.foldername(name))[1] = (select auth.uid())::text);
