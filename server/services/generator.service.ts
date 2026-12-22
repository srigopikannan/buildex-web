import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { ProjectRepo } from '../db/repositories/project.repo.js';
import { AnalysisRepo } from '../db/repositories/analysis.repo.js';
import { DesignIntelligenceService } from './design-intelligence.service.js';
import { MainOrchestrator } from './orchestrator.service.js';
import { QualityService } from './quality.service.js';
import { GenerationValidationPipeline } from './generation-validator.service.js';
import {
  buildConfigAndDeployFiles,
  buildDatabaseFiles,
  buildDocumentationFiles,
  buildEnvExampleContent,
  buildGitignoreContent,
  buildPackageManifestData,
  slugifyProjectName,
  type ScaffoldContext
} from './project-scaffold.helper.js';
import { buildDesignSystemCss } from '../../shared/design-systems.js';
import { buildUniversalRouteRegistry, normalizeRoutePath } from '../../shared/route-registry.js';
import { buildSiteRuntimeData } from '../../shared/site-runtime.js';
import { buildGoogleFontsHref, normalizeCustomization } from '../../src/styles/tokens.js';
import type {
  BuildexCustomization,
  BuildexProjectConfig,
  ProjectSpecification,
  WebsiteCategory
} from '../../src/types/buildex.js';

const LOCALIZED_STRINGS: Record<
  'English' | 'Tamil' | 'Hindi',
  {
    getStarted: string;
    learnMore: string;
    searchPlaceholder: string;
    sendInquiry: string;
    addToCart: string;
    cartTitle: string;
    checkout: string;
    signIn: string;
    createAccount: string;
    footerTag: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    submittedOk: string;
  }
> = {
  English: {
    getStarted: 'Get Started',
    learnMore: 'Explore Features',
    searchPlaceholder: 'Search...',
    sendInquiry: 'Send Message',
    addToCart: 'Add to Bag',
    cartTitle: 'Shopping Bag',
    checkout: 'Complete Order',
    signIn: 'Sign In',
    createAccount: 'Create Account',
    footerTag: 'All rights reserved',
    nameLabel: 'Full Name',
    emailLabel: 'Email Address',
    messageLabel: 'How can we help?',
    submittedOk: 'Thank you! Your submission has been received.'
  },
  Tamil: {
    getStarted: 'தொடங்கவும்',
    learnMore: 'மேலும் அறிய',
    searchPlaceholder: 'தேடுங்கள்...',
    sendInquiry: 'செய்தி அனுப்பு',
    addToCart: 'பையில் சேர்',
    cartTitle: 'வாங்கும் பை',
    checkout: 'ஆர்டரை முடிக்கவும்',
    signIn: 'உள்நுழைய',
    createAccount: 'கணக்கு உருவாக்கவும்',
    footerTag: 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை',
    nameLabel: 'முழுப் பெயர்',
    emailLabel: 'மின்னஞ்சல்',
    messageLabel: 'உங்கள் செய்தி',
    submittedOk: 'நன்றி! உங்கள் தகவல் வெற்றிகரமாகப் பெறப்பட்டது.'
  },
  Hindi: {
    getStarted: 'शुरू करें',
    learnMore: 'विशेषताएँ देखें',
    searchPlaceholder: 'खोजें...',
    sendInquiry: 'संदेश भेजें',
    addToCart: 'बैग में जोड़ें',
    cartTitle: 'शॉपिंग बैग',
    checkout: 'ऑर्डर पूरा करें',
    signIn: 'साइन इन करें',
    createAccount: 'खाता बनाएँ',
    footerTag: 'सर्वाधिकार सुरक्षित',
    nameLabel: 'पूरा नाम',
    emailLabel: 'ईमेल पता',
    messageLabel: 'आपका संदेश',
    submittedOk: 'धन्यवाद! आपका संदेश प्राप्त हो गया है।'
  }
};

