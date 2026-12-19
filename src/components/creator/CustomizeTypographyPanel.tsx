import React, { useMemo, useState } from 'react';
import { Search, Sparkles, Columns2 } from 'lucide-react';
import { FONT_OPTIONS, FONT_PAIRING_SUGGESTIONS } from '../../styles/tokens';
import { Badge } from '../ui/Badge';
import type { ColourSystemConfig, TypographyConfig } from '../../types/buildex';

interface CustomizeTypographyPanelProps {
  websiteName: string;
  typography: TypographyConfig;
  recommendedTypography: TypographyConfig;
  colours: ColourSystemConfig;
  contentAlignment?: 'left' | 'center' | 'right';
  onChange: (nextTypography: TypographyConfig, nextAlignment?: 'left' | 'center' | 'right') => void;
}

const FONT_GROUPS: Array<'Sans-serif' | 'Serif' | 'Display' | 'Monospace'> = ['Sans-serif', 'Serif', 'Display', 'Monospace'];

export const CustomizeTypographyPanel: React.FC<CustomizeTypographyPanelProps> = ({
  websiteName,
  typography: t,
  recommendedTypography,
  colours,
  contentAlignment,
  onChange
}) => {
  const [fontSearch, setFontSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Sans-serif' | 'Serif' | 'Display' | 'Monospace'>('All');
  const [comparePairingId, setComparePairingId] = useState<string>(FONT_PAIRING_SUGGESTIONS[0].id);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return FONT_OPTIONS.filter((f) => {
      const catOk = categoryFilter === 'All' || f.category === categoryFilter;
      const qOk = !q || f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [fontSearch, categoryFilter]);

  const comparePair = FONT_PAIRING_SUGGESTIONS.find((p) => p.id === comparePairingId) || FONT_PAIRING_SUGGESTIONS[0];

  const displayFont = t.displayFont || t.headingFont;

  return (
    <div className="space-y-4">
      {/* Live Interactive Specimen Card */}
      <div
        className="p-4 rounded-2xl border border-[#E8E7ED] space-y-2"
        style={{ backgroundColor: colours.background }}
      >
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5B4BC4]">
          <span>Live Typography Specimen ({FONT_OPTIONS.length} MS Word &amp; Web Fonts)</span>
          <span style={{ fontFamily: `'${t.labelFont}', sans-serif` }}>LABEL SAMPLE</span>
        </div>
        <div
          style={{
            fontFamily: `'${displayFont}', '${t.headingFont}', sans-serif`,
            fontSize: `${Math.min(30, Math.max(20, t.headingSize * 0.58))}px`,
            fontWeight: t.headingWeight,
            letterSpacing: `${t.letterSpacing}em`,
            textTransform: t.textTransform,
            textDecoration: t.textDecoration || 'none',
            textAlign: t.alignment,
            color: colours.headingText,
            lineHeight: 1.15
          }}
        >
          {websiteName} Headline Preview
        </div>
        <div
          style={{
            fontFamily: `'${t.subheadingFont}', sans-serif`,
            fontSize: '13px',
            fontWeight: 600,
            color: colours.accent,
            textAlign: t.alignment
          }}
        >
          Subheading in {t.subheadingFont} · Display: {displayFont} · {t.bodyWeight} body weight
        </div>
        <p
          style={{
            fontFamily: `'${t.bodyFont}', sans-serif`,
            fontSize: `${t.bodySize}px`,
            fontWeight: t.bodyWeight,
            lineHeight: t.lineHeight,
            letterSpacing: `${t.letterSpacing}em`,
            textAlign: t.alignment,
            color: colours.bodyText
          }}
        >
          Clean accessible paragraph set in <strong>{t.bodyFont}</strong> at {t.bodySize}px with {t.lineHeight} line height.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="text-xs font-semibold" style={{ fontFamily: `'${t.navFont}', sans-serif`, color: colours.primary }}>
            Navigation Link ({t.navFont})
          </span>
          <span
            className="px-3 py-1 rounded-lg text-xs font-semibold"
            style={{
              fontFamily: `'${t.buttonFont}', sans-serif`,
              backgroundColor: colours.buttonBg,
              color: colours.buttonText
            }}
          >
            Button ({t.buttonFont})
          </span>
          <span className="text-[11px] opacity-75" style={{ fontFamily: `'${t.captionFont}', sans-serif`, color: colours.bodyText }}>
            Caption text ({t.captionFont})
          </span>
        </div>
      </div>

      {/* Word-Style Font Search & Category Filter */}
      <div className="p-3 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#8A93A6] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search MS Word & web fonts (Calibri, Georgia, Aptos, Playfair...)"
              value={fontSearch}
              onChange={(e) => setFontSearch(e.target.value)}
              className="w-full bg-white border border-[#E8E7ED] rounded-xl pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['All', ...FONT_GROUPS] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  categoryFilter === cat ? 'bg-[#182238] text-white' : 'bg-white border border-[#E8E7ED] text-[#657087]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Independent Font Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(
          [
            ['headingFont', 'Heading Font'],
            ['displayFont', 'Display Font'],
            ['bodyFont', 'Body Font'],
            ['navFont', 'Navigation Font'],
            ['buttonFont', 'Button Font'],
            ['subheadingFont', 'Subheading Font'],
            ['labelFont', 'Labels Font'],
            ['captionFont', 'Captions Font']
          ] as const
        ).map(([field, label]) => {
          const currentVal = field === 'displayFont' ? displayFont : t[field];
          const defaultVal = field === 'displayFont' ? recommendedTypography.headingFont : recommendedTypography[field];
          return (
            <div key={field} className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-semibold text-[#182238]">{label}</label>
                {currentVal !== defaultVal && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...t, [field]: defaultVal })}
                    className="text-[10px] text-[#8B7CF6] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <select
                aria-label={label}
                value={currentVal}
                onChange={(e) => onChange({ ...t, [field]: e.target.value })}
                style={{ fontFamily: `'${currentVal}', sans-serif` }}
                className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
              >
                {FONT_GROUPS.map((groupName) => {
                  const groupItems = filteredFonts.filter((f) => f.category === groupName);
                  if (groupItems.length === 0) return null;
                  return (
                    <optgroup key={groupName} label={groupName}>
                      {groupItems.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name} {f.systemSafe ? '(System/Word)' : '(Web)'}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
                {/* Always keep currently selected font selectable even during search */}
                {!filteredFonts.some((f) => f.name === currentVal) && (
                  <option value={currentVal}>{currentVal}</option>
                )}
              </select>
            </div>
          );
        })}
      </div>

      {/* Size, Weight, Rhythm Controls */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E8E7ED]">
        <div>
          <div className="flex justify-between text-[11px] font-semibold text-[#182238] mb-1">
            <span>Heading Size ({t.headingSize}px)</span>
            <button
              type="button"
              onClick={() => onChange({ ...t, headingSize: recommendedTypography.headingSize })}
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
            onChange={(e) => onChange({ ...t, headingSize: Number(e.target.value) })}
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
            onChange={(e) => onChange({ ...t, bodySize: Number(e.target.value) })}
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
            onChange={(e) => onChange({ ...t, lineHeight: Number(e.target.value) })}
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
            onChange={(e) => onChange({ ...t, letterSpacing: Number(e.target.value) })}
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
            onChange={(e) => onChange({ ...t, headingWeight: Number(e.target.value) })}
            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
          >
            {[400, 500, 600, 700, 800, 900].map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#182238] mb-1">Body Weight</label>
          <select
            aria-label="Body Weight"
            value={t.bodyWeight}
            onChange={(e) => onChange({ ...t, bodyWeight: Number(e.target.value) })}
            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
          >
            {[300, 400, 500, 600, 700].map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#182238] mb-1">Alignment</label>
          <select
            aria-label="Alignment"
            value={contentAlignment || t.alignment}
            onChange={(e) => onChange({ ...t, alignment: e.target.value as any }, e.target.value as any)}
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
            onChange={(e) => onChange({ ...t, textTransform: e.target.value as any })}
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
            onChange={(e) => onChange({ ...t, textDecoration: e.target.value as any })}
            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-2 py-2 text-xs"
          >
            <option value="none">None</option>
            <option value="underline">Underline</option>
            <option value="line-through">Strike</option>
          </select>
        </div>
      </div>

      {/* Font Pairing Suggestions & Side-by-Side Comparison */}
      <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
            <span>Font Pairing Suggestions &amp; Comparison</span>
          </span>
          <Badge tone="neutral">{FONT_PAIRING_SUGGESTIONS.length} Pairings</Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {FONT_PAIRING_SUGGESTIONS.map((pair) => {
            const comparing = comparePairingId === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => setComparePairingId(pair.id)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  comparing ? 'bg-[#F1EFFA] border-[#8B7CF6]' : 'bg-white border-[#E8E7ED] hover:border-[#8B7CF6]/50'
                }`}
              >
                <div className="text-[11px] font-bold text-[#182238]">{pair.name}</div>
                <div className="text-[10px] text-[#657087]">{pair.heading} + {pair.body}</div>
              </button>
            );
          })}
        </div>

        {/* Side-by-Side Comparison */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <div className="p-3 rounded-xl bg-white border border-[#E8E7ED] space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#8A93A6] flex items-center gap-1">
              <Columns2 className="w-3 h-3" /> Current Active
            </div>
            <div className="text-base font-bold text-[#182238]" style={{ fontFamily: `'${t.headingFont}', sans-serif` }}>
              {t.headingFont}
            </div>
            <p className="text-xs text-[#657087]" style={{ fontFamily: `'${t.bodyFont}', sans-serif` }}>
              Body in {t.bodyFont} — balanced hierarchy and clean contrast.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-white border border-[#8B7CF6]/40 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-[#5B4BC4]">{comparePair.name}</span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...t,
                    headingFont: comparePair.heading,
                    displayFont: comparePair.display,
                    subheadingFont: comparePair.heading,
                    bodyFont: comparePair.body,
                    navFont: comparePair.nav,
                    buttonFont: comparePair.button
                  })
                }
                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#182238] text-white"
              >
                Apply Pairing
              </button>
            </div>
            <div className="text-base font-bold text-[#182238]" style={{ fontFamily: `'${comparePair.heading}', sans-serif` }}>
              {comparePair.heading}
            </div>
            <p className="text-xs text-[#657087]" style={{ fontFamily: `'${comparePair.body}', sans-serif` }}>
              Body in {comparePair.body} — {comparePair.mood}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
