export type WebsiteCategory =
  | 'Ecommerce'
  | 'Portfolio'
  | 'SaaS'
  | 'Education'
  | 'Restaurant'
  | 'Business'
  | 'Blog'
  | 'Social'
  | 'Custom';

export type InputSourceType =
  | 'description'
  | 'url'
  | 'screenshot'
  | 'recording'
  | 'zip'
  | 'code'
  | 'git';

export interface UploadedInputFile {
  name: string;
  mimeType: string;
  size: number;
  dataBase64?: string;
  textContent?: string;
  previewUrl?: string;
}

export interface ProjectSpecification {
  websiteName: string;
  category: WebsiteCategory;
  purpose: string;
  targetAudience: string;
  userRoles: string[];
  mainFeatures: string[];
  expectedPages: string[];
  designDirection: string;
  uiComponents: string[];
  navigationStructure: string;
  interactions: string[];
  backendRequirements: string;
  databaseRequirements: string;
  authenticationRequirements: string;
  technicalPreferences: string;
  clarifications: string[];
}

export interface TypographyConfig {
  headingFont: string;
  subheadingFont: string;
  bodyFont: string;
  navFont: string;
  buttonFont: string;
  displayFont?: string;
  labelFont: string;
  captionFont: string;
  headingSize: number;
  bodySize: number;
  headingWeight: number;
  bodyWeight: number;
  lineHeight: number;
  letterSpacing: number;
  alignment: 'left' | 'center' | 'right';
  textTransform: 'none' | 'uppercase' | 'capitalize';
  textDecoration?: 'none' | 'underline' | 'line-through';
}

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export interface GradientTargets {
  background?: boolean;
  hero?: boolean;
  buttons?: boolean;
  cards?: boolean;
  sections?: boolean;
}

export interface ColourSystemConfig {
  paletteName: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  headingText: string;
  bodyText: string;
  mutedText?: string;
  buttonBg: string;
  buttonText: string;
  linkColor?: string;
  hoverColor?: string;
  border: string;
  cardBg: string;
  footerBg?: string;
  gradientEnabled?: boolean;
  gradientType?: 'linear' | 'radial';
  gradientAngle?: number;
  gradientDirection?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientStops?: GradientStop[];
  gradientTargets?: GradientTargets;
}

export type LayoutSectionType =
  | 'hero'
  | 'catalog'
  | 'features'
  | 'stats'
  | 'testimonials'
  | 'faq'
  | 'newsletter'
  | 'cta'
  | 'custom';

export type SectionLayoutMode =
  | 'container'
  | 'full-width'
  | '2-column'
  | '3-column'
  | 'split-screen'
  | 'grid'
  | 'flex-row'
  | 'flex-col'
  | 'sidebar';

export interface LayoutSectionConfig {
  id: string;
  type: LayoutSectionType;
  title: string;
  subtitle?: string;
  visible: boolean;
  layoutMode: SectionLayoutMode;
  padding: 'compact' | 'balanced' | 'spacious';
  alignment?: 'left' | 'center' | 'right';
  useGradient?: boolean;
  columns?: 1 | 2 | 3 | 4;
  ctaLabel?: string;
  secondaryCtaLabel?: string;
  backgroundTone?: 'default' | 'surface' | 'secondary' | 'primary' | 'gradient';
  order?: number;
}

export interface AiAssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  changes?: string[];
  timestamp: string;
}

export interface UxCanvasNode {
  id: string;
  componentId: string;
  category: string;
  variant: string;
  label: string;
  locked?: boolean;
  props: {
    width?: 'full' | '2/3' | '1/2' | '1/3' | 'auto';
    height?: 'compact' | 'standard' | 'tall';
    columns?: 1 | 2 | 3 | 4;
    alignment?: 'left' | 'center' | 'right';
    padding?: 'compact' | 'balanced' | 'spacious';
    margin?: 'none' | 'sm' | 'md' | 'lg';
    visible?: boolean;
    clickAction?: 'navigate' | 'open-modal' | 'scroll' | 'submit' | 'filter' | 'toggle';
    destination?: string;
    interactionState?: 'default' | 'hover-elevated' | 'active-pill' | 'loading-capable';
    navigationType?: 'horizontal' | 'centered' | 'sidebar' | 'drawer' | 'tabs';
    dropdownBehavior?: 'hover' | 'click' | 'mega-menu' | 'none';
    fields?: string[];
    validationBehavior?: 'live' | 'on-submit' | 'inline-strict';
    submitAction?: 'toast' | 'redirect' | 'api-post';
    responsiveBehavior?: 'stack-mobile' | 'scroll-x' | 'collapse-drawer' | 'hide-mobile';
  };
}