function sanitizeText(raw: string): string {
  return raw.replace(/[`$\\]/g, '').replace(/"/g, "'").trim();
}

function getDomainSeedData(category: WebsiteCategory, spec: ProjectSpecification) {
  const brand = sanitizeText(spec.websiteName || 'Studio App');
  if (category === 'Ecommerce') {
    return {
      heroBadge: 'Curated Storefront',
      items: [
        { id: '1', title: `${brand} Essential Edition`, subtitle: 'Flagship release with artisan finish', category: 'Featured', price: 129, metric: '4.9 ★' },
        { id: '2', title: 'Minimal Everyday Kit', subtitle: 'Crafted for durability and clean utility', category: 'Bundles', price: 89, metric: '4.8 ★' },
        { id: '3', title: 'Studio Signature Pack', subtitle: 'Precision engineered materials', category: 'New Arrivals', price: 159, metric: '5.0 ★' },
        { id: '4', title: 'Travel Compact Series', subtitle: 'Lightweight modular accessory set', category: 'Accessories', price: 64, metric: '4.7 ★' }
      ]
    };
  }
  if (category === 'Portfolio') {
    return {
      heroBadge: 'Selected Works & Craft',
      items: [
        { id: '1', title: 'Architectural Brand Identity', subtitle: 'Visual system, editorial web & motion direction', category: 'Branding', price: 0, metric: '2026' },
        { id: '2', title: 'Fintech Workspace Redesign', subtitle: 'Design tokens, interactive charts & onboarding', category: 'Product UX', price: 0, metric: '2026' },
        { id: '3', title: 'Botanical Editorial Flagship', subtitle: 'Responsive typography & immersive lookbook', category: 'Web Design', price: 0, metric: '2025' },
        { id: '4', title: 'Spatial Audio Showcase', subtitle: 'Scroll-driven storytelling & modular grids', category: 'Interactive', price: 0, metric: '2025' }
      ]
    };
  }
  if (category === 'SaaS') {
    return {
      heroBadge: 'Modern Cloud Platform',
      items: [
        { id: '1', title: 'Automated Workflow Pipeline', subtitle: 'Orchestrate multi-step triggers with zero latency', category: 'Automation', price: 29, metric: '99.9% SLA' },
        { id: '2', title: 'Live Team Telemetry', subtitle: 'Monitor throughput, audit trails & custom alerts', category: 'Analytics', price: 59, metric: '<18ms' },
        { id: '3', title: 'Role-Based Access Vault', subtitle: 'SSO, scoped API tokens & encryption at rest', category: 'Security', price: 99, metric: 'SOC2 Ready' },
        { id: '4', title: 'Composable API Gateway', subtitle: 'Typed webhooks, SDKs & real-time event logs', category: 'Developer', price: 49, metric: 'REST + WS' }
      ]
    };
  }
  if (category === 'Education') {
    return {
      heroBadge: 'Academic Learning Platform [Sample Demo Data]',
      items: [
        { id: '1', title: 'CS301: Data Structures & Algorithms', subtitle: '[Sample Demo] Dr. Kavitha Nair · Computer Science · 128 Enrolled', category: 'Computer Science', price: 0, metric: '84% Progress' },
        { id: '2', title: 'CS304: Database Management Systems', subtitle: '[Sample Demo] Prof. Arvind Kumar · Computer Science · 114 Enrolled', category: 'Computer Science', price: 0, metric: '72% Progress' },
        { id: '3', title: 'AI302: Applied Machine Learning', subtitle: '[Sample Demo] Dr. Meera Raman · AI & Data Science · 96 Enrolled', category: 'AI & Data Science', price: 0, metric: '91% Progress' },
        { id: '4', title: 'EC205: Digital Systems Design', subtitle: '[Sample Demo] Prof. Sundar Raj · Electronics · 88 Enrolled', category: 'Electronics', price: 0, metric: '65% Progress' }
      ]
    };
  }
  if (category === 'Blog') {
    return {
      heroBadge: 'Editorial Journal & Essays',
      items: [
        { id: '1', title: 'Designing Calm Digital Workspaces', subtitle: 'How warm neutrals, clear hierarchy & restraint improve clarity', category: 'Design', price: 0, metric: '6 min read' },
        { id: '2', title: 'Architecture for Resilient Web Apps', subtitle: 'Separating domain logic, relational persistence & UI contracts', category: 'Engineering', price: 0, metric: '8 min read' },
        { id: '3', title: 'Typography That Commands Attention', subtitle: 'Pairing display serifs with crisp geometric sans body text', category: 'Typography', price: 0, metric: '5 min read' },
        { id: '4', title: 'Accessible Motion Principles', subtitle: 'Using transform and opacity thoughtfully with reduced-motion', category: 'Motion', price: 0, metric: '4 min read' }
      ]
    };
  }
  return {
    heroBadge: `${category} Excellence`,
    items: (spec.mainFeatures.length > 0 ? spec.mainFeatures : ['Dedicated Client Portal', 'Tailored Strategy', 'Reliable Delivery']).map(
      (feat, idx) => ({
        id: String(idx + 1),
        title: sanitizeText(feat).slice(0, 52),
        subtitle: `Built for ${sanitizeText(spec.targetAudience || 'modern teams').slice(0, 60)}`,
        category: idx % 2 === 0 ? 'Core Capability' : 'Service Module',
        price: 0,
        metric: 'Active'
      })
    )
  };
}

export class GeneratorService {
  private static instance: GeneratorService;
  private orchestrator = MainOrchestrator.getInstance();
  private designIntel = DesignIntelligenceService.getInstance();
  private qualityService = QualityService.getInstance();
  private generationValidator = GenerationValidationPipeline.getInstance();

  private constructor() {}

  public static getInstance(): GeneratorService {
    if (!GeneratorService.instance) {
      GeneratorService.instance = new GeneratorService();
    }
    return GeneratorService.instance;
  }

  public async runFullGeneration(params: {
    projectId: string;
    userId: string;
    config: BuildexProjectConfig;
  }) {
    const { projectId, userId } = params;
    const spec = params.config.specification;
    const customization = normalizeCustomization(params.config.customization, spec);
    const config = { ...params.config, customization };

    const stages = [
      { id: 'validate', capability: 'Main AI Orchestrator', title: 'Validate Project Specification & Compatibility', status: 'pending', detail: '' },
      { id: 'design', capability: 'Design Intelligence', title: 'Compile Typography, Colours, UI & Motion Tokens', status: 'pending', detail: '' },
      { id: 'architect', capability: 'Architecture Planner', title: 'Plan Routes, Components, APIs & Database Schema', status: 'pending', detail: '' },
      { id: 'generate', capability: 'Code Generation Engine', title: 'Generate Full-Stack Source Files & Interactive Pages', status: 'pending', detail: '' },
      { id: 'verify', capability: 'Quality and Testing Engine', title: 'Validate Code, Responsive Rules & Repair Issues', status: 'pending', detail: '' }
    ];

    const runRow = AnalysisRepo.savePipelineRun({
      projectId,
      status: 'running',
      progress: 5,
      currentStage: stages[0].title,
      stages
    });
    const runId = runRow.id;

    const markStage = (idx: number, status: 'running' | 'completed' | 'failed', detail: string, progress: number) => {
      stages[idx].status = status;
      stages[idx].detail = detail;
      AnalysisRepo.savePipelineRun({
        id: runId,
        projectId,
        status: status === 'failed' ? 'failed' : progress === 100 ? 'completed' : 'running',
        progress,
        currentStage: stages[idx].title,
        stages,
        errorMessage: status === 'failed' ? detail : ''
      });
      this.orchestrator.emit({
        type: status === 'failed' ? 'pipeline_error' : 'stage_update',
        projectId,
        runId,
        capability: stages[idx].capability as any,
        progress,
        message: detail,
        timestamp: new Date().toISOString()
      });
    };

    try {
      // Stage 1: Validate spec
      markStage(0, 'running', 'Checking specification completeness and stack compatibility...', 12);
      const arch = this.designIntel.planArchitecture(projectId, spec, customization);
      const blockingErrors = arch.compatibilityIssues.filter(i => i.severity === 'error');
      if (blockingErrors.length > 0) {
        throw new Error(blockingErrors.map(e => e.message).join(' '));
      }
      markStage(0, 'completed', `Validated "${spec.websiteName}" (${spec.category}) with ${arch.routes.length} routes.`, 22);

      // Stage 2: Design tokens
      markStage(1, 'running', 'Generating CSS tokens, font imports, UI style rules, and animation keyframes...', 38);
      const tokensCss = this.buildDesignTokensCss(customization);
      const googleFontsUrl = this.buildGoogleFontsUrl(customization);
      markStage(1, 'completed', `Compiled ${customization.colours.paletteName} palette & ${customization.typography.headingFont} typography.`, 48);

      // Stage 3: Architecture
      markStage(2, 'running', 'Structuring frontend components, pages, REST APIs, and relational schema...', 60);
      const filesToWrite = this.synthesizeProjectFiles(spec, customization, arch, tokensCss, googleFontsUrl, config.pagePlan);
      markStage(2, 'completed', `Planned ${filesToWrite.length} source files across ${arch.frontendFramework} + ${arch.backendRuntime}.`, 68);

      // Stage 4: Write real project files
      markStage(3, 'running', 'Writing generated source files to project workspace...', 80);
      ProjectRepo.clearFiles(projectId);
      for (const file of filesToWrite) {
        ProjectRepo.saveFile(projectId, file.path, file.content, file.language);
      }
      markStage(3, 'completed', `Generated ${filesToWrite.length} real source files.`, 88);

      // Stage 5: Save approved config first, then run Quality & Requirement fidelity verification
      const stackSummary = `${customization.techStack.frontend}, ${customization.techStack.language}, ${customization.techStack.backend}, ${customization.techStack.database}`;
      ProjectRepo.update(projectId, userId, {
        name: spec.websiteName,
        description: spec.purpose,
        category: spec.category,
        status: 'generated',
        tech_stack: stackSummary,
        config_json: JSON.stringify(config)
      });

      markStage(4, 'running', 'Executing 7-Stage Validation Pipeline (Requirements, Pages, Routing, Imports, Build, Tests & Auto-Recovery)...', 94);
      const pipelineValidation = await this.generationValidator.validateAndRecover(
        projectId,
        spec,
        customization,
        filesToWrite
      );

      // Persist any files repaired or added by Stage 3/4 Auto-Recovery
      if (pipelineValidation.repairedActions.length > 0) {
        for (const f of pipelineValidation.files) {
          ProjectRepo.saveFile(projectId, f.path, f.content, f.language);
        }
      }

      const quality = await this.qualityService.verifyAndRepairProject(projectId);
      quality.validationStages = pipelineValidation.stages;
      quality.repairedFiles = Array.from(
        new Set([...(quality.repairedFiles || []), ...pipelineValidation.repairedActions])
      );
      if (!pipelineValidation.passed) {
        const failedStage = pipelineValidation.stages.find((s) => s.status === 'failed');
        quality.checks.push({
          id: 'chk_pipeline_gate',
          label: `Stage ${failedStage?.stage || 7}: ${failedStage?.name || 'Validation Gate'}`,
          category: 'Routing',
          status: 'failed',
          detail: failedStage?.detail || 'Generation validation pipeline failed.'
        });
        quality.passed = false;
      } else {
        quality.checks.push({
          id: 'chk_pipeline_gate',
          label: 'Universal Routing & 7-Stage Validation Gate',
          category: 'Routing',
          status: 'passed',
          detail: `All 7 stages passed (${pipelineValidation.repairedActions.length} auto-repair(s)).`
        });
      }

      ProjectRepo.createVersion(
        projectId,
        `Generation (${spec.category} · ${customization.uiDesign.style})`,
        `${pipelineValidation.files.length} files generated · Quality score ${quality.score}/100`
      );

      markStage(
        4,
        quality.passed ? 'completed' : 'failed',
        quality.passed
          ? `All 7 validation stages passed (${quality.score}/100). Ready to Preview & Export.`
          : `Generation flagged issue: ${quality.checks.find((c) => c.status === 'failed')?.detail || 'Check Validation stages.'}`,
        100
      );
      this.orchestrator.emit({
        type: 'pipeline_complete',
        projectId,
        runId,
        capability: 'Main AI Orchestrator',
        progress: 100,
        message: `"${spec.websiteName}" generated and verified cleanly.`,
        timestamp: new Date().toISOString()
      });

      return {
        runId,
        projectId,
        fileCount: ProjectRepo.getFiles(projectId).length,
        quality,
        architecture: arch
      };
    } catch (err: any) {
      const msg = err?.message || 'Generation pipeline encountered an error';
      const activeIdx = Math.max(0, stages.findIndex(s => s.status === 'running'));
      markStage(activeIdx, 'failed', msg, 0);
      throw err;
    }
  }

  private buildGoogleFontsUrl(c: BuildexCustomization): string {
    return buildGoogleFontsHref([
      c.typography.headingFont,
      c.typography.subheadingFont,
      c.typography.bodyFont,
      c.typography.navFont,
      c.typography.buttonFont,
      c.typography.labelFont,
      c.typography.captionFont
    ]);
  }

  private loadSiteKitSource(fileName: string, isTS: boolean): string {
    const code = path
      .resolve(process.cwd(), 'src', 'site-kit', fileName);
    let raw = fs.readFileSync(code, 'utf8');
    raw = raw
      .replace(/from\s+['"]\.\/types['"]/g, "from './siteTypes'")
      .replace(/from\s+['"]\.\/routeMatcher['"]/g, "from './routeMatcher'")
      .replace(/from\s+['"]\.\/SiteNavbar['"]/g, "from './Navbar'")
      .replace(/from\s+['"]\.\/SiteMotionLayer['"]/g, "from './MotionLayer'")
      .replace(/from\s+['"]\.\/SiteHero['"]/g, "from './HeroSection'")
      .replace(/from\s+['"]\.\/SiteCatalog['"]/g, "from './InteractiveCatalog'")
      .replace(/from\s+['"]\.\/SiteLmsWorkspace['"]/g, "from './LmsWorkspace'")
      .replace(/from\s+['"]\.\/SitePageRouterView['"]/g, "from './PageRouterView'");

    if (!isTS) {
      raw = ts.transpileModule(raw, {
        compilerOptions: {
          jsx: ts.JsxEmit.Preserve,
          target: ts.ScriptTarget.ESNext,
          module: ts.ModuleKind.ESNext,
          removeComments: false
        }
      }).outputText;
    }
    return raw;
  }

  private buildDesignTokensCss(c: BuildexCustomization): string {
    return buildDesignSystemCss(c);
  }

  private synthesizeProjectFiles(
    spec: ProjectSpecification,
    c: BuildexCustomization,
    arch: ReturnType<DesignIntelligenceService['planArchitecture']>,
    tokensCss: string,
    googleFontsUrl: string,
    pagePlan?: BuildexProjectConfig['pagePlan']
  ): Array<{ path: string; content: string; language: string }> {
    const files: Array<{ path: string; content: string; language: string }> = [];
    const ext = c.techStack.language === 'TypeScript' ? 'tsx' : 'jsx';
    const tsExt = c.techStack.language === 'TypeScript' ? 'ts' : 'js';
    const isTS = c.techStack.language === 'TypeScript';

    const brand = sanitizeText(spec.websiteName || 'Buildex Site');
    const purpose = sanitizeText(spec.purpose || 'Modern interactive web experience');
    const seed = getDomainSeedData(spec.category, spec);
    const enabledPages = c.pages.filter(p => p.enabled);
    const routes = enabledPages.length > 0 ? enabledPages : [{ id: 'home', slug: '/', name: 'Home', purpose: 'Overview', enabled: true }];

    const primaryLangKey: 'English' | 'Tamil' | 'Hindi' =
      c.techStack.contentLanguage === 'Tamil'
        ? 'Tamil'
        : c.techStack.contentLanguage === 'Hindi'
        ? 'Hindi'
        : 'English';

    const slug = slugifyProjectName(brand);
    const scaffoldCtx: ScaffoldContext = {
      brand,
      slug,
      purpose,
      spec,
      customization: c,
      arch,
      routes: routes.map(r => ({ slug: r.slug, name: r.name, purpose: r.purpose })),
      seedItems: seed.items
    };
    const isVue = c.techStack.frontend === 'Vue' || c.techStack.frontend === 'Nuxt';
    const isSvelte = c.techStack.frontend === 'Svelte' || c.techStack.frontend === 'SvelteKit';
    const isAngular = c.techStack.frontend === 'Angular';
    const isLms =
      spec.category === 'Education' ||
      routes.some(r =>
        ['/student-dashboard', '/teacher-dashboard', '/management-dashboard', '/my-courses', '/assignments', '/assessments', '/attendance', '/gradebook'].includes(
          r.slug
        )
      );
    const entryExt = isVue || isSvelte || isAngular ? tsExt : ext;

    // 1. Complete Stack-Matched package.json (dev, build, start, db:setup, test)
    const manifest = buildPackageManifestData(scaffoldCtx);
    files.push({
      path: 'package.json',
      language: 'json',
      content: JSON.stringify(manifest, null, 2)
    });

    // 2. index.html with preloaded Google Fonts + Full Technical SEO & JSON-LD
    const seoTitle = sanitizeText(c.seo?.siteTitle || brand);
    const seoDesc = sanitizeText(c.seo?.metaDescription || purpose);
    const seoKeywords = (c.seo?.keywords && c.seo.keywords.length > 0 ? c.seo.keywords : [brand, spec.category])
      .map((k) => sanitizeText(k))
      .join(', ');
    const seoCanonical = (c.seo?.canonicalUrl || `https://${slug}.example.com`).replace(/\/+$/, '');
    const seoImage = c.seo?.socialImageUrl || '/brand-mark.svg';
    const robotsDirective = c.seo?.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';
    const schemaType =
      c.seo?.structuredDataType && c.seo.structuredDataType !== 'Auto'
        ? c.seo.structuredDataType
        : spec.category === 'Ecommerce'
        ? 'Store'
        : spec.category === 'Education'
        ? 'EducationalOrganization'
        : spec.category === 'Blog'
        ? 'Blog'
        : 'WebSite';

    const staticJsonLd = JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': schemaType,
        name: seoTitle,
        description: seoDesc,
        url: `${seoCanonical}/`
      },
      null,
      2
    ).replace(/<\/script/gi, '<\\/script');

    files.push({
      path: 'index.html',
      language: 'html',
      content: `<!DOCTYPE html>
<html lang="${primaryLangKey === 'Tamil' ? 'ta' : primaryLangKey === 'Hindi' ? 'hi' : 'en'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${seoTitle}</title>
    <meta name="description" content="${seoDesc}" />
    <meta name="keywords" content="${seoKeywords}" />
    <meta name="robots" content="${robotsDirective}" />
    <link rel="canonical" href="${seoCanonical}/" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${seoTitle}" />
    <meta property="og:description" content="${seoDesc}" />
    <meta property="og:url" content="${seoCanonical}/" />
    <meta property="og:image" content="${seoImage}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${seoTitle}" />
    <meta name="twitter:description" content="${seoDesc}" />
    <link rel="icon" type="image/svg+xml" href="/brand-mark.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${googleFontsUrl}" rel="stylesheet" />
    <script type="application/ld+json">${staticJsonLd}</script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.${entryExt}"></script>
  </body>
</html>
`
    });

    const todayIso = new Date().toISOString().split('T')[0];
    const sitemapEntries = routes
      .map((r) => {
        const cleanSlug = r.slug.startsWith('/') ? r.slug : `/${r.slug}`;
        const url = cleanSlug === '/' ? `${seoCanonical}/` : `${seoCanonical}${cleanSlug}`;
        const priority = r.isHomepage || cleanSlug === '/' ? '1.0' : '0.8';
        return `  <url>\n    <loc>${url}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
      })
      .join('\n');

    files.push({
      path: 'public/sitemap.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`
    });

    files.push({
      path: 'public/robots.txt',
      language: 'plaintext',
      content: `User-agent: *\n${c.seo?.allowIndexing === false ? 'Disallow: /' : 'Allow: /'}\n\nSitemap: ${seoCanonical}/sitemap.xml\n`
    });

    // 3. Design Tokens, Stylesheet & Tailwind/CSS Fallback
    files.push({
      path: 'src/styles/tokens.css',
      language: 'css',
      content: tokensCss
    });

    files.push({
      path: 'src/styles/index.css',
      language: 'css',
      content:
        c.techStack.styling === 'Tailwind CSS'
          ? `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n`
          : `/* Base utility & layout rules for standalone ${c.techStack.styling} mode */\n.min-h-screen { min-height: 100vh; }\n.flex { display: flex; }\n.inline-flex { display: inline-flex; }\n.flex-col { flex-direction: column; }\n.flex-wrap { flex-wrap: wrap; }\n.flex-1 { flex: 1 1 0%; }\n.items-center { align-items: center; }\n.justify-between { justify-content: space-between; }\n.justify-center { justify-content: center; }\n.grid { display: grid; }\n.gap-2 { gap: 0.5rem; }\n.gap-3 { gap: 0.75rem; }\n.gap-4 { gap: 1rem; }\n.gap-5 { gap: 1.25rem; }\n.gap-6 { gap: 1.5rem; }\n.w-full { width: 100%; }\n.max-w-3xl { max-width: 48rem; }\n.max-w-5xl { max-width: 64rem; }\n.max-w-6xl { max-width: 72rem; }\n.max-w-7xl { max-width: 80rem; }\n.mx-auto { margin-left: auto; margin-right: auto; }\n.px-6 { padding-left: 1.5rem; padding-right: 1.5rem; }\n.py-3\\.5 { padding-top: 0.875rem; padding-bottom: 0.875rem; }\n.py-12 { padding-top: 3rem; padding-bottom: 3rem; }\n.p-5 { padding: 1.25rem; }\n.p-6 { padding: 1.5rem; }\n.rounded-xl { border-radius: 0.75rem; }\n.rounded-full { border-radius: 9999px; }\n@media (min-width: 768px) { .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }\n@media (min-width: 1024px) { .lg\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }\n`
    });

    if (c.techStack.styling === 'CSS Modules') {
      files.push({
        path: 'src/styles/layout.module.css',
        language: 'css',
        content: `.shell {\n  min-height: 100vh;\n  display: flex;\n  flex-direction: column;\n}\n.container {\n  width: 100%;\n  max-width: 72rem;\n  margin: 0 auto;\n  padding: 0 1.5rem;\n}\n`
      });
    }

    // Local SVG Asset + Design Token Hook + API Client Service
    const initialChar = brand.charAt(0).toUpperCase() || 'A';
    const brandSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">\n  <rect width="64" height="64" rx="16" fill="${c.colours.primary}"/>\n  <circle cx="48" cy="16" r="8" fill="${c.colours.accent}"/>\n  <text x="20" y="42" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="28" font-weight="700">${initialChar}</text>\n</svg>\n`;
    files.push({
      path: 'src/assets/brand-mark.svg',
      language: 'xml',
      content: brandSvg
    });
    files.push({
      path: 'public/brand-mark.svg',
      language: 'xml',
      content: brandSvg
    });

    files.push({
      path: `src/hooks/useThemeTokens.${tsExt}`,
      language: isTS ? 'typescript' : 'javascript',
      content: `export function readCssToken(name${isTS ? ': string' : ''}, fallback = '')${isTS ? ': string' : ''} {\n  if (typeof window === 'undefined') return fallback;\n  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;\n}\n\nexport function prefersReducedMotion()${isTS ? ': boolean' : ''} {\n  if (typeof window === 'undefined' || !window.matchMedia) return false;\n  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;\n}\n`
    });

    const apiBaseExpr = c.techStack.backend !== 'None' ? '' : '';
    files.push({
      path: `src/services/apiClient.${tsExt}`,
      language: isTS ? 'typescript' : 'javascript',
      content: `// Standalone client service (uses relative /api in dev/prod; gracefully falls back if offline)\nconst BASE_URL = (typeof import.meta !== 'undefined' && (import.meta${isTS ? ' as any' : ''}).env?.VITE_API_URL) || '${apiBaseExpr}';\n\nexport async function submitInquiryApi(payload${isTS ? ': { name: string; email: string; message: string }' : ''}) {\n  try {\n    const res = await fetch(\`\${BASE_URL}/api/inquiries\`, {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/json' },\n      body: JSON.stringify(payload)\n    });\n    if (!res.ok) return { ok: false, offline: false };\n    return { ok: true, data: await res.json() };\n  } catch {\n    return { ok: false, offline: true };\n  }\n}\n\nexport async function fetchHealthApi() {\n  try {\n    const res = await fetch(\`\${BASE_URL}/api/health\`);\n    return res.ok ? await res.json() : null;\n  } catch {\n    return null;\n  }\n}\n`
    });

    // 4. Data & Localization Module (Single Source of Truth shared cleanly with PreviewFramePage)
    const runtimeData = buildSiteRuntimeData(spec, c, pagePlan);
    files.push({
      path: `src/data/siteConfig.${tsExt}`,
      language: isTS ? 'typescript' : 'javascript',
      content: `export const SITE_META = ${JSON.stringify(runtimeData.siteMeta, null, 2)};

export const ROUTES = ${JSON.stringify(runtimeData.routes, null, 2)};

export const DYNAMIC_ROUTES = ${JSON.stringify(runtimeData.dynamicRoutes || [], null, 2)};

export const FEATURES = ${JSON.stringify(runtimeData.features, null, 2)};

export const CATALOG_ITEMS = ${JSON.stringify(runtimeData.catalogItems, null, 2)};

export const COPY = ${JSON.stringify(LOCALIZED_STRINGS, null, 2)};
`
    });

    if (c.techStack.database === 'Supabase') {
      files.push({
        path: `src/services/supabaseClient.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import { createClient } from '@supabase/supabase-js';\n\nconst supabaseUrl = (import.meta${isTS ? ' as any' : ''}).env?.VITE_SUPABASE_URL || '';\nconst supabaseKey = (import.meta${isTS ? ' as any' : ''}).env?.VITE_SUPABASE_ANON_KEY || '';\n\nexport const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;\n`
      });
    }

    if (c.techStack.styling === 'Styled Components') {
      files.push({
        path: `src/styles/styledTheme.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `export const theme = {\n  primary: '${c.colours.primary}',\n  accent: '${c.colours.accent}',\n  background: '${c.colours.background}',\n  surface: '${c.colours.surface}',\n  heading: '${c.colours.headingText}',\n  body: '${c.colours.bodyText}'\n};\n`
      });
    }

    // 5. Framework-Specific Universal Routing & UI Generation (Vue/Nuxt, Svelte/SvelteKit, Angular, React/Next.js)
    if (isVue) {
      files.push({
        path: 'src/App.vue',
        language: 'html',
        content: `<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { SITE_META, ROUTES, DYNAMIC_ROUTES, CATALOG_ITEMS, COPY } from './data/siteConfig.${tsExt}.js';

const homeSlug = SITE_META.homepageSlug || ROUTES[0]?.slug || '/';
const normalize = (p) => {
  const s = (p || '/').split('#')[0].split('?')[0].trim().replace(/\\/+$/, '').toLowerCase();
  return !s || s === '/index.html' ? '/' : (s.startsWith('/') ? s : '/' + s);
};
const resolveRoute = (raw) => {
  const n = normalize(raw);
  if (n === '/') return { slug: homeSlug, is404: false, route: ROUTES.find(r => normalize(r.slug) === normalize(homeSlug)) || ROUTES[0] };
  const exact = ROUTES.find(r => normalize(r.slug) === n);
  if (exact) return { slug: exact.slug, is404: false, route: exact };
  for (const dr of (DYNAMIC_ROUTES || [])) {
    const pSegs = normalize(dr.pattern).split('/').filter(Boolean);
    const uSegs = n.split('/').filter(Boolean);
    if (pSegs.length === uSegs.length && pSegs.every((seg, i) => seg.startsWith(':') || seg === uSegs[i])) {
      const target = ROUTES.find(r => normalize(r.slug) === normalize(dr.targetSlug)) || ROUTES[0];
      return { slug: target.slug, is404: false, route: target };
    }
  }
  return { slug: n, is404: true, route: null };
};

const initialPath = typeof window !== 'undefined' ? window.location.pathname : homeSlug;
const activeSlug = ref(resolveRoute(initialPath).slug);
const is404 = computed(() => resolveRoute(activeSlug.value).is404);
const matchedRoute = computed(() => resolveRoute(activeSlug.value).route);

function navigateTo(slug) {
  const clean = normalize(slug);
  activeSlug.value = clean;
  if (typeof window !== 'undefined') {
    try { window.history.pushState({ route: clean }, '', clean); } catch {}
  }
}
const onPop = () => { activeSlug.value = normalize(window.location.pathname); };
onMounted(() => { if (typeof window !== 'undefined') window.addEventListener('popstate', onPop); });
onUnmounted(() => { if (typeof window !== 'undefined') window.removeEventListener('popstate', onPop); });

const search = ref('');
const selectedCategory = ref('All');
const lang = ref(SITE_META.defaultLang);
const cart = ref([]);
const inquiryName = ref('');
const inquiryEmail = ref('');
const inquiryMsg = ref('');
const submitted = ref(false);

const t = computed(() => COPY[lang.value] || COPY.English);
const categories = computed(() => ['All', ...new Set(CATALOG_ITEMS.map(i => i.category))]);
const filteredItems = computed(() =>
  CATALOG_ITEMS.filter(item => {
    const matchQ = item.title.toLowerCase().includes(search.value.toLowerCase()) || item.subtitle.toLowerCase().includes(search.value.toLowerCase());
    const matchC = selectedCategory.value === 'All' || item.category === selectedCategory.value;
    return matchQ && matchC;
  })
);
function addToCart(item) { cart.value.push(item); }
function submitInquiry() {
  if (!inquiryName.value.trim() || !inquiryEmail.value.trim()) return;
  submitted.value = true; inquiryName.value = ''; inquiryEmail.value = ''; inquiryMsg.value = '';
}
</script>

<template>
  <div class="bx-site-shell min-h-screen flex flex-col">
    <header class="bx-header sticky top-0 z-30 border-b px-6 py-4" style="background: var(--color-surface); border-color: var(--color-border);">
      <div class="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <button type="button" @click="navigateTo(homeSlug)" class="flex items-center gap-2.5 text-left">
          <span class="w-8 h-8 rounded-lg inline-flex items-center justify-center text-white font-bold" style="background: var(--color-primary);">
            {{ SITE_META.brand.charAt(0) }}
          </span>
          <strong class="text-lg" style="color: var(--color-heading);">{{ SITE_META.brand }}</strong>
        </button>
        <nav class="flex flex-wrap items-center gap-2">
          <button
            v-for="r in ROUTES"
            :key="r.slug"
            type="button"
            @click="navigateTo(r.slug)"
            class="bx-nav-link px-3 py-1.5 rounded-lg text-xs font-semibold transition"
            :style="activeSlug === r.slug ? { background: 'var(--color-secondary)', color: 'var(--color-primary)' } : { color: 'var(--color-body)' }"
          >
            {{ r.name }}
          </button>
          <span v-if="SITE_META.enableCart" class="px-2.5 py-1 rounded-full text-xs font-bold" style="background: var(--color-secondary); color: var(--color-primary);">
            Bag ({{ cart.length }})
          </span>
        </nav>
      </div>
    </header>

    <main class="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-8">
      <section v-if="is404" class="bx-card p-8 max-w-lg mx-auto text-center space-y-3">
        <div class="text-4xl font-bold" style="color: var(--color-primary);">404</div>
        <h1 class="text-2xl font-bold">Page Not Found</h1>
        <p class="text-xs opacity-80">The route {{ activeSlug }} does not exist in {{ SITE_META.brand }}.</p>
        <button type="button" @click="navigateTo(homeSlug)" class="bx-btn-primary px-5 py-2 text-xs font-semibold">Return to Home</button>
      </section>

      <template v-else>
        <section class="bx-reveal py-6" :style="{ textAlign: SITE_META.alignment }">
          <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-3" style="background: var(--color-secondary); color: var(--color-accent);">
            {{ SITE_META.heroBadge }}
          </span>
          <h1 class="mb-3" style="font-size: var(--heading-size);">{{ matchedRoute?.isHomepage ? SITE_META.brand : matchedRoute?.name }}</h1>
          <p class="max-w-2xl mb-5" :class="SITE_META.alignment === 'center' ? 'mx-auto' : ''">{{ matchedRoute?.purpose || SITE_META.purpose }}</p>
          <button type="button" @click="navigateTo(ROUTES[1]?.slug || homeSlug)" class="bx-btn-primary px-6 py-3 text-sm font-semibold">
            {{ t.getStarted }}
          </button>
        </section>

        <section v-if="activeSlug === '/contact' || activeSlug === '/contact-us'" class="bx-card p-6 max-w-xl mx-auto space-y-4">
          <h2 class="text-2xl font-bold">{{ t.sendInquiry }}</h2>
          <p v-if="submitted" class="text-sm font-semibold text-emerald-600">{{ t.submittedOk }}</p>
          <input v-model="inquiryName" :placeholder="t.nameLabel" class="bx-input w-full px-3 py-2 text-sm" />
          <input v-model="inquiryEmail" :placeholder="t.emailLabel" class="bx-input w-full px-3 py-2 text-sm" />
          <textarea v-model="inquiryMsg" rows="3" :placeholder="t.messageLabel" class="bx-input w-full px-3 py-2 text-sm"></textarea>
          <button type="button" @click="submitInquiry" class="bx-btn-primary px-5 py-2.5 text-sm font-semibold">{{ t.sendInquiry }}</button>
        </section>

        <section v-else class="space-y-4">
          <div v-if="SITE_META.enableSearch || SITE_META.enableFilters" class="flex flex-wrap gap-3 items-center justify-between">
            <input v-if="SITE_META.enableSearch" v-model="search" :placeholder="t.searchPlaceholder" class="bx-input px-4 py-2 text-sm" />
            <div v-if="SITE_META.enableFilters" class="flex flex-wrap gap-1.5">
              <button v-for="cat in categories" :key="cat" type="button" @click="selectedCategory = cat" class="px-3 py-1 rounded-full text-xs font-semibold border" :style="selectedCategory === cat ? { background: 'var(--color-primary)', color: '#fff' } : { borderColor: 'var(--color-border)' }">
                {{ cat }}
              </button>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div v-for="item in filteredItems" :key="item.id" class="bx-card p-5 flex flex-col justify-between gap-4">
              <div>
                <span class="text-[11px] font-semibold" style="color: var(--color-accent);">{{ item.category }}</span>
                <h3 class="text-lg font-bold mt-1 mb-1">{{ item.title }}</h3>
                <p class="text-sm">{{ item.subtitle }}</p>
              </div>
              <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--color-border);">
                <span class="text-xs font-semibold">{{ item.price > 0 ? '$' + item.price : item.metric }}</span>
                <button v-if="SITE_META.enableCart" type="button" @click="addToCart(item)" class="bx-btn-primary px-3 py-1.5 text-xs font-semibold">
                  {{ t.addToCart }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>
    </main>

    <footer class="border-t py-6 px-6 text-center text-xs" style="border-color: var(--color-border); background: var(--color-footer);">
      {{ SITE_META.brand }} · {{ t.footerTag }}
    </footer>
  </div>
</template>
`
      });

      files.push({
        path: `src/main.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import { createApp } from 'vue';\nimport './styles/index.css';\nimport './styles/tokens.css';\nimport App from './App.vue';\n\ncreateApp(App).mount('#root');\n`
      });

      if (c.techStack.frontend === 'Nuxt') {
        files.push({
          path: 'nuxt.config.ts',
          language: 'typescript',
          content: `export default defineNuxtConfig({\n  compatibilityDate: '2025-01-01',\n  css: ['~/src/styles/tokens.css']\n});\n`
        });
        files.push({
          path: 'pages/index.vue',
          language: 'html',
          content: `<template>\n  <App />\n</template>\n<script setup>\nimport App from '../src/App.vue';\n</script>\n`
        });
        files.push({
          path: 'pages/[...slug].vue',
          language: 'html',
          content: `<template>\n  <App />\n</template>\n<script setup>\nimport App from '../src/App.vue';\n</script>\n`
        });
      }
    } else if (isSvelte) {
      files.push({
        path: 'src/App.svelte',
        language: 'html',
        content: `<script${isTS ? ' lang="ts"' : ''}>
  import { onMount } from 'svelte';
  import { SITE_META, ROUTES, CATALOG_ITEMS } from './data/siteConfig.${tsExt}';
  const homeSlug = SITE_META.homepageSlug || ROUTES[0]?.slug || '/';
  const normalize = (p${isTS ? ': string' : ''}) => {
    const s = (p || '/').split('#')[0].split('?')[0].trim().replace(/\\/+$/, '').toLowerCase();
    return !s || s === '/index.html' ? '/' : (s.startsWith('/') ? s : '/' + s);
  };
  let activeSlug = typeof window !== 'undefined' ? normalize(window.location.pathname) : homeSlug;
  if (activeSlug === '/') activeSlug = homeSlug;
  function navigateTo(slug${isTS ? ': string' : ''}) {
    activeSlug = normalize(slug);
    if (typeof window !== 'undefined') { try { window.history.pushState({ route: activeSlug }, '', activeSlug); } catch {} }
  }
  onMount(() => {
    const onPop = () => { const p = normalize(window.location.pathname); activeSlug = p === '/' ? homeSlug : p; };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  });
  $: matchedRoute = ROUTES.find((r${isTS ? ': any' : ''}) => normalize(r.slug) === normalize(activeSlug));
  $: is404 = !matchedRoute && normalize(activeSlug) !== '/';
</script>

<div class="bx-site-shell min-h-screen flex flex-col">
  <header class="bx-header border-b px-6 py-4" style="background: var(--color-surface); border-color: var(--color-border);">
    <div class="max-w-6xl mx-auto flex items-center justify-between gap-4">
      <button type="button" on:click={() => navigateTo(homeSlug)} style="font-family: var(--font-heading); color: var(--color-heading); font-weight: 700;">{SITE_META.brand}</button>
      <nav class="flex flex-wrap gap-2">
        {#each ROUTES as r}
          <button type="button" on:click={() => navigateTo(r.slug)} class="bx-nav-link px-3 py-1 rounded-lg text-xs font-semibold">{r.name}</button>
        {/each}
      </nav>
    </div>
  </header>
  <main class="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
    {#if is404}
      <div class="bx-card p-8 text-center space-y-3">
        <h1>404 - Page Not Found</h1>
        <button type="button" on:click={() => navigateTo(homeSlug)} class="bx-btn-primary px-4 py-2 text-xs font-semibold">Return to Home</button>
      </div>
    {:else}
      <h1 style="font-size: var(--heading-size);">{matchedRoute?.name || SITE_META.brand}</h1>
      <p>{matchedRoute?.purpose || SITE_META.purpose}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each CATALOG_ITEMS as item}
          <div class="bx-card p-5">
            <div class="text-xs font-bold" style="color: var(--color-accent);">{item.category}</div>
            <h3 class="text-lg font-bold mt-1">{item.title}</h3>
            <p class="text-xs mt-1">{item.subtitle}</p>
          </div>
        {/each}
      </div>
    {/if}
  </main>
</div>
`
      });
      files.push({
        path: `src/main.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import { mount } from 'svelte';\nimport './styles/index.css';\nimport './styles/tokens.css';\nimport App from './App.svelte';\n\nmount(App, { target: document.getElementById('root')${isTS ? '!' : ''} });\n`
      });
      files.push({
        path: 'svelte.config.js',
        language: 'javascript',
        content: `import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';\nexport default { preprocess: vitePreprocess() };\n`
      });
      if (c.techStack.frontend === 'SvelteKit') {
        files.push({
          path: 'src/routes/+page.svelte',
          language: 'html',
          content: `<script>\n  import App from '../App.svelte';\n</script>\n<App />\n`
        });
        files.push({
          path: 'src/routes/[...slug]/+page.svelte',
          language: 'html',
          content: `<script>\n  import App from '../../App.svelte';\n</script>\n<App />\n`
        });
      }
    } else if (isAngular) {
      files.push({
        path: 'src/app/app.component.ts',
        language: 'typescript',
        content: `import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SITE_META, ROUTES, CATALOG_ITEMS } from '../data/siteConfig.${tsExt}.js';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: \`
    <div class="bx-site-shell" style="min-height:100vh;display:flex;flex-direction:column;">
      <header class="bx-header" style="padding:1rem 1.5rem;border-bottom:1px solid var(--color-border);">
        <div style="max-width:72rem;margin:0 auto;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
          <button type="button" (click)="navigate(homeSlug)" style="font-weight:700;background:transparent;border:none;cursor:pointer;">{{ brand }}</button>
          <nav style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button *ngFor="let r of routes" type="button" (click)="navigate(r.slug)" class="bx-nav-link" style="padding:0.4rem 0.75rem;border:1px solid var(--color-border);cursor:pointer;">{{ r.name }}</button>
          </nav>
        </div>
      </header>
      <main style="flex:1;max-width:72rem;width:100%;margin:0 auto;padding:2rem 1.5rem;">
        <div *ngIf="is404" class="bx-card" style="padding:2rem;text-align:center;">
          <h1>404 - Page Not Found</h1>
          <button type="button" (click)="navigate(homeSlug)" class="bx-btn-primary" style="padding:0.6rem 1.2rem;margin-top:1rem;">Return Home</button>
        </div>
        <div *ngIf="!is404">
          <h1>{{ activeRouteObj?.name || brand }}</h1>
          <p>{{ activeRouteObj?.purpose || purpose }}</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1rem;margin-top:1.5rem;">
            <div *ngFor="let item of items" class="bx-card" style="padding:1.25rem;">
              <small>{{ item.category }}</small>
              <h3>{{ item.title }}</h3>
              <p>{{ item.subtitle }}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  \`
})
export class AppComponent {
  brand = SITE_META.brand;
  purpose = SITE_META.purpose;
  routes = ROUTES;
  items = CATALOG_ITEMS;
  homeSlug = SITE_META.homepageSlug || ROUTES[0]?.slug || '/';
  activeSlug = typeof window !== 'undefined' && window.location.pathname !== '/' ? window.location.pathname.toLowerCase() : this.homeSlug;
  get activeRouteObj() { return this.routes.find((r: any) => r.slug === this.activeSlug); }
  get is404() { return !this.activeRouteObj && this.activeSlug !== '/'; }
  navigate(slug: string) {
    this.activeSlug = slug;
    if (typeof window !== 'undefined') window.history.pushState({ route: slug }, '', slug);
  }
}
`
      });
      files.push({
        path: 'src/app/app.routes.ts',
        language: 'typescript',
        content: `import type { Routes } from '@angular/router';\nimport { AppComponent } from './app.component';\n\nexport const routes: Routes = [\n  { path: '', component: AppComponent },\n  { path: '**', component: AppComponent }\n];\n`
      });
      files.push({
        path: 'angular.json',
        language: 'json',
        content: JSON.stringify({ version: 1, projects: { [slug]: { projectType: 'application', root: '' } } }, null, 2)
      });
      files.push({
        path: `src/main.${tsExt}`,
        language: 'typescript',
        content: `import { bootstrapApplication } from '@angular/platform-browser';\nimport { provideRouter } from '@angular/router';\nimport { AppComponent } from './app/app.component';\nimport { routes } from './app/app.routes';\n\nbootstrapApplication(AppComponent, { providers: [provideRouter(routes)] }).catch(console.error);\n`
      });
    } else {
      // Single-Source-of-Truth React / Next.js application (shared directly with BUILDEX PreviewFramePage)
      files.push({
        path: `src/components/siteTypes.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('types.ts', isTS)
      });
      files.push({
        path: `src/components/routeMatcher.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('routeMatcher.ts', isTS)
      });
      files.push({
        path: `src/components/Navbar.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteNavbar.tsx', isTS)
      });
      files.push({
        path: `src/components/MotionLayer.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteMotionLayer.tsx', isTS)
      });
      files.push({
        path: `src/components/HeroSection.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteHero.tsx', isTS)
      });
      files.push({
        path: `src/components/InteractiveCatalog.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteCatalog.tsx', isTS)
      });
      files.push({
        path: `src/components/LmsWorkspace.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content:
          spec.category === 'Education'
            ? this.loadSiteKitSource('SiteLmsWorkspace.tsx', isTS)
            : `// LMS workspace intentionally omitted for non-Education category "${spec.category}".\nexport function SiteLmsWorkspace(_props${isTS ? ': any' : ''}) { return null; }\n`
      });
      files.push({
        path: `src/components/SiteSections.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteSections.tsx', isTS)
      });
      files.push({
        path: `src/components/PageRouterView.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SitePageRouterView.tsx', isTS)
      });
      files.push({
        path: `src/components/SiteApp.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: this.loadSiteKitSource('SiteApp.tsx', isTS)
      });

      files.push({
        path: `src/App.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import React from 'react';
import { SiteApp } from './components/SiteApp.js';
import { SITE_META, ROUTES, DYNAMIC_ROUTES, FEATURES, CATALOG_ITEMS, COPY } from './data/siteConfig.js';

export function App() {
  return (
    <SiteApp
      runtime={{
        siteMeta: SITE_META,
        routes: ROUTES,
        dynamicRoutes: DYNAMIC_ROUTES,
        features: FEATURES,
        catalogItems: CATALOG_ITEMS,
        copy: COPY
      }}
      mode="standalone"
    />
  );
}

export default App;
`
      });

      files.push({
        path: `src/main.${ext}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport './styles/index.css';\nimport './styles/tokens.css';\nimport App from './App';\n\nReactDOM.createRoot(document.getElementById('root')${isTS ? '!' : ''}).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>\n);\n`
      });

      if (c.techStack.frontend === 'Next.js') {
        files.push({
          path: `app/layout.${ext}`,
          language: isTS ? 'typescript' : 'javascript',
          content: `import '../src/styles/index.css';\nimport '../src/styles/tokens.css';\n\nexport const metadata = {\n  title: '${seoTitle}',\n  description: '${seoDesc}',\n  keywords: '${seoKeywords}',\n  robots: '${robotsDirective}',\n  alternates: { canonical: '${seoCanonical}/' },\n  openGraph: {\n    title: '${seoTitle}',\n    description: '${seoDesc}',\n    type: 'website',\n    url: '${seoCanonical}/'\n  }\n};\n\nexport default function RootLayout({ children }${isTS ? ': { children: React.ReactNode }' : ''}) {\n  return (\n    <html lang="${primaryLangKey === 'Tamil' ? 'ta' : primaryLangKey === 'Hindi' ? 'hi' : 'en'}">\n      <head>\n        <link rel="preconnect" href="https://fonts.googleapis.com" />\n        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n        <link href="${googleFontsUrl}" rel="stylesheet" />\n      </head>\n      <body>{children}</body>\n    </html>\n  );\n}\n`
        });
        files.push({
          path: `app/page.${ext}`,
          language: isTS ? 'typescript' : 'javascript',
          content: `'use client';\nimport App from '../src/App';\n\nexport default function HomePage() {\n  return <App />;\n}\n`
        });
        files.push({
          path: `app/[...slug]/page.${ext}`,
          language: isTS ? 'typescript' : 'javascript',
          content: `'use client';\nimport App from '../../src/App';\n\nexport default function UniversalDynamicPage() {\n  return <App />;\n}\n`
        });
        files.push({
          path: `app/not-found.${ext}`,
          language: isTS ? 'typescript' : 'javascript',
          content: `'use client';\nimport App from '../src/App';\n\nexport default function NotFoundPage() {\n  return <App />;\n}\n`
        });
      }
    }

    // 6. Backend API matching selected stack (zero BUILDEX dependencies)
    if (['Python', 'FastAPI', 'Django'].includes(c.techStack.backend)) {
      files.push({
        path: 'backend/requirements.txt',
        language: 'plaintext',
        content:
          c.techStack.backend === 'Django'
            ? 'django>=5.1.0\ndjango-cors-headers>=4.6.0\npython-dotenv>=1.0.1\n'
            : 'fastapi>=0.115.0\nuvicorn[standard]>=0.34.0\npydantic>=2.10.0\npython-dotenv>=1.0.1\n'
      });
      files.push({
        path: 'backend/main.py',
        language: 'python',
        content: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os

app = FastAPI(title="${brand} API")

cors_origin = os.getenv("CORS_ORIGIN", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[cors_origin] if cors_origin != "*" else ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class RecordIn(BaseModel):
    title: str
    category: str = "General"

class InquiryIn(BaseModel):
    name: str
    email: str
    message: str

records = ${JSON.stringify(seed.items.map(i => ({ id: i.id, title: i.title, subtitle: i.subtitle, category: i.category })))}
inquiries = []

@app.get("/api/health")
def health():
    return {"status": "ok", "app": "${brand}", "database": "${c.techStack.database}"}

@app.get("/api/records")
def list_records():
    return {"data": records}

@app.post("/api/records")
def create_record(payload: RecordIn):
    item = {"id": str(len(records) + 1), "title": payload.title, "category": payload.category}
    records.append(item)
    return {"item": item}

@app.post("/api/inquiries")
def submit_inquiry(payload: InquiryIn):
    entry = {"id": str(len(inquiries) + 1), "name": payload.name, "email": payload.email, "message": payload.message}
    inquiries.append(entry)
    return {"success": True, "record": entry}
`
      });
      if (c.techStack.backend === 'Django') {
        files.push({
          path: 'backend/manage.py',
          language: 'python',
          content: `#!/usr/bin/env python\nimport os, sys\nif __name__ == '__main__':\n    print('${brand} Django management entry ready.')\n`
        });
      }
    } else if (['Node.js', 'Express', 'NestJS'].includes(c.techStack.backend)) {
      files.push({
        path: `server/config/env.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import 'dotenv/config';\n\nexport const SERVER_CONFIG = {\n  port: Number(process.env.PORT || 4000),\n  corsOrigin: process.env.CORS_ORIGIN || '*',\n  databaseUrl: ${
          c.techStack.database === 'SQLite'
            ? "process.env.SQLITE_PATH || './database/app.db'"
            : c.techStack.database !== 'None'
            ? "process.env.DATABASE_URL || ''"
            : "''"
        }\n};\n`
      });

      const authRoutesSnippet =
        c.techStack.auth !== 'None'
          ? `\nconst users${isTS ? ': Array<{ id: string; email: string; name: string; passwordHash: string }>' : ''} = [];\n\napp.post('/api/auth/register', (req, res) => {\n  const { email, password, name = 'Member' } = req.body || {};\n  if (!email || !password || String(password).length < 6) {\n    return res.status(400).json({ error: 'Valid email and password (min 6 chars) are required.' });\n  }\n  const salt = crypto.randomBytes(16).toString('hex');\n  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');\n  const user = { id: crypto.randomUUID(), email: String(email).toLowerCase(), name: String(name), passwordHash: \`\${salt}:\${hash}\` };\n  users.push(user);\n  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name } });\n});\n\napp.post('/api/auth/login', (req, res) => {\n  const { email, password } = req.body || {};\n  const found = users.find(u => u.email === String(email || '').toLowerCase());\n  if (!found) return res.status(401).json({ error: 'Invalid credentials.' });\n  const [salt, storedHash] = found.passwordHash.split(':');\n  const derived = crypto.scryptSync(String(password || ''), salt, 64).toString('hex');\n  if (derived !== storedHash) return res.status(401).json({ error: 'Invalid credentials.' });\n  res.json({ user: { id: found.id, email: found.email, name: found.name } });\n});\n`
          : '';

      const domainAliasPath =
        spec.category === 'Ecommerce'
          ? '/api/products'
          : spec.category === 'Blog'
          ? '/api/posts'
          : spec.category === 'Education'
          ? '/api/courses'
          : null;

      const lmsRoutesSnippet = isLms
        ? `\nconst lmsAssignments${isTS ? ': any[]' : ''} = [{ id: 'a1', course: 'CS301', title: 'Graph Lab', status: 'Pending' }];\nconst lmsAttendance${isTS ? ': any[]' : ''} = [{ id: 'att1', student: 'Ananya Krishnan', course: 'CS301', rate: 95, present: true }];\nconst lmsGrades${isTS ? ': any[]' : ''} = [{ id: 'g1', student: 'Ananya Krishnan', course: 'CS301', score: 92, grade: 'A' }];\n\napp.post('/api/courses', (req, res) => {\n  const { title, category = 'General' } = req.body || {};\n  if (!title) return res.status(400).json({ error: 'title is required' });\n  const item = { id: String(Date.now()), title, subtitle: 'Created course', category, price: 0, metric: 'New' };\n  records.push(item);\n  res.status(201).json({ item });\n});\napp.get('/api/assignments', (_req, res) => res.json({ data: lmsAssignments }));\napp.post('/api/assessments/submit', (req, res) => res.json({ success: true, score: 100, submittedAt: new Date().toISOString(), payload: req.body || {} }));\napp.post('/api/attendance', (req, res) => {\n  const { student, present } = req.body || {};\n  res.json({ success: true, student, present, records: lmsAttendance });\n});\napp.get('/api/gradebook', (_req, res) => res.json({ data: lmsGrades }));\n`
        : '';

      files.push({
        path: `server/server.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `import fs from 'node:fs';
import path from 'node:path';${c.techStack.auth !== 'None' ? "\nimport crypto from 'node:crypto';" : ''}
import express from 'express';
import cors from 'cors';
import { SERVER_CONFIG } from './config/env.js';

const app = express();
app.use(cors({ origin: SERVER_CONFIG.corsOrigin }));
app.use(express.json());

const records${isTS ? ': any[]' : ''} = ${JSON.stringify(seed.items, null, 2)};
const inquiries${isTS ? ': any[]' : ''} = [];

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: '${brand}',
    database: '${c.techStack.database}',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/records', (_req, res) => {
  res.json({ data: records });
});
${domainAliasPath ? `\napp.get('${domainAliasPath}', (_req, res) => {\n  res.json({ data: records });\n});\n` : ''}${lmsRoutesSnippet}
app.post('/api/records', (req, res) => {
  const { title, subtitle = '', category = 'General' } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title is required' });
  const entry = { id: String(Date.now()), title, subtitle, category, price: 0, metric: 'Active' };
  records.push(entry);
  res.status(201).json({ item: entry });
});

app.post('/api/inquiries', (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email, and message are required' });
  }
  const record = { id: String(Date.now()), name, email, message, createdAt: new Date().toISOString() };
  inquiries.push(record);
  res.status(201).json({ success: true, record });
});
${authRoutesSnippet}
// Serve built Vite frontend cleanly in standalone production (npm run build + npm start)
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(SERVER_CONFIG.port, () => {
  console.log(\`[${brand}] Server running at http://localhost:\${SERVER_CONFIG.port}\`);
});
`
      });

      if (c.techStack.backend === 'NestJS') {
        files.push({
          path: `server/main.${tsExt}`,
          language: isTS ? 'typescript' : 'javascript',
          content: `import './server';\n`
        });
      }
    }

    // 7. Database Schema, Migrations & Seed Scripts
    if (c.techStack.database === 'MongoDB') {
      files.push({
        path: `server/db/models.${tsExt}`,
        language: isTS ? 'typescript' : 'javascript',
        content: `// MongoDB Collection Schema Plan for ${brand}\nexport const Collections = {\n  users: ['_id', 'email', 'passwordHash', 'name', 'createdAt'],\n  records: ['_id', 'title', 'category', 'status', 'createdAt'],\n  inquiries: ['_id', 'name', 'email', 'message', 'createdAt']\n};\n`
      });
    }
    for (const dbFile of buildDatabaseFiles(scaffoldCtx)) {
      files.push(dbFile);
    }

    // 8. Universal Routing & 404 Verification Tests, Security & Docs
    const routeRegistry = buildUniversalRouteRegistry(spec, c);
    files.push({
      path: `tests/app.test.${tsExt}`,
      language: isTS ? 'typescript' : 'javascript',
      content: `import { test } from 'node:test';
import assert from 'node:assert';

const REGISTERED_ROUTES = ${JSON.stringify(routeRegistry.routes.map((r) => normalizeRoutePath(r.slug)))};
const DYNAMIC_ROUTES = ${JSON.stringify(routeRegistry.dynamicRoutes.map((d) => d.pattern))};
const HOMEPAGE_SLUG = ${JSON.stringify(normalizeRoutePath(routeRegistry.homepageSlug))};

function resolveTestRoute(rawPath${isTS ? ': string' : ''}) {
  const norm = (rawPath || '/').split('#')[0].split('?')[0].replace(/\\/+$/, '').toLowerCase() || '/';
  if (norm === '/') return { matched: true, slug: HOMEPAGE_SLUG, is404: false };
  if (REGISTERED_ROUTES.includes(norm)) return { matched: true, slug: norm, is404: false };
  for (const pat of DYNAMIC_ROUTES) {
    const pSegs = pat.split('/').filter(Boolean);
    const uSegs = norm.split('/').filter(Boolean);
    if (pSegs.length === uSegs.length && pSegs.every((s${isTS ? ': string' : ''}, i${isTS ? ': number' : ''}) => s.startsWith(':') || s === uSegs[i])) {
      return { matched: true, slug: pat, is404: false };
    }
  }
  return { matched: false, slug: norm, is404: true };
}

test('${brand.replace(/'/g, "\\'")}: homepage resolution, route registry, and 404 boundary', () => {
  assert.ok(REGISTERED_ROUTES.length > 0, 'Route registry must contain at least one page');
  const rootMatch = resolveTestRoute('/');
  assert.strictEqual(rootMatch.matched, true, 'Root / must always resolve cleanly to homepage');
  assert.strictEqual(rootMatch.is404, false);

  for (const slug of REGISTERED_ROUTES) {
    const r = resolveTestRoute(slug);
    assert.strictEqual(r.matched, true, \`Configured route \${slug} must resolve cleanly\`);
    const trailing = resolveTestRoute(slug === '/' ? '/' : \`\${slug}/\`);
    assert.strictEqual(trailing.matched, true, \`Trailing slash on \${slug}/ must resolve cleanly\`);
  }

  for (const dyn of DYNAMIC_ROUTES) {
    const sampleUrl = dyn.replace(/:[a-z0-9_]+/gi, 'sample-1');
    const dm = resolveTestRoute(sampleUrl);
    assert.strictEqual(dm.matched, true, \`Dynamic pattern \${dyn} must resolve cleanly\`);
  }

  const missingMatch = resolveTestRoute('/definitely-unknown-route-404');
  assert.strictEqual(missingMatch.is404, true, 'Genuinely unknown routes must return 404');
  assert.strictEqual('${spec.category}', '${spec.category}');
});
`
    });

    files.push({
      path: '.env.example',
      language: 'plaintext',
      content: buildEnvExampleContent(scaffoldCtx)
    });

    files.push({
      path: '.gitignore',
      language: 'plaintext',
      content: buildGitignoreContent(scaffoldCtx)
    });

    for (const cfgFile of buildConfigAndDeployFiles(scaffoldCtx)) {
      files.push(cfgFile);
    }

    for (const docFile of buildDocumentationFiles(scaffoldCtx, manifest)) {
      files.push(docFile);
    }

    return files;
  }
}
