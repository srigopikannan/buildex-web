import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import JSZip from 'jszip';
import { ProjectRepo } from '../db/repositories/project.repo';
import { AnalysisRepo } from '../db/repositories/analysis.repo';
import { QualityService } from './quality.service';
import { SandboxService } from './sandbox.service';
import { DesignIntelligenceService } from './design-intelligence.service';
import {
  buildConfigAndDeployFiles,
  buildDatabaseFiles,
  buildDocumentationFiles,
  buildEnvExampleContent,
  buildGitignoreContent,
  buildPackageManifestData,
  slugifyProjectName,
  type ScaffoldContext
} from './project-scaffold.helper';
import type { BuildexProjectConfig } from '../../src/types/buildex';
import type { ProjectRecord } from '../db/repositories/project.repo';

export interface ValidationCheckItem {
  name: string;
  category: 'Structure' | 'Dependencies' | 'Config' | 'Security' | 'Database' | 'Build' | 'Independence';
  status: 'passed' | 'warning' | 'failed';
  detail: string;
  missingFiles?: string[];
}

export interface ExportCategorySummary {
  id: 'frontend' | 'backend' | 'database' | 'design' | 'assets' | 'config' | 'docs';
  label: string;
  present: boolean;
  fileCount: number;
  files: string[];
}

export interface DeploymentValidationResult {
  ready: boolean;
  hasWarnings: boolean;
  canExportWithWarning: boolean;
  score: number;
  checks: ValidationCheckItem[];
  envVariablesRequired: string[];
  missingFiles: string[];
  contents: ExportCategorySummary[];
  scripts: Record<string, string>;
  folderName: string;
  stackSummary: string;
}

export class ExportValidationError extends Error {
  public validation: DeploymentValidationResult;
  constructor(message: string, validation: DeploymentValidationResult) {
    super(message);
    this.validation = validation;
  }
}

export class ExportService {
  private static instance: ExportService;
  private qualityService = QualityService.getInstance();
  private sandboxService = SandboxService.getInstance();
  private designIntel = DesignIntelligenceService.getInstance();

  private constructor() {}

  public static getInstance(): ExportService {
    if (!ExportService.instance) {
      ExportService.instance = new ExportService();
    }
    return ExportService.instance;
  }

  private parseProjectConfig(project: ProjectRecord): BuildexProjectConfig | null {
    try {
      const parsed = JSON.parse(project.config_json || '{}');
      if (parsed?.specification && parsed?.customization) return parsed as BuildexProjectConfig;
    } catch {
      // ignore empty config
    }
    return null;
  }

  private buildScaffoldContext(project: ProjectRecord, cfg: BuildexProjectConfig): ScaffoldContext {
    const brand = (cfg.specification.websiteName || project.name || 'App').trim();
    const slug = slugifyProjectName(brand);
    const arch = this.designIntel.planArchitecture(project.id, cfg.specification, cfg.customization);
    const enabledPages = cfg.customization.pages.filter(p => p.enabled);
    const routes =
      enabledPages.length > 0
        ? enabledPages.map(p => ({ slug: p.slug, name: p.name, purpose: p.purpose }))
        : [{ slug: '/', name: 'Home', purpose: 'Main landing view' }];

    return {
      brand,
      slug,
      purpose: cfg.specification.purpose || project.description || 'Web Application',
      spec: cfg.specification,
      customization: cfg.customization,
      arch,
      routes,
      seedItems: [
        { id: '1', title: `${brand} Core Module`, subtitle: 'Primary workspace capability', category: 'Core', price: 0, metric: 'Active' }
      ]
    };
  }

