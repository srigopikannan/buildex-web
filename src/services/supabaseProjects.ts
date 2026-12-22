import { getSupabaseClient } from '../lib/supabase';
import type {
  BuildexProjectConfig,
  InputSourceType,
  Project,
  WebsiteCategory
} from '../types/buildex';

function rowToProject(row: any): Project {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.project_name || row.name || 'Untitled Project',
    description: row.website_description || '',
    category: (row.website_category || 'Custom') as WebsiteCategory,
    status: row.status || 'draft',
    tech_stack: row.tech_stack || 'React, TypeScript, Tailwind CSS',
    source_type: (row.source_type || 'description') as InputSourceType,
    source_input: row.source_input || '',
    config_json: typeof row.config_json === 'string' ? row.config_json : JSON.stringify(row.config_json || {}),
    metadata_json: typeof row.metadata_json === 'string' ? row.metadata_json : JSON.stringify(row.metadata_json || {}),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export const SupabaseProjectService = {
  async listProjects(): Promise<Project[]> {
    const sb = getSupabaseClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from('projects')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(rowToProject);
  },

  async getProject(projectId: string): Promise<Project> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client is not configured.');
    const { data, error } = await sb
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();
    if (error || !data) throw new Error(error?.message || 'Project not found.');
    return rowToProject(data);
  },

  async createProject(payload: {
    userId: string;
    name: string;
    description?: string;
    category?: WebsiteCategory;
    source_type?: InputSourceType;
    source_input?: string;
    config?: BuildexProjectConfig | Record<string, any>;
    status?: Project['status'];
  }): Promise<Project> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client is not configured.');

    const techStack = payload.config && 'customization' in payload.config && payload.config.customization?.techStack
      ? `${payload.config.customization.techStack.frontend}, ${payload.config.customization.techStack.language}, ${payload.config.customization.techStack.styling}`
      : 'React, TypeScript, Tailwind CSS';

    const { data, error } = await sb
      .from('projects')
      .insert({
        user_id: payload.userId,
        project_name: payload.name.trim(),
        website_description: payload.description || '',
        website_category: payload.category || 'Custom',
        status: payload.status || 'draft',
        source_type: payload.source_type || 'description',
        source_input: payload.source_input || payload.description || '',
        tech_stack: techStack,
        config_json: payload.config || {}
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to create project.');
    const project = rowToProject(data);
    if (payload.config && 'specification' in payload.config && 'customization' in payload.config) {
      await this.syncNormalizedTables(project.id, payload.config as BuildexProjectConfig);
    }
    return project;
  },

  async updateProject(projectId: string, patch: Partial<Project>): Promise<Project> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client is not configured.');

    const updates: Record<string, any> = {};
    if (patch.name !== undefined) updates.project_name = patch.name;
    if (patch.description !== undefined) updates.website_description = patch.description;
    if (patch.category !== undefined) updates.website_category = patch.category;
    if (patch.status !== undefined) updates.status = patch.status;
    if (patch.tech_stack !== undefined) updates.tech_stack = patch.tech_stack;
    if (patch.config_json !== undefined) {
      updates.config_json = typeof patch.config_json === 'string' ? JSON.parse(patch.config_json || '{}') : patch.config_json;
    }
    if (patch.metadata_json !== undefined) {
      updates.metadata_json = typeof patch.metadata_json === 'string' ? JSON.parse(patch.metadata_json || '{}') : patch.metadata_json;
    }

    const { data, error } = await sb
      .from('projects')
      .update(updates)
      .eq('id', projectId)
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to update project.');
    return rowToProject(data);
  },

  async saveFullConfig(projectId: string, config: BuildexProjectConfig): Promise<Project> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client is not configured.');

    const techStack = `${config.customization.techStack.frontend}, ${config.customization.techStack.language}, ${config.customization.techStack.styling}`;
    const { data, error } = await sb
      .from('projects')
      .update({
        project_name: config.specification.websiteName || 'Untitled Project',
        website_description: config.specification.purpose || config.rawDescription || '',
        website_category: config.specification.category || 'Custom',
        tech_stack: techStack,
        status: 'configured',
        config_json: config
      })
      .eq('id', projectId)
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to save configuration.');

    await this.syncNormalizedTables(projectId, config);
    return rowToProject(data);
  },

  async syncNormalizedTables(projectId: string, config: BuildexProjectConfig): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) return;
    const c = config.customization;

    // Sync Design Configurations
    await sb.from('design_configurations').upsert(
      {
        project_id: projectId,
        typography_configuration: c.typography,
        colour_configuration: c.colours,
        design_system: c.uiDesign.style,
        spacing_configuration: {
          spacing: c.uiDesign.spacing,
          cardSpacing: c.uiDesign.cardSpacing,
          containerWidth: c.uiDesign.containerWidth,
          borderRadius: c.uiDesign.borderRadius,
          shadowIntensity: c.uiDesign.shadowIntensity
        },
        component_configuration: c.uiDesign
      },
      { onConflict: 'project_id' }
    );

    // Sync UX & Visual UX Architect Configurations
    await sb.from('ux_configurations').upsert(
      {
        project_id: projectId,
        ux_layout: c.uxArchitecture || {},
        component_structure: c.uxArchitecture?.canvas?.desktop || [],
        navigation_configuration: {
          behavior: c.ux.navigationBehavior,
          headerStyle: c.uiDesign.headerStyle,
          navigationStyle: c.uiDesign.navigationStyle,
          groups: c.ux.groups?.navigation || {}
        },
        interaction_configuration: c.ux,
        responsive_configuration: c.uxArchitecture?.canvas || {}
      },
      { onConflict: 'project_id' }
    );

    // Sync Animations & SEO
    await sb.from('animation_configurations').upsert(
      {
        project_id: projectId,
        animation_configuration: c.animations
      },
      { onConflict: 'project_id' }
    );

    if (c.seo) {
      await sb.from('seo_configurations').upsert(
        {
          project_id: projectId,
          seo_configuration: c.seo
        },
        { onConflict: 'project_id' }
      );
    }

    // Sync Pages & Features safely
    if (Array.isArray(c.pages) && c.pages.length > 0) {
      await sb.from('website_pages').upsert(
        c.pages.map((p) => ({
          project_id: projectId,
          page_name: p.name,
          page_slug: p.slug,
          page_configuration: p
        })),
        { onConflict: 'project_id,page_slug' }
      );
    }

    if (Array.isArray(c.features) && c.features.length > 0) {
      await sb.from('website_features').upsert(
        c.features.map((f) => ({
          project_id: projectId,
          feature_name: f.name,
          feature_configuration: f
        })),
        { onConflict: 'project_id,feature_name' }
      );
    }
  },

  async saveGeneratedPrompt(projectId: string, prompt: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.from('generated_prompts').insert({
      project_id: projectId,
      generated_prompt: prompt
    });
  },

  async listGeneratedPrompts(projectId: string): Promise<Array<{ id: string; generated_prompt: string; created_at: string }>> {
    const sb = getSupabaseClient();
    if (!sb) return [];
    const { data } = await sb
      .from('generated_prompts')
      .select('id, generated_prompt, created_at')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(10);
    return data || [];
  },

  async recordDesignSystemExport(projectId: string, exportName: string, metadata: Record<string, any>): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.from('design_system_exports').insert({
      project_id: projectId,
      export_name: exportName,
      export_metadata: metadata
    });
  },

  async duplicateProject(projectId: string, userId: string): Promise<Project> {
    const orig = await this.getProject(projectId);
    const parsedConfig = JSON.parse(orig.config_json || '{}');
    return this.createProject({
      userId,
      name: `${orig.name} (Copy)`,
      description: orig.description,
      category: orig.category,
      source_type: orig.source_type,
      source_input: orig.source_input,
      config: parsedConfig,
      status: orig.status
    });
  },

  async deleteProject(projectId: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client is not configured.');
    const { error } = await sb.from('projects').delete().eq('id', projectId);
    if (error) throw new Error(error.message);
  },

  async uploadAsset(userId: string, projectId: string, file: File): Promise<string> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase Storage is not configured.');
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${projectId}/${Date.now()}_${safeName}`;
    const { error } = await sb.storage.from('buildex-assets').upload(storagePath, file, {
      upsert: true,
      contentType: file.type || 'application/octet-stream'
    });
    if (error) throw new Error(error.message);
    const { data } = sb.storage.from('buildex-assets').getPublicUrl(storagePath);
    return data.publicUrl;
  },

  async saveProjectVersion(
    projectId: string,
    userId: string,
    config: BuildexProjectConfig,
    label = 'Saved Snapshot',
    summary = 'Manual studio save'
  ): Promise<void> {
    const sb = getSupabaseClient();
    const localKey = `buildex_versions_${projectId}`;
    const saveLocal = () => {
      try {
        const list = JSON.parse(localStorage.getItem(localKey) || '[]');
        const nextNum = (list[0]?.version_number || 0) + 1;
        list.unshift({
          id: `local_v_${Date.now()}`,
          project_id: projectId,
          version_number: nextNum,
          label,
          summary,
          config_snapshot: config,
          created_at: new Date().toISOString()
        });
        localStorage.setItem(localKey, JSON.stringify(list.slice(0, 15)));
      } catch {
        // ignore storage quota errors
      }
    };

    if (!sb) {
      saveLocal();
      return;
    }

    try {
      const { data: existing } = await sb
        .from('project_versions')
        .select('version_number')
        .eq('project_id', projectId)
        .order('version_number', { ascending: false })
        .limit(1);
      const nextNum = ((existing && existing[0]?.version_number) || 0) + 1;
      const { error } = await sb.from('project_versions').insert({
        project_id: projectId,
        user_id: userId,
        version_number: nextNum,
        label,
        summary,
        config_snapshot: config
      });
      if (error) throw error;
    } catch {
      saveLocal();
    }
  },

  async listProjectVersions(projectId: string): Promise<Array<{
    id: string;
    project_id: string;
    version_number: number;
    label: string;
    summary: string;
    config_snapshot: any;
    created_at: string;
  }>> {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('project_versions')
          .select('id, project_id, version_number, label, summary, config_snapshot, created_at')
          .eq('project_id', projectId)
          .order('version_number', { ascending: false })
          .limit(20);
        if (!error && Array.isArray(data) && data.length > 0) return data;
      } catch {
        // fall through to local snapshot cache
      }
    }
    try {
      return JSON.parse(localStorage.getItem(`buildex_versions_${projectId}`) || '[]');
    } catch {
      return [];
    }
  },

  async restoreProjectVersion(projectId: string, configSnapshot: BuildexProjectConfig): Promise<Project> {
    return this.saveFullConfig(projectId, configSnapshot);
  }
};
