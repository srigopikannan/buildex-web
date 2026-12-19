import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Sparkles,
  Brain,
  LayoutGrid,
  Palette,
  Wand2,
  Cpu,
  MonitorCheck,
  FolderArchive,
  ChevronRight,
  ChevronLeft,
  Info
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'Describe a website idea',
    caption: 'Enter a natural-language brief, upload screenshots, paste a URL, or import an existing ZIP.',
    icon: Sparkles,
    badge: 'Input Studio',
    preview: {
      heading: 'What would you like to build today?',
      lines: [
        '“Create Sprout LMS with Student, Teacher & Admin dashboards.”',
        'Sources supported: Prompt · Reference URL · Screenshots · ZIP · Git'
      ],
      accent: '#8B7CF6'
    }
  },
  {
    step: 2,
    title: 'AI understands requirements',
    caption: 'Our centralized orchestrator extracts website identity, roles, pages, and workflows into an editable spec.',
    icon: Brain,
    badge: 'Requirement Understanding',
    preview: {
      heading: 'Structured Project Specification',
      lines: [
        'Category: Education (LMS) · Roles: Student, Teacher, Admin',
        'Review & confirm every requirement before generating code.'
      ],
      accent: '#5B4BC4'
    }
  },
  {
    step: 3,
    title: 'Select pages and features',
    caption: 'Pick from categorized page & feature catalogs or add custom pages tailored to your exact product.',
    icon: LayoutGrid,
    badge: 'Page Selection Studio',
    preview: {
      heading: 'Pages & Features Checklist',
      lines: [
        'Selected: Dashboard, My Courses, Assignments, Attendance, Gradebook',
        'Drag to reorder · Mark homepage · Zero generic SaaS filler'
      ],
      accent: '#269B73'
    }
  },
  {
    step: 4,
    title: 'Customize typography and colours',
    caption: 'Change Google Fonts, sizes, weights, and WCAG-checked colour tokens with instant zero-reload updates.',
    icon: Palette,
    badge: 'Real-Time Tokens',
    preview: {
      heading: 'Live CSS Variable Sync',
      lines: [
        '--font-heading: Outfit · --primary: #0F766E · --accent: #14B8A6',
        'Every edit reflects immediately in the live split-screen preview.'
      ],
      accent: '#B78A68'
    }
  },
  {
    step: 5,
    title: 'Select UI and UX styles',
    caption: 'Switch between 15 genuinely differentiated design systems, layouts, interactions, and motion presets.',
    icon: Wand2,
    badge: '15 Design Systems',
    preview: {
      heading: 'Architecture-Level Differentiation',
      lines: [
        'Modern Minimal · Glassmorphism · Neumorphism · Bento · Editorial',
        'Luxury · Corporate · Creative · Brutalist · Dashboard UI · Dark'
      ],
      accent: '#7C3AED'
    }
  },
  {
    step: 6,
    title: 'Generate the website',
    caption: 'BUILDEX generates real multi-page React/Next/Vue/Node source files, routing registries, and SEO metadata.',
    icon: Cpu,
    badge: 'Code Generation Engine',
    preview: {
      heading: 'Production File Generation',
      lines: [
        'src/App.tsx · src/site-kit/* · src/styles/tokens.css',
        'public/sitemap.xml · public/robots.txt · JSON-LD · Backend & DB'
      ],
      accent: '#2563EB'
    }
  },
  {
    step: 7,
    title: 'Preview and test',
    caption: 'Verify desktop, tablet, and mobile viewports plus automated route, navigation, and 404 prevention checks.',
    icon: MonitorCheck,
    badge: 'Quality & Testing Engine',
    preview: {
      heading: 'Automated Route & Build Gate',
      lines: [
        'Homepage · All Routes · Direct URLs · Refresh · Mobile Nav',
        'Honest pass/fail reporting before exporting.'
      ],
      accent: '#0F766E'
    }
  },
  {
    step: 8,
    title: 'AI Prompt & Design System ZIP',
    caption: 'Copy or download a tailored AI prompt and export a clean 12-file reusable Design System ZIP (tokens, CSS & JSON specs).',
    icon: FolderArchive,
    badge: 'Prompt & Design System',
    preview: {
      heading: 'Reusable Design System Export',
      lines: [
        'design-tokens.json · colors.json · typography.json · spacing.json',
        'design-system.css · animations.json · Personalized AI Prompt'
      ],
      accent: '#182238'
    }
  }
];

const DEMO_VIDEO_URL = (import.meta.env.VITE_DEMO_VIDEO_URL as string | undefined)?.trim() || '';

