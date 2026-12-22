import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  FolderKanban,
  Wand2,
  Upload,
  Globe,
  Code2,
  Play,
  Layers,
  Palette,
  Layout,
  Clock
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState, PageTransition, StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import type { AppRoute } from '../components/layout/AppShell';
import type { Project } from '../types/buildex';

interface HomePageProps {
  onNavigate: (
    route: AppRoute,
    opts?: { creatorMode?: 'describe' | 'import' | 'analyze'; editProjectId?: string | null }
  ) => void;
}

const SHOWCASE_PANELS = [
  {
    id: 'describe',
    label: '1. Idea & Intent',
    icon: Sparkles,
    title: 'Requirement Understanding',
    subtitle: 'Natural language, screenshots, URLs, or ZIP archives become an editable spec.',
    previewLines: ['Category: SaaS Platform', 'Pages: Home, Pricing, Dashboard, Login', 'Auth: Email/Password Sessions']
  },
  {
    id: 'design',
    label: '2. Design System',
    icon: Palette,
    title: 'Design Intelligence',
    subtitle: 'Customize 7 layers: typography, WCAG-checked palettes, layout, UX & motion.',
    previewLines: ['Heading: Plus Jakarta Sans (700)', 'Palette: Warm Ivory & Soft Lavender', 'Motion: Moderate Scroll & Hover']
  },
  {
    id: 'code',
    label: '3. Prompt & Tokens',
    icon: Code2,
    title: 'AI Prompt & Design System ZIP',
    subtitle: 'Generate a detailed AI coding prompt and export 12 reusable design-system JSON, CSS & docs files.',
    previewLines: ['design-tokens.json · colors.json · typography.json', 'design-system.css · animations.json · layout-config.json', 'Personalized AI Prompt (Copy / Download / Regenerate)']
  }
];

