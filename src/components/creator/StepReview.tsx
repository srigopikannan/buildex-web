import React, { useEffect, useState } from 'react';
import { ArrowLeft, Rocket, CheckCircle2, Edit3, AlertTriangle, ShieldCheck } from 'lucide-react';
import { BuildexApi } from '../../services/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { normalizeCustomization, validateTechCompatibility } from '../../styles/tokens';
import type { CategoryTabId } from './StepCustomize';
import type { BuildexProjectConfig, RequirementCoverageReport } from '../../types/buildex';

interface StepReviewProps {
  config: BuildexProjectConfig;
  loading: boolean;
  onEdit: (tab?: CategoryTabId) => void;
  onGenerate: () => void;
}

export const StepReview: React.FC<StepReviewProps> = ({ config, loading, onEdit, onGenerate }) => {
  const { specification: spec } = config;
  const c = normalizeCustomization(config.customization, spec);
  const enabledPages = c.pages.filter(p => p.enabled);
  const customPages = enabledPages.filter(p => p.isCustom);
  const enabledFeatures = (c.features || []).filter(f => f.enabled);
  const compatIssues = validateTechCompatibility(c.techStack);

  const [coverage, setCoverage] = useState<RequirementCoverageReport | null>(null);

  useEffect(() => {
    BuildexApi.validateRequirements(spec, c, config.referenceAnalysis, config.pagePlan)
      .then(res => setCoverage(res.report))
      .catch(() => {});
  }, [spec, c, config.referenceAnalysis, config.pagePlan]);

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="lavender" className="mb-1.5">Step 11 · Final Review</Badge>
          <h2 className="font-display text-3xl font-bold text-[#182238]">Review Your Website Design</h2>
          <p className="text-xs sm:text-sm text-[#657087] mt-0.5">
            Verify every page, feature, role, typography, colour, design system, UX, and motion selection before generating your preview, AI prompt, and Design System ZIP.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={() => onEdit('typography')} leftIcon={<Edit3 className="w-4 h-4" />}>
            Edit Configuration
          </Button>
          <Button
            variant="primary"
            size="lg"
            loading={loading}
            onClick={onGenerate}
            disabled={compatIssues.some(i => i.severity === 'error')}
            leftIcon={<Rocket className="w-4 h-4 text-[#A8C5F5]" />}
          >
            Generate Website Design
          </Button>
        </div>
      </div>

      {/* Requirement & Compatibility Pre-Generation Check */}
      {(coverage || compatIssues.length > 0) && (
        <div className="space-y-2">
          {coverage && (
            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-start justify-between gap-3 ${
                coverage.passed
                  ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
                  : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
              }`}
            >
              <div className="flex items-start gap-2">
                {coverage.passed ? (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="font-bold">Requirement Verification Checklist: {coverage.summary}</div>
                  {coverage.missingPages.length > 0 && (
                    <div>Requested pages missing in selection: {coverage.missingPages.join(', ')}</div>
                  )}
                  {coverage.unrelatedLeakage.map((u, idx) => (
                    <div key={idx}>{u}</div>
                  ))}
                </div>
              </div>
              {!coverage.passed && (
                <Button size="xs" variant="outline" onClick={() => onEdit('pages')}>
                  Fix Pages
                </Button>
              )}
            </div>
          )}

          {compatIssues.map((issue, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                issue.severity === 'error'
                  ? 'bg-[#FCEEEF] border-[#F7C6CB] text-[#9B2934]'
                  : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
              }`}
            >
              <span>
                <strong>{issue.severity.toUpperCase()}:</strong> {issue.message} ({issue.suggestion})
              </span>
              <Button size="xs" variant="outline" onClick={() => onEdit('stack')}>
                Edit Stack
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Identity, Purpose, Audience & Roles */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#182238]">1. Identity, Purpose &amp; Roles</h3>
            <button type="button" onClick={() => onEdit('features')} className="text-xs text-[#5B4BC4] hover:underline">
              Edit Features
            </button>
          </div>
          <div className="text-xs space-y-2 text-[#657087]">
            <div><strong className="text-[#182238]">Name:</strong> {spec.websiteName}</div>
            <div><strong className="text-[#182238]">Category:</strong> {spec.category}</div>
            <div><strong className="text-[#182238]">Target Audience:</strong> {spec.targetAudience}</div>
            <div><strong className="text-[#182238]">Purpose:</strong> {spec.purpose}</div>
            <div><strong className="text-[#182238]">User Roles:</strong> {spec.userRoles.join(', ')}</div>
          </div>
          <div className="pt-2 border-t border-[#E8E7ED]">
            <div className="text-xs font-bold text-[#182238] mb-1.5">Selected Features ({enabledFeatures.length})</div>
            <div className="flex flex-wrap gap-1.5">
              {enabledFeatures.slice(0, 12).map(f => (
                <Badge key={f.id} tone="neutral">
                  <CheckCircle2 className="w-3 h-3 text-[#269B73]" />
                  {f.name}
                </Badge>
              ))}
              {enabledFeatures.length > 12 && <Badge tone="lavender">+{enabledFeatures.length - 12} more</Badge>}
            </div>
          </div>
        </Card>

        {/* Typography & Colour Palette */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#182238]">2. Typography &amp; Colour Palette</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => onEdit('typography')} className="text-xs text-[#5B4BC4] hover:underline">
                Fonts
              </button>
              <button type="button" onClick={() => onEdit('colours')} className="text-xs text-[#5B4BC4] hover:underline">
                Colours
              </button>
            </div>
          </div>
          <div className="text-xs space-y-1.5 text-[#657087]">
            <div><strong className="text-[#182238]">Heading Font:</strong> {c.typography.headingFont} ({c.typography.headingSize}px, {c.typography.headingWeight})</div>
            <div><strong className="text-[#182238]">Subheading / Nav / Button:</strong> {c.typography.subheadingFont} / {c.typography.navFont} / {c.typography.buttonFont}</div>
            <div><strong className="text-[#182238]">Body Font:</strong> {c.typography.bodyFont} ({c.typography.bodySize}px, {c.typography.bodyWeight})</div>
            <div><strong className="text-[#182238]">Palette:</strong> {c.colours.paletteName}</div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              { label: 'Primary', hex: c.colours.primary },
              { label: 'Accent', hex: c.colours.accent },
              { label: 'BG', hex: c.colours.background },
              { label: 'Surface', hex: c.colours.surface },
              { label: 'Footer', hex: c.colours.footerBg || c.colours.surface }
            ].map(sw => (
              <span key={sw.label} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F8F7F4] border border-[#E8E7ED] text-[11px] font-medium">
                <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: sw.hex }} />
                {sw.label}: {sw.hex}
              </span>
            ))}
          </div>
        </Card>

        {/* UI Design, Interactions, Animations & Responsive */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#182238]">3. UI, Interactions, Motion &amp; Responsive</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => onEdit('ui')} className="text-xs text-[#5B4BC4] hover:underline">UI</button>
              <button type="button" onClick={() => onEdit('ux')} className="text-xs text-[#5B4BC4] hover:underline">UX</button>
              <button type="button" onClick={() => onEdit('animations')} className="text-xs text-[#5B4BC4] hover:underline">Motion</button>
            </div>
          </div>
          <div className="text-xs space-y-1.5 text-[#657087]">
            <div><strong className="text-[#182238]">Visual Style:</strong> {c.uiDesign.style}</div>
            <div><strong className="text-[#182238]">Navigation &amp; Header:</strong> {c.uiDesign.headerStyle} · {c.uiDesign.navigationStyle}</div>
            <div><strong className="text-[#182238]">Hero &amp; Layout:</strong> {c.uiDesign.heroLayout} · {c.uiDesign.gridStructure} · {c.uiDesign.containerWidth}</div>
            <div><strong className="text-[#182238]">Buttons &amp; Cards:</strong> {c.uiDesign.buttonStyle} Buttons · {c.uiDesign.cardStyle} Cards · {c.uiDesign.spacing} spacing</div>
            <div><strong className="text-[#182238]">UX Behavior:</strong> {c.ux.navigationBehavior}</div>
            <div><strong className="text-[#182238]">Animations:</strong> {c.animations.intensity} ({c.animations.durationMs ?? 420}ms, {c.animations.direction || 'up'})</div>
            <div><strong className="text-[#182238]">Responsive Settings:</strong> Fluid Mobile/Tablet/Desktop breakpoints enabled</div>
          </div>
        </Card>

        {/* Technology Stack & Selected / Custom Pages */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#182238]">4. Stack &amp; Selected Pages ({enabledPages.length})</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => onEdit('stack')} className="text-xs text-[#5B4BC4] hover:underline">Stack</button>
              <button type="button" onClick={() => onEdit('pages')} className="text-xs text-[#5B4BC4] hover:underline">Pages</button>
              <button type="button" onClick={() => onEdit('seo')} className="text-xs text-[#5B4BC4] hover:underline">SEO</button>
            </div>
          </div>
          <div className="text-xs space-y-1.5 text-[#657087]">
            <div><strong className="text-[#182238]">Frontend:</strong> {c.techStack.frontend} ({c.techStack.language}) · {c.techStack.styling}</div>
            <div><strong className="text-[#182238]">Backend &amp; DB:</strong> {c.techStack.backend} + {c.techStack.database}</div>
            <div><strong className="text-[#182238]">Auth &amp; Deploy:</strong> {c.techStack.auth} · {c.techStack.deployment}</div>
            <div>
              <strong className="text-[#182238]">SEO &amp; Sitemap:</strong> {c.seo?.siteTitle || spec.websiteName} ·{' '}
              {c.seo?.allowIndexing === false ? 'noindex' : 'index, follow'} · {c.seo?.keywords?.length || 0} keywords
            </div>
            <div><strong className="text-[#182238]">Custom Pages:</strong> {customPages.length} custom · {enabledPages.length} total selected</div>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1 max-h-36 overflow-y-auto">
            {enabledPages.map(p => (
              <Badge key={p.id} tone={p.isCustom ? 'copper' : 'lavender'}>
                {p.name} ({p.slug})
              </Badge>
            ))}
          </div>
        </Card>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={() => onEdit('typography')} leftIcon={<ArrowLeft className="w-4 h-4" />}>
          Edit Configuration
        </Button>
        <Button
          variant="primary"
          size="lg"
          loading={loading}
          disabled={compatIssues.some(i => i.severity === 'error')}
          onClick={onGenerate}
          leftIcon={<Rocket className="w-4 h-4 text-[#A8C5F5]" />}
        >
          Generate My Website
        </Button>
      </div>
    </div>
  );
};