export const DemoVideoSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Auto-advance interactive storyboard when user clicks Play (placeholder mode only)
  useEffect(() => {
    if (DEMO_VIDEO_URL || !isPlaying) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => {
        if (prev >= WORKFLOW_STEPS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3400);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = () => {
    if (DEMO_VIDEO_URL && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (!isPlaying && activeIdx >= WORKFLOW_STEPS.length - 1) {
      setActiveIdx(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback safely when fullscreen API is unavailable
    }
  };

  const current = WORKFLOW_STEPS[activeIdx];
  const CurrentIcon = current.icon;
  const progressPct = ((activeIdx + 1) / WORKFLOW_STEPS.length) * 100;

  return (
    <section id="how-it-works" className="scroll-mt-24 py-20 px-5 sm:px-8 max-w-7xl mx-auto">
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
        <Badge tone="lavender">How BUILDEX Works</Badge>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#182238]">
          From idea to reusable design system in 8 clear steps.
        </h2>
        <p className="text-sm sm:text-base text-[#657087] leading-relaxed">
          Walk through the full creation pipeline—from natural-language requirements and live design customization to AI prompt generation and Design System ZIP export.
        </p>
      </div>

      {/* Responsive Player Shell */}
      <div
        ref={containerRef}
        className={`rounded-3xl overflow-hidden border border-[#E8E7ED] bg-[#141C2E] shadow-[0_30px_70px_-28px_rgba(24,34,56,0.35)] ${
          isFullscreen ? 'flex flex-col justify-between p-4' : ''
        }`}
      >
        {DEMO_VIDEO_URL ? (
          <div className="relative aspect-video bg-black">
            <video
              ref={videoRef}
              src={DEMO_VIDEO_URL}
              className="w-full h-full object-contain"
              controls
              playsInline
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          </div>
        ) : (
          <div className="relative aspect-[16/9] min-h-[340px] sm:min-h-[420px] flex flex-col justify-between p-5 sm:p-8 lg:p-10 overflow-hidden">
            {/* Subtle animated atmospheric background */}
            <div
              className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl transition-colors duration-700"
              style={{ backgroundColor: current.preview.accent }}
            />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full opacity-20 blur-3xl bg-[#8B7CF6]" />

            {/* Top honest placeholder banner */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-medium text-white/90">
                <Info className="w-3.5 h-3.5 text-[#A8C5F5] shrink-0" />
                <span>Placeholder · Interactive Walkthrough (No recorded MP4 configured)</span>
              </div>
              <span className="text-[11px] font-semibold tracking-wider uppercase text-white/60">
                Step {current.step} of {WORKFLOW_STEPS.length}
              </span>
            </div>

            {/* Active Storyboard Frame */}
            <div className="relative z-10 my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.step}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6 space-y-3 text-white"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full bg-white/10 border border-white/15">
                    <CurrentIcon className="w-3.5 h-3.5 text-[#A8C5F5]" />
                    <span>{current.badge}</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
                    {current.step}. {current.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-lg">
                    {current.caption}
                  </p>
                </motion.div>
              </AnimatePresence>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`card-${current.step}`}
                  initial={{ opacity: 0, scale: 0.96, x: 12 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.97, x: -12 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-6"
                >
                  <div className="rounded-2xl bg-white/96 text-[#182238] p-5 sm:p-6 shadow-2xl border border-white/40 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E8E7ED] pb-3">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D85C67]/75" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D89A42]/75" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#269B73]/75" />
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: current.preview.accent }}
                      >
                        BUILDEX Studio
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="font-display text-lg font-bold text-[#182238]">
                        {current.preview.heading}
                      </div>
                      {current.preview.lines.map((line) => (
                        <div
                          key={line}
                          className="text-xs text-[#657087] font-mono-code bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3.5 py-2.5"
                        >
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Center floating play CTA when paused on initial step */}
            {!isPlaying && activeIdx === 0 && (
              <div className="relative z-10 flex justify-center -mt-2 mb-2 sm:hidden">
                <Button size="sm" onClick={togglePlay} leftIcon={<Play className="w-3.5 h-3.5" />}>
                  Play Walkthrough
                </Button>
              </div>
            )}

            {/* Player Control Bar */}
            <div className="relative z-10 space-y-3 pt-2 border-t border-white/10">
              {/* Scrubber */}
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8B7CF6] to-[#A8C5F5] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8B7CF6] hover:bg-[#7464EB] text-white text-xs font-semibold transition"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play Demo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveIdx((i) => Math.max(0, i - 1));
                    }}
                    disabled={activeIdx === 0}
                    aria-label="Previous step"
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveIdx((i) => Math.min(WORKFLOW_STEPS.length - 1, i + 1));
                    }}
                    disabled={activeIdx === WORKFLOW_STEPS.length - 1}
                    aria-label="Next step"
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-white/60 hidden sm:inline">
                    Configure <code className="text-white/85">VITE_DEMO_VIDEO_URL</code> to play a recorded MP4/WebM.
                  </span>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clickable 8-Step Storyboard Index */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {WORKFLOW_STEPS.map((s, idx) => {
          const active = idx === activeIdx;
          const Icon = s.icon;
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveIdx(idx);
              }}
              className={`text-left p-3 rounded-2xl border transition ${
                active
                  ? 'bg-[#182238] text-white border-[#182238] shadow-md -translate-y-0.5'
                  : 'bg-white text-[#657087] border-[#E8E7ED] hover:border-[#8B7CF6]/50 hover:text-[#182238]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-[10px] font-bold ${active ? 'text-[#A8C5F5]' : 'text-[#8B7CF6]'}`}>
                  0{s.step}
                </span>
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#A8C5F5]' : 'text-[#8A93A6]'}`} />
              </div>
              <div className="text-[11px] font-semibold leading-snug line-clamp-2">{s.title}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