export interface UxArchitectureConfig {
  enabled: boolean;
  snapToGrid: boolean;
  showGuides: boolean;
  activeViewport: 'desktop' | 'tablet' | 'mobile';
  canvas: {
    desktop: UxCanvasNode[];
    tablet: UxCanvasNode[];
    mobile: UxCanvasNode[];
  };
  aiNotes?: string[];
}

export interface UIDesignConfig {
  style: string;
  headerStyle:
    | 'Standard'
    | 'Sticky'
    | 'Fixed'
    | 'Transparent'
    | 'Minimal'
    | 'Mega menu'
    | 'Sidebar Navigation';
  navigationStyle: 'Horizontal' | 'Centered' | 'Split' | 'Drawer' | 'Sidebar';
  heroLayout:
    | 'Centered'
    | 'Split screen'
    | 'Full image'
    | 'Full video'
    | 'Text and illustration'
    | 'Dashboard preview'
    | 'Product showcase'
    | 'Animated hero'
    | 'Text focused';
  buttonStyle: 'Rounded' | 'Pill' | 'Square' | 'Outlined' | 'Solid' | 'Gradient' | 'Icon buttons';
  cardStyle: 'Flat' | 'Rounded' | 'Glass' | 'Shadow' | 'Border' | 'Floating' | 'Bento cards';
  imagePresentation: string;
  borderRadius: 'none' | 'sm' | 'md' | 'xl' | 'full';
  shadowIntensity: 'none' | 'soft' | 'elevated';
  spacing: 'compact' | 'balanced' | 'spacious';
  cardSpacing?: 'compact' | 'balanced' | 'spacious';
  containerWidth: 'max-w-5xl' | 'max-w-6xl' | 'max-w-7xl';
  gridStructure: '1-column' | '2-column' | '3-column' | '4-column' | 'bento';
  contentAlignment?: 'left' | 'center' | 'right';
  sectionLayouts: string[];
}

export interface InteractionGroupsConfig {
  navigation: {
    stickyNav: boolean;
    dropdownMenus: boolean;
    megaMenus: boolean;
    collapsibleSidebar: boolean;
    mobileHamburger: boolean;
    activeIndicators: boolean;
    smoothScroll: boolean;
  };
  buttons: {
    hoverColorChange: boolean;
    scaleOnHover: boolean;
    iconMovement: boolean;
    rippleEffect: boolean;
    loadingState: boolean;
    disabledState: boolean;
    clickFeedback: boolean;
  };
  cards: {
    liftOnHover: boolean;
    shadowIncrease: boolean;
    borderHighlight: boolean;
    imageZoom: boolean;
    tiltEffect: boolean;
    expandableCards: boolean;
    flipCards: boolean;
  };
  forms: {
    liveValidation: boolean;
    errorMessages: boolean;
    successMessages: boolean;
    passwordToggle: boolean;
    multiStepForms: boolean;
    dynamicFields: boolean;
    inputFocusEffects: boolean;
  };
  page: {
    tabs: boolean;
    accordions: boolean;
    modals: boolean;
    drawers: boolean;
    tooltips: boolean;
    popovers: boolean;
    toastNotifications: boolean;
    searchSuggestions: boolean;
    filtering: boolean;
    sorting: boolean;
    pagination: boolean;
    infiniteScroll: boolean;
  };
  advanced: {
    dragAndDrop: boolean;
    interactiveCharts: boolean;
    liveSearch: boolean;
    realtimeNotifications: boolean;
    interactiveDashboards: boolean;
    multiStepOnboarding: boolean;
  };
}

export interface UXInteractionsConfig {
  navigationBehavior: string;
  search: boolean;
  filters: boolean;
  forms: boolean;
  dashboards: boolean;
  onboarding: boolean;
  authFlows: boolean;
  shoppingExperience: boolean;
  userProfiles: boolean;
  interactiveSections: boolean;
  dropdowns: boolean;
  tabs: boolean;
  modals: boolean;
  notifications: boolean;
  groups?: InteractionGroupsConfig;
}

