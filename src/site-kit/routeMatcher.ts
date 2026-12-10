import type { SiteRouteItem } from './types';

export interface RouteMatchResult {
  matched: boolean;
  is404: boolean;
  isHomepage: boolean;
  resolvedSlug: string;
  route?: SiteRouteItem;
  params: Record<string, string>;
}

export function normalizePath(raw: string): string {
  const base = (raw || '/').split('#')[0].split('?')[0].trim();
  if (!base || base === '/' || base.toLowerCase() === '/index.html') return '/';
  const clean = base.startsWith('/') ? base : `/${base}`;
  return (clean.replace(/\/+$/, '').replace(/\/{2,}/g, '/') || '/').toLowerCase();
}

function matchPattern(pattern: string, pathname: string): Record<string, string> | null {
  const pSegs = normalizePath(pattern).split('/').filter(Boolean);
  const uSegs = normalizePath(pathname).split('/').filter(Boolean);
  if (pSegs.length !== uSegs.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pSegs.length; i++) {
    if (pSegs[i].startsWith(':')) {
      params[pSegs[i].slice(1)] = decodeURIComponent(uSegs[i]);
    } else if (pSegs[i] !== uSegs[i]) {
      return null;
    }
  }
  return params;
}

const SLUG_ALIAS_PAIRS: Record<string, string> = {
  '/about': '/about-us',
  '/about-us': '/about',
  '/contact': '/contact-us',
  '/contact-us': '/contact',
  '/terms': '/terms-and-conditions',
  '/terms-and-conditions': '/terms',
  '/home': '/'
};

export function matchSiteRoute(
  inputPath: string,
  routes: SiteRouteItem[],
  dynamicRoutes: Array<{ pattern: string; targetSlug: string; component: string }> = [],
  homepageSlug?: string
): RouteMatchResult {
  const norm = normalizePath(inputPath);
  const homeRoute =
    routes.find((r) => r.slug === homepageSlug) ||
    routes.find((r) => r.isHomepage) ||
    routes.find((r) => normalizePath(r.slug) === '/') ||
    routes[0];

  // 1. Root '/' ALWAYS resolves to the designated Homepage (Never 404 on /)
  if (norm === '/') {
    return {
      matched: true,
      is404: false,
      isHomepage: true,
      resolvedSlug: homeRoute ? normalizePath(homeRoute.slug) : '/',
      route: homeRoute,
      params: {}
    };
  }

  // 2. Exact case-insensitive / trailing-slash insensitive match
  const exact = routes.find((r) => normalizePath(r.slug) === norm);
  if (exact) {
    return {
      matched: true,
      is404: false,
      isHomepage: Boolean(exact.isHomepage) || normalizePath(exact.slug) === normalizePath(homeRoute?.slug || '/'),
      resolvedSlug: normalizePath(exact.slug),
      route: exact,
      params: {}
    };
  }

  // 3. Static slug alias (only when alias target actually exists in routes)
  const alias = SLUG_ALIAS_PAIRS[norm];
  if (alias) {
    if (alias === '/') {
      return {
        matched: true,
        is404: false,
        isHomepage: true,
        resolvedSlug: homeRoute ? normalizePath(homeRoute.slug) : '/',
        route: homeRoute,
        params: {}
      };
    }
    const aliasRoute = routes.find((r) => normalizePath(r.slug) === alias);
    if (aliasRoute) {
      return {
        matched: true,
        is404: false,
        isHomepage: Boolean(aliasRoute.isHomepage),
        resolvedSlug: normalizePath(aliasRoute.slug),
        route: aliasRoute,
        params: {}
      };
    }
  }

  // 4. Dynamic parameterized route patterns directly in routes (e.g. /products/:id)
  for (const r of routes) {
    if (r.slug.includes(':')) {
      const params = matchPattern(r.slug, norm);
      if (params) {
        return {
          matched: true,
          is404: false,
          isHomepage: false,
          resolvedSlug: normalizePath(r.slug),
          route: r,
          params
        };
      }
    }
  }

  // 5. Supporting domain-registered dynamic child routes (/products/:id, /blog/:slug, /courses/:id, etc.)
  for (const dr of dynamicRoutes) {
    const params = matchPattern(dr.pattern, norm);
    if (params) {
      const target = routes.find((r) => normalizePath(r.slug) === normalizePath(dr.targetSlug)) || homeRoute;
      if (target) {
        return {
          matched: true,
          is404: false,
          isHomepage: false,
          resolvedSlug: normalizePath(target.slug),
          route: { ...target, isDynamic: true, pattern: dr.pattern },
          params
        };
      }
    }
  }

  // 6. Genuinely unknown path -> explicit 404 fallback
  return {
    matched: false,
    is404: true,
    isHomepage: false,
    resolvedSlug: norm,
    route: undefined,
    params: {}
  };
}
