import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Code2,
  Sparkles,
  Clock,
  Download,
  FileArchive,
  Rocket,
  FolderGit2,
  FileCode2
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { ExportModalTab } from '../studio/ExportDeployModal';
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
  generatedFileCount?: number;
  onOpenStudio: () => void;
  onOpenExport: (tab: ExportModalTab, autoStartZip?: boolean) => void;
  onRetry: () => void;
}

export const StepGenerate: React.FC<StepGenerateProps> = ({
  projectName,
  progress,
  status,
  stages,
  errorMessage,
  qualityResult,
  generatedFileCount,
  onOpenStudio,
  onOpenExport,
  onRetry
}) => {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone={status === 'completed' ? 'success' : status === 'failed' ? 'error' : 'lavender'} className="mb-2">
              <Sparkles className="w-3 h-3" />
              Main AI Orchestrator
            </Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#182238]">
              {status === 'completed'
                ? `${projectName} Is Ready`
                : status === 'failed'
                ? 'Generation Paused on Error'
                : `Generating ${projectName}...`}
            </h2>
            <p className="text-xs sm:text-sm text-[#657087] mt-1">
              {status === 'completed'
                ? `${generatedFileCount || 0} files generated and verified with a ${qualityResult?.score || 100}/100 quality score.`
                : 'Coordinating Design Intelligence, Architecture Planner, Code Generation Engine, and Quality & Testing.'}
            </p>
          </div>

          {status === 'completed' && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="lg"
                variant="accent"
                onClick={() => onOpenExport('export', true)}
                leftIcon={<Download className="w-4 h-4" />}
              >
                Download Complete Project
              </Button>
              <Button size="lg" variant="primary" onClick={onOpenStudio} leftIcon={<Code2 className="w-4 h-4" />}>
                Open in Development Studio
              </Button>
            </div>
          )}
          {status === 'failed' && (
            <Button variant="copper" onClick={onRetry}>
              Retry Generation
            </Button>
          )}
        </div>

        {/* Workspace Export Actions Bar when Complete */}
        {status === 'completed' && (
          <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-semibold text-[#182238]">Standalone VS Code Export &amp; Launch</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('export', false)}
                leftIcon={<FileCode2 className="w-3.5 h-3.5" />}
              >
                Download Source Code
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('export', true)}
                leftIcon={<FileArchive className="w-3.5 h-3.5" />}
              >
                Export as ZIP
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('deploy', false)}
                leftIcon={<Rocket className="w-3.5 h-3.5" />}
              >
                Open Deployment Guide
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => onOpenExport('github', false)}
                leftIcon={<FolderGit2 className="w-3.5 h-3.5" />}
              >
                Connect GitHub
              </Button>
            </div>
          </div>
        )}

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

        {qualityResult?.requirementCoverage && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
              qualityResult.requirementCoverage.passed
                ? 'bg-[#EBF8F3] border-[#BEEAD8] text-[#1D7F5D]'
                : 'bg-[#FDF6E9] border-[#F6DFB5] text-[#8E5B13]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Requirement Verification: {qualityResult.requirementCoverage.summary}</div>
              {qualityResult.requirementCoverage.missingPages.length > 0 && (
                <div>Missing pages: {qualityResult.requirementCoverage.missingPages.join(', ')}</div>
              )}
              {qualityResult.requirementCoverage.unrelatedLeakage.map((u, idx) => (
                <div key={idx}>{u}</div>
              ))}
            </div>
          </div>
        )}

        {Array.isArray(qualityResult?.validationStages) && qualityResult.validationStages.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-2">
            <div className="text-xs font-bold text-[#182238]">
              7-Stage Universal Routing &amp; Quality Gate
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {qualityResult.validationStages.map((vs) => (
                <div key={vs.stage} className="p-2 rounded-xl bg-white border border-[#E8E7ED] flex items-start justify-between gap-2 text-[11px]">
                  <div>
                    <div className="font-semibold text-[#182238]">Stage {vs.stage}: {vs.name}</div>
                    <div className="text-[#657087]">{vs.detail}</div>
                  </div>
                  <Badge tone={vs.status === 'passed' ? 'success' : vs.status === 'recovered' ? 'warning' : 'error'}>
                    {vs.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Coordinated Pipeline Stages */}
        <div className="space-y-2.5 pt-2">
          {stages.map((st, idx) => (
            <div
              key={st.id}
              className={`p-4 rounded-2xl border flex items-start justify-between gap-3 transition ${
                st.status === 'running'
                  ? 'bg-[#F1EFFA]/80 border-[#8B7CF6]'
                  : st.status === 'failed'
                  ? 'bg-[#FCEEEF]/60 border-[#F7C6CB]'
                  : 'bg-[#F8F7F4] border-[#E8E7ED]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {st.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-[#269B73]" />}
                  {st.status === 'running' && <Loader2 className="w-4 h-4 text-[#8B7CF6] animate-spin" />}
                  {st.status === 'failed' && <AlertCircle className="w-4 h-4 text-[#D85C67]" />}
                  {st.status === 'pending' && <Clock className="w-4 h-4 text-[#8A93A6]" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#182238]">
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
};
