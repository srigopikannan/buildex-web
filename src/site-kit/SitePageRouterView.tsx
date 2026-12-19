import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  AlertCircle,
  ShoppingCart
} from 'lucide-react';
import { SiteHero } from './SiteHero';
import { SiteCatalog } from './SiteCatalog';
import { SiteLmsWorkspace } from './SiteLmsWorkspace';
import type {
  SiteCatalogItem,
  SiteCopyLocale,
  SiteFeatureRef,
  SiteMetaConfig,
  SiteRouteItem,
  SiteUxCanvasNode
} from './types';

export interface SitePageRouterViewProps {
  siteMeta: SiteMetaConfig;
  routes: SiteRouteItem[];
  features: SiteFeatureRef[];
  catalogItems: SiteCatalogItem[];
  copy: SiteCopyLocale;
  activeRoute: string;
  matchedRoute?: SiteRouteItem;
  routeParams?: Record<string, string>;
  is404?: boolean;
  activeRole: string;
  cart: SiteCatalogItem[];
  onNavigate: (slug: string) => void;
  onAddToCart: (item: SiteCatalogItem) => void;
  onClearCart: () => void;
  onNotify: (msg: string) => void;
  mode?: 'preview' | 'standalone';
}

const LMS_ROUTE_SLUGS = new Set([
  '/student-dashboard',
  '/teacher-dashboard',
  '/management-dashboard',
  '/my-courses',
  '/course-details',
  '/course-catalogue',
  '/course-management',
  '/create-course',
  '/learning-materials',
  '/video-lessons',
  '/assignments',
  '/assignment-management',
  '/assessments',
  '/question-bank',
  '/assessment-management',
  '/attendance',
  '/attendance-management',
  '/gradebook',
  '/learning-progress',
  '/submission-evaluation',
  '/student-performance',
  '/student-management',
  '/teacher-management',
  '/department-management',
  '/curriculum-management',
  '/academic-reports',
  '/grade-reports',
  '/user-roles-and-permissions',
  '/chatroom',
  '/certificates'
]);

