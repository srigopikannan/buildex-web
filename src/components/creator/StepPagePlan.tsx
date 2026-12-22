import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Input, Textarea } from '../ui/Input';
import {
  CATEGORY_COMPONENT_LIBRARY,
  generateCategoryPagePlan,
  regeneratePagePlanSafely,
  validatePagePlanConsistency
} from '../../../shared/page-planner';
import type {
  PagePlanSection,
  PlannedPage,
  ProjectSpecification,
  WebsiteAnalysisReport,
  WebsitePagePlan
} from '../../types/buildex';

interface StepPagePlanProps {
  spec: ProjectSpecification;
  pagePlan: WebsitePagePlan;
  referenceAnalysis?: WebsiteAnalysisReport;
  onChange: (nextPlan: WebsitePagePlan) => void;
  onApprove: (approvedPlan: WebsitePagePlan) => void;
  onBack: () => void;
}

function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s ? `/${s}` : '/new-page';
}

export const StepPagePlan: React.FC<StepPagePlanProps> = ({
  spec,
  pagePlan,
  referenceAnalysis,
  onChange,
  onApprove,
  onBack
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    pagePlan.pages.slice(0, 2).forEach((p) => {
      initial[p.id] = true;
    });
    return initial;
  });
  const [newPageName, setNewPageName] = useState('');
  const [newSectionMap, setNewSectionMap] = useState<Record<string, string>>({});
  const [newComponentMap, setNewComponentMap] = useState<Record<string, string>>({});
  const [dragPageIdx, setDragPageIdx] = useState<number | null>(null);
  const [dragSection, setDragSection] = useState<{ pageId: string; idx: number } | null>(null);
  const [regenModalOpen, setRegenModalOpen] = useState(false);

  const consistency = useMemo(() => validatePagePlanConsistency(pagePlan, spec), [pagePlan, spec]);
  const componentSuggestions = CATEGORY_COMPONENT_LIBRARY[spec.category] || CATEGORY_COMPONENT_LIBRARY.Custom;
  const hasManualEdits = pagePlan.pages.some((p) => p.manuallyEdited || p.isCustom);

  const commit = (pages: PlannedPage[], markApproved = false) => {
    onChange({
      ...pagePlan,
      approved: markApproved ? true : false,
      approvedAt: markApproved ? new Date().toISOString() : undefined,
      pages
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updatePage = (pageId: string, patch: Partial<PlannedPage>) => {
    commit(
      pagePlan.pages.map((p) => (p.id === pageId ? { ...p, ...patch, manuallyEdited: true } : p))
    );
  };

  const movePage = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= pagePlan.pages.length || fromIdx === toIdx) return;
    const next = [...pagePlan.pages];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commit(next);
  };

  const duplicatePage = (page: PlannedPage) => {
    const copyName = `${page.name} Copy`;
    const copy: PlannedPage = {
      ...page,
      id: `pp_dup_${Date.now()}`,
      name: copyName,
      slug: `${page.slug === '/' ? '/home' : page.slug}-copy-${pagePlan.pages.length + 1}`,
      isHomepage: false,
      isCustom: true,
      manuallyEdited: true,
      sections: page.sections.map((s, idx) => ({ ...s, id: `sec_dup_${Date.now()}_${idx}`, components: [...s.components] }))
    };
    const next = [...pagePlan.pages, copy];
    setExpandedIds((prev) => ({ ...prev, [copy.id]: true }));
    commit(next);
  };

  const deletePage = (pageId: string) => {
    if (pagePlan.pages.length <= 1) return;
    const remaining = pagePlan.pages.filter((p) => p.id !== pageId);
    if (!remaining.some((p) => p.isHomepage)) remaining[0] = { ...remaining[0], isHomepage: true };
    commit(remaining);
  };

  const handleAddPage = () => {
    const clean = newPageName.trim();
    if (!clean) return;
    const id = `pp_custom_${Date.now()}`;
    const newPage: PlannedPage = {
      id,
      slug: slugify(clean),
      name: clean,
      purpose: `Dedicated ${clean} page for ${spec.websiteName}.`,
      description: `Custom user-added page for ${spec.category} workflows.`,
      isCustom: true,
      manuallyEdited: true,
      navigationGroup: 'primary',
      interactions: ['Interactive section controls'],
      sections: [
        {
          id: `sec_custom_${Date.now()}`,
          name: `${clean} Overview`,
          type: 'custom',
          description: `Primary content section for ${clean}.`,
          components: componentSuggestions.slice(0, 3)
        }
      ]
    };
    setNewPageName('');
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
    commit([...pagePlan.pages, newPage]);
  };

  const addSection = (pageId: string) => {
    const name = (newSectionMap[pageId] || '').trim();
    if (!name) return;
    const sec: PagePlanSection = {
      id: `sec_${Date.now()}`,
      name,
      type: 'custom',
      description: `Custom section added to this page.`,
      components: componentSuggestions.slice(0, 2)
    };
    setNewSectionMap((prev) => ({ ...prev, [pageId]: '' }));
    commit(
      pagePlan.pages.map((p) => (p.id === pageId ? { ...p, manuallyEdited: true, sections: [...p.sections, sec] } : p))
    );
  };

  const removeSection = (pageId: string, secId: string) => {
    commit(
      pagePlan.pages.map((p) =>
        p.id === pageId ? { ...p, manuallyEdited: true, sections: p.sections.filter((s) => s.id !== secId) } : p
      )
    );
  };

  const renameSection = (pageId: string, secId: string, name: string) => {
    commit(
      pagePlan.pages.map((p) =>
        p.id === pageId
          ? { ...p, manuallyEdited: true, sections: p.sections.map((s) => (s.id === secId ? { ...s, name } : s)) }
          : p
      )
    );
  };

  const moveSection = (pageId: string, fromIdx: number, toIdx: number) => {
    commit(
      pagePlan.pages.map((p) => {
        if (p.id !== pageId || toIdx < 0 || toIdx >= p.sections.length || fromIdx === toIdx) return p;
        const arr = [...p.sections];
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(toIdx, 0, moved);
        return { ...p, manuallyEdited: true, sections: arr };
      })
    );
  };

  const addComponent = (pageId: string, secId: string, valueOverride?: string) => {
    const key = `${pageId}:${secId}`;
    const comp = (valueOverride ?? newComponentMap[key] ?? '').trim();
    if (!comp) return;
    if (!valueOverride) setNewComponentMap((prev) => ({ ...prev, [key]: '' }));
    commit(
      pagePlan.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              manuallyEdited: true,
              sections: p.sections.map((s) =>
                s.id === secId && !s.components.includes(comp) ? { ...s, components: [...s.components, comp] } : s
              )
            }
          : p
      )
    );
  };

  const removeComponent = (pageId: string, secId: string, comp: string) => {
    commit(
      pagePlan.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              manuallyEdited: true,
              sections: p.sections.map((s) =>
                s.id === secId ? { ...s, components: s.components.filter((c) => c !== comp) } : s
              )
            }
          : p
      )
    );
  };

  const handleRegenerateClick = () => {
    if (hasManualEdits) {
      setRegenModalOpen(true);
    } else {
      onChange(regeneratePagePlanSafely(pagePlan, spec, referenceAnalysis, false));
    }
  };

  const handleResetToAi = () => {
    onChange(generateCategoryPagePlan(spec, referenceAnalysis, pagePlan.version + 1));
    setRegenModalOpen(false);
  };

  const handleApproveClick = () => {
    if (!consistency.valid) return;
    onApprove({
      ...pagePlan,
      approved: true,
      approvedAt: new Date().toISOString()
    });
  };

  const totalSections = pagePlan.pages.reduce((sum, p) => sum + p.sections.length, 0);
  const totalComponents = pagePlan.pages.reduce(
    (sum, p) => sum + p.sections.reduce((sSum, s) => sSum + s.components.length, 0),
    0
  );

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      {/* Header & Mandatory Approval Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={pagePlan.approved ? 'success' : 'lavender'}>
              {pagePlan.approved ? <CheckCircle2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
              {pagePlan.approved ? 'Approved Page Architecture' : 'AI Page Plan · Approval Required'}
            </Badge>
            <Badge tone="neutral">{spec.category}</Badge>
            <span className="text-[11px] font-medium text-[#657087]">
              {pagePlan.pages.length} Pages · {totalSections} Sections · {totalComponents} Components · v{pagePlan.version}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
            Approve Your Website Architecture
          </h2>
          <p className="text-xs sm:text-sm text-[#657087]">
            Review, reorder, edit, or expand every proposed page, section, and component for <strong>{spec.websiteName}</strong>.
            Design generation stays locked until you approve this plan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onBack} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Back to Requirements
          </Button>
          <Button variant="outline" size="sm" onClick={handleRegenerateClick} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Regenerate Plan
          </Button>
          <Button variant="outline" size="sm" onClick={handleResetToAi} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Reset to AI Suggestions
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!consistency.valid || pagePlan.pages.length === 0}
            onClick={handleApproveClick}
            leftIcon={<ShieldCheck className="w-4 h-4 text-[#A8C5F5]" />}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {pagePlan.approved ? 'Continue to Design Studio' : 'Approve Page Plan'}
          </Button>
        </div>
      </div>

      {/* Category Consistency Banner */}
      <div
        className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
          consistency.valid
            ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
            : 'bg-[#FCEEEF] border-[#F7C6CB] text-[#9B2934]'
        }`}
      >
        {consistency.valid ? (
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1">
          <div className="font-bold">
            {consistency.valid
              ? `Category verified: All ${pagePlan.pages.length} planned pages align with "${spec.category}" (zero unrelated Education/LMS leakage).`
              : 'Category consistency warning — fix the flagged items before approving:'}
          </div>
          {consistency.issues.map((iss, idx) => (
            <div key={idx}>• {iss}</div>
          ))}
        </div>
      </div>

      {/* Hierarchy Legend + Add Page Bar */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#657087]">
          <Layers className="w-4 h-4 text-[#5B4BC4]" />
          <span className="font-semibold text-[#182238]">{spec.websiteName}</span>
          <span>→</span>
          <span>Page</span>
          <span>→</span>
          <span>Section</span>
          <span>→</span>
          <span>Components</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Input
            placeholder="Add new page (e.g. FAQ, Support)..."
            value={newPageName}
            onChange={(e) => setNewPageName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddPage();
              }
            }}
          />
          <Button variant="outline" size="sm" onClick={handleAddPage} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add Page
          </Button>
        </div>
      </Card>

      {/* Regeneration Safeguard Prompt */}
      {regenModalOpen && (
        <Card className="p-4 bg-[#FDF6E9] border-[#F6DFB5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#8E5B13] space-y-0.5">
            <div className="font-bold">You have manually edited or custom pages in this plan.</div>
            <div>Choose whether to keep your custom/edited pages or replace the entire plan with fresh AI suggestions.</div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              size="xs"
              variant="primary"
              onClick={() => {
                onChange(regeneratePagePlanSafely(pagePlan, spec, referenceAnalysis, true));
                setRegenModalOpen(false);
              }}
            >
              Preserve Manual Edits
            </Button>
            <Button size="xs" variant="outline" onClick={handleResetToAi}>
              Replace All
            </Button>
            <Button size="xs" variant="outline" onClick={() => setRegenModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Expandable Editable Page Cards */}
      <div className="space-y-3">
        {pagePlan.pages.map((page, pIdx) => {
          const isOpen = Boolean(expandedIds[page.id]);
          return (
            <Card
              key={page.id}
              className="p-0 overflow-hidden"
              draggable
              onDragStart={() => setDragPageIdx(pIdx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragPageIdx !== null && dragPageIdx !== pIdx) {
                  movePage(dragPageIdx, pIdx);
                }
                setDragPageIdx(null);
              }}
            >
              {/* Page Header Row */}
              <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 bg-[#F8F7F4]/70 border-b border-[#E8E7ED]">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <GripVertical className="w-4 h-4 text-[#8A93A6] cursor-grab shrink-0" />
                  <button
                    type="button"
                    onClick={() => toggleExpand(page.id)}
                    className="flex items-center gap-2 text-left min-w-0 flex-1"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#5B4BC4] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#657087] shrink-0" />
                    )}
                    <span className="text-sm font-bold text-[#182238] truncate">
                      Page {pIdx + 1}: {page.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#657087] hidden sm:inline">{page.slug}</span>
                  </button>
                  {page.isHomepage && <Badge tone="lavender">Homepage</Badge>}
                  {page.manuallyEdited && <Badge tone="neutral">Edited</Badge>}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[11px] text-[#657087] mr-1 hidden md:inline">
                    {page.sections.length} sections
                  </span>
                  <button
                    type="button"
                    title="Move page up"
                    onClick={() => movePage(pIdx, pIdx - 1)}
                    disabled={pIdx === 0}
                    className="p-1.5 rounded-lg hover:bg-white text-[#657087] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Move page down"
                    onClick={() => movePage(pIdx, pIdx + 1)}
                    disabled={pIdx === pagePlan.pages.length - 1}
                    className="p-1.5 rounded-lg hover:bg-white text-[#657087] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Duplicate page"
                    onClick={() => duplicatePage(page)}
                    className="p-1.5 rounded-lg hover:bg-white text-[#657087]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Delete page"
                    disabled={pagePlan.pages.length <= 1}
                    onClick={() => deletePage(page.id)}
                    className="p-1.5 rounded-lg hover:bg-[#FCEEEF] text-[#657087] hover:text-[#D85C67] disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Expanded Editor Body */}
              {isOpen && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Input
                      label="Page Name"
                      value={page.name}
                      onChange={(e) => updatePage(page.id, { name: e.target.value })}
                    />
                    <Input
                      label="Route Slug"
                      value={page.slug}
                      onChange={(e) => updatePage(page.id, { slug: e.target.value })}
                    />
                    <Input
                      label="Page Purpose"
                      value={page.purpose}
                      onChange={(e) => updatePage(page.id, { purpose: e.target.value })}
                    />
                  </div>
                  <Textarea
                    label="Page Description"
                    rows={2}
                    value={page.description}
                    onChange={(e) => updatePage(page.id, { description: e.target.value })}
                  />

                  {/* Sections List with Drag & Drop Reorder */}
                  <div className="space-y-2.5 pt-2 border-t border-[#E8E7ED]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[#5B4BC4]">
                        Sections &amp; Components ({page.sections.length})
                      </h4>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Add section name..."
                          value={newSectionMap[page.id] || ''}
                          onChange={(e) => setNewSectionMap((prev) => ({ ...prev, [page.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSection(page.id);
                            }
                          }}
                          className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-lg px-2.5 py-1 text-xs text-[#182238]"
                        />
                        <Button size="xs" variant="outline" onClick={() => addSection(page.id)} leftIcon={<Plus className="w-3 h-3" />}>
                          Add Section
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {page.sections.map((section, sIdx) => {
                        const compKey = `${page.id}:${section.id}`;
                        return (
                          <div
                            key={section.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragSection({ pageId: page.id, idx: sIdx });
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.stopPropagation();
                              if (dragSection && dragSection.pageId === page.id && dragSection.idx !== sIdx) {
                                moveSection(page.id, dragSection.idx, sIdx);
                              }
                              setDragSection(null);
                            }}
                            className="p-3 rounded-xl border border-[#E8E7ED] bg-white space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <GripVertical className="w-3.5 h-3.5 text-[#8A93A6] cursor-grab shrink-0" />
                                <input
                                  type="text"
                                  value={section.name}
                                  onChange={(e) => renameSection(page.id, section.id, e.target.value)}
                                  className="font-semibold text-xs text-[#182238] bg-transparent border-b border-transparent focus:border-[#8B7CF6] focus:outline-none flex-1 min-w-0"
                                />
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => moveSection(page.id, sIdx, sIdx - 1)}
                                  disabled={sIdx === 0}
                                  className="p-1 text-[#657087] hover:text-[#182238] disabled:opacity-30"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveSection(page.id, sIdx, sIdx + 1)}
                                  disabled={sIdx === page.sections.length - 1}
                                  className="p-1 text-[#657087] hover:text-[#182238] disabled:opacity-30"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeSection(page.id, section.id)}
                                  className="p-1 text-[#657087] hover:text-[#D85C67]"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Component Chips */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {section.components.map((comp) => (
                                <span
                                  key={comp}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F1EFFA] text-[#5B4BC4] text-[11px] font-medium"
                                >
                                  {comp}
                                  <button
                                    type="button"
                                    onClick={() => removeComponent(page.id, section.id, comp)}
                                    className="hover:text-[#D85C67]"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </span>
                              ))}
                              <input
                                type="text"
                                placeholder="+ Component"
                                value={newComponentMap[compKey] || ''}
                                onChange={(e) => setNewComponentMap((prev) => ({ ...prev, [compKey]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addComponent(page.id, section.id);
                                  }
                                }}
                                className="w-28 bg-[#F8F7F4] border border-dashed border-[#D6D3E3] rounded-full px-2 py-0.5 text-[11px] focus:outline-none focus:border-[#8B7CF6]"
                              />
                              <select
                                aria-label="Quick add category component"
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    addComponent(page.id, section.id, e.target.value);
                                    e.target.value = '';
                                  }
                                }}
                                className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-full px-2 py-0.5 text-[10px] text-[#657087]"
                              >
                                <option value="">+ {spec.category} widget</option>
                                {componentSuggestions
                                  .filter((c) => !section.components.includes(c))
                                  .map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Bottom Primary Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8E7ED]">
        <p className="text-xs text-[#657087]">
          Approving this architecture saves it with your project and syncs pages and homepage sections into the Design Studio without altering your fonts, colours, or animations.
        </p>
        <Button
          variant="primary"
          size="lg"
          disabled={!consistency.valid || pagePlan.pages.length === 0}
          onClick={handleApproveClick}
          leftIcon={<ShieldCheck className="w-4 h-4 text-[#A8C5F5]" />}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          {pagePlan.approved ? 'Continue to Design Studio' : 'Approve Page Plan & Customize Design'}
        </Button>
      </div>
    </div>
  );
};
