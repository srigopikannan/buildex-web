import React, { useState } from 'react';
import {
  GripVertical,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Plus,
  ArrowUp,
  ArrowDown,
  LayoutGrid
} from 'lucide-react';
import type {
  LayoutSectionConfig,
  LayoutSectionType,
  SectionLayoutMode
} from '../../types/buildex';

interface DragDropLayoutPanelProps {
  sections: LayoutSectionConfig[];
  selectedSectionId: string | null;
  onSelectSection: (id: string) => void;
  onChangeSections: (next: LayoutSectionConfig[]) => void;
}

const SECTION_LIBRARY: Array<{
  type: LayoutSectionType;
  label: string;
  defaultTitle: string;
  defaultSubtitle: string;
  layoutMode: SectionLayoutMode;
  backgroundTone: LayoutSectionConfig['backgroundTone'];
}> = [
  { type: 'hero', label: 'Hero Banner', defaultTitle: 'Headline Showcase', defaultSubtitle: 'Lead message with clear call-to-action.', layoutMode: 'split-screen', backgroundTone: 'gradient' },
  { type: 'catalog', label: 'Product / Card Grid', defaultTitle: 'Featured Collection', defaultSubtitle: 'Browse curated offerings with search & filters.', layoutMode: '3-column', backgroundTone: 'default' },
  { type: 'stats', label: 'Stats & Trust Bar', defaultTitle: 'Key Highlights', defaultSubtitle: 'Measurable highlights at a glance.', layoutMode: 'container', backgroundTone: 'surface' },
  { type: 'features', label: 'Features Grid', defaultTitle: 'Core Capabilities', defaultSubtitle: 'What makes this experience stand out.', layoutMode: '3-column', backgroundTone: 'secondary' },
  { type: 'testimonials', label: 'Testimonials', defaultTitle: 'Customer Stories', defaultSubtitle: 'Reviews and social proof cards.', layoutMode: '3-column', backgroundTone: 'surface' },
  { type: 'faq', label: 'FAQ Accordion', defaultTitle: 'Common Questions', defaultSubtitle: 'Interactive expandable answers.', layoutMode: 'container', backgroundTone: 'default' },
  { type: 'newsletter', label: 'Newsletter Signup', defaultTitle: 'Stay Updated', defaultSubtitle: 'Subscribe for releases and offers.', layoutMode: 'split-screen', backgroundTone: 'secondary' },
  { type: 'cta', label: 'Call-to-Action Band', defaultTitle: 'Ready to Begin?', defaultSubtitle: 'Take the next step with one click.', layoutMode: 'full-width', backgroundTone: 'gradient' },
  { type: 'custom', label: 'Custom Section', defaultTitle: 'Custom Content Block', defaultSubtitle: 'Flexible section ready for custom copy.', layoutMode: 'container', backgroundTone: 'surface' }
];

