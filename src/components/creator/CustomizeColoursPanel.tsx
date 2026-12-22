import React, { useMemo, useState } from 'react';
import {
  Shuffle,
  Save,
  Upload,
  Download,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Sparkles,
  Plus
} from 'lucide-react';
import { COLOUR_PALETTES, getContrastRatio } from '../../styles/tokens';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import type { ColourSystemConfig } from '../../types/buildex';

interface CustomizeColoursPanelProps {
  colours: ColourSystemConfig;
  recommendedColours: ColourSystemConfig;
  onChange: (next: ColourSystemConfig) => void;
}

type ColorFieldKey =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'background'
  | 'surface'
  | 'headingText'
  | 'bodyText'
  | 'mutedText'
  | 'border'
  | 'buttonBg'
  | 'buttonText'
  | 'linkColor'
  | 'hoverColor'
  | 'cardBg'
  | 'footerBg';

const COLOUR_FIELDS: Array<{ key: ColorFieldKey; label: string }> = [
  { key: 'primary', label: 'Primary Colour' },
  { key: 'secondary', label: 'Secondary Colour' },
  { key: 'accent', label: 'Accent Colour' },
  { key: 'background', label: 'Background Colour' },
  { key: 'surface', label: 'Surface Colour' },
  { key: 'headingText', label: 'Heading Colour' },
  { key: 'bodyText', label: 'Body Text Colour' },
  { key: 'mutedText', label: 'Muted Text Colour' },
  { key: 'border', label: 'Border Colour' },
  { key: 'buttonBg', label: 'Button Colour' },
  { key: 'buttonText', label: 'Button Text Colour' },
  { key: 'linkColor', label: 'Link Colour' },
  { key: 'hoverColor', label: 'Hover Colour' },
  { key: 'cardBg', label: 'Card Surface' },
  { key: 'footerBg', label: 'Footer Background' }
];