export interface AnimationSettings {
  intensity: 'None' | 'Subtle' | 'Moderate' | 'Advanced';
  pageTransitions: boolean;
  fadeEffects: boolean;
  slideEffects: boolean;
  scrollReveals: boolean;
  hoverAnimations: boolean;
  buttonInteractions: boolean;
  cardAnimations: boolean;
  parallax: boolean;
  backgroundMotion: boolean;
  threeDEffects: boolean;
  interactiveEffects: boolean;
  scaleIn?: boolean;
  staggered?: boolean;
  gradientAnimation?: boolean;
  particleEffects?: boolean;
  floatingElements?: boolean;
  motionGraphics?: boolean;
  durationMs?: number;
  delayMs?: number;
  easing?: string;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
}

export interface TechStackConfig {
  frontend: 'React' | 'Next.js' | 'Vue' | 'Nuxt' | 'Angular' | 'Svelte' | 'SvelteKit';
  language: 'TypeScript' | 'JavaScript';
  backend: 'Node.js' | 'Express' | 'NestJS' | 'Python' | 'FastAPI' | 'Django' | 'None';
  database: 'SQLite' | 'PostgreSQL' | 'MySQL' | 'MongoDB' | 'Supabase' | 'None';
  styling: 'Tailwind CSS' | 'CSS' | 'Standard CSS' | 'CSS Modules' | 'Styled Components';
  auth: 'Email/password' | 'Google OAuth' | 'None';
  deployment: 'Docker' | 'Vercel' | 'Netlify' | 'Render' | 'Railway' | 'Node Server';
  contentLanguage: 'English' | 'Tamil' | 'Hindi' | 'Multilingual';
}

export type PageCatalogCategory =
  | 'Common Website Pages'
  | 'Authentication Pages'
  | 'E-commerce Pages'
  | 'Education and LMS Pages'
  | 'SaaS and Business Pages'
  | 'Social and Community Pages'
  | 'Custom Pages';

export interface WebsitePageItem {
  id: string;
  slug: string;
  name: string;
  purpose: string;
  enabled: boolean;
  isCustom?: boolean;
  isHomepage?: boolean;
  recommended?: boolean;
  category?: PageCatalogCategory;
  description?: string;
  sections?: string[];
  features?: string[];
  roleScope?: string[];
}

export type FeatureCatalogCategory =
  | 'User Management'
  | 'Content Management'
  | 'Business Features'
  | 'Interactive Features'
  | 'Education Features'
  | 'Admin Features'
  | 'Custom Features';

export interface WebsiteFeatureItem {
  id: string;
  name: string;
  category: FeatureCatalogCategory;
  description: string;
  enabled: boolean;
  isCustom?: boolean;
  recommended?: boolean;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  keywords: string[];
  canonicalUrl: string;
  socialImageUrl: string;
  allowIndexing: boolean;
  structuredDataType: 'Auto' | 'Organization' | 'WebSite' | 'Product' | 'Course' | 'Blog';
}

export interface BuildexCustomization {
  typography: TypographyConfig;
  colours: ColourSystemConfig;
  uiDesign: UIDesignConfig;
  ux: UXInteractionsConfig;
  animations: AnimationSettings;
  techStack: TechStackConfig;
  pages: WebsitePageItem[];
  features?: WebsiteFeatureItem[];
  seo?: SeoConfig;
  uxArchitecture?: UxArchitectureConfig;
  layoutSections?: LayoutSectionConfig[];
  aiHistory?: AiAssistantMessage[];
}

export interface ProjectVersionRecord {
  id: string;
  project_id: string;
  version_number: number;
  label: string;
  summary: string;
  config_snapshot: BuildexProjectConfig | Record<string, any>;
  created_at: string;
}

export type ReferenceMode = 'recreate' | 'inspiration';

export type PagePlanSectionType =
  | LayoutSectionType
  | 'navigation'
  | 'search'
  | 'categories'
  | 'deals'
  | 'filters'
  | 'gallery'
  | 'reviews'
  | 'cart-items'
  | 'checkout-form'
  | 'orders'
  | 'profile'
  | 'menu'
  | 'reservations'
  | 'pricing'
  | 'analytics'
  | 'courses'
  | 'assignments'
  | 'progress'
  | 'skills'
  | 'timeline'
  | 'footer';

export interface PagePlanSection {
  id: string;
  name: string;
  type: PagePlanSectionType;
  description?: string;
  components: string[];
}

