import type {
  AnimationSettings,
  BuildexCustomization,
  ColourSystemConfig,
  InteractionGroupsConfig,
  LayoutSectionConfig,
  ProjectSpecification,
  SeoConfig,
  TechStackConfig,
  TypographyConfig,
  UIDesignConfig,
  UXInteractionsConfig,
  WebsiteCategory,
  WebsiteFeatureItem,
  WebsitePageItem
} from '../types/buildex.js';
import { EXTENDED_FEATURE_CATALOG, EXTENDED_PAGE_CATALOG } from './catalogs.js';
import { getDefaultUxArchitecture } from '../data/uxComponentLibrary.js';
import {
  DESIGN_SYSTEM_META,
  UI_STYLE_NAMES,
  buildDesignSystemCss,
  getDesignSystemKey,
  getDesignSystemMeta
} from '../../shared/design-systems.js';

export {
  EXTENDED_FEATURE_CATALOG,
  EXTENDED_PAGE_CATALOG,
  DESIGN_SYSTEM_META,
  buildDesignSystemCss,
  getDesignSystemKey,
  getDesignSystemMeta
};

export const BUILDEX_TOKENS = {
  bgPrimary: '#F8F7F4',
  surface: '#FFFFFF',
  secondarySurface: '#F1EFFA',
  primaryAccent: '#8B7CF6',
  secondaryAccent: '#A8C5F5',
  heading: '#182238',
  body: '#657087',
  copper: '#B78A68',
  border: '#E8E7ED',
  success: '#269B73',
  warning: '#D89A42',
  error: '#D85C67'
} as const;

