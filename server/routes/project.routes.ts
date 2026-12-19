import { Router, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { DATA_DIR } from '../db/client.js';
import { PreviewService } from '../services/preview.service.js';
import { IdeAssistService } from '../services/ide-assist.service.js';

export const projectRouter = Router();
projectRouter.use(requireAuthenticatedUser);
const resolveAuthId = (req: Request) => (req as any).authUserId as string;
const previewService = PreviewService.getInstance();
const ideAssist = IdeAssistService.getInstance();
import { requireAuthenticatedUser } from '../middleware/auth.middleware.js';
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

projectRouter.get('/', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const projects = ProjectRepo.list(userId);
  res.json({ projects });
});

projectRouter.post('/', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { name, description, category, tech_stack, source_type, source_input, config } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  const project = ProjectRepo.create({
    userId,
    name,
    description,
    category,
    tech_stack,
    source_type,
    source_input,
    config
  });
  res.status(201).json({ project });
});

projectRouter.get('/:id', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  res.json({ project });
});

projectRouter.patch('/:id', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { name, description, category, status, tech_stack, config_json } = req.body;
  const updated = ProjectRepo.update(req.params.id, userId, {
    ...(name !== undefined ? { name: String(name).trim() } : {}),
    ...(description !== undefined ? { description: String(description) } : {}),
    ...(category !== undefined ? { category: String(category) } : {}),
    ...(status !== undefined ? { status: String(status) } : {}),
    ...(tech_stack !== undefined ? { tech_stack: String(tech_stack) } : {}),
    ...(config_json !== undefined
      ? { config_json: typeof config_json === 'string' ? config_json : JSON.stringify(config_json) }
      : {})
  });
  if (!updated) return res.status(404).json({ error: 'Project not found.' });
  res.json({ project: updated });
});

projectRouter.post('/:id/duplicate', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const copy = ProjectRepo.duplicate(req.params.id, userId);
  if (!copy) return res.status(404).json({ error: 'Project not found.' });
  res.status(201).json({ project: copy });
});

projectRouter.delete('/:id', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const projectId = req.params.id;
  const deleted = ProjectRepo.delete(projectId, userId);
  if (!deleted) return res.status(404).json({ error: 'Project not found.' });

  const uploadDir = path.join(UPLOADS_DIR, path.basename(projectId));
  if (fs.existsSync(uploadDir)) {
    fs.rmSync(uploadDir, { recursive: true, force: true });
  }
  res.json({ success: true });
});

projectRouter.get('/:id/files', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const files = ProjectRepo.getFiles(project.id);
  res.json({ files });
});

projectRouter.post('/:id/files', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const { path: filePath, content, language } = req.body;
  if (!filePath || content === undefined) {
    return res.status(400).json({ error: 'File path and content are required.' });
  }

  const file = ProjectRepo.saveFile(project.id, filePath, String(content), language);
  res.json({ file });
});

projectRouter.patch('/:id/files/rename', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const { oldPath, newPath } = req.body;
  if (!oldPath || !newPath) {
    return res.status(400).json({ error: 'oldPath and newPath are required.' });
  }
  try {
    const file = ProjectRepo.renameFile(project.id, oldPath, newPath);
    if (!file) return res.status(404).json({ error: 'Source file not found.' });
    res.json({ file });
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
});

projectRouter.delete('/:id/files', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const { path: filePath } = req.body;
  if (!filePath) return res.status(400).json({ error: 'File path is required.' });
  const success = ProjectRepo.deleteFile(project.id, filePath);
  res.json({ success });
});

projectRouter.get('/:id/versions', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  res.json({ versions: ProjectRepo.listVersions(project.id) });
});

projectRouter.post('/:id/versions', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const { summary, diffSummary } = req.body;
  const version = ProjectRepo.createVersion(project.id, summary || 'Manual Checkpoint', diffSummary || '');
  res.status(201).json({ version });
});

projectRouter.post('/:id/versions/:versionId/restore', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const ok = ProjectRepo.restoreVersion(project.id, req.params.versionId);
  if (!ok) return res.status(404).json({ error: 'Version not found.' });
  res.json({ success: true, files: ProjectRepo.getFiles(project.id) });
});

projectRouter.post('/:id/ai-assist', async (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const { prompt, activeFilePath, recentError } = req.body;
  if (!prompt?.trim()) {
    return res.status(400).json({ error: 'Instruction prompt is required.' });
  }
  try {
    const result = await ideAssist.handleInstruction({
      projectId: req.params.id,
      userId,
      prompt: prompt.trim(),
      activeFilePath,
      recentError
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

projectRouter.get('/:id/assets', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const assets = AnalysisRepo.listAssets(project.id).map((a: any) => ({
    ...a,
    url: `/api/projects/${project.id}/assets/${a.filename}`
  }));
  res.json({ assets });
});

projectRouter.get('/:id/assets/:filename', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).send('Not found');

  const safeProj = path.basename(project.id);
  const safeFile = path.basename(req.params.filename);
  const fullPath = path.join(UPLOADS_DIR, safeProj, safeFile);
  if (!fs.existsSync(fullPath)) return res.status(404).send('Asset not found');
  res.sendFile(fullPath);
});

projectRouter.get('/:id/preview', (req: Request, res: Response) => {
  const userId = resolveAuthId(req);
  const project = ProjectRepo.getOwned(req.params.id, userId);
  if (!project) return res.status(404).send('Project not found');

  const html = previewService.renderProjectPreviewHtml(project.id, project.name);
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});
