import React, { useMemo, useState } from 'react';
import { Plus, Search, CheckSquare, Square, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import type { FeatureCatalogCategory, WebsiteFeatureItem } from '../../types/buildex';

interface CustomizeFeaturesPanelProps {
  features: WebsiteFeatureItem[];
  onChange: (nextFeatures: WebsiteFeatureItem[]) => void;
}

const FEATURE_CATEGORIES: Array<'All' | FeatureCatalogCategory> = [
  'All',
  'User Management',
  'Content Management',
  'Business Features',
  'Interactive Features',
  'Education Features',
  'Admin Features',
  'Custom Features'
];

export const CustomizeFeaturesPanel: React.FC<CustomizeFeaturesPanelProps> = ({ features, onChange }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | FeatureCatalogCategory>('All');
  const [customName, setCustomName] = useState('');
  const [customDesc, setCustomDesc] = useState('');

  const enabledCount = features.filter(f => f.enabled).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return features.filter(f => {
      const mCat = catFilter === 'All' || f.category === catFilter;
      const mQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q);
      return mCat && mQ;
    });
  }, [features, search, catFilter]);

  const toggleFeature = (id: string) => {
    onChange(features.map(f => (f.id === id ? { ...f, enabled: !f.enabled } : f)));
  };

  const handleAddCustomFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const item: WebsiteFeatureItem = {
      id: `feat_custom_${Date.now()}`,
      name: customName.trim(),
      category: 'Custom Features',
      description: customDesc.trim() || 'Custom interactive module requested by user',
      enabled: true,
      isCustom: true
    };
    onChange([item, ...features]);
    setCustomName('');
    setCustomDesc('');
  };

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-[#F1EFFA]/75 border border-[#E0DBF8] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-bold text-[#182238]">Choose Your Website Features</h4>
          <p className="text-[11px] text-[#657087]">
            Every enabled feature drives application routes, UI components, APIs, and database schema generation.
          </p>
        </div>
        <Badge tone="lavender">Active Features: {enabledCount}</Badge>
      </div>

      {/* Add Unlimited Custom Feature */}
      <form onSubmit={handleAddCustomFeature} className="p-3 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] flex flex-col sm:flex-row gap-2">
        <Input
          placeholder="Custom feature name (e.g. AI Study Assistant)..."
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
        />
        <Input
          placeholder="Short feature description..."
          value={customDesc}
          onChange={(e) => setCustomDesc(e.target.value)}
        />
        <Button type="submit" size="sm" variant="primary" leftIcon={<Plus className="w-3.5 h-3.5" />} className="shrink-0">
          Add Feature
        </Button>
      </form>

      {/* Search + Category Pills */}
      <div className="space-y-2">
        <Input
          placeholder="Search features..."
          leftIcon={<Search className="w-3.5 h-3.5" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          {FEATURE_CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                catFilter === cat
                  ? 'bg-[#182238] text-white'
                  : 'bg-white text-[#657087] border border-[#E8E7ED] hover:text-[#182238]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
        {filtered.map(feat => (
          <div
            key={feat.id}
            onClick={() => toggleFeature(feat.id)}
            className={`p-3 rounded-xl border text-left cursor-pointer transition flex items-start justify-between gap-2 ${
              feat.enabled ? 'bg-[#F1EFFA] border-[#8B7CF6]' : 'bg-white border-[#E8E7ED] hover:border-[#8B7CF6]/50'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="mt-0.5 text-[#5B4BC4] shrink-0">
                {feat.enabled ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-[#8A93A6]" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-[#182238]">{feat.name}</span>
                  {feat.recommended && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#EBF8F3] text-[#1D7F5D] text-[9px] font-bold">
                      <Sparkles className="w-2.5 h-2.5" /> Recommended
                    </span>
                  )}
                  {feat.isCustom && <Badge tone="copper">Custom</Badge>}
                </div>
                <p className="text-[11px] text-[#657087] mt-0.5">{feat.description}</p>
              </div>
            </div>
            {feat.isCustom && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(features.filter(f => f.id !== feat.id));
                }}
                className="text-[#657087] hover:text-[#D85C67] p-1 shrink-0"
                title="Delete custom feature"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
