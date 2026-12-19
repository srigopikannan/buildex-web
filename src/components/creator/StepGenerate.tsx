import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Clock,
  Download,
  FileArchive,
  Rocket,
  FolderGit2,
  FileCode2,
  Sliders,
  FlaskConical,
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  ExternalLink,
  Layers
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { ExportModalTab } from '../workspace/ExportDeployModal';
import type { QualityCheckResult, WebsitePageItem } from '../../types/buildex';

interface StageItem {
  id: string;
  capability: string;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  detail: string;
}

interface StepGenerateProps {
  projectId: string | null;
  projectName: string;
  progress: number;
  status: 'running' | 'completed' | 'failed';
  stages: StageItem[];
  pages: WebsitePageItem[];
  requestedRoute?: string | null;
  errorMessage?: string | null;
  qualityResult?: QualityCheckResult | null;
  generatedFileCount?: number;
  onBackToCustomize: () => void;
  onOpenTesting: () => void;
  onOpenExport: (tab: ExportModalTab, autoStartZip?: boolean) => void;
  onRetry: () => void;
}

export const StepGenerate: React.FC<StepGenerateProps> = ({
  projectId,
  projectName,
  progress,
  status,
  stages,
  pages,
  requestedRoute,
  errorMessage,
  qualityResult,
  generatedFileCount,
  onBackToCustomize,
  onOpenTesting,
  onOpenExport,
  onRetry
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [activeRoute, setActiveRoute] = useState<string>(pages[0]?.slug || '/');
  const [previewKey, setPreviewKey] = useState(0);
  const [pageStatuses, setPageStatuses] = useState<Record<string, 'passed' | 'failed'>>({});
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const enabledPages = pages.filter((p) => p.enabled);
  const previewUrl = projectId ? `/api/projects/${projectId}/preview` : '';

  const navigatePreviewRoute = (slug: string) => {
    setActiveRoute(slug);
    iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug }, '*');
  };

  React.useEffect(() => {
    if (requestedRoute) navigatePreviewRoute(requestedRoute);
  }, [requestedRoute]);

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Badge tone={status === 'completed' ? 'success' : status === 'failed' ? 'error' : 'lavender'} className="mb-2">
              <Sparkles className="w-3 h-3" />
              Main AI Orchestrator
            </Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
              {status === 'completed'
                ? `${projectName} Is Ready`
                : status === 'failed'
                ? 'Generation Paused on Error'
                : `Generating ${projectName}...`}
            </h2>
            <p className="text-xs sm:text-sm text-[#657087] mt-1">
              {status === 'completed'
                ? `${generatedFileCount || 0} files generated and verified with a ${qualityResult?.score || 100}/100 quality & SEO score.`
                : 'Coordinating Design Intelligence, Architecture Planner, Code Generation Engine, SEO, and Quality Verification.'}
            </p>
          </div>

          {status === 'completed' && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="md"
                variant="outline"
                onClick={onBackToCustomize}
                leftIcon={<Sliders className="w-4 h-4" />}
              >
                Customize &amp; Edit
              </Button>
              <Button
                size="md"
                variant="secondary"
                onClick={onOpenTesting}
                leftIcon={<FlaskConical className="w-4 h-4" />}
              >
                Test Website
              </Button>
              <Button
                size="lg"
                variant="accent"
                onClick={() => onOpenExport('export', true)}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Download Complete Project
              </Button>
            </div>
          )}
          {status === 'failed' && (
            <Button variant="copper" onClick={onRetry}>
              Retry Generation
            </Button>
          )}
        </div>

        {/* Workspace Export Actions Bar when Complete */}
        {status === 'completed' && (
          <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[#182238]">Standalone VS Code Export &amp; Launch</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('export', false)}
                leftIcon={<FileCode2 className="w-3.5 h-3.5" />}
              >
                Download Source Code
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('export', true)}
                leftIcon={<FileArchive className="w-3.5 h-3.5" />}
              >
                Export as ZIP
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('deploy', false)}
                leftIcon={<Rocket className="w-3.5 h-3.5" />}
              >
                Open Deployment Guide
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('github', false)}
                leftIcon={<FolderGit2 className="w-3.5 h-3.5" />}
              >
                Connect GitHub
              </Button>
            </div>
          </div>
        )}

        {/* Real Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-[#182238]">Orchestrator Progress</span>
            <span className="text-[#5B4BC4]">{progress}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#F1EFFA] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                status === 'failed' ? 'bg-[#D85C67]' : status === 'completed' ? 'bg-[#269B73]' : 'bg-[#8B7CF6]'
              }`}
              style={{ width: `${Math.max(4, progress)}%` }}
            />
          </div>
        </div>

        {qualityResult?.requirementCoverage && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
              qualityResult.requirementCoverage.passed
                ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
                : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Requirement Verification: {qualityResult.requirementCoverage.summary}</div>
              {qualityResult.requirementCoverage.missingPages.length > 0 && (
                <div>Missing pages: {qualityResult.requirementCoverage.missingPages.join(', ')}</div>
              )}
              {qualityResult.requirementCoverage.unrelatedLeakage.map((u, idx) => (
                <div key={idx}>{u}</div>
              ))}
            </div>
          </div>
        )}

        {Array.isArray(qualityResult?.validationStages) && qualityResult.validationStages.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-2">
            <div className="text-xs font-bold text-[#182238]">
              7-Stage Universal Routing, SEO &amp; Quality Gate
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
              {qualityResult.validationStages.map((vs) => (
                <div key={vs.stage} className="p-2 rounded-xl bg-white border border-[#E8E7ED] flex items-start justify-between gap-2 text-[11px]">
                  <div>
                    <div className="font-semibold text-[#182238]">Stage {vs.stage}: {vs.name}</div>
                    <div className="text-[#657087]">{vs.detail}</div>
                  </div>
                  <Badge tone={vs.status === 'passed' ? 'success' : vs.status === 'recovered' ? 'warning' : 'error'}>
                    {vs.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Coordinated Pipeline Stages (collapse into compact strip once complete) */}
        <div className={`grid gap-2.5 pt-1 ${status === 'completed' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5' : 'grid-cols-1'}`}>
          {stages.map((st, idx) => (
            <div
              key={st.id}
              className={`p-3.5 rounded-2xl border flex items-start justify-between gap-2.5 transition ${
                st.status === 'running'
                  ? 'bg-[#F1EFFA]/80 border-[#8B7CF6]'
                  : st.status === 'failed'
                  ? 'bg-[#FCEEEF]/60 border-[#F7C6CB]'
                  : 'bg-[#F8F7F4] border-[#E8E7ED]'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {st.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-[#269B73]" />}
                  {st.status === 'running' && <Loader2 className="w-4 h-4 text-[#8B7CF6] animate-spin" />}
                  {st.status === 'failed' && <AlertCircle className="w-4 h-4 text-[#D85C67]" />}
                  {st.status === 'pending' && <Clock className="w-4 h-4 text-[#8A93A6]" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#182238] truncate">
                    {idx + 1}. {st.title}
                  </div>
                  <div className="text-[11px] text-[#5B4BC4] font-semibold mt-0.5">{st.capability}</div>
                  {status !== 'completed' && st.detail && <div className="text-xs text-[#657087] mt-1">{st.detail}</div>}
                </div>
              </div>
              {status !== 'completed' && (
                <Badge
                  tone={
                    st.status === 'completed'
                      ? 'success'
                      : st.status === 'running'
                      ? 'lavender'
                      : st.status === 'failed'
                      ? 'error'
                      : 'neutral'
                  }
                >
                  {st.status}
                </Badge>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Integrated Interactive Live Preview & Page Explorer when Generated */}
      {status === 'completed' && projectId && (
        <Card padding="none" className="overflow-hidden border-[#E8E7ED] shadow-[0_16px_42px_-20px_rgba(24,34,56,0.16)]">
          {/* Preview Toolbar */}
          <div className="px-4 py-3 border-b border-[#E8E7ED] bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge tone="copper">Live Generated Website</Badge>
              <span className="text-xs font-semibold text-[#182238]">{enabledPages.length} Pages Active</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-[#E8E7ED]">
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' }
                ].map((vp) => {
                  const Icon = vp.icon;
                  const isSel = viewport === vp.id;
                  return (
                    <button
                      key={vp.id}
                      type="button"
                      onClick={() => setViewport(vp.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition ${
                        isSel ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{vp.label}</span>
                    </button>
                  );
                })}
              </div>

              <Button
                size="xs"
                variant="outline"
                onClick={() => setPreviewKey((k) => k + 1)}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Reload
              </Button>

              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E8E7ED] bg-white text-[11px] font-semibold text-[#182238] hover:border-[#8B7CF6] transition"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#8B7CF6]" />
                <span>Open Full Tab</span>
              </a>
            </div>
          </div>

          {/* Page Explorer Route Strip */}
          {enabledPages.length > 0 && (
            <div className="px-4 py-2.5 border-b border-[#E8E7ED] bg-white flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#657087] flex items-center gap-1 mr-1">
                <Layers className="w-3.5 h-3.5 text-[#8B7CF6]" />
                Page Explorer:
              </span>
              {enabledPages.map((pg) => {
                const isCurr = activeRoute === pg.slug;
                const st = pageStatuses[pg.slug];
                return (
                  <button
                    key={pg.slug}
                    type="button"
                    onClick={() => navigatePreviewRoute(pg.slug)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition flex items-center gap-1.5 ${
                      isCurr
                        ? 'bg-[#182238] text-white border-[#182238]'
                        : 'bg-[#F8F7F4] text-[#182238] border-[#E8E7ED] hover:border-[#8B7CF6]'
                    }`}
                  >
                    <span>{pg.name}</span>
                    {st === 'passed' && <span className="w-1.5 h-1.5 rounded-full bg-[#269B73]" />}
                    {st === 'failed' && <span className="w-1.5 h-1.5 rounded-full bg-[#D85C67]" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Responsive Iframe Container */}
          <div className="p-4 bg-[#F1EFFA]/45 flex justify-center overflow-auto">
            <div
              className="bg-white border border-[#E8E7ED] rounded-2xl overflow-hidden shadow-md transition-all duration-200"
              style={{
                width: viewport === 'desktop' ? '100%' : viewport === 'tablet' ? 768 : 390,
                height: 620,
                maxWidth: '100%'
              }}
            >
              <iframe
                key={previewKey}
                ref={iframeRef}
                src={previewUrl}
                title="Live Application Preview"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
