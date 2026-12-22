import React, { useEffect, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  FolderArchive,
  FileJson,
  FileCode2,
  FileText,
  Sparkles
} from 'lucide-react';
import { BuildexApi } from '../../services/api';
import { generateStructuredDesignSystemZip } from '../../services/designSystemZip';
import {
  buildStructuredDesignSystemFiles,
  listDesignSystemFileMeta
} from '../../../shared/design-system-export';
import { generateBuildexAiPrompt } from '../../../shared/prompt-generator';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import type { BuildexProjectConfig } from '../../types/buildex';

interface DesignSystemExportModalProps {
  open: boolean;
  projectId: string;
  projectName: string;
  config?: BuildexProjectConfig | null;
  initialTab?: 'zip' | 'prompt';
  onClose: () => void;
}

function triggerDownload(blobOrUrl: Blob | string, filename: string) {
  const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof blobOrUrl !== 'string') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const DesignSystemExportModal: React.FC<DesignSystemExportModalProps> = ({
  open,
  projectId,
  projectName,
  config = null,
  initialTab = 'zip',
  onClose
}) => {
  const { notify } = useToast();
  const [tab, setTab] = useState<'zip' | 'prompt'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<Array<{ filename: string; description: string; sizeBytes: number }>>([]);
  const [designSystemName, setDesignSystemName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [variant, setVariant] = useState(0);
  const [copied, setCopied] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [zipNote, setZipNote] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || !projectId) return;
    if (config) {
      const structured = buildStructuredDesignSystemFiles(config);
      setFiles(listDesignSystemFileMeta(structured));
      setDesignSystemName(config.customization.uiDesign.style);
      setPrompt(generateBuildexAiPrompt(config, { variant: 0 }));
      setVariant(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    BuildexApi.getDesignSystemManifest(projectId)
      .then((res) => {
        setFiles(res.files || []);
        setDesignSystemName(res.designSystem?.name || '');
        setPrompt(res.prompt || '');
        setVariant(0);
      })
      .catch((err: any) => notify(err.message || 'Could not load design system manifest.', 'error'))
      .finally(() => setLoading(false));
  }, [open, projectId, config]);

  const handleDownloadZip = async () => {
    setZipLoading(true);
    setZipProgress(15);
    setZipNote('Building Design System ZIP...');
    try {
      if (config) {
        const res = await generateStructuredDesignSystemZip(config, (pct, detail) => {
          setZipProgress(pct);
          setZipNote(detail);
        });
        triggerDownload(res.blobUrl, res.filename);
        setZipNote(`Downloaded ${res.filename} (${res.fileCount} files, ${res.jsonValidated} JSON validated).`);
        notify('BUILDEX-DESIGN-SYSTEM ZIP downloaded!', 'success');
        return;
      }
      const res = await BuildexApi.downloadDesignSystemZip(projectId, {
        onProgress: (pct, detail) => {
          setZipProgress(pct);
          setZipNote(detail);
        }
      });
      triggerDownload(res.blobUrl, res.filename);
      setZipNote(`Downloaded ${res.filename} (${res.fileCount} files).`);
      notify('Design System ZIP downloaded!', 'success');
    } catch (err: any) {
      notify(err.message || 'Export failed.', 'error');
      setZipNote('');
    } finally {
      setZipLoading(false);
    }
  };

  const handleRegenerate = async () => {
    const next = variant + 1;
    if (config) {
      setPrompt(generateBuildexAiPrompt(config, { variant: next }));
      setVariant(next);
      notify('AI prompt regenerated.', 'success');
      return;
    }
    try {
      const res = await BuildexApi.generateAiPrompt(projectId, { variant: next });
      setPrompt(res.prompt);
      setVariant(next);
      notify('AI prompt regenerated.', 'success');
    } catch (err: any) {
      notify(err.message || 'Failed to regenerate prompt.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${projectName} — Design System & AI Prompt`}
      subtitle={
        designSystemName
          ? `Active style: ${designSystemName} · Design-system files only (no full website source code).`
          : 'Export reusable design tokens, CSS, JSON specs, and a personalized AI prompt.'
      }
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        <div className="flex gap-2 border-b border-[#E8E7ED] pb-3">
          <button
            type="button"
            onClick={() => setTab('zip')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              tab === 'zip' ? 'bg-[#182238] text-white' : 'bg-[#F8F7F4] text-[#657087] hover:text-[#182238]'
            }`}
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>Design System ZIP ({files.length || 12})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('prompt')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              tab === 'prompt' ? 'bg-[#182238] text-white' : 'bg-[#F8F7F4] text-[#657087] hover:text-[#182238]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Prompt</span>
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#657087]">Loading design system package...</div>
        ) : tab === 'zip' ? (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-[#F1EFFA]/70 border border-[#8B7CF6]/25 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#182238]">
                Contains only reusable design tokens, JSON specs, CSS, and README.
              </span>
              <Badge tone="lavender">Design System Only</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
              {files.map((f) => {
                const Icon = f.filename.endsWith('.json')
                  ? FileJson
                  : f.filename.endsWith('.css')
                  ? FileCode2
                  : FileText;
                return (
                  <div key={f.filename} className="p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-start gap-2">
                    <Icon className="w-4 h-4 text-[#8B7CF6] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold font-mono-code text-[#182238] truncate">{f.filename}</div>
                      <div className="text-[10px] text-[#657087] leading-snug">{f.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {zipNote && (
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#269B73]">{zipNote}</div>
                <div className="h-1.5 rounded-full bg-[#F1EFFA] overflow-hidden">
                  <div className="h-full bg-[#269B73] transition-all" style={{ width: `${zipProgress}%` }} />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              <Button variant="accent" loading={zipLoading} onClick={handleDownloadZip} leftIcon={<Download className="w-4 h-4" />}>
                Download Design System ZIP
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <pre className="p-4 rounded-2xl bg-[#141C2E] text-slate-100 text-[11px] font-mono-code leading-relaxed max-h-[380px] overflow-auto whitespace-pre-wrap">
              {prompt}
            </pre>
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" variant="outline" onClick={handleRegenerate} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
                Regenerate Prompt
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const slug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'buildex';
                  triggerDownload(new Blob([prompt], { type: 'text/markdown;charset=utf-8' }), `${slug}-ai-prompt.md`);
                }}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Download Prompt
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  await navigator.clipboard?.writeText(prompt);
                  setCopied(true);
                  notify('AI prompt copied to clipboard.', 'success');
                  setTimeout(() => setCopied(false), 1800);
                }}
                leftIcon={copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? 'Copied!' : 'Copy Prompt'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
