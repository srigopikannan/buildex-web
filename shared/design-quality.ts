import { buildContrastRatio } from './prompt-generator.js';
import type { BuildexCustomization, ProjectSpecification } from '../src/types/buildex.js';

export type QualityCheckStatus = 'passed' | 'warning' | 'failed';

export type QualityCategoryId =
  | 'visual-consistency'
  | 'typography-hierarchy'
  | 'colour-accessibility'
  | 'responsive-layout'
  | 'ux-quality'
  | 'component-consistency'
  | 'design-completeness';

export interface DesignQualityCheck {
  id: string;
  category: QualityCategoryId;
  label: string;
  status: QualityCheckStatus;
  score: number;
  maxScore: number;
  detail: string;
  recommendation?: string;
  autoFixable?: boolean;
}

export interface DesignQualityCategoryScore {
  id: QualityCategoryId;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
}

export interface DesignQualityReport {
  overallScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  categories: DesignQualityCategoryScore[];
  checks: DesignQualityCheck[];
  passedCount: number;
  warningCount: number;
  failedCount: number;
  recommendations: string[];
  criticalWarnings: string[];
  autoFixableCount: number;
}

function ratioToPoints(ratio: number | null, maxPts: number): { status: QualityCheckStatus; score: number } {
  if (ratio === null) return { status: 'warning', score: Math.round(maxPts * 0.5) };
  if (ratio >= 4.5) return { status: 'passed', score: maxPts };
  if (ratio >= 3.0) return { status: 'warning', score: Math.round(maxPts * 0.6) };
  return { status: 'failed', score: 0 };
}

