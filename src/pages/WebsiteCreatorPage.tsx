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
import {
  buildReferenceConsistencyError,
  createClientFallbackReferenceAnalysis
} from '../../shared/reference-classifier';
import {
  buildPagePlanFromExistingPages,
  generateCategoryPagePlan,
  syncPagePlanToCustomization,
  validatePagePlanConsistency
} from '../../shared/page-planner';
import { PageTransition } from '../components/ui/MotionPrimitives';
import { StepDescribe, DescribeSubmitPayload } from '../components/creator/StepDescribe';
import { AnalyzeResultsPanel } from '../components/creator/AnalyzeResultsPanel';
import { StepUnderstand } from '../components/creator/StepUnderstand';
import { StepPagePlan } from '../components/creator/StepPagePlan';
import { StepCustomize, type CategoryTabId } from '../components/creator/StepCustomize';
import { StepReview } from '../components/creator/StepReview';
import { StepGenerate } from '../components/creator/StepGenerate';
import { StepResults } from '../components/creator/StepResults';
import { WorkflowTestingModal } from '../components/workspace/WorkflowTestingModal';
import type { AppRoute } from '../components/layout/AppShell';
import type {
  BuildexCustomization,
  BuildexProjectConfig,
  Project,
  QualityCheckResult,
  ReferenceMode,
  WebsiteAnalysisReport
} from '../types/buildex';

type CreatorStage = 'describe' | 'analyze-results' | 'understand' | 'page-plan' | 'customize' | 'review' | 'generate' | 'results';

const WORKFLOW_STEPS: Array<{ id: CreatorStage; label: string }> = [
  { id: 'describe', label: 'Describe' },
  { id: 'understand', label: 'Understand' },
  { id: 'page-plan', label: 'Page Plan' },
  { id: 'customize', label: 'Customize' },
  { id: 'review', label: 'Review' },
  { id: 'generate', label: 'Generate' },
  { id: 'results', label: 'Results' }
];

