import { buildReferenceConsistencyError } from '../../shared/reference-classifier.js';
import { validatePagePlanConsistency } from '../../shared/page-planner.js';
import type {
  BuildexCustomization,
  ProjectSpecification,
  RequirementCoverageReport,
  WebsiteAnalysisReport,
  WebsitePagePlan
} from '../../src/types/buildex.js';

const FORBIDDEN_GENERIC_SAAS_PATTERNS = [
  /Workflow Automation Pipeline/i,
  /Automated Workflow Pipeline/i,
  /Live Team Telemetry/i,
  /Role-Based Access Vault/i,
  /Composable API Gateway/i
];

const FORBIDDEN_EDUCATION_PATTERNS = [
  /Enrolled Courses/i,
  /Pending Assignments/i,
  /Overall Progress/i,
  /Data Structures & Algorithms/i,
  /Database Management Systems/i,
  /Course Progress/i,
  /\bCS301\b/
];

export class RequirementValidatorService {
  private static instance: RequirementValidatorService;

  private constructor() {}

  public static getInstance(): RequirementValidatorService {
    if (!RequirementValidatorService.instance) {
      RequirementValidatorService.instance = new RequirementValidatorService();
    }
    return RequirementValidatorService.instance;
  }

  public validateBeforeGeneration(
    spec: ProjectSpecification,
    customization: BuildexCustomization,
    referenceAnalysis?: WebsiteAnalysisReport,
    pagePlan?: WebsitePagePlan
  ): RequirementCoverageReport {
    const enabledPages = customization.pages.filter(p => p.enabled);
    const enabledPageKeys = enabledPages.map(p => `${p.name} ${p.slug}`.toLowerCase());

    const missingPages = (spec.expectedPages || []).filter(exp => {
      const k = exp.toLowerCase().trim();
      if (!k) return false;
      const slugMatch = `/${k.replace(/[^a-z0-9]+/g, '-')}`;
      return !enabledPageKeys.some(pk => pk.includes(k) || pk.includes(slugMatch));
    });

    const enabledFeaturesList = (customization.features || [])
      .filter(f => f.enabled)
      .map(f => f.name.toLowerCase());
    const combinedUxContext = `${enabledPageKeys.join(' ')} ${enabledFeaturesList.join(' ')} ${JSON.stringify(customization.ux).toLowerCase()}`;

    const missingFeatures = (spec.mainFeatures || []).filter(feat => {
      const words = feat
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(w => w.length >= 4);
      if (words.length === 0) return false;
      return !words.some(w => combinedUxContext.includes(w));
    });

    const missingRoles: string[] = [];
    if (spec.userRoles.length > 1) {
      const hasRoleAwareness =
        enabledFeaturesList.some(f => f.includes('role')) ||
        enabledPages.some(p => (p.roleScope && p.roleScope.length > 0) || /dashboard|login|management/i.test(p.name));
      if (!hasRoleAwareness) {
        missingRoles.push('Multi-role navigation or login flow is not enabled in selected pages/features.');
      }
    }

    const unrelatedLeakage: string[] = [];
    const refMismatch = buildReferenceConsistencyError(referenceAnalysis, spec);
    if (refMismatch) {
      unrelatedLeakage.push(refMismatch);
    }
    if (pagePlan) {
      if (!pagePlan.approved) {
        unrelatedLeakage.push('AI Page Plan must be explicitly approved before generating the final website design.');
      }
      const planCheck = validatePagePlanConsistency(pagePlan, spec);
      if (!planCheck.valid) {
        unrelatedLeakage.push(...planCheck.issues);
      }
    }
    const rawRequestedStr = `${spec.websiteName} ${spec.purpose} ${(spec.expectedPages || []).join(' ')} ${(spec.mainFeatures || []).join(' ')}`.toLowerCase();
    if (
      spec.category !== 'SaaS' &&
      !/\bpricing\b/i.test(rawRequestedStr) &&
      enabledPages.some(p => p.slug === '/pricing')
    ) {
      unrelatedLeakage.push('Pricing page is enabled even though the user specification did not request Pricing.');
    }

    const warnings: string[] = [];
    if (enabledPages.length === 0) {
      warnings.push('No pages are currently enabled. Enable at least one page before generating.');
    }

    const passed = missingPages.length === 0 && unrelatedLeakage.length === 0 && enabledPages.length > 0;
    const summary = passed
      ? `All ${enabledPages.length} selected pages and domain requirements verified.`
      : `Requirement mismatch: ${missingPages.length} missing page(s), ${unrelatedLeakage.length} unrelated element(s).`;

    return {
      passed,
      missingPages,
      missingFeatures,
      missingRoles,
      unrelatedLeakage,
      warnings,
      summary
    };
  }

  public validateGeneratedFiles(
    spec: ProjectSpecification,
    customization: BuildexCustomization,
    files: Array<{ path: string; content: string }>
  ): RequirementCoverageReport {
    const pre = this.validateBeforeGeneration(spec, customization);
    const frontendCode = files
      .filter(f => /\.(tsx|jsx|ts|js|vue|svelte|html)$/i.test(f.path) && !f.path.startsWith('tests/'))
      .map(f => f.content)
      .join('\n');

    const missingPages: string[] = [];
    const enabledPages = customization.pages.filter(p => p.enabled);
    for (const pg of enabledPages) {
      if (!frontendCode.includes(pg.slug) && !frontendCode.includes(pg.name)) {
        missingPages.push(pg.name);
      }
    }

    const missingRoles: string[] = [];
    for (const role of spec.userRoles || []) {
      const token = role.split('/')[0].trim();
      if (token && spec.category === 'Education' && !frontendCode.toLowerCase().includes(token.toLowerCase())) {
        missingRoles.push(role);
      }
    }

    const unrelatedLeakage: string[] = [...pre.unrelatedLeakage];
    if (spec.category !== 'SaaS') {
      for (const rx of FORBIDDEN_GENERIC_SAAS_PATTERNS) {
        if (rx.test(frontendCode)) {
          unrelatedLeakage.push(`Found unrelated generic SaaS copy matching ${rx.source}`);
        }
      }
    }
    if (spec.category !== 'Education') {
      for (const rx of FORBIDDEN_EDUCATION_PATTERNS) {
        if (rx.test(frontendCode)) {
          unrelatedLeakage.push(`Found unrelated Education/LMS copy matching ${rx.source} inside "${spec.category}" project`);
        }
      }
    }

    const missingFeatures = pre.missingFeatures.filter(
      mf => !frontendCode.toLowerCase().includes(mf.split(' ')[0].toLowerCase())
    );

    const passed =
      missingPages.length === 0 &&
      missingRoles.length === 0 &&
      unrelatedLeakage.length === 0;

    return {
      passed,
      missingPages,
      missingFeatures,
      missingRoles,
      unrelatedLeakage,
      warnings: pre.warnings,
      summary: passed
        ? `Verified all ${enabledPages.length} pages, user roles, and domain modules match "${spec.websiteName}".`
        : `Generated code flagged: ${missingPages.length} missing pages, ${missingRoles.length} missing roles, ${unrelatedLeakage.length} unrelated blocks.`
    };
  }
}
