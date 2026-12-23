import { Router, Request, Response } from 'express';
import { requireAuthenticatedUser } from '../middleware/auth.middleware.js';
import { runInTransaction } from '../db/client.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { BUILDEX_CORE_CAPABILITIES } from '../services/orchestrator.service.js';
import { RequirementService } from '../services/requirement.service.js';
import { DesignIntelligenceService } from '../services/design-intelligence.service.js';
import { RequirementValidatorService } from '../services/requirement-validator.service.js';
import { GeneratorService } from '../services/generator.service.js';
import { generateCategoryPagePlan, regeneratePagePlanSafely } from '../../shared/page-planner.js';
import { validateTechCompatibility, getContrastRatio } from '../../src/styles/tokens.js';
import type { BuildexProjectConfig, WebsiteAnalysisReport } from '../../src/types/buildex.js';

export const creatorRouter = Router();
const reqService = RequirementService.getInstance();
const designIntel = DesignIntelligenceService.getInstance();
const reqValidator = RequirementValidatorService.getInstance();
const generator = GeneratorService.getInstance();

creatorRouter.get('/capabilities', (_req: Request, res: Response) => {
  res.json({ capabilities: BUILDEX_CORE_CAPABILITIES });
});

creatorRouter.use(requireAuthenticatedUser);
const resolveAuthId = (req: Request) => (req as any).authUserId as string;

