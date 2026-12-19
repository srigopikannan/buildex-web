import React, { useState } from 'react';
import { CheckCircle2, Layers, Sparkles, Maximize2 } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { VisualUxArchitect } from './VisualUxArchitect';
import type {
  ColourSystemConfig,
  InteractionGroupsConfig,
  UIDesignConfig,
  UXInteractionsConfig,
  UxArchitectureConfig,
  WebsiteCategory,
  WebsitePageItem
} from '../../types/buildex';

interface CustomizeInteractionsPanelProps {
  ux: UXInteractionsConfig;
  defaultGroups: InteractionGroupsConfig;
  onChange: (nextUx: UXInteractionsConfig) => void;
  category?: WebsiteCategory;
  pages?: WebsitePageItem[];
  uiDesign?: UIDesignConfig;
  colours?: ColourSystemConfig;
  uxArchitecture?: UxArchitectureConfig;
  onChangeUxArchitecture?: (next: UxArchitectureConfig) => void;
}

const INTERACTION_SECTIONS: Array<{
  group: keyof InteractionGroupsConfig;
  title: string;
  items: Array<{ key: string; label: string; topFlag?: keyof UXInteractionsConfig }>;
}> = [
  {
    group: 'navigation',
    title: 'Navigation Interactions',
    items: [
      { key: 'stickyNav', label: 'Sticky Navigation' },
      { key: 'dropdownMenus', label: 'Dropdown Menus', topFlag: 'dropdowns' },
      { key: 'megaMenus', label: 'Mega Menus' },
      { key: 'collapsibleSidebar', label: 'Collapsible Sidebar' },
      { key: 'mobileHamburger', label: 'Mobile Hamburger Menu' },
      { key: 'activeIndicators', label: 'Active Navigation Indicators' },
      { key: 'smoothScroll', label: 'Smooth Scrolling' }
    ]
  },
  {
    group: 'buttons',
    title: 'Button Interactions',
    items: [
      { key: 'hoverColorChange', label: 'Hover Colour Change' },
      { key: 'scaleOnHover', label: 'Scale on Hover' },
      { key: 'iconMovement', label: 'Icon Movement' },
      { key: 'rippleEffect', label: 'Ripple Effect' },
      { key: 'loadingState', label: 'Loading State' },
      { key: 'disabledState', label: 'Disabled State' },
      { key: 'clickFeedback', label: 'Click Feedback' }
    ]
  },
  {
    group: 'cards',
    title: 'Card Interactions',
    items: [
      { key: 'liftOnHover', label: 'Lift on Hover' },
      { key: 'shadowIncrease', label: 'Shadow Increase' },
      { key: 'borderHighlight', label: 'Border Highlight' },
      { key: 'imageZoom', label: 'Image Zoom' },
      { key: 'tiltEffect', label: 'Tilt Effect' },
      { key: 'expandableCards', label: 'Expandable Cards' },
      { key: 'flipCards', label: 'Flip Cards' }
    ]
  },
  {
    group: 'forms',
    title: 'Form Interactions',
    items: [
      { key: 'liveValidation', label: 'Live Validation', topFlag: 'forms' },
      { key: 'errorMessages', label: 'Error Messages' },
      { key: 'successMessages', label: 'Success Messages' },
      { key: 'passwordToggle', label: 'Password Visibility Toggle' },
      { key: 'multiStepForms', label: 'Multi-Step Forms' },
      { key: 'dynamicFields', label: 'Dynamic Fields' },
      { key: 'inputFocusEffects', label: 'Input Focus Effects' }
    ]
  },
  {
    group: 'page',
    title: 'Page Interactions',
    items: [
      { key: 'tabs', label: 'Tabs', topFlag: 'tabs' },
      { key: 'accordions', label: 'Accordions' },
      { key: 'modals', label: 'Modals', topFlag: 'modals' },
      { key: 'drawers', label: 'Drawers' },
      { key: 'tooltips', label: 'Tooltips' },
      { key: 'popovers', label: 'Popovers' },
      { key: 'toastNotifications', label: 'Toast Notifications', topFlag: 'notifications' },
      { key: 'searchSuggestions', label: 'Search Suggestions' },
      { key: 'filtering', label: 'Filtering', topFlag: 'filters' },
      { key: 'sorting', label: 'Sorting' },
      { key: 'pagination', label: 'Pagination' },
      { key: 'infiniteScroll', label: 'Infinite Scrolling' }
    ]
  },
  {
    group: 'advanced',
    title: 'Advanced Interactions',
    items: [
      { key: 'dragAndDrop', label: 'Drag and Drop' },
      { key: 'interactiveCharts', label: 'Interactive Charts' },
      { key: 'liveSearch', label: 'Live Search', topFlag: 'search' },
      { key: 'realtimeNotifications', label: 'Real-Time Notifications' },
      { key: 'interactiveDashboards', label: 'Interactive Dashboards', topFlag: 'dashboards' },
      { key: 'multiStepOnboarding', label: 'Multi-Step Onboarding', topFlag: 'onboarding' }
    ]
  }
];

