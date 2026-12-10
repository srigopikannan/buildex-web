import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileCode,
  FolderOpen,
  Search,
  Plus,
  Trash2,
  Edit3,
  Save,
  Play,
  Square,
  RefreshCw,
  ExternalLink,
  Monitor,
  Tablet,
  Smartphone,
  Sparkles,
  Terminal,
  FileText,
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Download,
  History,
  ShieldCheck,
  Sun,
  Moon,
  Undo2,
  Check,
  X,
  Wand2,
  Image as ImageIcon,
  FileStack,
  FileArchive,
  Rocket,
  FolderGit2,
  FileCode2
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { BuildexApi } from '../services/api';
import { buildexTelemetry } from '../services/ws';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { EmptyState, PageTransition } from '../components/ui/MotionPrimitives';
import { MonacoCodeEditor } from '../components/studio/MonacoCodeEditor';
import { ExportDeployModal, type ExportModalTab } from '../components/studio/ExportDeployModal';
import { WorkflowTestingModal } from '../components/studio/WorkflowTestingModal';
import type { AppRoute } from '../components/layout/AppShell';
import type { ProjectFile, QualityCheckResult } from '../types/buildex';

const AI_QUICK_ACTIONS = [
  { label: 'Explain code', prompt: 'Explain this code file and its role in the project' },
  { label: 'Fix error', prompt: 'Fix syntax, type, or runtime errors in this file' },
  { label: 'Improve design', prompt: 'Improve the visual polish, spacing, and hierarchy' },
  { label: 'Add feature', prompt: 'Add a Spotlight feature banner component to the page' },
  { label: 'Create page', prompt: 'Create a new page called Showcase in the navigation' },
  { label: 'Make responsive', prompt: 'Make grid and container breakpoints responsive for mobile and tablet' },
  { label: 'Improve perf', prompt: 'Improve rendering performance and clean up unused code' },
  { label: 'Refactor', prompt: 'Refactor this component for clarity and maintainability' },
  { label: 'Add animations', prompt: 'Add smooth subtle animations and card hover transitions' },
  { label: 'Modify colours', prompt: 'Modify the colour palette primary accent to #8B7CF6 lavender' }
];

