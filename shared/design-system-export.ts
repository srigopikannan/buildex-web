import { buildDesignSystemCss, buildGradientCss, getDesignSystemKey, getDesignSystemMeta } from './design-systems.js';
import { buildContrastRatio, buildDesignGoogleFontsUrl, generateBuildexAiPrompt } from './prompt-generator.js';
import type { BuildexProjectConfig } from '../src/types/buildex.js';

export interface DesignSystemFileMeta {
  filename: string;
  description: string;
  sizeBytes: number;
}

export const DESIGN_SYSTEM_FILE_DESCRIPTIONS: Record<string, string> = {
  'design-tokens.json': 'Unified design token bundle covering colours, typography, spacing, borders, shadows, and motion.',
  'colors.json': 'Semantic colour palette tokens, hex values, gradients, and WCAG AA contrast ratios.',
  'typography.json': 'Font families for all 7 roles, sizes, weights, line heights, spacing, and Google Fonts URL.',
  'spacing.json': 'Padding, margin, gap, section/card density, and container width scale.',
  'shadows.json': 'Elevation shadow levels, surface depth, transparency, and glass blur effects.',
  'borders.json': 'Border widths, style treatments, and card/button corner radius tokens.',
  'animations.json': 'Duration, delay, easing, direction, hover/scroll/floating motion flags, and reduced-motion rules.',
  'components.json': 'Header, navigation, hero, button, card, form, and interaction component specifications.',
  'layout-config.json': 'Active UI design system composition, grid rules, hero layout, and drag-and-drop section order.',
  'responsive-config.json': 'Mobile, tablet, laptop, and desktop breakpoints with adaptive layout rules.',
  'design-system.css': 'Ready-to-import CSS custom properties and design-system styling rules matching live preview.',
  'README.md': 'Integration guide explaining every exported design-system file (design system only, no app source).'
};

export const STRUCTURED_FILE_DESCRIPTIONS: Record<string, string> = {
  'design-tokens/colors.json': 'Semantic palette, multi-stop gradients, targets, and WCAG AA contrast checks.',
  'design-tokens/typography.json': 'Font families across all roles, size scale, weights, and rhythm tokens.',
  'design-tokens/spacing.json': 'Section/card padding, margins, gaps, and container width tokens.',
  'design-tokens/shadows.json': 'Elevation shadows, focus rings, and glassmorphism surface rules.',
  'design-tokens/borders.json': 'Border widths, styles, and corner radius tokens.',
  'components/buttons.json': 'Primary/secondary button styling, radius, font, and hover interactions.',
  'components/cards.json': 'Card surface, border, spacing, radius, and interaction specs.',
  'components/forms.json': 'Input styling, focus ring, validation, and form UX specs.',
  'components/navigation.json': 'Header, nav layout, sidebar, mobile drawer, and sticky rules.',
  'components/modals.json': 'Modal elevation, backdrop, radius, and dialog accessibility tokens.',
  'responsive/breakpoints.json': 'Viewport breakpoints (mobile, tablet, laptop, desktop, wide).',
  'responsive/responsive-rules.json': 'Fluid clamp typography, collapse thresholds, and touch-target minimums.',
  'animations/transitions.json': 'Duration, delay, easing curves, direction, and page transitions.',
  'animations/motion-settings.json': 'Intensity level, scroll/hover/card effects, and reduced-motion fallback.',
  'documentation/design-system-guide.md': 'Visual identity overview, active UI system, and design rationale.',
  'documentation/component-guide.md': 'Usage guide for buttons, cards, forms, navigation, and modals.',
  'documentation/implementation-guide.md': 'Step-by-step integration checklist for React, CSS, or Tailwind.',
  'prompts/personalized-ai-prompt.md': 'Complete 16-section personalized AI implementation prompt.',
  'design-system.css': 'Ready-to-import CSS custom properties and design-system styling rules.',
  'manifest.json': 'Archive manifest with project metadata, versions, and verified file inventory.'
};

function slugify(name: string): string {
  return String(name || 'buildex-design-system')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'buildex-design-system';
}

export function buildDesignSystemFolderName(projectName: string): string {
  return `${slugify(projectName)}-design-system`;
}

