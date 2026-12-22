import type { BuildexCustomization, ProjectSpecification, WebsitePageItem } from '../src/types/buildex.js';
import type { SiteRouteItem } from '../src/site-kit/types.js';

export interface RouteRegistryResult {
  homepageSlug: string;
  routes: SiteRouteItem[];
  dynamicRoutes: Array<{ pattern: string; targetSlug: string; component: string }>;
  conflictsResolved: string[];
}

export function normalizeRoutePath(raw: string): string {
  const withoutHash = (raw || '/').split('#')[0].split('?')[0].trim();
  if (!withoutHash || withoutHash === '/' || withoutHash.toLowerCase() === '/index.html') return '/';
  const prefixed = withoutHash.startsWith('/') ? withoutHash : `/${withoutHash}`;
  const trimmed = prefixed.replace(/\/+$/, '').replace(/\/{2,}/g, '/');
  return (trimmed || '/').toLowerCase();
}

export function resolveComponentNameForRoute(slug: string, isLms: boolean, isCustom?: boolean): string {
  const s = normalizeRoutePath(slug);
  if (isCustom) return 'CustomPageView';
  if (/^\/(login|signup|forgot-password|reset-password|email-verification)$/.test(s)) return 'AuthView';
  if (/^\/(contact|contact-us)$/.test(s)) return 'ContactView';
  if (s === '/pricing') return 'PricingView';
  if (/^\/(shop|products|all-products|product-categories|categories|product-details|search|search-results|cart|wishlist|checkout|payment-success|orders|my-orders|order-history|order-tracking)$/.test(s)) return 'CommerceView';
  if (/^\/(menu|food-categories|reservations|book-table)$/.test(s)) return 'RestaurantView';
  if (/^\/(account|customer-account|profile|account-settings|settings)$/.test(s)) return 'AccountView';
  if (/^\/(blog|blog-details|news|events|documentation|help-center)$/.test(s)) return 'BlogAndDocsView';
  if (s === '/faq') return 'FaqAccordionView';
  if (/^\/(about|about-us|team|careers|partners|privacy-policy|terms|terms-and-conditions|cookie-policy|sitemap)$/.test(s)) return 'EditorialContentView';
  if (isLms) return 'LmsWorkspace';
  if (s === '/') return 'HeroAndCatalogView';
  return 'CatalogSectionView';
}

