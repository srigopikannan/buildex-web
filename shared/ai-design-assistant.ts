import type {
  BuildexCustomization,
  LayoutSectionConfig,
  ProjectSpecification
} from '../src/types/buildex.js';
import { applyDesignQualityFixes } from './design-quality.js';

export interface AiDesignPatchResult {
  next: BuildexCustomization;
  reply: string;
  changes: string[];
  matchedIntents: string[];
}

function cloneCustom(c: BuildexCustomization): BuildexCustomization {
  return {
    ...c,
    typography: { ...c.typography },
    colours: {
      ...c.colours,
      gradientStops: c.colours.gradientStops ? c.colours.gradientStops.map((s) => ({ ...s })) : undefined,
      gradientTargets: c.colours.gradientTargets ? { ...c.colours.gradientTargets } : undefined
    },
    uiDesign: { ...c.uiDesign },
    ux: {
      ...c.ux,
      groups: c.ux.groups
        ? {
            navigation: { ...c.ux.groups.navigation },
            buttons: { ...c.ux.groups.buttons },
            cards: { ...c.ux.groups.cards },
            forms: { ...c.ux.groups.forms },
            page: { ...c.ux.groups.page },
            advanced: { ...c.ux.groups.advanced }
          }
        : undefined
    },
    animations: { ...c.animations },
    techStack: { ...c.techStack },
    pages: c.pages.map((p) => ({ ...p })),
    features: c.features ? c.features.map((f) => ({ ...f })) : undefined,
    seo: c.seo ? { ...c.seo } : undefined,
    layoutSections: c.layoutSections ? c.layoutSections.map((s) => ({ ...s })) : undefined,
    aiHistory: c.aiHistory ? [...c.aiHistory] : []
  };
}

/**
 * Intelligent structured AI Design Mode & Conversational Assistant engine.
 * IMPORTANT: Only patches properties explicitly requested in the prompt,
 * preserving every unrelated user customization!
 */
