import type { BuildexCustomization, ColourSystemConfig } from '../src/types/buildex.js';

export function buildGradientCss(col: Partial<ColourSystemConfig>): string {
  const from = col.gradientFrom || col.primary || '#182238';
  const to = col.gradientTo || col.accent || '#8B7CF6';
  const type = col.gradientType === 'radial' ? 'radial' : 'linear';
  const parsedAngle =
    typeof col.gradientAngle === 'number' && Number.isFinite(col.gradientAngle)
      ? Math.max(0, Math.min(360, Math.round(col.gradientAngle)))
      : (() => {
          const m = String(col.gradientDirection || '135deg').match(/(-?\d+)\s*deg/i);
          return m ? ((parseInt(m[1], 10) % 360) + 360) % 360 : 135;
        })();

  const stops =
    Array.isArray(col.gradientStops) && col.gradientStops.length >= 2
      ? [...col.gradientStops]
          .filter((s) => s && typeof s.color === 'string' && s.color.trim().length > 0)
          .sort((a, b) => a.position - b.position)
          .map((s) => `${s.color.trim()} ${Math.max(0, Math.min(100, Math.round(s.position)))}%`)
          .join(', ')
      : `${from} 0%, ${to} 100%`;

  if (type === 'radial') {
    return `radial-gradient(circle at 50% 35%, ${stops})`;
  }
  return `linear-gradient(${parsedAngle}deg, ${stops})`;
}

export type DesignSystemId =
  | 'modern-minimal'
  | 'glassmorphism'
  | 'neumorphism'
  | 'bento-grid'
  | 'editorial'
  | 'luxury'
  | 'corporate'
  | 'creative'
  | 'brutalist'
  | 'material-design'
  | 'soft-ui'
  | 'flat-design'
  | 'gradient-design'
  | 'dashboard-ui'
  | 'dark-design';

export interface DesignSystemMeta {
  id: DesignSystemId;
  name: string;
  tagline: string;
  layoutComposition: string;
  interactionSignature: string;
  defaultRadius: string;
  hasSidebarShell?: boolean;
  hasBentoMosaic?: boolean;
  hasMagazineRules?: boolean;
  hasZeroRadius?: boolean;
  isDarkSurface?: boolean;
}

