import React, { useEffect, useState } from 'react';
import {
  Download,
  FolderGit2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  ShieldCheck,
  Terminal,
  BookOpen,
  PackageCheck,
  FileCode2,
  Database,
  Palette,
  Settings2,
  FolderTree,
  Copy,
  Check,
  Globe,
  RefreshCw,
  Rocket
} from 'lucide-react';
import { BuildexApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';

export type ExportModalTab = 'export' | 'vscode' | 'deploy' | 'github';

interface ExportDeployModalProps {
  open: boolean;
  projectId: string;
  projectName: string;
  initialTab?: ExportModalTab;
  autoStartZip?: boolean;
  onClose: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  frontend: <FileCode2 className="w-3.5 h-3.5 text-[#5B4BC4]" />,
  backend: <Settings2 className="w-3.5 h-3.5 text-[#2F5DA8]" />,
  database: <Database className="w-3.5 h-3.5 text-[#269B73]" />,
  design: <Palette className="w-3.5 h-3.5 text-[#B78A68]" />,
  assets: <PackageCheck className="w-3.5 h-3.5 text-[#8B7CF6]" />,
  config: <FolderTree className="w-3.5 h-3.5 text-[#657087]" />,
  docs: <BookOpen className="w-3.5 h-3.5 text-[#182238]" />
};

function triggerBrowserSave(blobUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const ExportDeployModal: React.FC<ExportDeployModalProps> = ({
  open,
  projectId,
  projectName,
  initialTab = 'export',
  autoStartZip = false,
  onClose
}) => {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<ExportModalTab>(initialTab);
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [validation, setValidation] = useState<any | null>(null);
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [activeDocPath, setActiveDocPath] = useState<string>('README.md');
  const [exportsList, setExportsList] = useState<any[]>([]);

  // Real ZIP preparation & download progress
  const [exportPhase, setExportPhase] = useState<'idle' | 'preparing' | 'ready' | 'error'>('idle');
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatusText, setExportStatusText] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [allowExportWithWarnings, setAllowExportWithWarnings] = useState(false);
  const [readyArchive, setReadyArchive] = useState<{ blobUrl: string; filename: string; byteLength: number; fileCount: number } | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // GitHub Push
  const [repoName, setRepoName] = useState('');
  const [branch, setBranch] = useState('main');
  const [ghToken, setGhToken] = useState('');
  const [pushing, setPushing] = useState(false);
  const [pushResult, setPushResult] = useState<{ url: string; uploadedCount: number } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    return () => {
      if (readyArchive?.blobUrl) URL.revokeObjectURL(readyArchive.blobUrl);
    };
  }, [readyArchive?.blobUrl]);

  const startZipExport = async (forceOverride = false) => {
    if (!projectId) return;
    setExportPhase('preparing');
    setExportProgress(10);
    setExportStatusText('Checking project structure, dependencies, and build readiness...');
    setExportError(null);

    try {
      const result = await BuildexApi.downloadProjectZip(projectId, {
        force: forceOverride || allowExportWithWarnings,
        onProgress: (pct, detail) => {
          setExportProgress(pct);
          setExportStatusText(detail);
        }
      });

      if (readyArchive?.blobUrl) URL.revokeObjectURL(readyArchive.blobUrl);
      setReadyArchive(result);
      setExportPhase('ready');
      setExportProgress(100);
      triggerBrowserSave(result.blobUrl, result.filename);
      notify(`Downloaded ${result.filename} (${result.fileCount} files).`, 'success');

      BuildexApi.getExportHistory(projectId)
        .then(res => setExportsList(res.exports || []))
        .catch(() => {});
    } catch (err: any) {
      if (err.validation) setValidation(err.validation);
      setExportPhase('error');
      setExportProgress(0);
      setExportError(err.message || 'Export validation failed');
      notify(err.message || 'Export validation failed', 'error');
    }
  };

  const refreshManifest = async (triggerZip = false) => {
    if (!projectId) return;
    setLoadingManifest(true);
    setExportError(null);
    try {
      const res = await BuildexApi.getExportManifest(projectId);
      setValidation(res.validation);
      setDocs(res.documentation || {});
      if (res.documentation?.['README.md']) setActiveDocPath('README.md');
      if (triggerZip && res.validation?.ready) {
        await startZipExport(false);
      } else if (triggerZip && !res.validation?.ready) {
        setExportPhase('error');
        const firstFail = res.validation?.checks?.find((c: any) => c.status === 'failed')?.detail;
        setExportError(firstFail || 'Validation checks reported errors before packaging.');
      }
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setLoadingManifest(false);
    }
  };

  useEffect(() => {
    if (!open || !projectId) return;
    setPushResult(null);
    setExportPhase('idle');
    setExportProgress(0);
    setExportStatusText('');
    setExportError(null);
    setAllowExportWithWarnings(false);
    setReadyArchive(null);

    refreshManifest(autoStartZip);

    BuildexApi.getExportHistory(projectId)
      .then(res => setExportsList(res.exports || []))
      .catch(() => {});
  }, [open, projectId, autoStartZip]);

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // ignore
    }
  };

  const handlePushGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setPushing(true);
    setPushResult(null);
    try {
      const res = await BuildexApi.pushGitHub(projectId, {
        repoFullName: repoName.trim(),
        branch: branch.trim() || 'main',
        token: ghToken.trim()
      });
      setPushResult({ url: res.url, uploadedCount: res.uploadedCount });
      setGhToken('');
      notify(`Pushed ${res.uploadedCount} files to ${res.repository}.`, 'success');
      const hist = await BuildexApi.getExportHistory(projectId);
      setExportsList(hist.exports || []);
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setPushing(false);
    }
  };

  const folderName = validation?.folderName || projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'buildex-project';
  const scripts = validation?.scripts || {};
  const hasDb = validation?.contents?.some((c: any) => c.id === 'database' && c.present);
  const hasPython = validation?.stackSummary?.toLowerCase().includes('python');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Export Project — ${projectName}`}
      subtitle="Validate source completeness, package an independent VS Code workspace ZIP, or deploy externally."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Top Metadata & Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E8E7ED]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#182238]">Project Name: {projectName}</span>
            {validation?.stackSummary && <Badge tone="lavender">{validation.stackSummary}</Badge>}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'export', label: 'Export as ZIP', icon: Download },
              { id: 'vscode', label: 'VS Code Instructions', icon: Terminal },
              { id: 'deploy', label: 'Deployment Guide', icon: Rocket },
              { id: 'github', label: 'Connect GitHub', icon: FolderGit2 }
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as ExportModalTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    active ? 'bg-[#182238] text-white' : 'bg-[#F8F7F4] text-[#657087] hover:bg-[#F1EFFA] hover:text-[#182238]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: EXPORT AS ZIP & VALIDATION */}
        {activeTab === 'export' && (
          <div className="space-y-4">
            {/* Export Success Ready Banner (Section 11) */}
            {exportPhase === 'ready' && readyArchive && (
              <div className="p-5 rounded-2xl bg-[#EBF8F3] border border-[#BEEAD8] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#269B73] text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#142921]">Your project is ready!</h3>
                      <p className="text-xs text-[#1D7F5D] mt-0.5">
                        Your complete source code is ready to open in Visual Studio Code.
                      </p>
                      <p className="text-[11px] text-[#51665E] mt-1 font-mono-code">
                        {readyArchive.filename} · {readyArchive.fileCount} files · {Math.max(1, Math.round(readyArchive.byteLength / 1024))} KB
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => triggerBrowserSave(readyArchive.blobUrl, readyArchive.filename)}
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                    >
                      Download ZIP
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveTab('vscode')}
                      leftIcon={<Terminal className="w-3.5 h-3.5" />}
                    >
                      View VS Code Instructions
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Real Progress Bar */}
            {(exportPhase === 'preparing' || (exportPhase === 'ready' && exportProgress > 0)) && (
              <div className="p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#182238]">{exportStatusText || 'Packaging ZIP archive...'}</span>
                  <span className="text-[#5B4BC4]">{exportProgress}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#E8E7ED] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      exportPhase === 'ready' ? 'bg-[#269B73]' : 'bg-[#8B7CF6]'
                    }`}
                    style={{ width: `${Math.max(5, exportProgress)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Export Error / Failed Validation Banner */}
            {exportPhase === 'error' && exportError && (
              <div className="p-4 rounded-2xl bg-[#FCEEEF] border border-[#F7C6CB] space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-[#9B2934]">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Export Validation Reported Errors</div>
                    <p className="mt-0.5">{exportError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#7D1F28] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowExportWithWarnings}
                      onChange={(e) => setAllowExportWithWarnings(e.target.checked)}
                    />
                    <span>I understand the warnings and want to export the ZIP anyway</span>
                  </label>
                  <Button
                    size="xs"
                    variant="copper"
                    disabled={!allowExportWithWarnings}
                    onClick={() => startZipExport(true)}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    Export Anyway (With Warnings)
                  </Button>
                </div>
              </div>
            )}

            {/* Export Contents Checklist (Section 11) */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E7ED] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#182238]">Export Contents</span>
                <span className="text-[11px] text-[#657087]">Zero Buildex dependencies · Ready for VS Code</span>
              </div>
              {loadingManifest && !validation ? (
                <p className="text-xs text-[#657087]">Scanning generated project tree...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {(validation?.contents || []).map((cat: any) => (
                    <div
                      key={cat.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                        cat.present ? 'bg-[#F8F7F4] border-[#E8E7ED]' : 'bg-[#F8F7F4]/50 border-dashed border-[#E8E7ED] opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {CATEGORY_ICONS[cat.id] || <FileCode2 className="w-3.5 h-3.5" />}
                        <span className="font-semibold text-[#182238] truncate">{cat.label}</span>
                      </div>
                      <Badge tone={cat.present ? 'success' : 'neutral'}>
                        {cat.present ? `${cat.fileCount} files` : 'n/a'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Detailed Export Validation Checks (Section 10) */}
            <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#182238] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#8B7CF6]" />
                  <span>Export Validation &amp; Build Verification</span>
                </span>
                <div className="flex items-center gap-2">
                  {validation && (
                    <Badge tone={validation.ready ? 'success' : 'error'}>
                      {validation.ready ? `Ready (${validation.score}/100)` : `Issues Found (${validation.score}/100)`}
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => refreshManifest(false)}
                    disabled={loadingManifest}
                    className="p-1.5 rounded-lg bg-white border border-[#E8E7ED] text-[#657087] hover:text-[#182238] transition"
                    title="Re-run export validation"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingManifest ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {loadingManifest ? (
                <p className="text-xs text-[#657087]">Validating project structure, imports, scripts, migrations, and build compilation...</p>
              ) : validation ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {validation.checks.map((chk: any, idx: number) => (
                    <div key={idx} className="flex items-start justify-between gap-3 text-xs bg-white p-2.5 rounded-xl border border-[#E8E7ED]">
                      <div className="flex items-start gap-2">
                        {chk.status === 'passed' && <CheckCircle2 className="w-3.5 h-3.5 text-[#269B73] shrink-0 mt-0.5" />}
                        {chk.status === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-[#D89A42] shrink-0 mt-0.5" />}
                        {chk.status === 'failed' && <XCircle className="w-3.5 h-3.5 text-[#D85C67] shrink-0 mt-0.5" />}
                        <div>
                          <div className="font-semibold text-[#182238]">{chk.name}</div>
                          <div className="text-[11px] text-[#657087]">{chk.detail}</div>
                        </div>
                      </div>
                      <Badge tone={chk.status === 'passed' ? 'success' : chk.status === 'warning' ? 'warning' : 'error'}>
                        {chk.status}
                      </Badge>
                    </div>
                  ))}
                  {validation.envVariablesRequired?.length > 0 && (
                    <div className="text-[11px] text-[#657087] pt-1">
                      Required <code>.env.example</code> variables: {validation.envVariablesRequired.join(', ')}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-[#657087]">
                Package folder: <code>{folderName}/</code> · Excludes <code>.env</code>, <code>node_modules</code> &amp; build caches.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setActiveTab('vscode')} leftIcon={<Terminal className="w-3.5 h-3.5" />}>
                  View VS Code Instructions
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  loading={exportPhase === 'preparing'}
                  onClick={() => startZipExport(allowExportWithWarnings)}
                  leftIcon={<Download className="w-4 h-4" />}
                >
                  {readyArchive ? 'Download ZIP Again' : 'Download Complete Project ZIP'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: VISUAL STUDIO CODE SETUP GUIDE (Section 6) */}
        {activeTab === 'vscode' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F1EFFA]/65 border border-[#DDD7FA] flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#182238]">Run &amp; Edit Independently in Visual Studio Code</h4>
                <p className="text-xs text-[#657087] mt-0.5">
                  This exported application has zero Buildex runtime dependencies. Open it directly in VS Code to develop, debug, and deploy anywhere.
                </p>
              </div>
              <Button
                size="xs"
                variant="primary"
                onClick={() => {
                  if (readyArchive) triggerBrowserSave(readyArchive.blobUrl, readyArchive.filename);
                  else startZipExport(false);
                }}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Download ZIP
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {[
                {
                  step: '1. Extract & Open in VS Code',
                  desc: `Unzip ${folderName}-buildex.zip, then open VS Code -> File -> Open Folder -> select "${folderName}".`,
                  cmd: `code ${folderName}`
                },
                {
                  step: '2. Open Integrated Terminal & Install',
                  desc: 'Press Ctrl + ` in VS Code and install project packages cleanly.',
                  cmd: hasPython ? 'npm install && pip install -r backend/requirements.txt' : 'npm install'
                },
                {
                  step: '3. Configure Environment Variables',
                  desc: 'Copy .env.example to .env and enter your own secrets locally (.env is git-ignored).',
                  cmd: 'cp .env.example .env'
                },
                ...(hasDb
                  ? [
                      {
                        step: '4. Initialize Database & Seed',
                        desc: 'Create database tables, indexes, and sample catalog records.',
                        cmd: scripts['db:setup'] ? 'npm run db:setup' : 'node database/setup.mjs'
                      }
                    ]
                  : []),
                {
                  step: `${hasDb ? '5' : '4'}. Start Local Development Server`,
                  desc: 'Launches live hot-reloading frontend (and local API server if configured).',
                  cmd: 'npm run dev'
                },
                {
                  step: `${hasDb ? '6' : '5'}. Verify Build & Production Run`,
                  desc: 'Run tests and compile the standalone production bundle.',
                  cmd: scripts.start ? 'npm test && npm run build && npm start' : 'npm test && npm run build'
                }
              ].map(item => (
                <div key={item.step} className="p-3.5 rounded-2xl bg-white border border-[#E8E7ED] space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-[#182238]">{item.step}</div>
                    <p className="text-[11px] text-[#657087] mt-0.5">{item.desc}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#182238] text-white font-mono-code text-[11px]">
                    <span className="truncate">{item.cmd}</span>
                    <button
                      type="button"
                      onClick={() => copyCommand(item.cmd)}
                      className="text-[#A8C5F5] hover:text-white shrink-0"
                      title="Copy command"
                    >
                      {copiedCmd === item.cmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {Object.keys(docs).length > 0 && (
              <div className="rounded-2xl border border-[#E8E7ED] overflow-hidden bg-white">
                <div className="px-3 py-2 bg-[#F8F7F4] border-b border-[#E8E7ED] flex flex-wrap items-center gap-1.5">
                  {Object.keys(docs).map(docPath => (
                    <button
                      key={docPath}
                      type="button"
                      onClick={() => setActiveDocPath(docPath)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        activeDocPath === docPath ? 'bg-[#182238] text-white' : 'text-[#657087] hover:bg-white'
                      }`}
                    >
                      {docPath}
                    </button>
                  ))}
                </div>
                <pre className="p-3.5 text-[11px] font-mono-code text-[#182238] whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed">
                  {docs[activeDocPath] || 'Select a generated guide above to preview.'}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: OPEN DEPLOYMENT GUIDE (Section 9) */}
        {activeTab === 'deploy' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[#FFF7E8] border border-[#F5DAA6] text-[#8E5B13] text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Downloading or validating your ZIP prepares source configs (<code>vercel.json</code>, <code>netlify.toml</code>,{' '}
                <code>render.yaml</code>, <code>Dockerfile</code>), but does <strong>not</strong> deploy the site until you deploy through a provider.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                {
                  title: 'Vercel (Frontend / Next.js)',
                  build: 'npm run build',
                  output: validation?.stackSummary?.includes('Next.js') ? '.next' : 'dist',
                  notes: 'Push to GitHub and import into Vercel. Preconfigured vercel.json is included.'
                },
                {
                  title: 'Netlify (Static / SPA)',
                  build: 'npm run build',
                  output: 'dist',
                  notes: 'Includes netlify.toml with SPA history fallback rules and environment variable setup.'
                },
                {
                  title: 'Render (Full-Stack Web Service)',
                  build: hasPython ? 'pip install -r backend/requirements.txt && npm install && npm run build' : 'npm install && npm run build',
                  output: scripts.start ? 'Start: npm start' : 'Start: npm run preview',
                  notes: 'render.yaml included in root. Configure DATABASE_URL and JWT_SECRET in Render Env Vars.'
                },
                {
                  title: 'Railway & Docker',
                  build: `docker build -t ${folderName} .`,
                  output: `docker run -p 4000:4000 --env-file .env ${folderName}`,
                  notes: 'Connect Git repo in Railway or deploy anywhere supporting Node 22 / Docker Compose.'
                }
              ].map(card => (
                <div key={card.title} className="p-4 rounded-2xl bg-white border border-[#E8E7ED] space-y-2">
                  <div className="flex items-center gap-2 font-bold text-[#182238]">
                    <Globe className="w-4 h-4 text-[#8B7CF6]" />
                    <span>{card.title}</span>
                  </div>
                  <p className="text-[11px] text-[#657087]">{card.notes}</p>
                  <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E8E7ED] text-[11px] font-mono-code text-[#182238] space-y-0.5">
                    <div>Build: {card.build}</div>
                    <div>Target: {card.output}</div>
                  </div>
                </div>
              ))}
            </div>

            {docs['docs/DEPLOYMENT.md'] && (
              <div className="rounded-2xl border border-[#E8E7ED] bg-white overflow-hidden">
                <div className="px-3.5 py-2 bg-[#F8F7F4] border-b border-[#E8E7ED] text-xs font-bold text-[#182238]">
                  Generated docs/DEPLOYMENT.md (Included in ZIP)
                </div>
                <pre className="p-3.5 text-[11px] font-mono-code text-[#182238] whitespace-pre-wrap max-h-52 overflow-y-auto leading-relaxed">
                  {docs['docs/DEPLOYMENT.md']}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CONNECT GITHUB */}
        {activeTab === 'github' && (
          <div className="space-y-4">
            <form onSubmit={handlePushGitHub} className="p-4 rounded-2xl bg-white border border-[#E8E7ED] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#182238]">
                <FolderGit2 className="w-4 h-4 text-[#8B7CF6]" />
                <span>Push to Authorized GitHub Repository</span>
              </div>
              <p className="text-[11px] text-[#657087]">
                Synchronizes validated project files directly to your authorized GitHub repository. Your one-time PAT is never saved or exported.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Repository (owner/repo)"
                  required
                  placeholder="your-org/my-site"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                />
                <Input
                  label="Branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                />
                <Input
                  label="GitHub PAT (one-time)"
                  type="password"
                  required
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="ghp_..."
                />
              </div>

              {pushResult && (
                <div className="p-3 rounded-xl bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] text-xs flex items-center justify-between gap-2">
                  <span>Uploaded {pushResult.uploadedCount} files cleanly.</span>
                  <a href={pushResult.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline inline-flex items-center gap-1">
                    View on GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={pushing} disabled={validation ? !validation.ready : false}>
                  Push Validated Project to GitHub
                </Button>
              </div>
            </form>

            {exportsList.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#182238]">Recent Export History</div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {exportsList.map(exp => (
                    <div key={exp.id} className="text-[11px] text-[#657087] flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#F8F7F4]">
                      <span>{exp.export_type.toUpperCase()} → {exp.target}</span>
                      <span>{new Date(exp.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
