import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  ArrowUpRight,
  X
} from 'lucide-react';
import type { SiteCatalogItem, SiteCopyLocale, SiteMetaConfig } from './types';

export interface SiteCatalogProps {
  siteMeta: SiteMetaConfig;
  catalogItems: SiteCatalogItem[];
  copy: SiteCopyLocale;
  onAddToCart: (item: SiteCatalogItem) => void;
  onNotify: (msg: string) => void;
}

export function SiteCatalog({
  siteMeta,
  catalogItems,
  copy,
  onAddToCart,
  onNotify
}: SiteCatalogProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState<'default' | 'az'>('default');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<SiteCatalogItem | null>(null);
  const [pageIdx, setPageIdx] = useState(1);

  const styleKey = siteMeta.styleKey;
  const groups = siteMeta.ux?.groups;

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(catalogItems.map((i) => i.category)))],
    [catalogItems]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalogItems.filter((item) => {
      const mQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const mC = selectedCategory === 'All' || item.category === selectedCategory;
      return mQ && mC;
    });
    return sortOrder === 'az' ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [catalogItems, query, selectedCategory, sortOrder]);

  const gridCols =
    siteMeta.gridStructure === '1-column'
      ? 'grid-cols-1'
      : siteMeta.gridStructure === '2-column' || styleKey === 'editorial'
      ? 'grid-cols-1 md:grid-cols-2'
      : siteMeta.gridStructure === '4-column'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : styleKey === 'bento-grid' || siteMeta.gridStructure === 'bento'
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="space-y-5 bx-reveal">
      {(siteMeta.enableSearch || siteMeta.enableFilters || siteMeta.ux?.dropdowns) && (
        <div className="bx-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {siteMeta.enableSearch && (
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label="Search items"
                className="bx-input w-full pl-9 pr-3 py-2 text-xs"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {siteMeta.enableFilters &&
              categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="bx-badge px-3 py-1 rounded-full text-[11px] font-semibold border transition"
                  style={
                    selectedCategory === cat
                      ? {
                          backgroundColor: 'var(--primary-color)',
                          color: 'var(--button-text-color)',
                          borderColor: 'var(--primary-color)'
                        }
                      : {
                          backgroundColor: 'var(--surface-color)',
                          color: 'var(--body-color)',
                          borderColor: 'var(--border-color)'
                        }
                  }
                >
                  {cat}
                </button>
              ))}

            {siteMeta.ux?.dropdowns && (
              <div
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px]"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <select
                  aria-label="Sort items"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as any)}
                  className="bg-transparent focus:outline-none text-[11px]"
                >
                  <option value="default">Featured</option>
                  <option value="az">Name A-Z</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="bx-card p-8 text-center text-xs opacity-75">
          No matching items found for "{query}".
        </div>
      ) : (
        <div className={`grid ${gridCols} gap-4`}>
          {visible.map((item, idx) => {
            const isExpanded = expandedId === item.id;
            const isFlipped = flippedId === item.id;
            const isEditorial = styleKey === 'editorial';
            const isBentoLead = (styleKey === 'bento-grid' || siteMeta.gridStructure === 'bento') && idx === 0;

            return (
              <article
                key={item.id}
                className={`bx-card p-5 flex flex-col justify-between gap-3 ${
                  isBentoLead ? 'bx-bento-lead' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="bx-badge bx-label px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--secondary-color)',
                        color: 'var(--primary-color)'
                      }}
                    >
                      {isEditorial ? `0${idx + 1} · ${item.category}` : item.category}
                    </span>
                    <span className="text-xs font-bold" style={{ color: 'var(--heading-color)' }}>
                      {item.price > 0 ? `$${item.price}` : item.metric}
                    </span>
                  </div>

                  <h3 className="text-base font-bold leading-snug">
                    {isFlipped ? `${item.title} · Specification View` : item.title}
                  </h3>
                  <p className="text-xs opacity-90">{item.subtitle}</p>

                  {isExpanded && (
                    <div
                      className="pt-2 border-t text-[11px] opacity-85"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      Extended module details: {item.category} · Metric {item.metric}.
                    </div>
                  )}
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="flex items-center gap-2">
                    {groups?.cards?.expandableCards && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="bx-btn-secondary px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {isExpanded ? 'Collapse' : 'Expand'}
                      </button>
                    )}
                    {groups?.cards?.flipCards && (
                      <button
                        type="button"
                        onClick={() => setFlippedId(isFlipped ? null : item.id)}
                        className="bx-btn-secondary px-2.5 py-1 text-[11px] font-semibold"
                      >
                        Flip
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                      style={{ color: 'var(--heading-color)' }}
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {siteMeta.enableCart ? (
                    <button
                      type="button"
                      onClick={() => onAddToCart(item)}
                      className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{copy.addToCart}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNotify(`Opened "${item.title}"`)}
                      className="bx-btn-primary px-3.5 py-1.5 text-xs font-semibold"
                    >
                      Open
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {groups?.page?.pagination && (
        <div className="flex items-center justify-center gap-2 pt-1 text-xs">
          <button
            type="button"
            onClick={() => setPageIdx((p) => Math.max(1, p - 1))}
            className="bx-btn-secondary px-3 py-1 font-semibold"
          >
            Prev
          </button>
          <span className="font-semibold">Page {pageIdx}</span>
          <button
            type="button"
            onClick={() => setPageIdx((p) => p + 1)}
            className="bx-btn-secondary px-3 py-1 font-semibold"
          >
            Next
          </button>
        </div>
      )}

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bx-card max-w-md w-full p-6 space-y-4"
            role="dialog"
            aria-label={selectedItem.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="bx-badge px-2.5 py-0.5 rounded-full text-xs font-semibold"
                style={{ backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)' }}
              >
                {selectedItem.category}
              </span>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedItem(null)}
                className="p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-xl font-bold">{selectedItem.title}</h3>
            <p className="text-sm opacity-90">{selectedItem.subtitle}</p>
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-bold" style={{ color: 'var(--heading-color)' }}>
                {selectedItem.price > 0 ? `$${selectedItem.price}` : selectedItem.metric}
              </span>
              {siteMeta.enableCart ? (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(selectedItem);
                    setSelectedItem(null);
                  }}
                  className="bx-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  {copy.addToCart}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="bx-btn-primary px-4 py-2 text-xs font-semibold"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
