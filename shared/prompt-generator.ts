import { getDesignSystemKey, getDesignSystemMeta } from './design-systems.js';
import type { BuildexProjectConfig, WebsiteFeatureItem } from '../src/types/buildex.js';

export function buildContrastRatio(fg: string, bg: string): number | null {
  const parse = (hex: string): [number, number, number] | null => {
    const clean = String(hex || '').trim().replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    if (!/^[0-9a-f]{6}$/i.test(full)) return null;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16)
    ];
  };
  const lum = ([r, g, b]: [number, number, number]) => {
    const f = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const c1 = parse(fg);
  const c2 = parse(bg);
  if (!c1 || !c2) return null;
  const l1 = lum(c1);
  const l2 = lum(c2);
  return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
}

export function buildDesignGoogleFontsUrl(config: BuildexProjectConfig): string {
  const tp = config.customization.typography;
  const unique = Array.from(
    new Set(
      [
        tp.headingFont,
        tp.displayFont || tp.headingFont,
        tp.subheadingFont,
        tp.bodyFont,
        tp.navFont,
        tp.buttonFont,
        tp.labelFont,
        tp.captionFont
      ].filter(Boolean)
    )
  );
  const params = unique.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@300;400;500;600;700;800`);
  return `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap`;
}

function formatEnabledKeys(group?: Record<string, boolean | undefined>): string[] {
  if (!group) return [];
  return Object.entries(group)
    .filter(([, val]) => Boolean(val))
    .map(([key]) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()));
}

export function generateBuildexAiPrompt(
  config: BuildexProjectConfig,
  opts?: { variant?: number }
): string {
  const variant = Math.max(0, opts?.variant || 0);
  const spec = config.specification;
  const c = config.customization;
  const tp = c.typography;
  const col = c.colours;
  const ui = c.uiDesign;
  const anim = c.animations;
  const ux = c.ux;
  const dsKey = getDesignSystemKey(ui.style);
  const dsMeta = getDesignSystemMeta(dsKey);

  const enabledPages = (c.pages || []).filter((p) => p.enabled);
  const enabledFeatures = (c.features || []).filter((f) => f.enabled);
  const featureGroups = new Map<string, WebsiteFeatureItem[]>();
  for (const feat of enabledFeatures) {
    const arr = featureGroups.get(feat.category) || [];
    arr.push(feat);
    featureGroups.set(feat.category, arr);
  }

  const radiusMap: Record<string, string> = {
    none: '0px',
    sm: '6px',
    md: '12px',
    xl: '20px',
    full: '28px'
  };
  const cardRadius = dsMeta.hasZeroRadius ? '0px' : radiusMap[ui.borderRadius] || dsMeta.defaultRadius;
  const btnRadius =
    ui.buttonStyle === 'Pill'
      ? '9999px'
      : ui.buttonStyle === 'Square' || dsMeta.hasZeroRadius || ui.borderRadius === 'none'
      ? '0px'
      : cardRadius;

  const sectionSpacing =
    ui.spacing === 'compact' ? '2rem (32px)' : ui.spacing === 'spacious' ? '5rem (80px)' : '3.5rem (56px)';
  const cardSpacing =
    ui.cardSpacing === 'compact' ? '1rem (16px)' : ui.cardSpacing === 'spacious' ? '2rem (32px)' : '1.5rem (24px)';
  const containerMaxWidth =
    ui.containerWidth === 'max-w-5xl' ? '1024px' : ui.containerWidth === 'max-w-6xl' ? '1152px' : '1280px';

  const headingContrast = buildContrastRatio(col.headingText, col.surface);
  const bodyContrast = buildContrastRatio(col.bodyText, col.background);
  const btnContrast = buildContrastRatio(col.buttonText, col.buttonBg);

  const activeEffects: string[] = [];
  if (anim.intensity !== 'None') {
    if (anim.pageTransitions) activeEffects.push('Page transitions');
    if (anim.fadeEffects) activeEffects.push('Fade reveals');
    if (anim.slideEffects) activeEffects.push('Slide entrances');
    if (anim.scrollReveals) activeEffects.push('Scroll-triggered reveals');
    if (anim.hoverAnimations) activeEffects.push('Hover transitions');
    if (anim.buttonInteractions) activeEffects.push('Interactive button feedback');
    if (anim.cardAnimations) activeEffects.push('Card hover animations');
    if (anim.floatingElements) activeEffects.push('Floating motion graphics');
    if (anim.backgroundMotion) activeEffects.push('Ambient background motion');
    if (anim.parallax) activeEffects.push('Subtle parallax depth');
    if (anim.threeDEffects) activeEffects.push('3D perspective tilt');
    if (anim.gradientAnimation) activeEffects.push('Animated gradient shifts');
    if (anim.scaleIn) activeEffects.push('Scale-in entrances');
    if (anim.staggered) activeEffects.push('Staggered list reveals');
  }

  const navInteractions = formatEnabledKeys(ux.groups?.navigation);
  const buttonInteractions = formatEnabledKeys(ux.groups?.buttons);
  const cardInteractions = formatEnabledKeys(ux.groups?.cards);
  const formInteractions = formatEnabledKeys(ux.groups?.forms);
  const pageInteractions = formatEnabledKeys(ux.groups?.page);
  const advancedInteractions = formatEnabledKeys(ux.groups?.advanced);

  const openingLine =
    variant % 3 === 1
      ? `Act as a principal product designer and senior frontend architect. Implement **${spec.websiteName}**, faithfully reproducing every requirement, visual design system rule, interaction, and motion token specified below.`
      : variant % 3 === 2
      ? `Build a production-quality, accessible, responsive implementation of **${spec.websiteName}** using the exact design system, page architecture, UX interactions, and motion configuration defined in this brief.`
      : `Design and build **${spec.websiteName}** — a complete, responsive, production-ready **${spec.category}** web experience strictly aligned to the user requirements and reusable BUILDEX Design System below.`;

  const lines: string[] = [
    `# AI Implementation Prompt — ${spec.websiteName}`,
    '',
    openingLine,
    '',
    `## 1. Original Website Idea & Identity`,
    `- **Website Name:** ${spec.websiteName}`,
    `- **Category:** ${spec.category}`,
    `- **Purpose:** ${spec.purpose}`,
    ...(config.pagePlan && config.pagePlan.pages.length > 0
      ? [
          '',
          `## Approved Page Plan & Architecture (${config.pagePlan.pages.length} Pages · ${config.pagePlan.approved ? 'APPROVED' : 'DRAFT'})`,
          ...config.pagePlan.pages.map((pp, idx) => {
            const secSummary = pp.sections
              .map((s) => `${s.name} [${s.components.join(', ')}]`)
              .join(' | ');
            return `${idx + 1}. **${pp.name}** (\`${pp.slug}\`): ${pp.purpose} — Sections: ${secSummary}`;
          })
        ]
      : []),
    ...(config.rawDescription?.trim() && config.rawDescription.trim() !== spec.purpose.trim()
      ? [`- **Original User Brief:** ${config.rawDescription.trim()}`]
      : []),
    `- **Target Audience:** ${spec.targetAudience}`,
    `- **User Roles:** ${spec.userRoles.join(', ') || 'Visitor'}`,
    `- **Design Direction:** ${spec.designDirection || dsMeta.name}`,
    ...(config.referenceAnalysis
      ? [
          '',
          `## Reference Website Analysis & Mode`,
          `- **Reference URL:** ${config.referenceAnalysis.target}`,
          `- **Reference Mode:** ${config.referenceMode === 'inspiration' ? 'Mode B — Use as Design Inspiration (retain category & visual direction with original branding)' : 'Mode A — Recreate Reference Design (reproduce layout structure, navigation, components & equivalent functionality)'}`,
          `- **Detected Category (LOCKED):** ${config.referenceAnalysis.categoryLabel || config.referenceAnalysis.detectedCategory} (\`${config.referenceAnalysis.detectedCategory}\`)`,
          ...(config.referenceAnalysis.businessType ? [`- **Business Type:** ${config.referenceAnalysis.businessType}`] : []),
          ...(config.referenceAnalysis.components?.length
            ? [`- **Detected Components:** ${config.referenceAnalysis.components.join(', ')}`]
            : []),
          ...(config.referenceAnalysis.designSummary?.length
            ? [`- **Detected Design Structure:** ${config.referenceAnalysis.designSummary.join(', ')}`]
            : []),
          ...(config.referenceAnalysis.uxPatterns?.length
            ? [`- **UX Patterns:** ${config.referenceAnalysis.uxPatterns.join(', ')}`]
            : []),
          `- **Consistency Rule:** Do NOT switch the website category away from **${config.referenceAnalysis.categoryLabel || config.referenceAnalysis.detectedCategory}** or inject unrelated templates.`
        ]
      : []),
    '',
    `## 2. Selected Website Pages (${enabledPages.length})`,
    ...enabledPages.map((p, idx) => {
      const flags = [p.isHomepage ? 'HOMEPAGE' : '', p.isCustom ? 'CUSTOM PAGE' : ''].filter(Boolean);
      const tag = flags.length > 0 ? ` [${flags.join(', ')}]` : '';
      const desc = p.description || p.purpose || 'Dedicated functional view';
      const secs = p.sections?.length ? ` — Sections: ${p.sections.join(', ')}` : '';
      return `${idx + 1}. **${p.name}** (\`${p.slug}\`)${tag}: ${desc}${secs}`;
    }),
    '',
    `- Ensure the root route \`/\` renders the homepage (${enabledPages.find((p) => p.isHomepage)?.name || enabledPages[0]?.name || 'Home'}).`,
    `- Every navigation link must resolve to a real route (zero dead \`#\` placeholders) and include a clean 404 fallback page for unknown paths.`,
    '',
    `## 3. Selected Features (${enabledFeatures.length || spec.mainFeatures.length})`
  ];

  if (featureGroups.size > 0) {
    for (const [cat, items] of featureGroups.entries()) {
      lines.push(`### ${cat}`);
      for (const item of items) {
        lines.push(`- **${item.name}:** ${item.description}`);
      }
    }
  } else {
    for (const f of spec.mainFeatures) {
      lines.push(`- ${f}`);
    }
  }

  lines.push(
    '',
    `## 4. UI Design System — ${dsMeta.name}`,
    `- **Active System:** ${dsMeta.name} (\`${dsKey}\`)`,
    `- **Visual Character:** ${dsMeta.tagline}`,
    `- **Layout Composition:** ${dsMeta.layoutComposition}`,
    `- **Interaction Signature:** ${dsMeta.interactionSignature}`,
    `- **Important:** Implement the actual architectural surface, elevation, border, and spatial structure of **${dsMeta.name}** — do not merely swap colours on a generic template.`,
    '',
    `## 5. Layout Specifications`,
    `- **Header Style:** ${ui.headerStyle}`,
    `- **Navigation Layout:** ${ui.navigationStyle}`,
    `- **Hero Layout:** ${ui.heroLayout}`,
    `- **Grid Structure:** ${ui.gridStructure}`,
    `- **Container Max Width:** ${containerMaxWidth} (\`${ui.containerWidth}\`)`,
    `- **Content Alignment:** ${ui.contentAlignment || tp.alignment}`,
    `- **Image Presentation:** ${ui.imagePresentation}`,
    '',
    `## 6. Spacing & Sizing Rules`,
    `- **Section Density:** ${ui.spacing} (vertical padding: ${sectionSpacing})`,
    `- **Card Density:** ${ui.cardSpacing || 'balanced'} (internal padding: ${cardSpacing})`,
    `- **Base Spacing Scale:** 4px (` + '`0.25rem`' + `), 8px, 12px, 16px, 24px, 32px, 48px, 64px, 80px`,
    `- **Card Border Radius:** ${cardRadius} (\`${ui.borderRadius}\`)`,
    `- **Button Border Radius:** ${btnRadius} (\`${ui.buttonStyle}\`)`,
    `- **Shadow Intensity:** ${ui.shadowIntensity}`,
    '',
    `## 7. Typography Configuration`,
    `- **Google Fonts URL:** ${buildDesignGoogleFontsUrl(config)}`,
    `- **Heading Font:** \`${tp.headingFont}\` (${tp.headingSize}px, weight ${tp.headingWeight})`,
    `- **Display / Title Font:** \`${tp.displayFont || tp.headingFont}\``,
    `- **Subheading Font:** \`${tp.subheadingFont}\``,
    `- **Body Font:** \`${tp.bodyFont}\` (${tp.bodySize}px, weight ${tp.bodyWeight}, line-height ${tp.lineHeight}, letter-spacing ${tp.letterSpacing}em)`,
    `- **Navigation Font:** \`${tp.navFont}\``,
    `- **Button Font:** \`${tp.buttonFont}\``,
    `- **Label Font:** \`${tp.labelFont}\``,
    `- **Caption Font:** \`${tp.captionFont}\``,
    `- **Text Alignment / Transform / Decoration:** ${tp.alignment} / ${tp.textTransform} / ${tp.textDecoration || 'none'}`,
    '',
    `## 8. Colour Palette & Contrast`,
    `- **Palette Name:** ${col.paletteName}`,
    `- **Primary:** \`${col.primary}\``,
    `- **Secondary:** \`${col.secondary}\``,
    `- **Accent:** \`${col.accent}\``,
    `- **Background:** \`${col.background}\``,
    `- **Surface:** \`${col.surface}\``,
    `- **Card Background:** \`${col.cardBg}\``,
    `- **Footer Background:** \`${col.footerBg || col.surface}\``,
    `- **Heading Text:** \`${col.headingText}\`${headingContrast ? ` (vs Surface contrast: ${headingContrast}:1)` : ''}`,
    `- **Body Text:** \`${col.bodyText}\`${bodyContrast ? ` (vs Background contrast: ${bodyContrast}:1)` : ''}`,
    `- **Button Background / Text:** \`${col.buttonBg}\` / \`${col.buttonText}\`${btnContrast ? ` (contrast: ${btnContrast}:1)` : ''}`,
    `- **Muted / Link / Hover:** \`${col.mutedText || col.bodyText}\` / \`${col.linkColor || col.primary}\` / \`${col.hoverColor || col.accent}\``,
    ...(col.gradientEnabled
      ? [`- **Gradient:** \`linear-gradient(${col.gradientDirection || '135deg'}, ${col.gradientFrom || col.primary}, ${col.gradientTo || col.accent})\``]
      : []),
    `- **Border:** \`${col.border}\``,
    '',
    `## 9. UX Interactions`,
    `- **Navigation Behaviour:** ${ux.navigationBehavior}`,
    ...(navInteractions.length ? [`- **Navigation:** ${navInteractions.join(', ')}`] : []),
    ...(buttonInteractions.length ? [`- **Buttons:** ${buttonInteractions.join(', ')}`] : []),
    ...(cardInteractions.length ? [`- **Cards:** ${cardInteractions.join(', ')}`] : []),
    ...(formInteractions.length ? [`- **Forms:** ${formInteractions.join(', ')}`] : []),
    ...(pageInteractions.length ? [`- **Page Controls:** ${pageInteractions.join(', ')}`] : []),
    ...(advancedInteractions.length ? [`- **Advanced:** ${advancedInteractions.join(', ')}`] : []),
    ...(c.uxArchitecture?.canvas?.desktop?.length
      ? [
          `- **Visual UX Architecture (${c.uxArchitecture.canvas.desktop.filter((n) => n.props.visible !== false).length} active UX blocks):**`,
          ...c.uxArchitecture.canvas.desktop
            .filter((n) => n.props.visible !== false)
            .map(
              (n, idx) =>
                `  ${idx + 1}. **${n.label}** (\`${n.componentId}\` · ${n.category} · variant: \`${n.variant}\` · width: ${n.props.width || 'full'} · align: ${n.props.alignment || 'left'}${n.props.clickAction ? ` · action: ${n.props.clickAction}` : ''}${n.props.responsiveBehavior ? ` · responsive: ${n.props.responsiveBehavior}` : ''})`
            )
        ]
      : []),
    '',
    `## 10. Animations & Motion System`,
    `- **Intensity:** ${anim.intensity}`,
    `- **Duration / Delay:** ${anim.intensity === 'None' ? '0ms' : `${anim.durationMs ?? 420}ms`} / ${anim.intensity === 'None' ? '0ms' : `${anim.delayMs ?? 0}ms`}`,
    `- **Easing:** \`${anim.easing || 'cubic-bezier(0.16, 1, 0.3, 1)'}\``,
    `- **Entrance Direction:** ${anim.direction || 'up'}`,
    `- **Enabled Effects:** ${activeEffects.length > 0 ? activeEffects.join(', ') : 'Static (animations disabled)'}`,
    `- **Reduced Motion:** Always respect \`@media (prefers-reduced-motion: reduce)\` by disabling non-essential motion.`,
    '',
    `## 11. Component Specifications`,
    `- **Header / Nav:** ${ui.headerStyle} + ${ui.navigationStyle} layout with responsive mobile drawer/hamburger menu.`,
    `- **Hero Section:** ${ui.heroLayout} layout using \`${tp.headingFont}\` display headline, clear primary/secondary CTAs, and design-system-matched visual composition.`,
    `- **Buttons:** ${ui.buttonStyle} style with \`${col.buttonBg}\` fill, \`${col.buttonText}\` ink, \`${btnRadius}\` radius, focus-visible ring, and tactile hover/active feedback.`,
    `- **Cards:** ${ui.cardStyle} style using \`${col.cardBg}\` background, \`${col.border}\` border, \`${cardRadius}\` radius, and \`${cardSpacing}\` padding.`,
    `- **Forms & Inputs:** Clear labels, inline validation states, accessible error messages, password visibility toggle where applicable, and visible focus rings.`,
    `- **Footer:** Consistent \`${col.footerBg || col.surface}\` surface with valid internal links to selected pages.`,
    '',
    `## 12. Responsive Design Requirements`,
    `- **Mobile (360px–639px):** Single-column flow, compact spacing, touch targets >= 44px, collapsible mobile navigation, fluid typography scale, zero horizontal overflow.`,
    `- **Tablet (640px–1023px):** Adaptive 2-column grids, balanced padding, clean responsive header.`,
    `- **Laptop / Desktop (1024px–1440px+):** Full \`${ui.gridStructure}\` layout capped at \`${containerMaxWidth}\`, full navigation and visual effects.`,
    '',
    `## 13. Design Tokens (CSS Custom Properties)`,
    '```css',
    ':root {',
    `  --primary-color: ${col.primary};`,
    `  --secondary-color: ${col.secondary};`,
    `  --accent-color: ${col.accent};`,
    `  --background-color: ${col.background};`,
    `  --surface-color: ${col.surface};`,
    `  --card-bg: ${col.cardBg};`,
    `  --footer-bg: ${col.footerBg || col.surface};`,
    `  --heading-color: ${col.headingText};`,
    `  --body-color: ${col.bodyText};`,
    `  --button-color: ${col.buttonBg};`,
    `  --button-text-color: ${col.buttonText};`,
    `  --border-color: ${col.border};`,
    `  --font-heading: '${tp.headingFont}', system-ui, sans-serif;`,
    `  --font-body: '${tp.bodyFont}', system-ui, sans-serif;`,
    `  --heading-size: ${tp.headingSize}px;`,
    `  --body-size: ${tp.bodySize}px;`,
    `  --radius-card: ${cardRadius};`,
    `  --radius-btn: ${btnRadius};`,
    `  --motion-duration: ${anim.intensity === 'None' ? '0ms' : `${anim.durationMs ?? 420}ms`};`,
    `  --motion-easing: ${anim.easing || 'cubic-bezier(0.16, 1, 0.3, 1)'};`,
    '}',
    '```',
    '',
    `## 14. Accessibility & Semantic Requirements`,
    `- Use semantic HTML5 landmarks (\`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<footer>\`) and a strict single \`<h1>\` per page.`,
    `- Maintain WCAG AA contrast (>= 4.5:1 for normal text, >= 3:1 for large headings/UI controls).`,
    `- Include descriptive \`alt\` text on images, accessible labels (\`aria-label\` / \`<label>\`) on form controls, and visible keyboard focus indicators.`,
    `- Respect \`prefers-reduced-motion: reduce\` across all animations and transitions.`,
    ...(c.seo
      ? [
          '',
          `## 15. SEO Metadata`,
          `- **Site Title:** ${c.seo.siteTitle || spec.websiteName}`,
          `- **Meta Description:** ${c.seo.metaDescription || spec.purpose}`,
          `- **Keywords:** ${(c.seo.keywords || []).join(', ') || spec.category}`,
          `- **Indexing:** ${c.seo.allowIndexing === false ? 'noindex, nofollow' : 'index, follow'}`
        ]
      : []),
    '',
    `## 16. Preferred Technology Context`,
    `- **Frontend:** ${c.techStack.frontend} (${c.techStack.language})`,
    `- **Styling:** ${c.techStack.styling}`,
    `- **Backend / Database (if applicable):** ${c.techStack.backend} / ${c.techStack.database}`,
    `- **Auth Preference:** ${c.techStack.auth}`,
    `- **Language:** ${c.techStack.contentLanguage}`,
    '',
    `---`,
    `*Generated with BUILDEX Design System Engine · Variant #${variant + 1} · Import the companion \`design-system.css\` and JSON token files from the Design System ZIP for pixel-accurate consistency.*`
  );

  return lines.join('\n');
}
