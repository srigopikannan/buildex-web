import React, { useMemo, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Play,
  Sparkles,
  Eye,
  Layers,
  ShieldCheck,
  Download,
  Globe,
  Palette,
  Cpu,
  X,
  CheckCircle2,
  MonitorSmartphone
} from 'lucide-react';
import { BuildexLogo } from '../components/common/BuildexLogo';
import { DemoVideoSection } from '../components/landing/DemoVideoSection';
import { LiveDesignPreview } from '../components/creator/LiveDesignPreview';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useMotion } from '../context/MotionContext';
import {
  DEMO_CATEGORIES,
  DEMO_WEBSITES,
  type DemoCategory,
  type DemoWebsiteEntry
} from '../data/demoWebsites';
import type { AppRoute } from '../components/layout/AppShell';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

const CAPABILITIES = [
  {
    icon: Cpu,
    title: 'Centralized AI Orchestrator',
    description: 'Requirement understanding, design intelligence, architecture planning, and code generation work cohesively around your prompt.'
  },
  {
    icon: Palette,
    title: '15 Differentiated Design Systems',
    description: 'Modern Minimal, Glassmorphism, Neumorphism, Bento, Editorial, Luxury, Brutalist, Dashboard UI, and more—distinct layouts, not recolors.'
  },
  {
    icon: MonitorSmartphone,
    title: 'Real-Time Responsive Preview',
    description: 'Every font, colour, spacing, interaction, and animation updates instantaneously across desktop, tablet, and mobile viewports.'
  },
  {
    icon: Globe,
    title: 'Built-In SEO & 404 Prevention',
    description: 'Universal route registry, sitemap.xml, robots.txt, JSON-LD, Open Graph metadata, and automated workflow verification.'
  },
  {
    icon: Download,
    title: 'AI Prompt & Design System ZIP',
    description: 'Receive a tailored AI prompt plus a clean 12-file reusable Design System ZIP (tokens, JSON specs, CSS, and docs).'
  },
  {
    icon: ShieldCheck,
    title: 'Secure User Isolation',
    description: 'Hashed credentials, OAuth 2.0 account linking, 6-digit OTP recovery, HTTP-only sessions, and protected project APIs.'
  }
];

