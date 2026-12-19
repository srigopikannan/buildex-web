import type { UxArchitectureConfig, UxCanvasNode, WebsiteCategory, WebsitePageItem } from '../types/buildex';

export interface UxLibraryItem {
  id: string;
  category: string;
  variant: string;
  label: string;
  description: string;
  defaultProps: UxCanvasNode['props'];
}

export const UX_COMPONENT_CATEGORIES = [
  'Layout',
  'Navigation',
  'Headers',
  'Footers',
  'Hero Sections',
  'Containers',
  'Grids',
  'Cards',
  'Buttons',
  'Forms',
  'Search Bars',
  'Input Fields',
  'Dropdowns',
  'Tabs',
  'Sidebars',
  'Menus',
  'Modals',
  'Popups',
  'Accordions',
  'Tables',
  'Content Sections',
  'User Interaction Elements',
  'Page Navigation',
  'Custom Components'
] as const;

export const UX_COMPONENT_LIBRARY: UxLibraryItem[] = [
  // 1. Layout
  { id: 'lay-split', category: 'Layout', variant: 'Split Section', label: 'Two-Column Split Layout', description: 'Balanced 2-column asymmetric content split.', defaultProps: { width: 'full', columns: 2, padding: 'balanced', responsiveBehavior: 'stack-mobile', visible: true } },
  { id: 'lay-bento', category: 'Layout', variant: 'Bento Frame', label: 'Modular Bento Region', description: 'Multi-tile structured content grid.', defaultProps: { width: 'full', columns: 3, padding: 'spacious', responsiveBehavior: 'stack-mobile', visible: true } },
  // 2. Navigation
  { id: 'nav-top', category: 'Navigation', variant: 'Horizontal Bar', label: 'Top Navigation Bar', description: 'Primary horizontal links with active indicator.', defaultProps: { width: 'full', navigationType: 'horizontal', dropdownBehavior: 'hover', responsiveBehavior: 'collapse-drawer', visible: true } },
  { id: 'nav-breadcrumb', category: 'Navigation', variant: 'Breadcrumb Trail', label: 'Breadcrumb Navigation', description: 'Hierarchical page trail.', defaultProps: { width: 'full', navigationType: 'horizontal', responsiveBehavior: 'scroll-x', visible: true } },
  // 3. Headers
  { id: 'hdr-sticky', category: 'Headers', variant: 'Sticky Header', label: 'Sticky Site Header', description: 'Persistent top header with brand and CTAs.', defaultProps: { width: 'full', navigationType: 'horizontal', dropdownBehavior: 'click', responsiveBehavior: 'collapse-drawer', visible: true } },
  { id: 'hdr-centered', category: 'Headers', variant: 'Centered Header', label: 'Centered Masthead Header', description: 'Editorial centered logo + links.', defaultProps: { width: 'full', alignment: 'center', navigationType: 'centered', visible: true } },
  // 4. Footers
  { id: 'ftr-multi', category: 'Footers', variant: 'Multi-Column Footer', label: 'Structured Site Footer', description: 'Brand summary, sitemap links, and legal row.', defaultProps: { width: 'full', columns: 3, padding: 'spacious', visible: true } },
  // 5. Hero Sections
  { id: 'hero-split', category: 'Hero Sections', variant: 'Two-Column Hero', label: 'Split Hero + Visual Stage', description: 'Headline + CTAs paired with product frame.', defaultProps: { width: 'full', columns: 2, height: 'tall', padding: 'spacious', clickAction: 'navigate', visible: true } },
  { id: 'hero-full', category: 'Hero Sections', variant: 'Full-Width Hero', label: 'Full-Width Banner Hero', description: 'Centered high-impact headline and actions.', defaultProps: { width: 'full', alignment: 'center', height: 'tall', padding: 'spacious', visible: true } },
  // 6. Containers
  { id: 'cnt-section', category: 'Containers', variant: 'Content Container', label: 'Max-Width Container', description: 'Centered structural section wrapper.', defaultProps: { width: 'full', padding: 'balanced', margin: 'md', visible: true } },
  // 7. Grids
  { id: 'grd-3col', category: 'Grids', variant: '3-Column Grid', label: '3-Column Responsive Grid', description: 'Adapts 3 -> 2 -> 1 column cleanly.', defaultProps: { width: 'full', columns: 3, padding: 'balanced', responsiveBehavior: 'stack-mobile', visible: true } },
  { id: 'grd-4col', category: 'Grids', variant: '4-Column Grid', label: '4-Column KPI / Catalog Grid', description: 'Dense scannable 4-column grid.', defaultProps: { width: 'full', columns: 4, padding: 'compact', responsiveBehavior: 'stack-mobile', visible: true } },
  // 8. Cards
  { id: 'crd-feature', category: 'Cards', variant: 'Feature Card', label: 'Feature Highlight Card', description: 'Structured capability or service block.', defaultProps: { width: '1/3', interactionState: 'hover-elevated', clickAction: 'navigate', visible: true } },
  { id: 'crd-product', category: 'Cards', variant: 'Product Card', label: 'Commerce Item Card', description: 'Item card with action and detail trigger.', defaultProps: { width: '1/3', clickAction: 'open-modal', interactionState: 'hover-elevated', visible: true } },
  // 9. Buttons
  { id: 'btn-primary', category: 'Buttons', variant: 'Primary CTA Button', label: 'Primary Action Button', description: 'Main conversion CTA trigger.', defaultProps: { width: 'auto', clickAction: 'navigate', destination: '/creator', interactionState: 'hover-elevated', visible: true } },
  { id: 'btn-secondary', category: 'Buttons', variant: 'Secondary Outline Button', label: 'Secondary Action Button', description: 'Supporting navigation or toggle trigger.', defaultProps: { width: 'auto', clickAction: 'scroll', interactionState: 'default', visible: true } },
  // 10. Forms
  { id: 'frm-contact', category: 'Forms', variant: 'Multi-Field Form', label: 'Contact / Inquiry Form', description: 'Validated user submission form.', defaultProps: { width: '1/2', fields: ['Full Name', 'Email', 'Message'], validationBehavior: 'live', submitAction: 'toast', visible: true } },
  { id: 'frm-auth', category: 'Forms', variant: 'Auth Form', label: 'Login & Signup Form', description: 'Email & password auth flow.', defaultProps: { width: '1/2', fields: ['Email', 'Password'], validationBehavior: 'inline-strict', submitAction: 'api-post', visible: true } },
  // 11. Search Bars (All 7 requested variations!)
  { id: 'src-minimal', category: 'Search Bars', variant: 'Minimal Search Bar', label: 'Minimal Search Bar', description: 'Clean borderless inline query input.', defaultProps: { width: '1/2', clickAction: 'filter', visible: true } },
  { id: 'src-rounded', category: 'Search Bars', variant: 'Rounded Search Bar', label: 'Rounded Search Bar', description: 'Soft pill search bar for headers.', defaultProps: { width: '1/2', clickAction: 'filter', visible: true } },
  { id: 'src-icon', category: 'Search Bars', variant: 'Search Bar with Icon', label: 'Search Bar with Icon', description: 'Leading magnifying-glass icon + instant filter.', defaultProps: { width: '1/2', clickAction: 'filter', visible: true } },
  { id: 'src-filter', category: 'Search Bars', variant: 'Search Bar with Filter Button', label: 'Search Bar with Filter Button', description: 'Combined keyword search and facet trigger.', defaultProps: { width: '2/3', clickAction: 'filter', visible: true } },
  { id: 'src-panel', category: 'Search Bars', variant: 'Large Search Panel', label: 'Large Search Panel', description: 'Prominent hero directory search console.', defaultProps: { width: 'full', clickAction: 'filter', padding: 'spacious', visible: true } },
  { id: 'src-expand', category: 'Search Bars', variant: 'Expandable Search', label: 'Expandable Search', description: 'Compact icon that expands on focus/click.', defaultProps: { width: 'auto', clickAction: 'toggle', visible: true } },
  { id: 'src-dash', category: 'Search Bars', variant: 'Dashboard Search', label: 'Dashboard Search', description: 'Command-style workspace filter bar.', defaultProps: { width: '2/3', clickAction: 'filter', visible: true } },
  // 12. Input Fields
  { id: 'inp-text', category: 'Input Fields', variant: 'Validated Input', label: 'Text Input Field', description: 'Labeled accessible input with helper text.', defaultProps: { width: '1/2', validationBehavior: 'live', visible: true } },
  // 13. Dropdowns
  { id: 'drp-select', category: 'Dropdowns', variant: 'Filter Dropdown', label: 'Contextual Dropdown Menu', description: 'Click/hover menu for categories or roles.', defaultProps: { width: 'auto', dropdownBehavior: 'click', visible: true } },
  // 14. Tabs
  { id: 'tab-bar', category: 'Tabs', variant: 'Segmented Tabs', label: 'Interactive Tab Switcher', description: 'Switch views cleanly without page reload.', defaultProps: { width: 'full', clickAction: 'toggle', visible: true } },
  // 15. Sidebars
  { id: 'sdb-nav', category: 'Sidebars', variant: 'Collapsible Sidebar', label: 'Workspace Sidebar', description: 'Persistent vertical navigation rail.', defaultProps: { width: '1/3', navigationType: 'sidebar', responsiveBehavior: 'collapse-drawer', visible: true } },
  // 16. Menus
  { id: 'mnu-mega', category: 'Menus', variant: 'Mega Menu', label: 'Categorized Mega Menu', description: 'Multi-column header navigation overlay.', defaultProps: { width: 'full', dropdownBehavior: 'mega-menu', visible: true } },
  // 17. Modals
  { id: 'mdl-dialog', category: 'Modals', variant: 'Action Modal', label: 'Confirmation / Detail Modal', description: 'Accessible dialog overlay with backdrop.', defaultProps: { width: '1/2', clickAction: 'open-modal', visible: true } },
  // 18. Popups
  { id: 'pop-toast', category: 'Popups', variant: 'Quick Action Popup', label: 'Contextual Popup / Drawer', description: 'Slide-over or floating utility card.', defaultProps: { width: '1/3', clickAction: 'toggle', visible: true } },
  // 19. Accordions
  { id: 'acc-faq', category: 'Accordions', variant: 'FAQ Accordion', label: 'Expandable FAQ Accordion', description: 'Progressive disclosure question list.', defaultProps: { width: 'full', clickAction: 'toggle', visible: true } },
  // 20. Tables
  { id: 'tbl-data', category: 'Tables', variant: 'Sortable Data Table', label: 'Structured Data Table', description: 'Sortable columns, status badges, and row actions.', defaultProps: { width: 'full', responsiveBehavior: 'scroll-x', visible: true } },
  // 21. Content Sections
  { id: 'cnt-pricing', category: 'Content Sections', variant: 'Pricing Tiers', label: 'Pricing Comparison Section', description: 'Side-by-side plan comparison cards.', defaultProps: { width: 'full', columns: 3, padding: 'spacious', visible: true } },
  { id: 'cnt-testimonials', category: 'Content Sections', variant: 'Social Proof', label: 'Testimonials & Trust Strip', description: 'Customer quotes and partner logos.', defaultProps: { width: 'full', columns: 3, visible: true } },
  // 22. User Interaction Elements
  { id: 'uix-filter-chips', category: 'User Interaction Elements', variant: 'Filter Chips', label: 'Interactive Filter Pills', description: 'Live category and tag filtering strip.', defaultProps: { width: 'full', clickAction: 'filter', visible: true } },
  // 23. Page Navigation
  { id: 'pgn-pager', category: 'Page Navigation', variant: 'Pagination Bar', label: 'Pagination & Stepper Bar', description: 'Multi-page list navigation controls.', defaultProps: { width: 'full', clickAction: 'navigate', visible: true } },
  // 24. Custom Components
  { id: 'cst-block', category: 'Custom Components', variant: 'Custom UX Block', label: 'Custom UX Section', description: 'User-defined layout or interactive block.', defaultProps: { width: 'full', padding: 'balanced', visible: true } }
];