export const DragDropLayoutPanel: React.FC<DragDropLayoutPanelProps> = ({
  sections,
  selectedSectionId,
  onSelectSection,
  onChangeSections
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);

  const reorder = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChangeSections(next.map((s, i) => ({ ...s, order: i })));
  };

  const addSection = (tpl: (typeof SECTION_LIBRARY)[number]) => {
    const newSec: LayoutSectionConfig = {
      id: `sec_${tpl.type}_${Date.now()}`,
      type: tpl.type,
      title: tpl.defaultTitle,
      subtitle: tpl.defaultSubtitle,
      visible: true,
      layoutMode: tpl.layoutMode,
      padding: 'balanced',
      columns: tpl.layoutMode === '2-column' || tpl.layoutMode === 'split-screen' ? 2 : 3,
      useGradient: tpl.backgroundTone === 'gradient',
      backgroundTone: tpl.backgroundTone,
      order: sections.length
    };
    onChangeSections([...sections, newSec]);
    onSelectSection(newSec.id);
    setShowLibrary(false);
  };

  const duplicateSection = (idx: number) => {
    const orig = sections[idx];
    const copy: LayoutSectionConfig = {
      ...orig,
      id: `sec_${orig.type}_${Date.now()}`,
      title: `${orig.title} (Copy)`
    };
    const next = [...sections];
    next.splice(idx + 1, 0, copy);
    onChangeSections(next.map((s, i) => ({ ...s, order: i })));
    onSelectSection(copy.id);
  };

  const deleteSection = (id: string) => {
    if (sections.length <= 1) return;
    onChangeSections(sections.filter((s) => s.id !== id).map((s, i) => ({ ...s, order: i })));
  };

  const toggleVisible = (id: string) => {
    onChangeSections(sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#182238]">
          <LayoutGrid className="w-3.5 h-3.5 text-[#8B7CF6]" />
          <span>Sections ({sections.length})</span>
        </div>
        <button
          type="button"
          onClick={() => setShowLibrary((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#182238] text-white text-[10px] font-semibold hover:bg-[#5B4BC4] transition"
        >
          <Plus className="w-3 h-3" />
          <span>Add Section</span>
        </button>
      </div>

      <p className="text-[10px] text-[#657087] leading-snug">
        Drag handles to reorder homepage sections live. Click a section to edit its layout &amp; properties.
      </p>

      {/* Component / Section Library */}
      {showLibrary && (
        <div className="p-2 rounded-xl bg-[#F1EFFA] border border-[#8B7CF6]/30 grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto">
          {SECTION_LIBRARY.map((tpl) => (
            <button
              key={tpl.type}
              type="button"
              onClick={() => addSection(tpl)}
              className="w-full text-left px-2.5 py-2 rounded-lg bg-white border border-[#E8E7ED] hover:border-[#8B7CF6] transition"
            >
              <div className="text-[11px] font-bold text-[#182238] flex items-center justify-between">
                <span>{tpl.label}</span>
                <Plus className="w-3 h-3 text-[#8B7CF6]" />
              </div>
              <div className="text-[9px] text-[#657087]">{tpl.layoutMode}</div>
            </button>
          ))}
        </div>
      )}

      {/* Draggable Section List */}
      <div className="space-y-1.5">
        {sections.map((sec, idx) => {
          const isSelected = selectedSectionId === sec.id;
          const isOver = overIdx === idx && dragIdx !== null && dragIdx !== idx;
          return (
            <div
              key={sec.id}
              draggable
              onDragStart={(e) => {
                setDragIdx(idx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setOverIdx(idx);
              }}
              onDragLeave={() => {
                if (overIdx === idx) setOverIdx(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIdx ?? Number(e.dataTransfer.getData('text/plain'));
                reorder(from, idx);
                setDragIdx(null);
                setOverIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setOverIdx(null);
              }}
              onClick={() => onSelectSection(sec.id)}
              className={`group rounded-xl border p-2 cursor-pointer transition select-none ${
                isOver
                  ? 'border-2 border-dashed border-[#8B7CF6] bg-[#F1EFFA]'
                  : isSelected
                  ? 'border-[#8B7CF6] bg-[#F1EFFA]/80 shadow-xs'
                  : 'border-[#E8E7ED] bg-white hover:border-[#8B7CF6]/60'
              } ${!sec.visible ? 'opacity-55' : ''}`}
            >
              <div className="flex items-center gap-1.5">
                <GripVertical className="w-3.5 h-3.5 text-[#8A93A6] cursor-grab shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#182238] truncate">{sec.title}</div>
                  <div className="text-[9px] text-[#657087] uppercase tracking-wider truncate">
                    {sec.type} · {sec.layoutMode}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-0.5 mt-1.5 pt-1 border-t border-[#E8E7ED]/70">
                <button
                  type="button"
                  title="Move Up"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    reorder(idx, idx - 1);
                  }}
                  className="p-1 rounded hover:bg-[#F8F7F4] disabled:opacity-30"
                >
                  <ArrowUp className="w-3 h-3 text-[#657087]" />
                </button>
                <button
                  type="button"
                  title="Move Down"
                  disabled={idx === sections.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    reorder(idx, idx + 1);
                  }}
                  className="p-1 rounded hover:bg-[#F8F7F4] disabled:opacity-30"
                >
                  <ArrowDown className="w-3 h-3 text-[#657087]" />
                </button>
                <button
                  type="button"
                  title={sec.visible ? 'Hide section' : 'Show section'}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleVisible(sec.id);
                  }}
                  className="p-1 rounded hover:bg-[#F8F7F4]"
                >
                  {sec.visible ? (
                    <Eye className="w-3 h-3 text-[#657087]" />
                  ) : (
                    <EyeOff className="w-3 h-3 text-[#8A93A6]" />
                  )}
                </button>
                <button
                  type="button"
                  title="Duplicate section"
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateSection(idx);
                  }}
                  className="p-1 rounded hover:bg-[#F8F7F4]"
                >
                  <Copy className="w-3 h-3 text-[#657087]" />
                </button>
                <button
                  type="button"
                  title="Delete section"
                  disabled={sections.length <= 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSection(sec.id);
                  }}
                  className="p-1 rounded hover:bg-[#FCEEEF] disabled:opacity-30"
                >
                  <Trash2 className="w-3 h-3 text-[#D85C67]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
