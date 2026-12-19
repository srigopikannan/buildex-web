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

  // 6. DARK DESIGN — Obsidian spotlight frame with glowing edge & live telemetry readout
  if (styleKey === 'dark-design') {
    return (
      <section className="bx-reveal py-8 sm:py-12">
        <div
          className="bx-card p-6 sm:p-10 relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          style={{
            background: 'radial-gradient(circle at 85% 15%, color-mix(in srgb, var(--accent-color) 18%, transparent), var(--card-bg) 55%)'
          }}
        >
          <div className="lg:col-span-7 space-y-4">
            <span
              className="bx-badge inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono border"
              style={{
                backgroundColor: 'rgba(255,255,255,0.04)',
                borderColor: 'var(--accent-color)',
                color: 'var(--accent-color)'
              }}
            >
              <Sparkles className="w-3 h-3" />
              <span>{siteMeta.category} · {activeRole}</span>
            </span>
            <h1 className={`bx-h1 ${siteMeta.animations?.gradientAnimation ? 'bx-hero-gradient-text' : ''}`}>{heroTitle}</h1>
            <p className="text-sm sm:text-base opacity-85 max-w-xl leading-relaxed">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-2.5 text-xs sm:text-sm font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="bx-card col-span-2 p-4 space-y-2 border" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span style={{ color: 'var(--accent-color)' }}>SYSTEM TELEMETRY</span>
                <span>ACTIVE</span>
              </div>
              <svg
                role="img"
                aria-label={`${siteMeta.brand} dark system activity visualization`}
                viewBox="0 0 280 54"
                className="w-full h-12"
                fill="none"
              >
                <polyline
                  points="4,42 46,32 88,36 130,18 176,24 224,10 276,14"
                  stroke="var(--accent-color)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="224" cy="10" r="4" fill="var(--primary-color)" />
              </svg>
            </div>
            <div className="bx-card p-3.5">
              <div className="text-[10px] font-mono uppercase opacity-70">Pages</div>
              <div className="text-xl font-bold mt-1" style={{ color: 'var(--heading-color)' }}>{routes.length}</div>
            </div>
            <div className="bx-card p-3.5">
              <div className="text-[10px] font-mono uppercase opacity-70">Modules</div>
              <div className="text-xl font-bold mt-1" style={{ color: 'var(--accent-color)' }}>{itemCount}</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 7. NEUMORPHISM — Extruded tactile twin-slab layout with recessed inset badge & dual-depth tiles
  if (styleKey === 'neumorphism') {
    return (
      <section className="bx-reveal py-8 sm:py-11">
        <div className="bx-card p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--background-color)',
                boxShadow: 'inset 3px 3px 6px rgba(15,23,42,0.11), inset -3px -3px 6px rgba(255,255,255,0.85)',
                color: 'var(--primary-color)'
              }}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{siteMeta.category} · {activeRole}</span>
            </div>
            <h1 className="bx-h1">{heroTitle}</h1>
            <p className="text-sm sm:text-base opacity-85 leading-relaxed">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-2.5 text-xs font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div
              className="col-span-2 p-4 rounded-2xl space-y-2"
              style={{
                backgroundColor: 'var(--background-color)',
                boxShadow: 'inset 4px 4px 9px rgba(15,23,42,0.1), inset -4px -4px 9px rgba(255,255,255,0.85)'
              }}
            >
              <div className="text-[11px] font-bold uppercase opacity-75">Tactile Control Surface</div>
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>
                {routes.length} Active Routes · {itemCount} Items
              </div>
            </div>
            <div className="bx-card p-4 text-center">
              <div className="text-xl font-bold" style={{ color: 'var(--primary-color)' }}>{routes.length}</div>
              <div className="text-[11px] opacity-75">Views</div>
            </div>
            <div className="bx-card p-4 text-center">
              <div className="text-xl font-bold" style={{ color: 'var(--accent-color)' }}>{activeRole}</div>
              <div className="text-[11px] opacity-75">Role</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 8. CORPORATE — Structured executive banner with benchmark pillar cards
  if (styleKey === 'corporate') {
    return (
      <section className="bx-reveal py-7 sm:py-10 space-y-5">
        <div className="bx-card p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span
              className="bx-badge bx-label inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold uppercase"
              style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{siteMeta.heroBadge} · {activeRole}</span>
            </span>
            <h1 className="bx-h1">{heroTitle}</h1>
            <p className="text-sm sm:text-base max-w-2xl leading-relaxed opacity-90">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-2.5 text-xs font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2.5 border-l pl-0 lg:pl-6" style={{ borderColor: 'var(--border-color)' }}>
            {[
              { label: 'Architecture', value: 'Enterprise Modular' },
              { label: 'Active Navigation', value: `${routes.length} Verified Pages` },
              { label: 'Access Control', value: `${activeRole} Workspace` }
            ].map((row) => (
              <div key={row.label} className="p-3 rounded-lg" style={{ backgroundColor: 'var(--secondary-color)' }}>
                <div className="text-[10px] font-bold uppercase opacity-70">{row.label}</div>
                <div className="text-xs font-bold mt-0.5" style={{ color: 'var(--heading-color)' }}>{row.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // 8b. CREATIVE — Overlapping studio collage with expressive sticker badge & asymmetric stack
  if (styleKey === 'creative') {
    return (
      <section className="bx-reveal py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span
              className="bx-badge inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold -rotate-2"
              style={{ backgroundColor: 'var(--accent-color)', color: '#FFFFFF' }}
            >
              <Sparkles className="w-3 h-3" />
              <span>{siteMeta.heroBadge} · Creative Studio</span>
            </span>
            <h1 className="bx-h1 bx-hero-gradient-text">{heroTitle}</h1>
            <p className="text-sm sm:text-base opacity-90 leading-relaxed">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-3 text-xs font-bold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-3 text-xs font-bold">
                {copy.learnMore}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative grid grid-cols-2 gap-4">
            <div
              className="bx-card p-5 space-y-2 translate-y-2"
              style={{ background: 'var(--gradient-bg)', color: '#FFFFFF' }}
            >
              <div className="text-[10px] uppercase tracking-widest opacity-85">Experimental Grid</div>
              <div className="text-2xl font-bold">{routes.length} Pages</div>
            </div>
            <div className="bx-card p-5 space-y-2 -translate-y-2">
              <div className="text-[10px] uppercase tracking-widest opacity-70">Interactive Blocks</div>
              <div className="text-2xl font-bold" style={{ color: 'var(--primary-color)' }}>{itemCount}</div>
            </div>
            <div className="bx-card col-span-2 p-4 flex items-center justify-between text-xs">
              <span className="font-semibold">Role Experience: {activeRole}</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
                Custom Motion
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 8c. FLAT DESIGN — Crisp geometric dual-tone poster block with zero shadows
  if (styleKey === 'flat-design') {
    return (
      <section className="bx-reveal py-7 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden border" style={{ borderColor: 'var(--border-color)', borderRadius: 'var(--radius-card)' }}>
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-4" style={{ backgroundColor: 'var(--surface-color)' }}>
            <span className="inline-block px-3 py-1 text-[11px] font-bold uppercase tracking-wider" style={{ backgroundColor: 'var(--accent-color)', color: '#FFFFFF' }}>
              {siteMeta.category} · {activeRole}
            </span>
            <h1 className="bx-h1">{heroTitle}</h1>
            <p className="text-sm sm:text-base opacity-90">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="bx-btn-primary px-6 py-2.5 text-xs font-bold inline-flex items-center gap-2">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="bx-btn-secondary px-5 py-2.5 text-xs font-bold">
                {copy.learnMore}
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between gap-4" style={{ backgroundColor: 'var(--primary-color)', color: '#FFFFFF' }}>
            <div className="text-xs font-bold uppercase tracking-widest opacity-80">Flat Architecture</div>
            <div className="space-y-2">
              <div className="text-3xl font-bold">{routes.length} Routes</div>
              <div className="text-xs opacity-85">{itemCount} solid geometric modules · Zero elevation noise</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 8d. GRADIENT DESIGN — Bold directional gradient mesh stage
  if (styleKey === 'gradient-design') {
    return (
      <section className="bx-reveal py-7 sm:py-10">
        <div
          className="p-7 sm:p-11 rounded-3xl text-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          style={{ background: 'var(--gradient-bg)' }}
        >
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>{siteMeta.heroBadge} · Gradient Flow</span>
            </span>
            <h1 className="bx-h1 !text-white">{heroTitle}</h1>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl leading-relaxed">{heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={onPrimary} className="px-6 py-2.5 rounded-full bg-white text-[#182238] text-xs font-bold inline-flex items-center gap-2 shadow-lg">
                <span>{copy.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={onSecondary} className="px-5 py-2.5 rounded-full bg-white/15 border border-white/35 text-white text-xs font-semibold">
                {copy.learnMore}
              </button>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-white/80">Live System</div>
            <div className="text-3xl font-bold">{routes.length} Pages</div>
            <div className="text-xs text-white/85">{itemCount} dynamic modules · {activeRole} view</div>
          </div>
        </div>
      </section>
    );
  }

  // 9. Remaining Styles + Layout Driven Composition (Modern Minimal, Glassmorphism, Material, Soft UI)
  const isGradientHeadline =
    styleKey === 'gradient-design' ||
    styleKey === 'creative' ||
    Boolean(siteMeta.animations?.gradientAnimation);

  const isSplit =
    siteMeta.heroLayout === 'Split screen' ||
    siteMeta.heroLayout === 'Dashboard preview' ||
    siteMeta.heroLayout === 'Product showcase' ||
    siteMeta.heroLayout === 'Text and illustration' ||
    styleKey === 'creative' ||
    styleKey === 'glassmorphism';

  const heroAlign = siteMeta.alignment === 'center' || siteMeta.heroLayout === 'Centered' ? 'center' : siteMeta.alignment || 'left';

  return (
    <section
      className="bx-reveal"
      style={{
        paddingTop: 'var(--section-padding)',
        paddingBottom: '2rem',
        textAlign: (isSplit ? 'left' : heroAlign) as any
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
            : styleKey === 'glassmorphism' || styleKey === 'soft-ui' || styleKey === 'gradient-design'
            ? { padding: '1.75rem', borderRadius: 'var(--radius-card)' }
            : undefined
        }
      >
        <div
          className={
            isSplit
              ? 'lg:col-span-7 space-y-4'
              : `space-y-4 max-w-3xl ${
                  heroAlign === 'center' ? 'mx-auto' : heroAlign === 'right' ? 'ml-auto' : ''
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
            ) : (
              <Compass className="w-3 h-3" />
            )}
            <span>
              {siteMeta.uiStyle} · {siteMeta.category} · {activeRole}
            </span>
          </span>

          <h1
            className={`bx-h1 ${!isBannerMode && isGradientHeadline ? 'bx-hero-gradient-text' : ''}`}
            style={{
              color: isBannerMode ? '#FFFFFF' : isGradientHeadline ? undefined : 'var(--heading-color)'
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
              !isSplit && heroAlign === 'center'
                ? 'justify-center'
                : !isSplit && heroAlign === 'right'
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
              className={`bx-card bx-media-zoom p-5 space-y-4 ${
                styleKey === 'creative' ? 'lg:-rotate-1' : ''
              }`}
              style={{
                transform:
                  siteMeta.animations?.floatingElements && siteMeta.animations?.intensity !== 'None'
                    ? 'translate3d(calc(var(--bx-mx, 0px) * 0.25), calc(var(--bx-my, 0px) * 0.25), 0)'
                    : undefined
              }}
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

              {siteMeta.heroLayout === 'Text and illustration' ? (
                <svg
                  role="img"
                  aria-label={`Interactive illustration representing ${siteMeta.brand}`}
                  viewBox="0 0 320 120"
                  className="w-full h-28 rounded-xl"
                  fill="none"
                >
                  <rect width="320" height="120" rx="14" fill="var(--secondary-color)" />
                  <circle cx="88" cy="60" r="36" fill="var(--primary-color)" opacity="0.16" />
                  <circle cx="88" cy="60" r="20" fill="var(--accent-color)" opacity="0.85" />
                  <rect x="148" y="34" width="132" height="12" rx="6" fill="var(--primary-color)" />
                  <rect x="148" y="56" width="102" height="8" rx="4" fill="var(--accent-color)" opacity="0.65" />
                  <rect x="148" y="74" width="84" height="16" rx="8" fill="var(--primary-color)" opacity="0.22" />
                </svg>
              ) : (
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
              )}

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