export const DevelopmentStudioPage: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  const { activeProject, files, activeFile, selectFile, saveFile, refreshFiles } = useProject();
  const { notify } = useToast();

  // Left Explorer
  const [explorerTab, setExplorerTab] = useState<'files' | 'pages' | 'assets' | 'search'>('files');
  const [fileFilter, setFileFilter] = useState('');
  const [contentSearch, setContentSearch] = useState('');
  const [assets, setAssets] = useState<any[]>([]);
  const [newFileModal, setNewFileModal] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [renameFileTarget, setRenameFileTarget] = useState<string | null>(null);
  const [renameFileDest, setRenameFileDest] = useState('');

  // Center Editor
  const [editorTheme, setEditorTheme] = useState<'light' | 'dark'>('light');
  const [codeValue, setCodeValue] = useState('');
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Preview
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewRunning, setPreviewRunning] = useState(true);
  const [previewKey, setPreviewKey] = useState(0);
  const [mobilePanel, setMobilePanel] = useState<'editor' | 'preview' | 'ai'>('editor');

  // Right AI Assistant
  const [aiOpen, setAiOpen] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReply, setAiReply] = useState<{ mode: 'answer' | 'edit'; summary: string; explanation?: string; changes: any[]; providerUsed: string } | null>(null);
  const [undoBackup, setUndoBackup] = useState<Array<{ path: string; content: string; isNew?: boolean }> | null>(null);

  // Bottom Panel
  const [bottomTab, setBottomTab] = useState<'terminal' | 'build' | 'logs' | 'errors' | 'tests'>('logs');
  const [terminalCmd, setTerminalCmd] = useState('node --test tests/app.test.ts');
  const [terminalLog, setTerminalLog] = useState('BUILDEX Sandbox Terminal ready. Try: node --test, dir, ls, echo');
  const [runningCmd, setRunningCmd] = useState(false);
  const [buildLogs, setBuildLogs] = useState<string[]>([]);
  const [previewErrors, setPreviewErrors] = useState<Array<{ file: string; message: string; time: string }>>([]);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  // Modals: Export, Versions, Quality, Workflow Testing
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTab, setExportTab] = useState<ExportModalTab>('export');
  const [exportAutoZip, setExportAutoZip] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [qualityReport, setQualityReport] = useState<QualityCheckResult | null>(null);
  const [workflowTestOpen, setWorkflowTestOpen] = useState(false);
  const [pageStatuses, setPageStatuses] = useState<Record<string, 'passed' | 'failed'>>({});

  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (activeFile) {
      setCodeValue(activeFile.content);
      setIsDirty(false);
      setOpenTabs(prev => (prev.includes(activeFile.path) ? prev : [...prev, activeFile.path]));
    } else {
      setCodeValue('');
      setOpenTabs([]);
    }
  }, [activeFile?.id, activeFile?.path]);

  useEffect(() => {
    if (!activeProject) return;
    setPreviewErrors([]);
    setAiReply(null);
    setOpenTabs(activeFile ? [activeFile.path] : []);
    setBuildLogs([`[${new Date().toLocaleTimeString()}] Opened "${activeProject.name}" (${files.length} files).`]);
    setPreviewKey(k => k + 1);
    BuildexApi.getAssets(activeProject.id)
      .then(res => setAssets(res.assets || []))
      .catch(() => setAssets([]));
  }, [activeProject?.id]);

  // Listen to preview iframe postMessage events
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!e.data || e.data.projectId !== activeProject?.id) return;
      const t = new Date().toLocaleTimeString();
      if (e.data.type === 'buildex_preview_error') {
        setPreviewErrors(prev => [{ file: e.data.file || 'App', message: e.data.message, time: t }, ...prev.slice(0, 12)]);
        setBuildLogs(prev => [`[${t}] ERROR (${e.data.file}): ${e.data.message}`, ...prev.slice(0, 40)]);
      } else if (e.data.type === 'buildex_preview_ready') {
        setPreviewErrors([]);
        setBuildLogs(prev => [`[${t}] Compiled ${e.data.fileCount} modules cleanly in Live Preview.`, ...prev.slice(0, 40)]);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeProject?.id]);

  useEffect(() => {
    return buildexTelemetry.subscribe((evt) => {
      if (evt.projectId && evt.projectId !== activeProject?.id) return;
      setBuildLogs(prev => [`[${new Date(evt.timestamp).toLocaleTimeString()}] ${evt.capability}: ${evt.message}`, ...prev.slice(0, 40)]);
    });
  }, [activeProject?.id]);

  const persistActiveFile = async (path: string, content: string, quiet = false) => {
    if (!activeProject) return;
    setSaving(true);
    try {
      await saveFile(path, content);
      setIsDirty(false);
      setPreviewKey(k => k + 1);
      setBuildLogs(prev => [`[${new Date().toLocaleTimeString()}] Saved ${path} & hot-reloaded preview.`, ...prev.slice(0, 40)]);
      if (!quiet) notify(`Saved ${path}`, 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEditorChange = (nextVal: string) => {
    setCodeValue(nextVal);
    setIsDirty(true);
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    if (activeFile && activeProject) {
      autoSaveTimer.current = setTimeout(() => {
        persistActiveFile(activeFile.path, nextVal, true);
      }, 750);
    }
  };

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilePath.trim() || !activeProject) return;
    const target = newFilePath.trim().replace(/^\/+/, '');
    const starter = target.endsWith('.tsx')
      ? `import React from 'react';\n\nexport function NewModule() {\n  return (\n    <section className="bx-card p-6">\n      <h2 className="text-lg font-bold">New Module</h2>\n    </section>\n  );\n}\n`
      : '// Created in BUILDEX Development Studio\n';
    await saveFile(target, starter);
    setNewFilePath('');
    setNewFileModal(false);
    selectFile(target);
    setPreviewKey(k => k + 1);
    notify(`Created ${target}`, 'success');
  };

  const handleRenameFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !renameFileTarget || !renameFileDest.trim()) return;
    try {
      await BuildexApi.renameFile(activeProject.id, renameFileTarget, renameFileDest.trim());
      await refreshFiles(activeProject.id);
      setOpenTabs(prev => prev.map(t => (t === renameFileTarget ? renameFileDest.trim() : t)));
      selectFile(renameFileDest.trim());
      setRenameFileTarget(null);
      setPreviewKey(k => k + 1);
      notify('File renamed.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  const handleDeleteFile = async (filePath: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeProject) return;
    await BuildexApi.deleteFile(activeProject.id, filePath);
    const left = await refreshFiles(activeProject.id);
    setOpenTabs(prev => prev.filter(t => t !== filePath));
    if (activeFile?.path === filePath && left.length > 0) selectFile(left[0].path);
    setPreviewKey(k => k + 1);
    notify(`Removed ${filePath}`, 'info');
  };

  const handleRunAi = async (custom?: string) => {
    const prompt = (custom || aiPrompt).trim();
    if (!activeProject || !prompt) return;
    setAiBusy(true);
    try {
      const res = await BuildexApi.aiAssist(activeProject.id, prompt, activeFile?.path, previewErrors[0]?.message);
      setAiReply(res);
      if (!custom) setAiPrompt('');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const handleApplyAiEdits = async () => {
    if (!activeProject || !aiReply || aiReply.changes.length === 0) return;
    const backup: Array<{ path: string; content: string; isNew?: boolean }> = [];
    for (const ch of aiReply.changes) {
      backup.push({ path: ch.path, content: ch.originalContent, isNew: ch.isNew });
      await saveFile(ch.path, ch.newContent);
      if (activeFile?.path === ch.path) setCodeValue(ch.newContent);
    }
    setUndoBackup(backup);
    await BuildexApi.createVersion(activeProject.id, `AI Assist: ${aiReply.summary.slice(0, 60)}`);
    await refreshFiles(activeProject.id);
    setAiReply(null);
    setPreviewKey(k => k + 1);
    notify('AI updates applied and preview refreshed.', 'success');
  };

  const handleUndoAi = async () => {
    if (!activeProject || !undoBackup) return;
    for (const b of undoBackup) {
      if (b.isNew) {
        await BuildexApi.deleteFile(activeProject.id, b.path);
      } else {
        await saveFile(b.path, b.content);
        if (activeFile?.path === b.path) setCodeValue(b.content);
      }
    }
    await refreshFiles(activeProject.id);
    setUndoBackup(null);
    setPreviewKey(k => k + 1);
    notify('Reverted last AI edit.', 'info');
  };

  const runSandbox = async (cmdOverride?: string, targetTab?: 'terminal' | 'tests') => {
    if (!activeProject) return;
    const cmd = (cmdOverride || terminalCmd).trim();
    if (!cmd) return;
    setRunningCmd(true);
    if (targetTab) setBottomTab(targetTab);
    setTerminalLog(prev => `${prev}\n$ ${cmd}`);
    try {
      const res = await BuildexApi.runSandbox(activeProject.id, cmd);
      const outBlock = `${res.stdout || ''}${res.stderr ? '\n' + res.stderr : ''}\n[exit ${res.exitCode} in ${res.durationMs}ms]`;
      setTerminalLog(prev => `${prev}\n${outBlock}`);
      if (targetTab === 'tests') {
        setTestOutput(`$ ${cmd}\n${outBlock}`);
      }
    } catch (err: any) {
      setTerminalLog(prev => `${prev}\nError: ${err.message}`);
    } finally {
      setRunningCmd(false);
    }
  };

  const parsedPages = useMemo(() => {
    try {
      const cfg = JSON.parse(activeProject?.config_json || '{}');
      return (cfg?.customization?.pages || []).filter((p: any) => p.enabled);
    } catch {
      return [];
    }
  }, [activeProject?.config_json]);

  const openPageInPreview = (slug: string) => {
    setPreviewRunning(true);
    setMobilePanel('preview');
    setTimeout(() => {
      previewIframeRef.current?.contentWindow?.postMessage(
        { type: 'BUILDEX_NAVIGATE_PAGE', slug },
        '*'
      );
    }, 80);
    notify(`Preview navigated to ${slug}`, 'info');
  };

  const testSinglePageInPreview = (pg: { slug: string; name: string }) => {
    setPreviewRunning(true);
    setTimeout(() => {
      const win = previewIframeRef.current?.contentWindow;
      const doc = previewIframeRef.current?.contentDocument;
      if (!win) {
        notify('Start preview first to inspect live page.', 'info');
        return;
      }
      win.postMessage({ type: 'BUILDEX_NAVIGATE_PAGE', slug: pg.slug }, '*');
      setTimeout(() => {
        const overflow = doc ? doc.documentElement.scrollWidth > win.innerWidth + 2 : false;
        const deadLinks = doc ? Array.from(doc.querySelectorAll('a')).filter(a => a.getAttribute('href') === '#').length : 0;
        const bodyLen = (doc?.body?.innerText || '').trim().length;
        const ok = bodyLen > 15 && !overflow && deadLinks === 0;
        setPageStatuses(prev => ({ ...prev, [pg.slug]: ok ? 'passed' : 'failed' }));
        setTestOutput(
          `[Page Test: ${pg.name} (${pg.slug})]\nStatus: ${ok ? 'PASSED' : 'FAILED'}\nText Length: ${bodyLen} chars\nHorizontal Overflow: ${overflow ? 'YES' : 'NONE'}\nDead # Links: ${deadLinks}`
        );
        setBottomTab('tests');
        notify(ok ? `Page "${pg.name}" passed live verification.` : `Page "${pg.name}" flagged issues.`, ok ? 'success' : 'error');
      }, 180);
    }, 80);
  };

  const searchMatches = useMemo(() => {
    const q = contentSearch.trim().toLowerCase();
    if (!q) return [];
    return files
      .filter(f => f.path.toLowerCase().includes(q) || f.content.toLowerCase().includes(q))
      .map(f => ({
        path: f.path,
        snippet: f.content.split('\n').find(l => l.toLowerCase().includes(q))?.trim().slice(0, 70) || 'Filename match'
      }));
  }, [files, contentSearch]);

  if (!activeProject) {
    return (
      <PageTransition className="p-8 sm:p-12 max-w-2xl mx-auto w-full flex-1 flex items-center">
        <EmptyState
          icon={<FileCode className="w-7 h-7" />}
          title="No Project Selected"
          description="Create a website in Website Creator or select an existing workspace in My Projects to open Development Studio."
          actions={
            <>
              <Button onClick={() => onNavigate('creator')} leftIcon={<Wand2 className="w-4 h-4" />}>
                Open Website Creator
              </Button>
              <Button variant="outline" onClick={() => onNavigate('projects')}>
                My Projects
              </Button>
            </>
          }
        />
      </PageTransition>
    );
  }

  const filteredFiles = files.filter(f => f.path.toLowerCase().includes(fileFilter.toLowerCase()));
  const previewUrl = `/api/projects/${activeProject.id}/preview?v=${previewKey}`;

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] lg:h-screen overflow-hidden bg-[#F8F7F4] text-[#182238]">
      {/* Top Studio Header */}
      <header className="min-h-13 py-1.5 px-4 bg-white border-b border-[#E8E7ED] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display font-bold text-base truncate max-w-[220px] text-[#182238]">{activeProject.name}</span>
          <Badge tone="lavender" className="hidden sm:inline-flex shrink-0">{activeProject.category}</Badge>
          {isDirty && <Badge tone="warning" className="shrink-0">Saving...</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="outline" onClick={() => onNavigate('creator')} leftIcon={<Wand2 className="w-3.5 h-3.5" />}>
            <span className="hidden sm:inline">Customize</span>
          </Button>

          <Button
            size="xs"
            variant="outline"
            onClick={async () => {
              const res = await BuildexApi.listVersions(activeProject.id);
              setVersions(res.versions || []);
              setVersionsOpen(true);
            }}
            leftIcon={<History className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">Versions</span>
          </Button>

          <Button
            size="xs"
            variant="outline"
            onClick={async () => {
              const res = await BuildexApi.runQualityCheck(activeProject.id);
              setQualityReport(res.result);
              setQualityOpen(true);
            }}
            leftIcon={<ShieldCheck className="w-3.5 h-3.5 text-[#269B73]" />}
          >
            <span className="hidden sm:inline">Quality</span>
          </Button>

          <Button
            size="xs"
            variant="secondary"
            onClick={() => setWorkflowTestOpen(true)}
            leftIcon={<FlaskConical className="w-3.5 h-3.5 text-[#5B4BC4]" />}
          >
            <span className="hidden sm:inline">Test Website</span>
          </Button>

          <Button
            size="xs"
            variant={previewRunning ? 'secondary' : 'outline'}
            onClick={() => setPreviewRunning(!previewRunning)}
            leftIcon={previewRunning ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          >
            <span>{previewRunning ? 'Running' : 'Run'}</span>
          </Button>

          <Button
            size="xs"
            variant="primary"
            disabled={!activeFile || saving}
            onClick={() => activeFile && persistActiveFile(activeFile.path, codeValue, false)}
            leftIcon={<Save className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">Save</span>
          </Button>

          <Button
            size="xs"
            variant="accent"
            onClick={() => {
              setExportTab('export');
              setExportAutoZip(true);
              setExportOpen(true);
            }}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            <span>Download Complete Project</span>
          </Button>

          <button
            type="button"
            onClick={() => setEditorTheme(t => (t === 'light' ? 'dark' : 'light'))}
            className="p-1.5 rounded-lg border border-[#E8E7ED] bg-[#F8F7F4] hover:bg-[#F1EFFA] shrink-0"
            title="Toggle Editor Theme"
            aria-label="Toggle Editor Theme"
          >
            {editorTheme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <Button
            size="xs"
            variant={aiOpen ? 'secondary' : 'outline'}
            onClick={() => setAiOpen(!aiOpen)}
            leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            className="hidden lg:inline-flex"
          >
            AI Assist
          </Button>
        </div>
      </header>

      {/* Studio Project Export & Deployment Action Bar */}
      <div className="px-4 py-1.5 bg-[#F8F7F4] border-b border-[#E8E7ED] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-[11px] font-medium text-[#657087] hidden sm:inline">
          Standalone Project Workspace · Zero Buildex lock-in · Ready for Visual Studio Code
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setExportTab('export');
              setExportAutoZip(false);
              setExportOpen(true);
            }}
            leftIcon={<FileCode2 className="w-3.5 h-3.5" />}
          >
            Download Source Code
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setExportTab('export');
              setExportAutoZip(true);
              setExportOpen(true);
            }}
            leftIcon={<FileArchive className="w-3.5 h-3.5" />}
          >
            Export as ZIP
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setExportTab('deploy');
              setExportAutoZip(false);
              setExportOpen(true);
            }}
            leftIcon={<Rocket className="w-3.5 h-3.5" />}
          >
            Open Deployment Guide
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setExportTab('github');
              setExportAutoZip(false);
              setExportOpen(true);
            }}
            leftIcon={<FolderGit2 className="w-3.5 h-3.5" />}
          >
            Connect GitHub
          </Button>
        </div>
      </div>

      {/* Mobile Panel Switcher */}
      <div className="lg:hidden flex border-b border-[#E8E7ED] bg-white px-2 py-1 gap-1">
        {(['editor', 'preview', 'ai'] as const).map(p => (
          <button
            key={p}
            type="button"
            onClick={() => setMobilePanel(p)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
              mobilePanel === p ? 'bg-[#182238] text-white' : 'text-[#657087]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      {files.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-8">
          <EmptyState
            icon={<FileCode className="w-7 h-7" />}
            title="Empty Project Workspace"
            description="Generate files through Website Creator or add a file manually to begin coding."
            actions={
              <>
                <Button onClick={() => onNavigate('creator')} leftIcon={<Wand2 className="w-4 h-4" />}>
                  Build in Website Creator
                </Button>
                <Button variant="outline" onClick={() => setNewFileModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                  Create File
                </Button>
              </>
            }
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* LEFT PANEL: Explorer (Files, Pages, Assets, Search) */}
            <aside className="hidden md:flex w-52 xl:w-56 shrink-0 border-r border-[#E8E7ED] bg-white flex-col overflow-hidden">
              <div className="grid grid-cols-4 border-b border-[#E8E7ED] text-[10px] font-semibold">
                {[
                  { id: 'files', label: 'Files', icon: FolderOpen },
                  { id: 'pages', label: 'Pages', icon: FileStack },
                  { id: 'assets', label: 'Assets', icon: ImageIcon },
                  { id: 'search', label: 'Search', icon: Search }
                ].map(t => {
                  const Icon = t.icon;
                  const active = explorerTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setExplorerTab(t.id as any)}
                      className={`py-2 flex flex-col items-center gap-0.5 border-b-2 transition ${
                        active ? 'border-[#8B7CF6] text-[#182238] bg-[#F1EFFA]/50' : 'border-transparent text-[#657087]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {explorerTab === 'files' && (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="p-2.5 border-b border-[#E8E7ED] flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Filter files..."
                      value={fileFilter}
                      onChange={(e) => setFileFilter(e.target.value)}
                      className="flex-1 bg-[#F8F7F4] border border-[#E8E7ED] rounded-lg px-2.5 py-1 text-[11px] focus:outline-none focus:border-[#8B7CF6]"
                    />
                    <button
                      type="button"
                      onClick={() => setNewFileModal(true)}
                      className="p-1.5 rounded-lg bg-[#F1EFFA] text-[#5B4BC4] hover:bg-[#E5E0F8]"
                      title="New File"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                    {filteredFiles.map((f: ProjectFile) => {
                      const active = activeFile?.path === f.path;
                      return (
                        <div
                          key={f.id}
                          onClick={() => selectFile(f.path)}
                          title={f.path}
                          className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-mono-code cursor-pointer transition ${
                            active ? 'bg-[#182238] text-white font-semibold' : 'text-[#182238]/85 hover:bg-[#F1EFFA]/60'
                          }`}
                        >
                          <span className="truncate">{f.path}</span>
                          <div className="hidden group-hover:flex items-center gap-1 shrink-0 ml-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRenameFileTarget(f.path);
                                setRenameFileDest(f.path);
                              }}
                              title="Rename file"
                              className="hover:text-[#A8C5F5]"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteFile(f.path, e)}
                              title="Delete file"
                              className="hover:text-[#D85C67]"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {explorerTab === 'pages' && (
                <div className="p-3 space-y-2 overflow-y-auto flex-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#182238]">Page Explorer ({parsedPages.length})</span>
                    <button type="button" onClick={() => setWorkflowTestOpen(true)} className="text-[11px] text-[#5B4BC4] font-semibold hover:underline">
                      Test All
                    </button>
                  </div>
                  {parsedPages.length === 0 ? (
                    <p className="text-[11px] text-[#657087]">Open siteConfig or App to manage routes.</p>
                  ) : (
                    parsedPages.map((pg: any) => {
                      const status = pageStatuses[pg.slug];
                      return (
                        <div key={pg.id || pg.slug} className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-[#182238] truncate">{pg.name}</span>
                            <Badge tone={status === 'passed' ? 'success' : status === 'failed' ? 'error' : 'neutral'}>
                              {status || 'ready'}
                            </Badge>
                          </div>
                          <div className="text-[10px] font-mono-code text-[#657087] truncate">{pg.slug}</div>
                          {Array.isArray(pg.roleScope) && pg.roleScope.length > 0 && (
                            <div className="text-[10px] text-[#5B4BC4] truncate">Roles: {pg.roleScope.join(', ')}</div>
                          )}
                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => openPageInPreview(pg.slug)}
                              className="flex-1 px-2 py-1 rounded-lg bg-white border border-[#E8E7ED] hover:border-[#8B7CF6] text-[10px] font-semibold text-[#182238]"
                            >
                              Open Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => testSinglePageInPreview(pg)}
                              className="px-2 py-1 rounded-lg bg-[#F1EFFA] border border-[#D6D3E3] text-[10px] font-semibold text-[#5B4BC4] hover:opacity-90"
                            >
                              Test
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {explorerTab === 'assets' && (
                <div className="p-3 space-y-2 overflow-y-auto flex-1 text-xs">
                  <div className="font-bold text-[#182238]">Uploaded Assets ({assets.length})</div>
                  {assets.length === 0 ? (
                    <p className="text-[11px] text-[#657087]">No uploaded screenshots or archives attached to this project.</p>
                  ) : (
                    assets.map((a: any) => (
                      <div key={a.id} className="p-2 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-1">
                        {a.mime_type?.startsWith('image/') && (
                          <img src={a.url} alt={a.original_name} className="w-full h-20 object-cover rounded-lg border border-[#E8E7ED]" />
                        )}
                        <div className="font-semibold truncate text-[11px]">{a.original_name}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {explorerTab === 'search' && (
                <div className="p-2.5 space-y-2 overflow-y-auto flex-1">
                  <input
                    type="text"
                    placeholder="Search across all code..."
                    value={contentSearch}
                    onChange={(e) => setContentSearch(e.target.value)}
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#8B7CF6]"
                  />
                  <div className="space-y-1.5">
                    {searchMatches.map(m => (
                      <button
                        key={m.path}
                        type="button"
                        onClick={() => selectFile(m.path)}
                        className="w-full text-left p-2 rounded-xl bg-[#F8F7F4] hover:bg-[#F1EFFA] border border-[#E8E7ED] text-[11px]"
                      >
                        <div className="font-mono-code font-bold text-[#182238] truncate">{m.path}</div>
                        <div className="text-[#657087] truncate mt-0.5">{m.snippet}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            {/* CENTER PANEL: Code Tabs + Monaco Editor */}
            <section className={`${mobilePanel === 'editor' ? 'flex' : 'hidden lg:flex'} flex-1 flex-col min-w-0 overflow-hidden border-r border-[#E8E7ED] bg-white`}>
              {/* File Tabs */}
              <div className="h-9 flex items-center border-b border-[#E8E7ED] bg-[#F8F7F4] overflow-x-auto shrink-0">
                {openTabs.map(tab => {
                  const active = activeFile?.path === tab;
                  const short = tab.split('/').pop() || tab;
                  return (
                    <div
                      key={tab}
                      onClick={() => selectFile(tab)}
                      className={`flex items-center gap-2 px-3 h-full border-r border-[#E8E7ED] text-xs font-mono-code cursor-pointer shrink-0 ${
                        active ? 'bg-white text-[#182238] font-semibold border-t-2 border-t-[#8B7CF6]' : 'text-[#657087] hover:text-[#182238]'
                      }`}
                    >
                      <span>{short}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rest = openTabs.filter(t => t !== tab);
                          setOpenTabs(rest);
                          if (activeFile?.path === tab && rest.length > 0) selectFile(rest[rest.length - 1]);
                        }}
                        className="hover:text-[#D85C67]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Monaco Code Editor */}
              <div className="flex-1 min-h-0">
                {activeFile ? (
                  <MonacoCodeEditor
                    value={codeValue}
                    language={activeFile.language}
                    path={activeFile.path}
                    theme={editorTheme}
                    errorLineMessage={previewErrors[0]?.message}
                    onChange={handleEditorChange}
                    onSaveShortcut={() => persistActiveFile(activeFile.path, codeValue, false)}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#657087]">Select a file to edit</div>
                )}
              </div>
            </section>

            {/* LIVE PREVIEW PANEL */}
            <section className={`${mobilePanel === 'preview' ? 'flex' : 'hidden lg:flex'} w-full lg:w-[34%] xl:w-[36%] min-w-[290px] flex-col bg-[#F1EFFA]/40 border-r border-[#E8E7ED] overflow-hidden`}>
              <div className="h-9 px-3 bg-white border-b border-[#E8E7ED] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  <Badge tone="success">Live Generated App</Badge>
                  <div className="flex items-center gap-0.5 bg-[#F8F7F4] p-0.5 rounded-lg border border-[#E8E7ED]">
                    {[
                      { id: 'desktop', icon: Monitor },
                      { id: 'tablet', icon: Tablet },
                      { id: 'mobile', icon: Smartphone }
                    ].map(vp => {
                      const Icon = vp.icon;
                      return (
                        <button
                          key={vp.id}
                          type="button"
                          onClick={() => setViewport(vp.id as any)}
                          className={`p-1 rounded-md ${viewport === vp.id ? 'bg-[#182238] text-white' : 'text-[#657087]'}`}
                          title={vp.id}
                        >
                          <Icon className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewKey(k => k + 1)}
                    className="p-1 rounded hover:bg-[#F1EFFA] text-[#182238]"
                    title="Reload preview"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 rounded hover:bg-[#F1EFFA] text-[#182238]"
                    title="Open preview in new tab"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex-1 p-3 flex items-center justify-center overflow-auto">
                {previewRunning ? (
                  <div
                    className={`h-full bg-white rounded-2xl border border-[#E8E7ED] shadow-md overflow-hidden transition-all duration-300 ${
                      viewport === 'desktop' ? 'w-full' : viewport === 'tablet' ? 'w-[768px] max-w-full' : 'w-[375px] max-w-full'
                    }`}
                  >
                    <iframe ref={previewIframeRef} key={previewKey} src={previewUrl} title="Live Application Preview" className="w-full h-full border-none" />
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <p className="text-xs text-[#657087]">Preview stopped.</p>
                    <Button size="sm" onClick={() => setPreviewRunning(true)}>Run Preview</Button>
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT PANEL: AI Development Assistant */}
            {(aiOpen || mobilePanel === 'ai') && (
              <aside className={`${mobilePanel === 'ai' ? 'flex w-full' : 'hidden lg:flex w-72 xl:w-80'} shrink-0 flex-col bg-white overflow-hidden`}>
                <div className="h-9 px-3.5 border-b border-[#E8E7ED] flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#8B7CF6]" />
                    AI Development Assistant
                  </span>
                  {undoBackup && (
                    <button
                      type="button"
                      onClick={handleUndoAi}
                      className="text-[11px] font-semibold text-[#5B4BC4] flex items-center gap-1 hover:underline"
                    >
                      <Undo2 className="w-3 h-3" /> Undo
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                  <div className="text-[11px] text-[#657087]">
                    Context: <strong className="text-[#182238]">{activeFile?.path || 'Project'}</strong>
                  </div>

                  {/* Quick Suggestions */}
                  <div className="flex flex-wrap gap-1.5">
                    {AI_QUICK_ACTIONS.map(act => (
                      <button
                        key={act.label}
                        type="button"
                        disabled={aiBusy}
                        onClick={() => handleRunAi(act.prompt)}
                        className="px-2.5 py-1 rounded-full bg-[#F8F7F4] hover:bg-[#F1EFFA] border border-[#E8E7ED] text-[11px] font-medium text-[#182238] transition"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>

                  {/* Assistant Reply / Diff Confirmation */}
                  {aiReply && (
                    <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#182238]">{aiReply.summary}</span>
                        <Badge tone="lavender">{aiReply.providerUsed}</Badge>
                      </div>
                      {aiReply.explanation && (
                        <pre className="whitespace-pre-wrap font-sans text-xs text-[#657087] leading-relaxed">
                          {aiReply.explanation}
                        </pre>
                      )}
                      {aiReply.changes.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[#E8E7ED]">
                          <div className="text-[11px] font-semibold text-[#182238]">
                            Files to update: {aiReply.changes.map(c => c.path).join(', ')}
                          </div>
                          <div className="flex gap-2">
                            <Button size="xs" variant="primary" onClick={handleApplyAiEdits} leftIcon={<Check className="w-3.5 h-3.5" />}>
                              Apply &amp; Preview
                            </Button>
                            <Button size="xs" variant="outline" onClick={() => setAiReply(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRunAi();
                  }}
                  className="p-3 border-t border-[#E8E7ED] space-y-2"
                >
                  <textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask AI to explain, fix, style, add features, or refactor..."
                    className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#8B7CF6] resize-none"
                  />
                  <Button type="submit" size="sm" loading={aiBusy} disabled={!aiPrompt.trim()} className="w-full" leftIcon={<Wand2 className="w-3.5 h-3.5" />}>
                    Send to AI Assistant
                  </Button>
                </form>
              </aside>
            )}
          </div>

          {/* BOTTOM PANEL: Terminal, Build Output, Logs, Errors, Test Results */}
          <div className="h-40 border-t border-[#E8E7ED] bg-white flex flex-col shrink-0">
            <div className="h-8 px-4 border-b border-[#E8E7ED] flex items-center justify-between">
              <div className="flex items-center gap-4 h-full">
                {[
                  { id: 'terminal', label: 'Terminal', icon: Terminal },
                  { id: 'build', label: 'Build Output', icon: FileCode },
                  { id: 'logs', label: 'Logs', icon: FileText },
                  { id: 'errors', label: `Errors (${previewErrors.length})`, icon: AlertCircle },
                  { id: 'tests', label: 'Test Results', icon: FlaskConical }
                ].map(t => {
                  const Icon = t.icon;
                  const active = bottomTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBottomTab(t.id as any)}
                      className={`h-full flex items-center gap-1.5 border-b-2 text-[11px] font-semibold transition ${
                        active ? 'border-[#8B7CF6] text-[#182238]' : 'border-transparent text-[#657087] hover:text-[#182238]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="xs" variant="outline" onClick={() => setWorkflowTestOpen(true)}>
                  Interactive Workflow Tester
                </Button>
                <Button size="xs" variant="secondary" loading={runningCmd} onClick={() => runSandbox('node --test tests/app.test.ts', 'tests')}>
                  Run Tests
                </Button>
              </div>
            </div>

            <div className="flex-1 p-3 overflow-y-auto font-mono-code text-[11px]">
              {bottomTab === 'terminal' && (
                <div className="flex flex-col h-full justify-between">
                  <pre className="whitespace-pre-wrap text-[#182238] flex-1 overflow-y-auto">{terminalLog}</pre>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runSandbox(terminalCmd, 'terminal');
                    }}
                    className="flex items-center gap-2 pt-1.5 border-t border-[#E8E7ED] mt-1"
                  >
                    <span className="text-[#8B7CF6] font-bold">$</span>
                    <input
                      type="text"
                      value={terminalCmd}
                      onChange={(e) => setTerminalCmd(e.target.value)}
                      className="flex-1 bg-transparent focus:outline-none text-xs"
                    />
                    <Button type="submit" size="xs" loading={runningCmd}>Run</Button>
                  </form>
                </div>
              )}

              {(bottomTab === 'logs' || bottomTab === 'build') && (
                <div className="space-y-1 text-[#657087]">
                  {buildLogs.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              )}

              {bottomTab === 'errors' && (
                <div className="space-y-2">
                  {previewErrors.length === 0 ? (
                    <div className="flex items-center gap-2 text-[#269B73] font-sans text-xs">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>No compilation or runtime errors reported.</span>
                    </div>
                  ) : (
                    previewErrors.map((err, i) => (
                      <div key={i} className="p-2 rounded-lg bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] flex items-center justify-between gap-2">
                        <span>[{err.time}] {err.file}: {err.message}</span>
                        <Button size="xs" variant="danger" onClick={() => handleRunAi(`Fix error: ${err.message}`)}>
                          Fix with AI
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {bottomTab === 'tests' && (
                <pre className="whitespace-pre-wrap text-[#182238]">
                  {testOutput || 'Click "Run Tests" above to execute project tests inside the sandbox.'}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New File Modal */}
      <Modal open={newFileModal} onClose={() => setNewFileModal(false)} title="Create New File">
        <form onSubmit={handleCreateFile} className="space-y-4">
          <Input
            label="Relative File Path"
            required
            placeholder="src/components/FeatureBanner.tsx"
            value={newFilePath}
            onChange={(e) => setNewFilePath(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNewFileModal(false)}>Cancel</Button>
            <Button type="submit">Create File</Button>
          </div>
        </form>
      </Modal>

      {/* Rename File Modal */}
      <Modal open={Boolean(renameFileTarget)} onClose={() => setRenameFileTarget(null)} title="Rename File">
        <form onSubmit={handleRenameFileSubmit} className="space-y-4">
          <Input label="New Path" required value={renameFileDest} onChange={(e) => setRenameFileDest(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRenameFileTarget(null)}>Cancel</Button>
            <Button type="submit">Rename</Button>
          </div>
        </form>
      </Modal>

      {/* Versions History Modal */}
      <Modal open={versionsOpen} onClose={() => setVersionsOpen(false)} title="Project Version History">
        <div className="space-y-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              await BuildexApi.createVersion(activeProject.id, 'Manual Snapshot');
              const res = await BuildexApi.listVersions(activeProject.id);
              setVersions(res.versions || []);
              notify('Saved version snapshot.', 'success');
            }}
          >
            + Save Current Snapshot
          </Button>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {versions.map(v => (
              <div key={v.id} className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-[#182238]">v{v.version_num} · {v.summary}</div>
                  <div className="text-[11px] text-[#657087]">{new Date(v.created_at).toLocaleString()}</div>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={async () => {
                    await BuildexApi.restoreVersion(activeProject.id, v.id);
                    await refreshFiles(activeProject.id);
                    setPreviewKey(k => k + 1);
                    setVersionsOpen(false);
                    notify(`Restored v${v.version_num}`, 'success');
                  }}
                >
                  Restore
                </Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Quality & Testing Engine Modal */}
      <Modal open={qualityOpen} onClose={() => setQualityOpen(false)} title="Quality & Testing Engine Report" maxWidth="max-w-2xl">
        {qualityReport && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#182238]">Overall Project Quality</span>
              <Badge tone={qualityReport.passed ? 'success' : 'warning'}>{qualityReport.score}/100</Badge>
            </div>
            <div className="space-y-2">
              {qualityReport.checks.map(chk => (
                <div key={chk.id} className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#182238]">{chk.label}</div>
                    <div className="text-[11px] text-[#657087]">{chk.detail}</div>
                  </div>
                  <Badge tone={chk.status === 'passed' ? 'success' : chk.status === 'warning' ? 'warning' : 'error'}>
                    {chk.status}
                  </Badge>
                </div>
              ))}
            </div>
            {Array.isArray(qualityReport.validationStages) && qualityReport.validationStages.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#E8E7ED]">
                <div className="text-xs font-bold text-[#182238]">7-Stage Routing &amp; 404 Validation</div>
                {qualityReport.validationStages.map(st => (
                  <div key={st.stage} className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-center justify-between gap-2 text-[11px]">
                    <div>
                      <strong>Stage {st.stage}: {st.name}</strong>
                      <div className="text-[#657087]">{st.detail}</div>
                    </div>
                    <Badge tone={st.status === 'passed' ? 'success' : st.status === 'recovered' ? 'warning' : 'error'}>
                      {st.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Interactive Workflow Testing Studio */}
      <WorkflowTestingModal
        open={workflowTestOpen}
        onClose={() => setWorkflowTestOpen(false)}
        project={activeProject}
        files={files}
        pages={parsedPages}
        previewUrl={previewUrl}
        onOpenPreviewPage={openPageInPreview}
        onPageStatusUpdate={(statuses) => setPageStatuses(prev => ({ ...prev, ...statuses }))}
      />

      {/* Export & Deploy Modal */}
      <ExportDeployModal
        open={exportOpen}
        projectId={activeProject.id}
        projectName={activeProject.name}
        initialTab={exportTab}
        autoStartZip={exportAutoZip}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
};
