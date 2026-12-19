import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Copy,
  Check,
  Download,
  RefreshCw,
  Sliders,
  FlaskConical,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  Layers,
  Palette,
  Type,
  Layout,
  FolderArchive,
  FileJson,
  FileCode2,
  FileText,
  CheckCircle2
} from 'lucide-react';
import { BuildexApi } from '../../services/api';
import { SupabaseProjectService } from '../../services/supabaseProjects';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { LiveDesignPreview } from './LiveDesignPreview';
import { getDesignSystemKey, getDesignSystemMeta } from '../../../shared/design-systems';
import { generateBuildexAiPrompt, buildContrastRatio } from '../../../shared/prompt-generator';
import { buildDesignSystemFiles, listDesignSystemFileMeta, buildDesignSystemFolderName } from '../../../shared/design-system-export';
import { ensureGoogleFontsLoaded, normalizeCustomization } from '../../styles/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { BuildexProjectConfig, QualityCheckResult } from '../../types/buildex';

interface StepResultsProps {
  projectId: string | null;
  config: BuildexProjectConfig;
  qualityResult?: QualityCheckResult | null;
  requestedRoute?: string | null;
  onBackToCustomize: () => void;
  onOpenTesting: () => void;
}

function triggerDownload(blobOrUrl: Blob | string, filename: string) {
  const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof blobOrUrl !== 'string') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const StepResults: React.FC<StepResultsProps> = ({
  projectId,
  config,
  qualityResult,
  requestedRoute,
  onBackToCustomize,
  onOpenTesting
}) => {
  const { notify } = useToast();
  const spec = config.specification;
  const c = useMemo(() => normalizeCustomization(config.customization, spec), [config.customization, spec]);
  const fullConfig = useMemo<BuildexProjectConfig>(() => ({ ...config, customization: c }), [config, c]);
  const dsKey = getDesignSystemKey(c.uiDesign.style);
  const dsMeta = getDesignSystemMeta(dsKey);
  const enabledPages = c.pages.filter((p) => p.enabled);

  // Live Preview controls
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [activeRoute, setActiveRoute] = useState<string>(enabledPages[0]?.slug || '/');
  const [previewKey, setPreviewKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewUrl = projectId ? `/api/projects/${projectId}/preview` : '';

  // AI Prompt state
  const [promptVariant, setPromptVariant] = useState(0);
  const [promptText, setPromptText] = useState<string>(() => generateBuildexAiPrompt(fullConfig, { variant: 0 }));
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [regeneratingPrompt, setRegeneratingPrompt] = useState(false);

  // Design System ZIP state
  const [zipLoading, setZipLoading] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [zipStatus, setZipStatus] = useState('');
  const [zipComplete, setZipComplete] = useState<string | null>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const designFilesMeta = useMemo(
    () => listDesignSystemFileMeta(buildDesignSystemFiles(fullConfig)),
    [fullConfig]
  );

  // Ensure configured Google Fonts load so Typography Preview specimen renders truthfully
  useEffect(() => {
    const tp = c.typography;
    ensureGoogleFontsLoaded([
      tp.headingFont,
      tp.subheadingFont,
      tp.bodyFont,
      tp.navFont,
      tp.buttonFont,
      tp.labelFont,
      tp.captionFont
    ]);
  }, [c.typography]);

  useEffect(() => {
    setPromptText(generateBuildexAiPrompt(fullConfig, { variant: promptVariant }));
  }, [fullConfig]);

  useEffect(() => {
    if (requestedRoute) {
      setActiveRoute(requestedRoute);
      iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug: requestedRoute }, '*');
    }
  }, [requestedRoute]);

  const navigatePreviewRoute = (slug: string) => {
    setActiveRoute(slug);
    iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug }, '*');
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      notify('AI prompt copied to clipboard.', 'success');
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      notify('Could not access clipboard. Please select and copy manually.', 'error');
    }
  };

  const handleDownloadPrompt = () => {
    const slug = buildDesignSystemFolderName(spec.websiteName).replace(/-design-system$/, '');
    const blob = new Blob([promptText], { type: 'text/markdown;charset=utf-8' });
    triggerDownload(blob, `${slug}-ai-prompt.md`);
    notify('AI prompt downloaded (.md).', 'success');
  };

  const handleRegeneratePrompt = async () => {
    const nextVariant = promptVariant + 1;
    setRegeneratingPrompt(true);
    try {
      let nextPrompt = generateBuildexAiPrompt(fullConfig, { variant: nextVariant });
      if (projectId && !isSupabaseConfigured) {
        const res = await BuildexApi.generateAiPrompt(projectId, { config: fullConfig, variant: nextVariant });
        nextPrompt = res.prompt;
      }
      setPromptText(nextPrompt);
      if (projectId && isSupabaseConfigured) {
        SupabaseProjectService.saveGeneratedPrompt(projectId, nextPrompt).catch(() => {});
      }
      setPromptVariant(nextVariant);
      notify('Personalized AI prompt regenerated.', 'success');
    } catch {
      // Fall back to deterministic shared engine cleanly if offline
      setPromptText(generateBuildexAiPrompt(fullConfig, { variant: nextVariant }));
      setPromptVariant(nextVariant);
      notify('AI prompt regenerated.', 'success');
    } finally {
      setRegeneratingPrompt(false);
    }
  };

  const handleDownloadDesignZip = async () => {
    if (!projectId) return;
    setZipLoading(true);
    setZipComplete(null);
    setZipProgress(10);
    setZipStatus('Preparing reusable design system files...');
    try {
      const res = await BuildexApi.downloadDesignSystemZip(projectId, {
        onProgress: (pct, detail) => {
          setZipProgress(pct);
          setZipStatus(detail);
        }
      });
      triggerDownload(res.blobUrl, res.filename);
      setZipComplete(`${res.filename} (${res.fileCount} design-system files · ${Math.max(1, Math.round(res.byteLength / 1024))} KB)`);
      if (isSupabaseConfigured && projectId) {
        SupabaseProjectService.recordDesignSystemExport(projectId, res.filename, {
          fileCount: res.fileCount,
          byteLength: res.byteLength
        }).catch(() => {});
      }
      notify('Design System ZIP downloaded!', 'success');
    } catch (err: any) {
      notify(err.message || 'Design System ZIP export failed.', 'error');
      setZipStatus('');
    } finally {
      setZipLoading(false);
    }
  };

  const colourSwatches = [
    { label: 'Primary', hex: c.colours.primary },
    { label: 'Secondary', hex: c.colours.secondary },
    { label: 'Accent', hex: c.colours.accent },
    { label: 'Background', hex: c.colours.background },
    { label: 'Surface', hex: c.colours.surface },
    { label: 'Card BG', hex: c.colours.cardBg },
    { label: 'Heading', hex: c.colours.headingText },
    { label: 'Body', hex: c.colours.bodyText },
    { label: 'Button BG', hex: c.colours.buttonBg },
    { label: 'Button Ink', hex: c.colours.buttonText },
    { label: 'Border', hex: c.colours.border },
    { label: 'Footer BG', hex: c.colours.footerBg || c.colours.surface }
  ];

  const activeEffects: string[] = [];
  if (c.animations.intensity !== 'None') {
    if (c.animations.pageTransitions) activeEffects.push('Page Transitions');
    if (c.animations.scrollReveals) activeEffects.push('Scroll Reveals');
    if (c.animations.hoverAnimations) activeEffects.push('Hover Transitions');
    if (c.animations.floatingElements) activeEffects.push('Floating Motion');
    if (c.animations.backgroundMotion) activeEffects.push('Ambient Background');
    if (c.animations.parallax) activeEffects.push('Parallax');
    if (c.animations.threeDEffects) activeEffects.push('3D Tilt');
    if (c.animations.gradientAnimation) activeEffects.push('Gradient Shift');
    if (c.animations.fadeEffects) activeEffects.push('Fade Effects');
    if (c.animations.slideEffects) activeEffects.push('Slide Effects');
  }

  const contrastScore = buildContrastRatio(c.colours.bodyText, c.colours.background);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto w-full space-y-6"
    >
      {/* Hero Final Results Header */}
      <Card padding="lg" className="relative overflow-hidden bg-gradient-to-br from-white via-[#F9F8FF] to-[#F4F7FD] border-[#E8E7ED]">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#8B7CF6]/14 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success">
                <CheckCircle2 className="w-3 h-3" /> Design Ready
              </Badge>
              <Badge tone="lavender">{dsMeta.name}</Badge>
              <Badge tone="copper">{spec.category}</Badge>
              {qualityResult && (
                <Badge tone="neutral">Quality Score: {qualityResult.score}/100</Badge>
              )}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#182238]">
              {spec.websiteName} Design System &amp; AI Prompt
            </h2>
            <p className="text-xs sm:text-sm text-[#657087] max-w-2xl leading-relaxed">
              Your interactive website design is complete. Inspect the live responsive preview, copy your personalized AI implementation prompt, or download the reusable 12-file Design System ZIP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="outline" size="sm" onClick={onBackToCustomize} leftIcon={<Sliders className="w-3.5 h-3.5" />}>
              Edit Design
            </Button>
            <Button variant="secondary" size="sm" onClick={onOpenTesting} leftIcon={<FlaskConical className="w-3.5 h-3.5" />}>
              Test Preview
            </Button>
            <Button
              size="lg"
              variant="accent"
              loading={zipLoading}
              onClick={handleDownloadDesignZip}
              leftIcon={<FolderArchive className="w-4 h-4" />}
            >
              Download Design System ZIP
            </Button>
          </div>
        </div>

        {/* Live download progress bar */}
        {(zipLoading || zipComplete) && (
          <div className="relative z-10 mt-4 pt-4 border-t border-[#E8E7ED]/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className={zipComplete ? 'text-[#269B73]' : 'text-[#5B4BC4]'}>
                {zipComplete ? `Downloaded: ${zipComplete}` : zipStatus}
              </span>
              <span className="text-[#182238]">{zipProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#F1EFFA] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${zipComplete ? 'bg-[#269B73]' : 'bg-[#8B7CF6]'}`}
                style={{ width: `${zipProgress}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Interactive Website Design Preview */}
      {projectId && (
        <Card padding="none" className="overflow-hidden shadow-[0_18px_46px_-22px_rgba(24,34,56,0.16)]">
          <div className="px-4 py-3 border-b border-[#E8E7ED] bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge tone="lavender">Live Website Design Preview</Badge>
              <span className="text-xs font-semibold text-[#182238]">
                {dsMeta.name} · {enabledPages.length} Pages
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-[#E8E7ED]">
                {[
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' }
                ].map((vp) => {
                  const Icon = vp.icon;
                  const active = viewport === vp.id;
                  return (
                    <button
                      key={vp.id}
                      type="button"
                      onClick={() => setViewport(vp.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition ${
                        active ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{vp.label}</span>
                    </button>
                  );
                })}
              </div>

              <Button size="xs" variant="outline" onClick={() => setPreviewKey((k) => k + 1)} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Reload
              </Button>
              {!isSupabaseConfigured && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E8E7ED] bg-white text-[11px] font-semibold text-[#182238] hover:border-[#8B7CF6] transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#8B7CF6]" />
                  <span>Full Tab</span>
                </a>
              )}
            </div>
          </div>

          {isSupabaseConfigured ? (
            <div className="p-3 bg-[#F1EFFA]/35">
              <LiveDesignPreview key={previewKey} spec={spec} customization={c} />
            </div>
          ) : (
            <>
              {enabledPages.length > 0 && (
                <div className="px-4 py-2.5 border-b border-[#E8E7ED] bg-white flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#657087] flex items-center gap-1 mr-1">
                    <Layers className="w-3.5 h-3.5 text-[#8B7CF6]" />
                    Page Explorer:
                  </span>
                  {enabledPages.map((pg) => (
                    <button
                      key={pg.slug}
                      type="button"
                      onClick={() => navigatePreviewRoute(pg.slug)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        activeRoute === pg.slug
                          ? 'bg-[#182238] text-white border-[#182238]'
                          : 'bg-[#F8F7F4] text-[#182238] border-[#E8E7ED] hover:border-[#8B7CF6]'
                      }`}
                    >
                      {pg.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 bg-[#F1EFFA]/45 flex justify-center overflow-auto">
                <div
                  className="bg-white border border-[#E8E7ED] rounded-2xl overflow-hidden shadow-md transition-all duration-200"
                  style={{
                    width: viewport === 'desktop' ? '100%' : viewport === 'tablet' ? 768 : 390,
                    height: 540,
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
            </>
          )}
        </Card>
      )}

      {/* Design System Summary Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Colour Palette Preview */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#182238] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#8B7CF6]" />
              <span>Colour Palette — {c.colours.paletteName}</span>
            </h3>
            {contrastScore && (
              <Badge tone={contrastScore >= 4.5 ? 'success' : 'warning'}>
                Body Contrast {contrastScore}:1
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {colourSwatches.map((sw) => (
              <button
                key={sw.label}
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(sw.hex).catch(() => {});
                  setCopiedHex(sw.label);
                  setTimeout(() => setCopiedHex(null), 1500);
                }}
                title={`Copy ${sw.hex}`}
                className="p-2 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] hover:border-[#8B7CF6] transition text-left space-y-1.5"
              >
                <div className="h-9 w-full rounded-lg border border-black/10" style={{ backgroundColor: sw.hex }} />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-[#182238] truncate">{sw.label}</span>
                  <span className="text-[9px] font-mono-code text-[#657087]">
                    {copiedHex === sw.label ? 'Copied' : sw.hex}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {/* Typography Preview */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#182238] flex items-center gap-2">
              <Type className="w-4 h-4 text-[#8B7CF6]" />
              <span>Typography Preview</span>
            </h3>
            <Badge tone="neutral">{c.typography.headingFont} + {c.typography.bodyFont}</Badge>
          </div>
          <div
            className="p-4 rounded-2xl border border-[#E8E7ED] space-y-2"
            style={{ backgroundColor: c.colours.background }}
          >
            <div
              style={{
                fontFamily: `'${c.typography.headingFont}', sans-serif`,
                fontSize: `${Math.min(30, Math.max(20, c.typography.headingSize * 0.6))}px`,
                fontWeight: c.typography.headingWeight,
                letterSpacing: `${c.typography.letterSpacing}em`,
                textTransform: c.typography.textTransform,
                color: c.colours.headingText,
                lineHeight: 1.15
              }}
            >
              {spec.websiteName}
            </div>
            <div
              className="text-xs font-semibold"
              style={{ fontFamily: `'${c.typography.subheadingFont}', sans-serif`, color: c.colours.accent }}
            >
              Subheading · {c.typography.subheadingFont}
            </div>
            <p
              style={{
                fontFamily: `'${c.typography.bodyFont}', sans-serif`,
                fontSize: `${c.typography.bodySize}px`,
                fontWeight: c.typography.bodyWeight,
                lineHeight: c.typography.lineHeight,
                color: c.colours.bodyText
              }}
            >
              Body copy set in {c.typography.bodyFont} at {c.typography.bodySize}px / {c.typography.lineHeight} line height.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#657087]">
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E8E7ED]">Nav: {c.typography.navFont}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E8E7ED]">Button: {c.typography.buttonFont}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E8E7ED]">Label: {c.typography.labelFont}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E8E7ED]">Caption: {c.typography.captionFont}</span>
            </div>
          </div>
        </Card>

        {/* Design System & Layout Summary */}
        <Card className="space-y-3">
          <h3 className="text-sm font-bold text-[#182238] flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#8B7CF6]" />
            <span>Design Summary — {dsMeta.name}</span>
          </h3>
          <p className="text-xs text-[#657087] leading-relaxed">{dsMeta.tagline}</p>
          <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
            {[
              ['Header', c.uiDesign.headerStyle],
              ['Navigation', c.uiDesign.navigationStyle],
              ['Hero Layout', c.uiDesign.heroLayout],
              ['Grid', c.uiDesign.gridStructure],
              ['Buttons', c.uiDesign.buttonStyle],
              ['Cards', c.uiDesign.cardStyle],
              ['Spacing', c.uiDesign.spacing],
              ['Radius / Shadow', `${c.uiDesign.borderRadius} · ${c.uiDesign.shadowIntensity}`]
            ].map(([label, val]) => (
              <div key={label} className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A93A6]">{label}</div>
                <div className="text-xs font-semibold text-[#182238] mt-0.5">{val}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Animation & Motion Summary */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#182238] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8B7CF6]" />
              <span>Animation Summary</span>
            </h3>
            <Badge tone={c.animations.intensity === 'None' ? 'neutral' : 'lavender'}>
              {c.animations.intensity}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A93A6]">Duration</div>
              <div className="font-semibold text-[#182238] mt-0.5">
                {c.animations.intensity === 'None' ? '0ms' : `${c.animations.durationMs ?? 420}ms`}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A93A6]">Direction</div>
              <div className="font-semibold text-[#182238] capitalize mt-0.5">{c.animations.direction || 'up'}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A93A6]">Delay</div>
              <div className="font-semibold text-[#182238] mt-0.5">{c.animations.delayMs ?? 0}ms</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {activeEffects.length > 0 ? (
              activeEffects.map((eff) => (
                <Badge key={eff} tone="neutral">{eff}</Badge>
              ))
            ) : (
              <span className="text-xs text-[#657087]">Animations disabled (static accessible mode).</span>
            )}
          </div>
          <p className="text-[11px] text-[#657087]">
            Easing: <code className="text-[#182238]">{c.animations.easing || 'cubic-bezier(0.16, 1, 0.3, 1)'}</code> · Reduced-motion fallback enabled.
          </p>
        </Card>
      </div>

      {/* Personalized AI Prompt Generator Panel */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <Badge tone="lavender" className="mb-1.5">Step 14 · Personalized AI Prompt</Badge>
            <h3 className="font-display text-2xl font-bold text-[#182238]">Generated AI Prompt</h3>
            <p className="text-xs text-[#657087] mt-0.5">
              Ready to paste into any AI coding assistant — contains your exact idea, pages, features, typography, palette, design system, layout, UX, motion, tokens, and accessibility rules.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={regeneratingPrompt}
              onClick={handleRegeneratePrompt}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Regenerate Prompt
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleDownloadPrompt}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download Prompt
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleCopyPrompt}
              leftIcon={copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copiedPrompt ? 'Copied!' : 'Copy Prompt'}
            </Button>
          </div>
        </div>

        <pre className="p-4 sm:p-5 rounded-2xl bg-[#141C2E] text-slate-100 text-[11px] sm:text-xs font-mono-code leading-relaxed max-h-[420px] overflow-auto whitespace-pre-wrap border border-[#26314D]">
          {promptText}
        </pre>
      </Card>

      {/* Design System ZIP Contents Card */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Badge tone="copper" className="mb-1.5">Step 15 · Reusable Design System Only</Badge>
            <h3 className="font-display text-2xl font-bold text-[#182238]">
              Download Design System ZIP ({designFilesMeta.length} Files)
            </h3>
            <p className="text-xs text-[#657087] mt-0.5">
              Exports reusable design tokens, JSON specs, CSS rules, and documentation only — no full website source code.
            </p>
          </div>
          <Button
            size="lg"
            variant="accent"
            loading={zipLoading}
            onClick={handleDownloadDesignZip}
            leftIcon={<FolderArchive className="w-4 h-4" />}
          >
            Download Design System ZIP
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {designFilesMeta.map((f) => {
            const Icon = f.filename.endsWith('.json')
              ? FileJson
              : f.filename.endsWith('.css')
              ? FileCode2
              : FileText;
            return (
              <div
                key={f.filename}
                className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-start gap-2.5"
              >
                <Icon className="w-4 h-4 text-[#8B7CF6] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#182238] flex items-center justify-between gap-2">
                    <span className="font-mono-code truncate">{f.filename}</span>
                    <span className="text-[10px] font-medium text-[#8A93A6] shrink-0">
                      {Math.max(1, Math.round(f.sizeBytes / 1024))} KB
                    </span>
                  </div>
                  <p className="text-[11px] text-[#657087] leading-snug mt-0.5">{f.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </motion.div>
  );
};