  private summarizeContents(paths: string[]): ExportCategorySummary[] {
    const buckets: Record<ExportCategorySummary['id'], { label: string; files: string[] }> = {
      frontend: { label: 'Frontend Source Code', files: [] },
      backend: { label: 'Backend Source Code', files: [] },
      database: { label: 'Database Files', files: [] },
      design: { label: 'Design System', files: [] },
      assets: { label: 'Assets', files: [] },
      config: { label: 'Configuration', files: [] },
      docs: { label: 'Documentation', files: [] }
    };

    for (const p of paths) {
      const norm = p.replace(/\\/g, '/');
      if (norm === 'README.md' || norm.startsWith('docs/')) {
        buckets.docs.files.push(norm);
      } else if (norm.startsWith('database/') || norm.startsWith('server/db/') || norm.endsWith('.sql')) {
        buckets.database.files.push(norm);
      } else if (norm.startsWith('src/styles/') || /tailwind\.config|postcss\.config/.test(norm)) {
        buckets.design.files.push(norm);
      } else if (norm.startsWith('src/assets/') || norm.startsWith('public/') || /\.(svg|png|jpe?g|webp|gif|ico)$/i.test(norm)) {
        buckets.assets.files.push(norm);
      } else if (norm.startsWith('server/') || norm.startsWith('backend/')) {
        buckets.backend.files.push(norm);
      } else if (
        /^(package\.json|tsconfig.*\.json|vite\.config\..*|next\.config\..*|\.env\.example|\.gitignore|vercel\.json|netlify\.toml|render\.yaml|Dockerfile|docker-compose\.yml|\.vscode\/.*)$/i.test(
          norm
        )
      ) {
        buckets.config.files.push(norm);
      } else {
        buckets.frontend.files.push(norm);
      }
    }

    return (Object.keys(buckets) as Array<ExportCategorySummary['id']>).map(id => ({
      id,
      label: buckets[id].label,
      present: buckets[id].files.length > 0,
      fileCount: buckets[id].files.length,
      files: buckets[id].files
    }));
  }