export interface PrebuiltUxStructure {
  id: string;
  name: string;
  description: string;
  nodes: Omit<UxCanvasNode, 'id'>[];
}

function nodeFrom(libId: string, labelOverride?: string, propsOverride?: Partial<UxCanvasNode['props']>): Omit<UxCanvasNode, 'id'> {
  const item = UX_COMPONENT_LIBRARY.find((i) => i.id === libId) || UX_COMPONENT_LIBRARY[0];
  return {
    componentId: item.id,
    category: item.category,
    variant: item.variant,
    label: labelOverride || item.label,
    props: { ...item.defaultProps, ...propsOverride }
  };
}

export const PREBUILT_UX_STRUCTURES: PrebuiltUxStructure[] = [
  {
    id: 'header-hero-features',
    name: 'Header + Hero + Features',
    description: 'Classic conversion flow with sticky nav, split hero, and 3-col features.',
    nodes: [nodeFrom('hdr-sticky'), nodeFrom('hero-split'), nodeFrom('grd-3col', 'Core Features Grid'), nodeFrom('ftr-multi')]
  },
  {
    id: 'sidebar-dashboard',
    name: 'Sidebar + Dashboard',
    description: 'Workspace shell with persistent sidebar, search bar, KPI grid, and data table.',
    nodes: [nodeFrom('sdb-nav'), nodeFrom('src-dash'), nodeFrom('grd-4col', 'KPI Metrics Row'), nodeFrom('tbl-data')]
  },
  {
    id: 'two-col-hero',
    name: 'Two-Column Hero',
    description: 'Asymmetric headline + visual showcase with dual CTAs.',
    nodes: [nodeFrom('hero-split', 'Two-Column Hero Showcase')]
  },
  {
    id: 'full-width-hero',
    name: 'Full-Width Hero',
    description: 'Centered editorial banner with primary CTA.',
    nodes: [nodeFrom('hero-full', 'Full-Width Impact Hero')]
  },
  {
    id: 'product-grid',
    name: 'Product Grid',
    description: 'Search with filter button + category chips + 3-column product cards.',
    nodes: [nodeFrom('src-filter'), nodeFrom('uix-filter-chips'), nodeFrom('grd-3col', 'Product Showcase Grid')]
  },
  {
    id: 'pricing-comparison',
    name: 'Pricing Comparison',
    description: 'Plan tier comparison plus FAQ accordion.',
    nodes: [nodeFrom('cnt-pricing'), nodeFrom('acc-faq', 'Billing & Plan FAQ')]
  },
  {
    id: 'portfolio-gallery',
    name: 'Portfolio Gallery',
    description: 'Minimal header, showcase hero, 2-column case study grid, inquiry form.',
    nodes: [nodeFrom('hdr-centered'), nodeFrom('hero-full'), nodeFrom('lay-split', 'Selected Works Spread'), nodeFrom('frm-contact')]
  },
  {
    id: 'blog-layout',
    name: 'Blog Layout',
    description: 'Header, search bar, category filter tabs, article grid, and pagination.',
    nodes: [nodeFrom('hdr-sticky'), nodeFrom('src-icon'), nodeFrom('tab-bar', 'Article Topic Tabs'), nodeFrom('grd-3col', 'Published Articles'), nodeFrom('pgn-pager')]
  },
  {
    id: 'ecommerce-product',
    name: 'E-commerce Product Page',
    description: 'Breadcrumb navigation, split product showcase, detail tabs, and checkout drawer.',
    nodes: [nodeFrom('nav-breadcrumb'), nodeFrom('lay-split', 'Product Gallery & Specs'), nodeFrom('tab-bar', 'Details & Reviews Tabs'), nodeFrom('pop-toast', 'Cart Drawer')]
  },
  {
    id: 'restaurant-landing',
    name: 'Restaurant Landing Page',
    description: 'Atmosphere hero, seasonal menu tabs, chef story, and reservation form.',
    nodes: [nodeFrom('hdr-centered'), nodeFrom('hero-full', 'Seasonal Kitchen Hero'), nodeFrom('tab-bar', 'Tasting & Wine Menu'), nodeFrom('frm-contact', 'Table Reservation Form'), nodeFrom('ftr-multi')]
  },
  {
    id: 'saas-landing',
    name: 'SaaS Landing Page',
    description: 'Sticky nav, split product hero, search bar, feature cards, pricing, and footer.',
    nodes: [nodeFrom('hdr-sticky'), nodeFrom('hero-split'), nodeFrom('src-rounded'), nodeFrom('grd-3col', 'Platform Capabilities'), nodeFrom('cnt-pricing'), nodeFrom('ftr-multi')]
  },
  {
    id: 'auth-layout',
    name: 'Login & Registration Layout',
    description: 'Split authentication screen with OAuth triggers and validated form.',
    nodes: [nodeFrom('lay-split', 'Auth Split Frame'), nodeFrom('frm-auth'), nodeFrom('mdl-dialog', 'Password Recovery Modal')]
  },
  {
    id: 'search-filter-ui',
    name: 'Search & Filter Interface',
    description: 'Large directory search panel, filter chips, sortable table, and pagination.',
    nodes: [nodeFrom('src-panel'), nodeFrom('uix-filter-chips'), nodeFrom('tbl-data'), nodeFrom('pgn-pager')]
  }
];

