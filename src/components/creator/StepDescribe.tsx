import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Sliders,
  Globe,
  Image as ImageIcon,
  Video,
  FileArchive,
  FolderGit2,
  FileCode,
  Upload,
  X,
  ChevronDown,
  ChevronUp,
  Search,
  AlertCircle
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input, Textarea } from '../ui/Input';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { SupabaseProjectService } from '../../services/supabaseProjects';
import type { InputSourceType, ReferenceMode, UploadedInputFile, WebsiteCategory } from '../../types/buildex';

export interface DescribeSubmitPayload {
  sourceType: InputSourceType;
  description: string;
  websiteName?: string;
  category?: WebsiteCategory;
  targetAudience?: string;
  purpose?: string;
  mainFeatures?: string[];
  designStyle?: string;
  technicalRequirements?: string;
  referenceUrl?: string;
  referenceMode?: ReferenceMode;
  githubUrl?: string;
  githubToken?: string;
  files: UploadedInputFile[];
}

interface StepDescribeProps {
  initialMode?: 'describe' | 'import' | 'analyze';
  initialProject?: { id?: string; name?: string; description?: string; category?: WebsiteCategory } | null;
  loading: boolean;
  error: string | null;
  onUnderstand: (payload: DescribeSubmitPayload) => void;
  onManualCustomize: (payload: DescribeSubmitPayload) => void;
  onAnalyzeReference: (payload: DescribeSubmitPayload) => void;
  onStartFresh?: () => void;
}