export function buildDesignSystemFiles(config: BuildexProjectConfig): Record<string, string> {
  const spec = config.specification;
  const c = config.customization;
  const tp = c.typography;
  const col = c.colours;
  const ui = c.uiDesign;
  const anim = c.animations;
  const dsKey = getDesignSystemKey(ui.style);
  const dsMeta = getDesignSystemMeta(dsKey);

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

  const isGlass = dsKey === 'glassmorphism' || ui.cardStyle === 'Glass';
  const isNeumorph = dsKey === 'neumorphism';
  const isBrutalist = dsKey === 'brutalist';

  const sectionPad =
    ui.spacing === 'compact' ? '2rem' : ui.spacing === 'spacious' ? '5rem' : '3.5rem';
  const cardPad =
    ui.cardSpacing === 'compact' ? '1rem' : ui.cardSpacing === 'spacious' ? '2rem' : '1.5rem';
  const containerPx =
    ui.containerWidth === 'max-w-5xl' ? '1024px' : ui.containerWidth === 'max-w-6xl' ? '1152px' : '1280px';

  const colorsObj = {
    $schema: 'https://buildex.design/schemas/colors.v1.json',
    designSystem: dsMeta.name,
    paletteName: col.paletteName,
    semantic: {
      primary: col.primary,
      secondary: col.secondary,
      accent: col.accent,
      background: col.background,
      surface: col.surface,
      cardBackground: col.cardBg,
      footerBackground: col.footerBg || col.surface,
      headingText: col.headingText,
      bodyText: col.bodyText,
      mutedText: col.mutedText || '#64748B',
      linkColor: col.linkColor || col.accent,
      hoverColor: col.hoverColor || col.primary,
      buttonBackground: col.buttonBg,
      buttonText: col.buttonText,
      border: col.border,
      gradient: col.gradientEnabled
        ? {
            enabled: true,
            direction: col.gradientDirection || '135deg',
            from: col.gradientFrom || col.primary,
            to: col.gradientTo || col.accent
          }
        : { enabled: false }
    },
    gradient: {
      enabled: Boolean(col.gradientEnabled),
      type: col.gradientType || 'linear',
      angle: col.gradientAngle ?? 135,
      css: buildGradientCss(col),
      stops: col.gradientStops || [
        { id: 'stop_1', color: col.gradientFrom || col.primary, position: 0 },
        { id: 'stop_2', color: col.gradientTo || col.accent, position: 100 }
      ],
      targets: col.gradientTargets || { background: false, hero: true, buttons: true, cards: false, sections: true }
    },
    contrastChecks: {
      headingOnSurface: buildContrastRatio(col.headingText, col.surface),
      bodyOnBackground: buildContrastRatio(col.bodyText, col.background),
      buttonTextOnButtonBg: buildContrastRatio(col.buttonText, col.buttonBg),
      wcagTarget: 'AA (4.5:1 normal text, 3:1 large text)'
    }
  };

  const googleFontsUrl = buildDesignGoogleFontsUrl(config);
  const typographyObj = {
    $schema: 'https://buildex.design/schemas/typography.v1.json',
    googleFontsUrl,
    families: {
      heading: tp.headingFont,
      display: tp.displayFont || tp.headingFont,
      subheading: tp.subheadingFont,
      body: tp.bodyFont,
      navigation: tp.navFont,
      button: tp.buttonFont,
      label: tp.labelFont,
      caption: tp.captionFont
    },
    scale: {
      headingSizePx: tp.headingSize,
      subheadingSizePx: Math.round(tp.headingSize * 0.5),
      bodySizePx: tp.bodySize,
      labelSizePx: 12,
      captionSizePx: 11
    },
    weights: {
      heading: tp.headingWeight,
      subheading: Math.max(400, tp.headingWeight - 100),
      body: tp.bodyWeight,
      button: 600
    },
    rhythm: {
      lineHeight: tp.lineHeight,
      letterSpacingEm: tp.letterSpacing,
      alignment: tp.alignment,
      textTransform: tp.textTransform,
      textDecoration: tp.textDecoration || 'none'
    }
  };

  const spacingObj = {
    $schema: 'https://buildex.design/schemas/spacing.v1.json',
    density: {
      section: ui.spacing,
      card: ui.cardSpacing || 'balanced'
    },
    padding: {
      sectionVertical: sectionPad,
      cardInternal: cardPad,
      containerHorizontal: 'clamp(1rem, 3vw, 2rem)'
    },
    margins: {
      sectionGap: ui.spacing === 'compact' ? '2rem' : ui.spacing === 'spacious' ? '4.5rem' : '3rem',
      elementGap: ui.spacing === 'compact' ? '0.75rem' : '1.25rem'
    },
    gaps: {
      grid: ui.spacing === 'compact' ? '1rem' : ui.spacing === 'spacious' ? '2rem' : '1.5rem',
      inline: '0.75rem',
      tight: '0.375rem'
    },
    containerWidths: {
      selected: ui.containerWidth,
      maxWidth: containerPx,
      narrow: '768px',
      wide: '1440px'
    },
    scalePx: [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80]
  };

  const shadowsObj = {
    $schema: 'https://buildex.design/schemas/shadows.v1.json',
    intensity: ui.shadowIntensity,
    elevation: {
      none: 'none',
      sm: isBrutalist
        ? `3px 3px 0px ${col.primary}`
        : isNeumorph
        ? '4px 4px 10px rgba(15, 23, 42, 0.08), -4px -4px 10px rgba(255, 255, 255, 0.85)'
        : '0 2px 8px -2px rgba(15, 23, 42, 0.08)',
      md: isBrutalist
        ? `6px 6px 0px ${col.primary}`
        : isNeumorph
        ? '8px 8px 18px rgba(15, 23, 42, 0.12), -8px -8px 18px rgba(255, 255, 255, 0.9)'
        : '0 10px 26px -12px rgba(15, 23, 42, 0.12)',
      lg: isBrutalist
        ? `10px 10px 0px ${col.primary}`
        : '0 22px 44px -14px rgba(15, 23, 42, 0.22)',
      card:
        ui.shadowIntensity === 'none'
          ? 'none'
          : isBrutalist
          ? `6px 6px 0px ${col.primary}`
          : ui.shadowIntensity === 'elevated'
          ? '0 22px 44px -14px rgba(15, 23, 42, 0.24)'
          : '0 10px 26px -12px rgba(15, 23, 42, 0.11)',
      focusRing: `0 0 0 3px ${col.accent}44`
    },
    effects: {
      glassmorphism: isGlass
        ? { enabled: true, backdropBlur: '16px', surfaceOpacity: 0.72, borderTint: 'rgba(255, 255, 255, 0.35)' }
        : { enabled: false },
      gradients: {
        custom: buildGradientCss(col),
        surfaceTint: `linear-gradient(135deg, ${col.secondary}, ${col.background})`
      }
    }
  };

  const bordersObj = {
    $schema: 'https://buildex.design/schemas/borders.v1.json',
    style: 'solid',
    width: {
      default: isBrutalist ? '2.5px' : '1px',
      emphasis: isBrutalist ? '3px' : '2px',
      hairline: '1px'
    },
    color: col.border,
    radius: {
      preset: ui.borderRadius,
      none: '0px',
      sm: '6px',
      md: '12px',
      xl: '20px',
      full: '9999px',
      card: cardRadius,
      button: btnRadius,
      input: dsMeta.hasZeroRadius ? '0px' : '10px'
    }
  };

  const animationsObj = {
    $schema: 'https://buildex.design/schemas/animations.v1.json',
    intensity: anim.intensity,
    durationMs: anim.intensity === 'None' ? 0 : anim.durationMs ?? 420,
    delayMs: anim.intensity === 'None' ? 0 : anim.delayMs ?? 0,
    easing: anim.easing || 'cubic-bezier(0.16, 1, 0.3, 1)',
    direction: anim.direction || 'up',
    effects: {
      pageTransitions: Boolean(anim.pageTransitions && anim.intensity !== 'None'),
      fadeEffects: Boolean(anim.fadeEffects && anim.intensity !== 'None'),
      slideEffects: Boolean(anim.slideEffects && anim.intensity !== 'None'),
      scrollReveals: Boolean(anim.scrollReveals && anim.intensity !== 'None'),
      hoverAnimations: Boolean(anim.hoverAnimations && anim.intensity !== 'None'),
      buttonInteractions: Boolean(anim.buttonInteractions && anim.intensity !== 'None'),
      cardAnimations: Boolean(anim.cardAnimations && anim.intensity !== 'None'),
      floatingElements: Boolean(anim.floatingElements && anim.intensity !== 'None'),
      backgroundMotion: Boolean(anim.backgroundMotion && anim.intensity !== 'None'),
      parallax: Boolean(anim.parallax && anim.intensity !== 'None'),
      threeDEffects: Boolean(anim.threeDEffects && anim.intensity !== 'None'),
      gradientAnimation: Boolean(anim.gradientAnimation && anim.intensity !== 'None'),
      scaleIn: Boolean(anim.scaleIn && anim.intensity !== 'None'),
      staggered: Boolean(anim.staggered && anim.intensity !== 'None')
    },
    accessibility: {
      respectPrefersReducedMotion: true,
      reducedMotionFallback: 'Disable transitions, reveals, and floating loops cleanly.'
    }
  };

  const componentsObj = {
    $schema: 'https://buildex.design/schemas/components.v1.json',
    designSystem: dsMeta.name,
    header: {
      style: ui.headerStyle,
      navigationLayout: ui.navigationStyle,
      sticky: ui.headerStyle === 'Sticky' || ui.headerStyle === 'Fixed' || Boolean(c.ux.groups?.navigation?.stickyNav)
    },
    hero: {
      layout: ui.heroLayout,
      alignment: ui.contentAlignment || tp.alignment
    },
    button: {
      style: ui.buttonStyle,
      borderRadius: btnRadius,
      background: col.buttonBg,
      textColor: col.buttonText,
      fontFamily: tp.buttonFont,
      interactions: c.ux.groups?.buttons || {}
    },
    card: {
      style: ui.cardStyle,
      background: col.cardBg,
      borderColor: col.border,
      borderRadius: cardRadius,
      padding: cardPad,
      interactions: c.ux.groups?.cards || {}
    },
    form: {
      inputRadius: bordersObj.radius.input,
      focusRing: shadowsObj.elevation.focusRing,
      interactions: c.ux.groups?.forms || {}
    },
    pageControls: c.ux.groups?.page || {},
    advancedControls: c.ux.groups?.advanced || {},
    uxArchitecture: c.uxArchitecture || { layoutMode: 'standard', nodes: [] },
    enabledFeatures: (c.features || []).filter((f) => f.enabled).map((f) => ({ name: f.name, category: f.category }))
  };

  const layoutObj = {
    $schema: 'https://buildex.design/schemas/layout-config.v1.json',
    projectName: spec.websiteName,
    category: spec.category,
    designSystem: {
      id: dsKey,
      name: dsMeta.name,
      layoutComposition: dsMeta.layoutComposition,
      interactionSignature: dsMeta.interactionSignature
    },
    structure: {
      headerStyle: ui.headerStyle,
      navigationStyle: ui.navigationStyle,
      heroLayout: ui.heroLayout,
      gridStructure: ui.gridStructure,
      containerWidth: ui.containerWidth,
      containerMaxWidth: containerPx,
      sectionSpacing: ui.spacing,
      cardSpacing: ui.cardSpacing || 'balanced',
      contentAlignment: ui.contentAlignment || tp.alignment,
      imagePresentation: ui.imagePresentation
    },
    uxArchitectureLayout: c.uxArchitecture
      ? {
          activeViewport: c.uxArchitecture.activeViewport,
          snapToGrid: c.uxArchitecture.snapToGrid,
          activeNodes: (c.uxArchitecture.canvas?.desktop || [])
            .filter((n) => n.props.visible !== false)
            .map((n) => ({
              id: n.id,
              componentId: n.componentId,
              label: n.label,
              variant: n.variant,
              width: n.props.width || 'full',
              alignment: n.props.alignment || 'left',
              clickAction: n.props.clickAction || 'navigate'
            }))
        }
      : null,
    layoutSections: (c.layoutSections || []).map((s, idx) => ({
      id: s.id,
      type: s.type,
      title: s.title,
      visible: s.visible,
      layoutMode: s.layoutMode,
      padding: s.padding,
      columns: s.columns,
      backgroundTone: s.backgroundTone,
      order: idx
    })),
    pages: (c.pages || [])
      .filter((p) => p.enabled)
      .map((p) => ({
        name: p.name,
        slug: p.slug,
        isHomepage: Boolean(p.isHomepage),
        isCustom: Boolean(p.isCustom),
        purpose: p.purpose,
        sections: p.sections || []
      }))
  };

  const responsiveObj = {
    $schema: 'https://buildex.design/schemas/responsive-config.v1.json',
    breakpoints: {
      mobile: { min: '0px', max: '639px', referenceWidth: '390px', columns: 1 },
      tablet: { min: '640px', max: '1023px', referenceWidth: '768px', columns: 2 },
      laptop: { min: '1024px', max: '1279px', referenceWidth: '1024px', columns: 3 },
      desktop: { min: '1280px', max: '1535px', referenceWidth: '1440px', columns: ui.gridStructure === '4-column' ? 4 : ui.gridStructure === '2-column' ? 2 : 3 },
      wide: { min: '1536px', max: null, referenceWidth: '1920px', columns: ui.gridStructure === '4-column' ? 4 : 3 }
    },
    rules: {
      navigationCollapseBelow: '1024px',
      mobileDrawerEnabled: true,
      fluidTypography: {
        headingClamp: `clamp(${Math.max(24, Math.round(tp.headingSize * 0.6))}px, 4.5vw, ${tp.headingSize}px)`,
        bodyClamp: `clamp(${Math.max(13, tp.bodySize - 1)}px, 1.2vw, ${tp.bodySize}px)`
      },
      preventHorizontalOverflow: true,
      minTouchTargetPx: 44
    }
  };

  const unifiedTokens = {
    $schema: 'https://buildex.design/schemas/design-tokens.v1.json',
    meta: {
      projectName: spec.websiteName,
      category: spec.category,
      designSystem: dsMeta.name,
      designSystemId: dsKey,
      exportedBy: 'BUILDEX Design System Export Engine',
      exportedAt: new Date().toISOString()
    },
    colors: colorsObj.semantic,
    gradient: colorsObj.gradient,
    typography: typographyObj,
    spacing: spacingObj,
    borders: bordersObj,
    shadows: shadowsObj.elevation,
    animations: animationsObj,
    layout: layoutObj.structure,
    layoutSections: layoutObj.layoutSections,
    responsive: responsiveObj.breakpoints
  };

  const designSystemCss = [
    `/* BUILDEX Reusable Design System CSS — ${spec.websiteName} (${dsMeta.name}) */`,
    `/* Google Fonts: ${googleFontsUrl} */`,
    buildDesignSystemCss(c)
  ].join('\n\n');

  const readme = [
    `# ${spec.websiteName} — Reusable Design System`,
    '',
    `Exported by **BUILDEX** (AI-Powered Website Design Platform).`,
    '',
    `> This archive contains **reusable design-system files only** (tokens, JSON specs, CSS, and documentation). It does not include full website source code.`,
    '',
    `## Active Design System`,
    `- **Style:** ${dsMeta.name} (\`${dsKey}\`)`,
    `- **Character:** ${dsMeta.tagline}`,
    `- **Layout Composition:** ${dsMeta.layoutComposition}`,
    `- **Interaction Signature:** ${dsMeta.interactionSignature}`,
    `- **Category:** ${spec.category}`,
    '',
    `## Included Files (12)`,
    '| File | Description |',
    '| --- | --- |',
    ...Object.entries(DESIGN_SYSTEM_FILE_DESCRIPTIONS).map(([name, desc]) => `| \`${name}\` | ${desc} |`)
  ].join('\n');

  return {
    'design-tokens.json': JSON.stringify(unifiedTokens, null, 2),
    'colors.json': JSON.stringify(colorsObj, null, 2),
    'typography.json': JSON.stringify(typographyObj, null, 2),
    'spacing.json': JSON.stringify(spacingObj, null, 2),
    'shadows.json': JSON.stringify(shadowsObj, null, 2),
    'borders.json': JSON.stringify(bordersObj, null, 2),
    'animations.json': JSON.stringify(animationsObj, null, 2),
    'components.json': JSON.stringify(componentsObj, null, 2),
    'layout-config.json': JSON.stringify(layoutObj, null, 2),
    'responsive-config.json': JSON.stringify(responsiveObj, null, 2),
    'design-system.css': designSystemCss,
    'README.md': readme
  };
}

