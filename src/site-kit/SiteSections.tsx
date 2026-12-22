import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Mail,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
  ArrowRight
} from 'lucide-react';
import type { SiteFeatureRef, SiteMetaConfig, SiteRouteItem } from './types';

interface SectionRendererProps {
  section: NonNullable<SiteMetaConfig['layoutSections']>[number];
  siteMeta: SiteMetaConfig;
  features: SiteFeatureRef[];
  routes: SiteRouteItem[];
  onNavigate: (slug: string) => void;
  onNotify: (msg: string) => void;
  selected?: boolean;
  inspectMode?: boolean;
  onSelect?: (sectionId: string) => void;
  children?: React.ReactNode;
}

function getPaddingClass(padding?: string) {
  if (padding === 'compact') return 'py-5 px-4 sm:px-6';
  if (padding === 'spacious') return 'py-12 px-5 sm:px-8';
  return 'py-8 px-4 sm:px-6';
}

function getGridClass(layoutMode: string, columns?: number) {
  if (layoutMode === 'flex-row') return 'flex flex-col md:flex-row flex-wrap gap-4';
  if (layoutMode === 'flex-col') return 'flex flex-col gap-4';
  if (layoutMode === '2-column' || layoutMode === 'split-screen' || columns === 2) {
    return 'grid grid-cols-1 md:grid-cols-2 gap-5';
  }
  if (layoutMode === 'sidebar') return 'grid grid-cols-1 lg:grid-cols-12 gap-5';
  if (columns === 4) return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4';
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';
}

export function SiteSectionFrame({
  section,
  siteMeta,
  selected,
  inspectMode,
  onSelect,
  children
}: Pick<SectionRendererProps, 'section' | 'siteMeta' | 'selected' | 'inspectMode' | 'onSelect' | 'children'>) {
  const gradActive =
    (section.useGradient || section.backgroundTone === 'gradient') &&
    siteMeta.gradient?.enabled !== false &&
    siteMeta.gradient?.targets?.sections !== false;

  const isPrimaryBg = section.backgroundTone === 'primary';
  const bgStyle: React.CSSProperties = gradActive
    ? {
        background: siteMeta.gradient?.css || 'linear-gradient(135deg, var(--primary-color), var(--accent-color))',
        color: '#FFFFFF',
        borderRadius: section.layoutMode === 'full-width' ? '0px' : 'var(--radius-card)'
      }
    : isPrimaryBg
    ? {
        backgroundColor: 'var(--primary-color)',
        color: 'var(--button-text-color)',
        borderRadius: section.layoutMode === 'full-width' ? '0px' : 'var(--radius-card)'
      }
    : section.backgroundTone === 'secondary'
    ? {
        backgroundColor: 'var(--secondary-color)',
        borderRadius: section.layoutMode === 'full-width' ? '0px' : 'var(--radius-card)'
      }
    : section.backgroundTone === 'surface'
    ? {
        backgroundColor: 'var(--surface-color)',
        border: '1px solid var(--border-color)',
        borderRadius: section.layoutMode === 'full-width' ? '0px' : 'var(--radius-card)'
      }
    : {};

  return (
    <section
      data-section-id={section.id}
      data-section-type={section.type}
      onClick={(e) => {
        if (!inspectMode || !onSelect) return;
        e.stopPropagation();
        onSelect(section.id);
      }}
      style={bgStyle}
      className={`relative bx-scroll-item transition-all ${getPaddingClass(section.padding)} ${
        inspectMode ? 'cursor-pointer hover:outline-2 hover:outline-dashed hover:outline-[#8B7CF6]/70' : ''
      } ${selected ? 'outline-2 outline-[#8B7CF6] outline-offset-2' : ''}`}
    >
      {(inspectMode || selected) && (
        <span
          className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-xs"
          style={{
            backgroundColor: selected ? '#8B7CF6' : '#182238',
            color: '#FFFFFF'
          }}
        >
          {section.type} · {section.layoutMode}
        </span>
      )}
      {children}
    </section>
  );
}