export const DESIGN_SYSTEM_META: DesignSystemMeta[] = [
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    tagline: 'Airy negative space, hairline borders, quiet editorial restraint.',
    layoutComposition: 'Wide breathable rhythm · Uncluttered balanced grid',
    interactionSignature: 'Understated 1px hairline highlight & -1px glide',
    defaultRadius: '12px'
  },
  {
    id: 'glassmorphism',
    name: 'Glassmorphism',
    tagline: 'Translucent frosted panels floating over luminous ambient mesh.',
    layoutComposition: 'Layered blurred panes · Floating glass nav & cards',
    interactionSignature: 'Specular rim brightening & frosted depth float',
    defaultRadius: '20px'
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    tagline: 'Extruded dual-shadow surfaces with tactile recessed inputs.',
    layoutComposition: 'Unified soft surface canvas · Molded tactile slabs',
    interactionSignature: 'Physical button press depression into inset shadow',
    defaultRadius: '18px'
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid',
    tagline: 'Modular multi-span mosaic blocks with dense scannable tiles.',
    layoutComposition: 'Asymmetric 12-col bento hero · Variable tile spans',
    interactionSignature: 'Individual tile zoom + corner indicator reveal',
    defaultRadius: '20px',
    hasBentoMosaic: true
  },
  {
    id: 'editorial',
    name: 'Editorial',
    tagline: 'Magazine masthead typography, vertical splits & ruled columns.',
    layoutComposition: 'Masthead rule header · 7/5 serif spread · Index markers',
    interactionSignature: 'Expanding link rule hairline & crisp media zoom',
    defaultRadius: '4px',
    hasMagazineRules: true
  },
  {
    id: 'luxury',
    name: 'Luxury',
    tagline: 'Gallery whitespace, fine hairline dividers & serene elegance.',
    layoutComposition: 'Centered architectural frame · Letterspaced kickers',
    interactionSignature: 'Deliberate 600ms serene hover & gold rule accent',
    defaultRadius: '3px'
  },
  {
    id: 'corporate',
    name: 'Corporate',
    tagline: 'Structured executive clarity with top utility strip & trust grid.',
    layoutComposition: 'Utility bar + governance grid · Top-accented panels',
    interactionSignature: 'Crisp high-precision focus rings & slate row tint',
    defaultRadius: '8px'
  },
  {
    id: 'creative',
    name: 'Creative',
    tagline: 'Expressive asymmetric blocks, playful offsets & vibrant pills.',
    layoutComposition: 'Offset feature composition · Contrasting studio stickers',
    interactionSignature: 'Spring overshoot hover tilt & lively accent flip',
    defaultRadius: '18px'
  },
  {
    id: 'brutalist',
    name: 'Brutalist',
    tagline: '0px razor corners, thick 2.5px ink frames & hard offset shadows.',
    layoutComposition: 'Poster grid rules · Exposed borders · Monospace badges',
    interactionSignature: 'Instant 80ms mechanical slam click & offset push',
    defaultRadius: '0px',
    hasZeroRadius: true
  },
  {
    id: 'material-design',
    name: 'Material Design',
    tagline: 'Tonal elevation hierarchy, bottom-accent inputs & pill states.',
    layoutComposition: 'M3 tonal containers · Elevation depth tiers 1-3',
    interactionSignature: 'Tonal state-layer wash & standard elevation lift',
    defaultRadius: '16px'
  },
  {
    id: 'soft-ui',
    name: 'Soft UI',
    tagline: 'Pillowy high-radius clouds, warm pastels & diffuse depth.',
    layoutComposition: 'Plush 24px containers · Nested soft inner trays',
    interactionSignature: 'Gentle cushion buoy & soft halo ring on focus',
    defaultRadius: '24px'
  },
  {
    id: 'flat-design',
    name: 'Flat Design',
    tagline: 'Pure 2D Swiss color blocking with zero shadows or gradients.',
    layoutComposition: 'Zero-shadow geometric planes ·Crisp solid dividers',
    interactionSignature: 'High-contrast solid colour invert without elevation',
    defaultRadius: '6px'
  },
  {
    id: 'gradient-design',
    name: 'Gradient Design',
    tagline: 'Iridescent multi-stop canvases & luminous gradient borders.',
    layoutComposition: 'Aurora canvas backdrop · Gradient-rimmed cards',
    interactionSignature: 'Prismatic aura glow & gradient pan transition',
    defaultRadius: '18px'
  },
  {
    id: 'dashboard-ui',
    name: 'Dashboard UI',
    tagline: 'Docked sidebar workspace, KPI ribbon & dense data architecture.',
    layoutComposition: 'Persistent sidebar rail · KPI bar · Data-first views',
    interactionSignature: 'Left-rail indicator slide & dense table highlight',
    defaultRadius: '12px',
    hasSidebarShell: true
  },
  {
    id: 'dark-design',
    name: 'Dark Design',
    tagline: 'Layered OLED obsidian surfaces with crisp luminescent strokes.',
    layoutComposition: 'Obsidian canvas · Multi-tier dark slate cards',
    interactionSignature: 'Crisp electric border glow & dark spotlight reveal',
    defaultRadius: '14px',
    isDarkSurface: true
  }
];

export const UI_STYLE_NAMES = DESIGN_SYSTEM_META.map(m => m.name);

export function getDesignSystemKey(styleName?: string): DesignSystemId {
  const s = (styleName || '').trim().toLowerCase();
  if (!s) return 'modern-minimal';
  if (s === 'minimalist saas') return 'modern-minimal';
  const match = DESIGN_SYSTEM_META.find(m => m.name.toLowerCase() === s || m.id === s);
  return match ? match.id : 'modern-minimal';
}

export function getDesignSystemMeta(styleName?: string): DesignSystemMeta {
  const key = getDesignSystemKey(styleName);
  return DESIGN_SYSTEM_META.find(m => m.id === key) || DESIGN_SYSTEM_META[0];
}