/**
 * Structured BUILDEX-DESIGN-SYSTEM/ archive layout (design system ONLY — NO full website source code).
 */
export function buildStructuredDesignSystemFiles(config: BuildexProjectConfig): Record<string, string> {
  const flat = buildDesignSystemFiles(config);
  const spec = config.specification;
  const c = config.customization;
  const dsMeta = getDesignSystemMeta(c.uiDesign.style);
  const parsedColors = JSON.parse(flat['colors.json']);
  const parsedTypography = JSON.parse(flat['typography.json']);
  const parsedSpacing = JSON.parse(flat['spacing.json']);
  const parsedShadows = JSON.parse(flat['shadows.json']);
  const parsedBorders = JSON.parse(flat['borders.json']);
  const parsedAnimations = JSON.parse(flat['animations.json']);
  const parsedComponents = JSON.parse(flat['components.json']);
  const parsedResponsive = JSON.parse(flat['responsive-config.json']);
  const parsedLayout = JSON.parse(flat['layout-config.json']);
  const promptMd = generateBuildexAiPrompt(config, { variant: 0 });

  const modalsObj = {
    $schema: 'https://buildex.design/schemas/modals.v1.json',
    borderRadius: parsedBorders.radius.card,
    background: c.colours.surface,
    borderColor: c.colours.border,
    overlayBackdrop: 'rgba(15, 23, 42, 0.52)',
    elevation: parsedShadows.elevation.lg,
    animationDurationMs: parsedAnimations.durationMs,
    accessibility: {
      role: 'dialog',
      ariaModal: true,
      escapeToClose: true,
      trapFocus: true
    }
  };

  const designSystemGuide = [
    `# ${spec.websiteName} — Design System Guide`,
    '',
    `> Design-system specification exported by **BUILDEX**. Contains design tokens, component specs, responsive rules, motion tokens, documentation, and AI prompt only — no full website source code.`,
    '',
    `- **Category:** ${spec.category}`,
    `- **Active UI System:** ${dsMeta.name} (\`${dsMeta.id}\`)`,
    `- **Tagline:** ${dsMeta.tagline}`,
    `- **Layout Composition:** ${dsMeta.layoutComposition}`,
    `- **Palette:** ${c.colours.paletteName}`,
    `- **Gradient Enabled:** ${c.colours.gradientEnabled ? `Yes (${buildGradientCss(c.colours)})` : 'No'}`,
    `- **Headings / Body:** ${c.typography.headingFont} / ${c.typography.bodyFont}`,
    `- **Section Order:** ${(parsedLayout.layoutSections || []).filter((s: any) => s.visible).map((s: any) => s.title).join(' → ') || 'Default'}`
  ].join('\n');

  const componentGuide = [
    `# ${spec.websiteName} — Component Guide`,
    '',
    '## Buttons',
    `- Style: **${c.uiDesign.buttonStyle}** · Fill: \`${c.colours.buttonBg}\` · Text: \`${c.colours.buttonText}\` · Radius: \`${parsedBorders.radius.button}\``,
    '',
    '## Cards',
    `- Style: **${c.uiDesign.cardStyle}** · Surface: \`${c.colours.cardBg}\` · Border: \`${c.colours.border}\` · Radius: \`${parsedBorders.radius.card}\``,
    '',
    '## Navigation',
    `- Header: **${c.uiDesign.headerStyle}** · Layout: **${c.uiDesign.navigationStyle}** · Sticky: \`${parsedComponents.header.sticky}\``,
    '',
    '## Forms & Modals',
    `- Input Radius: \`${parsedBorders.radius.input}\` · Focus Ring: \`${parsedShadows.elevation.focusRing}\``,
    `- Modal Radius: \`${modalsObj.borderRadius}\` · Backdrop: \`${modalsObj.overlayBackdrop}\``
  ].join('\n');

  const implementationGuide = [
    `# ${spec.websiteName} — Implementation Guide`,
    '',
    '1. Load the Google Fonts stylesheet listed in `design-tokens/typography.json`.',
    '2. Import `design-system.css` at your stylesheet root so CSS custom properties apply globally.',
    '3. Map `design-tokens/colors.json`, `spacing.json`, `shadows.json`, and `borders.json` into your theme config.',
    '4. Apply the component rules from `components/*.json` to buttons, cards, forms, navigation, and modals.',
    '5. Implement breakpoints from `responsive/breakpoints.json` and honor `@media (prefers-reduced-motion: reduce)`.',
    '6. Optionally paste `prompts/personalized-ai-prompt.md` into your preferred AI coding tool to scaffold your app.'
  ].join('\n');

  const files: Record<string, string> = {
    'design-tokens/colors.json': JSON.stringify(parsedColors, null, 2),
    'design-tokens/typography.json': JSON.stringify(parsedTypography, null, 2),
    'design-tokens/spacing.json': JSON.stringify(parsedSpacing, null, 2),
    'design-tokens/shadows.json': JSON.stringify(parsedShadows, null, 2),
    'design-tokens/borders.json': JSON.stringify(parsedBorders, null, 2),
    'components/buttons.json': JSON.stringify(parsedComponents.button, null, 2),
    'components/cards.json': JSON.stringify(parsedComponents.card, null, 2),
    'components/forms.json': JSON.stringify(parsedComponents.form, null, 2),
    'components/navigation.json': JSON.stringify({ ...parsedComponents.header, layoutSections: parsedLayout.layoutSections }, null, 2),
    'components/modals.json': JSON.stringify(modalsObj, null, 2),
    'responsive/breakpoints.json': JSON.stringify(parsedResponsive.breakpoints, null, 2),
    'responsive/responsive-rules.json': JSON.stringify(parsedResponsive.rules, null, 2),
    'animations/transitions.json': JSON.stringify(
      {
        durationMs: parsedAnimations.durationMs,
        delayMs: parsedAnimations.delayMs,
        easing: parsedAnimations.easing,
        direction: parsedAnimations.direction,
        pageTransitions: parsedAnimations.effects.pageTransitions
      },
      null,
      2
    ),
    'animations/motion-settings.json': JSON.stringify(parsedAnimations, null, 2),
    'documentation/design-system-guide.md': designSystemGuide,
    'documentation/component-guide.md': componentGuide,
    'documentation/implementation-guide.md': implementationGuide,
    'prompts/personalized-ai-prompt.md': promptMd,
    'design-system.css': flat['design-system.css']
  };

  const manifestObj = {
    $schema: 'https://buildex.design/schemas/manifest.v1.json',
    archiveRoot: 'BUILDEX-DESIGN-SYSTEM',
    packageType: 'design-system-only',
    includesWebsiteSourceCode: false,
    project: {
      name: spec.websiteName,
      category: spec.category,
      purpose: spec.purpose,
      designSystem: dsMeta.name,
      designSystemId: dsMeta.id,
      pagesCount: (c.pages || []).filter((p) => p.enabled).length,
      sectionsCount: (c.layoutSections || []).filter((s) => s.visible).length
    },
    exportedBy: 'BUILDEX Design System Studio',
    exportedAt: new Date().toISOString(),
    files: Object.keys(files).concat('manifest.json')
  };

  files['manifest.json'] = JSON.stringify(manifestObj, null, 2);
  return files;
}

export function validateDesignSystemPackage(files: Record<string, string>): {
  valid: boolean;
  jsonChecked: number;
  errors: string[];
} {
  const errors: string[] = [];
  let jsonChecked = 0;

  for (const [path, content] of Object.entries(files)) {
    if (!content || content.trim().length === 0) {
      errors.push(`Empty file: ${path}`);
      continue;
    }
    if (path.endsWith('.json')) {
      jsonChecked++;
      try {
        JSON.parse(content);
      } catch (err: any) {
        errors.push(`Invalid JSON in ${path}: ${err.message}`);
      }
    }
  }

  return { valid: errors.length === 0, jsonChecked, errors };
}

export function listDesignSystemFileMeta(files: Record<string, string>): DesignSystemFileMeta[] {
  return Object.entries(files).map(([filename, content]) => ({
    filename,
    description:
      STRUCTURED_FILE_DESCRIPTIONS[filename] ||
      DESIGN_SYSTEM_FILE_DESCRIPTIONS[filename] ||
      'Design system specification file.',
    sizeBytes: new TextEncoder().encode(content).byteLength
  }));
}