const CUSTOM_PALETTES_STORAGE_KEY = 'buildex_custom_palettes_v1';
const RECENT_COLOURS_STORAGE_KEY = 'buildex_recent_colours_v1';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export const CustomizeColoursPanel: React.FC<CustomizeColoursPanelProps> = ({
  colours,
  recommendedColours,
  onChange
}) => {
  const [selectedField, setSelectedField] = useState<ColorFieldKey>('primary');
  const [paletteFilter, setPaletteFilter] = useState('');
  const [customName, setCustomName] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const [savedPalettes, setSavedPalettes] = useState<Array<{ id: string; name: string; colours: ColourSystemConfig }>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CUSTOM_PALETTES_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentColours, setRecentColours] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_COLOURS_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const pushRecentColour = (hex: string) => {
    const clean = hex.toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(clean)) return;
    setRecentColours((prev) => {
      const next = [clean, ...prev.filter((c) => c !== clean)].slice(0, 12);
      localStorage.setItem(RECENT_COLOURS_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const getFieldValue = (field: ColorFieldKey): string => {
    const fallbackMap: Partial<Record<ColorFieldKey, string>> = {
      mutedText: '#8A93A6',
      linkColor: colours.accent,
      hoverColor: colours.primary,
      footerBg: colours.surface
    };
    return (colours[field] as string) || fallbackMap[field] || colours.surface;
  };

  const updateField = (field: ColorFieldKey, value: string) => {
    const upper = value.toUpperCase();
    pushRecentColour(upper);
    onChange({
      ...colours,
      paletteName: 'Custom',
      [field]: upper
    });
  };

  const activeHex = getFieldValue(selectedField);
  const activeRgb = hexToRgb(activeHex) || { r: 24, g: 34, b: 56 };
  const activeHsl = rgbToHsl(activeRgb.r, activeRgb.g, activeRgb.b);

  const generateRandomPalette = () => {
    const hue = Math.floor(Math.random() * 360);
    const compHue = (hue + 150) % 360;
    const primary = hslToHex(hue, 65, 36);
    const accent = hslToHex(compHue, 70, 48);
    const secondary = hslToHex(hue, 60, 95);
    const background = hslToHex(hue, 25, 98);
    onChange({
      ...colours,
      paletteName: 'Generated Harmony',
      primary,
      secondary,
      accent,
      background,
      surface: '#FFFFFF',
      headingText: hslToHex(hue, 45, 14),
      bodyText: hslToHex(hue, 20, 38),
      mutedText: hslToHex(hue, 15, 55),
      buttonBg: primary,
      buttonText: '#FFFFFF',
      linkColor: accent,
      hoverColor: hslToHex(hue, 70, 28),
      border: hslToHex(hue, 20, 88),
      cardBg: '#FFFFFF',
      footerBg: secondary,
      gradientFrom: primary,
      gradientTo: accent
    });
  };

  const applyLightDarkVariation = (mode: 'light' | 'dark') => {
    if (mode === 'dark') {
      onChange({
        ...colours,
        paletteName: `${colours.paletteName} (Dark)`,
        background: '#0B0F19',
        surface: '#12192B',
        cardBg: '#172036',
        footerBg: '#080C15',
        headingText: '#F8FAFC',
        bodyText: '#CBD5E1',
        mutedText: '#94A3B8',
        border: '#273452'
      });
    } else {
      onChange({
        ...colours,
        paletteName: colours.paletteName.replace(/\s*\(Dark\)$/i, ''),
        background: '#F8F7F4',
        surface: '#FFFFFF',
        cardBg: '#FFFFFF',
        footerBg: '#F1EFFA',
        headingText: '#182238',
        bodyText: '#657087',
        mutedText: '#8A93A6',
        border: '#E8E7ED'
      });
    }
  };

  const saveCurrentPalette = () => {
    const label = customName.trim() || `Custom Palette ${savedPalettes.length + 1}`;
    const entry = {
      id: `cp_${Date.now()}`,
      name: label,
      colours: { ...colours, paletteName: label }
    };
    const next = [entry, ...savedPalettes].slice(0, 20);
    setSavedPalettes(next);
    localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(next));
    setCustomName('');
  };

  const deleteSavedPalette = (id: string) => {
    const next = savedPalettes.filter((p) => p.id !== id);
    setSavedPalettes(next);
    localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(next));
  };

  const exportPaletteJson = () => {
    const blob = new Blob([JSON.stringify(colours, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${colours.paletteName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'palette'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportPalette = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(importJson);
      if (!parsed.primary || !parsed.background) {
        setImportError('JSON must include at least "primary" and "background" HEX values.');
        return;
      }
      onChange({ ...colours, ...parsed, paletteName: parsed.paletteName || 'Imported' });
      setImportOpen(false);
      setImportJson('');
    } catch {
      setImportError('Invalid JSON format.');
    }
  };

  const contrastWarnings = useMemo(() => {
    const checks = [
      { label: 'Heading vs Surface', ratio: getContrastRatio(colours.headingText, colours.surface) },
      { label: 'Body vs Background', ratio: getContrastRatio(colours.bodyText, colours.background) },
      { label: 'Button Text vs Button BG', ratio: getContrastRatio(colours.buttonText, colours.buttonBg) }
    ];
    return checks.filter((c) => c.ratio !== null && c.ratio < 4.5);
  }, [colours]);

  const filteredPalettes = useMemo(() => {
    const q = paletteFilter.trim().toLowerCase();
    if (!q) return COLOUR_PALETTES;
    return COLOUR_PALETTES.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }, [paletteFilter]);

  return (
    <div className="space-y-4">
      {/* Toolbar: Random Generator, Light/Dark, Import/Export */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED]">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={generateRandomPalette} leftIcon={<Shuffle className="w-3.5 h-3.5" />}>
            Random Palette
          </Button>
          <Button size="xs" variant="outline" onClick={() => applyLightDarkVariation('light')} leftIcon={<Sun className="w-3.5 h-3.5" />}>
            Light Variant
          </Button>
          <Button size="xs" variant="outline" onClick={() => applyLightDarkVariation('dark')} leftIcon={<Moon className="w-3.5 h-3.5" />}>
            Dark Variant
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="ghost" onClick={() => setImportOpen((v) => !v)} leftIcon={<Upload className="w-3.5 h-3.5" />}>
            Import
          </Button>
          <Button size="xs" variant="ghost" onClick={exportPaletteJson} leftIcon={<Download className="w-3.5 h-3.5" />}>
            Export JSON
          </Button>
        </div>
      </div>

      {importOpen && (
        <div className="p-3 rounded-xl bg-[#F1EFFA] border border-[#8B7CF6]/30 space-y-2">
          <textarea
            rows={3}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='Paste palette JSON e.g. {"paletteName":"Custom","primary":"#182238","accent":"#8B7CF6","background":"#F8F7F4"}'
            className="w-full rounded-xl bg-white border border-[#E8E7ED] p-2.5 text-xs font-mono-code"
          />
          {importError && <div className="text-[11px] text-[#9B2934] font-semibold">{importError}</div>}
          <div className="flex justify-end gap-2">
            <Button size="xs" variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button size="xs" variant="primary" onClick={handleImportPalette}>Apply Imported Palette</Button>
          </div>
        </div>
      )}

      {/* Ready-Made Palette Library */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-[#182238]">
            Ready-Made Palettes ({COLOUR_PALETTES.length})
          </label>
          <input
            type="text"
            placeholder="Filter palettes (Neon, Earth, Pastel...)"
            value={paletteFilter}
            onChange={(e) => setPaletteFilter(e.target.value)}
            className="w-48 bg-[#F8F7F4] border border-[#E8E7ED] rounded-lg px-2.5 py-1 text-[11px]"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
          {filteredPalettes.map((pal) => {
            const selected = colours.paletteName === pal.name;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onChange({ paletteName: pal.name, ...pal.colours })}
                className={`p-2.5 rounded-xl border text-left transition ${
                  selected ? 'border-[#8B7CF6] bg-[#F1EFFA]' : 'border-[#E8E7ED] bg-[#F8F7F4] hover:border-[#8B7CF6]/50'
                }`}
              >
                <div className="flex items-center gap-1 mb-1">
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.primary }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.accent }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.background }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: pal.colours.secondary }} />
                </div>
                <div className="text-[11px] font-bold text-[#182238] truncate">{pal.name}</div>
                <div className="text-[10px] text-[#657087] truncate">{pal.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Save Custom Palette & Saved Palettes */}
      <div className="p-3 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Name custom palette..."
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="flex-1 min-w-[160px] bg-white border border-[#E8E7ED] rounded-xl px-3 py-1.5 text-xs"
          />
          <Button size="xs" variant="primary" onClick={saveCurrentPalette} leftIcon={<Save className="w-3.5 h-3.5" />}>
            Save Custom Palette
          </Button>
        </div>
        {savedPalettes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {savedPalettes.map((sp) => (
              <div key={sp.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E8E7ED] text-[11px]">
                <button
                  type="button"
                  onClick={() => onChange(sp.colours)}
                  className="inline-flex items-center gap-1 font-semibold text-[#182238] hover:text-[#5B4BC4]"
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sp.colours.primary }} />
                  <span>{sp.name}</span>
                </button>
                <button type="button" onClick={() => deleteSavedPalette(sp.id)} className="text-[#8A93A6] hover:text-[#D85C67]" aria-label={`Delete ${sp.name}`}>
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Contrast Accessibility Status */}
      {contrastWarnings.length > 0 ? (
        <div className="p-3 rounded-xl bg-[#FDF6E9] border border-[#F6DFB5] text-[#8E5B13] text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Contrast Warning (WCAG AA requires 4.5:1)</span>
          </div>
          {contrastWarnings.map((w) => (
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

      {/* 15 Custom Colour Pickers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {COLOUR_FIELDS.map(({ key, label }) => {
          const val = getFieldValue(key);
          const isSelected = selectedField === key;
          const recVal = (recommendedColours[key] as string) || val;
          return (
            <div
              key={key}
              onClick={() => setSelectedField(key)}
              className={`space-y-1 p-2 rounded-xl border transition cursor-pointer ${
                isSelected ? 'bg-[#F1EFFA]/60 border-[#8B7CF6]' : 'bg-[#F8F7F4] border-[#E8E7ED]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[#182238] truncate">{label}</span>
                {val !== recVal && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateField(key, recVal);
                    }}
                    className="text-[10px] text-[#8B7CF6] hover:underline shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 bg-white border border-[#E8E7ED] rounded-lg px-2 py-1">
                <input
                  type="color"
                  aria-label={`${label} colour picker`}
                  value={/^#[0-9a-f]{6}$/i.test(val) ? val : '#182238'}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="w-5 h-5 rounded border-none cursor-pointer bg-transparent p-0"
                />
                <input
                  type="text"
                  aria-label={`${label} HEX`}
                  value={val}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="w-full bg-transparent text-[11px] font-mono-code text-[#182238] focus:outline-none"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Precision RGB & HSL Editor + Recently Used Colours */}
      <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#182238]">
            Precision RGB &amp; HSL ({COLOUR_FIELDS.find((f) => f.key === selectedField)?.label})
          </span>
          <Badge tone="lavender">{activeHex}</Badge>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
          {(
            [
              ['R', activeRgb.r, 255, (v: number) => updateField(selectedField, rgbToHex(v, activeRgb.g, activeRgb.b))],
              ['G', activeRgb.g, 255, (v: number) => updateField(selectedField, rgbToHex(activeRgb.r, v, activeRgb.b))],
              ['B', activeRgb.b, 255, (v: number) => updateField(selectedField, rgbToHex(activeRgb.r, activeRgb.g, v))],
              ['H°', activeHsl.h, 360, (v: number) => updateField(selectedField, hslToHex(v, activeHsl.s, activeHsl.l))],
              ['S%', activeHsl.s, 100, (v: number) => updateField(selectedField, hslToHex(activeHsl.h, v, activeHsl.l))],
              ['L%', activeHsl.l, 100, (v: number) => updateField(selectedField, hslToHex(activeHsl.h, activeHsl.s, v))]
            ] as const
          ).map(([lbl, val, max, setter]) => (
            <label key={lbl} className="space-y-1">
              <span className="block font-semibold text-[#657087]">{lbl}</span>
              <input
                type="number"
                min={0}
                max={max}
                value={val}
                onChange={(e) => setter(Number(e.target.value))}
                className="w-full bg-white border border-[#E8E7ED] rounded-lg px-2 py-1 text-xs font-mono-code"
              />
            </label>
          ))}
        </div>

        {recentColours.length > 0 && (
          <div className="space-y-1 pt-1 border-t border-[#E8E7ED]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A93A6]">Recently Used (click to apply to {selectedField})</span>
            <div className="flex flex-wrap gap-1.5">
              {recentColours.map((rc) => (
                <button
                  key={rc}
                  type="button"
                  title={rc}
                  onClick={() => updateField(selectedField, rc)}
                  className="w-6 h-6 rounded-lg border border-black/15 hover:scale-110 transition"
                  style={{ backgroundColor: rc }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Gradient Creator — Multi-Stop, Linear/Radial, Angle & Element Targets */}
      {(() => {
        const stops =
          Array.isArray(colours.gradientStops) && colours.gradientStops.length >= 2
            ? colours.gradientStops
            : [
                { id: 'stop_1', color: colours.gradientFrom || colours.primary, position: 0 },
                { id: 'stop_2', color: colours.gradientTo || colours.accent, position: 100 }
              ];
        const gradType = colours.gradientType === 'radial' ? 'radial' : 'linear';
        const gradAngle =
          typeof colours.gradientAngle === 'number'
            ? colours.gradientAngle
            : parseInt(String(colours.gradientDirection || '135').replace(/[^\d]/g, ''), 10) || 135;
        const targets = {
          background: false,
          hero: true,
          buttons: true,
          cards: false,
          sections: true,
          ...(colours.gradientTargets || {})
        };
        const sortedStopsCss = [...stops]
          .sort((a, b) => a.position - b.position)
          .map((s) => `${s.color} ${s.position}%`)
          .join(', ');
        const liveGradientCss =
          gradType === 'radial'
            ? `radial-gradient(circle at 50% 35%, ${sortedStopsCss})`
            : `linear-gradient(${gradAngle}deg, ${sortedStopsCss})`;

        const applyStops = (nextStops: typeof stops) => {
          const sorted = [...nextStops].sort((a, b) => a.position - b.position);
          onChange({
            ...colours,
            gradientEnabled: true,
            gradientType: gradType,
            gradientAngle: gradAngle,
            gradientDirection: `${gradAngle}deg`,
            gradientFrom: sorted[0]?.color || colours.primary,
            gradientTo: sorted[sorted.length - 1]?.color || colours.accent,
            gradientStops: nextStops,
            gradientTargets: targets
          });
        };

        const GRADIENT_PRESETS: Array<{ name: string; type: 'linear' | 'radial'; angle: number; stops: Array<{ color: string; position: number }> }> = [
          { name: 'Midnight Purple', type: 'linear', angle: 135, stops: [{ color: '#0F172A', position: 0 }, { color: '#4C1D95', position: 55 }, { color: '#8B5CF6', position: 100 }] },
          { name: 'Studio Lavender', type: 'linear', angle: 135, stops: [{ color: '#5B4BC4', position: 0 }, { color: '#8B7CF6', position: 50 }, { color: '#A8C5F5', position: 100 }] },
          { name: 'Oceanic Cyan', type: 'linear', angle: 120, stops: [{ color: '#0C4A6E', position: 0 }, { color: '#0284C7', position: 50 }, { color: '#2DD4BF', position: 100 }] },
          { name: 'Sunset Amber', type: 'linear', angle: 135, stops: [{ color: '#BE123C', position: 0 }, { color: '#F97316', position: 60 }, { color: '#FBBF24', position: 100 }] },
          { name: 'Emerald Aurora', type: 'radial', angle: 135, stops: [{ color: '#065F46', position: 0 }, { color: '#10B981', position: 55 }, { color: '#0F172A', position: 100 }] },
          { name: 'Obsidian Gold', type: 'linear', angle: 145, stops: [{ color: '#18181B', position: 0 }, { color: '#3F3F46', position: 55 }, { color: '#C59B4F', position: 100 }] }
        ];

        return (
          <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
                <span>Advanced Gradient Editor</span>
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...colours,
                    gradientEnabled: !colours.gradientEnabled,
                    gradientType: gradType,
                    gradientAngle: gradAngle,
                    gradientDirection: `${gradAngle}deg`,
                    gradientFrom: stops[0]?.color || colours.primary,
                    gradientTo: stops[stops.length - 1]?.color || colours.accent,
                    gradientStops: stops,
                    gradientTargets: targets
                  })
                }
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                  colours.gradientEnabled ? 'bg-[#182238] text-white' : 'bg-white border border-[#E8E7ED] text-[#657087]'
                }`}
              >
                {colours.gradientEnabled ? 'Gradient Active' : 'Enable Gradient'}
              </button>
            </div>

            {/* Live Gradient Preview */}
            <div
              className="h-14 rounded-xl border border-black/10 flex items-end justify-between p-2.5 text-white shadow-inner"
              style={{ background: liveGradientCss }}
            >
              <span className="text-[10px] font-mono-code bg-black/35 backdrop-blur-xs px-2 py-0.5 rounded-md truncate max-w-full">
                {liveGradientCss}
              </span>
            </div>

            {/* Gradient Presets */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Gradient Presets</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {GRADIENT_PRESETS.map((preset) => {
                  const css =
                    preset.type === 'radial'
                      ? `radial-gradient(circle, ${preset.stops.map((s) => `${s.color} ${s.position}%`).join(', ')})`
                      : `linear-gradient(${preset.angle}deg, ${preset.stops.map((s) => `${s.color} ${s.position}%`).join(', ')})`;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        const mapped = preset.stops.map((s, idx) => ({ id: `stop_${Date.now()}_${idx}`, ...s }));
                        onChange({
                          ...colours,
                          gradientEnabled: true,
                          gradientType: preset.type,
                          gradientAngle: preset.angle,
                          gradientDirection: `${preset.angle}deg`,
                          gradientFrom: mapped[0].color,
                          gradientTo: mapped[mapped.length - 1].color,
                          gradientStops: mapped,
                          gradientTargets: targets
                        });
                      }}
                      className="flex items-center gap-2 p-1.5 rounded-lg bg-white border border-[#E8E7ED] hover:border-[#8B7CF6] text-left transition"
                    >
                      <span className="w-6 h-6 rounded-md shrink-0 border border-black/10" style={{ background: css }} />
                      <span className="text-[10px] font-semibold text-[#182238] truncate">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Type + Angle Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-[#657087] mb-1">Gradient Type</label>
                <div className="grid grid-cols-2 gap-1 bg-white p-0.5 rounded-lg border border-[#E8E7ED]">
                  {(['linear', 'radial'] as const).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...colours,
                          gradientEnabled: true,
                          gradientType: tp,
                          gradientAngle: gradAngle,
                          gradientDirection: `${gradAngle}deg`,
                          gradientStops: stops,
                          gradientTargets: targets
                        })
                      }
                      className={`py-1 rounded-md text-[11px] font-semibold capitalize transition ${
                        gradType === tp ? 'bg-[#182238] text-white' : 'text-[#657087]'
                      }`}
                    >
                      {tp}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] font-semibold text-[#657087] mb-1">
                  <span>Angle ({gradAngle}°)</span>
                  <div className="flex gap-1">
                    {[45, 90, 135, 180].map((ang) => (
                      <button
                        key={ang}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...colours,
                            gradientEnabled: true,
                            gradientType: 'linear',
                            gradientAngle: ang,
                            gradientDirection: `${ang}deg`,
                            gradientStops: stops,
                            gradientTargets: targets
                          })
                        }
                        className="px-1 rounded bg-white border border-[#E8E7ED] hover:border-[#8B7CF6]"
                      >
                        {ang}°
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Gradient angle"
                  min={0}
                  max={360}
                  value={gradAngle}
                  disabled={gradType === 'radial'}
                  onChange={(e) => {
                    const ang = Number(e.target.value);
                    onChange({
                      ...colours,
                      gradientEnabled: true,
                      gradientAngle: ang,
                      gradientDirection: `${ang}deg`,
                      gradientStops: stops,
                      gradientTargets: targets
                    });
                  }}
                  className="w-full accent-[#8B7CF6]"
                />
              </div>
            </div>

            {/* Multi-Stop Colour Stops */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">
                  Colour Stops ({stops.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    applyStops([
                      ...stops,
                      { id: `stop_${Date.now()}`, color: colours.accent || '#8B7CF6', position: 50 }
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#E8E7ED] text-[10px] font-semibold text-[#5B4BC4] hover:border-[#8B7CF6]"
                >
                  <Plus className="w-3 h-3" />
                  Add Stop
                </button>
              </div>
              <div className="space-y-1.5">
                {stops.map((stop, idx) => (
                  <div key={stop.id} className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-[#E8E7ED]">
                    <input
                      type="color"
                      aria-label={`Gradient stop ${idx + 1} colour`}
                      value={/^#[0-9a-f]{6}$/i.test(stop.color) ? stop.color : '#8B7CF6'}
                      onChange={(e) =>
                        applyStops(
                          stops.map((s) => (s.id === stop.id ? { ...s, color: e.target.value.toUpperCase() } : s))
                        )
                      }
                      className="w-6 h-6 rounded border-none cursor-pointer p-0 shrink-0"
                    />
                    <input
                      type="text"
                      aria-label={`Gradient stop ${idx + 1} HEX`}
                      value={stop.color}
                      onChange={(e) =>
                        applyStops(
                          stops.map((s) => (s.id === stop.id ? { ...s, color: e.target.value.toUpperCase() } : s))
                        )
                      }
                      className="w-20 text-[11px] font-mono-code bg-[#F8F7F4] border border-[#E8E7ED] rounded-md px-1.5 py-0.5"
                    />
                    <input
                      type="range"
                      aria-label={`Gradient stop ${idx + 1} position`}
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) =>
                        applyStops(
                          stops.map((s) => (s.id === stop.id ? { ...s, position: Number(e.target.value) } : s))
                        )
                      }
                      className="flex-1 accent-[#8B7CF6]"
                    />
                    <span className="text-[10px] font-mono-code text-[#657087] w-8 text-right">{stop.position}%</span>
                    {stops.length > 2 && (
                      <button
                        type="button"
                        aria-label={`Remove stop ${idx + 1}`}
                        onClick={() => applyStops(stops.filter((s) => s.id !== stop.id))}
                        className="text-[#8A93A6] hover:text-[#D85C67]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Apply Gradient Targets */}
            <div className="space-y-1.5 pt-1 border-t border-[#E8E7ED]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">Apply Gradient To</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['hero', 'Hero Banner'],
                    ['buttons', 'Primary Buttons'],
                    ['sections', 'CTA / Sections'],
                    ['cards', 'Cards'],
                    ['background', 'Page Background']
                  ] as const
                ).map(([key, label]) => {
                  const active = Boolean(targets[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...colours,
                          gradientEnabled: true,
                          gradientStops: stops,
                          gradientTargets: { ...targets, [key]: !active }
                        })
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition ${
                        active
                          ? 'bg-[#182238] text-white border-[#182238]'
                          : 'bg-white border-[#E8E7ED] text-[#657087] hover:border-[#8B7CF6]'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
