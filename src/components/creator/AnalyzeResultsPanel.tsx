import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Wand2,
  ArrowLeft,
  Info
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { AnalysisMatchItem, WebsiteAnalysisReport } from '../../types/buildex';

interface AnalyzeResultsPanelProps {
  report: WebsiteAnalysisReport;
  loading: boolean;
  onRecreate: () => void;
  onBack: () => void;
}

function getResultTone(res: AnalysisMatchItem['result']): 'success' | 'warning' | 'error' | 'neutral' {
  if (res === 'Match Found') return 'success';
  if (res === 'Partial Match') return 'warning';
  if (res === 'No Match') return 'error';
  return 'neutral';
}

export const AnalyzeResultsPanel: React.FC<AnalyzeResultsPanelProps> = ({
  report,
  loading,
  onRecreate,
  onBack
}) => {
  const [showTech, setShowTech] = useState(false);

  if (report.status === 'failed') {
    return (
      <div className="max-w-3xl mx-auto w-full space-y-5">
        <Card className="border-[#F7C6CB] bg-[#FCEEEF]/60 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D85C67] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#182238]">Target Reference Could Not Be Inspected</h2>
              <p className="text-xs text-[#657087] mt-1">{report.errorMessage || report.summary}</p>
            </div>
          </div>
          <p className="text-xs text-[#657087]">
            BUILDEX never fabricates analysis results when a URL is unreachable or protected. Try another public URL or upload screenshots/source files.
          </p>
          <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Return to Describe Step
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge tone="lavender">{report.sourceType.toUpperCase()} Analysis</Badge>
            <Badge tone="copper">{report.detectedCategory}</Badge>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#182238]">{report.websiteName}</h2>
          <p className="text-xs text-[#657087] max-w-2xl">{report.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back
          </Button>
          <Button variant="primary" loading={loading} onClick={onRecreate} leftIcon={<Wand2 className="w-4 h-4 text-[#A8C5F5]" />}>
            Recreate This Website
          </Button>
        </div>
      </Card>

      {/* Concise Matching Rows */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#182238]">Matching Results</h3>
            <p className="text-xs text-[#657087]">Detected element → Matched with → Result</p>
          </div>
          <Badge tone="success">Score {report.qualityScore}/100</Badge>
        </div>

        <div className="space-y-2.5">
          {report.matches.map((m, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5">
                <div className="text-[#182238]">
                  <span className="font-bold">{m.detectedElement}</span>
                  <span className="mx-2 text-[#8A93A6]">→</span>
                  <span className="text-[#657087]">{m.matchedWith}</span>
                </div>
                <div className="text-[10px] text-[#8A93A6]">
                  {m.category} · Classification: <strong className="text-[#182238]">{m.sourceClassification}</strong>
                </div>
              </div>
              <Badge tone={getResultTone(m.result)}>{m.result}</Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* Honest Boundaries / Limitations */}
      {report.limitations.length > 0 && (
        <Card variant="lavender" padding="sm" className="flex items-start gap-2.5 text-xs text-[#182238]">
          <Info className="w-4 h-4 text-[#5B4BC4] shrink-0 mt-0.5" />
          <div className="space-y-1">
            {report.limitations.map((lim, i) => (
              <p key={i}>{lim}</p>
            ))}
          </div>
        </Card>
      )}

      {/* Optional Expandable Technical Details */}
      <Card padding="sm">
        <button
          type="button"
          onClick={() => setShowTech(!showTech)}
          className="w-full flex items-center justify-between text-xs font-semibold text-[#182238] py-1"
        >
          <span>Technical Evidence Details ({report.pages.length} routes, {report.colors.length} colours, {report.detectedTech.length} tech signals)</span>
          {showTech ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTech && (
          <div className="mt-4 pt-4 border-t border-[#E8E7ED] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <h4 className="font-bold text-[#182238] mb-2">Observed Colours &amp; Fonts</h4>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {report.colors.map(hex => (
                  <span key={hex} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F8F7F4] border border-[#E8E7ED]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: hex }} />
                    {hex}
                  </span>
                ))}
              </div>
              <p className="text-[#657087]">Fonts: {report.fonts.join(', ')}</p>
            </div>

            <div>
              <h4 className="font-bold text-[#182238] mb-2">Discovered Routes</h4>
              <ul className="space-y-1 text-[#657087]">
                {report.pages.map(p => (
                  <li key={p.path} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-[#269B73]" />
                    <span>{p.label} ({p.path})</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-[#182238] mb-2">Observed Technology Evidence</h4>
              {report.detectedTech.length === 0 ? (
                <p className="text-[#657087]">No framework signatures exposed publicly.</p>
              ) : (
                <ul className="space-y-1 text-[#657087]">
                  {report.detectedTech.map((t, i) => (
                    <li key={i}>
                      <strong className="text-[#182238]">{t.name}</strong> ({t.classification}): {t.evidence}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
