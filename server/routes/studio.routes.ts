import { Router, Request, Response } from 'express';
import { requireAuthenticatedUser } from '../middleware/auth.middleware.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { QualityService } from '../services/quality.service.js';
import { SandboxService } from '../services/sandbox.service.js';
import { ExportService } from '../services/export.service.js';

export const studioRouter = Router();
studioRouter.use(requireAuthenticatedUser);
const resolveAuthId = (req: Request) => (req as any).authUserId as string;
const quality = QualityService.getInstance();
const sandbox = SandboxService.getInstance();
const exporter = ExportService.getInstance();

studioRouter.post('/quality/run/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const result = await quality.verifyAndRepairProject(project.id);
  res.json({ result });
});

studioRouter.get('/quality/latest/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const audit = AnalysisRepo.getLatestAudit(project.id);
  if (!audit) return res.status(404).json({ error: 'No quality report recorded yet.' });
  res.json({ result: audit });
});

studioRouter.post('/sandbox/run', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { projectId, command } = req.body;
  if (!projectId || !command) {
    return res.status(400).json({ error: 'projectId and command are required.' });
  }
  const project = ProjectRepo.getOwned(projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const result = await sandbox.runCommand(project.id, command);
  res.json(result);
});

// ==================== AI PROMPT & DESIGN SYSTEM ZIP EXPORT ====================

studioRouter.post('/design-system/prompt/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  try {
    const result = await exporter.generateAiPrompt(req.params.projectId, userId, {
      config: req.body?.config,
      variant: req.body?.variant,
      supabaseAccessToken: (req as any).supabaseAccessToken
    });
    res.json(result);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

studioRouter.get('/design-system/manifest/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  try {
    const manifest = await exporter.getDesignSystemManifest(
      req.params.projectId,
      userId,
      undefined,
      (req as any).supabaseAccessToken
    );
    res.json(manifest);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

studioRouter.get('/design-system/zip/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  try {
    const { buffer, filename, fileCount } = await exporter.buildDesignSystemZip(
      req.params.projectId,
      userId,
      undefined,
      (req as any).supabaseAccessToken
    );
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Export-File-Count', String(fileCount));
    res.setHeader('X-Export-Scope', 'design-system-only');
    res.send(buffer);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

studioRouter.get('/export/history/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  res.json({ exports: ProjectRepo.listExports(project.id) });
});