export function SiteDynamicSection({
  section,
  siteMeta,
  features,
  routes,
  onNavigate,
  onNotify,
  selected,
  inspectMode,
  onSelect
}: SectionRendererProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const isLightInk =
    section.backgroundTone === 'gradient' ||
    section.backgroundTone === 'primary' ||
    Boolean(section.useGradient);

  const headingStyle: React.CSSProperties = {
    color: isLightInk ? '#FFFFFF' : 'var(--heading-color)'
  };
  const bodyStyle: React.CSSProperties = {
    color: isLightInk ? 'rgba(255,255,255,0.88)' : 'var(--body-color)'
  };

  if (section.type === 'stats') {
    const isEcom = siteMeta.category === 'Ecommerce';
    const items = isEcom
      ? [
          { label: 'Active Products', value: '1,240+', note: 'Curated across categories' },
          { label: 'Customer Rating', value: '4.9 / 5', note: 'Verified shopper reviews' },
          { label: 'Express Shipping', value: '24–48 hr', note: 'Tracked doorstep delivery' },
          { label: 'Secure Checkout', value: '256-bit', note: 'Protected demo flow' }
        ]
      : [
          { label: 'Active Pages', value: String(routes.length), note: 'Responsive SPA routes' },
          { label: 'UI System', value: siteMeta.uiStyle, note: 'Token-driven layout' },
          { label: 'Design Modules', value: String(Math.max(4, features.length)), note: 'Configured capabilities' },
          { label: 'Accessibility', value: 'WCAG AA', note: 'Contrast-checked tokens' }
        ];
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className="space-y-4">
          {section.title && (
            <div className={`space-y-1 text-${section.alignment || 'left'}`}>
              <h2 className="text-lg font-bold" style={headingStyle}>
                {section.title}
              </h2>
              {section.subtitle && (
                <p className="text-xs opacity-85" style={bodyStyle}>
                  {section.subtitle}
                </p>
              )}
            </div>
          )}
          <div className={getGridClass(section.layoutMode, section.columns || 4)}>
            {items.map((stat) => (
              <div key={stat.label} className="bx-card p-4 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 bx-label">
                  {stat.label}
                </div>
                <div className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--primary-color)' }}>
                  {stat.value}
                </div>
                <div className="text-[11px] opacity-75">{stat.note}</div>
              </div>
            ))}
          </div>
        </div>
      </SiteSectionFrame>
    );
  }

  if (section.type === 'features') {
    const defaultIcons = [Zap, ShieldCheck, Truck, Sparkles, Star, CheckCircle2];
    const displayFeatures =
      features.length > 0
        ? features.slice(0, 6)
        : [
            { name: 'Lightning Performance', category: 'Core', description: 'Clean responsive architecture tuned for instant visual clarity.' },
            { name: 'Accessible by Default', category: 'Quality', description: 'High-contrast colour tokens, semantic markup, and reduced-motion support.' },
            { name: 'Seamless Mobile Flow', category: 'Responsive', description: 'Adaptive single-column stacking and collapsible menus on phones.' }
          ];
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className="space-y-5">
          <div className={`space-y-1.5 text-${section.alignment || 'left'}`}>
            <span
              className="bx-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase"
              style={{
                backgroundColor: isLightInk ? 'rgba(255,255,255,0.2)' : 'var(--surface-color)',
                color: isLightInk ? '#FFFFFF' : 'var(--primary-color)'
              }}
            >
              <Sparkles className="w-3 h-3" />
              Capabilities
            </span>
            <h2 className="text-xl sm:text-2xl font-bold" style={headingStyle}>
              {section.title}
            </h2>
            {section.subtitle && (
              <p className="text-xs sm:text-sm max-w-2xl opacity-85" style={bodyStyle}>
                {section.subtitle}
              </p>
            )}
          </div>
          <div className={getGridClass(section.layoutMode, section.columns || 3)}>
            {displayFeatures.map((feat, idx) => {
              const Icon = defaultIcons[idx % defaultIcons.length];
              return (
                <article key={feat.name} className="bx-card p-5 space-y-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider bx-label" style={{ color: 'var(--accent-color)' }}>
                    {feat.category}
                  </div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>
                    {feat.name}
                  </h3>
                  <p className="text-xs opacity-85 leading-relaxed">{feat.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </SiteSectionFrame>
    );
  }

  if (section.type === 'testimonials') {
    const reviews = [
      { name: 'Priya Menon', role: 'Verified Buyer', quote: `Navigating ${siteMeta.brand} feels effortless across both my laptop and phone.`, stars: 5 },
      { name: 'Arjun Nair', role: 'Returning Member', quote: 'Clear product details, sharp typography, and a super smooth checkout flow.', stars: 5 },
      { name: 'Meera Krishnan', role: 'Design Enthusiast', quote: 'Love the clean visual balance and responsive layout — everything feels thoughtfully placed.', stars: 5 }
    ];
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className="space-y-5">
          <div className={`space-y-1 text-${section.alignment || 'left'}`}>
            <h2 className="text-xl font-bold" style={headingStyle}>
              {section.title}
            </h2>
            {section.subtitle && (
              <p className="text-xs opacity-85" style={bodyStyle}>
                {section.subtitle}
              </p>
            )}
          </div>
          <div className={getGridClass(section.layoutMode, section.columns || 3)}>
            {reviews.map((rev) => (
              <article key={rev.name} className="bx-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex gap-0.5" style={{ color: '#F59E0B' }}>
                    {Array.from({ length: rev.stars }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed opacity-90">“{rev.quote}”</p>
                </div>
                <div className="flex items-center gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
                  >
                    {rev.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>
                      {rev.name}
                    </div>
                    <div className="text-[10px] opacity-70">{rev.role} [Sample Demo]</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </SiteSectionFrame>
    );
  }

  if (section.type === 'faq') {
    const faqs = [
      { q: `How do I get started with ${siteMeta.brand}?`, a: 'Browse active pages from the navigation bar, explore offerings, and use the action buttons to preview interactive flows.' },
      { q: 'Does this layout work smoothly on mobile and tablet?', a: 'Yes. Every section adapts cleanly from 390px phone screens up to wide desktop viewports without horizontal overflow.' },
      { q: 'Can I customize colours, fonts, and section order?', a: 'Every token—including multi-stop gradients, typography roles, animations, and dragged section order—updates live.' }
    ];
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold" style={headingStyle}>
              {section.title}
            </h2>
            {section.subtitle && (
              <p className="text-xs opacity-85" style={bodyStyle}>
                {section.subtitle}
              </p>
            )}
          </div>
          <div className="space-y-2.5">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="bx-card overflow-hidden">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenFaq(isOpen ? null : idx);
                    }}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold"
                    style={{ color: 'var(--heading-color)' }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-xs opacity-85 leading-relaxed border-t pt-2.5" style={{ borderColor: 'var(--border-color)' }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </SiteSectionFrame>
    );
  }

  if (section.type === 'newsletter') {
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-7 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: isLightInk ? '#FFFFFF' : 'var(--accent-color)' }}>
              <Mail className="w-3.5 h-3.5" />
              <span>Newsletter</span>
            </div>
            <h2 className="text-xl font-bold" style={headingStyle}>
              {section.title}
            </h2>
            {section.subtitle && (
              <p className="text-xs sm:text-sm opacity-85" style={bodyStyle}>
                {section.subtitle}
              </p>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!email.includes('@')) {
                onNotify('Please enter a valid email address.');
                return;
              }
              setSubscribed(true);
              setEmail('');
              onNotify('Subscribed in preview mode!');
            }}
            onClick={(e) => e.stopPropagation()}
            className="md:col-span-5 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="bx-input flex-1 px-3.5 py-2.5 text-xs"
            />
            <button type="submit" className="bx-btn-primary px-5 py-2.5 text-xs font-semibold shrink-0">
              {subscribed ? 'Joined ✓' : section.ctaLabel || 'Subscribe'}
            </button>
          </form>
        </div>
      </SiteSectionFrame>
    );
  }

  if (section.type === 'cta') {
    return (
      <SiteSectionFrame
        section={section}
        siteMeta={siteMeta}
        selected={selected}
        inspectMode={inspectMode}
        onSelect={onSelect}
      >
        <div className={`max-w-3xl ${section.alignment === 'left' ? '' : 'mx-auto text-center'} space-y-4 py-2`}>
          <h2 className="text-2xl sm:text-3xl font-bold" style={headingStyle}>
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="text-xs sm:text-sm opacity-90" style={bodyStyle}>
              {section.subtitle}
            </p>
          )}
          <div className={`flex flex-wrap gap-3 ${section.alignment === 'left' ? '' : 'justify-center'}`}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const target = routes.find((r) => r.slug === '/shop' || r.slug === '/contact') || routes[0];
                if (target) onNavigate(target.slug);
              }}
              className="px-6 py-2.5 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition hover:opacity-95"
              style={{
                backgroundColor: isLightInk ? '#FFFFFF' : 'var(--button-color)',
                color: isLightInk ? '#182238' : 'var(--button-text-color)',
                borderRadius: 'var(--radius-btn)'
              }}
            >
              <span>{section.ctaLabel || 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </SiteSectionFrame>
    );
  }

  // Custom section
  return (
    <SiteSectionFrame
      section={section}
      siteMeta={siteMeta}
      selected={selected}
      inspectMode={inspectMode}
      onSelect={onSelect}
    >
      <div className="bx-card p-6 space-y-3">
        <h2 className="text-lg font-bold" style={headingStyle}>
          {section.title}
        </h2>
        <p className="text-xs sm:text-sm opacity-85" style={bodyStyle}>
          {section.subtitle || 'Custom content block ready for your tailored messaging, imagery, or interactive controls.'}
        </p>
      </div>
    </SiteSectionFrame>
  );
}
