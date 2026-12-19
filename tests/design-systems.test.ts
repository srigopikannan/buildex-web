import { describe, expect, it } from 'vitest';
import {
  DESIGN_SYSTEM_META,
  UI_STYLE_NAMES,
  buildDesignSystemCss,
  getDesignSystemKey
} from '../shared/design-systems';
import { buildUniversalRouteRegistry } from '../shared/route-registry';
import { matchSiteRoute } from '../src/site-kit/routeMatcher';
import { buildSiteRuntimeData } from '../shared/site-runtime';
import { getRecommendedCustomization, normalizeCustomization, COLOUR_PALETTES, FONT_OPTIONS, FONT_PAIRING_SUGGESTIONS } from '../src/styles/tokens';
import {
  UX_COMPONENT_CATEGORIES,
  UX_COMPONENT_LIBRARY,
  PREBUILT_UX_STRUCTURES,
  getDefaultUxArchitecture,
  generateAiUxSuggestion
} from '../src/data/uxComponentLibrary';
import { RequirementValidatorService } from '../server/services/requirement-validator.service';
import { requestJson } from '../src/services/api';
import { DEMO_CATEGORIES, DEMO_WEBSITES } from '../src/data/demoWebsites';
import { generateBuildexAiPrompt } from '../shared/prompt-generator';
import { buildDesignSystemFiles } from '../shared/design-system-export';
import type { ProjectSpecification } from '../src/types/buildex';

const SAMPLE_LMS_SPEC: ProjectSpecification = {
  websiteName: 'Sprout Learning Management System',
  category: 'Education',
  purpose: 'Multi-role academic learning workspace for courses, assignments, assessments, attendance, and grades.',
  targetAudience: 'Students, teachers, and college administration',
  userRoles: ['Student', 'Teacher', 'Management / Administrator'],
  mainFeatures: ['Course Management', 'Assignments', 'Assessments', 'Attendance', 'Gradebook'],
  expectedPages: ['Student Dashboard', 'Teacher Dashboard', 'Assignments', 'Assessments', 'Attendance', 'Gradebook', 'Login'],
  designDirection: 'Clean white surfaces with emerald accents',
  uiComponents: ['Sidebar', 'KPI Cards', 'Tables'],
  navigationStructure: 'Role-based sidebar navigation',
  interactions: ['Search', 'Filters', 'Forms', 'Quizzes'],
  backendRequirements: 'REST API',
  databaseRequirements: 'SQLite',
  authenticationRequirements: 'Role-based login',
  technicalPreferences: 'React + TypeScript',
  clarifications: []
};