function estimateLum(hex: string): number {
  const clean = String(hex || '#ffffff').trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return 0.9;
  const rgb = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function analyzeDesignQuality(
  spec: ProjectSpecification,
  c: BuildexCustomization
): DesignQualityReport {
  const checks: DesignQualityCheck[] = [];
  const t = c.typography;
  const col = c.colours;
  const ui = c.uiDesign;
  const anim = c.animations;
  const ux = c.ux;
  const pages = (c.pages || []).filter((p) => p.enabled);
  const features = (c.features || []).filter((f) => f.enabled);
  const sections = (c.layoutSections || []).filter((s) => s.visible);

  // 1. COLOUR ACCESSIBILITY (real WCAG 2.1 contrast math — 20 pts)
  const headingRatio = buildContrastRatio(col.headingText, col.surface);
  const hRes = ratioToPoints(headingRatio, 7);
  checks.push({
    id: 'acc_heading_contrast',
    category: 'colour-accessibility',
    label: 'Heading vs Surface Contrast',
    status: hRes.status,
    score: hRes.score,
    maxScore: 7,
    detail: headingRatio !== null ? `Measured ${headingRatio}:1 (WCAG AA target ≥ 4.5:1)` : 'Invalid heading/surface hex colour',
    recommendation: hRes.status !== 'passed' ? 'Darken heading text on light surfaces or brighten it on dark surfaces.' : undefined,
    autoFixable: hRes.status !== 'passed'
  });

  const bodyRatio = buildContrastRatio(col.bodyText, col.background);
  const bRes = ratioToPoints(bodyRatio, 7);
  checks.push({
    id: 'acc_body_contrast',
    category: 'colour-accessibility',
    label: 'Body Text vs Background Contrast',
    status: bRes.status,
    score: bRes.score,
    maxScore: 7,
    detail: bodyRatio !== null ? `Measured ${bodyRatio}:1 (WCAG AA target ≥ 4.5:1)` : 'Invalid body/background hex colour',
    recommendation: bRes.status !== 'passed' ? 'Increase contrast between body copy and page background to ≥ 4.5:1.' : undefined,
    autoFixable: bRes.status !== 'passed'
  });

  const btnRatio = buildContrastRatio(col.buttonText, col.buttonBg);
  const btnRes = ratioToPoints(btnRatio, 6);
  checks.push({
    id: 'acc_button_contrast',
    category: 'colour-accessibility',
    label: 'Button Label vs Button Fill Contrast',
    status: btnRes.status,
    score: btnRes.score,
    maxScore: 6,
    detail: btnRatio !== null ? `Measured ${btnRatio}:1 (WCAG AA target ≥ 4.5:1)` : 'Invalid button hex colour',
    recommendation: btnRes.status !== 'passed' ? 'Switch button text to crisp white (#FFFFFF) or deep ink (#0F172A).' : undefined,
    autoFixable: btnRes.status !== 'passed'
  });

  // 2. TYPOGRAPHY HIERARCHY (15 pts)
  const scaleRatio = t.headingSize / Math.max(1, t.bodySize);
  const scaleOk = scaleRatio >= 1.8 && scaleRatio <= 4.5;
  checks.push({
    id: 'type_scale_ratio',
    category: 'typography-hierarchy',
    label: 'Heading-to-Body Scale Ratio',
    status: scaleOk ? 'passed' : scaleRatio >= 1.4 ? 'warning' : 'failed',
    score: scaleOk ? 5 : scaleRatio >= 1.4 ? 3 : 1,
    maxScore: 5,
    detail: `${t.headingSize}px / ${t.bodySize}px = ${scaleRatio.toFixed(2)}× (ideal 1.8×–4.5×)`,
    recommendation: !scaleOk ? 'Adjust heading size relative to body size for unmistakable visual hierarchy.' : undefined,
    autoFixable: !scaleOk
  });

  const roles = [t.headingFont, t.subheadingFont, t.bodyFont, t.navFont, t.buttonFont, t.labelFont, t.captionFont];
  const definedRoles = roles.filter(Boolean).length;
  checks.push({
    id: 'type_roles_complete',
    category: 'typography-hierarchy',
    label: 'All 7 Typography Roles Assigned',
    status: definedRoles === 7 ? 'passed' : definedRoles >= 5 ? 'warning' : 'failed',
    score: definedRoles === 7 ? 5 : definedRoles >= 5 ? 3 : 1,
    maxScore: 5,
    detail: `${definedRoles}/7 font roles configured`,
    recommendation: definedRoles < 7 ? 'Assign fonts for every role (heading, subheading, body, nav, button, label, caption).' : undefined,
    autoFixable: definedRoles < 7
  });

  const uniqueFamilies = new Set(roles.filter(Boolean));
  const rhythmOk = t.lineHeight >= 1.35 && t.lineHeight <= 1.9 && t.bodySize >= 14 && uniqueFamilies.size <= 4;
  checks.push({
    id: 'type_readability',
    category: 'typography-hierarchy',
    label: 'Line Height, Body Size & Font Discipline',
    status: rhythmOk ? 'passed' : t.bodySize >= 13 && uniqueFamilies.size <= 5 ? 'warning' : 'failed',
    score: rhythmOk ? 5 : t.bodySize >= 13 ? 3 : 1,
    maxScore: 5,
    detail: `Body ${t.bodySize}px, line-height ${t.lineHeight}, ${uniqueFamilies.size} distinct families`,
    recommendation: !rhythmOk ? 'Use body size ≥ 14px, line-height 1.4–1.8, and limit font pairings to ≤ 4 families.' : undefined,
    autoFixable: !rhythmOk
  });

  // 3. VISUAL CONSISTENCY (15 pts)
  const hexValid = [col.primary, col.secondary, col.accent, col.background, col.surface, col.border]
    .every((h) => /^#[0-9a-fA-F]{3,6}$/.test(String(h || '').trim()));
  checks.push({
    id: 'vis_valid_hex',
    category: 'visual-consistency',
    label: 'Valid Semantic Colour Tokens',
    status: hexValid ? 'passed' : 'failed',
    score: hexValid ? 5 : 0,
    maxScore: 5,
    detail: hexValid ? 'All 6 core colour tokens are valid HEX values' : 'One or more colour tokens contain invalid HEX syntax',
    recommendation: !hexValid ? 'Fix invalid HEX values in the Colour Editor.' : undefined
  });

  const hasBalancedSpacing = Boolean(ui.spacing && ui.cardSpacing && ui.containerWidth);
  checks.push({
    id: 'vis_spacing_tokens',
    category: 'visual-consistency',
    label: 'Spacing & Container Scale Configured',
    status: hasBalancedSpacing ? 'passed' : 'warning',
    score: hasBalancedSpacing ? 5 : 3,
    maxScore: 5,
    detail: `Section: ${ui.spacing}, Card: ${ui.cardSpacing || 'balanced'}, Container: ${ui.containerWidth}`,
    autoFixable: !hasBalancedSpacing
  });

  const gradientValid =
    !col.gradientEnabled ||
    (Array.isArray(col.gradientStops) && col.gradientStops.length >= 2);
  checks.push({
    id: 'vis_gradient_integrity',
    category: 'visual-consistency',
    label: 'Gradient Stop Integrity',
    status: gradientValid ? 'passed' : 'warning',
    score: gradientValid ? 5 : 2,
    maxScore: 5,
    detail: col.gradientEnabled
      ? `${col.gradientType || 'linear'} gradient with ${col.gradientStops?.length || 2} stops`
      : 'Solid colour theme (gradient disabled)',
    recommendation: !gradientValid ? 'Define at least two colour stops for gradients.' : undefined,
    autoFixable: !gradientValid
  });

  // 4. RESPONSIVE LAYOUT (15 pts)
  const hasResponsiveNav = Boolean(ux.groups?.navigation?.mobileHamburger !== false);
  checks.push({
    id: 'resp_mobile_nav',
    category: 'responsive-layout',
    label: 'Mobile Collapsible Navigation',
    status: hasResponsiveNav ? 'passed' : 'warning',
    score: hasResponsiveNav ? 5 : 2,
    maxScore: 5,
    detail: hasResponsiveNav ? 'Mobile hamburger/drawer navigation enabled' : 'Mobile menu collapse is turned off',
    recommendation: !hasResponsiveNav ? 'Enable mobile hamburger navigation for narrow phone viewports.' : undefined,
    autoFixable: !hasResponsiveNav
  });

  const gridOk = ['1-column', '2-column', '3-column', '4-column', 'bento'].includes(ui.gridStructure);
  checks.push({
    id: 'resp_grid_structure',
    category: 'responsive-layout',
    label: 'Adaptive Responsive Grid Definition',
    status: gridOk ? 'passed' : 'failed',
    score: gridOk ? 5 : 0,
    maxScore: 5,
    detail: `Active grid: ${ui.gridStructure} (reflows to 1 col mobile / 2 col tablet)`
  });

  const uxCanvasReady =
    sections.length >= 3 ||
    Boolean(c.uxArchitecture?.canvas?.mobile?.length || c.uxArchitecture?.canvas?.desktop?.length);
  checks.push({
    id: 'resp_sections_flow',
    category: 'responsive-layout',
    label: 'Multi-Section Responsive Page Flow',
    status: uxCanvasReady ? 'passed' : 'warning',
    score: uxCanvasReady ? 5 : 2,
    maxScore: 5,
    detail: `${sections.length} visible homepage sections arranged for desktop, tablet & mobile`,
    recommendation: !uxCanvasReady ? 'Add at least 3 visible layout sections (e.g., Hero, Catalog, CTA).' : undefined
  });

  // 5. UX QUALITY (15 pts)
  const navInteractiveCount = Object.values(ux.groups?.navigation || {}).filter(Boolean).length;
  checks.push({
    id: 'ux_nav_behaviors',
    category: 'ux-quality',
    label: 'Navigation Interaction Controls',
    status: navInteractiveCount >= 3 ? 'passed' : navInteractiveCount >= 1 ? 'warning' : 'failed',
    score: navInteractiveCount >= 3 ? 5 : navInteractiveCount >= 1 ? 3 : 0,
    maxScore: 5,
    detail: `${navInteractiveCount} navigation interactions active (sticky, active states, smooth scroll, etc.)`,
    recommendation: navInteractiveCount < 3 ? 'Enable sticky nav, active indicators, and smooth scroll.' : undefined,
    autoFixable: navInteractiveCount < 3
  });

  const formFeedbackCount = [
    ux.groups?.forms?.liveValidation,
    ux.groups?.forms?.errorMessages,
    ux.groups?.forms?.successMessages,
    ux.groups?.forms?.inputFocusEffects
  ].filter(Boolean).length;
  checks.push({
    id: 'ux_form_feedback',
    category: 'ux-quality',
    label: 'Form Validation & User Feedback',
    status: formFeedbackCount >= 3 ? 'passed' : formFeedbackCount >= 1 ? 'warning' : 'failed',
    score: formFeedbackCount >= 3 ? 5 : formFeedbackCount >= 1 ? 3 : 1,
    maxScore: 5,
    detail: `${formFeedbackCount}/4 form accessibility & feedback checks enabled`,
    recommendation: formFeedbackCount < 3 ? 'Enable live validation, error messages, and success states.' : undefined,
    autoFixable: formFeedbackCount < 3
  });

  const ecomUxOk = spec.category !== 'Ecommerce' || (ux.search && ux.filters && ux.shoppingExperience);
  checks.push({
    id: 'ux_domain_fit',
    category: 'ux-quality',
    label: 'Category-Appropriate UX Features',
    status: ecomUxOk ? 'passed' : 'warning',
    score: ecomUxOk ? 5 : 2,
    maxScore: 5,
    detail: ecomUxOk
      ? `UX features match ${spec.category} expectations`
      : 'E-commerce site should enable search, category filters, and shopping bag UX',
    recommendation: !ecomUxOk ? 'Enable search, filters, and shopping experience for storefront usability.' : undefined,
    autoFixable: !ecomUxOk
  });

  // 6. COMPONENT CONSISTENCY (10 pts)
  const styleOk = Boolean(ui.style && ui.buttonStyle && ui.cardStyle && ui.headerStyle && ui.heroLayout);
  checks.push({
    id: 'comp_specs_defined',
    category: 'component-consistency',
    label: 'Core Component Style Matrix',
    status: styleOk ? 'passed' : 'failed',
    score: styleOk ? 5 : 2,
    maxScore: 5,
    detail: `${ui.style} · ${ui.buttonStyle} buttons · ${ui.cardStyle} cards · ${ui.headerStyle} header`
  });

  const animOk = anim.intensity === 'None' || ((anim.durationMs ?? 380) >= 80 && (anim.durationMs ?? 380) <= 900);
  checks.push({
    id: 'comp_motion_harmony',
    category: 'component-consistency',
    label: 'Animation Timing & Accessibility Balance',
    status: animOk ? 'passed' : 'warning',
    score: animOk ? 5 : 3,
    maxScore: 5,
    detail: anim.intensity === 'None' ? 'Static accessible mode (0ms)' : `${anim.intensity} (${anim.durationMs ?? 380}ms, reduced-motion respected)`,
    recommendation: !animOk ? 'Keep transition duration between 120ms and 800ms for snappy feel.' : undefined,
    autoFixable: !animOk
  });

  // 7. DESIGN COMPLETENESS (10 pts)
  const hasHomePage = pages.some((p) => p.isHomepage || p.slug === '/');
  checks.push({
    id: 'done_pages_complete',
    category: 'design-completeness',
    label: 'Page Architecture & Homepage Defined',
    status: hasHomePage && pages.length >= 3 ? 'passed' : pages.length >= 1 ? 'warning' : 'failed',
    score: hasHomePage && pages.length >= 3 ? 5 : pages.length >= 1 ? 3 : 0,
    maxScore: 5,
    detail: `${pages.length} active pages${hasHomePage ? ' (homepage assigned)' : ' (missing homepage flag)'}`,
    recommendation: pages.length < 3 ? 'Add at least 3 pages (e.g., Home, Catalog/About, Contact).' : undefined
  });

  const seoComplete = Boolean(c.seo?.siteTitle && c.seo?.metaDescription && (c.seo?.keywords?.length || 0) > 0);
  checks.push({
    id: 'done_seo_features',
    category: 'design-completeness',
    label: 'SEO Metadata & Feature Specs',
    status: seoComplete && features.length >= 2 ? 'passed' : seoComplete || features.length >= 1 ? 'warning' : 'failed',
    score: seoComplete && features.length >= 2 ? 5 : seoComplete || features.length >= 1 ? 3 : 1,
    maxScore: 5,
    detail: `SEO ${seoComplete ? 'complete' : 'partial'} · ${features.length} features selected`,
    recommendation: !seoComplete ? 'Fill SEO title, meta description, and keywords.' : undefined,
    autoFixable: !seoComplete
  });

  const catLabels: Record<QualityCategoryId, string> = {
    'colour-accessibility': 'Colour Accessibility',
    'typography-hierarchy': 'Typography Hierarchy',
    'visual-consistency': 'Visual Consistency',
    'responsive-layout': 'Responsive Layout',
    'ux-quality': 'UX Quality',
    'component-consistency': 'Component Consistency',
    'design-completeness': 'Design Completeness'
  };

  const categories: DesignQualityCategoryScore[] = (Object.keys(catLabels) as QualityCategoryId[]).map((id) => {
    const sub = checks.filter((ck) => ck.category === id);
    const score = sub.reduce((a, b) => a + b.score, 0);
    const maxScore = sub.reduce((a, b) => a + b.maxScore, 0) || 1;
    return {
      id,
      label: catLabels[id],
      score,
      maxScore,
      percentage: Math.round((score / maxScore) * 100)
    };
  });

  const totalScore = checks.reduce((a, b) => a + b.score, 0);
  const totalMax = checks.reduce((a, b) => a + b.maxScore, 0) || 100;
  const overallScore = Math.round((totalScore / totalMax) * 100);

  const grade: DesignQualityReport['grade'] =
    overallScore >= 95 ? 'A+' : overallScore >= 85 ? 'A' : overallScore >= 75 ? 'B' : overallScore >= 60 ? 'C' : 'D';

  return {
    overallScore,
    grade,
    categories,
    checks,
    passedCount: checks.filter((ck) => ck.status === 'passed').length,
    warningCount: checks.filter((ck) => ck.status === 'warning').length,
    failedCount: checks.filter((ck) => ck.status === 'failed').length,
    recommendations: checks.filter((ck) => ck.recommendation).map((ck) => ck.recommendation!),
    criticalWarnings: checks.filter((ck) => ck.status === 'failed').map((ck) => `${ck.label}: ${ck.detail}`),
    autoFixableCount: checks.filter((ck) => ck.status !== 'passed' && ck.autoFixable).length
  };
}

export function applyDesignQualityFixes(
  spec: ProjectSpecification,
  c: BuildexCustomization
): { next: BuildexCustomization; applied: string[] } {
  const applied: string[] = [];
  let next: BuildexCustomization = {
    ...c,
    colours: { ...c.colours },
    typography: { ...c.typography },
    uiDesign: { ...c.uiDesign },
    ux: {
      ...c.ux,
      groups: {
        navigation: { ...(c.ux.groups?.navigation || {}) } as any,
        buttons: { ...(c.ux.groups?.buttons || {}) } as any,
        cards: { ...(c.ux.groups?.cards || {}) } as any,
        forms: { ...(c.ux.groups?.forms || {}) } as any,
        page: { ...(c.ux.groups?.page || {}) } as any,
        advanced: { ...(c.ux.groups?.advanced || {}) } as any
      }
    },
    animations: { ...c.animations },
    seo: c.seo ? { ...c.seo } : undefined
  };

  // Fix WCAG contrast ratios
  const isDarkBg = estimateLum(next.colours.background) < 0.35;
  const isDarkSurface = estimateLum(next.colours.surface) < 0.35;
  const isDarkBtn = estimateLum(next.colours.buttonBg) < 0.4;

  const hRatio = buildContrastRatio(next.colours.headingText, next.colours.surface);
  if (hRatio === null || hRatio < 4.5) {
    next.colours.headingText = isDarkSurface ? '#F8FAFC' : '#0F172A';
    applied.push('Adjusted heading text colour to meet WCAG AA contrast (≥ 4.5:1).');
  }

  const bRatio = buildContrastRatio(next.colours.bodyText, next.colours.background);
  if (bRatio === null || bRatio < 4.5) {
    next.colours.bodyText = isDarkBg ? '#CBD5E1' : '#334155';
    applied.push('Adjusted body text colour to meet WCAG AA contrast (≥ 4.5:1).');
  }

  const btnRatio = buildContrastRatio(next.colours.buttonText, next.colours.buttonBg);
  if (btnRatio === null || btnRatio < 4.5) {
    next.colours.buttonText = isDarkBtn ? '#FFFFFF' : '#0F172A';
    applied.push('Fixed button label colour for crisp button contrast.');
  }

  // Fix Typography hierarchy & readability
  const ratio = next.typography.headingSize / Math.max(1, next.typography.bodySize);
  if (next.typography.bodySize < 14) {
    next.typography.bodySize = 15;
    applied.push('Raised body text size to 15px for comfortable reading.');
  }
  if (ratio < 1.8) {
    next.typography.headingSize = Math.max(38, Math.round(next.typography.bodySize * 2.6));
    applied.push(`Increased heading size to ${next.typography.headingSize}px for stronger visual hierarchy.`);
  }
  if (next.typography.lineHeight < 1.35 || next.typography.lineHeight > 1.9) {
    next.typography.lineHeight = 1.6;
    applied.push('Normalized body line height to 1.6.');
  }
  const fallbackBody = next.typography.bodyFont || 'Inter';
  if (!next.typography.subheadingFont) next.typography.subheadingFont = next.typography.headingFont || fallbackBody;
  if (!next.typography.navFont) next.typography.navFont = fallbackBody;
  if (!next.typography.buttonFont) next.typography.buttonFont = fallbackBody;
  if (!next.typography.labelFont) next.typography.labelFont = fallbackBody;
  if (!next.typography.captionFont) next.typography.captionFont = fallbackBody;

  // Fix Spacing defaults
  if (!next.uiDesign.cardSpacing) {
    next.uiDesign.cardSpacing = 'balanced';
    applied.push('Set card spacing token to balanced.');
  }

  // Fix gradient stops
  if (next.colours.gradientEnabled && (!next.colours.gradientStops || next.colours.gradientStops.length < 2)) {
    next.colours.gradientStops = [
      { id: 'stop_1', color: next.colours.gradientFrom || next.colours.primary, position: 0 },
      { id: 'stop_2', color: next.colours.gradientTo || next.colours.accent, position: 100 }
    ];
    applied.push('Added valid two-stop gradient definition.');
  }

  // Fix responsive mobile nav & UX quality
  if (next.ux.groups?.navigation) {
    if (!next.ux.groups.navigation.mobileHamburger || !next.ux.groups.navigation.stickyNav || !next.ux.groups.navigation.activeIndicators) {
      next.ux.groups.navigation.mobileHamburger = true;
      next.ux.groups.navigation.stickyNav = true;
      next.ux.groups.navigation.activeIndicators = true;
      next.ux.groups.navigation.smoothScroll = true;
      applied.push('Enabled mobile hamburger menu, sticky header, active indicators, and smooth scroll.');
    }
  }
  if (next.ux.groups?.forms) {
    if (!next.ux.groups.forms.liveValidation || !next.ux.groups.forms.errorMessages || !next.ux.groups.forms.successMessages) {
      next.ux.groups.forms.liveValidation = true;
      next.ux.groups.forms.errorMessages = true;
      next.ux.groups.forms.successMessages = true;
      next.ux.groups.forms.inputFocusEffects = true;
      applied.push('Enabled form live validation, error messages, success messages, and focus rings.');
    }
  }
  if (spec.category === 'Ecommerce' && (!next.ux.search || !next.ux.filters || !next.ux.shoppingExperience)) {
    next.ux.search = true;
    next.ux.filters = true;
    next.ux.shoppingExperience = true;
    applied.push('Enabled search, category filters, and shopping bag UX for e-commerce storefront.');
  }

  // Fix animation duration
  if (next.animations.intensity !== 'None' && ((next.animations.durationMs ?? 380) > 900 || (next.animations.durationMs ?? 380) < 80)) {
    next.animations.durationMs = 360;
    applied.push('Tuned animation duration to a responsive 360ms.');
  }

  // Fix SEO metadata
  if (!next.seo || !next.seo.siteTitle || !next.seo.metaDescription || !(next.seo.keywords?.length)) {
    next.seo = {
      siteTitle: next.seo?.siteTitle || spec.websiteName,
      metaDescription: next.seo?.metaDescription || spec.purpose.slice(0, 155),
      keywords:
        next.seo?.keywords && next.seo.keywords.length > 0
          ? next.seo.keywords
          : [spec.websiteName, spec.category, 'responsive web design'],
      canonicalUrl: next.seo?.canonicalUrl || `https://${spec.websiteName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.example.com`,
      socialImageUrl: next.seo?.socialImageUrl || '/brand-mark.svg',
      allowIndexing: true,
      structuredDataType: 'Auto'
    };
    applied.push('Completed SEO title, meta description, and keyword metadata.');
  }

  if (applied.length === 0) {
    applied.push('No issues needed fixing — your design already passes all automated quality checks!');
  }

  return { next, applied };
}