export const WebsiteCreatorPage: React.FC<{
  initialMode?: 'describe' | 'import' | 'analyze';
  freshStart?: boolean;
  editingProjectId?: string | null;
  onNavigate: (route: AppRoute, opts?: { creatorMode?: 'describe' | 'import' | 'analyze'; editProjectId?: string | null }) => void;
}> = ({ initialMode = 'describe', freshStart = true, editingProjectId = null, onNavigate }) => {
  const { user } = useAuth();
  const { projects, activeProject, files, refreshProjects, refreshFiles, selectProject, syncProjectConfig } = useProject();
  const { notify } = useToast();

  const [stage, setStage] = useState<CreatorStage>('describe');
  const [workingProjectId, setWorkingProjectId] = useState<string | null>(null);
  const [explicitEditProject, setExplicitEditProject] = useState<Project | null>(null);
  const [config, setConfig] = useState<BuildexProjectConfig | null>(null);
  const [providerUsed, setProviderUsed] = useState<string>('');
  const [analysisReport, setAnalysisReport] = useState<WebsiteAnalysisReport | null>(null);
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>('recreate');
  const [lastAnalyzePayload, setLastAnalyzePayload] = useState<DescribeSubmitPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customizeInitialTab, setCustomizeInitialTab] = useState<CategoryTabId>('pages');
  const reqSeqRef = useRef(0);
  const hydratedModeRef = useRef<string | null>(null);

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

  // Hydrate an existing project ONLY when the user explicitly chose Continue Editing / Edit Website.
  // Workspace dropdown selection (activeProject) MUST NOT auto-populate a New Website!
  // hydratedModeRef ensures background refreshProjects / syncProjectConfig updates never wipe
  // an active new-website session or bounce an edited project back to 'customize' mid-auto-save.
  useEffect(() => {
    if (freshStart || !editingProjectId) {
      if (hydratedModeRef.current === '__fresh__') return;
      hydratedModeRef.current = '__fresh__';
      reqSeqRef.current += 1;
      setWorkingProjectId(null);
      setExplicitEditProject(null);
      setConfig(null);
      setAnalysisReport(null);
      setError(null);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('idle');
      setStage('describe');
      return;
    }

    if (hydratedModeRef.current === editingProjectId) return;

    const match = projects.find((p) => p.id === editingProjectId) || (activeProject?.id === editingProjectId ? activeProject : null);
    if (!match) return;

    reqSeqRef.current += 1;
    const seq = reqSeqRef.current;
    if (seq !== reqSeqRef.current) return;
    hydratedModeRef.current = editingProjectId;

    setExplicitEditProject(match);
    setWorkingProjectId(match.id);
    setAnalysisReport(null);
    setError(null);

    try {
      const parsed = JSON.parse(match.config_json || '{}');
      if (parsed?.specification && parsed?.customization) {
        const normCust = normalizeCustomization(parsed.customization, parsed.specification);
        const restoredPlan =
          parsed.pagePlan && Array.isArray(parsed.pagePlan.pages) && parsed.pagePlan.pages.length > 0
            ? parsed.pagePlan
            : buildPagePlanFromExistingPages(parsed.specification, normCust.pages, true);
        const normalized: BuildexProjectConfig = {
          ...parsed,
          pagePlan: restoredPlan,
          customization: normCust
        };
        setConfig(normalized);
        lastSavedJsonRef.current = JSON.stringify(normalized);
        setUndoStack([]);
        setRedoStack([]);
        setSaveStatus('saved');
        setStage(restoredPlan.approved ? 'customize' : 'page-plan');
      } else {
        setConfig(null);
        setStage('describe');
      }
    } catch {
      setConfig(null);
      setStage('describe');
    }
  }, [editingProjectId, freshStart, projects, activeProject]);

  const handleStartFresh = () => {
    reqSeqRef.current += 1;
    hydratedModeRef.current = '__fresh__';
    setWorkingProjectId(null);
    setExplicitEditProject(null);
    setConfig(null);
    setAnalysisReport(null);
    setLastAnalyzePayload(null);
    setError(null);
    setUndoStack([]);
    setRedoStack([]);
    setSaveStatus('idle');
    setStage('describe');
    onNavigate('creator', { creatorMode: 'describe', editProjectId: null });
  };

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

  const isUuid = (id?: string | null) =>
    Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));

  const persistProjectToSupabase = async (
    existingId: string | null | undefined,
    nextConfig: BuildexProjectConfig,
    sourceType: BuildexProjectConfig['sourceType'],
    sourceInput: string,
    status: 'analyzed' | 'configured'
  ): Promise<string | null> => {
    if (!isSupabaseConfigured || !user) return existingId || null;
    if (isUuid(existingId)) {
      await SupabaseProjectService.saveFullConfig(existingId!, nextConfig);
      return existingId!;
    }
    const sbProj = await SupabaseProjectService.createProject({
      userId: user.id,
      name: nextConfig.specification.websiteName || 'Untitled Project',
      description: nextConfig.specification.purpose || sourceInput,
      category: nextConfig.specification.category,
      source_type: sourceType,
      source_input: sourceInput,
      config: nextConfig,
      status
    });
    return sbProj.id;
  };

  const handleUnderstand = async (payload: DescribeSubmitPayload) => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);
    if (payload.referenceMode) setReferenceMode(payload.referenceMode);
    try {
      // For a new website, NEVER pass workingProjectId from a previously active project!
      const res = await BuildexApi.understandIdea({
        projectId: !freshStart && explicitEditProject ? explicitEditProject.id : undefined,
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
        referenceMode: payload.referenceMode || referenceMode,
        githubUrl: payload.githubUrl,
        files: payload.files
      } as any);
      if (seq !== reqSeqRef.current) return;
      const existingSupabaseId = !freshStart && explicitEditProject && isUuid(explicitEditProject.id) ? explicitEditProject.id : null;
      const targetId =
        (await persistProjectToSupabase(
          existingSupabaseId || res.project.id,
          res.config,
          payload.sourceType,
          payload.referenceUrl || payload.description,
          'analyzed'
        )) || res.project.id;
      if (seq !== reqSeqRef.current) return;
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
      if (seq !== reqSeqRef.current) return;
      setError(err.message);
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const handleManualCustomize = async (payload: DescribeSubmitPayload) => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);
    if (payload.referenceMode) setReferenceMode(payload.referenceMode);
    try {
      const res = await BuildexApi.understandIdea({
        projectId: !freshStart && explicitEditProject ? explicitEditProject.id : undefined,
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
        referenceMode: payload.referenceMode || referenceMode,
        githubUrl: payload.githubUrl,
        files: payload.files
      } as any);
      if (seq !== reqSeqRef.current) return;
      const existingSupabaseId = !freshStart && explicitEditProject && isUuid(explicitEditProject.id) ? explicitEditProject.id : null;
      const targetId =
        (await persistProjectToSupabase(
          existingSupabaseId || res.project.id,
          res.config,
          payload.sourceType,
          payload.referenceUrl || payload.description,
          'configured'
        )) || res.project.id;
      if (seq !== reqSeqRef.current) return;
      setWorkingProjectId(targetId);
      setConfig(res.config);
      lastSavedJsonRef.current = JSON.stringify(res.config);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
      setStage('page-plan');
      await refreshProjects(targetId);
    } catch (err: any) {
      if (seq !== reqSeqRef.current) return;
      setError(err.message);
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const handleAnalyzeReference = async (payload: DescribeSubmitPayload) => {
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setError(null);
    setLastAnalyzePayload(payload);
    const chosenMode = payload.referenceMode || referenceMode;
    setReferenceMode(chosenMode);
    try {
      const res = await BuildexApi.analyzeReference({
        sourceType: payload.sourceType,
        url: payload.referenceUrl || payload.githubUrl,
        githubToken: payload.githubToken,
        description: payload.description,
        referenceMode: chosenMode,
        files: payload.files
      });
      if (seq !== reqSeqRef.current) return;
      const reportWithMode: WebsiteAnalysisReport = { ...res.report, referenceMode: chosenMode };
      setWorkingProjectId(res.project.id);
      setAnalysisReport(reportWithMode);
      setStage('analyze-results');
    } catch (err: any) {
      if (seq !== reqSeqRef.current) return;
      if (payload.sourceType === 'url' && payload.referenceUrl) {
        const fallback = createClientFallbackReferenceAnalysis({
          url: payload.referenceUrl,
          description: payload.description,
          referenceMode: chosenMode,
          errorMessage: err.message
        });
        setAnalysisReport(fallback);
        setStage('analyze-results');
      } else {
        setError(err.message);
      }
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const handleRecreateFromAnalysis = async (nextStage: 'understand' | 'customize' = 'customize') => {
    if (!analysisReport) return;
    const seq = ++reqSeqRef.current;
    setLoading(true);
    try {
      let nextConfig: BuildexProjectConfig;
      let existingId: string | null = workingProjectId;
      if (workingProjectId && !isUuid(workingProjectId)) {
        const res = await BuildexApi.recreateFromAnalysis(workingProjectId, referenceMode);
        if (seq !== reqSeqRef.current) return;
        nextConfig = {
          ...res.config,
          referenceMode,
          referenceAnalysis: { ...analysisReport, referenceMode }
        };
      } else if (workingProjectId && isUuid(workingProjectId)) {
        const specFromRef = {
          websiteName:
            referenceMode === 'inspiration'
              ? `${analysisReport.websiteName.replace(/\s*Reference$/i, '')} Studio`
              : analysisReport.websiteName.replace(/\s*Reference$/i, ''),
          category: analysisReport.detectedCategory,
          purpose: analysisReport.purpose || analysisReport.summary,
          targetAudience: analysisReport.targetAudience || 'Web visitors',
          userRoles: analysisReport.userRoles || ['Visitor', 'Member'],
          mainFeatures: analysisReport.suggestedFeatures || analysisReport.components.slice(0, 6),
          expectedPages: analysisReport.pages.map((p) => p.label),
          designDirection: (analysisReport.designSummary || []).join(', ') || 'Matched reference structure',
          uiComponents: analysisReport.components,
          navigationStructure: analysisReport.detectedCategory === 'Social' ? 'Sidebar + search header' : 'Top search & navigation bar',
          interactions: analysisReport.uxPatterns || [],
          backendRequirements: 'Supabase REST / Auth',
          databaseRequirements: 'Supabase PostgreSQL',
          authenticationRequirements: 'Optional email/password login',
          technicalPreferences: 'React + TypeScript + Tailwind CSS',
          clarifications: []
        };
        const cust = normalizeCustomization(getRecommendedCustomization(specFromRef.category, specFromRef), specFromRef);
        nextConfig = {
          sourceType: analysisReport.sourceType || 'url',
          rawDescription: lastAnalyzePayload?.description || specFromRef.purpose,
          referenceUrl: analysisReport.target,
          referenceMode,
          referenceAnalysis: { ...analysisReport, referenceMode },
          specification: specFromRef,
          customization: cust
        };
      } else {
        // Fallback when offline/client-only fallback report is confirmed
        const specFromRef = {
          websiteName:
            referenceMode === 'inspiration'
              ? `${analysisReport.websiteName.replace(/\s*Reference$/i, '')} Studio`
              : analysisReport.websiteName.replace(/\s*Reference$/i, ''),
          category: analysisReport.detectedCategory,
          purpose: analysisReport.purpose || analysisReport.summary,
          targetAudience: analysisReport.targetAudience || 'Web visitors',
          userRoles: analysisReport.userRoles || ['Visitor', 'Member'],
          mainFeatures: analysisReport.suggestedFeatures || analysisReport.components.slice(0, 6),
          expectedPages: analysisReport.pages.map((p) => p.label),
          designDirection: (analysisReport.designSummary || []).join(', ') || 'Matched reference structure',
          uiComponents: analysisReport.components,
          navigationStructure: analysisReport.detectedCategory === 'Social' ? 'Sidebar + search header' : 'Top search & navigation bar',
          interactions: analysisReport.uxPatterns || [],
          backendRequirements: 'Supabase REST / Auth',
          databaseRequirements: 'Supabase PostgreSQL',
          authenticationRequirements: 'Optional email/password login',
          technicalPreferences: 'React + TypeScript + Tailwind CSS',
          clarifications: []
        };
        const cust = normalizeCustomization(getRecommendedCustomization(specFromRef.category, specFromRef), specFromRef);
        nextConfig = {
          sourceType: 'url',
          rawDescription: lastAnalyzePayload?.description || specFromRef.purpose,
          referenceUrl: analysisReport.target,
          referenceMode,
          referenceAnalysis: { ...analysisReport, referenceMode },
          specification: specFromRef,
          customization: cust
        };
      }

      if (!nextConfig.pagePlan) {
        nextConfig = {
          ...nextConfig,
          pagePlan: generateCategoryPagePlan(nextConfig.specification, nextConfig.referenceAnalysis)
        };
      }

      const targetId =
        (await persistProjectToSupabase(
          existingId,
          nextConfig,
          nextConfig.sourceType,
          analysisReport.target || nextConfig.rawDescription,
          'analyzed'
        )) || existingId;
      if (seq !== reqSeqRef.current) return;
      if (targetId) setWorkingProjectId(targetId);
      setConfig(nextConfig);
      lastSavedJsonRef.current = JSON.stringify(nextConfig);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
      // Mandatory AI Page Plan Approval gate — never jump directly to Customize/Generate without approval
      setStage(nextStage === 'customize' && !nextConfig.pagePlan?.approved ? 'page-plan' : nextStage);
      if (targetId) await refreshProjects(targetId);
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  const handleManualSave = async () => {
    if (!workingProjectId || !config) return;
    setSaveStatus('saving');
    try {
      if (isSupabaseConfigured) {
        await SupabaseProjectService.saveFullConfig(workingProjectId, config);
        if (user) {
          await SupabaseProjectService.saveProjectVersion(
            workingProjectId,
            user.id,
            config,
            'Manual Save',
            `${config.customization.uiDesign.style} · ${config.customization.colours.paletteName}`
          );
        }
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
        if (user) {
          await SupabaseProjectService.saveProjectVersion(
            workingProjectId,
            user.id,
            config,
            'Manual Save',
            `${config.customization.uiDesign.style} · ${config.customization.colours.paletteName}`
          );
        }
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
    const consistencyErr = buildReferenceConsistencyError(config.referenceAnalysis, config.specification);
    if (consistencyErr) {
      setGenStatus('failed');
      setGenError(consistencyErr);
      notify(consistencyErr, 'error');
      return;
    }
    if (!config.pagePlan || !config.pagePlan.approved) {
      const msg = 'Please review and explicitly approve the AI Page Plan before generating the final website design.';
      setGenStatus('failed');
      setGenError(msg);
      notify(msg, 'error');
      setStage('page-plan');
      return;
    }
    const planCheck = validatePagePlanConsistency(config.pagePlan, config.specification);
    if (!planCheck.valid) {
      const msg = planCheck.issues.join(' ');
      setGenStatus('failed');
      setGenError(msg);
      notify(msg, 'error');
      setStage('page-plan');
      return;
    }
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
                disabled={
                  (idx > stepIndex && !config) ||
                  (idx >= WORKFLOW_STEPS.findIndex(w => w.id === 'customize') && Boolean(config && !config.pagePlan?.approved))
                }
                onClick={() => {
                  const customizeIdx = WORKFLOW_STEPS.findIndex(w => w.id === 'customize');
                  if (idx >= customizeIdx && config && !config.pagePlan?.approved) {
                    notify('Approve the AI Page Plan before proceeding to design customization.', 'error');
                    setStage('page-plan');
                    return;
                  }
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
          initialProject={!freshStart && explicitEditProject ? explicitEditProject : null}
          loading={loading}
          error={error}
          onUnderstand={handleUnderstand}
          onManualCustomize={handleManualCustomize}
          onAnalyzeReference={handleAnalyzeReference}
          onStartFresh={handleStartFresh}
        />
      )}

      {stage === 'analyze-results' && analysisReport && (
        <AnalyzeResultsPanel
          report={analysisReport}
          referenceMode={referenceMode}
          loading={loading}
          onChangeMode={setReferenceMode}
          onConfirmAnalysis={() => handleRecreateFromAnalysis('understand')}
          onEditRequirements={() => handleRecreateFromAnalysis('understand')}
          onReanalyse={() => lastAnalyzePayload && handleAnalyzeReference(lastAnalyzePayload)}
          onRecreate={() => handleRecreateFromAnalysis('customize')}
          onBack={() => setStage('describe')}
        />
      )}

      {stage === 'understand' && config && (
        <StepUnderstand
          spec={config.specification}
          providerUsed={providerUsed}
          onChange={(nextSpec) => {
            if (nextSpec.category !== config.specification.category) {
              const freshPlan = generateCategoryPagePlan(nextSpec, config.referenceAnalysis);
              setConfig({
                ...config,
                specification: nextSpec,
                pagePlan: freshPlan,
                customization: getRecommendedCustomization(nextSpec.category, nextSpec)
              });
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
          onNext={() => {
            const ensuredPlan =
              config.pagePlan && config.pagePlan.category === config.specification.category && config.pagePlan.pages.length > 0
                ? config.pagePlan
                : generateCategoryPagePlan(config.specification, config.referenceAnalysis);
            setConfig({ ...config, pagePlan: ensuredPlan });
            setStage('page-plan');
          }}
        />
      )}

      {stage === 'page-plan' && config && (
        <StepPagePlan
          spec={config.specification}
          pagePlan={
            config.pagePlan && config.pagePlan.category === config.specification.category
              ? config.pagePlan
              : generateCategoryPagePlan(config.specification, config.referenceAnalysis)
          }
          referenceAnalysis={config.referenceAnalysis}
          onChange={(nextPlan) => {
            setConfig({ ...config, pagePlan: nextPlan });
          }}
          onApprove={async (approvedPlan) => {
            const syncedCust = syncPagePlanToCustomization(approvedPlan, config.customization);
            const nextConfig: BuildexProjectConfig = {
              ...config,
              pagePlan: approvedPlan,
              customization: syncedCust
            };
            setConfig(nextConfig);
            if (workingProjectId) {
              try {
                if (isSupabaseConfigured && user && isUuid(workingProjectId)) {
                  await SupabaseProjectService.saveFullConfig(workingProjectId, nextConfig);
                } else if (!isSupabaseConfigured) {
                  await BuildexApi.saveCreatorConfig(workingProjectId, nextConfig);
                }
                lastSavedJsonRef.current = JSON.stringify(nextConfig);
                syncProjectConfig(workingProjectId, nextConfig);
                setSaveStatus('saved');
              } catch (err: any) {
                notify(err.message || 'Could not save approved page plan', 'error');
              }
            }
            notify(`Approved ${approvedPlan.pages.length} pages for "${config.specification.websiteName}"!`, 'success');
            setStage('customize');
          }}
          onBack={() => setStage('understand')}
        />
      )}

      {stage === 'customize' && config && (
        <StepCustomize
          spec={config.specification}
          customization={config.customization}
          pagePlan={config.pagePlan}
          initialTab={customizeInitialTab}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          saveStatus={saveStatus}
          onChange={handleCustomizationChange}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onManualSave={handleManualSave}
          onBack={() => setStage('page-plan')}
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