function stampNodes(list: Omit<UxCanvasNode, 'id'>[], prefix: string): UxCanvasNode[] {
  return list.map((item, idx) => ({
    ...item,
    id: `ux_${prefix}_${idx + 1}_${Math.random().toString(36).slice(2, 6)}`
  }));
}

export function getDefaultUxArchitecture(category: WebsiteCategory): UxArchitectureConfig {
  const presetId =
    category === 'Ecommerce'
      ? 'product-grid'
      : category === 'Education'
      ? 'sidebar-dashboard'
      : category === 'Portfolio'
      ? 'portfolio-gallery'
      : category === 'Blog'
      ? 'blog-layout'
      : 'saas-landing';

  const chosen = PREBUILT_UX_STRUCTURES.find((s) => s.id === presetId) || PREBUILT_UX_STRUCTURES[0];
  const desktop = stampNodes(chosen.nodes, 'd');
  const tablet = desktop.map((n) => ({
    ...n,
    id: n.id.replace('_d_', '_t_'),
    props: {
      ...n.props,
      columns: n.props.columns && n.props.columns > 2 ? (2 as const) : n.props.columns
    }
  }));
  const mobile = desktop.map((n) => ({
    ...n,
    id: n.id.replace('_d_', '_m_'),
    props: {
      ...n.props,
      width: 'full' as const,
      columns: 1 as const
    }
  }));

  return {
    enabled: true,
    snapToGrid: true,
    showGuides: true,
    activeViewport: 'desktop',
    canvas: { desktop, tablet, mobile },
    aiNotes: [
      `Initialized with ${chosen.name} flow tailored for ${category}.`,
      'Responsive grids automatically step down from multi-column Desktop -> 2-col Tablet -> 1-col Mobile.'
    ]
  };
}