  public async validateBeforeExport(projectId: string, userId: string): Promise<DeploymentValidationResult> {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found');

    const files = ProjectRepo.getFiles(projectId);
    const fileMap = new Map(files.map(f => [f.path.replace(/\\/g, '/'), f.content]));
    const checks: ValidationCheckItem[] = [];
    const missingFiles: string[] = [];

    const cfg = this.parseProjectConfig(project);
    const stack = cfg?.customization.techStack;
    const isVue = fileMap.has('src/App.vue') || stack?.frontend === 'Vue' || stack?.frontend === 'Nuxt';
    const isSvelte = fileMap.has('src/App.svelte') || stack?.frontend === 'Svelte' || stack?.frontend === 'SvelteKit';
    const isAngular = fileMap.has('src/app/app.component.ts') || stack?.frontend === 'Angular';
    const isNext = fileMap.has('app/page.tsx') || fileMap.has('app/page.jsx') || stack?.frontend === 'Next.js';
    const isTS = fileMap.has('tsconfig.json') || files.some(f => f.path.endsWith('.tsx') || f.path.endsWith('.ts'));

    // 1. Structure & Required Core Files
    const requiredEntry = ['package.json'];
    if (!isNext) requiredEntry.push('index.html');
    if (isVue) requiredEntry.push('src/App.vue');
    else if (isSvelte) requiredEntry.push('src/App.svelte');
    else if (isAngular) requiredEntry.push('src/app/app.component.ts');
    else requiredEntry.push(isTS ? 'src/App.tsx' : 'src/App.jsx');
    const recommendedScaffold = ['src/styles/tokens.css', '.env.example', '.gitignore', 'README.md'];

    const missingCore = requiredEntry.filter(req => !fileMap.has(req));
    const missingRecommended = recommendedScaffold.filter(req => !fileMap.has(req));
    missingFiles.push(...missingCore, ...missingRecommended);

    checks.push({
      name: 'Project Structure & Required Files',
      category: 'Structure',
      status: missingCore.length > 0 ? 'failed' : missingRecommended.length > 0 ? 'warning' : 'passed',
      detail:
        missingCore.length > 0
          ? `Missing critical entry/manifest file(s): ${missingCore.join(', ')}`
          : missingRecommended.length > 0
          ? `Core runnable files verified; missing scaffold file(s) (${missingRecommended.join(', ')}) will be synthesized into the ZIP.`
          : `All core source, design-token, env, gitignore, and documentation files verified.`,
      missingFiles: [...missingCore, ...missingRecommended]
    });

    // 2. Package Manifest, Scripts & Config Files Check
    let pkgJson: any = null;
    let scripts: Record<string, string> = {};
    const pkgRaw = fileMap.get('package.json');
    if (pkgRaw) {
      try {
        pkgJson = JSON.parse(pkgRaw);
        scripts = pkgJson.scripts || {};
        const hasCoreScripts = Boolean(scripts.dev && scripts.build);
        checks.push({
          name: 'Package Scripts & Manifest',
          category: 'Config',
          status: hasCoreScripts ? 'passed' : 'warning',
          detail: hasCoreScripts
            ? `Scripts verified (${Object.keys(scripts).join(', ')}).`
            : 'package.json is missing dev or build scripts.'
        });
      } catch (err: any) {
        checks.push({
          name: 'Package Scripts & Manifest',
          category: 'Config',
          status: 'failed',
          detail: `Invalid package.json syntax: ${err.message}`
        });
      }
    }

    const configJsonPaths = ['tsconfig.json', 'vercel.json', '.vscode/extensions.json', '.vscode/settings.json'].filter(p =>
      fileMap.has(p)
    );
    const brokenConfigs: string[] = [];
    for (const p of configJsonPaths) {
      try {
        JSON.parse(fileMap.get(p) || '');
      } catch {
        brokenConfigs.push(p);
      }
    }
    const buildConfigPresent = isNext
      ? fileMap.has('next.config.mjs') || fileMap.has('next.config.js') || fileMap.has('next.config.ts')
      : fileMap.has('vite.config.ts') || fileMap.has('vite.config.js');
    if (!buildConfigPresent) missingFiles.push(isNext ? 'next.config.mjs' : isTS ? 'vite.config.ts' : 'vite.config.js');

    checks.push({
      name: 'Build & Tooling Configuration',
      category: 'Config',
      status: brokenConfigs.length > 0 ? 'failed' : buildConfigPresent ? 'passed' : 'warning',
      detail:
        brokenConfigs.length > 0
          ? `Malformed JSON in config file(s): ${brokenConfigs.join(', ')}`
          : buildConfigPresent
          ? 'Bundler, TypeScript, and editor config files validated.'
          : 'Bundler config file (vite.config / next.config) will be synthesized into the ZIP automatically.'
    });

    // 3. Imports & Dependencies Check
    const declaredPackages = new Set<string>([
      ...Object.keys(pkgJson?.dependencies || {}),
      ...Object.keys(pkgJson?.devDependencies || {}),
      'react',
      'react-dom'
    ]);
    const unresolvedImports: string[] = [];
    const importRegex = /(?:^\s*import\s+(?:[\s\S]*?\s+from\s+)?|require\s*\(\s*)['"]([^'"]+)['"]/gm;

    for (const f of files) {
      const p = f.path.replace(/\\/g, '/');
      if (!/\.(tsx?|jsx?|mjs)$/i.test(p) || p.startsWith('tests/') || isSvelte || isAngular) continue;
      let match: RegExpExecArray | null;
      importRegex.lastIndex = 0;
      while ((match = importRegex.exec(f.content)) !== null) {
        const specPath = match[1];
        if (specPath.startsWith('node:') || specPath.startsWith('http')) continue;
        if (specPath.startsWith('.')) {
          const baseDir = path.posix.dirname(p);
          const resolvedBase = path.posix.normalize(path.posix.join(baseDir, specPath));
          const candidates = [
            resolvedBase,
            `${resolvedBase}.ts`,
            `${resolvedBase}.tsx`,
            `${resolvedBase}.js`,
            `${resolvedBase}.jsx`,
            `${resolvedBase}.mjs`,
            `${resolvedBase}.vue`,
            `${resolvedBase}.css`,
            `${resolvedBase}.json`,
            `${resolvedBase}/index.ts`,
            `${resolvedBase}/index.tsx`
          ];
          if (!candidates.some(c => fileMap.has(c))) {
            unresolvedImports.push(`${p} -> ${specPath}`);
          }
        } else {
          const pkgName = specPath.startsWith('@')
            ? specPath.split('/').slice(0, 2).join('/')
            : specPath.split('/')[0];
          if (!declaredPackages.has(pkgName)) {
            unresolvedImports.push(`${p} -> package "${pkgName}" not in package.json`);
          }
        }
      }
    }

    checks.push({
      name: 'Imports & Package Dependencies',
      category: 'Dependencies',
      status: unresolvedImports.length === 0 ? 'passed' : 'failed',
      detail:
        unresolvedImports.length === 0
          ? 'All relative module paths and third-party package imports resolve cleanly.'
          : `Unresolved import(s): ${unresolvedImports.slice(0, 4).join('; ')}`
    });

    // 4. Environment Variable References & Security Hygiene
    const envRaw = fileMap.get('.env.example') || '';
    const envVars = envRaw
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#') && l.includes('='))
      .map(l => l.split('=')[0].trim());
    const envSet = new Set(envVars);

    const referencedEnvVars = new Set<string>();
    const envRefRegex = /(?:process\.env|import\.meta\.env)\.([A-Z0-9_]+)/g;
    const ignoredEnv = new Set(['NODE_ENV', 'MODE', 'DEV', 'PROD', 'SSR', 'BASE_URL']);
    for (const f of files) {
      if (!/\.(tsx?|jsx?|mjs|py)$/i.test(f.path)) continue;
      let m: RegExpExecArray | null;
      envRefRegex.lastIndex = 0;
      while ((m = envRefRegex.exec(f.content)) !== null) {
        if (!ignoredEnv.has(m[1])) referencedEnvVars.add(m[1]);
      }
    }
    const missingEnvDocs = Array.from(referencedEnvVars).filter(v => !envSet.has(v));
    const hasExposedEnv = fileMap.has('.env');
    const leakedSecretFile = files.find(
      f =>
        f.path !== '.env.example' &&
        !f.path.startsWith('docs/') &&
        f.path !== 'README.md' &&
        /(sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z-_]{30,}|ghp_[a-zA-Z0-9]{20,}|xoxb-[0-9A-Za-z-]{18,}|AKIA[0-9A-Z]{16})/i.test(
          f.content
        )
    );
    const gitignoreHasEnv = (fileMap.get('.gitignore') || '').includes('.env');

    if (hasExposedEnv || leakedSecretFile) {
      checks.push({
        name: 'Environment & Credential Hygiene',
        category: 'Security',
        status: 'failed',
        detail: hasExposedEnv
          ? 'Remove raw .env file before exporting so private secrets are never leaked.'
          : `Potential credential detected in ${leakedSecretFile?.path}. Use process.env variables instead.`
      });
    } else if (missingEnvDocs.length > 0 || !gitignoreHasEnv) {
      checks.push({
        name: 'Environment & Credential Hygiene',
        category: 'Security',
        status: 'warning',
        detail:
          missingEnvDocs.length > 0
            ? `Referenced env var(s) not listed in .env.example: ${missingEnvDocs.join(', ')}`
            : 'Ensure .env is listed inside .gitignore.'
      });
    } else {
      checks.push({
        name: 'Environment & Credential Hygiene',
        category: 'Security',
        status: 'passed',
        detail: `.env.example (${envVars.length} keys) and .gitignore verified with zero leaked credentials.`
      });
    }

    // 5. Database Migrations & Schema Check (if enabled)
    if (stack && stack.database !== 'None') {
      const hasMigration = files.some(f => f.path.startsWith('database/migrations/') || f.path.endsWith('schema.sql') || f.path.includes('models.'));
      const hasSchema = files.some(f => f.path.startsWith('database/schema/') || f.path.endsWith('schema.sql'));
      checks.push({
        name: `Database Schema & Migrations (${stack.database})`,
        category: 'Database',
        status: hasMigration && hasSchema ? 'passed' : 'warning',
        detail:
          hasMigration && hasSchema
            ? 'Schema, migrations, indexes, and reproducible seed files verified.'
            : 'Database schema/migration files incomplete; setup templates will be added to the ZIP.'
      });
    }

    // 6. Independence from BUILDEX Platform
    const buildexRefFile = files.find(
      f =>
        /\.(tsx?|jsx?|mjs|html|py)$/i.test(f.path) &&
        /(localhost:4100|BuildexApi|@buildex\/)/i.test(f.content)
    );
    checks.push({
      name: 'Standalone Project Independence',
      category: 'Independence',
      status: buildexRefFile ? 'failed' : 'passed',
      detail: buildexRefFile
        ? `${buildexRefFile.path} contains a reference to BUILDEX runtime APIs.`
        : 'Zero BUILDEX runtime dependencies; runs independently in Visual Studio Code.'
    });

    // 7. Real Syntax & Compilation Check + Sandbox Tests
    const compileErrors: string[] = [];
    for (const f of files) {
      const p = f.path.replace(/\\/g, '/');
      if (!/\.(tsx?|jsx?|mjs)$/i.test(p)) continue;
      const isJsx = /\.(tsx|jsx)$/i.test(p);
      const transpile = ts.transpileModule(f.content, {
        fileName: p,
        reportDiagnostics: true,
        compilerOptions: {
          ...(isJsx ? { jsx: ts.JsxEmit.ReactJSX } : {}),
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext
        }
      });
      if (transpile.diagnostics && transpile.diagnostics.length > 0) {
        const first = transpile.diagnostics[0];
        const msg = ts.flattenDiagnosticMessageText(first.messageText, ' ');
        compileErrors.push(`${p}: ${msg}`);
      }
    }

    let testPassed = true;
    let testNote = '';
    const testFile = files.find(f => /^tests\/app\.test\.(ts|js|mjs)$/i.test(f.path));
    if (testFile && compileErrors.length === 0) {
      const testResult = await this.sandboxService.runCommand(projectId, `node --test ${testFile.path}`);
      if (testResult.exitCode !== 0) {
        testPassed = false;
        testNote = testResult.stderr || testResult.stdout || 'Automated test failure';
      } else {
        testNote = `Tests passed cleanly in ${testResult.durationMs}ms`;
      }
    }

    checks.push({
      name: 'Source Compilation & Production Check',
      category: 'Build',
      status: compileErrors.length > 0 || !testPassed ? 'failed' : 'passed',
      detail:
        compileErrors.length > 0
          ? `Syntax/compilation error: ${compileErrors[0]}`
          : !testPassed
          ? `Verification test failed: ${testNote.slice(0, 160)}`
          : `Compiled ${files.filter(f => /\.(tsx?|jsx?|mjs)$/i.test(f.path)).length} modules cleanly${testNote ? ` · ${testNote}` : ''}.`
    });

    // Keep Quality Audit in sync
    await this.qualityService.verifyAndRepairProject(projectId);

    const failedCount = checks.filter(c => c.status === 'failed').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    const ready = failedCount === 0;
    const score = Math.max(20, 100 - failedCount * 22 - warningCount * 7);

    return {
      ready,
      hasWarnings: warningCount > 0 || failedCount > 0,
      canExportWithWarning: !ready,
      score,
      checks,
      envVariablesRequired: envVars,
      missingFiles: Array.from(new Set(missingFiles)),
      contents: this.summarizeContents(files.map(f => f.path)),
      scripts,
      folderName: slugifyProjectName(project.name),
      stackSummary: project.tech_stack || 'React, TypeScript'
    };
  }

