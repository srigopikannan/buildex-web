import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BuildexApi } from '../services/api';
import { isSupabaseConfigured } from '../lib/supabase';
import { SupabaseProjectService } from '../services/supabaseProjects';
import { useAuth } from './AuthContext';
import type { InputSourceType, Project, ProjectFile, WebsiteCategory } from '../types/buildex';

interface ProjectContextValue {
  projects: Project[];
  activeProject: Project | null;
  files: ProjectFile[];
  activeFile: ProjectFile | null;
  loading: boolean;
  refreshProjects: (selectId?: string) => Promise<Project[]>;
  selectProject: (projectId: string) => Promise<void>;
  refreshFiles: (projectId?: string) => Promise<ProjectFile[]>;
  selectFile: (filePath: string) => void;
  saveFile: (filePath: string, content: string, language?: string) => Promise<void>;
  createProject: (data: {
    name: string;
    description?: string;
    category?: WebsiteCategory;
    source_type?: InputSourceType;
    source_input?: string;
    config?: any;
  }) => Promise<Project>;
  renameProject: (projectId: string, name: string) => Promise<void>;
  duplicateProject: (projectId: string) => Promise<Project>;
  deleteProject: (projectId: string) => Promise<void>;
  syncProjectConfig: (projectId: string, config: any) => void;
}

const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [activeFile, setActiveFile] = useState<ProjectFile | null>(null);
  const [loading, setLoading] = useState(true);

  const selectProject = useCallback(async (projectId: string) => {
    const project = isSupabaseConfigured
      ? await SupabaseProjectService.getProject(projectId)
      : (await BuildexApi.getProject(projectId)).project;
    setActiveProject(project);
    localStorage.setItem('buildex_active_project', projectId);

    if (isSupabaseConfigured) {
      setFiles([]);
      setActiveFile(null);
      return;
    }

    const fRes = await BuildexApi.getFiles(projectId);
    const loaded = fRes.files || [];
    setFiles(loaded);
    if (loaded.length > 0) {
      const preferred = loaded.find(f => /^src\/App\.(tsx|jsx|vue)$/.test(f.path)) || loaded[0];
      setActiveFile(preferred);
    } else {
      setActiveFile(null);
    }
  }, []);

  const refreshProjects = useCallback(
    async (selectId?: string): Promise<Project[]> => {
      if (!user) {
        setProjects([]);
        setActiveProject(null);
        setFiles([]);
        setActiveFile(null);
        setLoading(false);
        return [];
      }
      setLoading(true);
      try {
        const list = isSupabaseConfigured
          ? await SupabaseProjectService.listProjects()
          : (await BuildexApi.listProjects()).projects || [];
        setProjects(list);

        if (list.length === 0) {
          setActiveProject(null);
          setFiles([]);
          setActiveFile(null);
          localStorage.removeItem('buildex_active_project');
          return [];
        }

        const targetId = selectId || localStorage.getItem('buildex_active_project');
        const found = list.find(p => p.id === targetId) || list[0];
        await selectProject(found.id);
        return list;
      } catch {
        setProjects([]);
        setActiveProject(null);
        setFiles([]);
        setActiveFile(null);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [selectProject, user]
  );

  const refreshFiles = useCallback(
    async (projectId?: string): Promise<ProjectFile[]> => {
      const pid = projectId || activeProject?.id;
      if (!pid) return [];
      const fRes = await BuildexApi.getFiles(pid);
      const loaded = fRes.files || [];
      setFiles(loaded);
      setActiveFile(prev =>
        (prev && loaded.find(f => f.path === prev.path)) ||
        loaded.find(f => /^src\/App\.(tsx|jsx|vue)$/.test(f.path)) ||
        loaded[0] ||
        null
      );
      return loaded;
    },
    [activeProject?.id]
  );

  const selectFile = useCallback(
    (filePath: string) => {
      const match = files.find(f => f.path === filePath);
      if (match) setActiveFile(match);
    },
    [files]
  );

  const saveFile = useCallback(
    async (filePath: string, content: string, language?: string) => {
      if (!activeProject) return;
      const res = await BuildexApi.saveFile(activeProject.id, filePath, content, language);
      await refreshFiles(activeProject.id);
      setActiveFile(res.file);
    },
    [activeProject, refreshFiles]
  );

  const createProject = useCallback(
    async (data: {
      name: string;
      description?: string;
      category?: WebsiteCategory;
      source_type?: InputSourceType;
      source_input?: string;
      config?: any;
    }) => {
      const project = isSupabaseConfigured && user
        ? await SupabaseProjectService.createProject({ userId: user.id, ...data })
        : (await BuildexApi.createProject(data)).project;
      await refreshProjects(project.id);
      return project;
    },
    [refreshProjects, user]
  );

  const renameProject = useCallback(
    async (projectId: string, name: string) => {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.updateProject(projectId, { name });
      } else {
        await BuildexApi.updateProject(projectId, { name });
      }
      await refreshProjects(activeProject?.id === projectId ? projectId : activeProject?.id);
    },
    [activeProject?.id, refreshProjects]
  );

  const duplicateProject = useCallback(
    async (projectId: string) => {
      const project = isSupabaseConfigured && user
        ? await SupabaseProjectService.duplicateProject(projectId, user.id)
        : (await BuildexApi.duplicateProject(projectId)).project;
      await refreshProjects(project.id);
      return project;
    },
    [refreshProjects, user]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.deleteProject(projectId);
      } else {
        await BuildexApi.deleteProject(projectId);
      }
      await refreshProjects();
    },
    [refreshProjects]
  );

  const syncProjectConfig = useCallback((projectId: string, cfg: any) => {
    const serialized = typeof cfg === 'string' ? cfg : JSON.stringify(cfg);
    const updatedAt = new Date().toISOString();
    setProjects(prev =>
      prev.map(p => (p.id === projectId ? { ...p, config_json: serialized, updated_at: updatedAt } : p))
    );
    setActiveProject(prev =>
      prev && prev.id === projectId ? { ...prev, config_json: serialized, updated_at: updatedAt } : prev
    );
  }, []);

  useEffect(() => {
    if (!authLoading) {
      refreshProjects();
    }
  }, [user?.id, authLoading, refreshProjects]);

  return (
    <ProjectContext.Provider
      value={{
        projects,
        activeProject,
        files,
        activeFile,
        loading,
        refreshProjects,
        selectProject,
        refreshFiles,
        selectFile,
        saveFile,
        createProject,
        renameProject,
        duplicateProject,
        deleteProject,
        syncProjectConfig
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used inside ProjectProvider');
  return ctx;
};