export interface PlannedPage {
  id: string;
  slug: string;
  name: string;
  purpose: string;
  description: string;
  isHomepage?: boolean;
  isCustom?: boolean;
  manuallyEdited?: boolean;
  navigationGroup?: 'primary' | 'secondary' | 'footer' | 'account';
  interactions: string[];
  sections: PagePlanSection[];
}

export interface WebsitePagePlan {
  category: WebsiteCategory;
  generatedAt: string;
  approved: boolean;
  approvedAt?: string;
  version: number;
  pages: PlannedPage[];
}

export interface BuildexProjectConfig {
  sourceType: InputSourceType;
  rawDescription: string;
  referenceUrl?: string;
  githubUrl?: string;
  referenceMode?: ReferenceMode;
  referenceAnalysis?: WebsiteAnalysisReport;
  pagePlan?: WebsitePagePlan;
  specification: ProjectSpecification;
  customization: BuildexCustomization;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tier: string;
  email_verified?: number;
  hasPassword?: boolean;
  created_at: string;
}

export interface ConnectedOAuthAccount {
  id: string;
  provider: 'google' | 'github';
  provider_email: string;
  email_verified: number;
  avatar_url?: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  category: WebsiteCategory;
  status: 'draft' | 'analyzed' | 'configured' | 'generated' | 'active';
  tech_stack: string;
  source_type: InputSourceType;
  source_input: string;
  config_json: string;
  metadata_json: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  path: string;
  content: string;
  language: string;
  size_bytes: number;
  updated_at: string;
}

export interface OrchestratorStage {
  id: string;
  capability:
    | 'Main AI Orchestrator'
    | 'Requirement Understanding'
    | 'Design Intelligence'
    | 'Architecture Planner'
    | 'Code Generation Engine'
    | 'Quality and Testing Engine'
    | 'AI Development Assistant';
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  detail: string;
  durationMs?: number;
}

export interface AnalysisMatchItem {
  category: 'Design' | 'Typography & Colour' | 'Components' | 'Layout' | 'Navigation & UX' | 'Technology' | 'Security & Quality';
  detectedElement: string;
  matchedWith: string;
  result: 'Match Found' | 'Partial Match' | 'No Match' | 'Not Detected';
  sourceClassification: 'Detected' | 'Inferred' | 'Unknown' | 'Not Accessible';
  notes?: string;
}

export interface WebsiteAnalysisReport {
  id: string;
  projectId: string;
  sourceType: InputSourceType;
  target: string;
  status: 'completed' | 'failed';
  accessStatus?: 'fetched' | 'blocked' | 'unreachable';
  referenceMode?: ReferenceMode;
  errorMessage?: string;
  websiteName: string;
  summary: string;
  detectedCategory: WebsiteCategory;
  categoryLabel?: string;
  businessType?: string;
  purpose?: string;
  targetAudience?: string;
  userRoles?: string[];
  qualityScore: number;
  colors: string[];
  fonts: string[];
  pages: Array<{ path: string; label: string; isAuthGated: boolean }>;
  components: string[];
  designSummary?: string[];
  uxPatterns?: string[];
  suggestedFeatures?: string[];
  responsiveSummary?: string[];
  observableApis: Array<{ method: string; path: string }>;
  detectedTech: Array<{ name: string; evidence: string; classification: 'Detected' | 'Inferred' }>;
  matches: AnalysisMatchItem[];
  limitations: string[];
  recommendations: Array<{ title: string; description: string }>;
  createdAt: string;
}

export interface RequirementCoverageReport {
  passed: boolean;
  missingPages: string[];
  missingFeatures: string[];
  missingRoles: string[];
  unrelatedLeakage: string[];
  warnings: string[];
  summary: string;
}

export interface ValidationPipelineStage {
  stage: number;
  name: string;
  status: 'passed' | 'recovered' | 'failed';
  detail: string;
}

export interface QualityCheckResult {
  passed: boolean;
  score: number;
  checks: Array<{
    id: string;
    label: string;
    category: 'Syntax' | 'Structure' | 'Responsive' | 'Accessibility' | 'Security' | 'Build' | 'Requirements' | 'Routing';
    status: 'passed' | 'warning' | 'failed';
    detail: string;
    file?: string;
  }>;
  repairedFiles: string[];
  requirementCoverage?: RequirementCoverageReport;
  validationStages?: ValidationPipelineStage[];
}
