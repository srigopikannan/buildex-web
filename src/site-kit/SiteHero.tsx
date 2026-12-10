import React from 'react';
import {
  ArrowRight,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Activity,
  Compass
} from 'lucide-react';
import type { SiteCopyLocale, SiteMetaConfig, SiteRouteItem } from './types';

export interface SiteHeroProps {
  siteMeta: SiteMetaConfig;
  activePage?: SiteRouteItem;
  activeRole: string;
  routes: SiteRouteItem[];
  itemCount: number;
  copy: SiteCopyLocale;
  onPrimary: () => void;
  onSecondary: () => void;
}

export function SiteHero({
  siteMeta,
  activePage,
  activeRole,
  routes,
  itemCount,
  copy,
  onPrimary,
  onSecondary
}: SiteHeroProps) {
  const styleKey = siteMeta.styleKey;
  const heroTitle = activePage?.isHomepage ? siteMeta.brand : activePage?.name || siteMeta.brand;
  const heroSubtitle = activePage?.isHomepage
    ? siteMeta.purpose
    : activePage?.purpose || siteMeta.purpose;

  const isBannerMode =
    siteMeta.heroLayout === 'Full image' ||
    siteMeta.heroLayout === 'Full video' ||
    siteMeta.heroLayout === 'Animated hero';

  // 1. DASHBOARD UI — Data-first compact KPI command header instead of marketing hero
  if (styleKey === 'dashboard-ui') {
    return (
      <section className="bx-reveal py-5 space-y-4">
        <div className="bx-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
              <Activity className="w-3.5 h-3.5" />
              <span>{siteMeta.category} Command · {activeRole}</span>
            </div>
            <h1 className="bx-h1" style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.9rem)' }}>
              {heroTitle}
            </h1>
            <p className="text-xs opacity-85 max-w-2xl">{heroSubtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={onPrimary} className="bx-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <span>{copy.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onSecondary} className="bx-btn-secondary px-4 py-2 text-xs font-semibold">
              {copy.learnMore}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Active Views', value: String(routes.length) },
            { label: 'Workspace Modules', value: String(itemCount) },
            { label: 'Role Scope', value: activeRole },
            { label: 'System Status', value: 'Live Interactive' }
          ].map((stat) => (
            <div key={stat.label} className="bx-card p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 bx-label">
                {stat.label}
              </div>
              <div className="text-base sm:text-lg font-bold mt-0.5" style={{ color: 'var(--heading-color)' }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // 2. BENTO GRID — Asymmetric modular mosaic hero with stacked stat & action tiles
  if (styleKey === 'bento-grid') {
    return (
      <section className="bx-reveal py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bx-card p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span
                className="bx-badge bx-label inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold"
                style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
              >
                <Sparkles className="w-3 h-3" />
                <span>Bento Mosaic · {siteMeta.category}</span>
              </span>
              <h1 className="bx-h1">{heroTitle}</h1>
              <p className="text-sm opacity-90 max-w-xl">{heroSubtitle}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-4 py-2.5 text-xs font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div
              className="bx-card col-span-2 p-5 flex items-center justify-between gap-3"
              style={{
                background: 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
                color: '#FFFFFF'
              }}
            >
              <div>
                <div className="text-[11px] uppercase tracking-wider opacity-85">Active Mode</div>
                <div className="text-lg font-bold mt-0.5">{activeRole}</div>
              </div>
              <Layers className="w-7 h-7 opacity-90" />
            </div>
            <div className="bx-card p-4">
              <div className="text-[11px] font-semibold opacity-70">Routes</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--primary-color)' }}>
                {routes.length}
              </div>
            </div>
            <div className="bx-card p-4">
              <div className="text-[11px] font-semibold opacity-70">Modules</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--heading-color)' }}>
                {itemCount}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 3. EDITORIAL — Magazine 7/5 ruled spread with left vertical accent strip & pull-note column
  if (styleKey === 'editorial') {
    return (
      <section className="bx-reveal py-7 sm:py-10">
        <div className="bx-editorial-rule py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] bx-label" style={{ color: 'var(--accent-color)' }}>
              <span>{siteMeta.heroBadge}</span>
              <span>/</span>
              <span>{activeRole}</span>
            </div>
            <h1 className="bx-h1 leading-[1.06]">{heroTitle}</h1>
            <p className="text-sm sm:text-base leading-relaxed max-w-2xl opacity-90">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-2.5 text-xs font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <aside
            className="lg:col-span-4 lg:border-l lg:pl-6 space-y-3"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="text-[10px] font-bold uppercase tracking-widest bx-label" style={{ color: 'var(--primary-color)' }}>
              Issue Directory
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {routes.slice(0, 4).map((rt, i) => (
                <div key={rt.slug} className="py-2 flex items-center justify-between text-xs">
                  <span className="font-mono opacity-60">0{i + 1}</span>
                  <span className="font-semibold" style={{ color: 'var(--heading-color)' }}>{rt.name}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>
    );
  }

  // 4. BRUTALIST — Heavy bordered raw composition with uppercase monospace tag & asymmetric sticker box
  if (styleKey === 'brutalist') {
    return (
      <section className="bx-reveal py-7 sm:py-10">
        <div className="bx-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span
              className="bx-badge inline-block px-3 py-1 text-[11px] font-mono font-bold uppercase border-2"
              style={{
                backgroundColor: 'var(--secondary-color)',
                color: 'var(--heading-color)',
                borderColor: 'var(--heading-color)'
              }}
            >
              [ {siteMeta.category.toUpperCase()} // {activeRole.toUpperCase()} ]
            </span>
            <h1 className="bx-h1 uppercase">{heroTitle}</h1>
            <p className="text-sm font-medium">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-3 text-xs font-bold uppercase inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-3 text-xs font-bold uppercase">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div
            className="lg:col-span-4 p-5 border-2 space-y-2"
            style={{
              borderColor: 'var(--heading-color)',
              backgroundColor: 'var(--secondary-color)'
            }}
          >
            <div className="font-mono text-xs font-bold uppercase">SYSTEM MANIFEST</div>
            <div className="text-2xl font-bold" style={{ color: 'var(--heading-color)' }}>
              {routes.length} ROUTES
            </div>
            <div className="text-xs font-mono">
              {itemCount} ACTIVE MODULES · ZERO RUNTIME BLOAT
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 5. LUXURY — Generous gallery padding, copper accent rule & refined minimalist balance
  if (styleKey === 'luxury') {
    return (
      <section className="bx-reveal text-center max-w-3xl mx-auto" style={{ paddingTop: 'var(--section-padding)', paddingBottom: '2.5rem' }}>
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 text-[10px] tracking-[0.26em] uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
            <span>{siteMeta.heroBadge}</span>
          </div>
          <h1 className="bx-h1">{heroTitle}</h1>
          <div className="w-16 h-px mx-auto" style={{ backgroundColor: 'var(--accent-color)' }} />
          <p className="text-sm sm:text-base max-w-xl mx-auto opacity-85 leading-relaxed">{heroSubtitle}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button type="button" onClick={onPrimary} className="bx-btn-primary px-7 py-3 text-xs font-semibold inline-flex items-center gap-2">
              <span>{copy.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onSecondary} className="bx-btn-secondary px-6 py-3 text-xs font-semibold">
              {copy.learnMore}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 6. Standard / Split / Full Banner / Glass / Neumorphism / Creative / Corporate / Gradient / Dark / Material / Soft / Flat
  const isSplit =
    siteMeta.heroLayout === 'Split screen' ||
    siteMeta.heroLayout === 'Dashboard preview' ||
    siteMeta.heroLayout === 'Product showcase' ||
    styleKey === 'creative' ||
    styleKey === 'corporate';

  return (
    <section
      className="bx-reveal"
      style={{
        paddingTop: 'var(--section-padding)',
        paddingBottom: '2rem',
        textAlign: (isSplit ? 'left' : siteMeta.alignment || 'left') as any
      }}
    >
      <div
        className={`${
          isBannerMode
            ? 'bx-card p-6 sm:p-10'
            : isSplit
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-7 items-center'
            : ''
        }`}
        style={
          isBannerMode
            ? {
                background:
                  siteMeta.heroLayout === 'Full video'
                    ? 'radial-gradient(circle at 20% 20%, var(--accent-color), var(--primary-color) 75%)'
                    : 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
                color: '#FFFFFF'
              }
            : styleKey === 'glassmorphism' || styleKey === 'neumorphism'
            ? { padding: '1.75rem', borderRadius: 'var(--radius-card)' }
            : undefined
        }
      >
        <div
          className={
            isSplit
              ? 'lg:col-span-7 space-y-4'
              : `space-y-4 max-w-3xl ${
                  siteMeta.alignment === 'center' ? 'mx-auto' : siteMeta.alignment === 'right' ? 'ml-auto' : ''
                }`
          }
        >
          <span
            className="bx-badge bx-label inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
            style={{
              backgroundColor: isBannerMode ? 'rgba(255,255,255,0.18)' : 'var(--secondary-color)',
              color: isBannerMode ? '#FFFFFF' : 'var(--primary-color)'
            }}
          >
            {siteMeta.heroLayout === 'Full video' ? (
              <Play className="w-3 h-3" />
            ) : styleKey === 'corporate' ? (
              <ShieldCheck className="w-3 h-3" />
            ) : (
              <Compass className="w-3 h-3" />
            )}
            <span>
              {siteMeta.uiStyle} · {siteMeta.category} · {activeRole}
            </span>
          </span>

          <h1
            className="bx-h1"
            style={{
              color: isBannerMode ? '#FFFFFF' : 'var(--heading-color)'
            }}
          >
            {heroTitle}
          </h1>

          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: isBannerMode ? 'rgba(255,255,255,0.92)' : 'var(--body-color)' }}
          >
            {heroSubtitle}
          </p>

          <div
            className={`flex flex-wrap gap-3 pt-1 ${
              !isSplit && siteMeta.alignment === 'center'
                ? 'justify-center'
                : !isSplit && siteMeta.alignment === 'right'
                ? 'justify-end'
                : ''
            }`}
          >
            <button
              type="button"
              onClick={onPrimary}
              className="bx-btn-primary px-6 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>{copy.getStarted}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSecondary}
              className="bx-btn-secondary px-5 py-2.5 text-xs sm:text-sm font-semibold"
            >
              {copy.learnMore}
            </button>
          </div>
        </div>

        {isSplit && (
          <div className="lg:col-span-5">
            <div
              className={`bx-card p-5 space-y-4 ${
                styleKey === 'creative' ? 'lg:-rotate-1' : ''
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: 'var(--accent-color)' }}>{siteMeta.category} Workspace</span>
                <span
                  className="bx-badge px-2.5 py-0.5 rounded-full text-[11px]"
                  style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
                >
                  {routes.length} Pages
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl" style={{ backgroundColor: 'var(--secondary-color)' }}>
                  <div className="text-[11px] opacity-75 bx-label">Design Style</div>
                  <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--heading-color)' }}>
                    {siteMeta.uiStyle}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="text-[11px] opacity-75 bx-label">Role Active</div>
                  <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--heading-color)' }}>
                    {activeRole}
                  </div>
                </div>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--secondary-color)' }}>
                <div className="h-full w-4/5 rounded-full" style={{ backgroundColor: 'var(--primary-color)' }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
