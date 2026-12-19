import { Router, Request, Response } from 'express';
import { requireAuthenticatedUser } from '../middleware/auth.middleware';
import { ProjectRepo } from '../db/repositories/project.repo';
import { AnalysisRepo } from '../db/repositories/analysis.repo';
import { QualityService } from '../services/quality.service';
import { SandboxService } from '../services/sandbox.service';
import { ExportService, ExportValidationError } from '../services/export.service';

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

studioRouter.post('/export/validate/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  try {
    const validation = await exporter.validateBeforeExport(req.params.projectId, userId);
    res.json({ validation });
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

studioRouter.get('/export/manifest/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  try {
    const manifest = await exporter.getExportManifest(req.params.projectId, userId);
    res.json(manifest);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

studioRouter.get('/export/zip/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const force = req.query.force === 'true' || req.query.force === '1';
  try {
    const { buffer, filename, fileCount } = await exporter.buildProjectZip(req.params.projectId, userId, { force });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Export-File-Count', String(fileCount));
    res.send(buffer);
  } catch (err: any) {
    if (err instanceof ExportValidationError) {
      return res.status(409).json({ error: err.message, validation: err.validation });
    }
    res.status(404).json({ error: err.message });
  }
});

studioRouter.post('/export/github-push/:projectId', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { repoFullName, branch = 'main', token } = req.body;
  try {
    const result = await exporter.pushToAuthorizedGitHub({
      projectId: req.params.projectId,
      userId,
      repoFullName,
      branch,
      token
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

studioRouter.get('/export/history/:projectId', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.projectId, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  res.json({ exports: ProjectRepo.listExports(project.id) });
});
