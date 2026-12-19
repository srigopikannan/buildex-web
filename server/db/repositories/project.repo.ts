import { v4 as uuidv4 } from 'uuid';
import { db } from '../client.js';

export interface ProjectRecord {
  id: string;
  user_id: string;
  name: string;
  description: string;
  category: string;
  status: string;
  tech_stack: string;
  source_type: string;
  source_input: string;
  config_json: string;
  metadata_json: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectFileRecord {
  id: string;
  project_id: string;
  path: string;
  content: string;
  language: string;
  size_bytes: number;
  updated_at: string;
}

export function inferFileLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'js':
    case 'jsx':
    case 'mjs':
      return 'javascript';
    case 'vue':
      return 'html';
    case 'json':
      return 'json';
    case 'css':
      return 'css';
    case 'html':
      return 'html';
    case 'sql':
      return 'sql';
    case 'md':
      return 'markdown';
    case 'py':
      return 'python';
    case 'yml':
    case 'yaml':
      return 'yaml';
    case 'toml':
      return 'ini';
    default:
      return 'plaintext';
  }
}

export const ProjectRepo = {
  list(userId: string): ProjectRecord[] {
    return db
      .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC')
      .all(userId) as unknown as ProjectRecord[];
  },

  getOwned(projectId: string, userId: string): ProjectRecord | undefined {
    return db
      .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
      .get(projectId, userId) as ProjectRecord | undefined;
  },

  getByIdUnsafe(projectId: string): ProjectRecord | undefined {
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as ProjectRecord | undefined;
  },

  create(params: {
    userId: string;
    name: string;
    description?: string;
    category?: string;
    status?: string;
    tech_stack?: string;
    source_type?: string;
    source_input?: string;
    config?: Record<string, any>;
    metadata?: Record<string, any>;
  }): ProjectRecord {
    const id = `bx_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO projects (
        id, user_id, name, description, category, status, tech_stack, source_type, source_input, config_json, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      params.userId,
      params.name.trim(),
      params.description || '',
      params.category || 'Custom',
      params.status || 'draft',
      params.tech_stack || 'React, TypeScript, Node.js, SQLite',
      params.source_type || 'description',
      params.source_input || '',
      JSON.stringify(params.config || {}),
      JSON.stringify(params.metadata || {})
    );

    return this.getByIdUnsafe(id)!;
  },

  update(projectId: string, userId: string, updates: Partial<ProjectRecord>): ProjectRecord | undefined {
    const owned = this.getOwned(projectId, userId);
    if (!owned) return undefined;

    const allowedKeys = [
      'name',
      'description',
      'category',
      'status',
      'tech_stack',
      'source_type',
      'source_input',
      'config_json',
      'metadata_json'
    ];
    const fields = Object.keys(updates).filter(k => allowedKeys.includes(k));
    if (fields.length === 0) return owned;

    const setClause = fields.map(k => `${k} = ?`).join(', ') + ', updated_at = CURRENT_TIMESTAMP';
    const values = fields.map(k => (updates as any)[k]);
    values.push(projectId, userId);

    db.prepare(`UPDATE projects SET ${setClause} WHERE id = ? AND user_id = ?`).run(...values);
    return this.getOwned(projectId, userId);
  },

  duplicate(projectId: string, userId: string): ProjectRecord | undefined {
    const original = this.getOwned(projectId, userId);
    if (!original) return undefined;

    const copy = this.create({
      userId,
      name: `${original.name} (Copy)`,
      description: original.description,
      category: original.category,
      status: original.status,
      tech_stack: original.tech_stack,
      source_type: original.source_type,
      source_input: original.source_input,
      config: JSON.parse(original.config_json || '{}'),
      metadata: JSON.parse(original.metadata_json || '{}')
    });

    const files = this.getFiles(projectId);
    for (const file of files) {
      this.saveFile(copy.id, file.path, file.content, file.language);
    }

    if (files.length > 0) {
      this.createVersion(copy.id, `Cloned from "${original.name}"`, `${files.length} files copied`);
    }

    return copy;
  },

  delete(projectId: string, userId: string): boolean {
    const res = db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(projectId, userId);
    return Number(res.changes) > 0;
  },

  getFiles(projectId: string): ProjectFileRecord[] {
    return db
      .prepare('SELECT * FROM project_files WHERE project_id = ? ORDER BY path ASC')
      .all(projectId) as unknown as ProjectFileRecord[];
  },

  getFile(projectId: string, filePath: string): ProjectFileRecord | undefined {
    return db
      .prepare('SELECT * FROM project_files WHERE project_id = ? AND path = ?')
      .get(projectId, filePath) as ProjectFileRecord | undefined;
  },

  saveFile(projectId: string, filePath: string, content: string, language?: string): ProjectFileRecord {
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const lang = language || inferFileLanguage(cleanPath);
    const size = Buffer.byteLength(content, 'utf8');
    const existing = this.getFile(projectId, cleanPath);

    if (existing) {
      db.prepare(`
        UPDATE project_files
        SET content = ?, language = ?, size_bytes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(content, lang, size, existing.id);
    } else {
      const id = `fil_${uuidv4().slice(0, 10)}`;
      db.prepare(`
        INSERT INTO project_files (id, project_id, path, content, language, size_bytes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, projectId, cleanPath, content, lang, size);
    }

    db.prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(projectId);
    return this.getFile(projectId, cleanPath)!;
  },

  renameFile(projectId: string, oldPath: string, newPath: string): ProjectFileRecord | undefined {
    const cleanOld = oldPath.replace(/\\/g, '/').replace(/^\/+/, '');
    const cleanNew = newPath.replace(/\\/g, '/').replace(/^\/+/, '');
    const existing = this.getFile(projectId, cleanOld);
    if (!existing) return undefined;

    const collision = this.getFile(projectId, cleanNew);
    if (collision && cleanOld !== cleanNew) {
      throw new Error(`A file at "${cleanNew}" already exists.`);
    }

    const lang = inferFileLanguage(cleanNew);
    db.prepare(`
      UPDATE project_files
      SET path = ?, language = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(cleanNew, lang, existing.id);
    db.prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(projectId);
    return this.getFile(projectId, cleanNew);
  },

  deleteFile(projectId: string, filePath: string): boolean {
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const res = db.prepare('DELETE FROM project_files WHERE project_id = ? AND path = ?').run(projectId, cleanPath);
    db.prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(projectId);
    return Number(res.changes) > 0;
  },

  clearFiles(projectId: string): void {
    db.prepare('DELETE FROM project_files WHERE project_id = ?').run(projectId);
  },

  createVersion(projectId: string, summary: string, diffSummary = '') {
    const countRow = db
      .prepare('SELECT COUNT(*) as total FROM project_versions WHERE project_id = ?')
      .get(projectId) as { total: number };
    const versionNum = Number(countRow.total) + 1;
    const id = `ver_${uuidv4().slice(0, 10)}`;
    const files = this.getFiles(projectId).map(f => ({
      path: f.path,
      content: f.content,
      language: f.language
    }));

    db.prepare(`
      INSERT INTO project_versions (id, project_id, version_num, summary, diff_summary, snapshot_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, projectId, versionNum, summary, diffSummary, JSON.stringify(files));

    return { id, version_num: versionNum, summary, diff_summary: diffSummary, created_at: new Date().toISOString() };
  },

  listVersions(projectId: string) {
    return db
      .prepare('SELECT id, project_id, version_num, summary, diff_summary, created_at FROM project_versions WHERE project_id = ? ORDER BY version_num DESC')
      .all(projectId);
  },

  restoreVersion(projectId: string, versionId: string): boolean {
    const row = db
      .prepare('SELECT snapshot_json, version_num FROM project_versions WHERE id = ? AND project_id = ?')
      .get(versionId, projectId) as { snapshot_json: string; version_num: number } | undefined;
    if (!row) return false;

    const files = JSON.parse(row.snapshot_json || '[]') as Array<{ path: string; content: string; language: string }>;
    this.clearFiles(projectId);
    for (const f of files) {
      this.saveFile(projectId, f.path, f.content, f.language);
    }
    this.createVersion(projectId, `Restored to v${row.version_num}`, `${files.length} files restored`);
    return true;
  },

  recordExport(params: {
    projectId: string;
    userId: string;
    exportType: string;
    target?: string;
    status: string;
    details?: Record<string, any>;
  }) {
    const id = `exp_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO export_history (id, project_id, user_id, export_type, target, status, details_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, params.projectId, params.userId, params.exportType, params.target || '', params.status, JSON.stringify(params.details || {}));
    return id;
  },

  listExports(projectId: string) {
    return db
      .prepare('SELECT * FROM export_history WHERE project_id = ? ORDER BY created_at DESC LIMIT 25')
      .all(projectId);
  }
};
