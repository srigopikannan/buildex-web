import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Undo2,
  Redo2,
  Save,
  Eye,
  Sliders,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  LayoutGrid,
  MessageSquare
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { LiveDesignPreview } from './LiveDesignPreview';
import { CustomizePagesPanel } from './CustomizePagesPanel';
import { CustomizeFeaturesPanel } from './CustomizeFeaturesPanel';
import { CustomizeInteractionsPanel } from './CustomizeInteractionsPanel';
import { CustomizeTypographyPanel } from './CustomizeTypographyPanel';
import { CustomizeColoursPanel } from './CustomizeColoursPanel';
import { DesignSystemGallery } from './DesignSystemGallery';
import { AiDesignAssistantPanel } from './AiDesignAssistantPanel';
import { DesignQualityPanel } from './DesignQualityPanel';
import { DragDropLayoutPanel } from './DragDropLayoutPanel';
import { analyzeDesignQuality } from '../../../shared/design-quality';
import {
  ensureGoogleFontsLoaded,
  getDefaultInteractionGroups,
  getDefaultLayoutSections,
  getRecommendedCustomization,
  normalizeCustomization,
  validateTechCompatibility
} from '../../styles/tokens';
import type {
  BuildexCustomization,
  LayoutSectionConfig,
  ProjectSpecification,
  SectionLayoutMode,
  WebsitePagePlan
} from '../../types/buildex';

export type CategoryTabId =
  | 'typography'
  | 'colours'
  | 'ui'
  | 'layout'
  | 'ux'
  | 'animations'
  | 'stack'
  | 'pages'
  | 'features'
  | 'seo';

type RightPanelMode = 'manual' | 'ai' | 'quality';

interface StepCustomizeProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  pagePlan?: WebsitePagePlan;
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