creatorRouter.post('/understand', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const {
    projectId,
    sourceType = 'description',
    description = '',
    websiteName,
    category,
    targetAudience,
    purpose,
    mainFeatures,
    designStyle,
    technicalRequirements,
    referenceUrl,
    referenceMode = 'recreate',
    githubUrl,
    files = []
  } = req.body;

  if (!description?.trim() && !referenceUrl?.trim() && !githubUrl?.trim() && files.length === 0) {
    return res.status(400).json({ error: 'Please provide a website description, reference URL, or project files.' });
  }

  try {
    const existingProject = projectId ? ProjectRepo.getOwned(projectId, userId) : undefined;

    // 1. Pre-flight inspect Reference URL WITHOUT writing child DB rows before parent project exists.
    //    (Previously passing `'draft'` or an unsynced Supabase UUID violated analysis_reports.project_id -> projects.id.)
    let rawAnalyzedReport: WebsiteAnalysisReport | undefined;
    let referenceAnalysis: WebsiteAnalysisReport | undefined;
    if (referenceUrl?.trim()) {
      rawAnalyzedReport = await reqService.analyzeReference({
        projectId: existingProject?.id,
        sourceType: 'url',
        url: referenceUrl.trim(),
        description: description.trim() || undefined,
        persist: false
      });
      if (rawAnalyzedReport.status === 'completed') {
        referenceAnalysis = { ...rawAnalyzedReport, referenceMode };
      }
    }

    const understood = await reqService.understandIdea({
      userId,
      projectId: existingProject?.id,
      sourceType,
      description:
        description.trim() ||
        (referenceAnalysis
          ? `${referenceAnalysis.websiteName} (${referenceAnalysis.categoryLabel || referenceAnalysis.detectedCategory}): ${referenceAnalysis.purpose || referenceAnalysis.summary}`
          : `Website inspired by ${referenceUrl || githubUrl || files[0]?.name || 'uploaded reference'}`),
      websiteName: websiteName || (referenceMode === 'recreate' ? referenceAnalysis?.websiteName : undefined),
      category: category || (referenceAnalysis && referenceAnalysis.detectedCategory !== 'Custom' ? referenceAnalysis.detectedCategory : undefined),
      targetAudience: targetAudience || referenceAnalysis?.targetAudience,
      purpose: purpose || referenceAnalysis?.purpose,
      mainFeatures: mainFeatures?.length ? mainFeatures : referenceAnalysis?.suggestedFeatures,
      designStyle: designStyle || (referenceAnalysis?.designSummary || []).join(', ') || undefined,
      technicalRequirements,
      referenceUrl,
      referenceMode,
      referenceAnalysis,
      githubUrl,
      files
    });

    const customization = designIntel.recommendCustomization(
      understood.specification,
      referenceAnalysis?.colors?.length ? referenceAnalysis.colors : undefined
    );
    const pagePlan = generateCategoryPagePlan(understood.specification, referenceAnalysis);
    const config: BuildexProjectConfig = {
      sourceType,
      rawDescription: description,
      referenceUrl,
      referenceMode,
      referenceAnalysis,
      pagePlan,
      specification: understood.specification,
      customization
    };

    // 2. Atomically create/update parent `projects` row FIRST, then persist `analysis_reports` child row.
    const createdNewProject = !existingProject;
    let project = runInTransaction(() => {
      const parent = existingProject
        ? ProjectRepo.update(existingProject.id, userId, {
            name: understood.specification.websiteName,
            description: understood.specification.purpose,
            category: understood.specification.category,
            status: 'configured',
            source_type: sourceType,
            source_input: referenceUrl || githubUrl || description.slice(0, 120),
            config_json: JSON.stringify(config)
          })!
        : ProjectRepo.create({
            userId,
            name: understood.specification.websiteName,
            description: understood.specification.purpose,
            category: understood.specification.category,
            status: 'configured',
            source_type: sourceType,
            source_input: referenceUrl || githubUrl || description.slice(0, 120),
            config
          });

      if (rawAnalyzedReport) {
        const persistedReport: WebsiteAnalysisReport = {
          ...rawAnalyzedReport,
          projectId: parent.id,
          ...(rawAnalyzedReport.status === 'completed' ? { referenceMode } : {})
        };
        AnalysisRepo.saveReport({
          projectId: parent.id,
          sourceType: 'url',
          target: persistedReport.target,
          status: persistedReport.status,
          errorMessage: persistedReport.errorMessage,
          report: persistedReport
        });
        if (config.referenceAnalysis) {
          config.referenceAnalysis = persistedReport;
          ProjectRepo.update(parent.id, userId, { config_json: JSON.stringify(config) });
        }
      }

      return ProjectRepo.getOwned(parent.id, userId)!;
    });

    // 3. Persist uploaded assets/code files ONLY after parent `projects` row exists; roll back brand-new parent on failure.
    if (files.length > 0) {
      try {
        await reqService.saveUploadedFiles(project.id, files);
      } catch (uploadErr) {
        if (createdNewProject) {
          ProjectRepo.delete(project.id, userId);
        }
        throw uploadErr;
      }
    }

    res.json({
      project,
      config,
      usedExternalAi: understood.usedExternalAi,
      providerUsed: understood.providerUsed
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

creatorRouter.post('/recommend', (req: Request, res: Response) => {
  const { specification } = req.body;
  if (!specification) {
    return res.status(400).json({ error: 'Project specification is required.' });
  }
  const customization = designIntel.recommendCustomization(specification);
  const plan = designIntel.planArchitecture('preview', specification, customization);
  res.json({ customization, plan });
});

creatorRouter.post('/validate-stack', (req: Request, res: Response) => {
  const { techStack, colours } = req.body;
  const issues = techStack ? validateTechCompatibility(techStack) : [];
  const contrast = colours
    ? [
        {
          pair: 'Heading on Surface',
          ratio: getContrastRatio(colours.headingText, colours.surface),
          passesAA: (getContrastRatio(colours.headingText, colours.surface) || 0) >= 4.5
        },
        {
          pair: 'Body on Background',
          ratio: getContrastRatio(colours.bodyText, colours.background),
          passesAA: (getContrastRatio(colours.bodyText, colours.background) || 0) >= 4.5
        },
        {
          pair: 'Button Text on Button BG',
          ratio: getContrastRatio(colours.buttonText, colours.buttonBg),
          passesAA: (getContrastRatio(colours.buttonText, colours.buttonBg) || 0) >= 4.5
        }
      ]
    : [];

  res.json({ issues, contrast });
});

creatorRouter.post('/page-plan', (req: Request, res: Response) => {
  const { specification, referenceAnalysis, currentPlan, preserveManualEdits = true } = req.body;
  if (!specification) {
    return res.status(400).json({ error: 'specification is required.' });
  }
  const pagePlan = currentPlan
    ? regeneratePagePlanSafely(currentPlan, specification, referenceAnalysis, Boolean(preserveManualEdits))
    : generateCategoryPagePlan(specification, referenceAnalysis);
  res.json({ pagePlan });
});

creatorRouter.post('/validate-requirements', (req: Request, res: Response) => {
  const { specification, customization, referenceAnalysis, pagePlan } = req.body;
  if (!specification || !customization) {
    return res.status(400).json({ error: 'specification and customization are required.' });
  }
  const report = reqValidator.validateBeforeGeneration(specification, customization, referenceAnalysis, pagePlan);
  res.json({ report });
});

creatorRouter.post('/save-config/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const config = req.body as BuildexProjectConfig;
  if (!config?.specification || !config?.customization) {
    return res.status(400).json({ error: 'Complete specification and customization config are required.' });
  }

  const stack = config.customization.techStack;
  const updated = ProjectRepo.update(project.id, userId, {
    name: config.specification.websiteName || project.name,
    description: config.specification.purpose || project.description,
    category: config.specification.category || project.category,
    status: 'configured',
    tech_stack: `${stack.frontend}, ${stack.language}, ${stack.backend}, ${stack.database}`,
    config_json: JSON.stringify(config)
  });

  res.json({ project: updated });
});

creatorRouter.post('/generate/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const bodyConfig = req.body?.config as BuildexProjectConfig | undefined;
  const config = bodyConfig || (JSON.parse(project.config_json || '{}') as BuildexProjectConfig);
  if (!config?.specification || !config?.customization) {
    return res.status(400).json({ error: 'Project configuration must be saved before generation.' });
  }
  if (config.pagePlan && !config.pagePlan.approved) {
    return res.status(400).json({ error: 'AI Page Plan must be explicitly approved before generating the final website.' });
  }
  const preCheck = reqValidator.validateBeforeGeneration(
    config.specification,
    config.customization,
    config.referenceAnalysis,
    config.pagePlan
  );
  if (preCheck.unrelatedLeakage.length > 0) {
    return res.status(400).json({ error: preCheck.unrelatedLeakage.join(' ') });
  }

  try {
    const result = await generator.runFullGeneration({
      projectId: project.id,
      userId,
      config
    });
    const updatedProject = ProjectRepo.getOwned(project.id, userId);
    res.json({ success: true, project: updatedProject, ...result });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

creatorRouter.get('/status/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const run = AnalysisRepo.getLatestPipelineRun(project.id);
  res.json({ run: run || null });
});

creatorRouter.post('/analyze-reference', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { projectId, sourceType = 'url', url, githubToken, description, referenceMode, files = [] } = req.body;

  if (sourceType === 'url' && !url?.trim()) {
    return res.status(400).json({ error: 'Please enter a valid website URL.' });
  }

  let project = projectId ? ProjectRepo.getOwned(projectId, userId) : undefined;
  if (!project) {
    project = ProjectRepo.create({
      userId,
      name: url ? url.replace(/^https?:\/\//, '').split('/')[0] : files[0]?.name || 'Analyzed Reference',
      description: description || `Reference analysis (${sourceType})`,
      category: 'Custom',
      status: 'draft',
      source_type: sourceType,
      source_input: url || files[0]?.name || ''
    });
  }

  const report = await reqService.analyzeReference({
    projectId: project.id,
    sourceType,
    url,
    githubToken,
    description,
    files
  });
  const finalReport: WebsiteAnalysisReport = referenceMode ? { ...report, referenceMode } : report;

  if (finalReport.status === 'completed') {
    project = ProjectRepo.update(project.id, userId, {
      name: finalReport.websiteName.slice(0, 56),
      description: finalReport.summary.slice(0, 260),
      category: finalReport.detectedCategory,
      status: 'analyzed'
    })!;
  }

  res.json({ project, report: finalReport });
});

creatorRouter.get('/analysis/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const row = AnalysisRepo.getLatestReport(project.id);
  if (!row) return res.status(404).json({ error: 'No analysis report found for this project.' });
  res.json({ report: row.report });
});

creatorRouter.post('/recreate/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const row = AnalysisRepo.getLatestReport(project.id);
  const report = row?.report as WebsiteAnalysisReport | undefined;
  if (!report || report.status !== 'completed') {
    return res.status(400).json({ error: 'Completed analysis report required before recreating.' });
  }

  const chosenMode = req.body?.referenceMode === 'inspiration' ? 'inspiration' : req.body?.referenceMode === 'recreate' ? 'recreate' : (report.referenceMode || 'recreate');
  const understood = await reqService.understandIdea({
    userId,
    projectId: project.id,
    sourceType: report.sourceType,
    description: `${report.websiteName} (${report.categoryLabel || report.detectedCategory}): ${report.summary}. Components: ${report.components.join(', ')}`,
    websiteName: report.websiteName,
    category: report.detectedCategory,
    targetAudience: report.targetAudience,
    purpose: report.purpose,
    mainFeatures: report.suggestedFeatures,
    designStyle: (report.designSummary || []).join(', ') || undefined,
    referenceUrl: report.target,
    referenceMode: chosenMode,
    referenceAnalysis: { ...report, referenceMode: chosenMode }
  });

  const customization = designIntel.recommendCustomization(understood.specification, report.colors);
  const pagePlan = generateCategoryPagePlan(understood.specification, { ...report, referenceMode: chosenMode });
  const config: BuildexProjectConfig = {
    sourceType: report.sourceType,
    rawDescription: report.summary,
    referenceUrl: report.target,
    referenceMode: chosenMode,
    referenceAnalysis: { ...report, referenceMode: chosenMode },
    pagePlan,
    specification: understood.specification,
    customization
  };

  const updated = ProjectRepo.update(project.id, userId, {
    status: 'configured',
    config_json: JSON.stringify(config)
  });

  res.json({ project: updated, config });
});
