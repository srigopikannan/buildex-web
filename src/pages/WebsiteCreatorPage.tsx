import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { BuildexApi } from '../services/api';
import { isSupabaseConfigured } from '../lib/supabase';
import { SupabaseProjectService } from '../services/supabaseProjects';
import { useAuth } from '../context/AuthContext';
import { buildexTelemetry } from '../services/ws';
import { useProject } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { getRecommendedCustomization, mapExpectedPagesToItems, normalizeCustomization } from '../styles/tokens';
import { PageTransition } from '../components/ui/MotionPrimitives';
import { StepDescribe, DescribeSubmitPayload } from '../components/creator/StepDescribe';
import { AnalyzeResultsPanel } from '../components/creator/AnalyzeResultsPanel';
import { StepUnderstand } from '../components/creator/StepUnderstand';
import { StepCustomize, type CategoryTabId } from '../components/creator/StepCustomize';
import { StepReview } from '../components/creator/StepReview';
import { StepGenerate } from '../components/creator/StepGenerate';
import { StepResults } from '../components/creator/StepResults';
import { WorkflowTestingModal } from '../components/workspace/WorkflowTestingModal';
import type { AppRoute } from '../components/layout/AppShell';
import type { BuildexCustomization, BuildexProjectConfig, QualityCheckResult, WebsiteAnalysisReport } from '../types/buildex';

type CreatorStage = 'describe' | 'analyze-results' | 'understand' | 'customize' | 'review' | 'generate' | 'results';

const WORKFLOW_STEPS: Array<{ id: CreatorStage; label: string }> = [
  { id: 'describe', label: 'Describe' },
  { id: 'understand', label: 'Understand' },
  { id: 'customize', label: 'Customize' },
  { id: 'review', label: 'Review' },
  { id: 'generate', label: 'Generate' },
  { id: 'results', label: 'Results' }
];

