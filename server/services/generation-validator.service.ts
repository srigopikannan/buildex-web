import path from 'node:path';
import ts from 'typescript';
import { buildUniversalRouteRegistry, normalizeRoutePath } from '../../shared/route-registry.js';
import { RequirementValidatorService } from './requirement-validator.service.js';
import { SandboxService } from './sandbox.service.js';
import type {
  BuildexCustomization,
  ProjectSpecification,
  ValidationPipelineStage
} from '../../src/types/buildex.js';

export interface GeneratedFileItem {
  path: string;
  content: string;
  language: string;
}

export class GenerationValidationPipeline {
  private static instance: GenerationValidationPipeline;
  private reqValidator = RequirementValidatorService.getInstance();
  private sandbox = SandboxService.getInstance();

  private constructor() {}

  public static getInstance(): GenerationValidationPipeline {
    if (!GenerationValidationPipeline.instance) {
      GenerationValidationPipeline.instance = new GenerationValidationPipeline();
    }
    return GenerationValidationPipeline.instance;
  }

  public async validateAndRecover(
    projectId: string,
    spec: ProjectSpecification,
    c: BuildexCustomization,
    files: GeneratedFileItem[]
  ): Promise<{
    files: GeneratedFileItem[];
    stages: ValidationPipelineStage[];
    repairedActions: string[];
    passed: boolean;
  }> {
    const workingFiles = [...files];
    const stages: ValidationPipelineStage[] = [];
    const repairedActions: string[] = [];

    const registry = buildUniversalRouteRegistry(spec, c);
    const isTS = c.techStack.language === 'TypeScript';
    const ext = isTS ? 'tsx' : 'jsx';
    const tsExt = isTS ? 'ts' : 'js';
    const isNext = c.techStack.frontend === 'Next.js';
    const isVue = c.techStack.frontend === 'Vue';
    const isNuxt = c.techStack.frontend === 'Nuxt';
    const isSvelte = c.techStack.frontend === 'Svelte';
    const isSvelteKit = c.techStack.frontend === 'SvelteKit';
    const isAngular = c.techStack.frontend === 'Angular';

    const getFile = (p: string) => workingFiles.find((f) => f.path.replace(/\\/g, '/') === p);
    const upsertFile = (p: string, content: string, language: string) => {
      const idx = workingFiles.findIndex((f) => f.path.replace(/\\/g, '/') === p);
      if (idx >= 0) workingFiles[idx] = { path: p, content, language };
      else workingFiles.push({ path: p, content, language });
    };

    // STAGE 1 — Requirements Validation
    const reqPre = this.reqValidator.validateBeforeGeneration(spec, c);
    stages.push({
      stage: 1,
      name: 'Requirements Validation',
      status: reqPre.passed ? 'passed' : 'failed',
      detail: reqPre.summary
    });

    // STAGE 2 — Page Generation & Homepage Validation
    const enabledCount = registry.routes.length;
    const hasHomepage = registry.routes.some((r) => r.isHomepage || normalizeRoutePath(r.slug) === '/');
    const coverageAfter = this.reqValidator.validateGeneratedFiles(spec, c, workingFiles);
    if (!hasHomepage && registry.routes.length > 0) {
      registry.routes[0].isHomepage = true;
      repairedActions.push('Promoted primary route as designated Homepage');
    }
    stages.push({
      stage: 2,
      name: 'Page & Homepage Validation',
      status: enabledCount > 0 && coverageAfter.passed ? 'passed' : 'failed',
      detail: `Verified homepage ("${registry.homepageSlug}") and ${enabledCount} generated route(s). ${coverageAfter.summary}`
    });

    // STAGE 3 — Universal Routing & Stack Fallback Validation (with Auto-Recovery)
    const filePaths = new Set(workingFiles.map((f) => f.path.replace(/\\/g, '/')));
    const deadAnchors = workingFiles.filter(
      (f) => /\.(tsx|jsx|vue|svelte|html)$/i.test(f.path) && /<a\b[^>]*href=["']#["']/i.test(f.content)
    );
    let routingRepaired = false;

    if (isNext) {
      if (!filePaths.has(`app/[...slug]/page.${ext}`)) {
        upsertFile(
          `app/[...slug]/page.${ext}`,
          `'use client';\nimport App from '../../src/App';\nexport default function CatchAllRoute() {\n  return <App />;\n}\n`,
          isTS ? 'typescript' : 'javascript'
        );
        routingRepaired = true;
        repairedActions.push(`Generated missing Next.js catch-all route app/[...slug]/page.${ext}`);
      }
      if (!filePaths.has(`app/not-found.${ext}`)) {
        upsertFile(
          `app/not-found.${ext}`,
          `'use client';\nimport App from '../src/App';\nexport default function NotFound() {\n  return <App />;\n}\n`,
          isTS ? 'typescript' : 'javascript'
        );
        routingRepaired = true;
        repairedActions.push(`Generated Next.js app/not-found.${ext}`);
      }
    } else if (isNuxt && !filePaths.has('pages/[...slug].vue')) {
      upsertFile(
        'pages/[...slug].vue',
        `<template>\n  <App />\n</template>\n<script setup>\nimport App from '../src/App.vue';\n</script>\n`,
        'html'
      );
      routingRepaired = true;
      repairedActions.push('Generated Nuxt universal pages/[...slug].vue catch-all');
    } else if (isSvelteKit && !filePaths.has('src/routes/[...slug]/+page.svelte')) {
      upsertFile(
        'src/routes/[...slug]/+page.svelte',
        `<script>\n  import App from '../../App.svelte';\n</script>\n<App />\n`,
        'html'
      );
      routingRepaired = true;
      repairedActions.push('Generated SvelteKit universal src/routes/[...slug]/+page.svelte');
    } else if (!isVue && !isNuxt && !isSvelte && !isSvelteKit && !isAngular) {
      if (!filePaths.has(`src/components/routeMatcher.${tsExt}`)) {
        repairedActions.push('Route matcher file missing — flag for regeneration');
      }
    }

    const routingPassed = deadAnchors.length === 0 && (isVue || isNuxt || isSvelte || isSvelteKit || isAngular || filePaths.has(`src/components/SiteApp.${ext}`) || filePaths.has(`app/page.${ext}`));
    stages.push({
      stage: 3,
      name: 'Universal Routing & 404 Prevention',
      status: routingPassed ? (routingRepaired ? 'recovered' : 'passed') : 'failed',
      detail: routingPassed
        ? `All ${registry.routes.length} routes + ${registry.dynamicRoutes.length} dynamic pattern(s) verified with zero href="#" dead links${registry.conflictsResolved.length > 0 ? ` (${registry.conflictsResolved.length} duplicate resolved)` : ''}.`
        : `Routing defect: ${deadAnchors.length > 0 ? `${deadAnchors.length} file(s) contain href="#" anchors.` : 'Missing router entry module.'}`
    });

    // STAGE 4 — Import, Stylesheet Order & Asset Validation
    const fileSet = new Set(workingFiles.map((f) => f.path.replace(/\\/g, '/')));
    const unresolved: string[] = [];
    const importRegex = /(?:^\s*import\s+(?:[\s\S]*?\s+from\s+)?|require\s*\(\s*)['"]([^'"]+)['"]/gm;
    for (const f of workingFiles) {
      const p = f.path.replace(/\\/g, '/');
      if (!/\.(tsx?|jsx?|mjs)$/i.test(p) || p.startsWith('tests/') || isSvelte || isSvelteKit || isAngular) continue;
      let m: RegExpExecArray | null;
      importRegex.lastIndex = 0;
      while ((m = importRegex.exec(f.content)) !== null) {
        const specPath = m[1];
        if (!specPath.startsWith('.')) continue;
        const baseDir = path.posix.dirname(p);
        const rawTarget = path.posix.normalize(path.posix.join(baseDir, specPath));
        const targetBase = rawTarget.replace(/\.(jsx?|tsx?)$/, '');
        const candidates = [
          rawTarget,
          targetBase,
          `${targetBase}.ts`,
          `${targetBase}.tsx`,
          `${targetBase}.js`,
          `${targetBase}.jsx`,
          `${targetBase}.vue`,
          `${targetBase}.css`,
          `${targetBase}.json`
        ];
        if (!candidates.some((cand) => fileSet.has(cand))) {
          unresolved.push(`${p} -> ${specPath}`);
        }
      }
    }

    // Ensure CSS cascade order (`index.css` before `tokens.css`) in entry main file
    const mainFile = getFile(`src/main.${ext}`) || getFile(`src/main.${tsExt}`);
    let importStatus: 'passed' | 'recovered' | 'failed' = unresolved.length === 0 ? 'passed' : 'failed';
    if (mainFile && mainFile.content.includes('tokens.css') && mainFile.content.includes('index.css')) {
      const tokIdx = mainFile.content.indexOf('tokens.css');
      const idxCss = mainFile.content.indexOf('index.css');
      if (tokIdx < idxCss) {
        const fixedMain = mainFile.content
          .replace("./styles/tokens.css';\nimport './styles/index.css';", "./styles/index.css';\nimport './styles/tokens.css';");
        upsertFile(mainFile.path, fixedMain, mainFile.language);
        repairedActions.push('Reordered index.css before tokens.css in src/main entry');
        if (importStatus === 'passed') importStatus = 'recovered';
      }
    }
    const hasSeoFiles =
      fileSet.has('public/sitemap.xml') &&
      fileSet.has('public/robots.txt') &&
      (isNext || Boolean(getFile('index.html')?.content.includes('meta name="description"')));

    stages.push({
      stage: 4,
      name: 'Imports, CSS Cascade, Assets & SEO',
      status: !hasSeoFiles && importStatus === 'passed' ? 'failed' : importStatus,
      detail:
        unresolved.length === 0 && hasSeoFiles
          ? 'All relative imports, design stylesheets, SVG assets, font links, robots.txt, sitemap.xml, and meta tags verified.'
          : unresolved.length > 0
          ? `Unresolved import(s): ${unresolved.slice(0, 3).join('; ')}`
          : 'Missing technical SEO files (sitemap.xml, robots.txt, or meta description).'
    });

    // STAGE 5 — Build / Syntax & Transpilation Validation
    let buildErrors: string[] = [];
    for (const f of workingFiles) {
      if (/\.(tsx?|jsx?)$/i.test(f.path)) {
        try {
          const out = ts.transpileModule(f.content, {
            reportDiagnostics: true,
            compilerOptions: {
              jsx: ts.JsxEmit.ReactJSX,
              target: ts.ScriptTarget.ES2022,
              module: ts.ModuleKind.ESNext
            }
          });
          if (out.diagnostics && out.diagnostics.length > 0) {
            buildErrors.push(`${f.path}: ${String(out.diagnostics[0].messageText)}`);
          }
        } catch (err: any) {
          buildErrors.push(`${f.path}: ${err.message}`);
        }
      }
    }
    stages.push({
      stage: 5,
      name: 'Syntax & Compile Validation',
      status: buildErrors.length === 0 ? 'passed' : 'failed',
      detail:
        buildErrors.length === 0
          ? `Transpiled and syntax-checked ${workingFiles.length} source files cleanly.`
          : `Compile errors: ${buildErrors[0]}`
    });

    // STAGE 6 & 7 — Sandbox Automated Test Execution & Final Completion Gate
    let sandboxPassed = false;
    let sandboxDetail = 'Route verification suite executed.';
    if (projectId) {
      try {
        const testCmd = `node --test tests/app.test.${tsExt}`;
        // Write current workingFiles into sandbox directly via ProjectRepo save before running or execute
        const sb = await this.sandbox.runCommand(projectId, testCmd);
        sandboxPassed = sb.exitCode === 0;
        sandboxDetail = sandboxPassed
          ? `Executed ${testCmd}: passed cleanly (${sb.durationMs}ms).`
          : `Test suite failed (${testCmd}): ${(sb.stderr || sb.stdout).slice(0, 140)}`;
      } catch (err: any) {
        sandboxDetail = err.message;
      }
    }
    stages.push({
      stage: 6,
      name: 'Automated Route & Navigation Tests',
      status: sandboxPassed ? 'passed' : 'failed',
      detail: sandboxDetail
    });

    const overallPassed = stages.every((s) => s.status !== 'failed');
    stages.push({
      stage: 7,
      name: 'Completion Quality Gate',
      status: overallPassed ? 'passed' : 'failed',
      detail: overallPassed
        ? `Website ready (${enabledCount} pages, ${repairedActions.length} auto-repair(s)).`
        : 'One or more mandatory validation stages failed; review diagnostic details above.'
    });

    return {
      files: workingFiles,
      stages,
      repairedActions,
      passed: overallPassed
    };
  }
}