function DemoThumbnail({ demo }: { demo: DemoWebsiteEntry }) {
  const [bg, primary, accent] = demo.accentColors;
  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#E8E7ED] p-4 flex flex-col justify-between transition-transform duration-500 group-hover:scale-[1.02]"
      style={{ backgroundColor: bg }}
    >
      {/* Subtle top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full opacity-55" style={{ backgroundColor: primary }} />
          <span className="w-2 h-2 rounded-full opacity-40" style={{ backgroundColor: accent }} />
          <span className="w-2 h-2 rounded-full opacity-25" style={{ backgroundColor: primary }} />
        </div>
        <div
          className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
          style={{ backgroundColor: primary }}
        >
          {demo.designStyle}
        </div>
      </div>

      {/* Mini architectural layout echoing actual design style */}
      <div className="my-auto pt-3 grid grid-cols-12 gap-2.5 items-end">
        <div className="col-span-7 space-y-1.5">
          <div
            className="h-2 w-12 rounded-full opacity-75"
            style={{ backgroundColor: accent }}
          />
          <div
            className="text-sm font-bold leading-tight truncate"
            style={{ color: demo.customization.colours.headingText, fontFamily: `'${demo.customization.typography.headingFont}', serif` }}
          >
            {demo.name}
          </div>
          <div className="h-1.5 w-4/5 rounded-full opacity-25" style={{ backgroundColor: primary }} />
          <div className="h-1.5 w-3/5 rounded-full opacity-20" style={{ backgroundColor: primary }} />
          <div className="pt-1 flex gap-1.5">
            <span
              className="inline-block h-4 w-14 rounded-md"
              style={{ backgroundColor: primary }}
            />
            <span
              className="inline-block h-4 w-10 rounded-md border opacity-70"
              style={{ borderColor: primary }}
            />
          </div>
        </div>

        <div className="col-span-5 space-y-1.5">
          <div
            className="h-14 rounded-xl border shadow-xs p-2 flex flex-col justify-between"
            style={{
              backgroundColor: demo.customization.colours.surface,
              borderColor: demo.customization.colours.border
            }}
          >
            <div className="h-1.5 w-8 rounded-full" style={{ backgroundColor: accent }} />
            <div className="flex items-end gap-1 h-6">
              <span className="flex-1 rounded-xs h-3 opacity-40" style={{ backgroundColor: accent }} />
              <span className="flex-1 rounded-xs h-5 opacity-70" style={{ backgroundColor: primary }} />
              <span className="flex-1 rounded-xs h-6" style={{ backgroundColor: accent }} />
              <span className="flex-1 rounded-xs h-4 opacity-50" style={{ backgroundColor: primary }} />
            </div>
          </div>
        </div>
      </div>

      {/* Pages strip */}
      <div className="flex items-center justify-between text-[9px] font-semibold opacity-70 pt-2" style={{ color: primary }}>
        <span>{demo.customization.pages.length} live routes</span>
        <span>Desktop · Tablet · Mobile</span>
      </div>
    </div>
  );
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { reducedMotion } = useMotion();

  const [selectedCategory, setSelectedCategory] = useState<'All' | DemoCategory>('All');
  const [previewDemo, setPreviewDemo] = useState<DemoWebsiteEntry | null>(null);

  const { scrollY } = useScroll();
  const orbY = useTransform(scrollY, [0, 600], [0, reducedMotion ? 0 : 90]);
  const cardFloatY = useTransform(scrollY, [0, 500], [0, reducedMotion ? 0 : -36]);

  const filteredDemos = useMemo(() => {
    if (selectedCategory === 'All') return DEMO_WEBSITES;
    return DEMO_WEBSITES.filter((d) => d.category === selectedCategory);
  }, [selectedCategory]);

  const handleStartBuilding = () => {
    onNavigate(user ? 'home' : 'signup');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen buildex-ambient-bg text-[#182238] overflow-x-clip">
      {/* Sticky Public Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E8E7ED]/80 bg-[#F8F7F4]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="focus:outline-none">
            <BuildexLogo size={28} />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#657087]" aria-label="Landing Navigation">
            <button type="button" onClick={() => scrollToSection('how-it-works')} className="hover:text-[#182238] transition">
              How It Works
            </button>
            <button type="button" onClick={() => scrollToSection('explore-websites')} className="hover:text-[#182238] transition">
              Explore Websites
            </button>
            <button type="button" onClick={() => scrollToSection('capabilities')} className="hover:text-[#182238] transition">
              Capabilities
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Button size="sm" onClick={() => onNavigate('home')} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                Open Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('login')}>
                  Sign In
                </Button>
                <Button size="sm" onClick={() => onNavigate('signup')} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Start Building
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-5 sm:px-8 overflow-hidden">
        {/* Parallax ambient orbs */}
        <motion.div
          style={{ y: orbY }}
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-[8%] w-[30rem] h-[30rem] rounded-full bg-[#8B7CF6]/18 blur-3xl"
        />
        <motion.div
          style={{ y: orbY }}
          aria-hidden="true"
          className="pointer-events-none absolute top-32 -left-24 w-[26rem] h-[26rem] rounded-full bg-[#A8C5F5]/25 blur-3xl"
        />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          {/* Left Copy */}
          <motion.div
            initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#E8E7ED] shadow-xs text-[11px] font-semibold text-[#5B4BC4]">
              <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
              <span>AI-Powered Website &amp; Application Creation Studio</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#182238] leading-[1.06]">
              Imagine It. <span className="buildex-gradient-text">Build It.</span> Launch It.
            </h1>

            <p className="text-sm sm:text-lg text-[#657087] leading-relaxed max-w-xl">
              Transform your ideas into cohesive website designs using AI. Customize every detail, preview live, generate tailored AI prompts, and export reusable design systems from one platform.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button size="lg" onClick={handleStartBuilding} rightIcon={<ArrowRight className="w-4 h-4" />}>
                Start Building
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => scrollToSection('how-it-works')}
                leftIcon={<Play className="w-4 h-4 text-[#8B7CF6]" />}
              >
                Watch Demo
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 text-xs font-medium text-[#657087]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#269B73]" /> 15 Design Systems
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#269B73]" /> Live Responsive Preview
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#269B73]" /> AI Prompt &amp; Design System ZIP
              </span>
            </div>
          </motion.div>

          {/* Right Layered Interactive Showcase */}
          <motion.div
            style={{ y: cardFloatY }}
            initial={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-[#E8E7ED] shadow-[0_32px_80px_-24px_rgba(24,34,56,0.22)] p-4 sm:p-5 space-y-4">
              {/* Studio chrome */}
              <div className="flex items-center justify-between border-b border-[#E8E7ED] pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D85C67]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D89A42]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#269B73]/75" />
                </div>
                <span className="text-[11px] font-semibold text-[#657087] px-3 py-1 rounded-full bg-[#F8F7F4] border border-[#E8E7ED]">
                  BUILDEX Website Creator · Live Preview
                </span>
                <Badge tone="success">Synced</Badge>
              </div>

              {/* Split mockup referencing real preview capabilities */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] p-3.5 space-y-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Customization</div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#182238]">Design Style</div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
                      <span className="px-2 py-1.5 rounded-lg bg-[#182238] text-white text-center">Bento Grid</span>
                      <span className="px-2 py-1.5 rounded-lg bg-white border border-[#E8E7ED] text-[#657087] text-center">Editorial</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#182238]">Palette Tokens</div>
                    <div className="flex items-center gap-1.5">
                      {['#182238', '#8B7CF6', '#A8C5F5', '#B78A68', '#F8F7F4'].map((c) => (
                        <span
                          key={c}
                          className="w-5 h-5 rounded-full border border-[#E8E7ED] shadow-xs"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#182238]">Typography</div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E8E7ED] text-[10px] text-[#657087]">
                      Newsreader + Plus Jakarta Sans
                    </div>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewDemo(DEMO_WEBSITES[3])}
                      className="w-full py-2 rounded-xl bg-[#8B7CF6] hover:bg-[#7464EB] text-white text-[11px] font-semibold transition flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Open Live Demo</span>
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-7 rounded-2xl bg-gradient-to-br from-[#F1EFFA] via-white to-[#EAF2FF] border border-[#E8E7ED] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#5B4BC4] uppercase tracking-wider">Pulsetrack Cloud</span>
                    <span className="text-[10px] text-[#269B73] font-semibold">● 5 Routes Live</span>
                  </div>
                  <div className="my-4 space-y-2">
                    <div className="font-display text-lg font-bold text-[#182238] leading-snug">
                      Release velocity, unified.
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-white border border-[#E8E7ED] p-2.5">
                        <div className="text-[9px] text-[#657087]">Routes Checked</div>
                        <div className="text-sm font-bold text-[#182238]">100%</div>
                      </div>
                      <div className="rounded-xl bg-white border border-[#E8E7ED] p-2.5">
                        <div className="text-[9px] text-[#657087]">Design Export</div>
                        <div className="text-sm font-bold text-[#269B73]">12 Files</div>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#182238] text-white text-[11px] font-semibold hover:bg-[#24324F] transition"
                  >
                    <Play className="w-3.5 h-3.5 text-[#A8C5F5]" />
                    <span>Watch Product Walkthrough</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Subtle floating accent badges */}
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -7, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 border border-[#E8E7ED] shadow-lg absolute -bottom-5 -left-6 text-[11px] font-semibold text-[#182238]"
            >
              <Layers className="w-4 h-4 text-[#8B7CF6]" />
              <span>Preview &amp; Export Parity Verified</span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <div className="buildex-copper-rule max-w-6xl mx-auto" />

      {/* Phase 2: Product Demonstration Video */}
      <DemoVideoSection />

      {/* Phase 3: Explore Live Websites */}
      <section id="explore-websites" className="scroll-mt-24 py-20 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2.5 max-w-2xl">
            <Badge tone="copper">Explore Websites</Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#182238]">
              Real websites built with the BUILDEX engine.
            </h2>
            <p className="text-sm sm:text-base text-[#657087]">
              Filter across 8 categories and launch any demo in a live, interactive desktop, tablet, and mobile preview powered directly by BUILDEX&apos;s renderer.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleStartBuilding} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
            Create Your Own
          </Button>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {(['All', ...DEMO_CATEGORIES] as Array<'All' | DemoCategory>).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                  active
                    ? 'bg-[#182238] text-white border-[#182238] shadow-xs'
                    : 'bg-white text-[#657087] border-[#E8E7ED] hover:border-[#8B7CF6] hover:text-[#182238]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Demo Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredDemos.map((demo) => (
            <motion.div
              key={demo.id}
              layout
              initial={reducedMotion ? undefined : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3 }}
              className="group bg-white border border-[#E8E7ED] rounded-3xl overflow-hidden shadow-[0_12px_30px_-18px_rgba(24,34,56,0.12)] hover:shadow-[0_22px_48px_-18px_rgba(24,34,56,0.2)] hover:-translate-y-1 transition-all flex flex-col"
            >
              <DemoThumbnail demo={demo} />
              <div className="p-4.5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B7CF6]">
                      {demo.category}
                    </span>
                    <span className="text-[10px] text-[#657087] font-medium">{demo.designStyle}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#182238]">{demo.name}</h3>
                  <p className="text-xs text-[#657087] leading-relaxed">{demo.shortDescription}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {demo.highlightTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F8F7F4] border border-[#E8E7ED] text-[#657087]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => setPreviewDemo(demo)}
                  >
                    Live Preview
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Capabilities Band */}
      <section id="capabilities" className="scroll-mt-24 py-20 px-5 sm:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-12">
          <Badge tone="lavender">Platform Architecture</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#182238]">
            Engineered to ship real software.
          </h2>
          <p className="text-sm sm:text-base text-[#657087]">
            No static mockups, no dead links, and no platform lock-in—every layer is built for production engineering.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="bg-white/90 border border-[#E8E7ED] rounded-3xl p-6 space-y-3 shadow-[0_12px_30px_-20px_rgba(24,34,56,0.12)] hover:border-[#8B7CF6]/45 transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#F1EFFA] text-[#6857DF] flex items-center justify-center border border-[#8B7CF6]/20">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#182238]">{cap.title}</h3>
                <p className="text-xs sm:text-sm text-[#657087] leading-relaxed">{cap.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 px-5 sm:px-8 max-w-5xl mx-auto">
        <div className="rounded-3xl bg-[#182238] text-white p-8 sm:p-14 text-center space-y-5 relative overflow-hidden shadow-[0_30px_70px_-28px_rgba(24,34,56,0.45)]">
          <div className="pointer-events-none absolute -top-24 left-1/4 w-72 h-72 rounded-full bg-[#8B7CF6]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-[#A8C5F5]/20 blur-3xl" />
          <h2 className="relative z-10 font-display text-3xl sm:text-5xl font-bold">
            Ready to launch your next website?
          </h2>
          <p className="relative z-10 text-sm sm:text-base text-white/75 max-w-xl mx-auto">
            Create your free BUILDEX workspace to design websites visually, preview across viewports, generate AI prompts, and download reusable design systems.
          </p>
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              size="lg"
              variant="secondary"
              onClick={handleStartBuilding}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {user ? 'Go to Dashboard' : 'Create Free Account'}
            </Button>
            {!user && (
              <Button
                size="lg"
                variant="outline"
                className="!bg-transparent !border-white/25 !text-white hover:!bg-white/10"
                onClick={() => onNavigate('login')}
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E7ED] bg-white/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#657087]">
          <BuildexLogo size={24} showTagline />
          <div className="flex flex-wrap items-center justify-center gap-5 font-medium">
            <button type="button" onClick={() => onNavigate('privacy-policy')} className="hover:text-[#182238]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#182238]">
              Terms
            </button>
            <button type="button" onClick={() => onNavigate('cookie-policy')} className="hover:text-[#182238]">
              Cookie Policy
            </button>
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-[#182238]">
              Sign In
            </button>
          </div>
        </div>
      </footer>

      {/* Live Interactive Website Demo Preview Modal */}
      {previewDemo && (
        <div
          className="fixed inset-0 z-50 bg-[#182238]/65 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={`Live preview for ${previewDemo.name}`}
          onClick={() => setPreviewDemo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl h-[92vh] bg-white rounded-3xl border border-[#E8E7ED] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#E8E7ED] flex flex-wrap items-center justify-between gap-3 bg-[#F8F7F4]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-[#182238] truncate">
                    {previewDemo.name}
                  </h3>
                  <Badge tone="lavender">{previewDemo.category}</Badge>
                  <Badge tone="neutral">{previewDemo.designStyle}</Badge>
                </div>
                <p className="text-[11px] text-[#657087] truncate">{previewDemo.shortDescription}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="xs" onClick={handleStartBuilding} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                  Build Similar
                </Button>
                <button
                  type="button"
                  aria-label="Close live preview"
                  onClick={() => setPreviewDemo(null)}
                  className="p-2 rounded-xl border border-[#E8E7ED] bg-white text-[#657087] hover:text-[#182238]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 p-3 sm:p-4 bg-[#F1EFFA]/40 overflow-hidden">
              <LiveDesignPreview
                spec={previewDemo.spec}
                customization={previewDemo.customization}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
