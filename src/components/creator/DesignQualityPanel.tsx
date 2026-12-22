import React, { useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { analyzeDesignQuality, applyDesignQualityFixes } from '../../../shared/design-quality';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import type { BuildexCustomization, ProjectSpecification } from '../../types/buildex';

interface DesignQualityPanelProps {
  spec: ProjectSpecification;
  customization: BuildexCustomization;
  onApplyFixes: (next: BuildexCustomization, applied: string[]) => void;
}

export const DesignQualityPanel: React.FC<DesignQualityPanelProps> = ({
  spec,
  customization,
  onApplyFixes
}) => {
  const report = useMemo(
    () => analyzeDesignQuality(spec, customization),
    [spec, customization]
  );

  const handleAutoFix = () => {
    const res = applyDesignQualityFixes(spec, customization);
    onApplyFixes(res.next, res.applied);
  };

  return (
    <div className="space-y-4">
      {/* Overall Measurable Score Header */}
      <div className="p-4 rounded-2xl bg-[#182238] text-white space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#A8C5F5]" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                Design Quality Score
              </div>
              <div className="text-2xl font-bold leading-tight">
                {report.overallScore} / 100{' '}
                <span className="text-sm font-semibold text-[#A8C5F5]">({report.grade})</span>
              </div>
            </div>
          </div>

          <Button
            size="xs"
            variant="accent"
            disabled={report.autoFixableCount === 0}
            onClick={handleAutoFix}
            leftIcon={<Sparkles className="w-3 h-3" />}
          >
            {report.autoFixableCount > 0 ? `Auto-Fix (${report.autoFixableCount})` : 'All Passing'}
          </Button>
        </div>

        <div className="h-2 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${report.overallScore}%`,
              backgroundColor:
                report.overallScore >= 85 ? '#34D399' : report.overallScore >= 65 ? '#FBBF24' : '#F87171'
            }}
          />
        </div>

        <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
            {report.passedCount} Passed
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
            {report.warningCount} Warnings
          </span>
          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">
            {report.failedCount} Failed
          </span>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">
          7-Category Audit Breakdown
        </div>
        <div className="space-y-2">
          {report.categories.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#182238]">
                <span>{cat.label}</span>
                <span className="font-mono-code text-[10px] text-[#657087]">
                  {cat.score}/{cat.maxScore} ({cat.percentage}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E8E7ED] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${cat.percentage}%`,
                    backgroundColor:
                      cat.percentage >= 85 ? '#269B73' : cat.percentage >= 60 ? '#D89A42' : '#D85C67'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Critical Warnings */}
      {report.criticalWarnings.length > 0 && (
        <div className="p-3 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-[11px] space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Critical Warnings</span>
          </div>
          {report.criticalWarnings.map((w, i) => (
            <div key={i}>• {w}</div>
          ))}
        </div>
      )}

      {/* Detailed Check List */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#657087]">
          Verified Checks ({report.checks.length})
        </div>
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {report.checks.map((ck) => {
            const Icon =
              ck.status === 'passed' ? CheckCircle2 : ck.status === 'warning' ? AlertTriangle : XCircle;
            const color =
              ck.status === 'passed'
                ? 'text-[#269B73]'
                : ck.status === 'warning'
                ? 'text-[#D89A42]'
                : 'text-[#D85C67]';
            return (
              <div key={ck.id} className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5">
                    <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${color}`} />
                    <div>
                      <div className="text-[11px] font-bold text-[#182238] leading-snug">{ck.label}</div>
                      <div className="text-[10px] text-[#657087]">{ck.detail}</div>
                    </div>
                  </div>
                  <Badge tone={ck.status === 'passed' ? 'success' : ck.status === 'warning' ? 'warning' : 'error'}>
                    {ck.score}/{ck.maxScore}
                  </Badge>
                </div>
                {ck.recommendation && (
                  <div className="text-[10px] text-[#5B4BC4] pl-5">Fix: {ck.recommendation}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
