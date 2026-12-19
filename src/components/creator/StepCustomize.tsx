import React, { useEffect, useMemo, useState } from 'react';
import {
  Type,
  Palette,
  Layout,
  MousePointerClick,
  Sparkles,
  Cpu,
  FileStack,
  CheckSquare,
  RotateCcw,
  Wand2,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Undo2,
  Redo2,
  Save,
  Eye,
  Sliders,
  Search
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { LiveDesignPreview } from './LiveDesignPreview';
import { CustomizePagesPanel } from './CustomizePagesPanel';
import { CustomizeFeaturesPanel } from './CustomizeFeaturesPanel';
import { CustomizeInteractionsPanel } from './CustomizeInteractionsPanel';
import { DesignSystemGallery } from './DesignSystemGallery';
import {
  COLOUR_PALETTES,
  FONT_OPTIONS,
  ensureGoogleFontsLoaded,
  getContrastRatio,
  getDefaultInteractionGroups,
  getRecommendedCustomization,
  normalizeCustomization,
  validateTechCompatibility
} from '../../styles/tokens';
import type { BuildexCustomization, ProjectSpecification } from '../../types/buildex';

export type CategoryTabId = 'typography' | 'colours' | 'ui' | 'ux' | 'animations' | 'stack' | 'pages' | 'features' | 'seo';

interface StepCustomizeProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  initialTab?: CategoryTabId;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  onChange: (next: BuildexCustomization) => void;
  onUndo: () => void;
  onRedo: () => void;
  onManualSave: () => void;
  onBack: () => void;
  onNext: () => void;
}

const FONT_GROUPS: Array<'Sans-serif' | 'Serif' | 'Display' | 'Monospace'> = ['Sans-serif', 'Serif', 'Display', 'Monospace'];