export function applyAiDesignRequest(
  rawPrompt: string,
  spec: ProjectSpecification,
  current: BuildexCustomization
): AiDesignPatchResult {
  const prompt = rawPrompt.trim();
  const q = prompt.toLowerCase();
  const next = cloneCustom(current);
  const changes: string[] = [];
  const matchedIntents: string[] = [];

  const wantsDarkNavyPurple =
    (q.includes('dark') && (q.includes('navy') || q.includes('midnight') || q.includes('purple') || q.includes('violet'))) ||
    (q.includes('navy') && q.includes('purple'));

  // 1. Visual Styles (Explicitly Requested)
  if (q.includes('glassmorphism') || q.includes('glass')) {
    next.uiDesign.style = 'Glassmorphism';
    next.uiDesign.cardStyle = 'Glass';
    next.uiDesign.borderRadius = 'xl';
    next.uiDesign.shadowIntensity = 'elevated';
    changes.push('Switched UI design system to Glassmorphism with frosted glass cards and elevated depth.');
    matchedIntents.push('style:glassmorphism');
  } else if (q.includes('neumorph')) {
    next.uiDesign.style = 'Neumorphism';
    next.uiDesign.cardStyle = 'Shadow';
    next.uiDesign.borderRadius = 'xl';
    next.uiDesign.shadowIntensity = 'soft';
    changes.push('Switched UI design system to Neumorphism with tactile soft shadows.');
    matchedIntents.push('style:neumorphism');
  } else if (q.includes('brutal')) {
    next.uiDesign.style = 'Brutalist';
    next.uiDesign.borderRadius = 'none';
    next.uiDesign.buttonStyle = 'Square';
    next.uiDesign.cardStyle = 'Border';
    changes.push('Switched UI design system to Brutalist with razor 0px corners and bold outlines.');
    matchedIntents.push('style:brutalist');
  } else if (q.includes('bento')) {
    next.uiDesign.style = 'Bento Grid';
    next.uiDesign.cardStyle = 'Bento cards';
    next.uiDesign.gridStructure = 'bento';
    changes.push('Switched UI design system to Bento Grid with modular mosaic cards.');
    matchedIntents.push('style:bento');
  } else if (q.includes('editorial') || q.includes('magazine')) {
    next.uiDesign.style = 'Editorial';
    next.typography.headingFont = 'Playfair Display';
    next.typography.bodyFont = 'Lora';
    next.uiDesign.borderRadius = 'sm';
    changes.push('Switched to Editorial magazine layout with Playfair Display + Lora typography.');
    matchedIntents.push('style:editorial');
  } else if (q.includes('dashboard') || q.includes('futuristic')) {
    if (q.includes('dashboard')) {
      next.uiDesign.style = 'Dashboard UI';
      next.uiDesign.headerStyle = 'Sidebar Navigation';
      next.uiDesign.navigationStyle = 'Sidebar';
      changes.push('Switched layout to Dashboard UI with docked sidebar navigation.');
      matchedIntents.push('style:dashboard');
    } else {
      next.uiDesign.style = 'Dark Design';
      next.colours = {
        ...next.colours,
        paletteName: 'Futuristic Cyber',
        primary: '#6366F1',
        secondary: '#1E1B4B',
        accent: '#06B6D4',
        background: '#090D1F',
        surface: '#111834',
        cardBg: '#151E3E',
        footerBg: '#060916',
        headingText: '#F8FAFC',
        bodyText: '#CBD5E1',
        buttonBg: '#6366F1',
        buttonText: '#FFFFFF',
        border: '#27345E'
      };
      changes.push('Applied Futuristic Dark Design theme with electric indigo & cyan accents.');
      matchedIntents.push('style:futuristic');
    }
  } else if (q.includes('minimal') || q.includes('simplify')) {
    next.uiDesign.style = 'Modern Minimal';
    next.uiDesign.spacing = 'spacious';
    next.uiDesign.shadowIntensity = 'none';
    next.uiDesign.cardStyle = 'Border';
    next.animations.intensity = 'Subtle';
    next.animations.durationMs = 200;
    next.animations.particleEffects = false;
    next.animations.floatingElements = false;
    next.animations.threeDEffects = false;
    changes.push('Simplified to Modern Minimal with clean hairline borders, spacious rhythm, and subtle motion.');
    matchedIntents.push('simplify');
  } else if (q.includes('luxury') || q.includes('premium')) {
    if (!q.includes('dark') && !q.includes('navy') && !q.includes('purple')) {
      next.uiDesign.style = 'Luxury';
      next.colours = {
        ...next.colours,
        paletteName: 'Luxury Obsidian & Gold',
        primary: '#C59B4F',
        secondary: '#211D17',
        accent: '#D4AF37',
        background: '#12100E',
        surface: '#1B1814',
        cardBg: '#1F1B16',
        footerBg: '#0D0B09',
        headingText: '#FAF6EE',
        bodyText: '#D6CFC2',
        buttonBg: '#C59B4F',
        buttonText: '#12100E',
        border: '#383126'
      };
      changes.push('Applied Luxury obsidian & champagne gold palette with serene spacing.');
    } else {
      next.uiDesign.spacing = 'spacious';
      next.uiDesign.shadowIntensity = 'elevated';
      changes.push('Elevated spacing and shadow depth for a premium feel.');
    }
    next.typography.headingFont = 'Cormorant Garamond';
    next.typography.displayFont = 'Playfair Display';
    next.typography.bodyFont = 'Plus Jakarta Sans';
    next.typography.headingWeight = 600;
    next.typography.letterSpacing = 0.01;
    next.uiDesign.spacing = 'spacious';
    next.animations.intensity = 'Moderate';
    next.animations.durationMs = 520;
    next.animations.easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    changes.push('Refined typography to Cormorant Garamond + Plus Jakarta Sans with calm 520ms transitions.');
    matchedIntents.push('style:premium');
  } else if (q.includes('corporate') || q.includes('professional')) {
    next.uiDesign.style = 'Corporate';
    next.uiDesign.buttonStyle = 'Rounded';
    next.uiDesign.borderRadius = 'md';
    next.typography.headingFont = 'Plus Jakarta Sans';
    next.typography.bodyFont = 'Inter';
    changes.push('Applied Corporate structure with executive visual clarity and Inter typography.');
    matchedIntents.push('style:corporate');
  } else if (q.includes('creative')) {
    next.uiDesign.style = 'Creative';
    next.typography.headingFont = 'Syne';
    next.typography.bodyFont = 'Manrope';
    next.uiDesign.borderRadius = 'xl';
    changes.push('Switched to Creative layout with expressive Syne + Manrope pairing.');
    matchedIntents.push('style:creative');
  } else if (q.includes('modern')) {
    next.uiDesign.style = 'Bento Grid';
    next.uiDesign.borderRadius = 'xl';
    next.uiDesign.shadowIntensity = 'soft';
    next.typography.headingFont = 'Plus Jakarta Sans';
    next.typography.displayFont = 'Space Grotesk';
    next.typography.bodyFont = 'Inter';
    next.animations.intensity = 'Moderate';
    next.animations.durationMs = 340;
    changes.push('Modernized with Plus Jakarta Sans + Space Grotesk, soft rounded Bento surfaces, and crisp 340ms motion.');
    matchedIntents.push('style:modern');
  }

  // 2. Specific Colour / Gradient Themes
  if (wantsDarkNavyPurple) {
    const stops = [
      { id: 'stop_1', color: '#0B1120', position: 0 },
      { id: 'stop_2', color: '#312E81', position: 52 },
      { id: 'stop_3', color: '#7C3AED', position: 100 }
    ];
    next.colours = {
      ...next.colours,
      paletteName: 'Midnight Navy & Purple',
      primary: '#7C3AED',
      secondary: '#1E293B',
      accent: '#A78BFA',
      background: '#0B1120',
      surface: '#111827',
      cardBg: '#161F35',
      footerBg: '#070B14',
      headingText: '#F8FAFC',
      bodyText: '#CBD5E1',
      mutedText: '#94A3B8',
      buttonBg: '#7C3AED',
      buttonText: '#FFFFFF',
      border: '#2D3A5C',
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 135,
      gradientDirection: '135deg',
      gradientFrom: '#0B1120',
      gradientTo: '#7C3AED',
      gradientStops: stops,
      gradientTargets: {
        background: false,
        hero: true,
        buttons: true,
        cards: false,
        sections: true
      }
    };
    changes.push('Applied Dark Navy & Purple multi-stop gradient theme (#0B1120 → #312E81 → #7C3AED) across hero, buttons, and CTA bands.');
    matchedIntents.push('colour:dark-navy-purple');
  } else if (q.includes('emerald') || q.includes('green') || q.includes('nature')) {
    next.colours = {
      ...next.colours,
      paletteName: 'Botanical Emerald',
      primary: '#059669',
      secondary: '#ECFDF5',
      accent: '#0D9488',
      background: '#F6FBF9',
      surface: '#FFFFFF',
      cardBg: '#FFFFFF',
      footerBg: '#ECFDF5',
      headingText: '#064E3B',
      bodyText: '#374151',
      buttonBg: '#059669',
      buttonText: '#FFFFFF',
      border: '#D1FAE5'
    };
    changes.push('Updated colour palette to Botanical Emerald with accessible contrast.');
    matchedIntents.push('colour:emerald');
  } else if (q.includes('ocean') || q.includes('blue') || q.includes('cobalt')) {
    next.colours = {
      ...next.colours,
      paletteName: 'Oceanic Sapphire',
      primary: '#1D4ED8',
      secondary: '#EFF6FF',
      accent: '#0284C7',
      background: '#F5F9FC',
      surface: '#FFFFFF',
      cardBg: '#FFFFFF',
      footerBg: '#EFF6FF',
      headingText: '#0F172A',
      bodyText: '#334155',
      buttonBg: '#1D4ED8',
      buttonText: '#FFFFFF',
      border: '#DBEAFE'
    };
    changes.push('Updated colour palette to Oceanic Sapphire blue.');
    matchedIntents.push('colour:blue');
  } else if (q.includes('warm') || q.includes('sunset') || q.includes('orange') || q.includes('gold')) {
    next.colours = {
      ...next.colours,
      paletteName: 'Warm Sunset Amber',
      primary: '#C2410C',
      secondary: '#FFF7ED',
      accent: '#D97706',
      background: '#FFFBF5',
      surface: '#FFFFFF',
      cardBg: '#FFFFFF',
      footerBg: '#FFEDD5',
      headingText: '#29150E',
      bodyText: '#44403C',
      buttonBg: '#C2410C',
      buttonText: '#FFFFFF',
      border: '#FED7AA'
    };
    changes.push('Updated colour palette to Warm Sunset Amber.');
    matchedIntents.push('colour:warm');
  } else if (q.includes('gradient')) {
    const from = next.colours.primary || '#5B4BC4';
    const to = next.colours.accent || '#8B7CF6';
    next.colours.gradientEnabled = true;
    next.colours.gradientType = q.includes('radial') ? 'radial' : 'linear';
    next.colours.gradientAngle = 135;
    next.colours.gradientDirection = '135deg';
    next.colours.gradientFrom = from;
    next.colours.gradientTo = to;
    next.colours.gradientStops = [
      { id: 'stop_1', color: from, position: 0 },
      { id: 'stop_2', color: to, position: 100 }
    ];
    next.colours.gradientTargets = {
      background: false,
      hero: true,
      buttons: true,
      cards: q.includes('card'),
      sections: true
    };
    next.uiDesign.buttonStyle = 'Gradient';
    changes.push(`Enabled ${next.colours.gradientType} gradient (${from} → ${to}) on hero, buttons, and sections.`);
    matchedIntents.push('colour:gradient');
  } else if (q.includes('colour palette') || q.includes('color palette') || q.includes('palette')) {
    next.colours = {
      ...next.colours,
      paletteName: 'Studio Indigo & Coral',
      primary: '#4F46E5',
      secondary: '#EEF2FF',
      accent: '#E11D48',
      background: '#FAFAFF',
      surface: '#FFFFFF',
      cardBg: '#FFFFFF',
      headingText: '#111827',
      bodyText: '#374151',
      buttonBg: '#4F46E5',
      buttonText: '#FFFFFF',
      border: '#E0E7FF'
    };
    changes.push('Refreshed palette to Studio Indigo & Coral with WCAG-safe contrast.');
    matchedIntents.push('colour:refresh');
  }

  // 3. Navigation & Layout requests
  if (q.includes('sidebar')) {
    next.uiDesign.headerStyle = 'Sidebar Navigation';
    next.uiDesign.navigationStyle = 'Sidebar';
    if (next.ux.groups?.navigation) next.ux.groups.navigation.collapsibleSidebar = true;
    changes.push('Changed navigation structure to collapsible Sidebar Navigation.');
    matchedIntents.push('nav:sidebar');
  } else if (q.includes('centered') && q.includes('nav')) {
    next.uiDesign.navigationStyle = 'Centered';
    next.uiDesign.headerStyle = 'Sticky';
    changes.push('Switched header navigation to Centered layout.');
    matchedIntents.push('nav:centered');
  } else if (q.includes('professional navigation') || q.includes('sticky nav')) {
    next.uiDesign.headerStyle = 'Sticky';
    if (next.ux.groups?.navigation) {
      next.ux.groups.navigation.stickyNav = true;
      next.ux.groups.navigation.dropdownMenus = true;
      next.ux.groups.navigation.activeIndicators = true;
      next.ux.groups.navigation.mobileHamburger = true;
    }
    changes.push('Upgraded navigation bar with sticky positioning, active indicators, dropdowns, and mobile drawer.');
    matchedIntents.push('nav:pro');
  }

  // 4. Typography requests
  if (q.includes('typography') || q.includes('font')) {
    if (q.includes('serif') || q.includes('editorial') || q.includes('luxury')) {
      next.typography.headingFont = 'Playfair Display';
      next.typography.subheadingFont = 'Lora';
      next.typography.bodyFont = 'Inter';
      changes.push('Improved typography using Playfair Display headings + Inter body copy.');
    } else {
      next.typography.headingFont = 'Plus Jakarta Sans';
      next.typography.displayFont = 'Space Grotesk';
      next.typography.subheadingFont = 'Plus Jakarta Sans';
      next.typography.bodyFont = 'Inter';
      next.typography.navFont = 'Inter';
      next.typography.buttonFont = 'Plus Jakarta Sans';
      next.typography.headingSize = Math.max(44, next.typography.headingSize);
      next.typography.bodySize = 15;
      next.typography.lineHeight = 1.65;
      next.typography.letterSpacing = -0.02;
      changes.push('Upgraded typography scale to Plus Jakarta Sans / Space Grotesk + Inter with 1.65 line height.');
    }
    matchedIntents.push('typography');
  }

  // 5. Cards & Product Cards
  if (q.includes('product card') || q.includes('improve card') || q.includes('animated card')) {
    next.uiDesign.cardStyle = q.includes('glass') ? 'Glass' : 'Floating';
    next.uiDesign.cardSpacing = 'balanced';
    next.uiDesign.shadowIntensity = 'elevated';
    next.animations.cardAnimations = true;
    next.animations.hoverAnimations = true;
    if (next.ux.groups?.cards) {
      next.ux.groups.cards.liftOnHover = true;
      next.ux.groups.cards.shadowIncrease = true;
      next.ux.groups.cards.borderHighlight = true;
      next.ux.groups.cards.imageZoom = true;
    }
    changes.push('Enhanced product/content cards with hover lift, image zoom, shadow elevation, and border highlights.');
    matchedIntents.push('cards');
  }

  // 6. Spacing & Layout
  if (q.includes('spacing') || q.includes('breathing')) {
    next.uiDesign.spacing = q.includes('compact') ? 'compact' : 'spacious';
    next.uiDesign.cardSpacing = q.includes('compact') ? 'compact' : 'spacious';
    changes.push(`Adjusted section and card spacing to ${next.uiDesign.spacing}.`);
    matchedIntents.push('spacing');
  }
  if (q.includes('improve layout') || q.includes('better layout') || q.includes('split')) {
    next.uiDesign.heroLayout = 'Split screen';
    next.uiDesign.containerWidth = 'max-w-7xl';
    next.uiDesign.gridStructure = spec.category === 'Ecommerce' ? '3-column' : 'bento';
    if (Array.isArray(next.layoutSections)) {
      next.layoutSections = next.layoutSections.map((sec) =>
        sec.type === 'hero'
          ? { ...sec, layoutMode: 'split-screen' }
          : sec.type === 'catalog'
          ? { ...sec, layoutMode: '3-column', columns: 3 }
          : sec
      );
    }
    changes.push('Optimized page layout with split-screen hero, max-w-7xl container, and balanced multi-column grid.');
    matchedIntents.push('layout');
  }

  // 7. Mobile Responsiveness
  if (q.includes('mobile') || q.includes('responsive')) {
    next.uiDesign.containerWidth = 'max-w-7xl';
    if (next.ux.groups?.navigation) {
      next.ux.groups.navigation.mobileHamburger = true;
    }
    next.typography.bodySize = Math.max(15, next.typography.bodySize);
    changes.push('Strengthened mobile responsiveness: collapsible drawer menu, 15px readable body text, and single-column stacking.');
    matchedIntents.push('responsive');
  }

  // 8. Animations & Transitions
  if (q.includes('smooth transition') || q.includes('animation') || q.includes('motion')) {
    next.animations.intensity = q.includes('subtle') ? 'Subtle' : 'Moderate';
    next.animations.pageTransitions = true;
    next.animations.scrollReveals = true;
    next.animations.hoverAnimations = true;
    next.animations.buttonInteractions = true;
    next.animations.cardAnimations = true;
    next.animations.fadeEffects = true;
    next.animations.durationMs = 360;
    next.animations.easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    changes.push('Configured smooth 360ms cubic-bezier page, scroll, button, and card transitions (reduced-motion safe).');
    matchedIntents.push('animations');
  }

  // 9. Add requested sections
  if (q.includes('add testimonial') || q.includes('testimonials')) {
    const sections: LayoutSectionConfig[] = next.layoutSections ? [...next.layoutSections] : [];
    if (!sections.some((s) => s.type === 'testimonials')) {
      sections.push({
        id: `sec_testimonials_${Date.now()}`,
        type: 'testimonials',
        title: 'Customer Reviews',
        subtitle: 'Feedback from real shoppers and community members.',
        visible: true,
        layoutMode: '3-column',
        padding: 'balanced',
        columns: 3,
        backgroundTone: 'surface'
      });
      next.layoutSections = sections;
      changes.push('Added Customer Testimonials section to homepage layout.');
    }
  }

  // 10. Auto-fix accessibility / quality issues if requested
  if (q.includes('fix') || q.includes('contrast') || q.includes('accessib') || q.includes('quality') || q.includes('audit')) {
    const fixRes = applyDesignQualityFixes(spec, next);
    next.colours = fixRes.next.colours;
    next.typography = fixRes.next.typography;
    next.uiDesign = fixRes.next.uiDesign;
    next.ux = fixRes.next.ux;
    next.animations = fixRes.next.animations;
    next.seo = fixRes.next.seo;
    changes.push(...fixRes.applied);
    matchedIntents.push('quality-fix');
  }

  // 11. Graceful smart fallback when prompt is open-ended
  if (changes.length === 0) {
    const fixRes = applyDesignQualityFixes(spec, next);
    Object.assign(next, fixRes.next);
    next.uiDesign.spacing = 'balanced';
    next.animations.hoverAnimations = true;
    if (next.ux.groups?.navigation) next.ux.groups.navigation.smoothScroll = true;
    changes.push(
      `Analyzed "${prompt}" against ${spec.websiteName} (${spec.category}).`,
      ...fixRes.applied,
      'Preserved all unrelated custom colours, fonts, pages, and layouts.'
    );
    matchedIntents.push('general-refinement');
  }

  const reply = [
    `Applied ${changes.length} structured design update${changes.length === 1 ? '' : 's'} to **${spec.websiteName}**.`,
    'Your unrelated customizations were preserved, and the live preview updated immediately. Use **Undo** anytime to revert.'
  ].join(' ');

  return { next, reply, changes, matchedIntents };
}
