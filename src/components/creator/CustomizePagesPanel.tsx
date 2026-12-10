import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  GripVertical,
  Home as HomeIcon,
  CheckSquare,
  Square,
  Wand2,
  FileText,
  GraduationCap,
  ShoppingBag,
  Shield,
  LayoutDashboard,
  Users,
  Sparkles,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { EXTENDED_PAGE_CATALOG } from '../../styles/tokens';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input, Textarea } from '../ui/Input';
import type { PageCatalogCategory, ProjectSpecification, WebsitePageItem } from '../../types/buildex';

interface CustomizePagesPanelProps {
  spec: ProjectSpecification;
  pages: WebsitePageItem[];
  recommendedPages: WebsitePageItem[];
  onChange: (nextPages: WebsitePageItem[]) => void;
}

const PAGE_CATEGORIES: Array<'All' | PageCatalogCategory> = [
  'All',
  'Common Website Pages',
  'Authentication Pages',
  'E-commerce Pages',
  'Education and LMS Pages',
  'SaaS and Business Pages',
  'Social and Community Pages',
  'Custom Pages'
];

function getCatIcon(cat?: PageCatalogCategory) {
  if (cat === 'Education and LMS Pages') return <GraduationCap className="w-3.5 h-3.5 text-[#0F766E]" />;
  if (cat === 'E-commerce Pages') return <ShoppingBag className="w-3.5 h-3.5 text-[#B78A68]" />;
  if (cat === 'Authentication Pages') return <Shield className="w-3.5 h-3.5 text-[#5B4BC4]" />;
  if (cat === 'SaaS and Business Pages') return <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" />;
  if (cat === 'Social and Community Pages') return <Users className="w-3.5 h-3.5 text-[#8B7CF6]" />;
  return <FileText className="w-3.5 h-3.5 text-[#657087]" />;
}