export function SitePageRouterView({
  siteMeta,
  routes,
  features,
  catalogItems,
  copy,
  activeRoute,
  matchedRoute: passedMatchedRoute,
  routeParams = {},
  is404 = false,
  activeRole,
  cart,
  onNavigate,
  onAddToCart,
  onClearCart,
  onNotify,
  mode = 'standalone'
}: SitePageRouterViewProps) {
  // Contact Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactStatus, setContactStatus] = useState<string | null>(null);

  // Auth state
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Pricing, FAQ, Blog, Profile, Checkout states
  const [annualBilling, setAnnualBilling] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [selectedArticleIdx, setSelectedArticleIdx] = useState<number | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileName, setProfileName] = useState(`${activeRole} User`);
  const [checkoutDone, setCheckoutDone] = useState(false);

  const matchedRoute = passedMatchedRoute || routes.find((r) => r.slug === activeRoute);
  const homeSlug = siteMeta.homepageSlug || routes.find((r) => r.isHomepage)?.slug || routes[0]?.slug || '/';
  const isKnownRoute = !is404 && (Boolean(matchedRoute) || activeRoute === '/') && activeRoute !== '/404';

  // UNKNOWN ROUTE -> Genuine 404 Fallback View
  if (!isKnownRoute) {
    return (
      <section className="max-w-xl mx-auto py-12 bx-reveal">
        <div className="bx-card p-8 text-center space-y-4">
          <div className="text-4xl font-bold" style={{ color: 'var(--primary-color)', fontFamily: 'var(--font-heading)' }}>
            404
          </div>
          <h1 className="text-2xl font-bold">Page Not Found</h1>
          <p className="text-xs opacity-80">
            The route <code className="font-mono">{activeRoute}</code> does not match any active page in {siteMeta.brand}.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" onClick={() => onNavigate(homeSlug)} className="bx-btn-primary px-5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </button>
          </div>
          <div className="pt-4 border-t space-y-2" style={{ borderColor: 'var(--border-color)' }}>
            <div className="text-[11px] font-semibold opacity-70">Available Pages</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {routes.slice(0, 6).map((rt) => (
                <button
                  key={rt.slug}
                  type="button"
                  onClick={() => onNavigate(rt.slug)}
                  className="bx-btn-secondary px-2.5 py-1 text-[11px] font-semibold"
                >
                  {rt.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const dynamicParamValue = routeParams.id || routeParams.slug;

  // AUTHENTICATION PAGES (/login, /signup, /forgot-password, /reset-password, /email-verification)
  if (
    activeRoute === '/login' ||
    activeRoute === '/signup' ||
    activeRoute === '/forgot-password' ||
    activeRoute === '/reset-password' ||
    activeRoute === '/email-verification'
  ) {
    const isSignup = activeRoute === '/signup';
    const isForgot = activeRoute === '/forgot-password';
    const isReset = activeRoute === '/reset-password';

    return (
      <section className="max-w-md mx-auto py-10 bx-reveal">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAuthError(null);
            setAuthNotice(null);
            if (!isReset && (!authEmail.includes('@') || !authEmail.includes('.'))) {
              setAuthError('Please enter a valid email address.');
              return;
            }
            if (!isForgot && authPass.length < 6) {
              setAuthError('Password must be at least 6 characters.');
              return;
            }
            if (mode === 'standalone' && (activeRoute === '/login' || activeRoute === '/signup')) {
              try {
                const res = await fetch(isSignup ? '/api/auth/register' : '/api/auth/login', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email: authEmail, password: authPass, name: authEmail.split('@')[0] })
                });
                if (res.ok) {
                  setAuthNotice(`Authenticated cleanly via backend API as ${activeRole}.`);
                  onNotify(`Signed in as ${activeRole}`);
                  return;
                }
              } catch {
                // fallback to clearly labelled demo feedback
              }
            }
            setAuthNotice(
              isForgot
                ? 'Demo validation passed: recovery instructions prepared locally.'
                : isReset
                ? 'Demo validation passed: password updated locally.'
                : `Demo Auth Preview verified (${activeRole}). Connect backend database for persistent user sessions.`
            );
            onNotify(`Auth check completed (${activeRole})`);
          }}
          noValidate
          className="bx-card p-7 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--accent-color)' }}>
            <Lock className="w-4 h-4" />
            <span>{matchedRoute?.name || 'Portal Access'} · {activeRole}</span>
          </div>
          <h1 className="text-2xl font-bold" style={{ fontSize: '1.5rem' }}>
            {isSignup ? copy.createAccount : isForgot ? 'Reset Password' : copy.signIn}
          </h1>

          {authError && (
            <div role="alert" className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-rose-50 border-rose-200 text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authNotice && (
            <div className="p-3 rounded-xl border text-xs flex items-center gap-2 bg-emerald-50 border-emerald-200 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          {!isReset && (
            <div>
              <label className="block text-xs font-semibold mb-1">{copy.emailLabel}</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="bx-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {!isForgot && (
            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  placeholder="Minimum 6 characters"
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  className="bx-input w-full pl-3.5 pr-10 py-2.5 text-sm"
                />
                {siteMeta.ux?.groups?.forms?.passwordToggle !== false && (
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </div>
          )}

          <button type="submit" className="bx-btn-primary w-full py-2.5 text-sm font-semibold">
            {isSignup ? copy.createAccount : isForgot ? 'Send Reset Link' : copy.signIn}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            {routes.some((r) => r.slug === '/forgot-password') && !isForgot && (
              <button type="button" onClick={() => onNavigate('/forgot-password')} className="hover:underline" style={{ color: 'var(--primary-color)' }}>
                Forgot Password?
              </button>
            )}
            {routes.some((r) => r.slug === '/signup') && !isSignup && (
              <button type="button" onClick={() => onNavigate('/signup')} className="hover:underline" style={{ color: 'var(--primary-color)' }}>
                Create Account
              </button>
            )}
            {routes.some((r) => r.slug === '/login') && isSignup && (
              <button type="button" onClick={() => onNavigate('/login')} className="hover:underline" style={{ color: 'var(--primary-color)' }}>
                Already have an account? Sign In
              </button>
            )}
          </div>
        </form>
      </section>
    );
  }

  // CONTACT FORM
  if (activeRoute === '/contact' || activeRoute === '/contact-us') {
    return (
      <section className="max-w-xl mx-auto py-8 bx-reveal">
        <div className="bx-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-bold" style={{ fontSize: '1.65rem' }}>{matchedRoute?.name || 'Contact Us'}</h1>
          <p className="text-xs opacity-80">{matchedRoute?.purpose || siteMeta.purpose}</p>

          {contactError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{contactError}</span>
            </div>
          )}

          {contactStatus && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{contactStatus}</span>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setContactError(null);
              setContactStatus(null);
              if (!name.trim() || !email.includes('@') || !message.trim()) {
                setContactError('Please complete your name, a valid email address, and message before submitting.');
                return;
              }
              if (mode === 'standalone') {
                try {
                  const res = await fetch('/api/inquiries', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, message })
                  });
                  if (res.ok) {
                    setContactStatus('Inquiry saved to backend API (/api/inquiries)!');
                    setName('');
                    setEmail('');
                    setMessage('');
                    onNotify('Inquiry saved');
                    return;
                  }
                } catch {
                  // fallback
                }
              }
              setContactStatus(`${copy.submittedOk} (Demo validation mode — local check succeeded)`);
              setName('');
              setEmail('');
              setMessage('');
              onNotify('Contact form validated');
            }}
            noValidate
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">{copy.nameLabel}</label>
              <input
                type="text"
                required
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bx-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{copy.emailLabel}</label>
              <input
                type="email"
                required
                placeholder="jane@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bx-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{copy.messageLabel}</label>
              <textarea
                rows={4}
                required
                placeholder="Share your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="bx-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <button type="submit" className="bx-btn-primary px-6 py-2.5 text-xs sm:text-sm font-semibold">
              {copy.sendInquiry}
            </button>
          </form>
        </div>
      </section>
    );
  }

  // PRICING (only when selected)
  if (activeRoute === '/pricing') {
    const plans = [
      { name: 'Starter', monthly: 0, perks: ['Core access', 'Responsive web views', 'Community support'] },
      { name: 'Pro', monthly: 29, perks: ['Unlimited workspaces', 'Priority workflows', 'Custom exports'], featured: true },
      { name: 'Organization', monthly: 79, perks: ['Role-based access', 'Audit logs', 'Dedicated SLA'] }
    ];
    return (
      <section className="space-y-6 py-6 bx-reveal">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold" style={{ fontSize: '1.8rem' }}>{matchedRoute?.name || 'Pricing Plans'}</h1>
          <div className="inline-flex items-center gap-2 p-1 rounded-xl border text-xs" style={{ borderColor: 'var(--border-color)' }}>
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`px-3 py-1 rounded-lg font-semibold ${!annualBilling ? 'bx-btn-primary' : ''}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`px-3 py-1 rounded-lg font-semibold ${annualBilling ? 'bx-btn-primary' : ''}`}
            >
              Annual (-20%)
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const finalPrice = annualBilling ? Math.round(plan.monthly * 0.8) : plan.monthly;
            return (
              <div key={plan.name} className="bx-card p-6 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <div className="text-3xl font-bold my-3" style={{ color: 'var(--primary-color)' }}>
                    ${finalPrice}<span className="text-xs opacity-70">/mo</span>
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {plan.perks.map((pk) => (
                      <li key={pk}>• {pk}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNotify(`Selected ${plan.name} plan ($${finalPrice}/mo) [Demo]`);
                  }}
                  className={plan.featured ? 'bx-btn-primary w-full py-2.5 text-xs font-semibold' : 'bx-btn-secondary w-full py-2.5 text-xs font-semibold'}
                >
                  Choose {plan.name}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // CART / CHECKOUT ECOMMERCE FLOW
  if (activeRoute === '/cart' || activeRoute === '/checkout' || activeRoute === '/wishlist') {
    const total = cart.reduce((sum, it) => sum + (Number(it.price) || 0), 0);
    return (
      <section className="max-w-2xl mx-auto py-8 space-y-4 bx-reveal">
        <div className="bx-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold flex items-center gap-2" style={{ fontSize: '1.6rem' }}>
              <ShoppingCart className="w-5 h-5" style={{ color: 'var(--primary-color)' }} />
              <span>{matchedRoute?.name || 'Shopping Cart & Checkout'}</span>
            </h1>
            <span className="text-xs font-bold">{cart.length} item(s)</span>
          </div>

          {checkoutDone && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Demo order confirmed! (No real payment gateway charged.)</span>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-6 text-center space-y-3 text-xs opacity-80">
              <p>Your bag is currently empty.</p>
              <button type="button" onClick={() => onNavigate(routes.find((r) => r.slug === '/shop' || r.slug === '/products')?.slug || homeSlug)} className="bx-btn-primary px-4 py-2 text-xs font-semibold">
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="p-3 rounded-xl border flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-color)' }}>
                  <span className="font-semibold">{item.title}</span>
                  <strong>${item.price || 49}</strong>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 border-t text-sm font-bold" style={{ borderColor: 'var(--border-color)' }}>
                <span>Total (Demo)</span>
                <span>${total}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCheckoutDone(true);
                  onClearCart();
                  onNotify('Demo checkout validated & order placed');
                }}
                className="bx-btn-primary w-full py-2.5 text-xs font-semibold"
              >
                {copy.checkout}
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  // PROFILE / ACCOUNT SETTINGS
  if (
    activeRoute === '/profile' ||
    activeRoute === '/user-profile' ||
    activeRoute === '/account-settings' ||
    activeRoute === '/security-settings' ||
    activeRoute === '/settings' ||
    activeRoute === '/notifications'
  ) {
    return (
      <section className="max-w-xl mx-auto py-8 bx-reveal">
        <div className="bx-card p-6 space-y-4">
          <h1 className="text-2xl font-bold" style={{ fontSize: '1.6rem' }}>{matchedRoute?.name || 'Profile & Settings'}</h1>
          {profileSaved && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Preferences saved for {activeRole} preview session.</span>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setProfileSaved(true);
              onNotify('Profile settings updated');
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Display Name ({activeRole})</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="bx-input w-full px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" className="bx-btn-primary px-5 py-2 text-xs font-semibold">
              Save Preferences
            </button>
          </form>
        </div>
      </section>
    );
  }

  // BLOG / NEWS / DOCUMENTATION / HELP CENTER
  if (
    activeRoute === '/blog' ||
    activeRoute === '/blog-details' ||
    activeRoute === '/news' ||
    activeRoute === '/events' ||
    activeRoute === '/documentation' ||
    activeRoute === '/help-center'
  ) {
    const articles = [
      { title: `Introducing ${siteMeta.brand}`, tag: 'Release', summary: siteMeta.purpose, body: `${siteMeta.brand} brings responsive workflows, accessible components, and coherent design tokens together across every page.` },
      { title: `${siteMeta.uiStyle} Architecture Guide`, tag: 'Design', summary: 'How layout hierarchy and interactive controls work cleanly.', body: `Every view adapts naturally across desktop, tablet, and mobile dimensions while keeping user preferences consistent.` }
    ];
    const activeArticle = selectedArticleIdx !== null ? articles[selectedArticleIdx] : activeRoute === '/blog-details' ? articles[0] : null;

    if (activeArticle) {
      return (
        <section className="max-w-2xl mx-auto py-8 bx-reveal space-y-4">
          <button type="button" onClick={() => setSelectedArticleIdx(null)} className="bx-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Articles</span>
          </button>
          <article className="bx-card p-6 sm:p-8 space-y-3">
            <span className="bx-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
              {activeArticle.tag}
            </span>
            <h1 className="text-2xl font-bold" style={{ fontSize: '1.6rem' }}>{activeArticle.title}</h1>
            <p className="text-sm leading-relaxed opacity-90">{activeArticle.body}</p>
          </article>
        </section>
      );
    }

    return (
      <section className="space-y-5 py-6 bx-reveal">
        <h1 className="text-2xl font-bold" style={{ fontSize: '1.65rem' }}>{matchedRoute?.name || 'Articles & Guides'}</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {articles.map((art, i) => (
            <article key={art.title} className="bx-card p-5 space-y-2.5">
              <span className="bx-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
                {art.tag}
              </span>
              <h3 className="text-lg font-bold">{art.title}</h3>
              <p className="text-xs opacity-85">{art.summary}</p>
              <button type="button" onClick={() => setSelectedArticleIdx(i)} className="bx-btn-primary px-4 py-1.5 text-xs font-semibold">
                Read Article
              </button>
            </article>
          ))}
        </div>
      </section>
    );
  }

  // FAQ ACCORDION
  if (activeRoute === '/faq') {
    const faqs = [
      { q: `How does ${siteMeta.brand} organize workflows?`, a: `Each role and page connects through shared navigation, responsive views, and validated forms.` },
      { q: 'Can we customize typography, design style, and layout tokens?', a: 'Yes, every CSS variable and interactive style rule updates across all pages consistently.' },
      { q: 'Does the layout adapt seamlessly to tablet and mobile screens?', a: 'Yes, breakpoints adjust column layouts and navigation controls cleanly across devices.' }
    ];
    return (
      <section className="max-w-2xl mx-auto py-8 space-y-4 bx-reveal">
        <h1 className="text-2xl font-bold" style={{ fontSize: '1.65rem' }}>{matchedRoute?.name || 'Frequently Asked Questions'}</h1>
        <div className="space-y-2.5">
          {faqs.map((faq, idx) => {
            const open = openFaqIdx === idx;
            return (
              <div key={faq.q} className="bx-card p-4">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaqIdx(open ? null : idx)}
                  className="w-full flex items-center justify-between text-left text-sm font-bold"
                  style={{ color: 'var(--heading-color)' }}
                >
                  <span>{faq.q}</span>
                  {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                </button>
                {open && <p className="text-xs mt-2 pt-2 border-t opacity-90" style={{ borderColor: 'var(--border-color)' }}>{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // ABOUT / TEAM / LEGAL / SITEMAP PAGES
  if (
    activeRoute === '/about' ||
    activeRoute === '/about-us' ||
    activeRoute === '/team' ||
    activeRoute === '/privacy-policy' ||
    activeRoute === '/terms' ||
    activeRoute === '/terms-and-conditions' ||
    activeRoute === '/cookie-policy' ||
    activeRoute === '/sitemap'
  ) {
    return (
      <section className="space-y-5 py-6 bx-reveal">
        <div className="bx-card p-6 sm:p-8 space-y-3">
          <span className="bx-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
            {matchedRoute?.name}
          </span>
          <h1 className="text-2xl font-bold" style={{ fontSize: '1.75rem' }}>{matchedRoute?.name || siteMeta.brand}</h1>
          <p className="text-sm opacity-90">{matchedRoute?.purpose || siteMeta.purpose}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {routes.slice(0, 6).map((rt) => (
            <button
              key={rt.slug}
              type="button"
              onClick={() => onNavigate(rt.slug)}
              className="bx-card p-4 text-left space-y-1"
            >
              <div className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>{rt.name}</div>
              <div className="text-xs opacity-80">{rt.purpose}</div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--primary-color)' }}>{rt.slug}</div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  // LMS DOMAIN PAGES WHEN EDUCATION/LMS ACTIVE
  const shouldRenderLms =
    siteMeta.isLms &&
    (LMS_ROUTE_SLUGS.has(activeRoute) || activeRoute === '/dashboard' || (activeRoute === '/' && matchedRoute?.isHomepage));

  if (shouldRenderLms) {
    return (
      <div className="space-y-6 pb-8">
        <SiteHero
          siteMeta={siteMeta}
          activePage={matchedRoute}
          activeRole={activeRole}
          routes={routes}
          itemCount={catalogItems.length}
          copy={copy}
          onPrimary={() => onNavigate(routes.find((r) => r.slug !== activeRoute)?.slug || '/my-courses')}
          onSecondary={() => onNavigate('/assignments')}
        />
        <SiteLmsWorkspace
          siteMeta={siteMeta}
          activeRoute={activeRoute}
          activePage={matchedRoute}
          activeRole={activeRole}
          onNavigate={onNavigate}
          onNotify={onNotify}
        />
      </div>
    );
  }

  // DEFAULT / CUSTOM / HOME / SHOP / SERVICES / PORTFOLIO / DASHBOARD / FEATURE PAGES
  return (
    <div className="space-y-7 pb-10">
      <SiteHero
        siteMeta={siteMeta}
        activePage={matchedRoute}
        activeRole={activeRole}
        routes={routes}
        itemCount={catalogItems.length}
        copy={copy}
        onPrimary={() => {
          const next = routes.find((r) => r.slug !== activeRoute);
          if (next) onNavigate(next.slug);
          else onNotify('Primary action triggered');
        }}
        onSecondary={() => {
          const contact = routes.find((r) => r.slug === '/contact' || r.slug === '/about');
          if (contact) onNavigate(contact.slug);
          else onNotify(`${siteMeta.brand} capabilities ready`);
        }}
      />

      {dynamicParamValue && (
        <section className="bx-card p-5 space-y-2 bx-reveal">
          <div className="text-[11px] font-bold uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
            Dynamic View · {matchedRoute?.pattern || activeRoute}
          </div>
          <div className="text-lg font-bold" style={{ color: 'var(--heading-color)' }}>
            Focused Record: {dynamicParamValue}
          </div>
          <p className="text-xs opacity-85">
            Displaying matched content for <code className="font-mono">{dynamicParamValue}</code> within {matchedRoute?.name || siteMeta.brand}.
          </p>
        </section>
      )}

      {matchedRoute?.isCustom && (
        <section className="bx-card p-5 space-y-2 bx-reveal">
          <div className="text-[11px] font-bold uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
            Custom Page · {matchedRoute.name}
          </div>
          <p className="text-xs opacity-90">{matchedRoute.description || matchedRoute.purpose}</p>
          {Array.isArray(matchedRoute.sections) && matchedRoute.sections.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {matchedRoute.sections.map((sec) => (
                <span key={sec} className="bx-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}>
                  {sec}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {activeRoute === homeSlug && Array.isArray(siteMeta.uxArchitecture?.canvas?.desktop) && siteMeta.uxArchitecture.canvas.desktop.some((n: SiteUxCanvasNode) => n.props.visible !== false) && (
        <section className="space-y-4" aria-label="UX Architecture Flow">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold" style={{ color: 'var(--heading-color)' }}>
              UX Architecture &amp; Interactive Flows
            </h2>
            <span
              className="bx-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
            >
              {siteMeta.uxArchitecture.canvas.desktop.filter((n: SiteUxCanvasNode) => n.props.visible !== false).length} Active UX Blocks
            </span>
          </div>
          <div className="grid grid-cols-12 gap-4">
            {siteMeta.uxArchitecture.canvas.desktop
              .filter((n: SiteUxCanvasNode) => n.props.visible !== false && !n.componentId.includes('header') && !n.componentId.includes('footer') && !n.componentId.includes('hero'))
              .map((node: SiteUxCanvasNode) => {
                const colSpanClass =
                  node.props.width === '1/3'
                    ? 'col-span-12 md:col-span-4'
                    : node.props.width === '1/2'
                    ? 'col-span-12 md:col-span-6'
                    : node.props.width === '2/3'
                    ? 'col-span-12 md:col-span-8'
                    : 'col-span-12';
                const alignClass =
                  node.props.alignment === 'center'
                    ? 'text-center items-center'
                    : node.props.alignment === 'right'
                    ? 'text-right items-end'
                    : 'text-left items-start';
                const padClass =
                  node.props.padding === 'compact' ? 'p-3' : node.props.padding === 'spacious' ? 'p-6' : 'p-4';
                return (
                  <article
                    key={node.id}
                    className={`${colSpanClass} bx-card bx-scroll-item ${padClass} flex flex-col gap-2 ${alignClass}`}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider bx-label"
                        style={{ color: 'var(--accent-color)' }}
                      >
                        {node.category} · {node.variant}
                      </span>
                      {node.props.clickAction && (
                        <span
                          className="bx-badge px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
                        >
                          {node.props.clickAction}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>
                      {node.label}
                    </h3>
                    {node.componentId.includes('search') ? (
                      <div className="w-full flex gap-2">
                        <input
                          type="search"
                          placeholder={`Search ${siteMeta.brand}...`}
                          className="flex-1 px-3 py-1.5 rounded-lg border text-xs bg-transparent"
                          style={{ borderColor: 'var(--border-color)', color: 'var(--body-color)' }}
                        />
                        <button
                          type="button"
                          onClick={() => onNotify(`Searched via ${node.label}`)}
                          className="bx-btn-primary px-3 py-1.5 text-xs font-semibold"
                        >
                          Search
                        </button>
                      </div>
                    ) : (
                      <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs opacity-80">
                          {node.props.interactionState || 'default'} · {node.props.responsiveBehavior || 'stack-mobile'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            node.props.destination
                              ? onNavigate(node.props.destination)
                              : onNotify(`Interacted with ${node.label} (${node.variant})`)
                          }
                          className="bx-btn-secondary px-3 py-1 text-[11px] font-semibold"
                        >
                          {node.props.clickAction === 'navigate' ? 'Open View' : `Trigger ${node.variant}`}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {features.length > 0 && activeRoute === homeSlug && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold" style={{ color: 'var(--heading-color)' }}>
            Core Capabilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.slice(0, 6).map((feat) => (
              <article key={feat.name} className="bx-card bx-scroll-item p-4 space-y-1.5">
                <div className="text-[11px] font-bold uppercase bx-label" style={{ color: 'var(--accent-color)' }}>
                  {feat.category}
                </div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>
                  {feat.name}
                </h3>
                <p className="text-xs opacity-85">{feat.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeRoute === homeSlug && siteMeta.styleKey !== 'dashboard-ui' && (
        <section className="bx-card bx-scroll-item p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <svg
              role="img"
              aria-label={`${siteMeta.brand} layout showcase visual`}
              viewBox="0 0 360 180"
              className="w-full h-40 rounded-xl bx-media-zoom"
              fill="none"
            >
              <rect width="360" height="180" rx="16" fill="var(--secondary-color)" />
              <rect x="24" y="24" width="140" height="18" rx="9" fill="var(--primary-color)" />
              <rect x="24" y="54" width="210" height="10" rx="5" fill="var(--heading-color)" opacity="0.28" />
              <rect x="24" y="74" width="175" height="10" rx="5" fill="var(--heading-color)" opacity="0.2" />
              <rect x="24" y="106" width="96" height="44" rx="12" fill="var(--surface-color)" stroke="var(--border-color)" />
              <rect x="132" y="106" width="96" height="44" rx="12" fill="var(--surface-color)" stroke="var(--border-color)" />
              <circle cx="294" cy="72" r="38" fill="var(--accent-color)" opacity="0.25" />
              <circle cx="294" cy="72" r="20" fill="var(--primary-color)" />
            </svg>
          </div>
          <div className="lg:col-span-7 space-y-3">
            <span
              className="bx-badge inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
            >
              {siteMeta.category} Experience · {routes.length} Routes
            </span>
            <h2 className="text-xl font-bold" style={{ color: 'var(--heading-color)' }}>
              Built Around {siteMeta.brand}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed opacity-90">{siteMeta.purpose}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {routes.slice(0, 4).map((rt) => (
                <button
                  key={rt.slug}
                  type="button"
                  onClick={() => onNavigate(rt.slug)}
                  className="bx-btn-secondary px-3 py-1.5 text-[11px] font-semibold"
                >
                  {rt.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="bx-scroll-item">
        <SiteCatalog
          siteMeta={siteMeta}
          catalogItems={catalogItems}
          copy={copy}
          onAddToCart={onAddToCart}
          onNotify={onNotify}
        />
      </div>
    </div>
  );
}
