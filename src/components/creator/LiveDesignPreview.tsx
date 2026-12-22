import React, { useEffect, useRef, useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  Maximize2,
  Minimize2,
  Play,
  ZoomIn,
  Columns2,
  MousePointer2,
  Layers
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { BuildexCustomization, ProjectSpecification, WebsitePagePlan } from '../../types/buildex';

interface LiveDesignPreviewProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  pagePlan?: WebsitePagePlan;
  baselineCustomization?: BuildexCustomization | null;
  externalReplayTick?: number;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
  inspectMode?: boolean;
  onToggleInspectMode?: () => void;
}

const VIEWPORT_WIDTHS = {
  desktop: 1280,
  tablet: 768,
  mobile: 390
} as const;

export const LiveDesignPreview: React.FC<LiveDesignPreviewProps> = ({
  spec,
  customization,
  pagePlan,
  baselineCustomization = null,
  externalReplayTick = 0,
  selectedSectionId = null,
  onSelectSection,
  inspectMode = false,
  onToggleInspectMode
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoomMode, setZoomMode] = useState<'fit' | 0.5 | 0.75 | 1 | 1.25>('fit');
  const [fullscreen, setFullscreen] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [activeRoute, setActiveRoute] = useState<string>(
    customization.pages?.find((p) => p.enabled && p.isHomepage)?.slug ||
      customization.pages?.find((p) => p.enabled)?.slug ||
      '/'
  );
  const [containerWidth, setContainerWidth] = useState(640);
  const [frameReady, setFrameReady] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const beforeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const fullIframeRef = useRef<HTMLIFrameElement | null>(null);

  const enabledPages = (customization.pages || []).filter((p) => p.enabled);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => setContainerWidth(Math.max(260, el.clientWidth - 20));
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compareMode]);

  const syncFrame = (
    target: HTMLIFrameElement | null,
    cust: BuildexCustomization,
    tick: number,
    allowInspect: boolean
  ) => {
    if (!target?.contentWindow) return;
    target.contentWindow.postMessage(
      {
        type: 'BUILDEX_PREVIEW_SYNC',
        payload: {
          spec,
          customization: cust,
          pagePlan,
          replayTick: tick,
          selectedSectionId: allowInspect ? selectedSectionId : null,
          inspectMode: allowInspect ? inspectMode : false,
          route: activeRoute
        }
      },
      window.location.origin
    );
  };

  const effectiveReplayTick = replayTick + externalReplayTick;

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'BUILDEX_PREVIEW_READY') {
        setFrameReady(true);
        syncFrame(iframeRef.current, customization, effectiveReplayTick, true);
        if (compareMode && baselineCustomization) {
          syncFrame(beforeIframeRef.current, baselineCustomization, effectiveReplayTick, false);
        }
        if (fullscreen) {
          syncFrame(fullIframeRef.current, customization, effectiveReplayTick, true);
        }
      } else if (event.data?.type === 'BUILDEX_SECTION_SELECTED' && event.data?.sectionId) {
        onSelectSection?.(event.data.sectionId);
      } else if (event.data?.type === 'BUILDEX_ROUTE_CHANGED' && event.data?.slug) {
        setActiveRoute(event.data.slug);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [spec, customization, pagePlan, baselineCustomization, effectiveReplayTick, compareMode, fullscreen, selectedSectionId, inspectMode, activeRoute]);

  useEffect(() => {
    syncFrame(iframeRef.current, customization, effectiveReplayTick, true);
    if (compareMode && baselineCustomization) {
      syncFrame(beforeIframeRef.current, baselineCustomization, effectiveReplayTick, false);
    }
    if (fullscreen) {
      syncFrame(fullIframeRef.current, customization, effectiveReplayTick, true);
    }
  }, [spec, customization, pagePlan, baselineCustomization, effectiveReplayTick, compareMode, fullscreen, selectedSectionId, inspectMode, activeRoute]);

  const handleResetPreview = () => {
    const home = enabledPages.find((p) => p.isHomepage)?.slug || enabledPages[0]?.slug || '/';
    setActiveRoute(home);
    iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_PREVIEW_RESET' }, window.location.origin);
    if (fullscreen) {
      fullIframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_PREVIEW_RESET' }, window.location.origin);
    }
  };

  const handleNavigateRoute = (slug: string) => {
    setActiveRoute(slug);
    iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug }, window.location.origin);
    beforeIframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug }, window.location.origin);
    fullIframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug }, window.location.origin);
  };

  const targetWidth = VIEWPORT_WIDTHS[viewport];
  const effectiveContainer = compareMode ? Math.max(240, containerWidth / 2 - 8) : containerWidth;
  const scale = zoomMode === 'fit' ? Math.min(1, effectiveContainer / targetWidth) : zoomMode;
  const frameHeight = fullscreen ? 720 : 600;
  const scaledHeight = Math.round(frameHeight / Math.max(0.3, scale));

  const toolbar = (
    <div className="border-b border-[#E8E7ED] bg-[#F8F7F4] shrink-0">
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="copper">Live Preview</Badge>
          <span className="text-[11px] font-medium text-[#657087] hidden sm:inline">
            {targetWidth}px · {Math.round(scale * 100)}%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Device Switcher */}
          <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-xl border border-[#E8E7ED]">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' }
              ] as const
            ).map((vp) => {
              const Icon = vp.icon;
              const active = viewport === vp.id;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => setViewport(vp.id)}
                  title={`${vp.label} (${VIEWPORT_WIDTHS[vp.id]}px)`}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                    active ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span className="hidden lg:inline">{vp.label}</span>
                </button>
              );
            })}
          </div>

          {/* Zoom Selector */}
          <div className="inline-flex items-center gap-1 bg-white px-2 py-1 rounded-xl border border-[#E8E7ED] text-[11px]">
            <ZoomIn className="w-3 h-3 text-[#657087]" />
            <select
              aria-label="Preview zoom"
              value={String(zoomMode)}
              onChange={(e) => setZoomMode(e.target.value === 'fit' ? 'fit' : (Number(e.target.value) as any))}
              className="bg-transparent font-semibold text-[#182238] focus:outline-none"
            >
              <option value="fit">Fit</option>
              <option value="0.5">50%</option>
              <option value="0.75">75%</option>
              <option value="1">100%</option>
              <option value="1.25">125%</option>
            </select>
          </div>

          {/* Inspect / Click-to-Select Toggle */}
          {onToggleInspectMode && (
            <button
              type="button"
              onClick={onToggleInspectMode}
              title="Toggle click-to-select section inspector"
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                inspectMode
                  ? 'bg-[#8B7CF6] text-white border-[#8B7CF6]'
                  : 'bg-white border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA]'
              }`}
            >
              <MousePointer2 className="w-3 h-3" />
              <span className="hidden xl:inline">Select</span>
            </button>
          )}

          {/* Before / After Comparison Toggle */}
          {baselineCustomization && (
            <button
              type="button"
              onClick={() => setCompareMode((c) => !c)}
              title="Compare Before vs After"
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                compareMode
                  ? 'bg-[#182238] text-white border-[#182238]'
                  : 'bg-white border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA]'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              <span className="hidden xl:inline">Compare</span>
            </button>
          )}

          {/* Replay Animations */}
          <button
            type="button"
            onClick={() => setReplayTick((k) => k + 1)}
            title="Replay animations"
            className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
          >
            <Play className="w-3.5 h-3.5 text-[#8B7CF6]" />
          </button>

          {/* Refresh / Reset */}
          <button
            type="button"
            onClick={handleResetPreview}
            title="Refresh & reset preview"
            className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            title={fullscreen ? 'Exit full-screen preview' : 'Full-screen preview'}
            className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Live Page Switcher Bar */}
      {enabledPages.length > 0 && (
        <div className="px-3 py-1.5 border-t border-[#E8E7ED] bg-white flex items-center gap-1.5 overflow-x-auto">
          <Layers className="w-3 h-3 text-[#8B7CF6] shrink-0" />
          {enabledPages.slice(0, 10).map((pg) => (
            <button
              key={pg.slug}
              type="button"
              onClick={() => handleNavigateRoute(pg.slug)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap transition ${
                activeRoute === pg.slug
                  ? 'bg-[#182238] text-white border-[#182238]'
                  : 'bg-[#F8F7F4] text-[#657087] border-[#E8E7ED] hover:border-[#8B7CF6] hover:text-[#182238]'
              }`}
            >
              {pg.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="flex flex-col h-full bg-white border border-[#E8E7ED] rounded-2xl overflow-hidden shadow-[0_12px_36px_-16px_rgba(24,34,56,0.12)]">
        {toolbar}

        <div ref={stageRef} className="flex-1 p-2.5 bg-[#F1EFFA]/45 overflow-auto flex justify-center items-start gap-3">
          {compareMode && baselineCustomization && (
            <div className="flex flex-col items-center gap-1 shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Before (Initial)</span>
              <div
                style={{
                  width: Math.round(targetWidth * scale),
                  height: frameHeight,
                  overflow: 'hidden',
                  borderRadius: 14
                }}
                className="border border-[#E8E7ED] bg-white shadow-sm shrink-0 relative"
              >
                <iframe
                  ref={beforeIframeRef}
                  src="/preview-frame"
                  title="Before Comparison Preview"
                  style={{
                    width: targetWidth,
                    height: scaledHeight,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                    border: 'none'
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col items-center gap-1 shrink-0">
            {compareMode && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B4BC4]">After (Current)</span>
            )}
            <div
              style={{
                width: Math.round(targetWidth * scale),
                height: frameHeight,
                overflow: 'hidden',
                borderRadius: 14
              }}
              className="border border-[#E8E7ED] bg-white shadow-sm shrink-0 relative transition-all duration-200"
            >
              {!frameReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#F8F7F4] text-xs text-[#657087] z-10">
                  Connecting live preview...
                </div>
              )}
              <iframe
                ref={iframeRef}
                src="/preview-frame"
                title="BUILDEX Real-Time Website Preview"
                style={{
                  width: targetWidth,
                  height: scaledHeight,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  border: 'none'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-[80] bg-[#182238]/75 backdrop-blur-xs flex flex-col p-3 sm:p-5">
          <div className="flex-1 bg-white rounded-2xl overflow-hidden border border-[#E8E7ED] flex flex-col shadow-2xl">
            {toolbar}
            <div className="flex-1 bg-[#F1EFFA]/40 p-4 overflow-auto flex justify-center">
              <iframe
                ref={fullIframeRef}
                src="/preview-frame"
                title="BUILDEX Fullscreen Preview"
                style={{
                  width: targetWidth,
                  maxWidth: '100%',
                  height: '100%',
                  borderRadius: 16,
                  border: '1px solid #E8E7ED',
                  backgroundColor: '#FFFFFF'
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