export const CustomizePagesPanel: React.FC<CustomizePagesPanelProps> = ({
  spec,
  pages,
  recommendedPages,
  onChange
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PageCatalogCategory>('All');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPurpose, setCustomPurpose] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customSections, setCustomSections] = useState('');
  const [customFeatures, setCustomFeatures] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const recommendedSlugs = useMemo(() => new Set(recommendedPages.map(p => p.slug)), [recommendedPages]);
  const selectedBySlug = useMemo(() => new Map(pages.map(p => [p.slug, p])), [pages]);

  const enabledPages = pages.filter(p => p.enabled);
  const customPagesCount = enabledPages.filter(p => p.isCustom).length;

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXTENDED_PAGE_CATALOG.filter(tpl => {
      const mCat = categoryFilter === 'All' || tpl.category === categoryFilter;
      const mQ =
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.purpose.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q);
      return mCat && mQ;
    });
  }, [search, categoryFilter]);

  const toggleCatalogPage = (tpl: (typeof EXTENDED_PAGE_CATALOG)[number]) => {
    const existing = selectedBySlug.get(tpl.slug);
    if (existing) {
      if (existing.enabled) {
        onChange(pages.map(p => (p.slug === tpl.slug ? { ...p, enabled: false } : p)));
      } else {
        onChange(pages.map(p => (p.slug === tpl.slug ? { ...p, enabled: true } : p)));
      }
      return;
    }

    const nextPage: WebsitePageItem = {
      id: `pg_${Date.now()}_${tpl.slug.replace(/[^a-z0-9]/gi, '')}`,
      slug: tpl.slug,
      name: tpl.name,
      purpose: tpl.purpose,
      description: tpl.purpose,
      category: tpl.category,
      roleScope: tpl.roleScope,
      recommended: recommendedSlugs.has(tpl.slug),
      enabled: true,
      isHomepage: pages.length === 0
    };
    onChange([...pages, nextPage]);
  };

  const handleSelectAllFiltered = () => {
    const map = new Map(pages.map(p => [p.slug, { ...p }]));
    for (const tpl of filteredCatalog) {
      const ex = map.get(tpl.slug);
      if (ex) {
        ex.enabled = true;
      } else {
        map.set(tpl.slug, {
          id: `pg_${tpl.slug.replace(/[^a-z0-9]/gi, '_')}`,
          slug: tpl.slug,
          name: tpl.name,
          purpose: tpl.purpose,
          category: tpl.category,
          roleScope: tpl.roleScope,
          enabled: true
        });
      }
    }
    onChange(Array.from(map.values()));
  };

  const handleDeselectAll = () => {
    onChange(pages.map(p => ({ ...p, enabled: p.isHomepage ? true : false })));
  };

  const handleSelectRecommendedPreserveCustom = () => {
    const map = new Map(pages.map(p => [p.slug, { ...p }]));
    for (const rec of recommendedPages) {
      const ex = map.get(rec.slug);
      if (ex) {
        ex.enabled = true;
        ex.recommended = true;
      } else {
        map.set(rec.slug, { ...rec, enabled: true, recommended: true });
      }
    }
    onChange(Array.from(map.values()));
  };

  const handleAddCustomPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const name = customName.trim();
    let slug = `/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    if (selectedBySlug.has(slug)) slug = `${slug}-${Date.now().toString().slice(-3)}`;

    const newPage: WebsitePageItem = {
      id: `pg_custom_${Date.now()}`,
      slug,
      name,
      purpose: customPurpose.trim() || customDesc.trim() || `Custom page for ${spec.websiteName}`,
      description: customDesc.trim() || customPurpose.trim(),
      sections: customSections.split(',').map(s => s.trim()).filter(Boolean),
      features: customFeatures.split(',').map(s => s.trim()).filter(Boolean),
      category: 'Custom Pages',
      isCustom: true,
      enabled: true,
      isHomepage: enabledPages.length === 0
    };
    onChange([...pages, newPage]);
    setCustomName('');
    setCustomPurpose('');
    setCustomDesc('');
    setCustomSections('');
    setCustomFeatures('');
    setShowCustomForm(false);
  };

  const setHomepage = (id: string) => {
    onChange(pages.map(p => ({ ...p, isHomepage: p.id === id, enabled: p.id === id ? true : p.enabled })));
  };

  const movePage = (from: number, to: number) => {
    if (to < 0 || to >= pages.length) return;
    const next = [...pages];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {/* Summary Header Bar */}
      <div className="p-3.5 rounded-2xl bg-[#F1EFFA]/75 border border-[#E0DBF8] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[#182238]">Choose Your Website Pages</h4>
          <p className="text-[11px] text-[#657087]">
            AI recommendations never remove pages you added. Drag to reorder or mark any page as homepage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <Badge tone="lavender">Selected Pages: {enabledPages.length}</Badge>
          <Badge tone="copper">Custom Pages: {customPagesCount}</Badge>
          <Badge tone="neutral">Estimated Total: {enabledPages.length}</Badge>
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search pages (e.g. Student Dashboard, Cart, Login)..."
            leftIcon={<Search className="w-3.5 h-3.5" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={handleSelectRecommendedPreserveCustom} leftIcon={<Wand2 className="w-3 h-3" />}>
            Select Recommended
          </Button>
          <Button size="xs" variant="outline" onClick={handleSelectAllFiltered}>
            Select All
          </Button>
          <Button size="xs" variant="ghost" onClick={handleDeselectAll}>
            Deselect All
          </Button>
          <Button size="xs" variant="primary" onClick={() => setShowCustomForm(s => !s)} leftIcon={<Plus className="w-3 h-3" />}>
            + Add Custom Page
          </Button>
        </div>
      </div>

      {/* Add Custom Page Form */}
      {showCustomForm && (
        <form onSubmit={handleAddCustomPage} className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#8B7CF6]/40 space-y-3">
          <div className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
            <span>Create Custom Page</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              label="Page Name"
              required
              placeholder="e.g. Research Lab, Exam Timetable"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
            <Input
              label="Page Purpose"
              placeholder="Short purpose (shown in review & navigation)"
              value={customPurpose}
              onChange={(e) => setCustomPurpose(e.target.value)}
            />
          </div>
          <Textarea
            label="Description"
            rows={2}
            placeholder="Describe what content & workflows belong on this page..."
            value={customDesc}
            onChange={(e) => setCustomDesc(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              label="Required Sections (comma-separated)"
              placeholder="e.g. Overview Header, Data Table, Action Drawer"
              value={customSections}
              onChange={(e) => setCustomSections(e.target.value)}
            />
            <Input
              label="Required Features (comma-separated)"
              placeholder="e.g. Filter, Search, Submission Form"
              value={customFeatures}
              onChange={(e) => setCustomFeatures(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" size="xs" variant="outline" onClick={() => setShowCustomForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="xs" variant="primary">
              Save Custom Page
            </Button>
          </div>
        </form>
      )}

      {/* Selected Page Stack (Drag & Drop Reorder, Rename, Homepage Flag) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-[#182238] uppercase tracking-wider">
          Active Project Navigation Order ({enabledPages.length} enabled)
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {pages.map((pg, idx) => (
            <div
              key={pg.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) movePage(dragIndex, idx);
                setDragIndex(null);
              }}
              className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition ${
                pg.enabled ? 'bg-white border-[#E8E7ED]' : 'bg-[#F8F7F4] border-dashed border-[#E8E7ED] opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <GripVertical className="w-3.5 h-3.5 text-[#8A93A6] cursor-grab shrink-0" />
                <input
                  type="checkbox"
                  aria-label={`Include ${pg.name}`}
                  checked={pg.enabled}
                  onChange={() => {
                    const next = [...pages];
                    next[idx] = { ...pg, enabled: !pg.enabled };
                    onChange(next);
                  }}
                  className="accent-[#8B7CF6] w-3.5 h-3.5 shrink-0"
                />
                <input
                  type="text"
                  aria-label={`Rename ${pg.name}`}
                  value={pg.name}
                  onChange={(e) => {
                    const next = [...pages];
                    next[idx] = { ...pg, name: e.target.value };
                    onChange(next);
                  }}
                  className="bg-[#F8F7F4] border border-[#E8E7ED] rounded-lg px-2 py-1 text-xs font-semibold text-[#182238] w-36 sm:w-44"
                />
                <span className="text-[10px] font-mono-code text-[#657087] truncate">{pg.slug}</span>
                {pg.isHomepage && <Badge tone="success">Home</Badge>}
                {pg.isCustom && <Badge tone="copper">Custom</Badge>}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setHomepage(pg.id)}
                  title="Mark as Homepage"
                  className={`p-1 rounded-lg text-[10px] font-semibold border transition ${
                    pg.isHomepage
                      ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
                      : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087] hover:text-[#182238]'
                  }`}
                >
                  <HomeIcon className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => movePage(idx, idx - 1)}
                  className="p-1 rounded hover:bg-[#F8F7F4] text-[#657087] disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === pages.length - 1}
                  onClick={() => movePage(idx, idx + 1)}
                  className="p-1 rounded hover:bg-[#F8F7F4] text-[#657087] disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                {!pg.isHomepage && (
                  <button
                    type="button"
                    onClick={() => onChange(pages.filter(p => p.id !== pg.id))}
                    className="p-1 rounded hover:bg-[#FCEEEF] text-[#657087] hover:text-[#D85C67]"
                    title="Remove page"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Filter Tabs for Large Page Catalog */}
      <div className="pt-2 border-t border-[#E8E7ED] space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {PAGE_CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-[#182238] text-white'
                  : 'bg-[#F8F7F4] text-[#657087] border border-[#E8E7ED] hover:text-[#182238]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Visual Page Selection Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
          {filteredCatalog.map(tpl => {
            const existing = selectedBySlug.get(tpl.slug);
            const isSelected = Boolean(existing?.enabled);
            const isRec = recommendedSlugs.has(tpl.slug);

            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => toggleCatalogPage(tpl)}
                className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-[#F1EFFA] border-[#8B7CF6] shadow-xs'
                    : 'bg-white border-[#E8E7ED] hover:border-[#8B7CF6]/50'
                }`}
              >
                <div className="mt-0.5 shrink-0 text-[#5B4BC4]">
                  {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-[#8A93A6]" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#182238] truncate">
                      {getCatIcon(tpl.category)}
                      <span className="truncate">{tpl.name}</span>
                    </span>
                    {isRec && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#EBF8F3] text-[#1D7F5D] text-[9px] font-bold shrink-0">
                        AI Pick
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#657087] line-clamp-2">{tpl.purpose}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