export const CustomizeInteractionsPanel: React.FC<CustomizeInteractionsPanelProps> = ({
  ux,
  defaultGroups,
  onChange,
  category = 'Custom',
  pages = [],
  uiDesign,
  colours,
  uxArchitecture,
  onChangeUxArchitecture
}) => {
  const [openGroup, setOpenGroup] = useState<keyof InteractionGroupsConfig | 'all'>('all');
  const [architectOpen, setArchitectOpen] = useState(false);
  const groups: InteractionGroupsConfig = ux.groups || defaultGroups;

  const toggleGroupItem = (group: keyof InteractionGroupsConfig, key: string, topFlag?: keyof UXInteractionsConfig) => {
    const currentVal = Boolean((groups[group] as any)[key]);
    const nextVal = !currentVal;
    const nextGroups: InteractionGroupsConfig = {
      ...groups,
      [group]: {
        ...groups[group],
        [key]: nextVal
      }
    };
    const nextUx: UXInteractionsConfig = {
      ...ux,
      groups: nextGroups
    };
    if (topFlag && topFlag !== 'groups' && topFlag !== 'navigationBehavior') {
      (nextUx as any)[topFlag] = nextVal;
    }
    onChange(nextUx);
  };

  return (
    <div className="space-y-4">
      {/* Visual UX Architect Studio Launcher (strictly inside UX Interactions) */}
      {onChangeUxArchitecture && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F1EFFA] via-white to-[#EEF4FD] border border-[#D8D0FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#8B7CF6] text-white flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </span>
              <span className="text-sm font-bold text-[#182238]">Visual UX Architect</span>
              <Badge tone="lavender">
                {uxArchitecture?.canvas?.desktop?.length || 0} UX blocks
              </Badge>
            </div>
            <p className="text-xs text-[#657087]">
              Design your interactive page structure with 24 component categories, 13 prebuilt UX flows, responsive Desktop/Tablet/Mobile canvas, and AI-assisted UX layout.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setArchitectOpen(true)}
            leftIcon={<Maximize2 className="w-3.5 h-3.5" />}
            className="shrink-0"
          >
            Open UX Architect
          </Button>
        </div>
      )}

      {architectOpen && onChangeUxArchitecture && uiDesign && colours && (
        <VisualUxArchitect
          open={architectOpen}
          category={category}
          pages={pages}
          uxArchitecture={uxArchitecture}
          uiDesign={uiDesign}
          colours={colours}
          onChange={onChangeUxArchitecture}
          onClose={() => setArchitectOpen(false)}
        />
      )}

      <div className="p-3 rounded-2xl bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] text-xs flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>
          Toggle any interaction below and test menus, tabs, expandable cards, search suggestions, forms, and modals directly in the live preview.
        </span>
      </div>

      {/* Top Navigation & Primary Experience Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[#182238]">Navigation Behavior</label>
          <select
            aria-label="Navigation Behavior"
            value={ux.navigationBehavior}
            onChange={(e) => onChange({ ...ux, navigationBehavior: e.target.value })}
            className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs text-[#182238]"
          >
            <option value="Role-based collapsible sidebar + active state">Role-based collapsible sidebar + active state</option>
            <option value="Smooth SPA routing with active state">Smooth SPA routing with active state</option>
            <option value="Sticky active highlight">Sticky active highlight</option>
            <option value="Breadcrumb + quick jump">Breadcrumb + quick jump</option>
          </select>
        </div>

        <div className="flex flex-wrap items-end gap-1.5">
          {(['authFlows', 'shoppingExperience', 'userProfiles', 'interactiveSections'] as const).map(flag => {
            const labels: Record<string, string> = {
              authFlows: 'Auth Flows',
              shoppingExperience: 'Shopping Cart',
              userProfiles: 'User Profiles',
              interactiveSections: 'Interactive Sections'
            };
            const on = Boolean(ux[flag]);
            return (
              <button
                key={flag}
                type="button"
                onClick={() => onChange({ ...ux, [flag]: !on })}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                  on ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]' : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                }`}
              >
                {labels[flag]}: {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setOpenGroup('all')}
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
            openGroup === 'all' ? 'bg-[#182238] text-white' : 'bg-[#F8F7F4] text-[#657087] border border-[#E8E7ED]'
          }`}
        >
          All Categories
        </button>
        {INTERACTION_SECTIONS.map(sec => (
          <button
            key={sec.group}
            type="button"
            onClick={() => setOpenGroup(sec.group)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              openGroup === sec.group ? 'bg-[#182238] text-white' : 'bg-[#F8F7F4] text-[#657087] border border-[#E8E7ED]'
            }`}
          >
            {sec.title.replace(' Interactions', '')}
          </button>
        ))}
      </div>

      {/* Grouped Interaction Switches */}
      <div className="space-y-4">
        {INTERACTION_SECTIONS.filter(s => openGroup === 'all' || s.group === openGroup).map(section => (
          <div key={section.group} className="space-y-2">
            <h4 className="text-xs font-bold text-[#182238]">{section.title}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {section.items.map(item => {
                const active = item.topFlag && item.topFlag !== 'groups' && item.topFlag !== 'navigationBehavior'
                  ? Boolean(ux[item.topFlag])
                  : Boolean((groups[section.group] as any)?.[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleGroupItem(section.group, item.key, item.topFlag)}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-semibold transition ${
                      active ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]' : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <Badge tone={active ? 'lavender' : 'neutral'}>{active ? 'Enabled' : 'Off'}</Badge>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
