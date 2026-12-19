import JSZip from 'jszip';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import {
  buildDesignSystemFiles,
  buildDesignSystemFolderName,
  listDesignSystemFileMeta,
  type DesignSystemFileMeta
} from '../../shared/design-system-export.js';
import { generateBuildexAiPrompt } from '../../shared/prompt-generator.js';
import { getDesignSystemKey, getDesignSystemMeta } from '../../shared/design-systems.js';
import { normalizeCustomization } from '../../src/styles/tokens.js';
import type { BuildexProjectConfig, InputSourceType, WebsiteCategory } from '../../src/types/buildex.js';
import type { ProjectRecord } from '../db/repositories/project.repo.js';

export interface DesignSystemManifest {
  projectId: string;
  projectName: string;
  folderName: string;
  designSystem: {
    id: string;
    name: string;
    tagline: string;
  };
  files: DesignSystemFileMeta[];
  fileCount: number;
  prompt: string;
}

export class ExportService {
  private static instance: ExportService;

  private constructor() {}

  public static getInstance(): ExportService {
    if (!ExportService.instance) {
      ExportService.instance = new ExportService();
    }
    return ExportService.instance;
  }

  private resolveProjectConfig(project: ProjectRecord, overrideConfig?: BuildexProjectConfig): BuildexProjectConfig {
    if (overrideConfig?.specification && overrideConfig?.customization) {
      return {
        ...overrideConfig,
        customization: normalizeCustomization(overrideConfig.customization, overrideConfig.specification)
      };
    }

    try {
      const parsed = JSON.parse(project.config_json || '{}');
      if (parsed?.specification && parsed?.customization) {
        return {
          ...parsed,
          customization: normalizeCustomization(parsed.customization, parsed.specification)
        };
      }
    } catch {
      // fall through to synthesized minimal config
    }

    const fallbackSpec = {
      websiteName: project.name || 'BUILDEX Design',
      category: (project.category || 'Custom') as WebsiteCategory,
      purpose: project.description || 'Reusable website design system generated with BUILDEX.',
      targetAudience: 'Web users',
      userRoles: ['Visitor'],
      mainFeatures: ['Responsive Design'],
      expectedPages: ['Home'],
      designDirection: 'Modern Minimal',
      uiComponents: ['Header', 'Hero', 'Cards', 'Footer'],
      navigationStructure: 'Top navigation bar',
      interactions: ['Hover', 'Transitions'],
      backendRequirements: 'None',
      databaseRequirements: 'None',
      authenticationRequirements: 'None',
      technicalPreferences: project.tech_stack || 'React + TypeScript',
      clarifications: []
    };

    return {
      sourceType: (project.source_type || 'description') as InputSourceType,
      rawDescription: project.description || '',
      specification: fallbackSpec,
      customization: normalizeCustomization(undefined, fallbackSpec)
    };
  }

  public generateAiPrompt(
    projectId: string,
    userId: string,
    opts?: { config?: BuildexProjectConfig; variant?: number }
  ): { prompt: string; variant: number; generatedAt: string } {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found.');
    const cfg = this.resolveProjectConfig(project, opts?.config);
    const variant = Math.max(0, Number(opts?.variant || 0));
    const prompt = generateBuildexAiPrompt(cfg, { variant });
    return {
      prompt,
      variant,
      generatedAt: new Date().toISOString()
    };
  }

  public getDesignSystemManifest(
    projectId: string,
    userId: string,
    overrideConfig?: BuildexProjectConfig
  ): DesignSystemManifest {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found.');

    const cfg = this.resolveProjectConfig(project, overrideConfig);
    const filesMap = buildDesignSystemFiles(cfg);
    const files = listDesignSystemFileMeta(filesMap);
    const dsKey = getDesignSystemKey(cfg.customization.uiDesign.style);
    const dsMeta = getDesignSystemMeta(dsKey);
    const folderName = buildDesignSystemFolderName(cfg.specification.websiteName || project.name);

    return {
      projectId: project.id,
      projectName: cfg.specification.websiteName || project.name,
      folderName,
      designSystem: {
        id: dsKey,
        name: dsMeta.name,
        tagline: dsMeta.tagline
      },
      files,
      fileCount: files.length,
      prompt: generateBuildexAiPrompt(cfg, { variant: 0 })
    };
  }

  public async buildDesignSystemZip(
    projectId: string,
    userId: string,
    overrideConfig?: BuildexProjectConfig
  ): Promise<{ buffer: Buffer; filename: string; fileCount: number }> {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found.');

    const cfg = this.resolveProjectConfig(project, overrideConfig);
    const folderName = buildDesignSystemFolderName(cfg.specification.websiteName || project.name);
    const filesMap = buildDesignSystemFiles(cfg);

    const zip = new JSZip();
    const folder = zip.folder(folderName)!;
    const entries = Object.entries(filesMap);
    for (const [filename, content] of entries) {
      folder.file(filename, content);
    }

    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    const filename = `${folderName}.zip`;
    ProjectRepo.recordExport({
      projectId: project.id,
      userId,
      exportType: 'design-system-zip',
      target: filename,
      status: 'completed',
      details: { fileCount: entries.length, scope: 'design-system-only' }
    });

    return {
      buffer,
      filename,
      fileCount: entries.length
    };
  }
}