export function generateAiUxSuggestion(
  prompt: string,
  category: WebsiteCategory,
  pages: WebsitePageItem[]
): {
  nodes: UxCanvasNode[];
  notes: string[];
  summary: string;
} {
  const lower = prompt.toLowerCase();
  const baseNodes: Omit<UxCanvasNode, 'id'>[] = [];

  if (lower.includes('sidebar') || lower.includes('dashboard') || category === 'Education') {
    baseNodes.push(nodeFrom('sdb-nav', 'Workspace Sidebar Navigation'));
  } else if (lower.includes('centered') || category === 'Portfolio') {
    baseNodes.push(nodeFrom('hdr-centered', 'Centered Editorial Header'));
  } else {
    baseNodes.push(nodeFrom('hdr-sticky', 'Primary Sticky Header'));
  }

  if (lower.includes('full-width') || lower.includes('full width') || lower.includes('editorial')) {
    baseNodes.push(nodeFrom('hero-full', 'Full-Width Hero Banner'));
  } else {
    baseNodes.push(nodeFrom('hero-split', 'Split Hero Showcase'));
  }

  if (lower.includes('search')) {
    baseNodes.push(
      nodeFrom(
        lower.includes('filter') ? 'src-filter' : 'src-icon',
        lower.includes('filter') ? 'Search Bar with Filter Controls' : 'Instant Search Bar'
      )
    );
  }

  if (lower.includes('filter') || category === 'Ecommerce') {
    baseNodes.push(nodeFrom('uix-filter-chips', 'Category Filter Chips'));
  }

  if (lower.includes('table') || lower.includes('dashboard') || lower.includes('grade')) {
    baseNodes.push(nodeFrom('grd-4col', 'Key Metrics Cards'));
    baseNodes.push(nodeFrom('tbl-data', 'Interactive Data Table'));
  } else {
    baseNodes.push(nodeFrom('grd-3col', 'Feature & Content Cards Grid'));
  }

  if (lower.includes('pricing') || pages.some((p) => p.slug.includes('pricing'))) {
    baseNodes.push(nodeFrom('cnt-pricing', 'Pricing Comparison Tiers'));
  }

  if (lower.includes('faq') || pages.some((p) => p.slug.includes('faq'))) {
    baseNodes.push(nodeFrom('acc-faq', 'FAQ Accordion Section'));
  }

  if (lower.includes('login') || lower.includes('auth')) {
    baseNodes.push(nodeFrom('frm-auth', 'Authentication Form'));
  } else if (lower.includes('contact') || lower.includes('form') || lower.includes('reserv')) {
    baseNodes.push(nodeFrom('frm-contact', 'Interactive Contact Form'));
  }

  baseNodes.push(nodeFrom('ftr-multi', 'Structured Site Footer'));

  const nodes = stampNodes(baseNodes, 'ai');
  const notes = [
    `Structured ${nodes.length} UX blocks aligned with "${prompt.slice(0, 72) || category}".`,
    'Consolidated navigation to prevent competing header + sidebar overlap on mobile viewports.',
    'Placed primary search & filter triggers above the main content grid for lower task-completion friction.'
  ];

  return {
    nodes,
    notes,
    summary: `Generated ${nodes.length}-section UX architecture`
  };
}