export const WebsiteCreatorPage: React.FC<{
  initialMode?: 'describe' | 'import' | 'analyze';
  freshStart?: boolean;
  onNavigate: (route: AppRoute) => void;
}> = ({ initialMode = 'describe', freshStart = false, onNavigate }) => {
  const { user } = useAuth();
  const { activeProject, files, refreshProjects, refreshFiles, selectProject, syncProjectConfig } = useProject();
  const { notify } = useToast();

  const [stage, setStage] = useState<CreatorStage>('describe');
  const [workingProjectId, setWorkingProjectId] = useState<string | null>(null);
  const [config, setConfig] = useState<BuildexProjectConfig | null>(null);
  const [providerUsed, setProviderUsed] = useState<string>('');
  const [analysisReport, setAnalysisReport] = useState<WebsiteAnalysisReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customizeInitialTab, setCustomizeInitialTab] = useState<CategoryTabId>('pages');

  // Undo / Redo & Non-blocking Auto-Save state for Customization Studio
  const [undoStack, setUndoStack] = useState<BuildexCustomization[]>([]);
  const [redoStack, setRedoStack] = useState<BuildexCustomization[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedJsonRef = useRef<string>('');

  // Generation pipeline live state
  const [genStatus, setGenStatus] = useState<'running' | 'completed' | 'failed'>('running');
  const [genProgress, setGenProgress] = useState(5);
  const [genStages, setGenStages] = useState<any[]>([
    { id: 'validate', capability: 'Main AI Orchestrator', title: 'Validate Project Specification & Compatibility', status: 'pending', detail: '' },
    { id: 'design', capability: 'Design Intelligence', title: 'Compile Typography, Colours, UI & Motion Tokens', status: 'pending', detail: '' },
    { id: 'architect', capability: 'Architecture Planner', title: 'Plan Routes, Components, APIs & Database Schema', status: 'pending', detail: '' },
    { id: 'generate', capability: 'Code Generation Engine', title: 'Generate Full-Stack Source Files & Interactive Pages', status: 'pending', detail: '' },
    { id: 'verify', capability: 'Quality and Testing Engine', title: 'Validate Code, Responsive Rules & Repair Issues', status: 'pending', detail: '' }
  ]);
  const [genError, setGenError] = useState<string | null>(null);
  const [qualityResult, setQualityResult] = useState<QualityCheckResult | null>(null);
  const [testingOpen, setTestingOpen] = useState(false);
  const [requestedPreviewRoute, setRequestedPreviewRoute] = useState<string | null>(null);

  // Hydrate existing project config only when opening an existing project directly
  useEffect(() => {
    if (freshStart) return;
    if (!activeProject || activeProject.id === workingProjectId) return;
    try {
      const parsed = JSON.parse(activeProject.config_json || '{}');
      if (parsed?.specification && parsed?.customization) {
        const normalized: BuildexProjectConfig = {
          ...parsed,
          customization: normalizeCustomization(parsed.customization, parsed.specification)
        };
        setWorkingProjectId(activeProject.id);
        setConfig(normalized);
        lastSavedJsonRef.current = JSON.stringify(normalized);
        setUndoStack([]);
        setRedoStack([]);
        setSaveStatus('saved');
        setStage('customize');
      } else if (activeProject.description) {
        // Draft project without full config yet: preserve description & ID in Step 1 Describe
        setWorkingProjectId(activeProject.id);
        setStage('describe');
      }
    } catch {
      // ignore empty config
    }
  }, [activeProject?.id, workingProjectId, freshStart]);

  // Non-blocking background auto-save whenever config changes in Customize / Understand
  useEffect(() => {
    if (!workingProjectId || !config) return;
    const serialized = JSON.stringify(config);
    if (serialized === lastSavedJsonRef.current) return;

    setSaveStatus('saving');
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        if (isSupabaseConfigured) {
          await SupabaseProjectService.saveFullConfig(workingProjectId, config);
        } else {
          await BuildexApi.saveCreatorConfig(workingProjectId, config);
        }
        lastSavedJsonRef.current = serialized;
        syncProjectConfig(workingProjectId, config);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 650);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [workingProjectId, config]);

  const handleCustomizationChange = useCallback(
    (nextCustom: BuildexCustomization) => {
      setConfig(prev => {
        if (!prev) return prev;
        setUndoStack(u => [...u.slice(-29), prev.customization]);
        setRedoStack([]);
        return { ...prev, customization: nextCustom };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (!config || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack(u => u.slice(0, -1));
    setRedoStack(r => [...r, config.customization]);
    setConfig({ ...config, customization: previous });
  }, [config, undoStack]);

  const handleRedo = useCallback(() => {
    if (!config || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(r => r.slice(0, -1));
    setUndoStack(u => [...u, config.customization]);
    setConfig({ ...config, customization: next });
  }, [config, redoStack]);

  // Keyboard shortcuts for Undo / Redo inside Customization Studio
  useEffect(() => {
    if (stage !== 'customize') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, handleUndo, handleRedo]);

  // Listen to WebSocket live telemetry while generating
  useEffect(() => {
    if (!workingProjectId || stage !== 'generate') return;
    const poll = async () => {
      try {
        const res = await BuildexApi.getPipelineStatus(workingProjectId);
        if (res.run) {
          setGenStatus(res.run.status);
          setGenProgress(res.run.progress || 0);
          if (Array.isArray(res.run.stages) && res.run.stages.length > 0) {
            setGenStages(res.run.stages);
          }
          if (res.run.error_message) setGenError(res.run.error_message);
        }
      } catch {
        // ignore transient poll errors
      }
    };
    const interval = setInterval(poll, 350);
    const unsub = buildexTelemetry.subscribe((evt) => {
      if (evt.projectId === workingProjectId) poll();
    });
    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [workingProjectId, stage]);

  const handleUnderstand = async (payload: DescribeSubmitPayload) => {
    setLoading(true);
    setError(null);
    try {
      const res = await BuildexApi.understandIdea({
        projectId: !freshStart && workingProjectId ? workingProjectId : undefined,
        sourceType: payload.sourceType,
        description: payload.description,
        websiteName: payload.websiteName,
        category: payload.category,
        targetAudience: payload.targetAudience,
        purpose: payload.purpose,
        mainFeatures: payload.mainFeatures,
        designStyle: payload.designStyle,
        technicalRequirements: payload.technicalRequirements,
        referenceUrl: payload.referenceUrl,
        githubUrl: payload.githubUrl,
        files: payload.files
      });
      let targetId = res.project.id;
      if (isSupabaseConfigured && user && !res.project.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-/i)) {
        const sbProj = await SupabaseProjectService.createProject({
          userId: user.id,
          name: res.config.specification.websiteName || res.project.name,
          description: res.config.specification.purpose || payload.description,
          category: res.config.specification.category,
          source_type: payload.sourceType,
          source_input: payload.description,
          config: res.config,
          status: 'analyzed'
        });
        targetId = sbProj.id;
      } else if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(targetId, res.config);
      }
      setWorkingProjectId(targetId);
      setConfig(res.config);
      lastSavedJsonRef.current = JSON.stringify(res.config);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
      setProviderUsed(res.providerUsed);
      setStage('understand');
      await refreshProjects(targetId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCustomize = async (payload: DescribeSubmitPayload) => {
    setLoading(true);
    setError(null);
    try {
      const res = await BuildexApi.understandIdea({
        projectId: !freshStart && workingProjectId ? workingProjectId : undefined,
        sourceType: payload.sourceType,
        description: payload.description,
        websiteName: payload.websiteName,
        category: payload.category,
        targetAudience: payload.targetAudience,
        purpose: payload.purpose,
        mainFeatures: payload.mainFeatures,
        designStyle: payload.designStyle,
        technicalRequirements: payload.technicalRequirements,
        referenceUrl: payload.referenceUrl,
        githubUrl: payload.githubUrl,
        files: payload.files
      });
      let targetId = res.project.id;
      if (isSupabaseConfigured && user && !res.project.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-/i)) {
        const sbProj = await SupabaseProjectService.createProject({
          userId: user.id,
          name: res.config.specification.websiteName || res.project.name,
          description: res.config.specification.purpose || payload.description,
          category: res.config.specification.category,
          source_type: payload.sourceType,
          source_input: payload.description,
          config: res.config,
          status: 'configured'
        });
        targetId = sbProj.id;
      } else if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(targetId, res.config);
      }
      setWorkingProjectId(targetId);
      setConfig(res.config);
      lastSavedJsonRef.current = JSON.stringify(res.config);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
      setStage('customize');
      await refreshProjects(targetId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeReference = async (payload: DescribeSubmitPayload) => {
    setLoading(true);
    setError(null);
    try {
      const res = await BuildexApi.analyzeReference({
        sourceType: payload.sourceType,
        url: payload.referenceUrl || payload.githubUrl,
        githubToken: payload.githubToken,
        description: payload.description,
        files: payload.files
      });
      let targetId = res.project.id;
      if (isSupabaseConfigured && user && !res.project.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-/i)) {
        const sbProj = await SupabaseProjectService.createProject({
          userId: user.id,
          name: res.project.name,
          description: payload.description || payload.referenceUrl || payload.githubUrl || 'Reference analysis',
          category: 'Custom',
          source_type: payload.sourceType,
          source_input: payload.referenceUrl || payload.githubUrl || payload.description,
          status: 'analyzed'
        });
        targetId = sbProj.id;
      }
      setWorkingProjectId(targetId);
      setAnalysisReport(res.report);
      setStage('analyze-results');
      await refreshProjects(targetId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRecreateFromAnalysis = async () => {
    if (!workingProjectId) return;
    setLoading(true);
    try {
      const res = await BuildexApi.recreateFromAnalysis(workingProjectId);
      setConfig(res.config);
      lastSavedJsonRef.current = JSON.stringify(res.config);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
      setStage('customize');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSave = async () => {
    if (!workingProjectId || !config) return;
    setSaveStatus('saving');
    try {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(workingProjectId, config);
      } else {
        await BuildexApi.saveCreatorConfig(workingProjectId, config);
      }
      lastSavedJsonRef.current = JSON.stringify(config);
      syncProjectConfig(workingProjectId, config);
      setSaveStatus('saved');
      notify('Customization settings saved.', 'success');
    } catch (err: any) {
      setSaveStatus('error');
      notify(err.message, 'error');
    }
  };

  const handleGoToReview = async () => {
    if (!workingProjectId || !config) return;
    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(workingProjectId, config);
      } else {
        await BuildexApi.saveCreatorConfig(workingProjectId, config);
      }
      lastSavedJsonRef.current = JSON.stringify(config);
      syncProjectConfig(workingProjectId, config);
      setSaveStatus('saved');
      setStage('review');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!workingProjectId || !config) return;
    setStage('generate');
    setGenStatus('running');
    setGenProgress(10);
    setGenError(null);
    setLoading(true);

    try {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(workingProjectId, config);
        await SupabaseProjectService.updateProject(workingProjectId, { status: 'generated' });
        lastSavedJsonRef.current = JSON.stringify(config);
        setGenStatus('completed');
        setGenProgress(100);
        setQualityResult({
          passed: true,
          score: 100,
          checks: [],
          repairedFiles: []
        });
        await selectProject(workingProjectId);
        setStage('results');
        notify(`"${config.specification.websiteName}" design ready! AI Prompt & Design System ZIP unlocked.`, 'success');
        return;
      }

      await BuildexApi.saveCreatorConfig(workingProjectId, config);
      lastSavedJsonRef.current = JSON.stringify(config);
      const res = await BuildexApi.generateWebsite(workingProjectId, config);
      setGenStatus('completed');
      setGenProgress(100);
      setQualityResult(res.quality);
      await selectProject(workingProjectId);
      await refreshFiles(workingProjectId);
      setStage('results');
      notify(`"${config.specification.websiteName}" design ready! AI Prompt & Design System ZIP unlocked.`, 'success');
    } catch (err: any) {
      setGenStatus('failed');
      setGenError(err.message || 'Generation failed');
      notify(err.message || 'Generation failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = WORKFLOW_STEPS.findIndex(s => s.id === (stage === 'analyze-results' ? 'describe' : stage));

  return (
    <PageTransition className="p-5 sm:p-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Persistent Workflow Stepper */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {WORKFLOW_STEPS.map((step, idx) => {
          const isCurrent = idx === stepIndex;
          const isDone = idx < stepIndex;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                disabled={idx > stepIndex && !config}
                onClick={() => {
                  if (idx <= stepIndex || config) setStage(step.id);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  isCurrent
                    ? 'bg-[#182238] text-white border-[#182238] shadow-xs'
                    : isDone
                    ? 'bg-[#EBF8F3] text-[#1D7F5D] border-[#BEEAD8]'
                    : 'bg-white text-[#657087] border-[#E8E7ED]'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-current/15 flex items-center justify-center text-[10px]">
                  {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                </span>
                <span>{step.label}</span>
              </button>
              {idx < WORKFLOW_STEPS.length - 1 && <span className="text-[#8A93A6] text-xs">→</span>}
            </React.Fragment>
          );
        })}
      </div>

      {stage === 'describe' && (
        <StepDescribe
          initialMode={initialMode}
          initialProject={!freshStart && activeProject ? activeProject : null}
          loading={loading}
          error={error}
          onUnderstand={handleUnderstand}
          onManualCustomize={handleManualCustomize}
          onAnalyzeReference={handleAnalyzeReference}
        />
      )}

      {stage === 'analyze-results' && analysisReport && (
        <AnalyzeResultsPanel
          report={analysisReport}
          loading={loading}
          onRecreate={handleRecreateFromAnalysis}
          onBack={() => setStage('describe')}
        />
      )}

      {stage === 'understand' && config && (
        <StepUnderstand
          spec={config.specification}
          providerUsed={providerUsed}
          onChange={(nextSpec) => {
            if (nextSpec.category !== config.specification.category) {
              setConfig({ ...config, specification: nextSpec, customization: getRecommendedCustomization(nextSpec.category, nextSpec) });
            } else {
              const mapped = mapExpectedPagesToItems(nextSpec);
              const existingMap = new Map(config.customization.pages.map(p => [p.slug, p]));
              for (const m of mapped) {
                if (!existingMap.has(m.slug)) existingMap.set(m.slug, m);
              }
              setConfig({
                ...config,
                specification: nextSpec,
                customization: { ...config.customization, pages: Array.from(existingMap.values()) }
              });
            }
          }}
          onBack={() => setStage('describe')}
          onNext={() => setStage('customize')}
        />
      )}

      {stage === 'customize' && config && (
        <StepCustomize
          spec={config.specification}
          customization={config.customization}
          initialTab={customizeInitialTab}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          saveStatus={saveStatus}
          onChange={handleCustomizationChange}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onManualSave={handleManualSave}
          onBack={() => setStage('understand')}
          onNext={handleGoToReview}
        />
      )}

      {stage === 'review' && config && (
        <StepReview
          config={config}
          loading={loading}
          onEdit={(tab) => {
            if (tab) setCustomizeInitialTab(tab);
            setStage('customize');
          }}
          onGenerate={handleGenerate}
        />
      )}

      {stage === 'generate' && (
        <StepGenerate
          projectName={config?.specification.websiteName || 'Your Website'}
          progress={genProgress}
          status={genStatus}
          stages={genStages}
          errorMessage={genError}
          qualityResult={qualityResult}
          onRetry={handleGenerate}
          onViewResults={() => setStage('results')}
        />
      )}

      {stage === 'results' && config && (
        <StepResults
          projectId={workingProjectId}
          config={config}
          qualityResult={qualityResult}
          requestedRoute={requestedPreviewRoute}
          onBackToCustomize={() => setStage('customize')}
          onOpenTesting={() => setTestingOpen(true)}
        />
      )}

      {workingProjectId && activeProject && testingOpen && (
        <WorkflowTestingModal
          open={testingOpen}
          onClose={() => setTestingOpen(false)}
          project={activeProject}
          files={files}
          pages={(config?.customization.pages || []).filter((p) => p.enabled)}
          previewUrl={`/api/projects/${workingProjectId}/preview`}
          onOpenPreviewPage={(slug) => setRequestedPreviewRoute(slug)}
          onPageStatusUpdate={() => {}}
        />
      )}
    </PageTransition>
  );
};