function estimateLuminance(hex: string): number {
  const clean = (hex || '#FFFFFF').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 0.9;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Single-Source-of-Truth CSS generator shared cleanly by:
 * 1. BUILDEX Website Creator Live Preview (/preview-frame)
 * 2. BUILDEX Development Studio Live App Preview (/api/projects/:id/preview)
 * 3. Exported Standalone VS Code Project (src/styles/tokens.css)
 */
export function buildDesignSystemCss(c: BuildexCustomization): string {
  const { typography: t, colours: col, uiDesign: ui, animations: anim } = c;
  const styleKey = getDesignSystemKey(ui.style);
  const meta = getDesignSystemMeta(ui.style);

  const radiusMap: Record<string, string> = {
    none: '0px',
    sm: '6px',
    md: '12px',
    xl: '20px',
    full: '28px'
  };

  // Design system geometry harmonizes with explicit user radius/shadow/spacing overrides
  const rawRadius =
    styleKey === 'brutalist'
      ? '0px'
      : styleKey === 'editorial' || styleKey === 'luxury'
      ? ui.borderRadius === 'full'
        ? '10px'
        : ui.borderRadius === 'none'
        ? '0px'
        : '4px'
      : styleKey === 'soft-ui'
      ? ui.borderRadius === 'none'
        ? '0px'
        : '24px'
      : radiusMap[ui.borderRadius] || meta.defaultRadius;

  const btnRadius =
    styleKey === 'brutalist'
      ? '0px'
      : ui.buttonStyle === 'Pill'
      ? '9999px'
      : ui.buttonStyle === 'Square'
      ? '4px'
      : ui.buttonStyle === 'Rounded'
      ? rawRadius
      : styleKey === 'luxury' || styleKey === 'editorial'
      ? '3px'
      : '10px';

  const shadow =
    styleKey === 'flat-design' || ui.shadowIntensity === 'none'
      ? 'none'
      : styleKey === 'brutalist'
      ? `5px 5px 0px ${col.headingText}`
      : styleKey === 'neumorphism'
      ? '8px 8px 18px rgba(15, 23, 42, 0.11), -8px -8px 18px rgba(255, 255, 255, 0.88)'
      : ui.shadowIntensity === 'elevated' || styleKey === 'glassmorphism'
      ? '0 22px 48px -18px rgba(15, 23, 42, 0.24)'
      : styleKey === 'soft-ui'
      ? '0 16px 38px -14px rgba(15, 23, 42, 0.12)'
      : '0 10px 26px -12px rgba(15, 23, 42, 0.10)';

  const motionDisabled = anim.intensity === 'None';
  const durationMs = motionDisabled
    ? 0
    : styleKey === 'brutalist'
    ? 90
    : styleKey === 'luxury'
    ? Math.max(anim.durationMs || 520, 520)
    : anim.durationMs && anim.durationMs > 0
    ? anim.durationMs
    : anim.intensity === 'Subtle'
    ? 220
    : anim.intensity === 'Moderate'
    ? 380
    : 520;

  const easing =
    styleKey === 'creative'
      ? 'cubic-bezier(0.34, 1.56, 0.64, 1)'
      : styleKey === 'luxury' || styleKey === 'editorial'
      ? 'cubic-bezier(0.22, 1, 0.36, 1)'
      : styleKey === 'brutalist'
      ? 'linear'
      : anim.easing || 'cubic-bezier(0.16, 1, 0.3, 1)';

  const sectionPadding =
    styleKey === 'luxury'
      ? '88px'
      : styleKey === 'dashboard-ui'
      ? '32px'
      : ui.spacing === 'compact'
      ? '40px'
      : ui.spacing === 'spacious'
      ? '84px'
      : '60px';

  const cardGap =
    ui.cardSpacing === 'compact' ? '12px' : ui.cardSpacing === 'spacious' ? '26px' : '18px';

  // Ensure Dark Design stays dark & legible even if user picked a light preset palette before switching UI style
  const bgLuminance = estimateLuminance(col.background);
  const darkAdjust = styleKey === 'dark-design' && bgLuminance > 0.45;
  const neuAdjust = styleKey === 'neumorphism' && col.background.toUpperCase() === '#FFFFFF';

  const resolvedBg = darkAdjust ? '#0B0F19' : neuAdjust ? '#EAEFF6' : col.background;
  const resolvedSurface = darkAdjust ? '#121829' : neuAdjust ? '#EAEFF6' : col.surface;
  const resolvedCard = darkAdjust ? '#182136' : neuAdjust ? '#EAEFF6' : col.cardBg;
  const resolvedHeading = darkAdjust ? '#F8FAFC' : col.headingText;
  const resolvedBody = darkAdjust ? '#CBD5E1' : col.bodyText;
  const resolvedBorder = darkAdjust ? '#2A3650' : col.border;
  const resolvedSecondary = darkAdjust ? '#1E293B' : col.secondary;
  const resolvedFooter = darkAdjust ? '#080C15' : col.footerBg || resolvedSurface;
  const resolvedMuted = darkAdjust ? '#94A3B8' : col.mutedText || '#8A93A6';
  const resolvedLink = col.linkColor || col.accent;
  const resolvedHover = col.hoverColor || col.primary;
  const customGradient = buildGradientCss(col);
  const gradTargets = col.gradientTargets || {};
  const gradEnabled = Boolean(col.gradientEnabled);
  const gradOnBg = gradEnabled && Boolean(gradTargets.background);
  const gradOnButtons = gradEnabled && gradTargets.buttons !== false;
  const gradOnCards = gradEnabled && Boolean(gradTargets.cards);
  const gradOnHero = gradEnabled && gradTargets.hero !== false;
  const displayFont = t.displayFont || t.headingFont;

  const fontStack = (name: string) => {
    const clean = String(name || 'Inter').trim();
    const map: Record<string, string> = {
      'Times New Roman': "'Times New Roman', Times, Georgia, serif",
      Georgia: "Georgia, 'Times New Roman', serif",
      Cambria: "Cambria, Georgia, serif",
      Garamond: "Garamond, 'EB Garamond', Georgia, serif",
      'Palatino Linotype': "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
      Constantia: "Constantia, Georgia, serif",
      Baskerville: "Baskerville, 'Libre Baskerville', Georgia, serif",
      Arial: "Arial, Helvetica, sans-serif",
      'Arial Narrow': "'Arial Narrow', Arial, sans-serif",
      Calibri: "Calibri, 'Carlito', 'Segoe UI', Arial, sans-serif",
      Aptos: "'Aptos', 'Inter', 'Segoe UI', system-ui, sans-serif",
      'Aptos Display': "'Aptos Display', 'Plus Jakarta Sans', 'Segoe UI', sans-serif",
      Helvetica: "'Helvetica Neue', Helvetica, Arial, sans-serif",
      Verdana: "Verdana, Geneva, sans-serif",
      Tahoma: "Tahoma, Geneva, Verdana, sans-serif",
      'Segoe UI': "'Segoe UI', Roboto, system-ui, sans-serif",
      'Trebuchet MS': "'Trebuchet MS', 'Gill Sans', sans-serif",
      'Century Gothic': "'Century Gothic', Futura, sans-serif",
      Impact: "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",
      Bahnschrift: "Bahnschrift, 'DIN Alternate', 'Roboto', sans-serif",
      'Franklin Gothic': "'Franklin Gothic Medium', 'Arial Narrow', Arial, sans-serif",
      'Cooper Black': "'Cooper Black', 'Archivo Black', Georgia, serif",
      Consolas: "Consolas, 'JetBrains Mono', monospace",
      'Courier New': "'Courier New', Courier, monospace",
      'Lucida Console': "'Lucida Console', Monaco, monospace"
    };
    return map[clean] || `'${clean}', system-ui, -apple-system, sans-serif`;
  };

  const slideOffsetX =
    anim.direction === 'left' ? '20px' : anim.direction === 'right' ? '-20px' : '0px';
  const slideOffsetY =
    anim.direction === 'down' ? '-16px' : anim.direction === 'up' ? '16px' : '0px';

  return `/* =========================================================================
   BUILDEX Single-Source-of-Truth Design Tokens & 15 UI System Architecture
   Active System: ${meta.name} (${styleKey})
   ========================================================================= */

:root {
  --primary-color: ${col.primary};
  --secondary-color: ${resolvedSecondary};
  --accent-color: ${col.accent};
  --background-color: ${resolvedBg};
  --surface-color: ${resolvedSurface};
  --heading-color: ${resolvedHeading};
  --body-color: ${resolvedBody};
  --button-color: ${col.buttonBg};
  --button-text-color: ${col.buttonText};
  --border-color: ${resolvedBorder};
  --card-bg: ${resolvedCard};
  --footer-bg: ${resolvedFooter};
  --muted-color: ${resolvedMuted};
  --link-color: ${resolvedLink};
  --hover-color: ${resolvedHover};
  --gradient-bg: ${customGradient};
  --gradient-enabled: ${gradEnabled ? '1' : '0'};
  --gradient-hero: ${gradOnHero ? customGradient : 'none'};

  --color-primary: var(--primary-color);
  --color-secondary: var(--secondary-color);
  --color-accent: var(--accent-color);
  --color-bg: var(--background-color);
  --color-surface: var(--surface-color);
  --color-heading: var(--heading-color);
  --color-body: var(--body-color);
  --color-btn-bg: var(--button-color);
  --color-btn-text: var(--button-text-color);
  --color-border: var(--border-color);
  --color-card: var(--card-bg);
  --color-footer: var(--footer-bg);

  --font-heading: ${fontStack(t.headingFont)};
  --font-display: ${fontStack(displayFont)};
  --font-subheading: ${fontStack(t.subheadingFont)};
  --font-body: ${fontStack(t.bodyFont)};
  --font-nav: ${fontStack(t.navFont)};
  --font-button: ${fontStack(t.buttonFont)};
  --font-label: ${fontStack(t.labelFont)};
  --font-caption: ${fontStack(t.captionFont)};

  --heading-size: ${t.headingSize}px;
  --body-size: ${t.bodySize}px;
  --heading-weight: ${t.headingWeight};
  --body-weight: ${t.bodyWeight};
  --line-height: ${t.lineHeight};
  --letter-spacing: ${t.letterSpacing}em;
  --text-transform: ${t.textTransform || 'none'};
  --text-decoration: ${t.textDecoration || 'none'};
  --text-align: ${ui.contentAlignment || t.alignment || 'left'};

  --radius-card: ${rawRadius};
  --radius-btn: ${btnRadius};
  --shadow-card: ${shadow};
  --section-padding: ${sectionPadding};
  --card-gap: ${cardGap};
  --motion-duration: ${durationMs}ms;
  --motion-delay: ${motionDisabled ? 0 : anim.delayMs || 0}ms;
  --motion-easing: ${easing};
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  max-width: 100%;
  overflow-x: hidden;
  background-color: var(--background-color);
  color: var(--body-color);
  font-family: var(--font-body);
  font-size: var(--body-size);
  font-weight: var(--body-weight);
  line-height: var(--line-height);
}

.bx-site-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--background-color);
  ${gradOnBg ? 'background-image: var(--gradient-bg);' : ''}
  color: var(--body-color);
  font-family: var(--font-body);
  font-size: var(--body-size);
  font-weight: var(--body-weight);
  line-height: var(--line-height);
  position: relative;
  overflow-x: hidden;
}

.bx-site-shell h1,
.bx-site-shell .bx-h1 {
  font-family: var(--font-heading);
  color: var(--heading-color);
  font-weight: var(--heading-weight);
  letter-spacing: var(--letter-spacing);
  text-transform: var(--text-transform);
  text-decoration: var(--text-decoration);
  font-size: clamp(1.75rem, 4.2vw, var(--heading-size));
  line-height: 1.14;
  margin: 0;
}

.bx-site-shell h2,
.bx-site-shell h3,
.bx-site-shell h4 {
  font-family: var(--font-subheading);
  color: var(--heading-color);
  font-weight: 700;
  letter-spacing: var(--letter-spacing);
  margin: 0;
}

.bx-nav-link {
  font-family: var(--font-nav);
  transition: all var(--motion-duration) var(--motion-easing);
}

.bx-label {
  font-family: var(--font-label);
}

.bx-caption {
  font-family: var(--font-caption);
}

.bx-btn-primary {
  font-family: var(--font-button);
  background: ${
    ui.buttonStyle === 'Outlined'
      ? 'transparent'
      : ui.buttonStyle === 'Gradient' || styleKey === 'gradient-design' || gradOnButtons
      ? customGradient
      : col.buttonBg
  };
  color: ${ui.buttonStyle === 'Outlined' ? col.buttonBg : col.buttonText};
  border: ${
    styleKey === 'brutalist'
      ? `2px solid ${resolvedHeading}`
      : ui.buttonStyle === 'Outlined'
      ? `1.5px solid ${col.buttonBg}`
      : '1px solid transparent'
  };
  border-radius: var(--radius-btn);
  box-shadow: ${
    styleKey === 'brutalist'
      ? `4px 4px 0px ${resolvedHeading}`
      : styleKey === 'neumorphism'
      ? '5px 5px 12px rgba(15,23,42,0.14), -4px -4px 10px rgba(255,255,255,0.6)'
      : styleKey === 'flat-design'
      ? 'none'
      : '0 4px 14px -4px rgba(15, 23, 42, 0.22)'
  };
  cursor: pointer;
  transition: transform var(--motion-duration) var(--motion-easing), box-shadow var(--motion-duration) var(--motion-easing), background var(--motion-duration) ease, opacity var(--motion-duration) ease;
}

.bx-btn-secondary {
  font-family: var(--font-button);
  background-color: var(--surface-color);
  color: var(--heading-color);
  border: ${styleKey === 'brutalist' ? `2px solid ${resolvedHeading}` : '1px solid var(--border-color)'};
  border-radius: var(--radius-btn);
  cursor: pointer;
  transition: all var(--motion-duration) var(--motion-easing);
}

.bx-card {
  background-color: var(--card-bg);
  border: ${styleKey === 'brutalist' ? `2px solid ${resolvedHeading}` : styleKey === 'neumorphism' ? '1px solid transparent' : '1px solid var(--border-color)'};
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  ${
    ui.cardStyle === 'Glass' || styleKey === 'glassmorphism'
      ? `background: color-mix(in srgb, ${resolvedCard} 68%, transparent); backdrop-filter: blur(18px) saturate(150%); -webkit-backdrop-filter: blur(18px) saturate(150%); border: 1px solid rgba(255, 255, 255, 0.36);`
      : ''
  }
  ${
    gradOnCards
      ? `background-image: linear-gradient(135deg, color-mix(in srgb, ${resolvedCard} 88%, transparent), color-mix(in srgb, ${resolvedCard} 78%, transparent)), ${customGradient};`
      : ''
  }
  ${
    ui.cardStyle === 'Flat' || styleKey === 'flat-design'
      ? 'box-shadow: none !important;'
      : ''
  }
  transition: transform var(--motion-duration) var(--motion-easing), box-shadow var(--motion-duration) var(--motion-easing), border-color var(--motion-duration) ease, background var(--motion-duration) ease;
}

.bx-input {
  background-color: var(--surface-color);
  color: var(--heading-color);
  border: ${styleKey === 'brutalist' ? `2px solid ${resolvedHeading}` : '1px solid var(--border-color)'};
  border-radius: ${styleKey === 'brutalist' ? '0px' : '10px'};
  transition: all var(--motion-duration) ease;
}

.bx-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-color) 18%, transparent);
}

/* ---------------- PER-SYSTEM STRUCTURAL CANVAS & INTERACTION SIGNATURES ---------------- */

/* 1. Modern Minimal */
.bx-site-shell[data-ui-style="modern-minimal"] .bx-card:hover {
  border-color: var(--primary-color);
  transform: ${motionDisabled ? 'none' : 'translateY(-1px)'};
}
.bx-site-shell[data-ui-style="modern-minimal"] .bx-btn-primary:hover {
  opacity: 0.92;
  transform: ${motionDisabled ? 'none' : 'translateY(-1px)'};
}

/* 2. Glassmorphism */
.bx-site-shell[data-ui-style="glassmorphism"] {
  background-image:
    radial-gradient(46rem 32rem at 12% 8%, color-mix(in srgb, var(--accent-color) 24%, transparent), transparent 60%),
    radial-gradient(42rem 30rem at 88% 18%, color-mix(in srgb, var(--primary-color) 20%, transparent), transparent 62%),
    radial-gradient(38rem 28rem at 50% 90%, color-mix(in srgb, var(--secondary-color) 65%, transparent), transparent 65%);
}
.bx-site-shell[data-ui-style="glassmorphism"] .bx-header {
  background: color-mix(in srgb, var(--surface-color) 65%, transparent) !important;
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
}
.bx-site-shell[data-ui-style="glassmorphism"] .bx-card:hover {
  transform: ${motionDisabled ? 'none' : 'translateY(-4px)'};
  border-color: rgba(255, 255, 255, 0.72);
  box-shadow: 0 24px 48px -14px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

/* 3. Neumorphism */
.bx-site-shell[data-ui-style="neumorphism"] .bx-input {
  border-color: transparent;
  background-color: var(--background-color);
  box-shadow: inset 4px 4px 9px rgba(15, 23, 42, 0.1), inset -4px -4px 9px rgba(255, 255, 255, 0.85);
}
.bx-site-shell[data-ui-style="neumorphism"] .bx-btn-primary:hover {
  transform: translateY(-1px);
}
.bx-site-shell[data-ui-style="neumorphism"] .bx-btn-primary:active {
  transform: scale(0.98);
  box-shadow: inset 3px 3px 8px rgba(15, 23, 42, 0.28), inset -3px -3px 8px rgba(255, 255, 255, 0.2);
}
.bx-site-shell[data-ui-style="neumorphism"] .bx-card:hover {
  box-shadow: 10px 10px 22px rgba(15, 23, 42, 0.14), -10px -10px 22px rgba(255, 255, 255, 0.92);
}

/* 4. Bento Grid */
.bx-site-shell[data-ui-style="bento-grid"] .bx-bento-lead {
  grid-column: span 1 / span 1;
}
@media (min-width: 768px) {
  .bx-site-shell[data-ui-style="bento-grid"] .bx-bento-lead {
    grid-column: span 2 / span 2;
  }
}
.bx-site-shell[data-ui-style="bento-grid"] .bx-card:hover {
  transform: ${motionDisabled ? 'none' : 'scale(1.015)'};
  border-color: var(--primary-color);
}

/* 5. Editorial */
.bx-site-shell[data-ui-style="editorial"] .bx-header {
  border-bottom: 2px solid var(--heading-color) !important;
}
.bx-site-shell[data-ui-style="editorial"] .bx-editorial-rule {
  border-top: 2px solid var(--heading-color);
  border-bottom: 1px solid var(--border-color);
}
.bx-site-shell[data-ui-style="editorial"] .bx-card {
  box-shadow: none;
  border-left: none;
  border-right: none;
  border-radius: 0px;
}
.bx-site-shell[data-ui-style="editorial"] .bx-nav-link {
  position: relative;
  border-radius: 0px !important;
}
.bx-site-shell[data-ui-style="editorial"] .bx-nav-link:hover {
  text-decoration: underline;
  text-underline-offset: 6px;
}

/* 6. Luxury */
.bx-site-shell[data-ui-style="luxury"] .bx-card {
  border-color: color-mix(in srgb, var(--accent-color) 35%, var(--border-color));
}
.bx-site-shell[data-ui-style="luxury"] .bx-btn-primary {
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 11px;
}
.bx-site-shell[data-ui-style="luxury"] .bx-card:hover {
  border-color: var(--accent-color);
  transform: ${motionDisabled ? 'none' : 'translateY(-3px)'};
}

/* 7. Corporate */
.bx-site-shell[data-ui-style="corporate"] .bx-card {
  border-top: 3px solid var(--primary-color);
}
.bx-site-shell[data-ui-style="corporate"] .bx-card:hover {
  background-color: color-mix(in srgb, var(--secondary-color) 35%, var(--card-bg));
}

/* 8. Creative */
.bx-site-shell[data-ui-style="creative"] .bx-card:hover {
  transform: ${motionDisabled ? 'none' : 'translateY(-5px) rotate(-0.6deg) scale(1.015)'};
  border-color: var(--accent-color);
}
.bx-site-shell[data-ui-style="creative"] .bx-btn-primary:hover {
  transform: ${motionDisabled ? 'none' : 'translateY(-3px) rotate(0.8deg) scale(1.03)'};
}

/* 9. Brutalist */
.bx-site-shell[data-ui-style="brutalist"] {
  background-image: linear-gradient(to right, color-mix(in srgb, var(--heading-color) 5%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--heading-color) 5%, transparent) 1px, transparent 1px);
  background-size: 32px 32px;
}
.bx-site-shell[data-ui-style="brutalist"] .bx-header {
  border-bottom: 3px solid var(--heading-color) !important;
}
.bx-site-shell[data-ui-style="brutalist"] .bx-card,
.bx-site-shell[data-ui-style="brutalist"] .bx-badge,
.bx-site-shell[data-ui-style="brutalist"] .bx-btn-primary,
.bx-site-shell[data-ui-style="brutalist"] .bx-btn-secondary,
.bx-site-shell[data-ui-style="brutalist"] .bx-input {
  border-radius: 0px !important;
}
.bx-site-shell[data-ui-style="brutalist"] .bx-btn-primary:hover {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0px var(--heading-color);
}
.bx-site-shell[data-ui-style="brutalist"] .bx-btn-primary:active {
  transform: translate(3px, 3px);
  box-shadow: 0px 0px 0px var(--heading-color);
}
.bx-site-shell[data-ui-style="brutalist"] .bx-card:hover {
  transform: translate(-2px, -2px);
  box-shadow: 8px 8px 0px var(--heading-color);
}

/* 10. Material Design */
.bx-site-shell[data-ui-style="material-design"] .bx-input {
  border: none;
  border-bottom: 2px solid var(--border-color);
  border-radius: 8px 8px 0 0;
  background-color: var(--secondary-color);
}
.bx-site-shell[data-ui-style="material-design"] .bx-input:focus {
  border-bottom-color: var(--primary-color);
  box-shadow: none;
}
.bx-site-shell[data-ui-style="material-design"] .bx-card:hover {
  box-shadow: 0 18px 34px -10px rgba(15, 23, 42, 0.22);
  transform: ${motionDisabled ? 'none' : 'translateY(-2px)'};
}

/* 11. Soft UI */
.bx-site-shell[data-ui-style="soft-ui"] .bx-card:hover {
  transform: ${motionDisabled ? 'none' : 'translateY(-4px)'};
  box-shadow: 0 22px 44px -12px rgba(139, 124, 246, 0.2);
}

/* 12. Flat Design */
.bx-site-shell[data-ui-style="flat-design"] .bx-card,
.bx-site-shell[data-ui-style="flat-design"] .bx-btn-primary,
.bx-site-shell[data-ui-style="flat-design"] .bx-header {
  box-shadow: none !important;
}
.bx-site-shell[data-ui-style="flat-design"] .bx-card:hover {
  background-color: var(--secondary-color);
  border-color: var(--primary-color);
  transform: none;
}

/* 13. Gradient Design */
.bx-site-shell[data-ui-style="gradient-design"] {
  background-image:
    radial-gradient(50rem 30rem at 85% -5%, color-mix(in srgb, var(--accent-color) 28%, transparent), transparent 60%),
    radial-gradient(45rem 30rem at 10% 95%, color-mix(in srgb, var(--primary-color) 22%, transparent), transparent 62%);
}
.bx-site-shell[data-ui-style="gradient-design"] .bx-card {
  border: 1.5px solid transparent;
  background: linear-gradient(var(--card-bg), var(--card-bg)) padding-box,
    linear-gradient(135deg, var(--primary-color), var(--accent-color)) border-box;
}
.bx-site-shell[data-ui-style="gradient-design"] .bx-card:hover {
  transform: ${motionDisabled ? 'none' : 'translateY(-4px)'};
  box-shadow: 0 18px 38px -12px color-mix(in srgb, var(--primary-color) 35%, transparent);
}

/* 14. Dashboard UI */
.bx-site-shell[data-ui-style="dashboard-ui"] .bx-card:hover {
  border-color: var(--accent-color);
  transform: none;
}

/* 15. Dark Design */
.bx-site-shell[data-ui-style="dark-design"] {
  color-scheme: dark;
}
.bx-site-shell[data-ui-style="dark-design"] .bx-card {
  box-shadow: 0 16px 36px -14px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
.bx-site-shell[data-ui-style="dark-design"] .bx-card:hover {
  border-color: var(--accent-color);
  box-shadow: 0 0 0 1px var(--accent-color), 0 20px 44px -14px rgba(0, 0, 0, 0.65);
  transform: ${motionDisabled ? 'none' : 'translateY(-3px)'};
}

/* Interactive Card Modes, Page Transitions & Advanced Animations */
@keyframes bxPreviewReveal {
  from {
    opacity: ${anim.fadeEffects ? '0' : '1'};
    transform: ${
      anim.scaleIn
        ? `scale(0.97) translate3d(${slideOffsetX}, ${slideOffsetY}, 0)`
        : anim.slideEffects
        ? `translate3d(${slideOffsetX}, ${slideOffsetY}, 0)`
        : 'none'
    };
  }
  to {
    opacity: 1;
    transform: scale(1) translate3d(0px, 0px, 0);
  }
}

@keyframes bxPageEnter {
  from {
    opacity: ${motionDisabled ? '1' : '0'};
    transform: ${
      motionDisabled
        ? 'none'
        : anim.direction === 'left'
        ? 'translate3d(14px, 0px, 0)'
        : anim.direction === 'right'
        ? 'translate3d(-14px, 0px, 0)'
        : 'translate3d(0px, 10px, 0)'
    };
  }
  to {
    opacity: 1;
    transform: translate3d(0px, 0px, 0);
  }
}

@keyframes bxAmbientDrift {
  0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
  50% { transform: translate3d(14px, -12px, 0) scale(1.06); }
}

@keyframes bxFloatSlow {
  0%, 100% { transform: translate3d(0px, 0px, 0) rotate(0deg); }
  50% { transform: translate3d(0px, -12px, 0) rotate(4deg); }
}

@keyframes bxFloatReverse {
  0%, 100% { transform: translate3d(0px, 0px, 0) rotate(18deg); }
  50% { transform: translate3d(-8px, 10px, 0) rotate(24deg); }
}

@keyframes bxOrbitSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes bxGradientPan {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.bx-reveal {
  animation: ${
    motionDisabled || (!anim.fadeEffects && !anim.slideEffects && !anim.scrollReveals && !anim.scaleIn)
      ? 'none'
      : `bxPreviewReveal var(--motion-duration) var(--motion-easing) var(--motion-delay) both`
  };
}

.bx-page-transition {
  animation: ${
    motionDisabled || anim.pageTransitions === false
      ? 'none'
      : `bxPageEnter ${Math.max(180, Math.min(durationMs, 420))}ms var(--motion-easing) both`
  };
}

.bx-scroll-item {
  opacity: ${motionDisabled || anim.scrollReveals === false ? '1' : '0'};
  transform: ${motionDisabled || anim.scrollReveals === false ? 'none' : `translate3d(${slideOffsetX}, ${slideOffsetY}, 0)`};
  transition: opacity var(--motion-duration) var(--motion-easing) var(--bx-stagger-delay, 0ms),
    transform var(--motion-duration) var(--motion-easing) var(--bx-stagger-delay, 0ms);
}

.bx-scroll-item.is-visible {
  opacity: 1;
  transform: translate3d(0px, 0px, 0);
}

.bx-header.is-scrolled {
  box-shadow: ${styleKey === 'flat-design' ? 'none' : '0 10px 30px -16px rgba(15, 23, 42, 0.2)'};
}

.bx-hero-gradient-text {
  background: linear-gradient(120deg, var(--heading-color), var(--primary-color), var(--accent-color));
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent !important;
  ${anim.gradientAnimation && !motionDisabled ? 'animation: bxGradientPan 7s ease infinite;' : ''}
}

.bx-btn-primary:hover {
  filter: ${motionDisabled ? 'none' : 'brightness(1.06)'};
}

.bx-media-zoom {
  transition: transform ${motionDisabled ? '0ms' : '420ms'} var(--motion-easing);
}

.bx-card:hover .bx-media-zoom {
  transform: ${motionDisabled ? 'none' : 'scale(1.04)'};
}

${
  anim.threeDEffects && !motionDisabled
    ? `.bx-card:hover { transform: perspective(800px) rotateX(2.5deg) rotateY(-2.5deg) translateY(-4px) !important; }`
    : ''
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    transition-duration: 0.01ms !important;
  }
  .bx-scroll-item {
    opacity: 1 !important;
    transform: none !important;
  }
}
`;
}