export function buildUniversalRouteRegistry(
  spec: ProjectSpecification,
  c: BuildexCustomization
): RouteRegistryResult {
  const conflictsResolved: string[] = [];
  const enabled = (c.pages || []).filter((p) => p.enabled);

  const sourcePages: WebsitePageItem[] =
    enabled.length > 0
      ? enabled
      : [
          {
            id: 'pg_auto_home',
            slug: '/',
            name: 'Home',
            purpose: spec.purpose || `${spec.websiteName} homepage`,
            enabled: true,
            isHomepage: true,
            category: 'Common Website Pages'
          }
        ];

  // CRITICAL: Strict category isolation — LMS workspace activates ONLY for Education projects
  const isLms = spec.category === 'Education';

  // Deduplicate & resolve conflicting slugs safely
  const usedSlugs = new Set<string>();
  const normalizedRoutes: SiteRouteItem[] = [];

  for (const p of sourcePages) {
    let normSlug = normalizeRoutePath(p.slug || `/${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
    if (usedSlugs.has(normSlug)) {
      const uniqueSlug = `${normSlug === '/' ? '/home' : normSlug}-${normalizedRoutes.length + 1}`;
      conflictsResolved.push(`Resolved duplicate route "${normSlug}" for page "${p.name}" -> "${uniqueSlug}"`);
      normSlug = uniqueSlug;
    }
    usedSlugs.add(normSlug);

    normalizedRoutes.push({
      id: p.id || `pg_${normalizedRoutes.length + 1}`,
      slug: normSlug,
      name: (p.name || 'Page').replace(/[`$\\]/g, '').trim(),
      purpose: (p.purpose || spec.purpose || 'Overview').replace(/[`$\\]/g, '').trim(),
      component: resolveComponentNameForRoute(normSlug, isLms, p.isCustom),
      category: p.category || 'Common Website Pages',
      features: p.features || [],
      authRequired: Boolean(p.roleScope && p.roleScope.length > 0) || /^\/(profile|account-settings|security-settings|settings|dashboard|admin-panel|student-dashboard|teacher-dashboard|management-dashboard)/.test(normSlug),
      showInNav: !/^\/(reset-password|email-verification|404|payment-success)$/.test(normSlug),
      status: 'ready',
      isHomepage: Boolean(p.isHomepage),
      isCustom: Boolean(p.isCustom),
      description: p.description,
      sections: p.sections,
      roleScope: p.roleScope
    });
  }

  // Automatic Homepage Guarantee: ALWAYS ensure a designated homepage exists cleanly
  let homepageRoute =
    normalizedRoutes.find((r) => r.isHomepage) ||
    normalizedRoutes.find((r) => r.slug === '/') ||
    normalizedRoutes[0];
  if (homepageRoute) {
    homepageRoute.isHomepage = true;
  }

  // Register domain-scoped dynamic route patterns derived ONLY from enabled pages
  const dynamicRoutes: Array<{ pattern: string; targetSlug: string; component: string }> = [];
  if (usedSlugs.has('/shop') || usedSlugs.has('/products') || usedSlugs.has('/product-details')) {
    const target = usedSlugs.has('/product-details') ? '/product-details' : usedSlugs.has('/products') ? '/products' : '/shop';
    dynamicRoutes.push(
      { pattern: '/products/:id', targetSlug: target, component: 'CommerceView' },
      { pattern: '/product-details/:id', targetSlug: target, component: 'CommerceView' },
      { pattern: '/shop/:id', targetSlug: target, component: 'CommerceView' },
      { pattern: '/category/:slug', targetSlug: usedSlugs.has('/shop') ? '/shop' : target, component: 'CommerceView' },
      { pattern: '/categories/:slug', targetSlug: usedSlugs.has('/shop') ? '/shop' : target, component: 'CommerceView' }
    );
  }
  if (usedSlugs.has('/blog') || usedSlugs.has('/blog-details') || usedSlugs.has('/news')) {
    const target = usedSlugs.has('/blog-details') ? '/blog-details' : usedSlugs.has('/blog') ? '/blog' : '/news';
    dynamicRoutes.push(
      { pattern: '/blog/:slug', targetSlug: target, component: 'BlogAndDocsView' },
      { pattern: '/news/:slug', targetSlug: target, component: 'BlogAndDocsView' }
    );
  }
  if (isLms || usedSlugs.has('/my-courses') || usedSlugs.has('/course-details')) {
    const target = usedSlugs.has('/course-details') ? '/course-details' : usedSlugs.has('/my-courses') ? '/my-courses' : homepageRoute.slug;
    dynamicRoutes.push(
      { pattern: '/courses/:id', targetSlug: target, component: 'LmsWorkspace' },
      { pattern: '/course-details/:id', targetSlug: target, component: 'LmsWorkspace' },
      { pattern: '/assignments/:id', targetSlug: usedSlugs.has('/assignments') ? '/assignments' : target, component: 'LmsWorkspace' }
    );
  }
  if (usedSlugs.has('/services') || usedSlugs.has('/portfolio')) {
    if (usedSlugs.has('/services')) dynamicRoutes.push({ pattern: '/services/:slug', targetSlug: '/services', component: 'CatalogSectionView' });
    if (usedSlugs.has('/portfolio')) dynamicRoutes.push({ pattern: '/portfolio/:slug', targetSlug: '/portfolio', component: 'CatalogSectionView' });
  }

  return {
    homepageSlug: homepageRoute?.slug || '/',
    routes: normalizedRoutes,
    dynamicRoutes,
    conflictsResolved
  };
}
