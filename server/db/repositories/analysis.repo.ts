import { v4 as uuidv4 } from 'uuid';
import { db } from '../client.js';

export const AnalysisRepo = {
  saveReport(params: {
    projectId: string;
    sourceType: string;
    target: string;
    status: 'completed' | 'failed';
    errorMessage?: string;
    report: Record<string, any>;
  }) {
    const id = `rep_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO analysis_reports (id, project_id, source_type, target, status, error_message, report_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      params.projectId,
      params.sourceType,
      params.target || '',
      params.status,
      params.errorMessage || '',
      JSON.stringify(params.report || {})
    );
    return this.getLatestReport(params.projectId);
  },

  getLatestReport(projectId: string) {
    const row = db
      .prepare('SELECT * FROM analysis_reports WHERE project_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(projectId) as any;
    if (!row) return undefined;
    return {
      ...row,
      report: JSON.parse(row.report_json || '{}')
    };
  },

  savePipelineRun(params: {
    id?: string;
    projectId: string;
    status: 'running' | 'completed' | 'failed';
    progress: number;
    currentStage: string;
    stages: any[];
    errorMessage?: string;
  }) {
    const id = params.id || `run_${uuidv4().slice(0, 10)}`;
    const existing = db.prepare('SELECT id FROM pipeline_runs WHERE id = ?').get(id);
    if (existing) {
      db.prepare(`
        UPDATE pipeline_runs
        SET status = ?, progress = ?, current_stage = ?, stages_json = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        params.status,
        params.progress,
        params.currentStage,
        JSON.stringify(params.stages || []),
        params.errorMessage || '',
        id
      );
    } else {
      db.prepare(`
        INSERT INTO pipeline_runs (id, project_id, status, progress, current_stage, stages_json, error_message)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        params.projectId,
        params.status,
        params.progress,
        params.currentStage,
        JSON.stringify(params.stages || []),
        params.errorMessage || ''
      );
    }
    return this.getLatestPipelineRun(params.projectId);
  },

  getLatestPipelineRun(projectId: string) {
    const row = db
      .prepare('SELECT * FROM pipeline_runs WHERE project_id = ? ORDER BY updated_at DESC, created_at DESC LIMIT 1')
      .get(projectId) as any;
    if (!row) return undefined;
    return {
      ...row,
      stages: JSON.parse(row.stages_json || '[]')
    };
  },

  saveAuditReport(params: { projectId: string; score: number; checks: any[]; repairedFiles: string[] }) {
    const id = `aud_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO audit_reports (id, project_id, score, checks_json, repaired_files_json)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, params.projectId, params.score, JSON.stringify(params.checks), JSON.stringify(params.repairedFiles));
    return this.getLatestAudit(params.projectId);
  },

  getLatestAudit(projectId: string) {
    const row = db
      .prepare('SELECT * FROM audit_reports WHERE project_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(projectId) as any;
    if (!row) return undefined;
    return {
      ...row,
      checks: JSON.parse(row.checks_json || '[]'),
      repairedFiles: JSON.parse(row.repaired_files_json || '[]')
    };
  },

  saveUploadedAsset(params: {
    projectId: string;
    filename: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    kind: string;
  }) {
    const id = `ast_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO uploaded_assets (id, project_id, filename, original_name, mime_type, size_bytes, kind)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, params.projectId, params.filename, params.originalName, params.mimeType, params.sizeBytes, params.kind);
    return id;
  },

  listAssets(projectId: string) {
    return db.prepare('SELECT * FROM uploaded_assets WHERE project_id = ? ORDER BY created_at DESC').all(projectId);
  }
};