export const StepCustomize: React.FC<StepCustomizeProps> = ({
  spec,
  customization: rawCustomization,
  pagePlan,
  initialTab = 'colours',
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
  const customization = useMemo(
    () => normalizeCustomization(rawCustomization, spec),
    [rawCustomization, spec]
  );

  // Capture initial design snapshot for Before/After comparison in LiveDesignPreview
  const baselineRef = useRef<BuildexCustomization | null>(null);
  if (!baselineRef.current) {
    baselineRef.current = JSON.parse(JSON.stringify(customization));
  }

  const [activeTab, setActiveTab] = useState<CategoryTabId>(initialTab);
  const [rightMode, setRightMode] = useState<RightPanelMode>('manual');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<'sections' | 'pages'>('sections');
  const [mobilePane, setMobilePane] = useState<'controls' | 'preview' | 'sections'>('preview');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    customization.layoutSections?.[0]?.id || null
  );
  const [inspectMode, setInspectMode] = useState(true);
  const [animDemoPulse, setAnimDemoPulse] = useState(0);

  const recommended = useMemo(() => getRecommendedCustomization(spec.category, spec), [spec]);
  const compatibilityIssues = useMemo(
    () => validateTechCompatibility(customization.techStack),
    [customization.techStack]
  );
  const defaultInteractionGroups = useMemo(
    () => getDefaultInteractionGroups(spec.category),
    [spec.category]
  );
  const qualityReport = useMemo(
    () => analyzeDesignQuality(spec, customization),
    [spec, customization]
  );

  const layoutSections = useMemo(
    () =>
      Array.isArray(customization.layoutSections) && customization.layoutSections.length > 0
        ? customization.layoutSections
        : getDefaultLayoutSections(spec.category, spec),
    [customization.layoutSections, spec]
  );

  const selectedSection = useMemo(
    () => layoutSections.find((s) => s.id === selectedSectionId) || layoutSections[0] || null,
    [layoutSections, selectedSectionId]
  );

  // Load selected Google Fonts dynamically into parent frame
  useEffect(() => {
    const t = customization.typography;
    ensureGoogleFontsLoaded([
      t.headingFont,
      t.displayFont || t.headingFont,
      t.subheadingFont,
      t.bodyFont,
      t.navFont,
      t.buttonFont,
      t.labelFont,
      t.captionFont
    ]);
  }, [
    customization.typography.headingFont,
    customization.typography.displayFont,
    customization.typography.subheadingFont,
    customization.typography.bodyFont,
    customization.typography.navFont,
    customization.typography.buttonFont,
    customization.typography.labelFont,
    customization.typography.captionFont
  ]);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const categories: Array<{ id: CategoryTabId; label: string; icon: any }> = [
    { id: 'colours', label: 'Colours', icon: Palette },
    { id: 'typography', label: 'Fonts', icon: Type },
    { id: 'ui', label: 'UI System', icon: Layout },
    { id: 'layout', label: 'Section', icon: LayoutGrid },
    { id: 'ux', label: 'UX', icon: MousePointerClick },
    { id: 'animations', label: 'Motion', icon: Sparkles },
    { id: 'pages', label: 'Pages', icon: FileStack },
    { id: 'features', label: 'Features', icon: CheckSquare },
    { id: 'stack', label: 'Stack', icon: Cpu },
    { id: 'seo', label: 'SEO', icon: Search }
  ];

  const handleSelectSection = (id: string) => {
    setSelectedSectionId(id);
    setRightMode('manual');
    setActiveTab('layout');
    setRightOpen(true);
  };

  const updateSelectedSection = (patch: Partial<LayoutSectionConfig>) => {
    if (!selectedSection) return;
    const nextSections = layoutSections.map((s) =>
      s.id === selectedSection.id ? { ...s, ...patch } : s
    );
    onChange({ ...customization, layoutSections: nextSections });
  };

  const applyAiRecommendedForTab = () => {
    const keyMap: Record<CategoryTabId, keyof BuildexCustomization> = {
      typography: 'typography',
      colours: 'colours',
      ui: 'uiDesign',
      layout: 'layoutSections',
      ux: 'ux',
      animations: 'animations',
      stack: 'techStack',
      pages: 'pages',
      features: 'features',
      seo: 'seo'
    };
    const k = keyMap[activeTab];
    if (k === 'pages') {
      const userAdded = customization.pages.filter((p) => p.enabled);
      const map = new Map(userAdded.map((p) => [p.slug, p]));
      for (const rp of recommended.pages) {
        if (!map.has(rp.slug)) map.set(rp.slug, { ...rp, enabled: true, recommended: true });
      }
      onChange({ ...customization, pages: Array.from(map.values()) });
      return;
    }
    if (k === 'layoutSections') {
      onChange({ ...customization, layoutSections: getDefaultLayoutSections(spec.category, spec) });
      return;
    }
    onChange({ ...customization, [k]: recommended[k] });
  };

  const hasBlockingStackError = compatibilityIssues.some((i) => i.severity === 'error');

  const centerColSpan =
    leftOpen && rightOpen
      ? 'xl:col-span-6'
      : leftOpen || rightOpen
      ? 'xl:col-span-8'
      : 'xl:col-span-12';

  return (
    <div className="w-full space-y-4">
      {/* Studio Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-[#E8E7ED] rounded-2xl px-4 py-3 shadow-xs">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#182238] truncate">
              {spec.websiteName} Design Studio
            </h2>
            <Badge tone="copper">{spec.category}</Badge>
            <button
              type="button"
              onClick={() => {
                setRightMode('quality');
                setRightOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] hover:brightness-95 transition"
              title="Open Design Quality Analyzer"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Quality {qualityReport.overallScore}/100</span>
            </button>
            {saveStatus === 'saving' && <Badge tone="warning">Saving...</Badge>}
            {saveStatus === 'saved' && <Badge tone="success">Saved</Badge>}
            {saveStatus === 'error' && <Badge tone="error">Save failed</Badge>}
          </div>
          <p className="text-[11px] text-[#657087] mt-0.5">
            Switch freely between AI Design Mode, Manual Editor, and Drag-and-Drop Layout. Unrelated settings are always preserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            title={leftOpen ? 'Collapse left panel' : 'Expand left panel'}
            className="hidden xl:inline-flex p-2 rounded-xl border border-[#E8E7ED] bg-[#F8F7F4] text-[#182238] hover:border-[#8B7CF6]"
          >
            {leftOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            title={rightOpen ? 'Collapse right panel' : 'Expand right panel'}
            className="hidden xl:inline-flex p-2 rounded-xl border border-[#E8E7ED] bg-[#F8F7F4] text-[#182238] hover:border-[#8B7CF6]"
          >
            {rightOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          </button>

          <Button variant="outline" size="xs" onClick={onBack} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Back
          </Button>
          <Button variant="outline" size="xs" disabled={!canUndo} onClick={onUndo} leftIcon={<Undo2 className="w-3.5 h-3.5" />} title="Undo (Ctrl+Z)">
            Undo
          </Button>
          <Button variant="outline" size="xs" disabled={!canRedo} onClick={onRedo} leftIcon={<Redo2 className="w-3.5 h-3.5" />} title="Redo (Ctrl+Shift+Z)">
            Redo
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onChange(getRecommendedCustomization(spec.category, spec))}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            title="Reset all settings"
          >
            Reset
          </Button>
          <Button variant="secondary" size="xs" onClick={onManualSave} leftIcon={<Save className="w-3.5 h-3.5" />}>
            Save
          </Button>
          <Button
            variant="primary"
            size="xs"
            disabled={hasBlockingStackError}
            onClick={onNext}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Review &amp; Export
          </Button>
        </div>
      </div>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="xl:hidden flex gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E8E7ED]">
        {[
          { id: 'sections', label: 'Layout', icon: LayoutGrid },
          { id: 'preview', label: 'Preview', icon: Eye },
          { id: 'controls', label: 'Customize / AI', icon: Sliders }
        ].map((pane) => {
          const Icon = pane.icon;
          return (
            <button
              key={pane.id}
              type="button"
              onClick={() => setMobilePane(pane.id as any)}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                mobilePane === pane.id ? 'bg-[#182238] text-white' : 'text-[#657087]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{pane.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3-PANEL VISUAL DESIGN WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Drag-and-Drop Sections + Pages */}
        {leftOpen && (
          <Card
            padding="sm"
            className={`${
              mobilePane === 'sections' ? 'block' : 'hidden xl:block'
            } xl:col-span-2 space-y-3 max-h-[760px] overflow-y-auto`}
          >
            <div className="grid grid-cols-2 gap-1 bg-[#F8F7F4] p-0.5 rounded-xl border border-[#E8E7ED]">
              <button
                type="button"
                onClick={() => setLeftTab('sections')}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition ${
                  leftTab === 'sections' ? 'bg-[#182238] text-white' : 'text-[#657087]'
                }`}
              >
                Sections
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('pages')}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition ${
                  leftTab === 'pages' ? 'bg-[#182238] text-white' : 'text-[#657087]'
                }`}
              >
                Pages ({customization.pages.filter((p) => p.enabled).length})
              </button>
            </div>

            {leftTab === 'sections' ? (
              <DragDropLayoutPanel
                sections={layoutSections}
                selectedSectionId={selectedSectionId}
                onSelectSection={handleSelectSection}
                onChangeSections={(nextSections) =>
                  onChange({ ...customization, layoutSections: nextSections })
                }
              />
            ) : (
              <div className="space-y-1.5">
                {customization.pages
                  .filter((p) => p.enabled)
                  .map((pg) => (
                    <div
                      key={pg.id}
                      className="p-2 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-0.5"
                    >
                      <div className="text-[11px] font-bold text-[#182238] truncate">{pg.name}</div>
                      <div className="text-[9px] font-mono-code text-[#657087] truncate">{pg.slug}</div>
                    </div>
                  ))}
                <button
                  type="button"
                  onClick={() => {
                    setRightMode('manual');
                    setActiveTab('pages');
                    setRightOpen(true);
                  }}
                  className="w-full py-1.5 rounded-xl border border-[#8B7CF6]/40 bg-[#F1EFFA] text-[10px] font-bold text-[#5B4BC4] hover:bg-[#8B7CF6] hover:text-white transition"
                >
                  Manage All Pages
                </button>
              </div>
            )}
          </Card>
        )}

        {/* CENTER WORKSPACE: Live Interactive Website Preview */}
        <div
          className={`${
            mobilePane === 'preview' ? 'block' : 'hidden xl:block'
          } ${centerColSpan} h-[720px] min-w-0`}
        >
          <LiveDesignPreview
            spec={spec}
            customization={customization}
            pagePlan={pagePlan}
            baselineCustomization={baselineRef.current}
            externalReplayTick={animDemoPulse}
            selectedSectionId={selectedSectionId}
            inspectMode={inspectMode}
            onToggleInspectMode={() => setInspectMode((v) => !v)}
            onSelectSection={handleSelectSection}
          />
        </div>

        {/* RIGHT PANEL: AI Design Mode | Manual Design Editor | Quality Analyzer */}
        {rightOpen && (
          <Card
            padding="sm"
            className={`${
              mobilePane === 'controls' ? 'block' : 'hidden xl:block'
            } xl:col-span-4 space-y-3 max-h-[760px] overflow-y-auto`}
          >
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 bg-[#F8F7F4] p-1 rounded-xl border border-[#E8E7ED]">
              <button
                type="button"
                onClick={() => setRightMode('ai')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                  rightMode === 'ai' ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                }`}
              >
                <MessageSquare className="w-3 h-3" />
                <span>AI Mode</span>
              </button>
              <button
                type="button"
                onClick={() => setRightMode('manual')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                  rightMode === 'manual' ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                }`}
              >
                <Sliders className="w-3 h-3" />
                <span>Manual</span>
              </button>
              <button
                type="button"
                onClick={() => setRightMode('quality')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                  rightMode === 'quality' ? 'bg-[#182238] text-white' : 'text-[#657087] hover:text-[#182238]'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                <span>Quality</span>
              </button>
            </div>

            {rightMode === 'ai' && (
              <AiDesignAssistantPanel
                spec={spec}
                customization={customization}
                canUndo={canUndo}
                canRedo={canRedo}
                onApplyChange={onChange}
                onUndo={onUndo}
                onRedo={onRedo}
              />
            )}

            {rightMode === 'quality' && (
              <DesignQualityPanel
                spec={spec}
                customization={customization}
                onApplyFixes={(next) => onChange(next)}
              />
            )}

            {rightMode === 'manual' && (
              <div className="space-y-4">
                {/* Manual Editor Category Pills */}
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => {
                    const Icon = cat.icon;
                    const active = activeTab === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveTab(cat.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition ${
                          active
                            ? 'bg-[#8B7CF6] text-white'
                            : 'bg-[#F8F7F4] border border-[#E8E7ED] text-[#657087] hover:text-[#182238]'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-b border-[#E8E7ED] pb-2">
                  <span className="text-xs font-bold text-[#182238]">
                    {categories.find((c) => c.id === activeTab)?.label}
                  </span>
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={applyAiRecommendedForTab}
                    leftIcon={<Wand2 className="w-3 h-3" />}
                  >
                    AI Recommended
                  </Button>
                </div>

                {/* ADVANCED COLOURS & MULTI-STOP GRADIENTS (now properly wired!) */}
                {activeTab === 'colours' && (
                  <CustomizeColoursPanel
                    colours={customization.colours}
                    recommendedColours={recommended.colours}
                    onChange={(nextColours) => onChange({ ...customization, colours: nextColours })}
                  />
                )}

                {/* SEARCHABLE TYPOGRAPHY EDITOR (now properly wired!) */}
                {activeTab === 'typography' && (
                  <CustomizeTypographyPanel
                    websiteName={spec.websiteName}
                    typography={customization.typography}
                    recommendedTypography={recommended.typography}
                    colours={customization.colours}
                    contentAlignment={customization.uiDesign.contentAlignment}
                    onChange={(nextTypography, nextAlignment) =>
                      onChange({
                        ...customization,
                        typography: nextTypography,
                        uiDesign: nextAlignment
                          ? { ...customization.uiDesign, contentAlignment: nextAlignment }
                          : customization.uiDesign
                      })
                    }
                  />
                )}

                {/* SECTION & LAYOUT INSPECTOR (for dragged sections!) */}
                {activeTab === 'layout' && (
                  <div className="space-y-3">
                    {!selectedSection ? (
                      <div className="text-xs text-[#657087]">Select a section from the left panel or preview.</div>
                    ) : (
                      <>
                        <div className="p-3 rounded-xl bg-[#F1EFFA] border border-[#8B7CF6]/25 flex items-center justify-between">
                          <div>
                            <div className="text-[10px] font-bold uppercase text-[#5B4BC4]">Editing Section</div>
                            <div className="text-xs font-bold text-[#182238]">{selectedSection.title}</div>
                          </div>
                          <Badge tone="lavender">{selectedSection.type}</Badge>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#182238] mb-1">Heading / Title</label>
                          <input
                            type="text"
                            value={selectedSection.title}
                            onChange={(e) => updateSelectedSection({ title: e.target.value })}
                            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#182238] mb-1">Subtitle / Copy</label>
                          <textarea
                            rows={2}
                            value={selectedSection.subtitle || ''}
                            onChange={(e) => updateSelectedSection({ subtitle: e.target.value })}
                            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#182238] mb-1">Layout Mode</label>
                            <select
                              value={selectedSection.layoutMode}
                              onChange={(e) =>
                                updateSelectedSection({ layoutMode: e.target.value as SectionLayoutMode })
                              }
                              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-2 text-xs"
                            >
                              {[
                                'container',
                                'full-width',
                                '2-column',
                                '3-column',
                                'split-screen',
                                'grid',
                                'flex-row',
                                'flex-col',
                                'sidebar'
                              ].map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#182238] mb-1">Background Tone</label>
                            <select
                              value={selectedSection.backgroundTone || 'default'}
                              onChange={(e) =>
                                updateSelectedSection({
                                  backgroundTone: e.target.value as any,
                                  useGradient: e.target.value === 'gradient'
                                })
                              }
                              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-2 text-xs"
                            >
                              <option value="default">Default Canvas</option>
                              <option value="surface">Surface Card</option>
                              <option value="secondary">Secondary Tint</option>
                              <option value="primary">Primary Solid</option>
                              <option value="gradient">Custom Gradient</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#182238] mb-1">Padding</label>
                            <select
                              value={selectedSection.padding}
                              onChange={(e) => updateSelectedSection({ padding: e.target.value as any })}
                              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-2 text-xs"
                            >
                              <option value="compact">Compact</option>
                              <option value="balanced">Balanced</option>
                              <option value="spacious">Spacious</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#182238] mb-1">Alignment</label>
                            <select
                              value={selectedSection.alignment || 'left'}
                              onChange={(e) => updateSelectedSection({ alignment: e.target.value as any })}
                              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-2 text-xs"
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                            </select>
                          </div>
                        </div>

                        {(selectedSection.type === 'hero' || selectedSection.type === 'cta' || selectedSection.type === 'newsletter') && (
                          <div>
                            <label className="block text-[11px] font-semibold text-[#182238] mb-1">Primary CTA Label</label>
                            <input
                              type="text"
                              value={selectedSection.ctaLabel || ''}
                              onChange={(e) => updateSelectedSection({ ctaLabel: e.target.value })}
                              placeholder="Get Started"
                              className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* UI DESIGN SYSTEM GALLERY */}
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
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { key: 'headerStyle', label: 'Header Style', options: ['Standard', 'Sticky', 'Fixed', 'Transparent', 'Minimal', 'Mega menu', 'Sidebar Navigation'] },
                        { key: 'navigationStyle', label: 'Navigation', options: ['Horizontal', 'Centered', 'Split', 'Drawer', 'Sidebar'] },
                        { key: 'heroLayout', label: 'Hero Layout', options: ['Centered', 'Split screen', 'Full image', 'Full video', 'Text and illustration', 'Dashboard preview', 'Product showcase', 'Animated hero'] },
                        { key: 'buttonStyle', label: 'Button Style', options: ['Rounded', 'Pill', 'Square', 'Outlined', 'Solid', 'Gradient', 'Icon buttons'] },
                        { key: 'cardStyle', label: 'Card Style', options: ['Flat', 'Rounded', 'Glass', 'Shadow', 'Border', 'Floating', 'Bento cards'] },
                        { key: 'borderRadius', label: 'Radius', options: ['none', 'sm', 'md', 'xl', 'full'] },
                        { key: 'shadowIntensity', label: 'Shadow', options: ['none', 'soft', 'elevated'] },
                        { key: 'gridStructure', label: 'Grid', options: ['1-column', '2-column', '3-column', '4-column', 'bento'] },
                        { key: 'spacing', label: 'Spacing', options: ['compact', 'balanced', 'spacious'] },
                        { key: 'containerWidth', label: 'Container', options: ['max-w-5xl', 'max-w-6xl', 'max-w-7xl'] }
                      ].map((cfg) => (
                        <div key={cfg.key} className="space-y-1">
                          <label className="block text-[10px] font-semibold text-[#182238]">{cfg.label}</label>
                          <select
                            value={(customization.uiDesign as any)[cfg.key] || cfg.options[0]}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextUi: any = { ...customization.uiDesign, [cfg.key]: val };
                              if (cfg.key === 'headerStyle' && val === 'Sidebar Navigation') {
                                nextUi.navigationStyle = 'Sidebar';
                              }
                              onChange({ ...customization, uiDesign: nextUi });
                            }}
                            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-1.5 text-xs"
                          >
                            {cfg.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* UX INTERACTIONS */}
                {activeTab === 'ux' && (
                  <CustomizeInteractionsPanel
                    ux={customization.ux}
                    defaultGroups={defaultInteractionGroups}
                    onChange={(nextUx) => onChange({ ...customization, ux: nextUx })}
                  />
                )}

                {/* ANIMATIONS & TRANSITIONS */}
                {activeTab === 'animations' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['None', 'Subtle', 'Moderate', 'Advanced'] as const).map((level) => (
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
                          className={`py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                            customization.animations.intensity === level
                              ? 'bg-[#182238] text-white border-[#182238]'
                              : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]">
                      <div>
                        <label className="block text-[10px] font-bold mb-1">
                          Duration ({customization.animations.durationMs ?? 420}ms)
                        </label>
                        <input
                          type="range"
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
                        <label className="block text-[10px] font-bold mb-1">
                          Delay ({customization.animations.delayMs ?? 0}ms)
                        </label>
                        <input
                          type="range"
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
                        <label className="block text-[10px] font-bold mb-1">Easing</label>
                        <select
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
                        <label className="block text-[10px] font-bold mb-1">Direction</label>
                        <select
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

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['fadeEffects', 'Fade In'],
                          ['slideEffects', 'Slide In'],
                          ['scaleIn', 'Scale In'],
                          ['scrollReveals', 'Scroll Reveal'],
                          ['hoverAnimations', 'Hover Effect'],
                          ['buttonInteractions', 'Button Motion'],
                          ['cardAnimations', 'Card Motion'],
                          ['pageTransitions', 'Page Switch'],
                          ['staggered', 'Staggered'],
                          ['gradientAnimation', 'Gradient Pan'],
                          ['floatingElements', 'Floating UI'],
                          ['threeDEffects', '3D Tilt']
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
                            className={`p-2 rounded-xl border flex items-center justify-between text-[11px] font-semibold ${
                              enabled
                                ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]'
                                : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                            }`}
                          >
                            <span>{label}</span>
                            <span className="text-[9px]">{enabled ? 'ON' : 'OFF'}</span>
                          </button>
                        );
                      })}
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      onClick={() => setAnimDemoPulse((p) => p + 1)}
                    >
                      Replay Animations in Live Preview
                    </Button>
                  </div>
                )}

                {/* PAGES */}
                {activeTab === 'pages' && (
                  <CustomizePagesPanel
                    spec={spec}
                    pages={customization.pages}
                    recommendedPages={recommended.pages}
                    onChange={(nextPages) => onChange({ ...customization, pages: nextPages })}
                  />
                )}

                {/* FEATURES */}
                {activeTab === 'features' && (
                  <CustomizeFeaturesPanel
                    features={customization.features || recommended.features || []}
                    onChange={(nextFeatures) => onChange({ ...customization, features: nextFeatures })}
                  />
                )}

                {/* TECHNOLOGY STACK */}
                {activeTab === 'stack' && (
                  <div className="space-y-3">
                    {compatibilityIssues.map((issue, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                          issue.severity === 'error'
                            ? 'bg-[#FCEEEF] border-[#F7C6CB] text-[#9B2934]'
                            : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{issue.message}</span>
                        </div>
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
                          Apply Fix
                        </Button>
                      </div>
                    ))}
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { key: 'frontend', label: 'Frontend', options: ['React', 'Next.js', 'Vue', 'Nuxt', 'Angular', 'Svelte', 'SvelteKit'] },
                        { key: 'language', label: 'Language', options: ['TypeScript', 'JavaScript'] },
                        { key: 'backend', label: 'Backend', options: ['Node.js', 'Express', 'NestJS', 'Python', 'FastAPI', 'Django', 'None'] },
                        { key: 'database', label: 'Database', options: ['SQLite', 'PostgreSQL', 'MySQL', 'MongoDB', 'Supabase', 'None'] },
                        { key: 'styling', label: 'Styling', options: ['Tailwind CSS', 'CSS', 'Standard CSS', 'CSS Modules', 'Styled Components'] },
                        { key: 'auth', label: 'Auth', options: ['Email/password', 'Google OAuth', 'None'] },
                        { key: 'deployment', label: 'Deploy', options: ['Docker', 'Vercel', 'Netlify', 'Render', 'Railway', 'Node Server'] },
                        { key: 'contentLanguage', label: 'Copy Lang', options: ['English', 'Tamil', 'Hindi', 'Multilingual'] }
                      ].map((item) => (
                        <div key={item.key} className="space-y-1">
                          <label className="block text-[10px] font-semibold text-[#182238]">{item.label}</label>
                          <select
                            value={(customization.techStack as any)[item.key]}
                            onChange={(e) =>
                              onChange({
                                ...customization,
                                techStack: { ...customization.techStack, [item.key]: e.target.value }
                              })
                            }
                            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2.5 py-1.5 text-xs"
                          >
                            {item.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SEO & META */}
                {activeTab === 'seo' && (() => {
                  const seo = customization.seo || recommended.seo!;
                  const updateSeo = (patch: Partial<typeof seo>) =>
                    onChange({ ...customization, seo: { ...seo, ...patch } });
                  return (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Site Title</label>
                        <input
                          type="text"
                          value={seo.siteTitle}
                          onChange={(e) => updateSeo({ siteTitle: e.target.value })}
                          className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Meta Description</label>
                        <textarea
                          rows={3}
                          value={seo.metaDescription}
                          onChange={(e) => updateSeo({ metaDescription: e.target.value })}
                          className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Keywords (comma-separated)</label>
                        <input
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
                          className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
};
