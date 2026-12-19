import { getRecommendedCustomization, normalizeCustomization } from '../styles/tokens';
import type {
  BuildexCustomization,
  ProjectSpecification,
  WebsiteCategory,
  WebsitePageItem
} from '../types/buildex';

export type DemoCategory =
  | 'Business'
  | 'E-commerce'
  | 'Portfolio'
  | 'SaaS'
  | 'Restaurant'
  | 'Agency'
  | 'Education'
  | 'Dashboard';

export const DEMO_CATEGORIES: DemoCategory[] = [
  'Business',
  'E-commerce',
  'Portfolio',
  'SaaS',
  'Restaurant',
  'Agency',
  'Education',
  'Dashboard'
];

export interface DemoWebsiteEntry {
  id: string;
  category: DemoCategory;
  name: string;
  designStyle: string;
  shortDescription: string;
  highlightTags: string[];
  accentColors: [string, string, string]; // [background, primary, accent]
  spec: ProjectSpecification;
  customization: BuildexCustomization;
}

function makePages(
  items: Array<{ id: string; slug: string; name: string; purpose: string; isHomepage?: boolean }>
): WebsitePageItem[] {
  return items.map((item, idx) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    purpose: item.purpose,
    enabled: true,
    isHomepage: item.isHomepage ?? idx === 0
  }));
}

function buildDemo(config: {
  id: string;
  category: DemoCategory;
  specCategory: WebsiteCategory;
  name: string;
  purpose: string;
  audience: string;
  roles: string[];
  features: string[];
  designStyle: string;
  shortDescription: string;
  highlightTags: string[];
  headingFont: string;
  bodyFont: string;
  headerStyle: BuildexCustomization['uiDesign']['headerStyle'];
  heroLayout: BuildexCustomization['uiDesign']['heroLayout'];
  buttonStyle: BuildexCustomization['uiDesign']['buttonStyle'];
  cardStyle: BuildexCustomization['uiDesign']['cardStyle'];
  gridStructure: BuildexCustomization['uiDesign']['gridStructure'];
  colours: BuildexCustomization['colours'];
  pages: Array<{ id: string; slug: string; name: string; purpose: string; isHomepage?: boolean }>;
  animationIntensity?: BuildexCustomization['animations']['intensity'];
}): DemoWebsiteEntry {
  const spec: ProjectSpecification = {
    websiteName: config.name,
    category: config.specCategory,
    purpose: config.purpose,
    targetAudience: config.audience,
    userRoles: config.roles,
    mainFeatures: config.features,
    expectedPages: config.pages.map((p) => p.name),
    designDirection: config.designStyle,
    uiComponents: ['Header', 'Hero', 'Cards', 'Forms', 'Footer'],
    navigationStructure: config.headerStyle,
    interactions: ['Search', 'Filters', 'Tabs', 'Forms'],
    backendRequirements: 'REST API',
    databaseRequirements: 'SQLite',
    authenticationRequirements: 'Optional',
    technicalPreferences: 'React + TypeScript + Tailwind CSS',
    clarifications: []
  };

  const base = getRecommendedCustomization(config.specCategory);
  const customization = normalizeCustomization(
    {
      ...base,
      typography: {
        ...base.typography,
        headingFont: config.headingFont,
        subheadingFont: config.headingFont,
        bodyFont: config.bodyFont,
        navFont: config.bodyFont,
        buttonFont: config.bodyFont,
        labelFont: config.bodyFont,
        captionFont: config.bodyFont
      },
      colours: config.colours,
      uiDesign: {
        ...base.uiDesign,
        style: config.designStyle,
        headerStyle: config.headerStyle,
        heroLayout: config.heroLayout,
        buttonStyle: config.buttonStyle,
        cardStyle: config.cardStyle,
        gridStructure: config.gridStructure,
        navigationStyle: config.designStyle === 'Dashboard UI' ? 'Sidebar' : base.uiDesign.navigationStyle
      },
      animations: {
        ...base.animations,
        intensity: config.animationIntensity || 'Moderate',
        scrollReveals: true,
        hoverAnimations: true,
        pageTransitions: true,
        backgroundMotion: true,
        floatingElements: true
      },
      pages: makePages(config.pages),
      seo: {
        siteTitle: `${config.name} — ${config.category} Demo`,
        metaDescription: config.shortDescription,
        keywords: [config.name.toLowerCase(), config.category.toLowerCase(), config.designStyle.toLowerCase()],
        canonicalUrl: `https://buildex-web.vercel.app/demos/${config.id}`,
        socialImageUrl: '',
        allowIndexing: false,
        structuredDataType: 'Auto'
      }
    },
    spec
  );

  return {
    id: config.id,
    category: config.category,
    name: config.name,
    designStyle: config.designStyle,
    shortDescription: config.shortDescription,
    highlightTags: config.highlightTags,
    accentColors: [config.colours.background, config.colours.primary, config.colours.accent],
    spec,
    customization
  };
}

