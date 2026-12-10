import React, { useState } from 'react';
import { Columns2, Check, Sparkles } from 'lucide-react';
import { DESIGN_SYSTEM_META, getDesignSystemKey, type DesignSystemMeta } from '../../../shared/design-systems';
import type { ColourSystemConfig } from '../../types/buildex';

interface DesignSystemGalleryProps {
  selectedStyle: string;
  colours: ColourSystemConfig;
  onSelectStyle: (styleName: string) => void;
}

const MiniWireframe: React.FC<{ meta: DesignSystemMeta; colours: ColourSystemConfig }> = ({
  meta,
  colours
}) => {
  const isDark = meta.isDarkSurface;
  const bg = isDark ? '#0B0F19' : meta.id === 'neumorphism' ? '#E9EEF5' : colours.background;
  const surface = isDark ? '#182136' : meta.id === 'glassmorphism' ? 'rgba(255,255,255,0.62)' : colours.surface;
  const lineColor = isDark ? '#94A3B8' : colours.headingText;
  const radius = meta.hasZeroRadius ? 0 : meta.id === 'editorial' || meta.id === 'luxury' ? 2 : meta.id === 'soft-ui' ? 10 : 6;

  return (
    <div
      className="w-full h-20 p-2 flex flex-col justify-between overflow-hidden relative border"
      style={{
        backgroundColor: bg,
        backgroundImage:
          meta.id === 'gradient-design' || meta.id === 'glassmorphism'
            ? `radial-gradient(circle at 85% 15%, ${colours.accent}55, transparent 55%), radial-gradient(circle at 15% 85%, ${colours.primary}44, transparent 55%)`
            : meta.id === 'brutalist'
            ? `linear-gradient(to right, ${lineColor}14 1px, transparent 1px), linear-gradient(to bottom, ${lineColor}14 1px, transparent 1px)`
            : undefined,
        backgroundSize: meta.id === 'brutalist' ? '10px 10px' : undefined,
        borderColor: meta.hasZeroRadius ? lineColor : '#E8E7ED',
        borderWidth: meta.hasZeroRadius ? 2 : 1,
        borderRadius: radius
      }}
    >
      {/* Top Masthead / Header chrome */}
      <div
        className="h-3 px-1.5 flex items-center justify-between"
        style={{
          backgroundColor: meta.id === 'flat-design' ? colours.primary : surface,
          borderRadius: meta.hasZeroRadius ? 0 : 4,
          borderBottom: meta.hasMagazineRules ? `1.5px solid ${lineColor}` : undefined,
          backdropFilter: meta.id === 'glassmorphism' ? 'blur(6px)' : undefined
        }}
      >
        <span
          className="w-4 h-1.5 rounded-full"
          style={{ backgroundColor: meta.id === 'flat-design' ? '#fff' : colours.primary }}
        />
        <div className="flex gap-1">
          <span className="w-2.5 h-1 rounded-full opacity-55" style={{ backgroundColor: meta.id === 'flat-design' ? '#fff' : lineColor }} />
          <span className="w-2.5 h-1 rounded-full opacity-55" style={{ backgroundColor: meta.id === 'flat-design' ? '#fff' : lineColor }} />
        </div>
      </div>

      {/* Layout Anatomy Preview */}
      {meta.hasSidebarShell ? (
        <div className="flex-1 flex gap-1.5 mt-1.5">
          <div className="w-6 rounded-sm p-1 space-y-1" style={{ backgroundColor: surface, borderRadius: radius }}>
            <div className="h-1 w-full rounded" style={{ backgroundColor: colours.primary }} />
            <div className="h-1 w-4/5 rounded opacity-35" style={{ backgroundColor: lineColor }} />
            <div className="h-1 w-4/5 rounded opacity-35" style={{ backgroundColor: lineColor }} />
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="p-1 border"
                style={{ backgroundColor: surface, borderColor: `${lineColor}22`, borderRadius: radius }}
              >
                <div className="h-1 w-3 rounded opacity-45 mb-1" style={{ backgroundColor: lineColor }} />
                <div className="h-2 w-4 rounded" style={{ backgroundColor: colours.accent }} />
              </div>
            ))}
          </div>
        </div>
      ) : meta.hasBentoMosaic ? (
        <div className="flex-1 grid grid-cols-3 gap-1.5 mt-1.5">
          <div
            className="col-span-2 p-1.5 flex flex-col justify-between"
            style={{ backgroundColor: surface, borderRadius: radius, border: `1px solid ${lineColor}20` }}
          >
            <div className="h-1.5 w-10 rounded" style={{ backgroundColor: lineColor }} />
            <div className="h-2 w-6 rounded" style={{ backgroundColor: colours.primary }} />
          </div>
          <div className="grid grid-rows-2 gap-1">
            <div style={{ backgroundColor: colours.primary, borderRadius: radius }} />
            <div style={{ backgroundColor: colours.accent, borderRadius: radius }} />
          </div>
        </div>
      ) : meta.hasMagazineRules ? (
        <div className="flex-1 grid grid-cols-12 gap-1.5 mt-1.5 items-stretch">
          <div className="col-span-8 pr-1 flex flex-col justify-center gap-1" style={{ borderRight: `1px solid ${lineColor}33` }}>
            <div className="h-2 w-11/12" style={{ backgroundColor: lineColor }} />
            <div className="h-1 w-3/4 opacity-50" style={{ backgroundColor: lineColor }} />
          </div>
          <div className="col-span-4 flex flex-col justify-between py-0.5">
            <div className="h-1 w-full opacity-40" style={{ backgroundColor: lineColor }} />
            <div className="h-1 w-4/5 opacity-40" style={{ backgroundColor: lineColor }} />
            <div className="h-1 w-full" style={{ backgroundColor: colours.accent }} />
          </div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-3 gap-1.5 mt-1.5 items-stretch">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="p-1.5 flex flex-col justify-between"
              style={{
                background:
                  meta.id === 'gradient-design'
                    ? `linear-gradient(${surface}, ${surface}) padding-box, linear-gradient(135deg, ${colours.primary}, ${colours.accent}) border-box`
                    : surface,
                borderRadius: radius,
                border:
                  meta.id === 'brutalist'
                    ? `1.5px solid ${lineColor}`
                    : meta.id === 'gradient-design'
                    ? '1.5px solid transparent'
                    : meta.id === 'corporate' && i === 0
                    ? `1px solid ${colours.primary}`
                    : `1px solid ${lineColor}20`,
                boxShadow:
                  meta.id === 'brutalist'
                    ? `2px 2px 0px ${lineColor}`
                    : meta.id === 'neumorphism'
                    ? '3px 3px 6px rgba(15,23,42,0.12), -2px -2px 5px rgba(255,255,255,0.85)'
                    : undefined
              }}
            >
              <div className="h-1 w-5/6 rounded-full" style={{ backgroundColor: lineColor }} />
              <div
                className="h-2 w-5 rounded-full"
                style={{
                  borderRadius: radius,
                  backgroundColor: i === 0 ? colours.primary : colours.secondary
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const DesignSystemGallery: React.FC<DesignSystemGalleryProps> = ({
  selectedStyle,
  colours,
  onSelectStyle
}) => {
  const [compareMode, setCompareMode] = useState(false);
  const [compareTarget, setCompareTarget] = useState<string>('Bento Grid');

  const activeKey = getDesignSystemKey(selectedStyle);
  const activeMeta = DESIGN_SYSTEM_META.find((m) => m.id === activeKey) || DESIGN_SYSTEM_META[0];
  const compareMeta =
    DESIGN_SYSTEM_META.find((m) => m.name === compareTarget) || DESIGN_SYSTEM_META[3];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-semibold text-[#182238]">
            15 Visual Design Systems (Distinct Layout &amp; Interactions)
          </label>
          <p className="text-[11px] text-[#657087]">
            Selected: <strong className="text-[#5B4BC4]">{activeMeta.name}</strong> — {activeMeta.interactionSignature}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCompareMode((m) => !m)}
          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 transition ${
            compareMode
              ? 'bg-[#182238] text-white border-[#182238]'
              : 'bg-[#F8F7F4] text-[#182238] border-[#E8E7ED] hover:border-[#8B7CF6]'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span>{compareMode ? 'Hide Comparison' : 'Compare Styles'}</span>
        </button>
      </div>

      {compareMode && (
        <div className="p-3.5 rounded-2xl bg-[#F1EFFA]/75 border border-[#8B7CF6]/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#182238] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
              <span>Side-by-Side System Comparison</span>
            </span>
            <select
              aria-label="Compare against style"
              value={compareTarget}
              onChange={(e) => setCompareTarget(e.target.value)}
              className="bg-white border border-[#E8E7ED] rounded-xl px-2.5 py-1 text-xs font-semibold"
            >
              {DESIGN_SYSTEM_META.map((m) => (
                <option key={m.id} value={m.name}>
                  Compare: {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[activeMeta, compareMeta].map((m, idx) => (
              <div key={`${m.id}-${idx}`} className="p-3 rounded-xl bg-white border border-[#E8E7ED] space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <strong className="text-[#182238]">{m.name}</strong>
                  {idx === 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#F1EFFA] text-[#5B4BC4] text-[10px] font-bold">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectStyle(m.name)}
                      className="px-2 py-0.5 rounded-lg bg-[#182238] text-white text-[10px] font-semibold hover:opacity-90"
                    >
                      Apply {m.name}
                    </button>
                  )}
                </div>
                <MiniWireframe meta={m} colours={colours} />
                <div><strong>Layout:</strong> {m.layoutComposition}</div>
                <div><strong>Interaction:</strong> {m.interactionSignature}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {DESIGN_SYSTEM_META.map((meta) => {
          const isSelected = activeMeta.id === meta.id;
          return (
            <button
              key={meta.id}
              type="button"
              data-design-style={meta.id}
              onClick={() => onSelectStyle(meta.name)}
              className={`p-2.5 rounded-2xl border text-left transition space-y-2 ${
                isSelected
                  ? 'bg-[#182238] text-white border-[#182238] shadow-md'
                  : 'bg-[#F8F7F4] text-[#182238] border-[#E8E7ED] hover:border-[#8B7CF6]'
              }`}
            >
              <MiniWireframe meta={meta} colours={colours} />
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold truncate">{meta.name}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#A8C5F5]" />}
              </div>
              <div className={`text-[10px] line-clamp-1 ${isSelected ? 'text-white/80' : 'text-[#657087]'}`}>
                {meta.tagline}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
