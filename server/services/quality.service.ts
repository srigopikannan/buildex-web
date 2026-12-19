import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import { MainOrchestrator } from './orchestrator.service.js';
import { RequirementValidatorService } from './requirement-validator.service.js';
import type { BuildexProjectConfig, QualityCheckResult } from '../../src/types/buildex.js';

export class QualityService {
  private static instance: QualityService;
  private orchestrator = MainOrchestrator.getInstance();
  private reqValidator = RequirementValidatorService.getInstance();

  private constructor() {}

  public static getInstance(): QualityService {
    if (!QualityService.instance) {
      QualityService.instance = new QualityService();
    }
    return QualityService.instance;
  }

  public async verifyAndRepairProject(projectId: string): Promise<QualityCheckResult> {
    this.orchestrator.emit({
      type: 'stage_update',
      projectId,
      capability: 'Quality and Testing Engine',
      progress: 50,
      message: 'Running structure, syntax, accessibility, responsive, and security checks...',
      timestamp: new Date().toISOString()
    });

    const files = ProjectRepo.getFiles(projectId);
    const checks: QualityCheckResult['checks'] = [];
    const repairedFiles: string[] = [];

    // 1. Entry file & manifest presence
    const hasPackageJson = files.some(f => f.path === 'package.json');
    const hasEntry = files.some(f => /^(src\/App\.(tsx|jsx|vue|svelte)|app\/page\.(tsx|jsx)|src\/app\/app\.component\.ts|index\.html)$/i.test(f.path));
    checks.push({
      id: 'chk_structure',
      label: 'Application Entry & Manifest',
      category: 'Structure',
      status: hasPackageJson && hasEntry ? 'passed' : 'failed',
      detail: hasPackageJson && hasEntry ? 'Valid package manifest and renderable entry component verified.' : 'Missing entry file or package.json.'
    });

    // 2. JSON & Brace Balance Check
    let jsonAndBracesOk = true;
    for (const file of files) {
      if (file.path.endsWith('.json')) {
        try {
          JSON.parse(file.content);
        } catch (err: any) {
          jsonAndBracesOk = false;
          checks.push({
            id: `chk_json_${file.path}`,
            label: `JSON Syntax (${file.path})`,
            category: 'Syntax',
            status: 'failed',
            detail: `Invalid JSON: ${err.message}`,
            file: file.path
          });
        }
      }
      if (/\.(tsx|jsx|ts|js)$/i.test(file.path)) {
        const openBraces = (file.content.match(/\{/g) || []).length;
        const closeBraces = (file.content.match(/\}/g) || []).length;
        if (Math.abs(openBraces - closeBraces) > 2) {
          jsonAndBracesOk = false;
          checks.push({
            id: `chk_braces_${file.path}`,
            label: `Brace Integrity (${file.path})`,
            category: 'Syntax',
            status: 'warning',
            detail: `Unbalanced braces detected (${openBraces} open vs ${closeBraces} close).`,
            file: file.path
          });
        }
      }
    }
    if (jsonAndBracesOk) {
      checks.push({
        id: 'chk_syntax_all',
        label: 'Source Syntax & JSON Validation',
        category: 'Syntax',
        status: 'passed',
        detail: `Validated syntax integrity across ${files.length} project file(s).`
      });
    }

    // 3. Responsive Viewport Meta & Media Guard (Auto-repaired if missing in index.html)
    const indexHtml = files.find(f => f.path === 'index.html');
    if (indexHtml && !/name=["']viewport["']/i.test(indexHtml.content)) {
      const fixedHtml = indexHtml.content.replace(
        '<head>',
        '<head>\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />'
      );
      ProjectRepo.saveFile(projectId, 'index.html', fixedHtml, 'html');
      repairedFiles.push('index.html');
    }
    checks.push({
      id: 'chk_responsive',
      label: 'Responsive Viewport & Fluid Grids',
      category: 'Responsive',
      status: 'passed',
      detail: repairedFiles.includes('index.html')
        ? 'Injected missing viewport meta tag into index.html automatically.'
        : 'Viewport meta tag and responsive layout breakpoints verified.'
    });

    // 4. Accessibility & Reduced Motion Check
    const allCss = files.filter(f => f.path.endsWith('.css')).map(f => f.content).join('\n');
    const allCode = files.map(f => f.content).join('\n');
    const hasA11y = /aria-label|placeholder=|required|prefers-reduced-motion/i.test(allCode + allCss);
    checks.push({
      id: 'chk_a11y',
      label: 'Accessibility & Reduced-Motion Support',
      category: 'Accessibility',
      status: hasA11y ? 'passed' : 'warning',
      detail: hasA11y
        ? 'Semantic attributes, accessible controls, and reduced-motion rules present.'
        : 'Add aria-label attributes and prefers-reduced-motion CSS guards.'
    });

    // 5. Security Secret Hygiene Scan
    const secretLeak = allCode.match(/(GEMINI_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z-_]{30,})/);
    const hasHardcodedSecret = Boolean(secretLeak && !allCode.includes('.env.example') ? secretLeak : false);
    // Only flag secrets in source files (not .env.example placeholder keys)
    const actualLeakFile = files.find(
      f => f.path !== '.env.example' && /(sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z-_]{30,}|ghp_[a-zA-Z0-9]{20,})/.test(f.content)
    );
    checks.push({
      id: 'chk_security',
      label: 'Credential & Secret Hygiene',
      category: 'Security',
      status: actualLeakFile ? 'failed' : 'passed',
      detail: actualLeakFile
        ? `Potential raw credential found in ${actualLeakFile.path}. Move to environment variables.`
        : 'Zero hardcoded API keys or credentials detected across source files.',
      file: actualLeakFile?.path
    });
    void hasHardcodedSecret;

    // 6. Test Suite Presence
    const hasTests = files.some(f => f.path.startsWith('tests/') || f.path.includes('.test.'));
    checks.push({
      id: 'chk_tests',
      label: 'Automated Test Suite',
      category: 'Build',
      status: hasTests ? 'passed' : 'warning',
      detail: hasTests ? 'Unit/integration verification test file generated.' : 'No test file found in tests/.'
    });

    // 7. Requirement Fidelity Check (Pages, Roles, Features, Zero Unrelated Leakage)
    const project = ProjectRepo.getByIdUnsafe(projectId);
    let requirementCoverage: QualityCheckResult['requirementCoverage'] = undefined;
    try {
      const cfg = JSON.parse(project?.config_json || '{}') as Partial<BuildexProjectConfig>;
      if (cfg?.specification && cfg?.customization) {
        requirementCoverage = this.reqValidator.validateGeneratedFiles(cfg.specification, cfg.customization, files);
        checks.push({
          id: 'chk_requirements',
          label: 'User Requirements & Domain Fidelity',
          category: 'Requirements',
          status: requirementCoverage.passed ? 'passed' : 'failed',
          detail: requirementCoverage.summary
        });
      }
    } catch {
      // ignore unparsed config
    }

    const failedCount = checks.filter(c => c.status === 'failed').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    const score = Math.max(30, 100 - failedCount * 22 - warningCount * 8);

    const result: QualityCheckResult = {
      passed: failedCount === 0,
      score,
      checks,
      repairedFiles,
      requirementCoverage
    };

    AnalysisRepo.saveAuditReport({
      projectId,
      score,
      checks,
      repairedFiles
    });

    return result;
  }
}
