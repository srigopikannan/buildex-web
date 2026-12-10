import React, { useEffect, useMemo, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { SiteNavbar } from './SiteNavbar';
import { SitePageRouterView } from './SitePageRouterView';
import { matchSiteRoute, normalizePath } from './routeMatcher';
import type { SiteCatalogItem, SiteRuntimeData } from './types';

export interface SiteAppProps {
  runtime: SiteRuntimeData;
  mode?: 'preview' | 'standalone';
  replayKey?: number;
  externalRoute?: string;
  onRouteChanged?: (slug: string) => void;
}

export function SiteApp({
  runtime,
  mode = 'standalone',
  replayKey = 0,
  externalRoute,
  onRouteChanged
}: SiteAppProps) {
  const { siteMeta, routes, dynamicRoutes = [], features, catalogItems, copy } = runtime;
  const defaultHomeRoute = useMemo(
    () => siteMeta.homepageSlug || routes.find((r) => r.isHomepage)?.slug || routes[0]?.slug || '/',
    [routes, siteMeta.homepageSlug]
  );

  const isBuildexPreviewHost =
    typeof window !== 'undefined' &&
    (/^\/api\/projects\/[^/]+\/preview/i.test(window.location.pathname) ||
      window.location.pathname.startsWith('/preview-frame') ||
      window.location.protocol === 'about:');

  const resolveInitialRoute = () => {
    if (externalRoute) return normalizePath(externalRoute);
    if (isBuildexPreviewHost && typeof window !== 'undefined') {
      const qRoute = new URLSearchParams(window.location.search).get('route');
      return qRoute ? normalizePath(qRoute) : defaultHomeRoute;
    }
    if (mode === 'standalone' && typeof window !== 'undefined') {
      const path = normalizePath(window.location.pathname);
      if (path === '/') return defaultHomeRoute;
      return path;
    }
    return defaultHomeRoute;
  };

  const [activeRoute, setActiveRoute] = useState<string>(resolveInitialRoute);
  const [activeRole, setActiveRole] = useState<string>(
    (siteMeta.userRoles && siteMeta.userRoles[0]) || 'Member'
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [cart, setCart] = useState<SiteCatalogItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [lang, setLang] = useState(siteMeta.defaultLang || 'English');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Sync activeRole when project spec roles update in preview
  useEffect(() => {
    if (Array.isArray(siteMeta.userRoles) && siteMeta.userRoles.length > 0) {
      setActiveRole((prev) => (siteMeta.userRoles.includes(prev) ? prev : siteMeta.userRoles[0]));
    }
  }, [siteMeta.userRoles]);

  // Keep activeRoute valid in preview when pages change (while honoring explicit externalRoute/404 test)
  const routeMatch = useMemo(
    () => matchSiteRoute(activeRoute, routes, dynamicRoutes, defaultHomeRoute),
    [activeRoute, routes, dynamicRoutes, defaultHomeRoute]
  );

  useEffect(() => {
    if (externalRoute) {
      setActiveRoute(normalizePath(externalRoute));
    } else if (mode === 'preview' && routes.length > 0 && routeMatch.is404 && normalizePath(activeRoute) !== '/404') {
      setActiveRoute(defaultHomeRoute);
    }
  }, [routes, defaultHomeRoute, externalRoute, mode, routeMatch.is404]);

  // Browser back / forward navigation support in standalone browser & BUILDEX studio preview hosts
  useEffect(() => {
    if (mode !== 'standalone' || typeof window === 'undefined') return;
    const onPopState = () => {
      if (isBuildexPreviewHost) {
        const qRoute = new URLSearchParams(window.location.search).get('route');
        setActiveRoute(qRoute ? normalizePath(qRoute) : defaultHomeRoute);
        return;
      }
      const p = normalizePath(window.location.pathname);
      setActiveRoute(p === '/' ? defaultHomeRoute : p);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [mode, defaultHomeRoute, isBuildexPreviewHost]);

  const navigateTo = (slug: string, pushHistory = true) => {
    const cleanSlug = normalizePath(slug);
    setActiveRoute(cleanSlug);
    onRouteChanged?.(cleanSlug);
    if (mode === 'standalone' && pushHistory && typeof window !== 'undefined') {
      try {
        if (isBuildexPreviewHost) {
          const nextUrl = new URL(window.location.href);
          nextUrl.searchParams.set('route', cleanSlug);
          window.history.pushState({ route: cleanSlug }, '', nextUrl.toString());
        } else {
          window.history.pushState({ route: cleanSlug }, '', cleanSlug);
        }
      } catch {
        // ignore if sandboxed/srcdoc
      }
    }
  };

  // Page Explorer & Workflow Testing bridge when embedded inside BUILDEX iframe
  useEffect(() => {
    if (typeof window === 'undefined' || window.parent === window) return;

    const consoleErrors: string[] = [];
    const origError = console.error;
    console.error = (...args: any[]) => {
      consoleErrors.push(args.map(String).join(' '));
      origError.apply(console, args);
    };
    const onWinErr = (e: ErrorEvent) => consoleErrors.push(e.message || 'Window runtime error');
    window.addEventListener('error', onWinErr);

    const onMessage = (event: MessageEvent) => {
      const d = event.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'BUILDEX_NAVIGATE_PAGE' && typeof d.slug === 'string') {
        navigateTo(d.slug, false);
        setTimeout(() => {
          window.parent?.postMessage(
            {
              type: 'BUILDEX_PAGE_NAVIGATED',
              slug: d.slug,
              heading: document.querySelector('h1, h2')?.textContent || '',
              overflowX: document.documentElement.scrollWidth > window.innerWidth
            },
            '*'
          );
        }, 60);
      } else if (d.type === 'BUILDEX_SET_ROLE' && typeof d.role === 'string') {
        setActiveRole(d.role);
      } else if (d.type === 'BUILDEX_AUDIT_DOM') {
        const links = Array.from(document.querySelectorAll('a'));
        const deadLinks = links.filter((a) => a.getAttribute('href') === '#' || !a.getAttribute('href')).length;
        const imgs = Array.from(document.querySelectorAll('img'));
        const brokenImages = imgs.filter((img) => img.complete && img.naturalWidth === 0).length;
        const buttons = document.querySelectorAll('button');
        const inputs = document.querySelectorAll('input, textarea, select');
        const h1 = document.querySelector('h1');
        const h1Style = h1 ? getComputedStyle(h1) : null;
        const bodyStyle = getComputedStyle(document.body);
        const btnEl = document.querySelector('.bx-btn-primary');
        const btnStyle = btnEl ? getComputedStyle(btnEl) : null;

        window.parent?.postMessage(
          {
            type: 'BUILDEX_AUDIT_RESULT',
            requestId: d.requestId,
            audit: {
              activeRoute,
              headingText: h1?.textContent || document.querySelector('h2')?.textContent || '',
              buttonCount: buttons.length,
              inputCount: inputs.length,
              deadLinks,
              brokenImages,
              consoleErrors: [...consoleErrors],
              scrollWidth: document.documentElement.scrollWidth,
              innerWidth: window.innerWidth,
              overflowX: document.documentElement.scrollWidth > window.innerWidth,
              computed: {
                h1Font: h1Style?.fontFamily || '',
                bodyFont: bodyStyle.fontFamily,
                bgColor: bodyStyle.backgroundColor,
                btnBg: btnStyle?.backgroundColor || '',
                btnRadius: btnStyle?.borderRadius || ''
              }
            }
          },
          '*'
        );
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      console.error = origError;
      window.removeEventListener('error', onWinErr);
      window.removeEventListener('message', onMessage);
    };
  }, [activeRoute]);

  const roleFilteredRoutes = useMemo(() => {
    const baseVisible = routes.filter((r) => r.showInNav !== false);
    const navPool = baseVisible.length > 0 ? baseVisible : routes;
    if (!siteMeta.isLms || navPool.length <= 4) return navPool;
    const rl = activeRole.toLowerCase();
    const list = navPool.filter((r) => {
      if (!Array.isArray(r.roleScope) || r.roleScope.length === 0) return true;
      return r.roleScope.some((sc) =>
        rl.includes('admin') || rl.includes('management')
          ? sc === 'Administrator'
          : rl.includes('teacher') || rl.includes('faculty')
          ? sc === 'Teacher'
          : sc === 'Student'
      );
    });
    return list.length > 0 ? list : navPool;
  }, [routes, siteMeta.isLms, activeRole]);

  const showSidebar = siteMeta.useSidebar || siteMeta.styleKey === 'dashboard-ui';
  const t = copy[lang] || copy.English || Object.values(copy)[0];
  const cartTotal = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

  return (
    <div
      id="bx-site-root"
      className="bx-site-shell"
      data-ui-style={siteMeta.styleKey}
      data-card-style={siteMeta.cardStyle}
      data-button-style={siteMeta.buttonStyle}
      data-anim-intensity={siteMeta.animations?.intensity || 'Subtle'}
    >
      {(siteMeta.animations?.backgroundMotion ||
        siteMeta.animations?.floatingElements ||
        siteMeta.animations?.gradientAnimation) &&
        siteMeta.animations?.intensity !== 'None' && (
          <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
            <div
              className="absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-20 blur-3xl"
              style={{
                backgroundColor: 'var(--accent-color)',
                animation: 'bxAmbientDrift 9s ease-in-out infinite'
              }}
            />
            <div
              className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full opacity-15 blur-3xl"
              style={{
                backgroundColor: 'var(--primary-color)',
                animation: 'bxAmbientDrift 11s ease-in-out infinite reverse'
              }}
            />
          </div>
        )}

      <SiteNavbar
        siteMeta={siteMeta}
        navItems={roleFilteredRoutes}
        activeRoute={activeRoute}
        onNavigate={(slug) => navigateTo(slug)}
        activeRole={activeRole}
        onChangeRole={(role) => setActiveRole(role)}
        cartCount={cart.length}
        onOpenCart={() => setCartOpen(true)}
        lang={lang}
        onChangeLang={setLang}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
      />

      <div
        className={`relative z-10 flex-1 ${siteMeta.containerWidth || 'max-w-6xl'} w-full mx-auto px-4 sm:px-6 ${
          showSidebar ? 'flex gap-6 py-4' : ''
        }`}
      >
        {showSidebar && (
          <aside
            aria-label="Sidebar navigation"
            className={`hidden md:flex flex-col shrink-0 bx-card p-3 space-y-1 transition-all ${
              sidebarCollapsed ? 'w-16 items-center' : 'w-60'
            }`}
          >
            {!sidebarCollapsed && (
              <div
                className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 opacity-70 bx-label"
                style={{ color: 'var(--accent-color)' }}
              >
                {activeRole} Menu
              </div>
            )}
            {roleFilteredRoutes.map((r) => {
              const active = activeRoute === r.slug;
              return (
                <button
                  key={r.slug}
                  type="button"
                  title={r.name}
                  onClick={() => navigateTo(r.slug)}
                  className="bx-nav-link w-full text-left px-3 py-2 text-xs font-semibold flex items-center gap-2 transition"
                  style={{
                    borderRadius: siteMeta.styleKey === 'brutalist' ? '0px' : '10px',
                    backgroundColor: active ? 'var(--secondary-color)' : 'transparent',
                    color: active ? 'var(--primary-color)' : 'var(--body-color)',
                    borderLeft:
                      active && siteMeta.styleKey === 'dashboard-ui'
                        ? '3px solid var(--primary-color)'
                        : undefined
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: active ? 'var(--primary-color)' : 'var(--border-color)' }}
                  />
                  {!sidebarCollapsed && <span className="truncate">{r.name}</span>}
                </button>
              );
            })}
          </aside>
        )}

        <main key={replayKey} className="flex-1 min-w-0">
          {!routeMatch.isHomepage && !routeMatch.is404 && routeMatch.route && (
            <nav aria-label="Breadcrumb" className="pt-4 pb-1 flex items-center gap-1.5 text-[11px] opacity-75 bx-label">
              <button type="button" onClick={() => navigateTo(defaultHomeRoute)} className="hover:underline font-semibold" style={{ color: 'var(--primary-color)' }}>
                Home
              </button>
              <span>/</span>
              <span style={{ color: 'var(--heading-color)' }}>{routeMatch.route.name}</span>
            </nav>
          )}
          <SitePageRouterView
            siteMeta={siteMeta}
            routes={routes}
            features={features}
            catalogItems={catalogItems}
            copy={t}
            activeRoute={routeMatch.resolvedSlug}
            matchedRoute={routeMatch.route}
            routeParams={routeMatch.params}
            is404={routeMatch.is404 || normalizePath(activeRoute) === '/404'}
            activeRole={activeRole}
            cart={cart}
            onNavigate={(slug) => navigateTo(slug)}
            onAddToCart={(item) => {
              setCart((prev) => [...prev, item]);
              showToast(`Added "${item.title}" to bag`);
            }}
            onClearCart={() => setCart([])}
            onNotify={showToast}
            mode={mode}
          />
        </main>
      </div>

      <footer
        className="bx-footer bx-caption relative z-10 border-t px-6 py-6 text-xs mt-auto"
        style={{
          backgroundColor: 'var(--footer-bg)',
          borderColor: 'var(--border-color)'
        }}
      >
        <div
          className={`${siteMeta.containerWidth || 'max-w-6xl'} mx-auto flex flex-col sm:flex-row items-center justify-between gap-3`}
        >
          <span>
            © {new Date().getFullYear()} {siteMeta.brand} · {t.footerTag}
          </span>
          <div className="flex flex-wrap gap-3">
            {roleFilteredRoutes.slice(0, 5).map((r) => (
              <button
                key={r.slug}
                type="button"
                onClick={() => navigateTo(r.slug)}
                className="hover:underline font-medium"
                style={{ color: 'var(--heading-color)' }}
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="bx-card w-full max-w-sm h-full p-6 flex flex-col justify-between rounded-none"
            style={{ backgroundColor: 'var(--surface-color)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 overflow-y-auto">
              <div
                className="flex items-center justify-between border-b pb-3"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <h3 className="text-base font-bold">
                  {t.cartTitle} ({cart.length})
                </h3>
                <button
                  type="button"
                  aria-label="Close bag"
                  onClick={() => setCartOpen(false)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {orderPlaced && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Demo order recorded cleanly!</span>
                </div>
              )}

              {cart.length === 0 ? (
                <p className="text-xs opacity-75">Your bag is currently empty.</p>
              ) : (
                <div className="space-y-2.5">
                  {cart.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-center justify-between p-3 rounded-xl border text-xs"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <div>
                        <div className="font-semibold" style={{ color: 'var(--heading-color)' }}>
                          {item.title}
                        </div>
                        <div className="opacity-75">${item.price || 49}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div
                className="pt-4 border-t space-y-3"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex justify-between font-bold text-sm">
                  <span>Subtotal (Demo)</span>
                  <span>${cartTotal}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderPlaced(true);
                    setCart([]);
                  }}
                  className="bx-btn-primary w-full py-2.5 text-xs font-semibold"
                >
                  {t.checkout}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 bx-card px-4 py-2 text-xs font-semibold flex items-center gap-2"
          style={{ borderColor: 'var(--primary-color)', color: 'var(--heading-color)' }}
        >
          <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--primary-color)' }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