export const StepCustomize: React.FC<StepCustomizeProps> = ({
  spec,
  customization: rawCustomization,
  initialTab = 'pages',
  canUndo,
  canRedo,
  saveStatus,
  onChange,
  onUndo,
  onRedo,
  onManualSave,
  onBack,
  onNext
}) => {
  const customization = useMemo(() => normalizeCustomization(rawCustomization, spec), [rawCustomization, spec]);
  const [activeTab, setActiveTab] = useState<CategoryTabId>(initialTab);
  const [mobilePane, setMobilePane] = useState<'controls' | 'preview'>('controls');
  const [animDemoPulse, setAnimDemoPulse] = useState(0);

  const recommended = useMemo(() => getRecommendedCustomization(spec.category, spec), [spec]);
  const compatibilityIssues = useMemo(() => validateTechCompatibility(customization.techStack), [customization.techStack]);
  const defaultInteractionGroups = useMemo(() => getDefaultInteractionGroups(spec.category), [spec.category]);

  // Dynamically load selected Google Fonts into parent window so Typography Specimen renders accurately!
  useEffect(() => {
    const t = customization.typography;
    ensureGoogleFontsLoaded([
      t.headingFont,
      t.subheadingFont,
      t.bodyFont,
      t.navFont,
      t.buttonFont,
      t.labelFont,
      t.captionFont
    ]);
  }, [
    customization.typography.headingFont,
    customization.typography.subheadingFont,
    customization.typography.bodyFont,
    customization.typography.navFont,
    customization.typography.buttonFont,
    customization.typography.labelFont,
    customization.typography.captionFont
  ]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const contrastWarnings = useMemo(() => {
    const col = customization.colours;
    const checks = [
      { label: 'Heading vs Surface', ratio: getContrastRatio(col.headingText, col.surface) },
      { label: 'Body vs Background', ratio: getContrastRatio(col.bodyText, col.background) },
      { label: 'Button Text vs Button BG', ratio: getContrastRatio(col.buttonText, col.buttonBg) }
    ];
    return checks.filter(c => c.ratio !== null && c.ratio < 4.5);
  }, [customization.colours]);

  const categories: Array<{ id: CategoryTabId; label: string; icon: any }> = [
    { id: 'pages', label: '3. Website Pages', icon: FileStack },
    { id: 'features', label: '4. Website Features', icon: CheckSquare },
    { id: 'typography', label: '5. Typography', icon: Type },
    { id: 'colours', label: '6. Colours', icon: Palette },
    { id: 'ui', label: '7. UI Design System', icon: Layout },
    { id: 'ux', label: '8. UX Interactions', icon: MousePointerClick },
    { id: 'animations', label: '9. Animations & Motion', icon: Sparkles },
    { id: 'stack', label: '10. Technology Stack', icon: Cpu },
    { id: 'seo', label: 'SEO & Meta', icon: Search }
  ];

  const applyAiRecommendedForTab = () => {
    const keyMap: Record<CategoryTabId, keyof BuildexCustomization> = {
      typography: 'typography',
      colours: 'colours',
      ui: 'uiDesign',
      ux: 'ux',
      animations: 'animations',
      stack: 'techStack',
      pages: 'pages',
      features: 'features',
      seo: 'seo'
    };
    const k = keyMap[activeTab];
    if (k === 'pages') {
      // Preserve any custom/user-added pages when applying recommended pages!
      const userAdded = customization.pages.filter(p => p.enabled);
      const map = new Map(userAdded.map(p => [p.slug, p]));
      for (const rp of recommended.pages) {
        if (!map.has(rp.slug)) map.set(rp.slug, { ...rp, enabled: true, recommended: true });
      }
      onChange({ ...customization, pages: Array.from(map.values()) });
      return;
    }
    onChange({ ...customization, [k]: recommended[k] });
  };

  const resetAllToDefault = () => {
    onChange(getRecommendedCustomization(spec.category, spec));
  };

  const hasBlockingStackError = compatibilityIssues.some(i => i.severity === 'error');
  const t = customization.typography;

  return (
    <div className="max-w-7xl mx-auto w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
              Website Customization Studio
            </h2>
            {saveStatus === 'saving' && <Badge tone="warning">Saving...</Badge>}
            {saveStatus === 'saved' && <Badge tone="success">Auto-saved</Badge>}
            {saveStatus === 'error' && <Badge tone="error">Save failed</Badge>}
          </div>
          <p className="text-xs sm:text-sm text-[#657087]">
            Every change updates the live preview instantaneously for <strong>{spec.websiteName}</strong> ({spec.category}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onBack} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Back
          </Button>
          <Button variant="outline" size="sm" disabled={!canUndo} onClick={onUndo} leftIcon={<Undo2 className="w-3.5 h-3.5" />} title="Undo (Ctrl+Z)">
            Undo
          </Button>
          <Button variant="outline" size="sm" disabled={!canRedo} onClick={onRedo} leftIcon={<Redo2 className="w-3.5 h-3.5" />} title="Redo (Ctrl+Shift+Z)">
            Redo
          </Button>
          <Button variant="ghost" size="sm" onClick={resetAllToDefault} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Reset All
          </Button>
          <Button variant="secondary" size="sm" onClick={onManualSave} leftIcon={<Save className="w-3.5 h-3.5" />}>
            Save
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={hasBlockingStackError}
            onClick={onNext}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Review Configuration
          </Button>
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map(cat => {
          const Icon = cat.icon;
          const active = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveTab(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                active
                  ? 'bg-[#182238] text-white shadow-xs'
                  : 'bg-white border border-[#E8E7ED] text-[#657087] hover:text-[#182238] hover:border-[#8B7CF6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="xl:hidden flex gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E8E7ED]">
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            mobilePane === 'controls' ? 'bg-[#182238] text-white' : 'text-[#657087]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Customize Controls</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
            mobilePane === 'preview' ? 'bg-[#182238] text-white' : 'text-[#657087]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Website Preview</span>
        </button>
      </div>

      {/* Split Screen: Controls Left | Live Design Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className={`${mobilePane === 'controls' ? 'block' : 'hidden xl:block'} xl:col-span-6 space-y-5 max-h-[78vh] overflow-y-auto`}>
          <div className="flex items-center justify-between border-b border-[#E8E7ED] pb-3">
            <span className="text-sm font-bold text-[#182238]">
              {categories.find(c => c.id === activeTab)?.label}
            </span>
            <div className="flex items-center gap-2">
              <Button size="xs" variant="secondary" onClick={applyAiRecommendedForTab} leftIcon={<Wand2 className="w-3 h-3" />}>
                AI Recommended
              </Button>
              <Button size="xs" variant="ghost" onClick={applyAiRecommendedForTab} title="Reset current category">
                Reset Category
              </Button>
            </div>
          </div>

          {/* 1. TYPOGRAPHY (39 Fonts + Specimen Preview + Text Decoration) */}
          {activeTab === 'typography' && (
            <div className="space-y-4">
              {/* Live Interactive Specimen Card */}
              <div
                className="p-4 rounded-2xl border border-[#E8E7ED] space-y-2"
                style={{ backgroundColor: customization.colours.background }}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5B4BC4]">
                  <span>Live Typography Specimen ({FONT_OPTIONS.length} Fonts Loaded)</span>
                  <span style={{ fontFamily: `'${t.labelFont}', sans-serif` }}>LABEL SAMPLE</span>
                </div>
                <div
                  style={{
                    fontFamily: `'${t.headingFont}', sans-serif`,
                    fontSize: `${Math.min(28, Math.max(20, t.headingSize * 0.58))}px`,
                    fontWeight: t.headingWeight,
                    letterSpacing: `${t.letterSpacing}em`,
                    textTransform: t.textTransform,
                    textDecoration: t.textDecoration || 'none',
                    textAlign: t.alignment,
                    color: customization.colours.headingText,
                    lineHeight: 1.15
                  }}
                >
                  {spec.websiteName} Headline Preview
                </div>
                <div
                  style={{
                    fontFamily: `'${t.subheadingFont}', sans-serif`,
                    fontSize: '13px',
                    fontWeight: 600,
                    color: customization.colours.accent,
                    textAlign: t.alignment
                  }}
                >
                  Subheading in {t.subheadingFont} · {t.bodyWeight} weight body text
                </div>
                <p
                  style={{
                    fontFamily: `'${t.bodyFont}', sans-serif`,
                    fontSize: `${t.bodySize}px`,
                    fontWeight: t.bodyWeight,
                    lineHeight: t.lineHeight,
                    letterSpacing: `${t.letterSpacing}em`,
                    textAlign: t.alignment,
                    color: customization.colours.bodyText
                  }}
                >
                  Clean accessible paragraph set in <strong>{t.bodyFont}</strong> at {t.bodySize}px with {t.lineHeight} line height.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="text-xs font-semibold" style={{ fontFamily: `'${t.navFont}', sans-serif`, color: customization.colours.primary }}>
                    Navigation Link ({t.navFont})
                  </span>
                  <span
                    className="px-3 py-1 rounded-lg text-xs font-semibold"
                    style={{
                      fontFamily: `'${t.buttonFont}', sans-serif`,
                      backgroundColor: customization.colours.buttonBg,
                      color: customization.colours.buttonText
                    }}
                  >
                    Button ({t.buttonFont})
                  </span>
                  <span className="text-[11px] opacity-75" style={{ fontFamily: `'${t.captionFont}', sans-serif`, color: customization.colours.bodyText }}>
                    Caption text ({t.captionFont})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['headingFont', 'Heading Font'],
                    ['subheadingFont', 'Subheading Font'],
                    ['bodyFont', 'Body Font'],
                    ['navFont', 'Navigation Font'],
                    ['buttonFont', 'Button Font'],
                    ['labelFont', 'Labels Font'],
                    ['captionFont', 'Captions Font']
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-semibold text-[#182238]">{label}</label>
                      {t[field] !== recommended.typography[field] && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...customization,
                              typography: { ...t, [field]: recommended.typography[field] }
                            })
                          }
                          title={`Reset ${label}`}
                          className="text-[10px] text-[#8B7CF6] hover:underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <select
                      aria-label={label}
                      value={t[field]}
                      onChange={(e) =>
                        onChange({
                          ...customization,
                          typography: { ...t, [field]: e.target.value }
                        })
                      }
                      style={{ fontFamily: `'${t[field]}', sans-serif` }}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    >
                      {FONT_GROUPS.map(groupName => (
                        <optgroup key={groupName} label={groupName}>
                          {FONT_OPTIONS.filter(f => f.category === groupName).map(f => (
                            <option key={f.name} value={f.name}>
                              {f.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E8E7ED]">
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                    <span>Heading Size ({t.headingSize}px)</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...customization,
                          typography: { ...t, headingSize: recommended.typography.headingSize }
                        })
                      }
                      className="text-[10px] text-[#8B7CF6] hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <input
                    type="range"
                    aria-label="Heading Size"
                    min={26}
                    max={68}
                    value={t.headingSize}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, headingSize: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                    <span>Body Size ({t.bodySize}px)</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Body Size"
                    min={13}
                    max={21}
                    value={t.bodySize}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, bodySize: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                    <span>Line Height ({t.lineHeight})</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Line Height"
                    min={1.15}
                    max={2.1}
                    step={0.05}
                    value={t.lineHeight}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, lineHeight: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                    <span>Letter Spacing ({t.letterSpacing}em)</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Letter Spacing"
                    min={-0.05}
                    max={0.12}
                    step={0.01}
                    value={t.letterSpacing}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, letterSpacing: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Heading Weight</label>
                  <select
                    aria-label="Heading Weight"
                    value={t.headingWeight}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, headingWeight: Number(e.target.value) }
                      })
                    }
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
                  >
                    {[400, 500, 600, 700, 800, 900].map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Body Weight</label>
                  <select
                    aria-label="Body Weight"
                    value={t.bodyWeight}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, bodyWeight: Number(e.target.value) }
                      })
                    }
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
                  >
                    {[300, 400, 500, 600, 700].map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Alignment</label>
                  <select
                    aria-label="Alignment"
                    value={t.alignment}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, alignment: e.target.value as any },
                        uiDesign: { ...customization.uiDesign, contentAlignment: e.target.value as any }
                      })
                    }
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Transform</label>
                  <select
                    aria-label="Transform"
                    value={t.textTransform}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, textTransform: e.target.value as any }
                      })
                    }
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
                  >
                    <option value="none">Normal</option>
                    <option value="capitalize">Capitalize</option>
                    <option value="uppercase">Uppercase</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#182238] mb-1">Decoration</label>
                  <select
                    aria-label="Text Decoration"
                    value={t.textDecoration || 'none'}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        typography: { ...t, textDecoration: e.target.value as any }
                      })
                    }
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
                  >
                    <option value="none">None</option>
                    <option value="underline">Underline</option>
                    <option value="line-through">Strike</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 2. COLOURS (15 Palettes + Footer Colour) */}
          {activeTab === 'colours' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#182238] mb-2">
                  Curated Colour Palettes ({COLOUR_PALETTES.length})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {COLOUR_PALETTES.map(pal => {
                    const selected = customization.colours.paletteName === pal.name;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...customization,
                            colours: { paletteName: pal.name, ...pal.colours }
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left transition ${
                          selected ? 'border-[#8B7CF6] bg-[#F1EFFA]' : 'border-[#E8E7ED] bg-[#F8F7F4] hover:border-[#8B7CF6]/50'
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-1.5">
                          <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.primary }} />
                          <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.accent }} />
                          <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.background }} />
                        </div>
                        <div className="text-[11px] font-bold text-[#182238] truncate">{pal.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {contrastWarnings.length > 0 ? (
                <div className="p-3 rounded-xl bg-[#FDF6E9] border border-[#F6DFB5] text-[#8E5B13] text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Contrast Warning (WCAG AA requires 4.5:1)</span>
                  </div>
                  {contrastWarnings.map(w => (
                    <div key={w.label}>
                      {w.label}: current ratio is <strong>{w.ratio}:1</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All heading, body, and button colour combinations meet WCAG AA contrast!</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(
                  [
                    ['primary', 'Primary'],
                    ['secondary', 'Secondary'],
                    ['accent', 'Accent'],
                    ['background', 'Background'],
                    ['surface', 'Surface'],
                    ['headingText', 'Heading Text'],
                    ['bodyText', 'Body Text'],
                    ['buttonBg', 'Button Fill'],
                    ['buttonText', 'Button Text'],
                    ['border', 'Borders'],
                    ['cardBg', 'Cards'],
                    ['footerBg', 'Footer']
                  ] as const
                ).map(([field, label]) => {
                  const val = customization.colours[field] || customization.colours.surface;
                  return (
                    <div key={field} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-semibold text-[#182238]">{label}</label>
                        {val !== (recommended.colours[field] || recommended.colours.surface) && (
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...customization,
                                colours: { ...customization.colours, [field]: recommended.colours[field] || recommended.colours.surface }
                              })
                            }
                            className="text-[10px] text-[#8B7CF6] hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-1.5">
                        <input
                          type="color"
                          aria-label={`${label} colour picker`}
                          value={val}
                          onChange={(e) =>
                            onChange({
                              ...customization,
                              colours: { ...customization.colours, paletteName: 'Custom', [field]: e.target.value.toUpperCase() }
                            })
                          }
                          className="w-6 h-6 rounded border-none cursor-pointer bg-transparent p-0"
                        />
                        <input
                          type="text"
                          aria-label={`${label} HEX`}
                          value={val}
                          onChange={(e) =>
                            onChange({
                              ...customization,
                              colours: { ...customization.colours, paletteName: 'Custom', [field]: e.target.value }
                            })
                          }
                          className="w-full bg-transparent text-xs font-mono-code text-[#182238] focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. UI DESIGN (15 Design Systems Miniature Layout Gallery & Comparison) */}
          {activeTab === 'ui' && (
            <div className="space-y-4">
              <DesignSystemGallery
                selectedStyle={customization.uiDesign.style}
                colours={customization.colours}
                onSelectStyle={(styleName) =>
                  onChange({
                    ...customization,
                    uiDesign: { ...customization.uiDesign, style: styleName }
                  })
                }
              />

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  {
                    key: 'headerStyle',
                    label: 'Header Style',
                    options: ['Standard', 'Sticky', 'Fixed', 'Transparent', 'Minimal', 'Mega menu', 'Sidebar Navigation']
                  },
                  { key: 'navigationStyle', label: 'Navigation Layout', options: ['Horizontal', 'Centered', 'Split', 'Drawer', 'Sidebar'] },
                  {
                    key: 'heroLayout',
                    label: 'Hero Layout',
                    options: [
                      'Centered',
                      'Split screen',
                      'Full image',
                      'Full video',
                      'Text and illustration',
                      'Dashboard preview',
                      'Product showcase',
                      'Animated hero'
                    ]
                  },
                  { key: 'buttonStyle', label: 'Button Style', options: ['Rounded', 'Pill', 'Square', 'Outlined', 'Solid', 'Gradient', 'Icon buttons'] },
                  { key: 'cardStyle', label: 'Card Style', options: ['Flat', 'Rounded', 'Glass', 'Shadow', 'Border', 'Floating', 'Bento cards'] },
                  {
                    key: 'imagePresentation',
                    label: 'Image Style',
                    options: ['Rounded frame', 'Full bleed', 'Framed gallery', 'Circular accent', 'Editorial border']
                  },
                  { key: 'borderRadius', label: 'Border Radius', options: ['none', 'sm', 'md', 'xl', 'full'] },
                  { key: 'shadowIntensity', label: 'Shadow Intensity', options: ['none', 'soft', 'elevated'] },
                  { key: 'gridStructure', label: 'Grid Columns', options: ['1-column', '2-column', '3-column', '4-column', 'bento'] },
                  { key: 'containerWidth', label: 'Container Width', options: ['max-w-5xl', 'max-w-6xl', 'max-w-7xl'] },
                  { key: 'spacing', label: 'Section Spacing', options: ['compact', 'balanced', 'spacious'] },
                  { key: 'cardSpacing', label: 'Card Spacing', options: ['compact', 'balanced', 'spacious'] },
                  { key: 'contentAlignment', label: 'Content Alignment', options: ['left', 'center', 'right'] }
                ].map(cfg => (
                  <div key={cfg.key} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#182238]">{cfg.label}</label>
                    <select
                      aria-label={cfg.label}
                      value={(customization.uiDesign as any)[cfg.key] || cfg.options[0]}
                      onChange={(e) => {
                        const val = e.target.value;
                        const nextUi: any = { ...customization.uiDesign, [cfg.key]: val };
                        if (cfg.key === 'headerStyle' && val === 'Sidebar Navigation') nextUi.navigationStyle = 'Sidebar';
                        onChange({ ...customization, uiDesign: nextUi });
                      }}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    >
                      {cfg.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. UI INTERACTIONS */}
          {activeTab === 'ux' && (
            <CustomizeInteractionsPanel
              ux={customization.ux}
              defaultGroups={defaultInteractionGroups}
              onChange={(nextUx) => onChange({ ...customization, ux: nextUx })}
            />
          )}

          {/* 5. ANIMATIONS (16 Toggles + Duration/Delay/Easing/Direction) */}
          {activeTab === 'animations' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#182238] mb-2">Motion Intensity</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['None', 'Subtle', 'Moderate', 'Advanced'] as const).map(level => (
                    <button
                      key={level}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...customization,
                          animations: {
                            ...customization.animations,
                            intensity: level,
                            durationMs: level === 'None' ? 0 : level === 'Subtle' ? 220 : level === 'Moderate' ? 420 : 640
                          }
                        })
                      }
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                        customization.animations.intensity === level
                          ? 'bg-[#182238] text-white border-[#182238]'
                          : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED]">
                <div>
                  <label className="block text-[10px] font-bold text-[#182238] mb-1">
                    Duration ({customization.animations.durationMs ?? 420}ms)
                  </label>
                  <input
                    type="range"
                    aria-label="Animation Duration"
                    min={100}
                    max={1200}
                    step={20}
                    value={customization.animations.durationMs ?? 420}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        animations: { ...customization.animations, durationMs: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#182238] mb-1">
                    Delay ({customization.animations.delayMs ?? 0}ms)
                  </label>
                  <input
                    type="range"
                    aria-label="Animation Delay"
                    min={0}
                    max={400}
                    step={20}
                    value={customization.animations.delayMs ?? 0}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        animations: { ...customization.animations, delayMs: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-[#8B7CF6]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#182238] mb-1">Easing</label>
                  <select
                    aria-label="Animation Easing"
                    value={customization.animations.easing || 'cubic-bezier(0.16, 1, 0.3, 1)'}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        animations: { ...customization.animations, easing: e.target.value }
                      })
                    }
                    className="w-full bg-white border border-[#E8E7ED] rounded-lg px-2 py-1 text-[11px]"
                  >
                    <option value="cubic-bezier(0.16, 1, 0.3, 1)">Smooth Out</option>
                    <option value="ease-in-out">Ease In Out</option>
                    <option value="cubic-bezier(0.34, 1.56, 0.64, 1)">Spring Bounce</option>
                    <option value="linear">Linear</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#182238] mb-1">Direction</label>
                  <select
                    aria-label="Animation Direction"
                    value={customization.animations.direction || 'up'}
                    onChange={(e) =>
                      onChange({
                        ...customization,
                        animations: { ...customization.animations, direction: e.target.value as any }
                      })
                    }
                    className="w-full bg-white border border-[#E8E7ED] rounded-lg px-2 py-1 text-[11px]"
                  >
                    <option value="up">Slide Up</option>
                    <option value="down">Slide Down</option>
                    <option value="left">Slide Left</option>
                    <option value="right">Slide Right</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['fadeEffects', 'Fade In'],
                    ['slideEffects', 'Slide In'],
                    ['scaleIn', 'Scale In'],
                    ['scrollReveals', 'Scroll Reveal'],
                    ['staggered', 'Staggered Animation'],
                    ['parallax', 'Parallax'],
                    ['hoverAnimations', 'Hover Animation'],
                    ['buttonInteractions', 'Button Animation'],
                    ['cardAnimations', 'Card Animation'],
                    ['pageTransitions', 'Page Transitions'],
                    ['backgroundMotion', 'Animated Background'],
                    ['gradientAnimation', 'Gradient Animation'],
                    ['threeDEffects', '3D Elements'],
                    ['particleEffects', 'Particle Effects'],
                    ['floatingElements', 'Floating Elements'],
                    ['motionGraphics', 'Motion Graphics']
                  ] as const
                ).map(([key, label]) => {
                  const enabled = Boolean((customization.animations as any)[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...customization,
                          animations: { ...customization.animations, [key]: !enabled }
                        })
                      }
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
                        enabled ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]' : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                      }`}
                    >
                      <span>{label}</span>
                      <span className="text-[10px]">{enabled ? 'ON' : 'OFF'}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-center justify-between gap-3">
                <div className="text-xs font-semibold text-[#182238]">
                  Motion Level: <span className="text-[#5B4BC4]">{customization.animations.intensity}</span>
                </div>
                <Button size="xs" variant="secondary" onClick={() => setAnimDemoPulse(p => p + 1)}>
                  Replay Preview Animations
                </Button>
              </div>
            </div>
          )}

          {/* 6. TECHNOLOGY STACK */}
          {activeTab === 'stack' && (
            <div className="space-y-4">
              {compatibilityIssues.length > 0 && (
                <div className="space-y-2">
                  {compatibilityIssues.map((issue, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        issue.severity === 'error'
                          ? 'bg-[#FCEEEF] border-[#F7C6CB] text-[#9B2934]'
                          : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{issue.message}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>{issue.suggestion}</span>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            onChange({
                              ...customization,
                              techStack: { ...customization.techStack, ...issue.patch }
                            })
                          }
                        >
                          Apply Compatible Fix
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    key: 'frontend',
                    label: 'Frontend Framework',
                    options: ['React', 'Next.js', 'Vue', 'Nuxt', 'Angular', 'Svelte', 'SvelteKit']
                  },
                  { key: 'language', label: 'Programming Language', options: ['TypeScript', 'JavaScript'] },
                  {
                    key: 'backend',
                    label: 'Backend Runtime',
                    options: ['Node.js', 'Express', 'NestJS', 'Python', 'FastAPI', 'Django', 'None']
                  },
                  {
                    key: 'database',
                    label: 'Database',
                    options: ['SQLite', 'PostgreSQL', 'MySQL', 'MongoDB', 'Supabase', 'None']
                  },
                  {
                    key: 'styling',
                    label: 'Styling System',
                    options: ['Tailwind CSS', 'CSS', 'Standard CSS', 'CSS Modules', 'Styled Components']
                  },
                  { key: 'auth', label: 'Authentication', options: ['Email/password', 'Google OAuth', 'None'] },
                  {
                    key: 'deployment',
                    label: 'Deployment Target',
                    options: ['Docker', 'Vercel', 'Netlify', 'Render', 'Railway', 'Node Server']
                  },
                  {
                    key: 'contentLanguage',
                    label: 'Website Content Language (UI Copy)',
                    options: ['English', 'Tamil', 'Hindi', 'Multilingual']
                  }
                ].map(item => (
                  <div key={item.key} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#182238]">{item.label}</label>
                    <select
                      aria-label={item.label}
                      value={(customization.techStack as any)[item.key]}
                      onChange={(e) =>
                        onChange({
                          ...customization,
                          techStack: { ...customization.techStack, [item.key]: e.target.value }
                        })
                      }
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    >
                      {item.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. CHOOSE YOUR WEBSITE PAGES */}
          {activeTab === 'pages' && (
            <CustomizePagesPanel
              spec={spec}
              pages={customization.pages}
              recommendedPages={recommended.pages}
              onChange={(nextPages) => onChange({ ...customization, pages: nextPages })}
            />
          )}

          {/* 8. CHOOSE YOUR WEBSITE FEATURES */}
          {activeTab === 'features' && (
            <CustomizeFeaturesPanel
              features={customization.features || recommended.features || []}
              onChange={(nextFeatures) => onChange({ ...customization, features: nextFeatures })}
            />
          )}

          {/* 9. SEO & TECHNICAL METADATA */}
          {activeTab === 'seo' && (() => {
            const seo = customization.seo || recommended.seo!;
            const updateSeo = (patch: Partial<typeof seo>) =>
              onChange({ ...customization, seo: { ...seo, ...patch } });
            return (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Search Result Snippet Preview</div>
                  <div className="text-sm font-bold text-[#1A0DAB] truncate">{seo.siteTitle || spec.websiteName}</div>
                  <div className="text-[11px] text-[#006621] truncate">{seo.canonicalUrl || 'https://example.com'}</div>
                  <p className="text-xs text-[#545454] line-clamp-2">{seo.metaDescription || spec.purpose}</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                      <label htmlFor="bx-seo-title">Website Title (&lt;title&gt;)</label>
                      <span className="text-[#657087]">{(seo.siteTitle || '').length} chars</span>
                    </div>
                    <input
                      id="bx-seo-title"
                      type="text"
                      value={seo.siteTitle}
                      onChange={(e) => updateSeo({ siteTitle: e.target.value })}
                      placeholder={spec.websiteName}
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
                      <label htmlFor="bx-seo-desc">Meta Description</label>
                      <span className={(seo.metaDescription || '').length > 165 ? 'text-[#D89A42]' : 'text-[#657087]'}>
                        {(seo.metaDescription || '').length} / 160 chars
                      </span>
                    </div>
                    <textarea
                      id="bx-seo-desc"
                      rows={3}
                      value={seo.metaDescription}
                      onChange={(e) => updateSeo({ metaDescription: e.target.value })}
                      placeholder="Concise summary describing this website for search engines and Open Graph shares..."
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bx-seo-keywords" className="block text-[11px] font-semibold text-[#182238] mb-1">
                      Primary Keywords (comma-separated)
                    </label>
                    <input
                      id="bx-seo-keywords"
                      type="text"
                      value={(seo.keywords || []).join(', ')}
                      onChange={(e) =>
                        updateSeo({
                          keywords: e.target.value
                            .split(',')
                            .map((k) => k.trim())
                            .filter(Boolean)
                        })
                      }
                      placeholder="e.g. artisan coffee, specialty beans, pour over"
                      className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bx-seo-canonical" className="block text-[11px] font-semibold text-[#182238] mb-1">
                        Canonical Base URL
                      </label>
                      <input
                        id="bx-seo-canonical"
                        type="url"
                        value={seo.canonicalUrl}
                        onChange={(e) => updateSeo({ canonicalUrl: e.target.value })}
                        placeholder="https://yourdomain.com"
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                      />
                    </div>
                    <div>
                      <label htmlFor="bx-seo-ogimage" className="block text-[11px] font-semibold text-[#182238] mb-1">
                        Social Sharing Image (og:image)
                      </label>
                      <input
                        id="bx-seo-ogimage"
                        type="text"
                        value={seo.socialImageUrl}
                        onChange={(e) => updateSeo({ socialImageUrl: e.target.value })}
                        placeholder="/brand-mark.svg"
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bx-seo-schema" className="block text-[11px] font-semibold text-[#182238] mb-1">
                        JSON-LD Schema Type
                      </label>
                      <select
                        id="bx-seo-schema"
                        value={seo.structuredDataType}
                        onChange={(e) => updateSeo({ structuredDataType: e.target.value as any })}
                        className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
                      >
                        <option value="Auto">Auto ({spec.category} Match)</option>
                        <option value="Organization">Organization</option>
                        <option value="WebSite">WebSite</option>
                        <option value="Product">Product / Store</option>
                        <option value="Course">EducationalOrganization / Course</option>
                        <option value="Blog">Blog</option>
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-[#182238] mb-1">
                        Search Engine Indexing
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSeo({ allowIndexing: !seo.allowIndexing })}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                          seo.allowIndexing
                            ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
                            : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
                        }`}
                      >
                        <span>{seo.allowIndexing ? 'Index & Follow (robots.txt Allow)' : 'Noindex (Staging Mode)'}</span>
                        <span>{seo.allowIndexing ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </Card>

        {/* Live Design System Preview (Right Sticky) */}
        <div className={`${mobilePane === 'preview' ? 'block' : 'hidden xl:block'} xl:col-span-6 xl:sticky xl:top-6 h-[700px]`}>
          <LiveDesignPreview
            spec={spec}
            customization={customization}
            externalReplayTick={animDemoPulse}
          />
        </div>
      </div>
    </div>
  );
};