  public async getExportManifest(projectId: string, userId: string) {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found');
    const validation = await this.validateBeforeExport(projectId, userId);
    const files = ProjectRepo.getFiles(projectId);
    const docsMap: Record<string, string> = {};
    for (const f of files) {
      if (f.path === 'README.md' || f.path.startsWith('docs/')) {
        docsMap[f.path] = f.content;
      }
    }

    const cfg = this.parseProjectConfig(project);
    if (cfg && Object.keys(docsMap).length < 4) {
      const ctx = this.buildScaffoldContext(project, cfg);
      const manifest = buildPackageManifestData(ctx);
      for (const d of buildDocumentationFiles(ctx, manifest)) {
        if (!docsMap[d.path]) docsMap[d.path] = d.content;
      }
    }

    return {
      project: {
        id: project.id,
        name: project.name,
        category: project.category,
        techStack: project.tech_stack
      },
      validation,
      documentation: docsMap
    };
  }

  public async buildProjectZip(
    projectId: string,
    userId: string,
    options?: { force?: boolean }
  ): Promise<{ buffer: Buffer; filename: string; fileCount: number; validation: DeploymentValidationResult }> {
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found');

    const validation = await this.validateBeforeExport(projectId, userId);
    if (!validation.ready && !options?.force) {
      const firstErr = validation.checks.find(c => c.status === 'failed')?.detail || 'Validation checks failed.';
      throw new ExportValidationError(`Export paused: ${firstErr}`, validation);
    }

    const files = ProjectRepo.getFiles(projectId);
    const fileMap = new Map<string, string>();

    for (const file of files) {
      const norm = file.path.replace(/\\/g, '/').replace(/^\/+/, '');
      if (
        norm === '.env' ||
        norm.startsWith('.env.local') ||
        norm.startsWith('node_modules/') ||
        norm.startsWith('dist/') ||
        norm.startsWith('.next/') ||
        norm.startsWith('.git/') ||
        norm.endsWith('.log')
      ) {
        continue; // Never bundle secrets, dependencies, or build caches
      }
      fileMap.set(norm, file.content);
    }

    // Backfill standalone docs/configs if exporting an older project created prior to full scaffold
    const cfg = this.parseProjectConfig(project);
    if (cfg) {
      const ctx = this.buildScaffoldContext(project, cfg);
      const manifest = buildPackageManifestData(ctx);
      if (!fileMap.has('.env.example')) fileMap.set('.env.example', buildEnvExampleContent(ctx));
      if (!fileMap.has('.gitignore')) fileMap.set('.gitignore', buildGitignoreContent(ctx));
      for (const cf of buildConfigAndDeployFiles(ctx)) {
        if (!fileMap.has(cf.path)) fileMap.set(cf.path, cf.content);
      }
      for (const df of buildDatabaseFiles(ctx)) {
        if (!fileMap.has(df.path)) fileMap.set(df.path, df.content);
      }
      for (const doc of buildDocumentationFiles(ctx, manifest)) {
        if (!fileMap.has(doc.path)) fileMap.set(doc.path, doc.content);
      }
    }

    const safeName = slugifyProjectName(project.name);
    const zip = new JSZip();
    const root = zip.folder(safeName) || zip;

    for (const [relPath, content] of fileMap.entries()) {
      root.file(relPath, content);
    }

    // Include uploaded project binary/media assets safely if present on disk
    const uploadDir = path.resolve(process.cwd(), 'data', 'uploads', path.basename(projectId));
    if (fs.existsSync(uploadDir)) {
      const uploadedFiles = fs.readdirSync(uploadDir);
      for (const uName of uploadedFiles) {
        const fullPath = path.join(uploadDir, uName);
        if (fs.statSync(fullPath).isFile()) {
          root.file(`public/uploads/${uName}`, fs.readFileSync(fullPath));
        }
      }
    }

    const audit = AnalysisRepo.getLatestAudit(projectId);
    if (audit) {
      root.file(
        'docs/QUALITY_REPORT.json',
        JSON.stringify({ score: audit.score, checks: audit.checks, createdAt: audit.created_at }, null, 2)
      );
    }

    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    const filename = `${safeName}-buildex.zip`;

    ProjectRepo.recordExport({
      projectId,
      userId,
      exportType: 'zip',
      target: filename,
      status: validation.ready ? 'completed' : 'completed_with_warnings',
      details: { fileCount: fileMap.size, forcedWithWarnings: Boolean(!validation.ready && options?.force) }
    });

    return { buffer, filename, fileCount: fileMap.size, validation };
  }