export const StepDescribe: React.FC<StepDescribeProps> = ({
  initialMode = 'describe',
  initialProject = null,
  loading,
  error,
  onUnderstand,
  onManualCustomize,
  onAnalyzeReference,
  onStartFresh
}) => {
  const [sourceType, setSourceType] = useState<InputSourceType>(
    initialMode === 'analyze' ? 'url' : initialMode === 'import' ? 'zip' : 'description'
  );
  // New website mode (initialProject === null) MUST always start completely empty!
  const [description, setDescription] = useState(initialProject?.id ? initialProject.description || '' : '');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>('recreate');
  const [githubUrl, setGithubUrl] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const { user } = useAuth();
  const [files, setFiles] = useState<UploadedInputFile[]>([]);

  const [showOptional, setShowOptional] = useState(false);
  const [websiteName, setWebsiteName] = useState(initialProject?.id ? initialProject.name || '' : '');
  const [category, setCategory] = useState<WebsiteCategory | ''>(initialProject?.id ? initialProject.category || '' : '');
  const [targetAudience, setTargetAudience] = useState('');
  const [purpose, setPurpose] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [designStyle, setDesignStyle] = useState('');
  const [techReq, setTechReq] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Sync strictly when switching between explicit edit project IDs (or clearing to null for New Website)
  const lastProjectIdRef = useRef<string | null>(initialProject?.id || null);
  React.useEffect(() => {
    const nextId = initialProject?.id || null;
    if (nextId === lastProjectIdRef.current) return;
    lastProjectIdRef.current = nextId;
    if (nextId && initialProject) {
      setDescription(initialProject.description || '');
      setWebsiteName(initialProject.name || '');
      setCategory(initialProject.category || '');
    } else {
      setDescription('');
      setWebsiteName('');
      setCategory('');
      setTargetAudience('');
      setPurpose('');
      setFeaturesText('');
      setDesignStyle('');
      setTechReq('');
      setReferenceUrl('');
      setGithubUrl('');
      setFiles([]);
    }
  }, [initialProject?.id]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const acceptMap: Record<InputSourceType, string> = {
    description: 'image/*,.zip,.tsx,.ts,.js,.html,.css',
    url: '',
    screenshot: 'image/png,image/jpeg,image/webp,image/gif',
    recording: 'video/mp4,video/webm,video/quicktime',
    zip: '.zip,application/zip,application/x-zip-compressed',
    code: '.ts,.tsx,.js,.jsx,.vue,.html,.css,.json,.sql,.py,.md',
    git: ''
  };

  const handleFilesAdded = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);
    const out: UploadedInputFile[] = [];

    for (const file of Array.from(fileList)) {
      if (file.size > 30 * 1024 * 1024) {
        setLocalError(`"${file.name}" exceeds the 30MB file size limit.`);
        continue;
      }
      if (/\.(tsx|ts|jsx|js|vue|html|css|json|sql|py|md)$/i.test(file.name)) {
        const textContent = await file.text();
        out.push({ name: file.name, mimeType: file.type || 'text/plain', size: file.size, textContent });
      } else {
        const dataBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        let uploadedPublicUrl: string | undefined;
        if (isSupabaseConfigured && user && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
          uploadedPublicUrl = (await SupabaseProjectService.uploadAsset(user.id, 'draft-uploads', file)) || undefined;
        }
        out.push({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          dataBase64,
          previewUrl: uploadedPublicUrl || (file.type.startsWith('image/') ? dataBase64 : undefined)
        });
      }
    }

    setFiles(prev => [...prev, ...out]);
  };

  const buildPayload = (): DescribeSubmitPayload | null => {
    setLocalError(null);
    if (sourceType === 'url' && !referenceUrl.trim()) {
      setLocalError('Please enter a valid reference website URL (e.g. https://example.com).');
      return null;
    }
    if (sourceType === 'git' && !githubUrl.includes('github.com/')) {
      setLocalError('Please enter an authorized GitHub repository URL (e.g. https://github.com/owner/repo).');
      return null;
    }
    if (['screenshot', 'recording', 'zip'].includes(sourceType) && files.length === 0 && !description.trim()) {
      setLocalError(`Please attach at least one ${sourceType} file or describe what you want to build.`);
      return null;
    }
    if (sourceType === 'description' && !description.trim() && files.length === 0 && !referenceUrl.trim()) {
      setLocalError('Please describe the website or application you want to create.');
      return null;
    }

    return {
      sourceType,
      description: description.trim() || `Website project for ${websiteName || referenceUrl || githubUrl || files[0]?.name || 'Custom Studio'}`,
      websiteName: websiteName.trim() || undefined,
      category: category || undefined,
      targetAudience: targetAudience.trim() || undefined,
      purpose: purpose.trim() || undefined,
      mainFeatures: featuresText
        .split(/[,\n]/)
        .map(s => s.trim())
        .filter(Boolean),
      designStyle: designStyle.trim() || undefined,
      technicalRequirements: techReq.trim() || undefined,
      referenceUrl: referenceUrl.trim() || undefined,
      referenceMode: sourceType === 'url' ? referenceMode : undefined,
      githubUrl: githubUrl.trim() || undefined,
      githubToken: githubToken.trim() || undefined,
      files
    };
  };

  const inputModes: Array<{ id: InputSourceType; label: string; icon: any }> = [
    { id: 'description', label: 'Describe Idea', icon: Sparkles },
    { id: 'url', label: 'Reference URL', icon: Globe },
    { id: 'screenshot', label: 'Screenshots', icon: ImageIcon },
    { id: 'recording', label: 'Recording', icon: Video },
    { id: 'zip', label: 'Project ZIP', icon: FileArchive },
    { id: 'code', label: 'Source Code', icon: FileCode },
    { id: 'git', label: 'GitHub Repo', icon: FolderGit2 }
  ];

  const isReferenceMode = sourceType === 'url' || sourceType === 'zip' || sourceType === 'git' || sourceType === 'screenshot' || sourceType === 'recording' || sourceType === 'code';

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div className="text-center space-y-2.5">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#182238] tracking-tight">
          What would you like to build today?
        </h1>
        <p className="text-xs sm:text-sm text-[#657087] max-w-2xl mx-auto">
          Tell Buildex what you want to create. You can describe your idea, upload references, or provide an existing project.
        </p>
      </div>

      <Card padding="lg" className="space-y-6">
        {/* Input Method Tabs */}
        <div className="flex flex-wrap gap-2 pb-4 border-b border-[#E8E7ED]">
          {inputModes.map(mode => {
            const Icon = mode.icon;
            const active = sourceType === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setSourceType(mode.id);
                  setLocalError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  active
                    ? 'bg-[#182238] text-white shadow-xs'
                    : 'bg-[#F8F7F4] text-[#657087] hover:bg-[#F1EFFA] hover:text-[#182238]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        {(localError || error) && (
          <div className="p-3.5 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{localError || error}</span>
          </div>
        )}

        {initialProject?.id && (
          <div className="p-3 rounded-xl bg-[#F1EFFA] border border-[#8B7CF6]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#182238]">
              Continuing existing project: <strong>{initialProject.name}</strong>
            </span>
            {onStartFresh && (
              <button
                type="button"
                onClick={onStartFresh}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E7ED] text-[11px] font-semibold text-[#5B4BC4] hover:border-[#8B7CF6]"
              >
                Start New Website Instead
              </button>
            )}
          </div>
        )}

        {/* Main Prompt Surface */}
        <Textarea
          label="What kind of website or application do you want to create?"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the website or application you want to create..."
        />

        {/* Source-Specific Inputs */}
        {sourceType === 'url' && (
          <div className="space-y-3">
            <Input
              label="Reference Website URL"
              type="url"
              leftIcon={<Globe className="w-4 h-4" />}
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              placeholder="https://example.com"
              hint="BUILDEX securely inspects accessible public markup, metadata, category signals, and layout without bypassing authentication or paywalls."
            />

            {/* Reference Mode Selector (Mode A vs Mode B) */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#182238]">Reference Website Mode</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReferenceMode('recreate')}
                  className={`p-3 rounded-xl border text-left transition ${
                    referenceMode === 'recreate'
                      ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]'
                      : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087] hover:border-[#8B7CF6]/50'
                  }`}
                >
                  <div className="text-xs font-bold">Mode A: Recreate Reference Design</div>
                  <div className="text-[10px] mt-0.5 leading-snug opacity-85">
                    Reproduce the overall visual structure, navigation, components, and equivalent functionality.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setReferenceMode('inspiration')}
                  className={`p-3 rounded-xl border text-left transition ${
                    referenceMode === 'inspiration'
                      ? 'bg-[#F1EFFA] border-[#8B7CF6] text-[#182238]'
                      : 'bg-[#F8F7F4] border-[#E8E7ED] text-[#657087] hover:border-[#8B7CF6]/50'
                  }`}
                >
                  <div className="text-xs font-bold">Mode B: Use as Design Inspiration</div>
                  <div className="text-[10px] mt-0.5 leading-snug opacity-85">
                    Retain the reference category and visual direction with original branding and layout polish.
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {sourceType === 'git' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Authorized GitHub Repository URL"
              type="url"
              leftIcon={<FolderGit2 className="w-4 h-4" />}
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
            />
            <Input
              label="GitHub Access Token (Optional for private repos)"
              type="password"
              value={githubToken}
              onChange={(e) => setGithubToken(e.target.value)}
              placeholder="ghp_... (used strictly for inspection)"
            />
          </div>
        )}

        {/* Reference Upload Zone (Always available for attaching screenshots/ZIP/code) */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={acceptMap[sourceType]}
            className="hidden"
            onChange={(e) => handleFilesAdded(e.target.files)}
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesAdded(e.dataTransfer.files);
            }}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
              isDragging
                ? 'border-[#8B7CF6] bg-[#F1EFFA]'
                : 'border-[#D6D3E3] bg-[#F8F7F4]/70 hover:border-[#8B7CF6] hover:bg-[#F1EFFA]/45'
            }`}
          >
            <Upload className="w-6 h-6 text-[#8B7CF6] mx-auto mb-2" />
            <p className="text-xs font-semibold text-[#182238]">
              Drop screenshots, screen recordings, ZIP archives, or source code files here
            </p>
            <p className="text-[11px] text-[#657087] mt-1">Click to browse files (up to 30MB each)</p>
          </div>

          {files.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED]"
                >
                  {f.previewUrl ? (
                    <img src={f.previewUrl} alt={f.name} className="w-10 h-10 rounded-lg object-cover border border-[#E8E7ED]" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#F1EFFA] text-[#8B7CF6] flex items-center justify-center shrink-0">
                      <FileCode className="w-4 h-4" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-[#182238] truncate">{f.name}</div>
                    <div className="text-[11px] text-[#657087]">{(f.size / 1024).toFixed(1)} KB</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-[#657087] hover:text-[#D85C67]"
                    aria-label={`Remove ${f.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Structured Details */}
        <div className="border-t border-[#E8E7ED] pt-4">
          <button
            type="button"
            onClick={() => setShowOptional(!showOptional)}
            className="flex items-center gap-2 text-xs font-semibold text-[#5B4BC4] hover:text-[#182238] transition"
          >
            {showOptional ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>Optional Details (Website Name, Category, Audience, Features, Design &amp; Tech)</span>
          </button>

          {showOptional && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <Input
                label="Website Name"
                placeholder="e.g. Atelier Sol"
                value={websiteName}
                onChange={(e) => setWebsiteName(e.target.value)}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#182238]">Website Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-[#F8F7F4] border border-[#E8E7ED] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#182238]"
                >
                  <option value="">Auto-detect from idea</option>
                  {(['Ecommerce', 'Portfolio', 'SaaS', 'Education', 'Business', 'Blog', 'Custom'] as WebsiteCategory[]).map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Target Audience"
                placeholder="e.g. Independent studios, shoppers, students"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
              />
              <Input
                label="Preferred Design Style"
                placeholder="e.g. Luxury editorial, warm minimal, glassmorphic"
                value={designStyle}
                onChange={(e) => setDesignStyle(e.target.value)}
              />
              <Input
                label="Purpose"
                placeholder="Primary goal of the site"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
              <Input
                label="Technical Requirements"
                placeholder="e.g. React + TypeScript + PostgreSQL + Auth"
                value={techReq}
                onChange={(e) => setTechReq(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Main Features (comma or newline separated)"
                  rows={2}
                  placeholder="Product filtering, Shopping bag, Contact inquiry form"
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {isReferenceMode && (
            <Button
              type="button"
              variant="copper"
              loading={loading}
              onClick={() => {
                const p = buildPayload();
                if (p) onAnalyzeReference(p);
              }}
              leftIcon={<Search className="w-4 h-4" />}
            >
              Analyze Reference First
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => {
              const p = buildPayload();
              if (p) onManualCustomize(p);
            }}
            leftIcon={<Sliders className="w-4 h-4" />}
          >
            Customize Manually
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            loading={loading}
            onClick={() => {
              const p = buildPayload();
              if (p) onUnderstand(p);
            }}
            leftIcon={<Sparkles className="w-4 h-4 text-[#A8C5F5]" />}
          >
            AI Understand My Idea
          </Button>
        </div>
      </Card>
    </div>
  );
};
