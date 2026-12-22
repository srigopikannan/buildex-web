import { buildGradientCss, getDesignSystemKey } from './design-systems.js';
import { buildUniversalRouteRegistry } from './route-registry.js';
import type {
  BuildexCustomization,
  ProjectSpecification,
  WebsiteCategory,
  WebsitePagePlan
} from '../src/types/buildex.js';
import type {
  SiteCatalogItem,
  SiteCopyLocale,
  SiteRuntimeData
} from '../src/site-kit/types.js';

function clean(raw: string): string {
  return (raw || '').replace(/[`$\\]/g, '').replace(/"/g, "'").trim();
}

export const SITE_LOCALIZED_COPY: Record<'English' | 'Tamil' | 'Hindi', SiteCopyLocale> = {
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

export function getDomainCatalogItems(category: WebsiteCategory, spec: ProjectSpecification): {
  heroBadge: string;
  items: SiteCatalogItem[];
} {
  const brand = clean(spec.websiteName || 'Studio App');

  if (category === 'Ecommerce') {
    return {
      heroBadge: 'Multi-Category Marketplace',
      items: [
        { id: '1', title: `${brand} Wireless Studio Headphones`, subtitle: 'Active noise cancellation · 40hr battery · Free delivery [Sample Demo]', category: 'Electronics', price: 149, metric: '4.9 ★' },
        { id: '2', title: 'Minimal Everyday Backpack', subtitle: 'Water-resistant commuter carry · 16" laptop sleeve [Sample Demo]', category: 'Fashion & Bags', price: 89, metric: '4.8 ★' },
        { id: '3', title: 'Smart Ceramic Pour-Over Kettle', subtitle: 'Variable temperature control · Matte finish [Sample Demo]', category: 'Home & Kitchen', price: 119, metric: '4.7 ★' },
        { id: '4', title: 'Botanical Daily Skincare Set', subtitle: 'Gentle cleanser, vitamin serum & SPF moisturizer [Sample Demo]', category: 'Beauty & Care', price: 64, metric: '4.8 ★' },
        { id: '5', title: 'Mechanical Compact Keyboard', subtitle: 'Hot-swappable switches · USB-C & Bluetooth [Sample Demo]', category: 'Electronics', price: 129, metric: '4.9 ★' },
        { id: '6', title: 'Travel Organizer Companion Kit', subtitle: 'Modular zip pouches for cables & essentials [Sample Demo]', category: 'Accessories', price: 42, metric: '4.6 ★' }
      ]
    };
  }
  if (category === 'Restaurant') {
    return {
      heroBadge: 'Fresh Seasonal Kitchen',
      items: [
        { id: '1', title: 'Charred Herb Flatbread', subtitle: 'Wood-fired dough, whipped ricotta & roasted garlic [Sample Demo]', category: 'Starters', price: 14, metric: '4.9 ★' },
        { id: '2', title: 'Crispy Citrus Salmon Bowl', subtitle: 'Jasmine rice, charred greens & sesame glaze [Sample Demo]', category: 'Mains', price: 24, metric: '4.8 ★' },
        { id: '3', title: 'Wild Mushroom Truffle Pasta', subtitle: 'Fresh tagliatelle, thyme butter & aged parmesan [Sample Demo]', category: 'Mains', price: 22, metric: '4.9 ★' },
        { id: '4', title: 'Smoked Espresso Tiramisu', subtitle: 'Layered mascarpone cream & cocoa dusting [Sample Demo]', category: 'Desserts', price: 11, metric: '4.9 ★' },
        { id: '5', title: 'Spiced Blood Orange Cooler', subtitle: 'Fresh citrus, rosemary syrup & sparkling water [Sample Demo]', category: 'Drinks', price: 8, metric: '4.7 ★' }
      ]
    };
  }
  if (category === 'Portfolio') {
    return {
      heroBadge: 'Selected Works & Craft',
      items: [
        { id: '1', title: 'Architectural Brand Identity', subtitle: 'Visual system, editorial web & motion direction', category: 'Branding', price: 0, metric: '2026' },
        { id: '2', title: 'Interactive Product Experience', subtitle: 'Design tokens, interactive systems & onboarding', category: 'Product UX', price: 0, metric: '2026' },
        { id: '3', title: 'Editorial Archive Flagship', subtitle: 'Responsive typography & curated showcase', category: 'Web Design', price: 0, metric: '2025' },
        { id: '4', title: 'Spatial Experience Showcase', subtitle: 'Modular grids & interactive choreography', category: 'Interactive', price: 0, metric: '2025' }
      ]
    };
  }
  if (category === 'SaaS') {
    return {
      heroBadge: 'Modern Cloud Platform',
      items: [
        { id: '1', title: 'Automated Workflow Pipeline', subtitle: 'Orchestrate multi-step triggers reliably', category: 'Automation', price: 29, metric: '99.9% SLA' },
        { id: '2', title: 'Live Team Telemetry', subtitle: 'Monitor throughput, audit trails & custom alerts', category: 'Analytics', price: 59, metric: '<18ms' },
        { id: '3', title: 'Role-Based Access Vault', subtitle: 'SSO, scoped API tokens & encryption at rest', category: 'Security', price: 99, metric: 'SOC2 Ready' },
        { id: '4', title: 'Composable API Gateway', subtitle: 'Typed webhooks, SDKs & event streams', category: 'Developer', price: 49, metric: 'REST + WS' }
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
        { id: '1', title: `Designing Humane Interfaces for ${brand}`, subtitle: 'Long-form essays on typography and contrast', category: 'Design Systems', price: 0, metric: '6 min read' },
        { id: '2', title: 'Fluid Architecture Across Screens', subtitle: 'Responsive patterns beyond simple breakpoints', category: 'Engineering', price: 0, metric: '8 min read' },
        { id: '3', title: 'Crafted Motion Choreography', subtitle: 'Subtle curves & accessible reduced-motion states', category: 'UX Craft', price: 0, metric: '5 min read' }
      ]
    };
  }

  const baseFeatures =
    spec.mainFeatures.length > 0
      ? spec.mainFeatures.slice(0, 6)
      : ['Strategic Discovery', 'Core Service Modules', 'Client Experience Portal', 'Dedicated Reports'];

  return {
    heroBadge: `${spec.category} Experience`,
    items: baseFeatures.map((feat, idx) => ({
      id: String(idx + 1),
      title: clean(feat),
      subtitle: `[Sample Demo] Tailored ${spec.category.toLowerCase()} capability for ${spec.targetAudience || 'users'}.`,
      category: idx % 2 === 0 ? 'Core Module' : 'Workflow',
      price: 0,
      metric: `Module 0${idx + 1}`
    }))
  };
}

export function buildSiteRuntimeData(
  spec: ProjectSpecification,
  c: BuildexCustomization,
  pagePlan?: WebsitePagePlan
): SiteRuntimeData {
  const brand = clean(spec.websiteName || 'Buildex Studio');
  const purpose = clean(spec.purpose || 'Modern responsive web application tailored to your vision.');
  const seed = getDomainCatalogItems(spec.category, spec);
  const styleKey = getDesignSystemKey(c.uiDesign.style);

  const registry = buildUniversalRouteRegistry(spec, c);
  const routes = registry.routes.map((rt) => {
    const matchedPlanPage = pagePlan?.pages?.find(
      (pp) => pp.slug.toLowerCase() === rt.slug.toLowerCase() || pp.name.toLowerCase() === rt.name.toLowerCase()
    );
    return matchedPlanPage
      ? {
          ...rt,
          purpose: matchedPlanPage.purpose || rt.purpose,
          description: matchedPlanPage.description || rt.description,
          plannedSections: matchedPlanPage.sections.map((s) => ({
            id: s.id,
            name: s.name,
            type: s.type,
            description: s.description,
            components: s.components
          }))
        }
      : rt;
  });

  // CRITICAL: STRICT category isolation — NEVER turn on LMS/Education views for Ecommerce, SaaS, etc.
  const isLms = spec.category === 'Education';

  const primaryLangKey: 'English' | 'Tamil' | 'Hindi' =
    c.techStack.contentLanguage === 'Tamil'
      ? 'Tamil'
      : c.techStack.contentLanguage === 'Hindi'
      ? 'Hindi'
      : 'English';

  const useSidebar =
    styleKey === 'dashboard-ui' ||
    c.uiDesign.headerStyle === 'Sidebar Navigation' ||
    c.uiDesign.navigationStyle === 'Sidebar' ||
    (isLms && routes.length > 5 && c.uiDesign.headerStyle !== 'Minimal' && c.uiDesign.headerStyle !== 'Transparent');

  return {
    siteMeta: {
      brand,
      category: spec.category,
      purpose,
      heroBadge: seed.heroBadge,
      homepageSlug: registry.homepageSlug,
      alignment: c.uiDesign.contentAlignment || c.typography.alignment || 'left',
      uiStyle: c.uiDesign.style,
      styleKey,
      headerStyle: c.uiDesign.headerStyle,
      navigationStyle: c.uiDesign.navigationStyle,
      heroLayout: c.uiDesign.heroLayout,
      buttonStyle: c.uiDesign.buttonStyle,
      cardStyle: c.uiDesign.cardStyle,
      imagePresentation: c.uiDesign.imagePresentation,
      gridStructure: c.uiDesign.gridStructure,
      containerWidth: c.uiDesign.containerWidth,
      enableSearch: Boolean(c.ux.search),
      enableFilters: Boolean(c.ux.filters),
      enableCart: Boolean(c.ux.shoppingExperience),
      enableDashboard: Boolean(c.ux.dashboards),
      enableAuth: Boolean(c.ux.authFlows || c.techStack.auth !== 'None'),
      useSidebar,
      userRoles: Array.isArray(spec.userRoles) && spec.userRoles.length > 0 ? spec.userRoles : ['Visitor'],
      isLms,
      isMultilingual: c.techStack.contentLanguage === 'Multilingual',
      defaultLang: primaryLangKey,
      ux: {
        dropdowns: c.ux.dropdowns,
        tabs: c.ux.tabs,
        modals: c.ux.modals,
        notifications: c.ux.notifications,
        groups: c.ux.groups
      },
      animations: {
        intensity: c.animations.intensity,
        pageTransitions: c.animations.pageTransitions,
        fadeEffects: c.animations.fadeEffects,
        slideEffects: c.animations.slideEffects,
        scrollReveals: c.animations.scrollReveals,
        hoverAnimations: c.animations.hoverAnimations,
        buttonInteractions: c.animations.buttonInteractions,
        cardAnimations: c.animations.cardAnimations,
        scaleIn: c.animations.scaleIn,
        staggered: c.animations.staggered,
        threeDEffects: c.animations.threeDEffects,
        gradientAnimation: c.animations.gradientAnimation,
        floatingElements: c.animations.floatingElements,
        backgroundMotion: c.animations.backgroundMotion,
        motionGraphics: c.animations.motionGraphics,
        particleEffects: c.animations.particleEffects,
        parallax: c.animations.parallax,
        direction: c.animations.direction
      },
      uxArchitecture: c.uxArchitecture,
      layoutSections: c.layoutSections,
      gradient: {
        enabled: Boolean(c.colours.gradientEnabled),
        css: buildGradientCss(c.colours),
        targets: {
          background: Boolean(c.colours.gradientTargets?.background),
          hero: c.colours.gradientTargets?.hero !== false,
          buttons: c.colours.gradientTargets?.buttons !== false,
          cards: Boolean(c.colours.gradientTargets?.cards),
          sections: c.colours.gradientTargets?.sections !== false
        }
      },
      seo: {
        siteTitle: clean(c.seo?.siteTitle || brand),
        metaDescription: clean(c.seo?.metaDescription || purpose),
        keywords: Array.isArray(c.seo?.keywords) ? c.seo.keywords.map(k => clean(k)).filter(Boolean) : [brand, spec.category],
        canonicalUrl: c.seo?.canonicalUrl || '',
        socialImageUrl: c.seo?.socialImageUrl || '/brand-mark.svg',
        allowIndexing: c.seo?.allowIndexing !== false,
        structuredDataType: c.seo?.structuredDataType || 'Auto'
      }
    },
    routes,
    dynamicRoutes: registry.dynamicRoutes,
    features: (c.features || [])
      .filter((f) => f.enabled)
      .map((f) => ({
        name: clean(f.name),
        category: clean(f.category),
        description: clean(f.description)
      })),
    catalogItems: seed.items,
    copy:
      c.techStack.contentLanguage === 'Multilingual'
        ? SITE_LOCALIZED_COPY
        : { [primaryLangKey]: SITE_LOCALIZED_COPY[primaryLangKey] }
  };
}