export const DEMO_WEBSITES: DemoWebsiteEntry[] = [
  buildDemo({
    id: 'meridian-advisory',
    category: 'Business',
    specCategory: 'Business',
    name: 'Meridian Advisory',
    purpose: 'Executive strategy, financial transformation, and global market advisory for growing enterprises.',
    audience: 'Founders, CFOs, and leadership teams',
    roles: ['Visitor', 'Client', 'Partner'],
    features: ['Service Catalogue', 'Case Studies', 'Consultation Booking', 'Team Directory'],
    designStyle: 'Corporate',
    shortDescription: 'Executive consulting website featuring governance grids, partner spotlights, and consultation booking.',
    highlightTags: ['Corporate Grid', 'Trust Metrics', 'Inquiry Form'],
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    headerStyle: 'Sticky',
    heroLayout: 'Split screen',
    buttonStyle: 'Rounded',
    cardStyle: 'Border',
    gridStructure: '3-column',
    colours: {
      paletteName: 'Corporate',
      primary: '#1B365D',
      secondary: '#EEF3F9',
      accent: '#2B6CB0',
      background: '#F6F8FB',
      surface: '#FFFFFF',
      headingText: '#10243E',
      bodyText: '#4F6078',
      buttonBg: '#1B365D',
      buttonText: '#FFFFFF',
      border: '#DCE4EE',
      cardBg: '#FFFFFF',
      footerBg: '#EEF3F9'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Executive landing overview and practice highlights', isHomepage: true },
      { id: 'services', slug: 'services', name: 'Services', purpose: 'Advisory practices and enterprise deliverables' },
      { id: 'about', slug: 'about-us', name: 'About Us', purpose: 'Leadership partners and global offices' },
      { id: 'contact', slug: 'contact-us', name: 'Contact Us', purpose: 'Consultation booking and executive inquiries' }
    ]
  }),

  buildDemo({
    id: 'aurelia-atelier',
    category: 'E-commerce',
    specCategory: 'Ecommerce',
    name: 'Aurelia Atelier',
    purpose: 'Curated home objects, ceramics, and sculptural lighting crafted in small seasonal editions.',
    audience: 'Interior designers and design-conscious homeowners',
    roles: ['Shopper', 'Member', 'Admin'],
    features: ['Product Filtering', 'Shopping Cart', 'Checkout Flow', 'Wishlist', 'Collections'],
    designStyle: 'Luxury',
    shortDescription: 'Refined storefront with editorial spacing, interactive catalogue filtering, and working cart drawer.',
    highlightTags: ['Working Cart', 'Luxury Palette', 'Filterable Shop'],
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Inter',
    headerStyle: 'Standard',
    heroLayout: 'Product showcase',
    buttonStyle: 'Square',
    cardStyle: 'Flat',
    gridStructure: '3-column',
    colours: {
      paletteName: 'Luxury',
      primary: '#1E1B18',
      secondary: '#F5EFE8',
      accent: '#B78A68',
      background: '#FAF8F5',
      surface: '#FFFFFF',
      headingText: '#1E1B18',
      bodyText: '#5F574F',
      buttonBg: '#1E1B18',
      buttonText: '#FAF8F5',
      border: '#E9E0D6',
      cardBg: '#FFFFFF',
      footerBg: '#F5EFE8'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Seasonal showcase and featured editions', isHomepage: true },
      { id: 'shop', slug: 'shop', name: 'Shop', purpose: 'Full catalogue with live filters and add-to-cart' },
      { id: 'collections', slug: 'products', name: 'Products', purpose: 'Curated product detail views' },
      { id: 'cart', slug: 'cart', name: 'Shopping Cart', purpose: 'Cart review and checkout summary' },
      { id: 'contact', slug: 'contact-us', name: 'Contact Us', purpose: 'Trade inquiries and studio appointments' }
    ]
  }),

  buildDemo({
    id: 'kora-studio',
    category: 'Portfolio',
    specCategory: 'Portfolio',
    name: 'Kora Studio',
    purpose: 'Independent architecture and spatial design portfolio showcasing residences, galleries, and monographs.',
    audience: 'Art directors, developers, and private clients',
    roles: ['Visitor', 'Client'],
    features: ['Project Gallery', 'Case Study Details', 'Press Notes', 'Commission Inquiry'],
    designStyle: 'Editorial',
    shortDescription: 'Magazine-inspired portfolio built with bold serif mastheads, ruled spreads, and case-study navigation.',
    highlightTags: ['Editorial Spread', 'Serif Hierarchy', 'Case Studies'],
    headingFont: 'Playfair Display',
    bodyFont: 'Work Sans',
    headerStyle: 'Minimal',
    heroLayout: 'Text focused',
    buttonStyle: 'Outlined',
    cardStyle: 'Flat',
    gridStructure: '2-column',
    colours: {
      paletteName: 'Editorial',
      primary: '#191D24',
      secondary: '#F1EFEA',
      accent: '#B45309',
      background: '#FCFBF8',
      surface: '#FFFFFF',
      headingText: '#191D24',
      bodyText: '#555E6D',
      buttonBg: '#191D24',
      buttonText: '#FFFFFF',
      border: '#E5E1D8',
      cardBg: '#FFFFFF',
      footerBg: '#F4F1EB'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Editorial cover and featured monographs', isHomepage: true },
      { id: 'portfolio', slug: 'portfolio', name: 'Portfolio', purpose: 'Curated architectural works' },
      { id: 'about', slug: 'about-us', name: 'About Us', purpose: 'Practice ethos and recognition' },
      { id: 'contact', slug: 'contact-us', name: 'Contact Us', purpose: 'Commission inquiries' }
    ]
  }),

  buildDemo({
    id: 'pulsetrack-cloud',
    category: 'SaaS',
    specCategory: 'SaaS',
    name: 'Pulsetrack Cloud',
    purpose: 'Release velocity telemetry, SLO tracking, and incident review workflows for engineering teams.',
    audience: 'CTOs, platform engineers, and SRE leaders',
    roles: ['Member', 'Admin', 'Viewer'],
    features: ['Interactive Pricing', 'Product Dashboard', 'Documentation', 'Feature Highlights', 'Auth Flows'],
    designStyle: 'Bento Grid',
    shortDescription: 'Modern SaaS product site organized as a modular bento mosaic with pricing tiers and live workspace preview.',
    highlightTags: ['Bento Mosaic', 'Glass Accents', 'SaaS Flow'],
    headingFont: 'Space Grotesk',
    bodyFont: 'DM Sans',
    headerStyle: 'Sticky',
    heroLayout: 'Dashboard preview',
    buttonStyle: 'Pill',
    cardStyle: 'Bento cards',
    gridStructure: 'bento',
    animationIntensity: 'Advanced',
    colours: {
      paletteName: 'Modern',
      primary: '#5B4BC4',
      secondary: '#F1EFFA',
      accent: '#2563EB',
      background: '#F7F8FC',
      surface: '#FFFFFF',
      headingText: '#151D33',
      bodyText: '#58647D',
      buttonBg: '#5B4BC4',
      buttonText: '#FFFFFF',
      border: '#E4E7F2',
      cardBg: '#FFFFFF',
      footerBg: '#F1EFFA'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Bento feature overview and platform showcase', isHomepage: true },
      { id: 'features', slug: 'features', name: 'Features', purpose: 'Detailed telemetry and workflow capabilities' },
      { id: 'pricing', slug: 'pricing', name: 'Pricing', purpose: 'Transparent tier plans' },
      { id: 'docs', slug: 'documentation', name: 'Documentation', purpose: 'Integration quickstart guides' },
      { id: 'login', slug: 'login', name: 'Login', purpose: 'Member sign-in page' }
    ]
  }),

  buildDemo({
    id: 'hearth-and-olive',
    category: 'Restaurant',
    specCategory: 'Business',
    name: 'Hearth & Olive',
    purpose: 'Wood-fired Mediterranean kitchen with seasonal tasting menus, cellar pairings, and instant table reservations.',
    audience: 'Local diners and private dining guests',
    roles: ['Guest', 'Host'],
    features: ['Seasonal Menu', 'Table Reservations', 'Private Events', 'Chef Story'],
    designStyle: 'Modern Minimal',
    shortDescription: 'Calm warm-ivory hospitality website highlighting seasonal plates, wine pairings, and booking flow.',
    highlightTags: ['Minimal Rhythm', 'Menu Showcase', 'Reservations'],
    headingFont: 'Lora',
    bodyFont: 'Plus Jakarta Sans',
    headerStyle: 'Transparent',
    heroLayout: 'Centered',
    buttonStyle: 'Pill',
    cardStyle: 'Rounded',
    gridStructure: '3-column',
    colours: {
      paletteName: 'Nature',
      primary: '#1F4E3D',
      secondary: '#EDF5F0',
      accent: '#B78A68',
      background: '#FAF8F4',
      surface: '#FFFFFF',
      headingText: '#17261F',
      bodyText: '#53625A',
      buttonBg: '#1F4E3D',
      buttonText: '#FFFFFF',
      border: '#E1E6E0',
      cardBg: '#FFFFFF',
      footerBg: '#EDF5F0'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Evening ambience, highlights, and reservation CTA', isHomepage: true },
      { id: 'menu', slug: 'services', name: 'Services', purpose: 'Seasonal dinner menu and private dining' },
      { id: 'story', slug: 'about-us', name: 'About Us', purpose: 'Kitchen ethos and wood-fired craft' },
      { id: 'reserve', slug: 'contact-us', name: 'Contact Us', purpose: 'Table bookings and opening hours' }
    ]
  }),

  buildDemo({
    id: 'forma-collective',
    category: 'Agency',
    specCategory: 'Portfolio',
    name: 'Forma Collective',
    purpose: 'Brand systems, interactive web craft, and launch campaigns for ambitious product companies.',
    audience: 'Seed to Series B founders and marketing leads',
    roles: ['Visitor', 'Client'],
    features: ['Selected Works', 'Design Capabilities', 'Process Timeline', 'Project Brief Form'],
    designStyle: 'Creative',
    shortDescription: 'Expressive agency showcase featuring vibrant terracotta highlights, asymmetric compositions, and motion depth.',
    highlightTags: ['Creative Energy', 'Expressive Type', 'Work Index'],
    headingFont: 'Syne',
    bodyFont: 'Manrope',
    headerStyle: 'Sticky',
    heroLayout: 'Animated hero',
    buttonStyle: 'Rounded',
    cardStyle: 'Floating',
    gridStructure: '2-column',
    animationIntensity: 'Advanced',
    colours: {
      paletteName: 'Creative',
      primary: '#D95D39',
      secondary: '#FFF3EE',
      accent: '#7C3AED',
      background: '#FDFBF9',
      surface: '#FFFFFF',
      headingText: '#23192D',
      bodyText: '#62566D',
      buttonBg: '#D95D39',
      buttonText: '#FFFFFF',
      border: '#EFE4DF',
      cardBg: '#FFFFFF',
      footerBg: '#FFF3EE'
    },
    pages: [
      { id: 'home', slug: 'home', name: 'Home', purpose: 'Agency positioning and featured studio reel', isHomepage: true },
      { id: 'work', slug: 'portfolio', name: 'Portfolio', purpose: 'Brand and product launch case studies' },
      { id: 'services', slug: 'services', name: 'Services', purpose: 'Identity, web, and motion capabilities' },
      { id: 'contact', slug: 'contact-us', name: 'Contact Us', purpose: 'Project inquiry brief form' }
    ]
  }),

  buildDemo({
    id: 'sprout-lms',
    category: 'Education',
    specCategory: 'Education',
    name: 'Sprout LMS',
    purpose: 'Unified learning management platform with Student, Teacher, and Management dashboards, courses, grades, and attendance.',
    audience: 'Students, instructors, and academic administrators',
    roles: ['Student', 'Teacher', 'Administrator'],
    features: ['My Courses', 'Assignments', 'Assessments', 'Attendance', 'Gradebook', 'Learning Progress'],
    designStyle: 'Soft UI',
    shortDescription: 'Role-aware LMS workspace generated directly from BUILDEX with live course progress, quizzes, and grading.',
    highlightTags: ['Role Switcher', 'Courses & Grades', 'Soft UI'],
    headingFont: 'Outfit',
    bodyFont: 'Inter',
    headerStyle: 'Sticky',
    heroLayout: 'Split screen',
    buttonStyle: 'Rounded',
    cardStyle: 'Shadow',
    gridStructure: '3-column',
    colours: {
      paletteName: 'Education',
      primary: '#0F766E',
      secondary: '#E6F7F4',
      accent: '#14B8A6',
      background: '#F8FBFA',
      surface: '#FFFFFF',
      headingText: '#14223B',
      bodyText: '#4B5E73',
      buttonBg: '#0F766E',
      buttonText: '#FFFFFF',
      border: '#DCECE8',
      cardBg: '#FFFFFF',
      footerBg: '#E6F7F4'
    },
    pages: [
      { id: 'student-dash', slug: 'student-dashboard', name: 'Student Dashboard', purpose: 'Student overview with enrolled courses and progress', isHomepage: true },
      { id: 'courses', slug: 'my-courses', name: 'My Courses', purpose: 'Interactive course modules and lessons' },
      { id: 'assignments', slug: 'assignments', name: 'Assignments', purpose: 'Upcoming tasks and submissions' },
      { id: 'assessments', slug: 'assessments', name: 'Assessments', purpose: 'Quizzes and graded tests' },
      { id: 'attendance', slug: 'attendance', name: 'Attendance', purpose: 'Daily attendance tracker' },
      { id: 'gradebook', slug: 'gradebook', name: 'Gradebook', purpose: 'Scores and GPA summary' },
      { id: 'teacher-dash', slug: 'teacher-dashboard', name: 'Teacher Dashboard', purpose: 'Instructor overview and course tools' },
      { id: 'mgmt-dash', slug: 'management-dashboard', name: 'Management Dashboard', purpose: 'Campus reports and administration' }
    ]
  }),

  buildDemo({
    id: 'verbena-ops',
    category: 'Dashboard',
    specCategory: 'SaaS',
    name: 'Verbena Ops',
    purpose: 'Operations command center with sidebar navigation, live KPI filters, team workflows, and activity tables.',
    audience: 'Operations managers and analytics teams',
    roles: ['Admin', 'Analyst', 'Operator'],
    features: ['Sidebar Navigation', 'Live Filtering', 'Analytics Tables', 'Team Management', 'Activity Logs'],
    designStyle: 'Dashboard UI',
    shortDescription: 'Data-dense operations shell with structured sidebar layout, filterable KPI panels, and dark-navy precision.',
    highlightTags: ['Sidebar Shell', 'Dense Tables', 'KPI Metrics'],
    headingFont: 'Manrope',
    bodyFont: 'IBM Plex Sans',
    headerStyle: 'Sidebar Navigation',
    heroLayout: 'Dashboard preview',
    buttonStyle: 'Rounded',
    cardStyle: 'Border',
    gridStructure: '4-column',
    colours: {
      paletteName: 'Corporate',
      primary: '#182238',
      secondary: '#EEF2F8',
      accent: '#6D5CE7',
      background: '#F4F6FA',
      surface: '#FFFFFF',
      headingText: '#121A2D',
      bodyText: '#536179',
      buttonBg: '#182238',
      buttonText: '#FFFFFF',
      border: '#DFE5EE',
      cardBg: '#FFFFFF',
      footerBg: '#EEF2F8'
    },
    pages: [
      { id: 'dashboard', slug: 'dashboard', name: 'SaaS Dashboard', purpose: 'Primary KPI and workflow command overview', isHomepage: true },
      { id: 'analytics', slug: 'analytics', name: 'Analytics', purpose: 'Operational trends and filterable tables' },
      { id: 'users', slug: 'user-management', name: 'User Management', purpose: 'Role assignments and team roster' },
      { id: 'settings', slug: 'settings', name: 'Settings', purpose: 'Workspace configuration' }
    ]
  })
];
