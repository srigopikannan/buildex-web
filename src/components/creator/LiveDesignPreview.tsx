import React, { useEffect, useRef, useState } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  Maximize2,
  Minimize2,
  Play,
  ZoomIn
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { BuildexCustomization, ProjectSpecification } from '../../types/buildex';

interface LiveDesignPreviewProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  externalReplayTick?: number;
}

const VIEWPORT_WIDTHS = {
  desktop: 1200,
  tablet: 768,
  mobile: 375
} as const;

export const LiveDesignPreview: React.FC<LiveDesignPreviewProps> = ({
  spec,
  customization,
  externalReplayTick = 0
}) => {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoomMode, setZoomMode] = useState<'fit' | 0.5 | 0.75 | 1>('fit');
  const [fullscreen, setFullscreen] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [containerWidth, setContainerWidth] = useState(640);
  const [frameReady, setFrameReady] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fullIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Measure container width so 'fit' zoom scales 1200px/768px/375px smoothly without clipping
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => setContainerWidth(Math.max(280, el.clientWidth - 24));
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const syncTarget = (target: HTMLIFrameElement | null, tick: number) => {
    if (!target?.contentWindow) return;
    target.contentWindow.postMessage(
      {
        type: 'BUILDEX_PREVIEW_SYNC',
        payload: { spec, customization, replayTick: tick }
      },
      window.location.origin
    );
  };

  const effectiveReplayTick = replayTick + externalReplayTick;

  // Listen for iframe readiness handshake so initial mount syncs immediately
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'BUILDEX_PREVIEW_READY') {
        setFrameReady(true);
        syncTarget(iframeRef.current, effectiveReplayTick);
        syncTarget(fullIframeRef.current, effectiveReplayTick);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [spec, customization, effectiveReplayTick]);

  // Real-time zero-reload sync whenever spec, customization, or replayTick updates
  useEffect(() => {
    syncTarget(iframeRef.current, effectiveReplayTick);
    if (fullscreen) {
      syncTarget(fullIframeRef.current, effectiveReplayTick);
    }
  }, [spec, customization, effectiveReplayTick, fullscreen]);

  const handleRefreshPreview = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_PREVIEW_RESET' }, window.location.origin);
    if (fullscreen) {
      fullIframeRef.current?.contentWindow?.postMessage({ type: 'BUILDEX_PREVIEW_RESET' }, window.location.origin);
    }
  };

  const targetWidth = VIEWPORT_WIDTHS[viewport];
  const scale = zoomMode === 'fit' ? Math.min(1, containerWidth / targetWidth) : zoomMode;
  const scaledHeight = Math.round(580 / Math.max(0.35, scale));

  const toolbar = (
    <div className="px-3.5 py-2.5 border-b border-[#E8E7ED] bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2">
        <Badge tone="copper">Live Preview</Badge>
        <span className="text-[11px] text-[#657087] hidden sm:inline">
          {targetWidth}px · {Math.round(scale * 100)}%
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {/* Responsive Device Modes */}
        <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-xl border border-[#E8E7ED]">
          {[
            { id: 'desktop', icon: Monitor, label: 'Desktop' },
            { id: 'tablet', icon: Tablet, label: 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: 'Mobile' }
          ].map(vp => {
            const Icon = vp.icon;
            const active = viewport === vp.id;
            return (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id as any)}
                title={`${vp.label} (${VIEWPORT_WIDTHS[vp.id as keyof typeof VIEWPORT_WIDTHS]}px)`}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                  active ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span className="hidden md:inline">{vp.label}</span>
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
            onChange={(e) => {
              const val = e.target.value;
              setZoomMode(val === 'fit' ? 'fit' : (Number(val) as any));
            }}
            className="bg-transparent font-semibold text-[#182238] focus:outline-none"
          >
            <option value="fit">Fit</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
          </select>
        </div>

        {/* Replay Animations */}
        <button
          type="button"
          onClick={() => setReplayTick(k => k + 1)}
          title="Replay animations"
          className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
        >
          <Play className="w-3.5 h-3.5 text-[#8B7CF6]" />
        </button>

        {/* Refresh Preview */}
        <button
          type="button"
          onClick={handleRefreshPreview}
          title="Reset preview state"
          className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        {/* Fullscreen Toggle */}
        <button
          type="button"
          onClick={() => setFullscreen(f => !f)}
          title={fullscreen ? 'Exit full-screen preview' : 'Full-screen preview'}
          className="p-1.5 rounded-xl bg-white border border-[#E8E7ED] text-[#182238] hover:bg-[#F1EFFA] transition"
        >
          {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex flex-col h-full bg-white border border-[#E8E7ED] rounded-2xl overflow-hidden shadow-[0_12px_36px_-16px_rgba(24,34,56,0.12)]">
        {toolbar}

        <div ref={stageRef} className="flex-1 p-3 bg-[#F1EFFA]/45 overflow-auto flex justify-center items-start">
          <div
            style={{
              width: Math.round(targetWidth * scale),
              height: 580,
              overflow: 'hidden',
              borderRadius: 16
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

      {/* Full-Screen Live Preview Overlay */}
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
