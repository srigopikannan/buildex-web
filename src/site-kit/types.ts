export interface SiteRouteItem {
  id?: string;
  slug: string;
  name: string;
  purpose: string;
  component?: string;
  category?: string;
  authRequired?: boolean;
  showInNav?: boolean;
  isDynamic?: boolean;
  pattern?: string;
  status?: 'ready' | 'recovered' | string;
  isHomepage?: boolean;
  isCustom?: boolean;
  description?: string;
  sections?: string[];
  features?: string[];
  roleScope?: string[];
}

export interface SiteCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  price: number;
  metric: string;
}

export interface SiteUxCanvasNode {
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

export interface SiteMetaConfig {
  brand: string;
  category: string;
  purpose: string;
  heroBadge: string;
  homepageSlug?: string;
  alignment: 'left' | 'center' | 'right' | string;
  uiStyle: string;
  styleKey: string;
  headerStyle: string;
  navigationStyle: string;
  heroLayout: string;
  buttonStyle: string;
  cardStyle: string;
  imagePresentation: string;
  gridStructure: string;
  containerWidth: string;
  enableSearch: boolean;
  enableFilters: boolean;
  enableCart: boolean;
  enableDashboard: boolean;
  enableAuth: boolean;
  useSidebar: boolean;
  userRoles: string[];
  isLms: boolean;
  isMultilingual: boolean;
  defaultLang: string;
  ux?: {
    dropdowns?: boolean;
    tabs?: boolean;
    modals?: boolean;
    notifications?: boolean;
    groups?: {
      navigation?: { stickyNav?: boolean; dropdownMenus?: boolean; megaMenus?: boolean; collapsibleSidebar?: boolean; mobileHamburger?: boolean; activeIndicators?: boolean; smoothScroll?: boolean };
      buttons?: { hoverColorChange?: boolean; scaleOnHover?: boolean; iconMovement?: boolean; rippleEffect?: boolean; loadingState?: boolean; disabledState?: boolean; clickFeedback?: boolean };
      cards?: { liftOnHover?: boolean; shadowIncrease?: boolean; borderHighlight?: boolean; imageZoom?: boolean; tiltEffect?: boolean; expandableCards?: boolean; flipCards?: boolean };
      forms?: { liveValidation?: boolean; errorMessages?: boolean; successMessages?: boolean; passwordToggle?: boolean; multiStepForms?: boolean; dynamicFields?: boolean; inputFocusEffects?: boolean };
      page?: { tabs?: boolean; accordions?: boolean; modals?: boolean; drawers?: boolean; tooltips?: boolean; popovers?: boolean; toastNotifications?: boolean; searchSuggestions?: boolean; filtering?: boolean; sorting?: boolean; pagination?: boolean; infiniteScroll?: boolean };
      advanced?: { dragAndDrop?: boolean; interactiveCharts?: boolean; liveSearch?: boolean; realtimeNotifications?: boolean; interactiveDashboards?: boolean; multiStepOnboarding?: boolean };
    };
  };
  animations?: {
    intensity?: string;
    pageTransitions?: boolean;
    fadeEffects?: boolean;
    slideEffects?: boolean;
    scrollReveals?: boolean;
    hoverAnimations?: boolean;
    buttonInteractions?: boolean;
    cardAnimations?: boolean;
    scaleIn?: boolean;
    staggered?: boolean;
    threeDEffects?: boolean;
    gradientAnimation?: boolean;
    floatingElements?: boolean;
    backgroundMotion?: boolean;
    motionGraphics?: boolean;
    particleEffects?: boolean;
    parallax?: boolean;
    direction?: string;
  };
  uxArchitecture?: any;
  seo?: {
    siteTitle?: string;
    metaDescription?: string;
    keywords?: string[];
    canonicalUrl?: string;
    socialImageUrl?: string;
    allowIndexing?: boolean;
    structuredDataType?: string;
  };
}

export interface SiteFeatureRef {
  name: string;
  category: string;
  description: string;
}

export interface SiteCopyLocale {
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

export interface SiteRuntimeData {
  siteMeta: SiteMetaConfig;
  routes: SiteRouteItem[];
  dynamicRoutes?: Array<{ pattern: string; targetSlug: string; component: string }>;
  features: SiteFeatureRef[];
  catalogItems: SiteCatalogItem[];
  copy: Record<string, SiteCopyLocale>;
}