export const FONT_OPTIONS: ReadonlyArray<{
  name: string;
  category: 'Sans-serif' | 'Serif' | 'Display' | 'Monospace';
  googleQuery: string;
  systemSafe?: boolean;
}> = [
  // Sans-serif (Google Fonts + Familiar MS Word System Stacks)
  { name: 'Inter', category: 'Sans-serif', googleQuery: 'Inter:wght@300;400;500;600;700;800' },
  { name: 'Roboto', category: 'Sans-serif', googleQuery: 'Roboto:wght@300;400;500;700' },
  { name: 'Poppins', category: 'Sans-serif', googleQuery: 'Poppins:wght@300;400;500;600;700;800' },
  { name: 'Montserrat', category: 'Sans-serif', googleQuery: 'Montserrat:wght@400;500;600;700;800' },
  { name: 'Open Sans', category: 'Sans-serif', googleQuery: 'Open+Sans:wght@400;500;600;700' },
  { name: 'Lato', category: 'Sans-serif', googleQuery: 'Lato:wght@300;400;700;900' },
  { name: 'Nunito', category: 'Sans-serif', googleQuery: 'Nunito:wght@400;600;700;800' },
  { name: 'DM Sans', category: 'Sans-serif', googleQuery: 'DM+Sans:wght@400;500;600;700' },
  { name: 'Manrope', category: 'Sans-serif', googleQuery: 'Manrope:wght@400;500;600;700;800' },
  { name: 'Outfit', category: 'Sans-serif', googleQuery: 'Outfit:wght@400;500;600;700;800' },
  { name: 'Plus Jakarta Sans', category: 'Sans-serif', googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800' },
  { name: 'Work Sans', category: 'Sans-serif', googleQuery: 'Work+Sans:wght@400;500;600;700' },
  { name: 'Source Sans 3', category: 'Sans-serif', googleQuery: 'Source+Sans+3:wght@400;500;600;700' },
  { name: 'Urbanist', category: 'Sans-serif', googleQuery: 'Urbanist:wght@400;500;600;700;800' },
  { name: 'Rubik', category: 'Sans-serif', googleQuery: 'Rubik:wght@400;500;600;700' },
  { name: 'Raleway', category: 'Sans-serif', googleQuery: 'Raleway:wght@400;500;600;700;800' },
  { name: 'Mulish', category: 'Sans-serif', googleQuery: 'Mulish:wght@400;500;600;700' },
  { name: 'IBM Plex Sans', category: 'Sans-serif', googleQuery: 'IBM+Plex+Sans:wght@400;500;600;700' },
  { name: 'Fira Sans', category: 'Sans-serif', googleQuery: 'Fira+Sans:wght@400;500;600;700' },
  { name: 'Geist', category: 'Sans-serif', googleQuery: 'Geist:wght@400;500;600;700;800' },
  { name: 'Arial', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Arial Narrow', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Calibri', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Aptos', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Aptos Display', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Helvetica', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Verdana', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Tahoma', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Segoe UI', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Trebuchet MS', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  { name: 'Century Gothic', category: 'Sans-serif', googleQuery: '', systemSafe: true },
  // Serif (Google Fonts + Familiar MS Word System Stacks)
  { name: 'Playfair Display', category: 'Serif', googleQuery: 'Playfair+Display:wght@500;600;700;800' },
  { name: 'Merriweather', category: 'Serif', googleQuery: 'Merriweather:wght@400;700;900' },
  { name: 'Lora', category: 'Serif', googleQuery: 'Lora:wght@400;500;600;700' },
  { name: 'Libre Baskerville', category: 'Serif', googleQuery: 'Libre+Baskerville:wght@400;700' },
  { name: 'Cormorant Garamond', category: 'Serif', googleQuery: 'Cormorant+Garamond:wght@500;600;700' },
  { name: 'DM Serif Display', category: 'Serif', googleQuery: 'DM+Serif+Display:wght@400' },
  { name: 'EB Garamond', category: 'Serif', googleQuery: 'EB+Garamond:wght@400;500;600;700' },
  { name: 'Source Serif 4', category: 'Serif', googleQuery: 'Source+Serif+4:wght@400;600;700' },
  { name: 'Times New Roman', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Georgia', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Cambria', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Garamond', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Palatino Linotype', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Constantia', category: 'Serif', googleQuery: '', systemSafe: true },
  { name: 'Baskerville', category: 'Serif', googleQuery: '', systemSafe: true },
  // Display (Google Fonts + Familiar MS Word System Stacks)
  { name: 'Oswald', category: 'Display', googleQuery: 'Oswald:wght@400;500;600;700' },
  { name: 'Bebas Neue', category: 'Display', googleQuery: 'Bebas+Neue:wght@400' },
  { name: 'Anton', category: 'Display', googleQuery: 'Anton:wght@400' },
  { name: 'Abril Fatface', category: 'Display', googleQuery: 'Abril+Fatface:wght@400' },
  { name: 'Space Grotesk', category: 'Display', googleQuery: 'Space+Grotesk:wght@400;500;600;700' },
  { name: 'Syne', category: 'Display', googleQuery: 'Syne:wght@500;600;700;800' },
  { name: 'Archivo Black', category: 'Display', googleQuery: 'Archivo+Black:wght@400' },
  { name: 'Impact', category: 'Display', googleQuery: '', systemSafe: true },
  { name: 'Bahnschrift', category: 'Display', googleQuery: '', systemSafe: true },
  { name: 'Franklin Gothic', category: 'Display', googleQuery: '', systemSafe: true },
  { name: 'Cooper Black', category: 'Display', googleQuery: '', systemSafe: true },
  // Monospace (Google Fonts + Familiar MS Word System Stacks)
  { name: 'JetBrains Mono', category: 'Monospace', googleQuery: 'JetBrains+Mono:wght@400;500;600;700' },
  { name: 'Fira Code', category: 'Monospace', googleQuery: 'Fira+Code:wght@400;500;600;700' },
  { name: 'Source Code Pro', category: 'Monospace', googleQuery: 'Source+Code+Pro:wght@400;600;700' },
  { name: 'IBM Plex Mono', category: 'Monospace', googleQuery: 'IBM+Plex+Mono:wght@400;500;600;700' },
  { name: 'Consolas', category: 'Monospace', googleQuery: '', systemSafe: true },
  { name: 'Courier New', category: 'Monospace', googleQuery: '', systemSafe: true },
  { name: 'Lucida Console', category: 'Monospace', googleQuery: '', systemSafe: true }
];

export const FONT_PAIRING_SUGGESTIONS: Array<{
  id: string;
  name: string;
  mood: string;
  heading: string;
  display: string;
  body: string;
  nav: string;
  button: string;
}> = [
  { id: 'editorial-classic', name: 'Editorial Vogue', mood: 'Refined Serif + Clean Sans', heading: 'Playfair Display', display: 'Playfair Display', body: 'Inter', nav: 'Work Sans', button: 'Inter' },
  { id: 'modern-saas', name: 'Modern SaaS Studio', mood: 'Geometric Precision', heading: 'Plus Jakarta Sans', display: 'Space Grotesk', body: 'Inter', nav: 'Inter', button: 'Plus Jakarta Sans' },
  { id: 'classic-office', name: 'Executive Word Suite', mood: 'Familiar Document Clarity', heading: 'Georgia', display: 'Cambria', body: 'Calibri', nav: 'Segoe UI', button: 'Segoe UI' },
  { id: 'luxury-maison', name: 'Luxury Maison', mood: 'Gallery Serif + Minimal Sans', heading: 'Cormorant Garamond', display: 'Baskerville', body: 'Lato', nav: 'Montserrat', button: 'Montserrat' },
  { id: 'creative-bold', name: 'Studio Expressive', mood: 'Avant-Garde Display', heading: 'Syne', display: 'Archivo Black', body: 'Manrope', nav: 'Manrope', button: 'Space Grotesk' },
  { id: 'tech-mono', name: 'Developer Precision', mood: 'Technical & Scannable', heading: 'Space Grotesk', display: 'Bahnschrift', body: 'IBM Plex Sans', nav: 'IBM Plex Mono', button: 'JetBrains Mono' }
];

export function buildGoogleFontsHref(fontNames: string[]): string {
  const unique = Array.from(new Set(fontNames.filter(Boolean)));
  const families = unique
    .map(name => FONT_OPTIONS.find(f => f.name === name)?.googleQuery)
    .filter(Boolean) as string[];
  if (families.length === 0) families.push('Inter:wght@400;600;700');
  return `https://fonts.googleapis.com/css2?${families.map(f => `family=${f}`).join('&')}&display=swap`;
}

export function ensureGoogleFontsLoaded(fontNames: string[], doc?: Document): void {
  if (typeof window === 'undefined') return;
  const targetDoc = doc || window.document;
  if (!targetDoc?.head) return;
  const href = buildGoogleFontsHref(fontNames);
  const existing = targetDoc.getElementById('bx-dynamic-fonts') as HTMLLinkElement | null;
  if (existing) {
    if (existing.href !== href) existing.href = href;
    return;
  }
  const link = targetDoc.createElement('link');
  link.id = 'bx-dynamic-fonts';
  link.rel = 'stylesheet';
  link.href = href;
  targetDoc.head.appendChild(link);
}

export const COLOUR_PALETTES: Array<{
  id: string;
  name: string;
  description: string;
  colours: Omit<ColourSystemConfig, 'paletteName'>;
}> = [
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Warm ivory canvas paired with crisp navy ink and subtle lavender focus.',
    colours: {
      primary: '#182238',
      secondary: '#F1EFFA',
      accent: '#8B7CF6',
      background: '#F8F7F4',
      surface: '#FFFFFF',
      headingText: '#182238',
      bodyText: '#657087',
      buttonBg: '#182238',
      buttonText: '#FFFFFF',
      border: '#E8E7ED',
      cardBg: '#FFFFFF',
      footerBg: '#FFFFFF'
    }
  },
  {
    id: 'luxury',
    name: 'Luxury',
    description: 'Warm alabaster paired with deep obsidian ink and burnished copper.',
    colours: {
      primary: '#1E1B18',
      secondary: '#F5EFE8',
      accent: '#B78A68',
      background: '#FAF8F5',
      surface: '#FFFFFF',
      headingText: '#1E1B18',
      bodyText: '#5F574F',
      buttonBg: '#1E1B18',
      buttonText: '#FAF8F5',
      border: '#E9E0D6',
      cardBg: '#FFFFFF',
      footerBg: '#F5EFE8'
    }
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Authoritative slate navy with trustworthy cobalt action highlights.',
    colours: {
      primary: '#1B365D',
      secondary: '#EEF3F9',
      accent: '#2B6CB0',
      background: '#F6F8FB',
      surface: '#FFFFFF',
      headingText: '#10243E',
      bodyText: '#4F6078',
      buttonBg: '#1B365D',
      buttonText: '#FFFFFF',
      border: '#DCE4EE',
      cardBg: '#FFFFFF',
      footerBg: '#EEF3F9'
    }
  },
  {
    id: 'modern',
    name: 'Modern',
    description: 'Balanced studio violet and pale sky accents on clean white surfaces.',
    colours: {
      primary: '#5B4BC4',
      secondary: '#EFF4FF',
      accent: '#8B7CF6',
      background: '#F7F8FC',
      surface: '#FFFFFF',
      headingText: '#151D33',
      bodyText: '#58647D',
      buttonBg: '#5B4BC4',
      buttonText: '#FFFFFF',
      border: '#E4E7F2',
      cardBg: '#FFFFFF',
      footerBg: '#FFFFFF'
    }
  },
  {
    id: 'technology',
    name: 'Technology',
    description: 'Crisp sapphire and electric indigo tones for software products.',
    colours: {
      primary: '#2563EB',
      secondary: '#EEF2FF',
      accent: '#7C3AED',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      headingText: '#0F172A',
      bodyText: '#475569',
      buttonBg: '#2563EB',
      buttonText: '#FFFFFF',
      border: '#E2E8F0',
      cardBg: '#FFFFFF',
      footerBg: '#F1F5F9'
    }
  },
  {
    id: 'creative',
    name: 'Creative',
    description: 'Expressive terracotta and violet accents for design studios.',
    colours: {
      primary: '#D95D39',
      secondary: '#FFF3EE',
      accent: '#8B5CF6',
      background: '#FDFBF9',
      surface: '#FFFFFF',
      headingText: '#23192D',
      bodyText: '#62566D',
      buttonBg: '#D95D39',
      buttonText: '#FFFFFF',
      border: '#EFE4DF',
      cardBg: '#FFFFFF',
      footerBg: '#FFF8F5'
    }
  },
  {
    id: 'nature',
    name: 'Nature',
    description: 'Botanical forest sage and soft mint surfaces with organic clarity.',
    colours: {
      primary: '#1F6E52',
      secondary: '#ECF6F1',
      accent: '#269B73',
      background: '#F7F8F4',
      surface: '#FFFFFF',
      headingText: '#142921',
      bodyText: '#51665E',
      buttonBg: '#1F6E52',
      buttonText: '#FFFFFF',
      border: '#DDE7E1',
      cardBg: '#FFFFFF',
      footerBg: '#ECF6F1'
    }
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Clean academic white surfaces with soft green, teal accents, and deep navy ink.',
    colours: {
      primary: '#0F766E',
      secondary: '#E6F7F4',
      accent: '#14B8A6',
      background: '#F8FBFA',
      surface: '#FFFFFF',
      headingText: '#14223B',
      bodyText: '#4B5E73',
      buttonBg: '#0F766E',
      buttonText: '#FFFFFF',
      border: '#DCECE8',
      cardBg: '#FFFFFF',
      footerBg: '#FFFFFF'
    }
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    description: 'Calm clinical sky blue and soothing mint clarity.',
    colours: {
      primary: '#0369A1',
      secondary: '#E0F2FE',
      accent: '#0D9488',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      headingText: '#0C2D48',
      bodyText: '#475569',
      buttonBg: '#0369A1',
      buttonText: '#FFFFFF',
      border: '#E0EBF5',
      cardBg: '#FFFFFF',
      footerBg: '#FFFFFF'
    }
  },
  {
    id: 'e-commerce',
    name: 'E-commerce',
    description: 'High-contrast retail charcoal with crisp amber action accents.',
    colours: {
      primary: '#111827',
      secondary: '#FEF3C7',
      accent: '#D97706',
      background: '#FAFAFA',
      surface: '#FFFFFF',
      headingText: '#111827',
      bodyText: '#4B5563',
      buttonBg: '#111827',
      buttonText: '#FFFFFF',
      border: '#E5E7EB',
      cardBg: '#FFFFFF',
      footerBg: '#F3F4F6'
    }
  },
  {
    id: 'dark',
    name: 'Dark',
    description: 'Deep obsidian slate canvas with luminous lavender and ice-blue accents.',
    colours: {
      primary: '#8B7CF6',
      secondary: '#1D253D',
      accent: '#A8C5F5',
      background: '#0E1424',
      surface: '#151E34',
      headingText: '#F8FAFC',
      bodyText: '#A8B3CB',
      buttonBg: '#8B7CF6',
      buttonText: '#FFFFFF',
      border: '#273250',
      cardBg: '#151E34',
      footerBg: '#10172A'
    }
  },
  {
    id: 'pastel',
    name: 'Pastel',
    description: 'Soft powder lavender and sky mist tones with accessible navy ink.',
    colours: {
      primary: '#6E63D4',
      secondary: '#F1EFFA',
      accent: '#7BA8E8',
      background: '#FAF9FC',
      surface: '#FFFFFF',
      headingText: '#232B47',
      bodyText: '#636D87',
      buttonBg: '#6E63D4',
      buttonText: '#FFFFFF',
      border: '#EAE6F4',
      cardBg: '#FFFFFF',
      footerBg: '#F1EFFA'
    }
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    description: 'Pure editorial charcoal, cool pearl grey, and high-contrast ink.',
    colours: {
      primary: '#18181B',
      secondary: '#F4F4F5',
      accent: '#52525B',
      background: '#FAFAFA',
      surface: '#FFFFFF',
      headingText: '#09090B',
      bodyText: '#52525B',
      buttonBg: '#18181B',
      buttonText: '#FFFFFF',
      border: '#E4E4E7',
      cardBg: '#FFFFFF',
      footerBg: '#F4F4F5'
    }
  },
  {
    id: 'warm',
    name: 'Warm',
    description: 'Sandstone cream surfaces paired with rich espresso and warm ochre.',
    colours: {
      primary: '#7C2D12',
      secondary: '#FFEDD5',
      accent: '#C2410C',
      background: '#FFFBF7',
      surface: '#FFFFFF',
      headingText: '#29150E',
      bodyText: '#6B4F43',
      buttonBg: '#7C2D12',
      buttonText: '#FFFFFF',
      border: '#F3DFCE',
      cardBg: '#FFFFFF',
      footerBg: '#FEF3E7'
    }
  },
  {
    id: 'cool',
    name: 'Cool',
    description: 'Glacier slate and calm cerulean highlights for balanced data interfaces.',
    colours: {
      primary: '#1D4ED8',
      secondary: '#EBF3FF',
      accent: '#0891B2',
      background: '#F5F9FC',
      surface: '#FFFFFF',
      headingText: '#13243A',
      bodyText: '#4F637A',
      buttonBg: '#1D4ED8',
      buttonText: '#FFFFFF',
      border: '#DCE7F3',
      cardBg: '#FFFFFF',
      footerBg: '#EBF3FF'
    }
  },
  {
    id: 'monochromatic',
    name: 'Monochromatic',
    description: 'Tonal indigo scale layered cleanly from mist to midnight.',
    colours: { primary: '#312E81', secondary: '#E0E7FF', accent: '#6366F1', background: '#F5F7FF', surface: '#FFFFFF', headingText: '#1E1B4B', bodyText: '#4338CA', mutedText: '#6366F1', buttonBg: '#312E81', buttonText: '#FFFFFF', linkColor: '#4F46E5', hoverColor: '#4338CA', border: '#C7D2FE', cardBg: '#FFFFFF', footerBg: '#EEF2FF' }
  },
  {
    id: 'analogous',
    name: 'Analogous',
    description: 'Adjacent teal, emerald, and seafoam harmony.',
    colours: { primary: '#0F766E', secondary: '#CCFBF1', accent: '#0284C7', background: '#F4FBF9', surface: '#FFFFFF', headingText: '#0F292E', bodyText: '#3B6168', mutedText: '#64858C', buttonBg: '#0F766E', buttonText: '#FFFFFF', linkColor: '#0284C7', hoverColor: '#0D9488', border: '#BFECE5', cardBg: '#FFFFFF', footerBg: '#E6F9F5' }
  },
  {
    id: 'complementary',
    name: 'Complementary',
    description: 'Crisp cobalt balanced against warm terracotta contrast.',
    colours: { primary: '#1E40AF', secondary: '#DBEAFE', accent: '#EA580C', background: '#F8FAFC', surface: '#FFFFFF', headingText: '#0F172A', bodyText: '#475569', mutedText: '#64748B', buttonBg: '#1E40AF', buttonText: '#FFFFFF', linkColor: '#EA580C', hoverColor: '#C2410C', border: '#CBD5E1', cardBg: '#FFFFFF', footerBg: '#EFF6FF' }
  },
  {
    id: 'triadic',
    name: 'Triadic',
    description: 'Balanced violet, amber, and teal triadic harmony.',
    colours: { primary: '#6D28D9', secondary: '#EDE9FE', accent: '#D97706', background: '#FAF8FF', surface: '#FFFFFF', headingText: '#1F1638', bodyText: '#524A6E', mutedText: '#7C7499', buttonBg: '#6D28D9', buttonText: '#FFFFFF', linkColor: '#0D9488', hoverColor: '#5B21B6', border: '#DDD6FE', cardBg: '#FFFFFF', footerBg: '#F3EEFF' }
  },
  {
    id: 'split-complementary',
    name: 'Split Complementary',
    description: 'Plum primary paired with emerald and golden ochre accents.',
    colours: { primary: '#7E22CE', secondary: '#F3E8FF', accent: '#059669', background: '#FCF9FF', surface: '#FFFFFF', headingText: '#23123A', bodyText: '#5B4973', mutedText: '#82719A', buttonBg: '#7E22CE', buttonText: '#FFFFFF', linkColor: '#059669', hoverColor: '#6B21A8', border: '#E9D5FF', cardBg: '#FFFFFF', footerBg: '#F5EBFF' }
  },
  {
    id: 'earth-tones',
    name: 'Earth Tones',
    description: 'Olive bark, clay sand, and warm linen organic tones.',
    colours: { primary: '#4D5D3B', secondary: '#EAE6DA', accent: '#A4643E', background: '#F7F4EE', surface: '#FFFFFF', headingText: '#262B1F', bodyText: '#5D5B4F', mutedText: '#827F71', buttonBg: '#4D5D3B', buttonText: '#FFFFFF', linkColor: '#A4643E', hoverColor: '#3B482D', border: '#DDD6C7', cardBg: '#FFFFFF', footerBg: '#EFECE3' }
  },
  {
    id: 'neon',
    name: 'Neon',
    description: 'Electric cyber cyan and ultraviolet glow over midnight ink.',
    colours: { primary: '#00E5FF', secondary: '#171C3A', accent: '#C026D3', background: '#090D1F', surface: '#111834', headingText: '#F8FAFC', bodyText: '#CBD5E1', mutedText: '#94A3B8', buttonBg: '#00E5FF', buttonText: '#090D1F', linkColor: '#38BDF8', hoverColor: '#22D3EE', border: '#27325C', cardBg: '#111834', footerBg: '#060916' }
  },
  {
    id: 'vibrant',
    name: 'Vibrant',
    description: 'Energetic magenta coral with bright royal indigo highlights.',
    colours: { primary: '#E11D48', secondary: '#FFE4E6', accent: '#4F46E5', background: '#FFFDFD', surface: '#FFFFFF', headingText: '#1F1228', bodyText: '#574A60', mutedText: '#81738A', buttonBg: '#E11D48', buttonText: '#FFFFFF', linkColor: '#4F46E5', hoverColor: '#BE123C', border: '#F5D0D8', cardBg: '#FFFFFF', footerBg: '#FFF1F2' }
  },
  {
    id: 'muted',
    name: 'Muted',
    description: 'Desaturated slate sage and dusty rose for calm reading.',
    colours: { primary: '#475569', secondary: '#E8ECEF', accent: '#9B7B76', background: '#F6F7F8', surface: '#FFFFFF', headingText: '#1E293B', bodyText: '#64748B', mutedText: '#94A3B8', buttonBg: '#475569', buttonText: '#FFFFFF', linkColor: '#9B7B76', hoverColor: '#334155', border: '#DCE1E6', cardBg: '#FFFFFF', footerBg: '#ECEFF2' }
  },
  {
    id: 'minimal-bw',
    name: 'Minimal Black and White',
    description: 'Pure high-contrast gallery black on crisp paper white.',
    colours: { primary: '#0A0A0A', secondary: '#F4F4F5', accent: '#262626', background: '#FFFFFF', surface: '#FFFFFF', headingText: '#0A0A0A', bodyText: '#525252', mutedText: '#737373', buttonBg: '#0A0A0A', buttonText: '#FFFFFF', linkColor: '#0A0A0A', hoverColor: '#404040', border: '#E5E5E5', cardBg: '#FFFFFF', footerBg: '#F9F9F9' }
  },
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    description: 'Deep obsidian velvet paired with burnished champagne gold.',
    colours: { primary: '#C59B4F', secondary: '#211D17', accent: '#D4AF37', background: '#12100E', surface: '#1B1814', headingText: '#FAF6EE', bodyText: '#D6CFC2', mutedText: '#A89F91', buttonBg: '#C59B4F', buttonText: '#12100E', linkColor: '#E5C158', hoverColor: '#D4AF37', border: '#352F26', cardBg: '#1B1814', footerBg: '#0D0B09' }
  },
  {
    id: 'corporate-blue',
    name: 'Corporate Blue',
    description: 'Authoritative enterprise navy and crisp cobalt clarity.',
    colours: { primary: '#1E3A8A', secondary: '#DBEAFE', accent: '#2563EB', background: '#F8FAFC', surface: '#FFFFFF', headingText: '#0F172A', bodyText: '#475569', mutedText: '#64748B', buttonBg: '#1E3A8A', buttonText: '#FFFFFF', linkColor: '#2563EB', hoverColor: '#1D4ED8', border: '#CBD5E1', cardBg: '#FFFFFF', footerBg: '#EFF6FF' }
  },
  {
    id: 'nature-inspired',
    name: 'Nature Inspired',
    description: 'Moss green, cedar leaf, and morning mist ivory.',
    colours: { primary: '#166534', secondary: '#DCFCE7', accent: '#65A30D', background: '#F7FAF7', surface: '#FFFFFF', headingText: '#142619', bodyText: '#4B5E50', mutedText: '#728577', buttonBg: '#166534', buttonText: '#FFFFFF', linkColor: '#15803D', hoverColor: '#14532D', border: '#D1E7D5', cardBg: '#FFFFFF', footerBg: '#ECFDF3' }
  },
  {
    id: 'warm-colours',
    name: 'Warm Colours',
    description: 'Burnt sienna, honey gold, and warm ivory canvas.',
    colours: { primary: '#B45309', secondary: '#FEF3C7', accent: '#DC2626', background: '#FFFDF8', surface: '#FFFFFF', headingText: '#2D1A0E', bodyText: '#6B4E3D', mutedText: '#947462', buttonBg: '#B45309', buttonText: '#FFFFFF', linkColor: '#DC2626', hoverColor: '#92400E', border: '#F2DFC6', cardBg: '#FFFFFF', footerBg: '#FEF7E8' }
  },
  {
    id: 'cool-colours',
    name: 'Cool Colours',
    description: 'Arctic teal, sapphire, and frosted ice slate.',
    colours: { primary: '#0369A1', secondary: '#E0F2FE', accent: '#0D9488', background: '#F4FAFC', surface: '#FFFFFF', headingText: '#0C283B', bodyText: '#47657A', mutedText: '#6E899C', buttonBg: '#0369A1', buttonText: '#FFFFFF', linkColor: '#0D9488', hoverColor: '#075985', border: '#CDE4EF', cardBg: '#FFFFFF', footerBg: '#E6F5FA' }
  },
  {
    id: 'retro',
    name: 'Retro',
    description: '70s mustard, avocado sage, and burnt tangerine print.',
    colours: { primary: '#B85D19', secondary: '#F7E7CE', accent: '#2D6A4F', background: '#FBF6EE', surface: '#FFFDF9', headingText: '#2B2118', bodyText: '#5C4D40', mutedText: '#857466', buttonBg: '#B85D19', buttonText: '#FFFFFF', linkColor: '#2D6A4F', hoverColor: '#994810', border: '#E4D5C1', cardBg: '#FFFDF9', footerBg: '#F4E9D8' }
  },
  {
    id: 'gradient-palettes',
    name: 'Gradient Palettes',
    description: 'Luminous violet-to-indigo gradient highlights on crisp ivory.',
    colours: { primary: '#6366F1', secondary: '#EEF2FF', accent: '#EC4899', background: '#FAFAFF', surface: '#FFFFFF', headingText: '#18183A', bodyText: '#54567A', mutedText: '#7D7FA3', buttonBg: '#6366F1', buttonText: '#FFFFFF', linkColor: '#EC4899', hoverColor: '#4F46E5', border: '#E0E2F8', cardBg: '#FFFFFF', footerBg: '#F2F3FF', gradientEnabled: true, gradientDirection: '135deg', gradientFrom: '#6366F1', gradientTo: '#EC4899' }
  }
];

export const UI_STYLE_OPTIONS = UI_STYLE_NAMES;

export const ALL_PAGE_TEMPLATES = EXTENDED_PAGE_CATALOG.map(t => ({
  slug: t.slug,
  name: t.name,
  purpose: t.purpose,
  category: t.category,
  roleScope: t.roleScope
}));

export function getDefaultInteractionGroups(category: WebsiteCategory): InteractionGroupsConfig {
  const isEdu = category === 'Education';
  const isEcom = category === 'Ecommerce';
  const isSaaS = category === 'SaaS';
  return {
    navigation: {
      stickyNav: true,
      dropdownMenus: true,
      megaMenus: isEcom || isEdu,
      collapsibleSidebar: isEdu || isSaaS,
      mobileHamburger: true,
      activeIndicators: true,
      smoothScroll: true
    },
    buttons: {
      hoverColorChange: true,
      scaleOnHover: category !== 'Business',
      iconMovement: true,
      rippleEffect: isSaaS || isEdu,
      loadingState: true,
      disabledState: true,
      clickFeedback: true
    },
    cards: {
      liftOnHover: true,
      shadowIncrease: true,
      borderHighlight: true,
      imageZoom: isEcom || category === 'Portfolio' || isEdu,
      tiltEffect: category === 'Portfolio' || category === 'Creative' as any,
      expandableCards: isEdu || isSaaS,
      flipCards: false
    },
    forms: {
      liveValidation: true,
      errorMessages: true,
      successMessages: true,
      passwordToggle: isEdu || isSaaS || isEcom,
      multiStepForms: isEcom || isEdu,
      dynamicFields: isEdu || isSaaS,
      inputFocusEffects: true
    },
    page: {
      tabs: isEdu || isSaaS || category === 'Business',
      accordions: true,
      modals: true,
      drawers: isEcom || isEdu,
      tooltips: isEdu || isSaaS,
      popovers: isEdu || isSaaS,
      toastNotifications: true,
      searchSuggestions: isEcom || isEdu || category === 'Blog',
      filtering: isEcom || isEdu || category === 'Portfolio' || category === 'Blog',
      sorting: isEcom || isEdu,
      pagination: isEdu || category === 'Blog' || isEcom,
      infiniteScroll: false
    },
    advanced: {
      dragAndDrop: false,
      interactiveCharts: isEdu || isSaaS,
      liveSearch: isEcom || isEdu || category === 'Blog',
      realtimeNotifications: isEdu || isSaaS || category === 'Social',
      interactiveDashboards: isEdu || isSaaS,
      multiStepOnboarding: isSaaS
    }
  };
}

export function getDefaultFeaturesForSpec(spec?: Partial<ProjectSpecification>): WebsiteFeatureItem[] {
  const cat = spec?.category || 'Custom';
  const rawFeatures = (spec?.mainFeatures || []).join(' ').toLowerCase();
  const isEdu = cat === 'Education';
  const isEcom = cat === 'Ecommerce';
  const isSaaS = cat === 'SaaS';
  const isBlog = cat === 'Blog';
  const isSocial = cat === 'Social';

  return EXTENDED_FEATURE_CATALOG.map(tpl => {
    const lowerName = tpl.name.toLowerCase();
    const mentionedInSpec = rawFeatures.includes(lowerName) || rawFeatures.includes(lowerName.split(' ')[0]);
    let enabled = mentionedInSpec;

    if (tpl.category === 'Education Features') enabled = enabled || isEdu;
    if (tpl.id === 'feat_payments' || tpl.id === 'feat_crm') enabled = enabled || isEcom;
    if (tpl.id === 'feat_subscriptions' || tpl.id === 'feat_invoices') enabled = enabled || isSaaS;
    if (tpl.id === 'feat_blog_mgmt') enabled = enabled || isBlog;
    if (tpl.id === 'feat_rbac' || tpl.id === 'feat_login_logout' || tpl.id === 'feat_profiles') {
      enabled = enabled || isEdu || isSaaS || isSocial;
    }
    if (tpl.id === 'feat_search' || tpl.id === 'feat_filters' || tpl.id === 'feat_notifications') {
      enabled = enabled || isEdu || isEcom || isSaaS || isBlog;
    }
    if (tpl.id === 'feat_contact_forms') enabled = enabled || cat === 'Business' || cat === 'Portfolio' || cat === 'Custom';
    if (tpl.id === 'feat_admin_dash' || tpl.id === 'feat_analytics' || tpl.id === 'feat_reports' || tpl.id === 'feat_user_mgmt') {
      enabled = enabled || isEdu || isSaaS;
    }
    if (tpl.id === 'feat_live_chat' || tpl.id === 'feat_messaging') {
      enabled = enabled || isSocial || (isEdu && /chat|messag/.test(rawFeatures));
    }

    return {
      ...tpl,
      enabled,
      recommended: enabled
    };
  });
}

function normalizePageMatchKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function mapExpectedPagesToItems(spec: ProjectSpecification): WebsitePageItem[] {
  const result: WebsitePageItem[] = [];
  const seenSlugs = new Set<string>();

  const expected = spec.expectedPages || [];
  for (const rawName of expected) {
    const clean = rawName.trim();
    if (!clean) continue;
    const key = normalizePageMatchKey(clean);
    const catalogMatch = EXTENDED_PAGE_CATALOG.find(
      tpl =>
        normalizePageMatchKey(tpl.name) === key ||
        normalizePageMatchKey(tpl.slug) === key ||
        (key === 'about' && tpl.slug === '/about') ||
        (key === 'contact' && tpl.slug === '/contact') ||
        (key === 'courses' && tpl.slug === '/my-courses') ||
        (key === 'studentportal' && tpl.slug === '/student-dashboard') ||
        (key === 'reports' && tpl.slug === '/reports')
    );

    const slug = catalogMatch?.slug || `/${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    result.push({
      id: `pg_${slug.replace(/[^a-z0-9]/gi, '_') || 'home'}_${result.length}`,
      slug,
      name: catalogMatch?.name || clean,
      purpose: catalogMatch?.purpose || `${clean} interactive view for ${spec.websiteName}`,
      enabled: true,
      recommended: true,
      isCustom: !catalogMatch,
      isHomepage: result.length === 0 || slug === '/',
      category: catalogMatch?.category || 'Custom Pages',
      roleScope: catalogMatch?.roleScope
    });
  }

  // Only fall back to Home if user/spec provided zero pages
  if (result.length === 0) {
    result.push({
      id: 'pg_home',
      slug: '/',
      name: 'Home',
      purpose: `Primary workspace entry for ${spec.websiteName}`,
      enabled: true,
      isHomepage: true,
      recommended: true,
      category: 'Common Website Pages'
    });
  }

  return result;
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelLuminance(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getContrastRatio(hex1: string, hex2: string): number | null {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return null;
  const l1 = 0.2126 * channelLuminance(rgb1[0]) + 0.7152 * channelLuminance(rgb1[1]) + 0.0722 * channelLuminance(rgb1[2]);
  const l2 = 0.2126 * channelLuminance(rgb2[0]) + 0.7152 * channelLuminance(rgb2[1]) + 0.0722 * channelLuminance(rgb2[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function validateTechCompatibility(stack: TechStackConfig): Array<{
  severity: 'warning' | 'error';
  message: string;
  suggestion: string;
  patch: Partial<TechStackConfig>;
}> {
  const issues: Array<{
    severity: 'warning' | 'error';
    message: string;
    suggestion: string;
    patch: Partial<TechStackConfig>;
  }> = [];

  if (stack.backend === 'None' && stack.database !== 'None' && stack.database !== 'Supabase') {
    issues.push({
      severity: 'error',
      message: `${stack.database} cannot run securely without a backend API server.`,
      suggestion: 'Enable Node.js / Express backend or switch Database to Supabase / None.',
      patch: { backend: 'Node.js' }
    });
  }

  if (stack.backend === 'None' && stack.auth !== 'None' && stack.database !== 'Supabase') {
    issues.push({
      severity: 'error',
      message: `${stack.auth} authentication requires a backend service for session validation.`,
      suggestion: 'Enable Node.js backend to generate secure auth endpoints.',
      patch: { backend: 'Node.js' }
    });
  }

  if ((stack.frontend === 'Next.js' || stack.frontend === 'SvelteKit' || stack.frontend === 'Nuxt') && ['Python', 'FastAPI', 'Django'].includes(stack.backend)) {
    issues.push({
      severity: 'warning',
      message: `${stack.frontend} paired with ${stack.backend} requires an API proxy / CORS bridge between frontend and backend.`,
      suggestion: 'Switch backend to Node.js or keep configured CORS proxy.',
      patch: { backend: 'Node.js' }
    });
  }

  if (stack.frontend === 'Vue' && stack.styling === 'Styled Components') {
    issues.push({
      severity: 'warning',
      message: 'Styled Components is React-specific; Vue pairs better with Tailwind CSS or Standard CSS.',
      suggestion: 'Switch styling to Tailwind CSS for Vue.',
      patch: { styling: 'Tailwind CSS' }
    });
  }

  if (['Next.js', 'Nuxt', 'SvelteKit'].includes(stack.frontend) && stack.deployment === 'Netlify') {
    issues.push({
      severity: 'warning',
      message: `${stack.frontend} full-stack SSR apps run best on Vercel, Render, Railway, or Docker.`,
      suggestion: 'Switch deployment target to Vercel or Docker.',
      patch: { deployment: 'Vercel' }
    });
  }

  return issues;
}

export function getRecommendedCustomization(category: WebsiteCategory, spec?: ProjectSpecification): BuildexCustomization {
  const designHint = (spec?.designDirection || '').toLowerCase();
  const navHint = (spec?.navigationStructure || '').toLowerCase();

  const wantsSidebar = navHint.includes('sidebar') || designHint.includes('sidebar') || category === 'Education';
  const wantsTealEdu =
    category === 'Education' ||
    /\b(green|teal|lms|academic|college|student|school)\b/.test(designHint + ' ' + (spec?.purpose || '').toLowerCase());

  const paletteId = wantsTealEdu
    ? 'education'
    : category === 'Portfolio'
    ? 'luxury'
    : category === 'SaaS'
    ? 'technology'
    : category === 'Ecommerce'
    ? 'e-commerce'
    : category === 'Business'
    ? 'corporate'
    : category === 'Blog'
    ? 'pastel'
    : 'modern';

  const palette = COLOUR_PALETTES.find(p => p.id === paletteId) || COLOUR_PALETTES[0];
  const colours: ColourSystemConfig = {
    paletteName: palette.name,
    ...palette.colours
  };

  const baseTypography: TypographyConfig = {
    headingFont:
      category === 'Portfolio' || category === 'Blog'
        ? 'Playfair Display'
        : category === 'SaaS' || category === 'Education'
        ? 'Plus Jakarta Sans'
        : 'Inter',
    subheadingFont: category === 'Education' ? 'Plus Jakarta Sans' : 'Inter',
    bodyFont: category === 'Blog' ? 'Merriweather' : 'Inter',
    navFont: 'Inter',
    buttonFont: 'Inter',
    labelFont: 'Inter',
    captionFont: 'Inter',
    headingSize: category === 'Education' ? 36 : 44,
    bodySize: 15,
    headingWeight: 700,
    bodyWeight: 400,
    lineHeight: 1.6,
    letterSpacing: -0.02,
    alignment: wantsSidebar || category === 'Portfolio' ? 'left' : category === 'SaaS' ? 'center' : 'left',
    textTransform: 'none',
    textDecoration: 'none'
  };

  const uiDesign: UIDesignConfig = {
    style:
      category === 'Education'
        ? 'Dashboard UI'
        : category === 'SaaS'
        ? 'Bento Grid'
        : category === 'Portfolio'
        ? 'Editorial'
        : category === 'Ecommerce'
        ? 'Modern Minimal'
        : category === 'Business'
        ? 'Corporate'
        : 'Modern Minimal',
    headerStyle: wantsSidebar ? 'Sidebar Navigation' : category === 'Portfolio' ? 'Minimal' : 'Sticky',
    navigationStyle: wantsSidebar ? 'Sidebar' : 'Horizontal',
    heroLayout:
      category === 'Education'
        ? 'Dashboard preview'
        : category === 'Ecommerce' || category === 'Portfolio'
        ? 'Split screen'
        : 'Centered',
    buttonStyle: category === 'SaaS' || category === 'Education' ? 'Rounded' : 'Rounded',
    cardStyle: category === 'SaaS' ? 'Glass' : 'Border',
    imagePresentation: 'Rounded frame',
    borderRadius: category === 'Business' ? 'md' : 'xl',
    shadowIntensity: 'soft',
    spacing: 'balanced',
    cardSpacing: 'balanced',
    containerWidth: category === 'Education' ? 'max-w-7xl' : 'max-w-6xl',
    gridStructure: category === 'Portfolio' ? '2-column' : '3-column',
    contentAlignment: wantsSidebar ? 'left' : category === 'SaaS' ? 'center' : 'left',
    sectionLayouts: ['Hero', 'Role Modules', 'Interactive Workspace']
  };

  const ux: UXInteractionsConfig = {
    navigationBehavior: wantsSidebar ? 'Role-based collapsible sidebar + active state' : 'Smooth SPA routing with active state',
    search: category === 'Ecommerce' || category === 'Blog' || category === 'Education',
    filters: category === 'Ecommerce' || category === 'Portfolio' || category === 'Blog' || category === 'Education',
    forms: true,
    dashboards: category === 'SaaS' || category === 'Education',
    onboarding: category === 'SaaS',
    authFlows: category === 'SaaS' || category === 'Education' || category === 'Social',
    shoppingExperience: category === 'Ecommerce',
    userProfiles: category === 'SaaS' || category === 'Education' || category === 'Social',
    interactiveSections: true,
    dropdowns: true,
    tabs: category === 'SaaS' || category === 'Education' || category === 'Business',
    modals: true,
    notifications: true,
    groups: getDefaultInteractionGroups(category)
  };

  const animations: AnimationSettings = {
    intensity:
      category === 'Portfolio' || category === 'SaaS' || category === 'Social'
        ? 'Moderate'
        : category === 'Ecommerce' || category === 'Blog'
        ? 'Moderate'
        : 'Subtle',
    pageTransitions: true,
    fadeEffects: true,
    slideEffects: true,
    scrollReveals: true,
    hoverAnimations: true,
    buttonInteractions: true,
    cardAnimations: true,
    parallax: category === 'Portfolio' || category === 'Ecommerce',
    backgroundMotion: category === 'SaaS' || category === 'Social' || category === 'Portfolio',
    threeDEffects: category === 'Portfolio' || category === 'SaaS',
    interactiveEffects: true,
    scaleIn: category !== 'Business',
    staggered: true,
    gradientAnimation: category === 'SaaS' || category === 'Portfolio',
    particleEffects: category === 'Portfolio',
    floatingElements: category === 'Portfolio' || category === 'SaaS' || category === 'Ecommerce' || category === 'Social',
    motionGraphics: category === 'Portfolio' || category === 'SaaS' || category === 'Ecommerce',
    durationMs: category === 'Portfolio' || category === 'SaaS' ? 440 : category === 'Ecommerce' ? 360 : 260,
    delayMs: 40,
    easing: category === 'Portfolio' ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.16, 1, 0.3, 1)',
    direction: category === 'Blog' || category === 'Education' ? 'up' : category === 'Ecommerce' ? 'left' : 'up'
  };

  const techStack: TechStackConfig = {
    frontend: 'React',
    language: 'TypeScript',
    backend: 'Node.js',
    database: 'SQLite',
    styling: 'Tailwind CSS',
    auth: category === 'SaaS' || category === 'Education' || category === 'Social' ? 'Email/password' : 'None',
    deployment: 'Docker',
    contentLanguage: 'English'
  };

  const defaultPagesMap: Record<WebsiteCategory, WebsitePageItem[]> = {
    Ecommerce: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Hero showcase, categories, deals & featured products', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_shop', slug: '/all-products', name: 'All Products', purpose: 'Filterable catalog with cart actions', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_product_details', slug: '/product-details', name: 'Product Details', purpose: 'Gallery, specs, reviews & add to cart', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_cart', slug: '/cart', name: 'Shopping Cart', purpose: 'Cart items, quantity controls & price summary', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_checkout', slug: '/checkout', name: 'Checkout', purpose: 'Delivery address, payment & order confirmation', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_orders', slug: '/orders', name: 'My Orders', purpose: 'Order history, status badges & delivery tracking', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_account', slug: '/account', name: 'Customer Account', purpose: 'Profile, saved addresses & security settings', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_wishlist', slug: '/wishlist', name: 'Wishlist', purpose: 'Saved items for quick purchasing', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_contact', slug: '/contact', name: 'Contact Us', purpose: 'Customer support form', enabled: true, category: 'Common Website Pages' }
    ],
    Restaurant: [
      { id: 'pg_res_home', slug: '/', name: 'Home', purpose: 'Dining hero, categories & signature dishes', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_res_menu', slug: '/menu', name: 'Menu', purpose: 'Categorized dishes with dietary tags & ordering', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_res_res', slug: '/reservations', name: 'Reservations', purpose: 'Book a table by date, time & party size', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_res_cart', slug: '/cart', name: 'Cart & Food Order', purpose: 'Review order and place pickup/delivery', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_res_track', slug: '/order-tracking', name: 'Order Tracking', purpose: 'Live kitchen & delivery progress', enabled: true, category: 'E-commerce Pages' },
      { id: 'pg_res_contact', slug: '/contact', name: 'Contact & Location', purpose: 'Hours, address & catering inquiry', enabled: true, category: 'Common Website Pages' }
    ],
    Portfolio: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Hero introduction & selected work', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_portfolio', slug: '/portfolio', name: 'Portfolio', purpose: 'Case studies & gallery', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_about', slug: '/about', name: 'About Us', purpose: 'Bio, capabilities & experience', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_contact', slug: '/contact', name: 'Contact Us', purpose: 'Project inquiry form', enabled: true, category: 'Common Website Pages' }
    ],
    SaaS: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Product overview & interactive hero', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_dashboard', slug: '/dashboard', name: 'SaaS Dashboard', purpose: 'Interactive live workspace metrics', enabled: true, category: 'SaaS and Business Pages' },
      { id: 'pg_pricing', slug: '/pricing', name: 'Pricing', purpose: 'Subscription plans & comparison', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_login', slug: '/login', name: 'Login', purpose: 'Account sign-in', enabled: true, category: 'Authentication Pages' },
      { id: 'pg_signup', slug: '/signup', name: 'Signup', purpose: 'New account onboarding', enabled: true, category: 'Authentication Pages' }
    ],
    Education: [
      { id: 'pg_student_dash', slug: '/student-dashboard', name: 'Student Dashboard', purpose: 'Enrolled courses, deadlines & GPA', enabled: true, isHomepage: true, category: 'Education and LMS Pages', roleScope: ['Student'] },
      { id: 'pg_my_courses', slug: '/my-courses', name: 'My Courses', purpose: 'Enrolled & active classes', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher'] },
      { id: 'pg_assignments', slug: '/assignments', name: 'Assignments', purpose: 'Task submissions & grading', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher'] },
      { id: 'pg_assessments', slug: '/assessments', name: 'Assessments', purpose: 'Online quizzes & tests', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher'] },
      { id: 'pg_attendance', slug: '/attendance', name: 'Attendance', purpose: 'Course attendance logs', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher'] },
      { id: 'pg_gradebook', slug: '/gradebook', name: 'Gradebook', purpose: 'Grades & evaluation transcripts', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher', 'Administrator'] },
      { id: 'pg_progress', slug: '/learning-progress', name: 'Learning Progress', purpose: 'Personalized skill & topic progress', enabled: true, category: 'Education and LMS Pages', roleScope: ['Student', 'Teacher'] },
      { id: 'pg_teacher_dash', slug: '/teacher-dashboard', name: 'Teacher Dashboard', purpose: 'Faculty courses & evaluation overview', enabled: true, category: 'Education and LMS Pages', roleScope: ['Teacher'] },
      { id: 'pg_mgmt_dash', slug: '/management-dashboard', name: 'Management Dashboard', purpose: 'Institution analytics & rosters', enabled: true, category: 'Education and LMS Pages', roleScope: ['Administrator'] },
      { id: 'pg_login', slug: '/login', name: 'Login', purpose: 'Role-based account sign-in', enabled: true, category: 'Authentication Pages', roleScope: ['Student', 'Teacher', 'Administrator'] }
    ],
    Business: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Company value proposition & trust metrics', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_about', slug: '/about', name: 'About Us', purpose: 'Leadership, mission & story', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_services', slug: '/services', name: 'Services', purpose: 'Core business solutions', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_contact', slug: '/contact', name: 'Contact Us', purpose: 'Consultation booking form', enabled: true, category: 'Common Website Pages' }
    ],
    Blog: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Featured story & editorial header', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_blog', slug: '/blog', name: 'Blog', purpose: 'Filterable article archive', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_blog_details', slug: '/blog-details', name: 'Blog Details', purpose: 'Full article reading view', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_contact', slug: '/contact', name: 'Contact Us', purpose: 'Newsletter & submissions', enabled: true, category: 'Common Website Pages' }
    ],
    Social: [
      { id: 'pg_home', slug: '/community', name: 'Community Home', purpose: 'Trending discussions & activity', enabled: true, isHomepage: true, category: 'Social and Community Pages' },
      { id: 'pg_groups', slug: '/groups', name: 'Groups', purpose: 'Topic communities', enabled: true, category: 'Social and Community Pages' },
      { id: 'pg_discussions', slug: '/discussions', name: 'Discussions', purpose: 'Threaded Q&A topics', enabled: true, category: 'Social and Community Pages' },
      { id: 'pg_messaging', slug: '/messaging', name: 'Messaging', purpose: 'Direct chats', enabled: true, category: 'Social and Community Pages' }
    ],
    Custom: [
      { id: 'pg_home', slug: '/', name: 'Home', purpose: 'Primary application landing view', enabled: true, isHomepage: true, category: 'Common Website Pages' },
      { id: 'pg_about', slug: '/about', name: 'About Us', purpose: 'Overview & capabilities', enabled: true, category: 'Common Website Pages' },
      { id: 'pg_contact', slug: '/contact', name: 'Contact Us', purpose: 'Contact & feedback form', enabled: true, category: 'Common Website Pages' }
    ]
  };

  const pages =
    spec && Array.isArray(spec.expectedPages) && spec.expectedPages.length > 0
      ? mapExpectedPagesToItems(spec)
      : defaultPagesMap[category] || defaultPagesMap.Custom;

  const features = getDefaultFeaturesForSpec(spec || { category });
  const siteTitle = spec?.websiteName || `${category} Experience`;
  const slugHost =
    siteTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'buildex-site';
  const rawDesc =
    spec?.purpose ||
    `Responsive ${category.toLowerCase()} web application designed with clean navigation, interactive components, and semantic structure.`;
  const metaDescription = rawDesc.length > 156 ? `${rawDesc.slice(0, 153)}...` : rawDesc;
  const keywordPool = Array.from(
    new Set(
      [
        siteTitle,
        category,
        ...(spec?.mainFeatures || []).slice(0, 4),
        ...pages.filter((p) => p.enabled).slice(0, 3).map((p) => p.name)
      ]
        .map((k) => String(k || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 8);

  const seo: SeoConfig = {
    siteTitle,
    metaDescription,
    keywords: keywordPool,
    canonicalUrl: `https://${slugHost}.example.com`,
    socialImageUrl: '/brand-mark.svg',
    allowIndexing: true,
    structuredDataType: 'Auto'
  };

  return {
    typography: baseTypography,
    colours,
    uiDesign,
    ux,
    animations,
    techStack,
    pages,
    features,
    seo
  };
}

export function getDefaultLayoutSections(category: WebsiteCategory, spec?: ProjectSpecification): LayoutSectionConfig[] {
  const brand = spec?.websiteName || 'Your Brand';
  const isEcom = category === 'Ecommerce';
  const isSaaS = category === 'SaaS';
  const isEdu = category === 'Education';
  const isPortfolio = category === 'Portfolio';

  const base: LayoutSectionConfig[] = [
    {
      id: 'sec_hero',
      type: 'hero',
      title: brand,
      subtitle: spec?.purpose || 'Modern responsive web experience crafted with BUILDEX Design Studio.',
      visible: true,
      layoutMode: isPortfolio ? 'split-screen' : isSaaS ? 'container' : isEcom ? 'full-width' : 'container',
      padding: 'spacious',
      alignment: isSaaS ? 'center' : 'left',
      useGradient: isSaaS,
      columns: 2,
      ctaLabel: isEcom ? 'Shop Collection' : isEdu ? 'Start Learning' : 'Get Started',
      secondaryCtaLabel: isEcom ? 'Browse Categories' : 'Explore Features',
      backgroundTone: isSaaS ? 'gradient' : 'default',
      order: 0
    },
    {
      id: 'sec_stats',
      type: 'stats',
      title: isEcom ? 'Store Highlights' : isEdu ? 'Learning Impact' : 'Key Metrics',
      subtitle: 'Trusted clarity backed by real-time design tokens and responsive layouts.',
      visible: true,
      layoutMode: 'container',
      padding: 'compact',
      columns: 4,
      backgroundTone: 'surface',
      order: 1
    },
    {
      id: 'sec_catalog',
      type: 'catalog',
      title: isEcom ? 'Featured Products' : isPortfolio ? 'Selected Works' : isEdu ? 'Active Courses' : 'Core Offerings',
      subtitle: isEcom
        ? 'Browse curated collections with instant search, filtering, and shopping bag preview.'
        : 'Filterable showcase adapted to your active UI design system and grid layout.',
      visible: true,
      layoutMode: isPortfolio ? '2-column' : '3-column',
      padding: 'balanced',
      columns: isPortfolio ? 2 : 3,
      backgroundTone: 'default',
      order: 2
    },
    {
      id: 'sec_features',
      type: 'features',
      title: isEcom ? 'Why Shop With Us' : 'Platform Capabilities',
      subtitle: 'Designed for speed, accessibility, and seamless cross-device consistency.',
      visible: true,
      layoutMode: '3-column',
      padding: 'balanced',
      columns: 3,
      backgroundTone: 'secondary',
      order: 3
    },
    {
      id: 'sec_testimonials',
      type: 'testimonials',
      title: isEcom ? 'Customer Reviews' : 'What Users Say',
      subtitle: 'Verified feedback structure ready for real customer stories.',
      visible: true,
      layoutMode: '3-column',
      padding: 'balanced',
      columns: 3,
      backgroundTone: 'surface',
      order: 4
    },
    {
      id: 'sec_faq',
      type: 'faq',
      title: 'Frequently Asked Questions',
      subtitle: 'Clear answers to common questions about shipping, accounts, and support.',
      visible: !isPortfolio,
      layoutMode: 'container',
      padding: 'balanced',
      columns: 1,
      backgroundTone: 'default',
      order: 5
    },
    {
      id: 'sec_newsletter',
      type: 'newsletter',
      title: isEcom ? 'Join the VIP Drop List' : 'Stay in the Loop',
      subtitle: isEcom
        ? 'Get early access to new arrivals and seasonal offers directly in your inbox.'
        : 'Receive product releases, guides, and updates straight to your email.',
      visible: true,
      layoutMode: 'split-screen',
      padding: 'balanced',
      columns: 2,
      ctaLabel: 'Subscribe',
      backgroundTone: 'secondary',
      order: 6
    },
    {
      id: 'sec_cta',
      type: 'cta',
      title: isEcom ? 'Ready to Upgrade Your Everyday?' : `Start Building with ${brand}`,
      subtitle: 'Explore the complete experience across desktop, tablet, and mobile.',
      visible: true,
      layoutMode: 'full-width',
      padding: 'balanced',
      alignment: 'center',
      useGradient: true,
      ctaLabel: isEcom ? 'Explore Catalog' : 'Get Started Now',
      backgroundTone: 'gradient',
      order: 7
    }
  ];

  return base;
}

export function normalizeCustomization(raw: any, spec?: ProjectSpecification): BuildexCustomization {
  const rec = getRecommendedCustomization(spec?.category || 'Custom', spec);
  const c = raw || {};
  const rawCol = c.colours || {};
  const defaultStops = [
    { id: 'stop_1', color: rawCol.gradientFrom || rawCol.primary || rec.colours.primary, position: 0 },
    { id: 'stop_2', color: rawCol.gradientTo || rawCol.accent || rec.colours.accent, position: 100 }
  ];

  return {
    typography: { ...rec.typography, ...(c.typography || {}) },
    colours: {
      ...rec.colours,
      ...rawCol,
      gradientType: rawCol.gradientType === 'radial' ? 'radial' : 'linear',
      gradientAngle: typeof rawCol.gradientAngle === 'number' ? rawCol.gradientAngle : 135,
      gradientStops:
        Array.isArray(rawCol.gradientStops) && rawCol.gradientStops.length >= 2
          ? rawCol.gradientStops
          : defaultStops,
      gradientTargets: {
        background: false,
        hero: true,
        buttons: true,
        cards: false,
        sections: true,
        ...(rawCol.gradientTargets || {})
      }
    },
    uiDesign: {
      ...rec.uiDesign,
      ...(c.uiDesign || {}),
      style: c.uiDesign?.style === 'Minimalist SaaS' ? 'Modern Minimal' : c.uiDesign?.style || rec.uiDesign.style
    },
    ux: {
      ...rec.ux,
      ...(c.ux || {}),
      groups: {
        navigation: { ...rec.ux.groups!.navigation, ...(c.ux?.groups?.navigation || {}) },
        buttons: { ...rec.ux.groups!.buttons, ...(c.ux?.groups?.buttons || {}) },
        cards: { ...rec.ux.groups!.cards, ...(c.ux?.groups?.cards || {}) },
        forms: { ...rec.ux.groups!.forms, ...(c.ux?.groups?.forms || {}) },
        page: { ...rec.ux.groups!.page, ...(c.ux?.groups?.page || {}) },
        advanced: { ...rec.ux.groups!.advanced, ...(c.ux?.groups?.advanced || {}) }
      }
    },
    animations: { ...rec.animations, ...(c.animations || {}) },
    techStack: { ...rec.techStack, ...(c.techStack || {}) },
    pages: Array.isArray(c.pages) && c.pages.length > 0 ? c.pages : rec.pages,
    features: Array.isArray(c.features) && c.features.length > 0 ? c.features : rec.features,
    seo: {
      ...rec.seo!,
      ...(c.seo || {}),
      keywords: Array.isArray(c.seo?.keywords) ? c.seo.keywords : rec.seo!.keywords
    },
    uxArchitecture: c.uxArchitecture || getDefaultUxArchitecture(spec?.category || 'Custom'),
    layoutSections:
      Array.isArray(c.layoutSections) && c.layoutSections.length > 0
        ? c.layoutSections
        : getDefaultLayoutSections(spec?.category || 'Custom', spec),
    aiHistory: Array.isArray(c.aiHistory) ? c.aiHistory : []
  };
}

export function buildCssTokenMap(c: BuildexCustomization): Record<string, string> {
  const { typography: t, colours: col, uiDesign: ui, animations: anim } = c;
  const radiusMap: Record<string, string> = {
    none: '0px',
    sm: '6px',
    md: '12px',
    xl: '20px',
    full: '28px'
  };
  const radius = radiusMap[ui.borderRadius] || '16px';
  const btnRadius =
    ui.buttonStyle === 'Pill'
      ? '9999px'
      : ui.buttonStyle === 'Square' || ui.borderRadius === 'none'
      ? '0px'
      : ui.buttonStyle === 'Rounded'
      ? radius
      : '8px';
  const shadow =
    ui.shadowIntensity === 'none'
      ? 'none'
      : ui.shadowIntensity === 'elevated'
      ? '0 22px 44px -14px rgba(15, 23, 42, 0.24)'
      : '0 10px 26px -12px rgba(15, 23, 42, 0.11)';
  const sectionPad =
    ui.spacing === 'compact' ? '1.25rem' : ui.spacing === 'spacious' ? '3.5rem' : '2.25rem';
  const cardPad =
    ui.cardSpacing === 'compact' ? '0.85rem' : ui.cardSpacing === 'spacious' ? '1.75rem' : '1.25rem';
  const baseMs =
    anim.durationMs && anim.durationMs > 0
      ? anim.durationMs
      : anim.intensity === 'Subtle'
      ? 220
      : anim.intensity === 'Moderate'
      ? 420
      : 640;
  const motionMs = anim.intensity === 'None' ? '0ms' : `${baseMs}ms`;

  return {
    '--primary-color': col.primary,
    '--secondary-color': col.secondary,
    '--accent-color': col.accent,
    '--background-color': col.background,
    '--surface-color': col.surface,
    '--heading-color': col.headingText,
    '--body-color': col.bodyText,
    '--button-color': col.buttonBg,
    '--button-text-color': col.buttonText,
    '--border-color': col.border,
    '--card-bg': col.cardBg,
    '--footer-bg': col.footerBg || col.surface,
    '--hover-color': col.hoverColor || col.accent,
    '--gradient-bg': col.gradientEnabled
      ? `linear-gradient(${col.gradientDirection || '135deg'}, ${col.gradientFrom || col.primary}, ${col.gradientTo || col.accent})`
      : 'none',
    // Aliases for generated app components
    '--color-primary': col.primary,
    '--color-secondary': col.secondary,
    '--color-accent': col.accent,
    '--color-bg': col.background,
    '--color-surface': col.surface,
    '--color-heading': col.headingText,
    '--color-body': col.bodyText,
    '--color-btn-bg': col.buttonBg,
    '--color-btn-text': col.buttonText,
    '--color-border': col.border,
    '--color-card': col.cardBg,
    '--color-footer': col.footerBg || col.surface,
    // Typography
    '--font-heading': `'${t.headingFont}', system-ui, sans-serif`,
    '--font-subheading': `'${t.subheadingFont}', system-ui, sans-serif`,
    '--font-body': `'${t.bodyFont}', system-ui, sans-serif`,
    '--font-nav': `'${t.navFont}', system-ui, sans-serif`,
    '--font-button': `'${t.buttonFont}', system-ui, sans-serif`,
    '--font-label': `'${t.labelFont}', system-ui, sans-serif`,
    '--font-caption': `'${t.captionFont}', system-ui, sans-serif`,
    '--heading-size': `${t.headingSize}px`,
    '--body-size': `${t.bodySize}px`,
    '--heading-weight': String(t.headingWeight),
    '--body-weight': String(t.bodyWeight),
    '--line-height': String(t.lineHeight),
    '--letter-spacing': `${t.letterSpacing}em`,
    '--text-transform': t.textTransform,
    '--text-decoration': t.textDecoration || 'none',
    '--text-align': ui.contentAlignment || t.alignment,
    // UI & Motion
    '--radius-card': radius,
    '--radius-btn': btnRadius,
    '--shadow-card': shadow,
    '--section-padding': sectionPad,
    '--card-spacing': cardPad,
    '--motion-duration': motionMs,
    '--motion-delay': `${anim.intensity === 'None' ? 0 : anim.delayMs || 0}ms`,
    '--motion-easing': anim.easing || 'cubic-bezier(0.16, 1, 0.3, 1)'
  };
}