function getProjectVisualColors(project: Project): { bg: string; primary: string; accent: string } {
  try {
    const cfg = JSON.parse(project.config_json || '{}');
    const col = cfg?.customization?.colours;
    if (col?.primary) {
      return { bg: col.background || '#F8F7F4', primary: col.primary, accent: col.accent || '#8B7CF6' };
    }
  } catch {
    // fallback
  }
  return { bg: '#F8F7F4', primary: '#182238', accent: '#8B7CF6' };
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { projects, activeProject, selectProject } = useProject();
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setShowcaseIdx(prev => (prev + 1) % SHOWCASE_PANELS.length);
    }, 4200);
    return () => clearInterval(id);
  }, []);

  const generatedCount = projects.filter(p => p.status === 'generated' || p.status === 'active').length;
  const analyzedCount = projects.filter(p => p.status === 'analyzed' || p.status === 'configured' || p.status === 'generated').length;
  const recentProjects = projects.slice(0, 6);

  const openProjectInCreator = async (projectId: string) => {
    await selectProject(projectId);
    onNavigate('creator', { editProjectId: projectId });
  };

  return (
    <PageTransition className="p-5 sm:p-8 lg:p-10 max-w-7xl mx-auto w-full space-y-10">
      {/* Split-Screen Product Hero */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-center">
        <div className="xl:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F1EFFA] border border-[#8B7CF6]/25 text-xs font-semibold text-[#5B4BC4]">
            <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
            <span>Imagine It. Build It. Launch It.</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#182238] leading-[1.1]">
            Turn Your Ideas Into Real Websites.
          </h1>

          <p className="text-sm sm:text-base text-[#657087] max-w-xl leading-relaxed">
            Describe your vision, customize every detail, and let AI build a complete website or application that you can
            edit, preview, and launch.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              variant="primary"
              onClick={() => onNavigate('creator', { creatorMode: 'describe' })}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Create a Website
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => onNavigate('projects')}
              leftIcon={<FolderKanban className="w-4 h-4 text-[#8B7CF6]" />}
            >
              Explore My Projects
            </Button>
          </div>
        </div>

        {/* Layered Interactive Product Showcase */}
        <div className="xl:col-span-5">
          <div className="relative rounded-3xl p-5 sm:p-6 bg-white border border-[#E8E7ED] shadow-[0_24px_56px_-22px_rgba(24,34,56,0.14)] overflow-hidden">
            <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#8B7CF6]/12 blur-2xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-[#A8C5F5]/25 blur-2xl pointer-events-none" />

            <div className="relative z-10 space-y-4">
              {/* Showcase Step Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {SHOWCASE_PANELS.map((panel, idx) => {
                  const Icon = panel.icon;
                  const active = idx === showcaseIdx;
                  return (
                    <button
                      key={panel.id}
                      type="button"
                      onClick={() => setShowcaseIdx(idx)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                        active
                          ? 'bg-[#182238] text-white shadow-xs'
                          : 'bg-[#F8F7F4] text-[#657087] hover:text-[#182238]'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{panel.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={SHOWCASE_PANELS[showcaseIdx].id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-2xl bg-[#182238] text-white p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A8C5F5]">
                      {SHOWCASE_PANELS[showcaseIdx].title}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#269B73]" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {SHOWCASE_PANELS[showcaseIdx].subtitle}
                  </p>
                  <div className="space-y-1.5 font-mono-code text-[11px]">
                    {SHOWCASE_PANELS[showcaseIdx].previewLines.map(line => (
                      <div key={line} className="px-3 py-2 rounded-xl bg-white/8 border border-white/10 text-slate-100">
                        {line}
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between text-[11px] text-[#657087] pt-1">
                <span>Workflow: Idea → Customize → Generate → AI Prompt &amp; Design ZIP</span>
                <span className="text-[#B78A68] font-semibold">Launch Ready</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions Bento Bar */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#657087]">Quick Actions</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[
            {
              title: 'Start New Website',
              desc: 'Describe an idea & build',
              icon: Wand2,
              accent: 'bg-[#F1EFFA] text-[#6857DF]',
              onClick: () => onNavigate('creator', { creatorMode: 'describe' })
            },
            {
              title: 'Continue Project',
              desc: activeProject ? activeProject.name : 'Select latest workspace',
              icon: Play,
              accent: 'bg-[#EBF8F3] text-[#269B73]',
              onClick: () => (activeProject ? onNavigate('creator', { editProjectId: activeProject.id }) : onNavigate('projects'))
            },
            {
              title: 'Import Project',
              desc: 'ZIP archive or GitHub repo',
              icon: Upload,
              accent: 'bg-[#EDF4FE] text-[#2F66B5]',
              onClick: () => onNavigate('creator', { creatorMode: 'import' })
            },
            {
              title: 'Analyze Website',
              desc: 'Inspect & recreate a URL',
              icon: Globe,
              accent: 'bg-[#F9F2EC] text-[#B78A68]',
              onClick: () => onNavigate('creator', { creatorMode: 'analyze' })
            },
            {
              title: 'My Projects',
              desc: 'Preview, AI prompt & token ZIPs',
              icon: FolderKanban,
              accent: 'bg-[#182238] text-white',
              onClick: () => onNavigate('projects')
            }
          ].map(action => {
            const Icon = action.icon;
            return (
              <Card
                key={action.title}
                interactive
                padding="sm"
                onClick={action.onClick}
                className="cursor-pointer flex items-start gap-3"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#182238] truncate">{action.title}</div>
                  <div className="text-[11px] text-[#657087] truncate mt-0.5">{action.desc}</div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Real Workspace Metrics (Computed strictly from user database) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm" variant="surface">
          <div className="text-[11px] font-semibold text-[#657087]">Your Projects</div>
          <div className="text-2xl font-bold text-[#182238] mt-1">{projects.length}</div>
        </Card>
        <Card padding="sm" variant="surface">
          <div className="text-[11px] font-semibold text-[#657087]">Generated Applications</div>
          <div className="text-2xl font-bold text-[#182238] mt-1">{generatedCount}</div>
        </Card>
        <Card padding="sm" variant="surface">
          <div className="text-[11px] font-semibold text-[#657087]">Specs &amp; Analyses</div>
          <div className="text-2xl font-bold text-[#182238] mt-1">{analyzedCount}</div>
        </Card>
        <Card padding="sm" variant="lavender">
          <div className="text-[11px] font-semibold text-[#5B4BC4]">Active Workspace</div>
          <div className="text-sm font-bold text-[#182238] mt-2 truncate">
            {activeProject ? activeProject.name : 'No project selected'}
          </div>
        </Card>
      </section>

      {/* Recent Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#182238]">Recent Projects</h2>
            <p className="text-xs text-[#657087] mt-0.5">Pick up where you left off in Website Creator.</p>
          </div>
          {projects.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => onNavigate('projects')} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              View All
            </Button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <EmptyState
            icon={<Layout className="w-7 h-7" />}
            title="Your BUILDEX studio is ready"
            description="You have no projects yet. Describe your website idea, upload screenshots, or inspect an existing website to generate your first application."
            actions={
              <>
                <Button onClick={() => onNavigate('creator', { creatorMode: 'describe' })} leftIcon={<Wand2 className="w-4 h-4" />}>
                  Create Your First Website
                </Button>
                <Button variant="secondary" onClick={() => onNavigate('creator', { creatorMode: 'analyze' })}>
                  Analyze a Reference URL
                </Button>
              </>
            }
          />
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentProjects.map(project => {
              const vis = getProjectVisualColors(project);
              return (
                <StaggerItem key={project.id}>
                  <Card interactive padding="none" className="overflow-hidden flex flex-col h-full">
                    {/* Miniature Rendered Preview Thumbnail */}
                    <div
                      className="h-32 p-4 border-b border-[#E8E7ED] flex flex-col justify-between relative overflow-hidden"
                      style={{ backgroundColor: vis.bg }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: vis.primary }} />
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: vis.accent }} />
                        </div>
                        <Badge tone={project.status === 'generated' ? 'success' : 'lavender'}>
                          {project.status}
                        </Badge>
                      </div>

                      <div className="rounded-xl bg-white/90 border border-black/5 p-2.5 shadow-2xs">
                        <div className="h-2 w-1/3 rounded-full mb-1.5" style={{ backgroundColor: vis.primary }} />
                        <div className="h-1.5 w-2/3 rounded-full bg-slate-200" />
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B78A68]">
                            {project.category || 'Custom'}
                          </span>
                          <span className="text-[11px] text-[#8A93A6] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(project.updated_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#182238] truncate">{project.name}</h3>
                        <p className="text-xs text-[#657087] line-clamp-2 mt-1">{project.description || 'Workspace project'}</p>
                      </div>

                      <div className="flex items-center gap-2 pt-3 border-t border-[#E8E7ED]">
                        <Button
                          size="sm"
                          variant="primary"
                          className="flex-1"
                          onClick={() => openProjectInCreator(project.id)}
                          leftIcon={<Wand2 className="w-3.5 h-3.5" />}
                        >
                          Continue Editing
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await selectProject(project.id);
                            onNavigate('creator', { editProjectId: project.id });
                          }}
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </section>
    </PageTransition>
  );
};
