import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Clock
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { QualityCheckResult } from '../../types/buildex';

interface StageItem {
  id: string;
  capability: string;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  detail: string;
}

interface StepGenerateProps {
  projectName: string;
  progress: number;
  status: 'running' | 'completed' | 'failed';
  stages: StageItem[];
  errorMessage?: string | null;
  qualityResult?: QualityCheckResult | null;
  onRetry: () => void;
  onViewResults: () => void;
}

export const StepGenerate: React.FC<StepGenerateProps> = ({
  projectName,
  progress,
  status,
  stages,
  errorMessage,
  qualityResult,
  onRetry,
  onViewResults
}) => (
  <div className="max-w-4xl mx-auto w-full space-y-6">
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone={status === 'completed' ? 'success' : status === 'failed' ? 'error' : 'lavender'} className="mb-2">
            <Sparkles className="w-3 h-3" />
            Step 12 · Website Design Generator
          </Badge>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
            {status === 'completed'
              ? `${projectName} Design Generated`
              : status === 'failed'
              ? 'Design Generation Paused'
              : `Generating ${projectName} Design...`}
          </h2>
          <p className="text-xs sm:text-sm text-[#657087] mt-1">
            {status === 'completed'
              ? `Preview verified with a ${qualityResult?.score || 100}/100 quality & design score.`
              : 'Compiling your selected pages, features, typography, colours, UI design system, UX interactions, and motion tokens.'}
          </p>
        </div>

        {status === 'completed' && (
          <Button variant="primary" size="lg" onClick={onViewResults}>
            Open Design Results
          </Button>
        )}
        {status === 'failed' && (
          <Button variant="copper" onClick={onRetry}>
            Retry Generation
          </Button>
        )}
      </div>

      {/* Real Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-[#182238]">Orchestrator Progress</span>
          <span className="text-[#5B4BC4]">{progress}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-[#F1EFFA] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              status === 'failed' ? 'bg-[#D85C67]' : status === 'completed' ? 'bg-[#269B73]' : 'bg-[#8B7CF6]'
            }`}
            style={{ width: `${Math.max(4, progress)}%` }}
          />
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Coordinated Pipeline Stages */}
      <div className="grid gap-2.5 pt-1">
        {stages.map((st, idx) => (
          <div
            key={st.id}
            className={`p-3.5 rounded-2xl border flex items-start justify-between gap-2.5 transition ${
              st.status === 'running'
                ? 'bg-[#F1EFFA]/80 border-[#8B7CF6]'
                : st.status === 'failed'
                ? 'bg-[#FCEEEF]/60 border-[#F7C6CB]'
                : 'bg-[#F8F7F4] border-[#E8E7ED]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="mt-0.5 shrink-0">
                {st.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-[#269B73]" />}
                {st.status === 'running' && <Loader2 className="w-4 h-4 text-[#8B7CF6] animate-spin" />}
                {st.status === 'failed' && <AlertCircle className="w-4 h-4 text-[#D85C67]" />}
                {st.status === 'pending' && <Clock className="w-4 h-4 text-[#8A93A6]" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#182238] truncate">
                  {idx + 1}. {st.title}
                </div>
                <div className="text-[11px] text-[#5B4BC4] font-semibold mt-0.5">{st.capability}</div>
                {st.detail && <div className="text-xs text-[#657087] mt-1">{st.detail}</div>}
              </div>
            </div>
            <Badge
              tone={
                st.status === 'completed'
                  ? 'success'
                  : st.status === 'running'
                  ? 'lavender'
                  : st.status === 'failed'
                  ? 'error'
                  : 'neutral'
              }
            >
              {st.status}
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  </div>
);