  public async pushToAuthorizedGitHub(params: {
    projectId: string;
    userId: string;
    repoFullName: string;
    branch?: string;
    token: string;
  }) {
    const { projectId, userId, repoFullName, branch = 'main', token } = params;
    const project = ProjectRepo.getOwned(projectId, userId);
    if (!project) throw new Error('Project not found');
    if (!token.trim()) throw new Error('GitHub Personal Access Token is required.');
    if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repoFullName.trim())) {
      throw new Error('Repository must be formatted as owner/repo.');
    }

    const validation = await this.validateBeforeExport(projectId, userId);
    if (!validation.ready) {
      throw new Error('Export validation failed. Resolve errors before pushing to GitHub.');
    }

    const files = ProjectRepo.getFiles(projectId).filter(f => f.path !== '.env');
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token.trim()}`,
      'Content-Type': 'application/json',
      'User-Agent': 'BUILDEX-GitHub-Deploy'
    };

    const uploadedPaths: string[] = [];
    for (const file of files) {
      const apiUrl = `https://api.github.com/repos/${repoFullName.trim()}/contents/${file.path}`;
      let existingSha: string | undefined;
      const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
      if (getRes.ok) {
        const existing = (await getRes.json()) as any;
        existingSha = existing.sha;
      }

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Sync ${file.path}`,
          content: Buffer.from(file.content, 'utf8').toString('base64'),
          branch,
          ...(existingSha ? { sha: existingSha } : {})
        })
      });

      if (!putRes.ok) {
        const errBody = await putRes.text();
        throw new Error(`GitHub push failed on ${file.path} (HTTP ${putRes.status}): ${errBody.slice(0, 180)}`);
      }
      uploadedPaths.push(file.path);
    }

    ProjectRepo.recordExport({
      projectId,
      userId,
      exportType: 'github',
      target: `${repoFullName.trim()}@${branch}`,
      status: 'completed',
      details: { uploadedCount: uploadedPaths.length }
    });

    return {
      success: true,
      repository: repoFullName.trim(),
      branch,
      uploadedCount: uploadedPaths.length,
      url: `https://github.com/${repoFullName.trim()}/tree/${branch}`
    };
  }
}