describe('BUILDEX 15 Visual Design Systems & Single-Source-of-Truth Runtime', () => {
  it('defines all 15 required UI Design Systems cleanly', () => {
    expect(DESIGN_SYSTEM_META).toHaveLength(15);
    expect(UI_STYLE_NAMES).toEqual([
      'Modern Minimal',
      'Glassmorphism',
      'Neumorphism',
      'Bento Grid',
      'Editorial',
      'Luxury',
      'Corporate',
      'Creative',
      'Brutalist',
      'Material Design',
      'Soft UI',
      'Flat Design',
      'Gradient Design',
      'Dashboard UI',
      'Dark Design'
    ]);
  });

  it('produces genuinely distinct CSS layouts, interactions & surface rules across systems', () => {
    const base = getRecommendedCustomization('Education', SAMPLE_LMS_SPEC);
    const outputs = new Map<string, string>();

    for (const styleName of UI_STYLE_NAMES) {
      const cfg = normalizeCustomization({
        ...base,
        uiDesign: { ...base.uiDesign, style: styleName }
      }, SAMPLE_LMS_SPEC);
      const css = buildDesignSystemCss(cfg);
      outputs.set(styleName, css);
      expect(css).toContain(`Active System: ${styleName}`);
    }

    // Ensure every design system generates distinct rules (never identical output)
    expect(new Set(outputs.values()).size).toBe(15);
    expect(outputs.get('Brutalist')).toContain('border-radius: 0px');
    expect(outputs.get('Glassmorphism')).toContain('backdrop-filter: blur(');
    expect(outputs.get('Dark Design')).toContain('#0B0F19');
    expect(outputs.get('Editorial')).toContain('bx-editorial-rule');
    expect(outputs.get('Bento Grid')).toContain('bx-bento-lead');
    expect(getDesignSystemKey('Minimalist SaaS')).toBe('modern-minimal');
  });

  it('preserves user pages, multi-role LMS identity & blocks generic SaaS leakage in runtime', () => {
    const cust = getRecommendedCustomization('Education', SAMPLE_LMS_SPEC);
    cust.pages.push({
      id: 'pg_custom_research',
      slug: '/research-portal',
      name: 'Research Portal',
      purpose: 'Student research labs & thesis uploads',
      enabled: true,
      isCustom: true,
      sections: ['Publication Index', 'Lab Hours'],
      category: 'Custom Pages'
    });

    const runtime = buildSiteRuntimeData(SAMPLE_LMS_SPEC, cust);
    expect(runtime.siteMeta.isLms).toBe(true);
    expect(runtime.siteMeta.userRoles).toContain('Teacher');
    expect(runtime.routes.some(r => r.slug === '/research-portal' && r.isCustom)).toBe(true);
    expect(runtime.routes.some(r => r.slug === '/pricing')).toBe(false);

    const catalogJson = JSON.stringify(runtime.catalogItems);
    expect(catalogJson).not.toMatch(/Workflow Automation Pipeline|Live Team Telemetry|Composable API Gateway/i);

    const validator = RequirementValidatorService.getInstance();
    const report = validator.validateBeforeGeneration(SAMPLE_LMS_SPEC, cust);
    expect(report.passed).toBe(true);
    expect(report.unrelatedLeakage).toHaveLength(0);
  });

  it('prevents 404 on /, handles trailing slashes, dynamic routes, and isolates categories safely', () => {
    // 1. Site whose homepage is NOT literally '/' (e.g. LMS /student-dashboard or Blog /articles)
    const custNoSlash = getRecommendedCustomization('Education', SAMPLE_LMS_SPEC);
    custNoSlash.pages = custNoSlash.pages.filter((p) => p.slug !== '/');
    const regLms = buildUniversalRouteRegistry(SAMPLE_LMS_SPEC, custNoSlash);
    expect(regLms.homepageSlug).toBe('/student-dashboard');
    expect(regLms.dynamicRoutes.some((d) => d.pattern === '/courses/:id')).toBe(true);
    expect(regLms.dynamicRoutes.some((d) => d.pattern === '/products/:id')).toBe(false);

    // Root '/' resolves safely to Homepage WITHOUT 404!
    const rootRes = matchSiteRoute('/', regLms.routes, regLms.dynamicRoutes, regLms.homepageSlug);
    expect(rootRes.matched).toBe(true);
    expect(rootRes.is404).toBe(false);
    expect(rootRes.isHomepage).toBe(true);

    // Trailing slash + uppercase path resolves cleanly
    const trailingRes = matchSiteRoute('/Assignments/', regLms.routes, regLms.dynamicRoutes, regLms.homepageSlug);
    expect(trailingRes.matched).toBe(true);
    expect(trailingRes.is404).toBe(false);
    expect(trailingRes.resolvedSlug).toBe('/assignments');

    // Parameterized course route resolves dynamically
    const dynCourse = matchSiteRoute('/courses/cs301', regLms.routes, regLms.dynamicRoutes, regLms.homepageSlug);
    expect(dynCourse.matched).toBe(true);
    expect(dynCourse.is404).toBe(false);
    expect(dynCourse.params.id).toBe('cs301');

    // Genuinely unknown route triggers proper 404
    const unknownRes = matchSiteRoute('/random-nonexistent-page-404', regLms.routes, regLms.dynamicRoutes, regLms.homepageSlug);
    expect(unknownRes.matched).toBe(false);
    expect(unknownRes.is404).toBe(true);

    // Duplicate route conflict resolves safely instead of silently dropping
    const dupCust = getRecommendedCustomization('Portfolio');
    dupCust.pages.push({ id: 'dup', slug: '/about', name: 'About Duplicate', purpose: 'Duplicate test', enabled: true });
    const regDup = buildUniversalRouteRegistry(
      { ...SAMPLE_LMS_SPEC, category: 'Portfolio', websiteName: 'Studio Folio', expectedPages: [] },
      dupCust
    );
    expect(regDup.conflictsResolved.length).toBeGreaterThan(0);
  });

  it('reads fetch Response bodies once cleanly without throwing stream-already-read errors', async () => {
    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async () => new Response('<html>502 Bad Gateway</html>', { status: 502 })) as any;
      await expect(requestJson('/api/creator/understand', { method: 'POST' })).rejects.toThrow(/Unable to reach BUILDEX backend service/i);

      globalThis.fetch = (async () => new Response('Upstream proxy timeout', { status: 504 })) as any;
      await expect(requestJson('/api/creator/understand', { method: 'POST' })).rejects.toThrow(/Upstream proxy timeout/i);

      globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'Invalid project payload' }), { status: 400 })) as any;
      await expect(requestJson('/api/creator/understand', { method: 'POST' })).rejects.toThrow('Invalid project payload');

      globalThis.fetch = (async () => new Response(JSON.stringify({ ok: true }), { status: 200 })) as any;
      const ok = await requestJson<{ ok: boolean }>('/api/health');
      expect(ok.ok).toBe(true);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('generates SEO config defaults, category-tailored animations, page transitions & floating motion CSS', () => {
    const portfolioCust = getRecommendedCustomization('Portfolio', { ...SAMPLE_LMS_SPEC, category: 'Portfolio', websiteName: 'Aria Visual' });
    expect(portfolioCust.seo?.siteTitle).toBe('Aria Visual');
    expect(portfolioCust.seo?.allowIndexing).toBe(true);
    expect(portfolioCust.animations.floatingElements).toBe(true);

    const css = buildDesignSystemCss(portfolioCust);
    expect(css).toContain('bxPageEnter');
    expect(css).toContain('bxFloatSlow');
    expect(css).toContain('.bx-scroll-item');
    expect(css).toContain('prefers-reduced-motion');
  });

  it('compiles all 8 public landing page live website demos across every required category', () => {
    expect(DEMO_WEBSITES).toHaveLength(8);
    expect(DEMO_WEBSITES.map((d) => d.category)).toEqual(DEMO_CATEGORIES);
    for (const demo of DEMO_WEBSITES) {
      const css = buildDesignSystemCss(demo.customization);
      expect(css.length).toBeGreaterThan(200);
      const runtime = buildSiteRuntimeData(demo.spec, demo.customization);
      expect(runtime.routes.length).toBeGreaterThanOrEqual(4);
      const rootMatch = matchSiteRoute('/', runtime.routes, runtime.dynamicRoutes || [], runtime.siteMeta.homepageSlug || '/');
      expect(rootMatch.is404).toBe(false);
    }
  });

  it('generates personalized AI prompt and strictly 12 reusable design-system-only files', () => {
    const sampleDemo = DEMO_WEBSITES[3]; // Pulsetrack Cloud (Bento Grid)
    const config = {
      sourceType: 'description' as const,
      rawDescription: 'Build Pulsetrack Cloud SaaS telemetry platform.',
      specification: sampleDemo.spec,
      customization: sampleDemo.customization
    };

    const promptV1 = generateBuildexAiPrompt(config, { variant: 0 });
    const promptV2 = generateBuildexAiPrompt(config, { variant: 1 });
    expect(promptV1).toContain('Pulsetrack Cloud');
    expect(promptV1).toContain('Bento Grid');
    expect(promptV1).toContain(sampleDemo.customization.typography.headingFont);
    expect(promptV1).toContain(sampleDemo.customization.colours.primary);
    expect(promptV1).toContain('Responsive Design Requirements');
    expect(promptV1).toContain('Accessibility');
    expect(promptV2).not.toBe(promptV1);

    const files = buildDesignSystemFiles(config);
    const names = Object.keys(files);
    expect(names).toEqual([
      'design-tokens.json',
      'colors.json',
      'typography.json',
      'spacing.json',
      'shadows.json',
      'borders.json',
      'animations.json',
      'components.json',
      'layout-config.json',
      'responsive-config.json',
      'design-system.css',
      'README.md'
    ]);
    for (const [fn, content] of Object.entries(files)) {
      if (fn.endsWith('.json')) {
        expect(() => JSON.parse(content)).not.toThrow();
      }
      expect(content.length).toBeGreaterThan(50);
    }
    expect(files['design-system.css']).toContain('Bento Grid');
    expect(files['colors.json']).toContain(sampleDemo.customization.colours.primary);
    expect(files['README.md']).not.toMatch(/VS Code|Visual Studio Code/i);
  });

  it('provides 18+ colour palettes, expanded MS Word + Google font library, and font pairings', () => {
    expect(COLOUR_PALETTES.length).toBeGreaterThanOrEqual(18);
    expect(FONT_OPTIONS.length).toBeGreaterThanOrEqual(50);
    expect(FONT_PAIRING_SUGGESTIONS.length).toBeGreaterThanOrEqual(6);
    const fontNames = new Set(FONT_OPTIONS.map((f) => f.name));
    expect(fontNames.has('Calibri')).toBe(true);
    expect(fontNames.has('Cambria')).toBe(true);
    expect(fontNames.has('Georgia')).toBe(true);
    expect(fontNames.has('Inter')).toBe(true);
    expect(fontNames.has('JetBrains Mono')).toBe(true);
  });

  it('provides Visual UX Architect library (24 categories, 7 search bars, 13 prebuilt structures) and integrates into runtime/prompt/export', () => {
    expect(UX_COMPONENT_CATEGORIES).toHaveLength(24);
    expect(PREBUILT_UX_STRUCTURES).toHaveLength(13);
    const searchItems = UX_COMPONENT_LIBRARY.filter((c) => c.category === 'Search Bars');
    expect(searchItems.length).toBeGreaterThanOrEqual(7);

    const cust = getRecommendedCustomization('Education', SAMPLE_LMS_SPEC);
    const defaultUx = getDefaultUxArchitecture('Education');
    expect(defaultUx.canvas.desktop.length).toBeGreaterThan(0);

    const aiUx = generateAiUxSuggestion('Student portal with search, filter, and grade table', 'Education', cust.pages);
    expect(aiUx.nodes.length).toBeGreaterThan(0);
    expect(aiUx.notes.length).toBeGreaterThan(0);

    cust.uxArchitecture = {
      ...defaultUx,
      canvas: { desktop: aiUx.nodes, tablet: aiUx.nodes, mobile: aiUx.nodes },
      aiNotes: aiUx.notes
    };
    const runtime = buildSiteRuntimeData(SAMPLE_LMS_SPEC, cust);
    expect(runtime.siteMeta.uxArchitecture?.canvas.desktop.length).toBe(aiUx.nodes.length);

    const config = {
      sourceType: 'description' as const,
      rawDescription: 'Sprout LMS',
      specification: SAMPLE_LMS_SPEC,
      customization: cust
    };
    const prompt = generateBuildexAiPrompt(config);
    expect(prompt).toContain('Visual UX Architecture');
    const files = buildDesignSystemFiles(config);
    const layoutJson = JSON.parse(files['layout-config.json']);
    expect(layoutJson.uxArchitectureLayout?.activeNodes?.length).toBeGreaterThan(0);
  });
});
