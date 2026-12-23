import { getSupabaseClient } from '../lib/supabase';
import type {
  BuildexCustomization,
  BuildexProjectConfig,
  ConnectedOAuthAccount,
  InputSourceType,
  Project,
  ProjectFile,
  ProjectSpecification,
  QualityCheckResult,
  UploadedInputFile,
  User,
  WebsiteAnalysisReport,
  WebsiteCategory
} from '../types/buildex';

const API = '/api';

async function parseResponseBodyOnce<T = any>(
  res: Response
): Promise<{ data: T | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { data: null, rawText };
  }
}

function formatHttpErrorMessage(res: Response, data: any, rawText: string, fallbackPrefix: string): string {
  const fallback = `${fallbackPrefix} (${res.status})`;
  if (data && typeof data === 'object') {
    return data.error || data.message || fallback;
  }
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    if (res.status >= 502) {
      return `Unable to reach BUILDEX backend service (HTTP ${res.status}). Ensure the server is running and retry.`;
    }
    return fallback;
  }
  if (/^\s*</.test(trimmed)) {
    return res.status >= 502
      ? `Unable to reach BUILDEX backend service (HTTP ${res.status}). Ensure the server is running and retry.`
      : fallback;
  }
  return trimmed.slice(0, 280);
}

async function getActiveAuthToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const sb = getSupabaseClient();
  if (sb) {
    try {
      const { data } = await sb.auth.getSession();
      if (data.session?.access_token) {
        localStorage.setItem('buildex_token', data.session.access_token);
        return data.session.access_token;
      }
    } catch {
      // fall through
    }
  }
  return localStorage.getItem('buildex_token');
}

export async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = await getActiveAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {})
  };

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers
  });

  const { data, rawText } = await parseResponseBodyOnce<T>(res);

  if (!res.ok) {
    throw new Error(formatHttpErrorMessage(res, data, rawText, 'Request failed'));
  }

  if (data === null) {
    throw new Error(
      rawText
        ? 'Received non-JSON response from BUILDEX API.'
        : `Empty response returned from BUILDEX API (${res.status}).`
    );
  }

  return data;
}

export const BuildexApi = {
  health: () => requestJson<{ status: string; platform: string; tagline: string; architecture: string }>(`${API}/health`),

  // Auth & Accounts
  getAuthProviders: () =>
    requestJson<{ oauth: { google: boolean; facebook: boolean; github: boolean }; smtpConfigured: boolean }>(
      `${API}/auth/providers`
    ),
  register: (name: string, email: string, password: string, confirmPassword?: string) =>
    requestJson<{
      success: boolean;
      token: string;
      user: User;
      verificationEmailSent?: boolean;
      smtpConfigured?: boolean;
    }>(`${API}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({ name, email, password, confirmPassword })
    }),
  login: (email: string, password: string) =>
    requestJson<{ success: boolean; token: string; user: User }>(`${API}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  logout: () => requestJson<{ success: boolean }>(`${API}/auth/logout`, { method: 'POST' }),
  getMe: () => requestJson<{ user: User | null }>(`${API}/auth/me`),
  forgotPassword: (email: string) =>
    requestJson<{
      success: boolean;
      smtpConfigured: boolean;
      emailSent: boolean;
      expiresInSeconds: number;
      resendCooldownSeconds: number;
      message: string;
    }>(`${API}/auth/forgot-password`, {
      method: 'POST',
      body: JSON.stringify({ email })
    }),
  verifyOtp: (email: string, otp: string) =>
    requestJson<{ success: boolean; resetToken: string; message: string }>(`${API}/auth/verify-otp`, {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    }),
  resetPassword: (resetToken: string, password: string, confirmPassword?: string) =>
    requestJson<{ success: boolean; message: string }>(`${API}/auth/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ token: resetToken, resetToken, password, confirmPassword })
    }),
  getConnectedAccounts: () =>
    requestJson<{ accounts: ConnectedOAuthAccount[]; hasPassword: boolean }>(`${API}/auth/connected-accounts`),
  unlinkOAuth: (provider: 'google' | 'github') =>
    requestJson<{ success: boolean }>(`${API}/auth/oauth/${provider}`, { method: 'DELETE' }),
  requestVerification: () =>
    requestJson<{ success: boolean; smtpConfigured?: boolean; sent?: boolean; message: string }>(
      `${API}/auth/request-verification`,
      { method: 'POST' }
    ),
  verifyEmail: (token: string) =>
    requestJson<{ success: boolean; message: string }>(`${API}/auth/verify-email`, {
      method: 'POST',
      body: JSON.stringify({ token })
    }),
  updateProfile: (data: { name?: string; email?: string }) =>
    requestJson<{ success: boolean; user: User }>(`${API}/auth/profile`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ success: boolean }>(`${API}/auth/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    }),
  listSessions: () => requestJson<{ sessions: any[] }>(`${API}/auth/sessions`),
  revokeSession: (sessionId: string) =>
    requestJson<{ success: boolean }>(`${API}/auth/sessions/${sessionId}`, { method: 'DELETE' }),
  deleteAccount: (password?: string) =>
    requestJson<{ success: boolean }>(`${API}/auth/account`, {
      method: 'DELETE',
      body: JSON.stringify({ password: password || '' })
    }),
  getSettings: () =>
    requestJson<{
      defaultProvider: string;
      apiKeys: { gemini: boolean; openai: boolean; anthropic: boolean };
      preferences: { reducedMotion?: boolean; editorTheme?: 'light' | 'dark'; autoSave?: boolean };
      connectedAccounts: Record<string, any>;
    }>(`${API}/auth/settings`),
  saveSettings: (payload: {
    defaultProvider?: string;
    apiKeys?: Record<string, string>;
    preferences?: Record<string, any>;
    connectedAccounts?: Record<string, any>;
  }) =>
    requestJson<{ success: boolean; defaultProvider: string; apiKeys: any; preferences: any }>(`${API}/auth/settings`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Projects & Files
  listProjects: () => requestJson<{ projects: Project[] }>(`${API}/projects`),
  createProject: (payload: {
    name: string;
    description?: string;
    category?: WebsiteCategory;
    source_type?: InputSourceType;
    source_input?: string;
    config?: any;
  }) => requestJson<{ project: Project }>(`${API}/projects`, { method: 'POST', body: JSON.stringify(payload) }),
  getProject: (id: string) => requestJson<{ project: Project }>(`${API}/projects/${id}`),
  updateProject: (id: string, payload: Partial<Project>) =>
    requestJson<{ project: Project }>(`${API}/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  duplicateProject: (id: string) =>
    requestJson<{ project: Project }>(`${API}/projects/${id}/duplicate`, { method: 'POST' }),
  deleteProject: (id: string) => requestJson<{ success: boolean }>(`${API}/projects/${id}`, { method: 'DELETE' }),

  getFiles: (projectId: string) => requestJson<{ files: ProjectFile[] }>(`${API}/projects/${projectId}/files`),
  saveFile: (projectId: string, path: string, content: string, language?: string) =>
    requestJson<{ file: ProjectFile }>(`${API}/projects/${projectId}/files`, {
      method: 'POST',
      body: JSON.stringify({ path, content, language })
    }),
  renameFile: (projectId: string, oldPath: string, newPath: string) =>
    requestJson<{ file: ProjectFile }>(`${API}/projects/${projectId}/files/rename`, {
      method: 'PATCH',
      body: JSON.stringify({ oldPath, newPath })
    }),
  deleteFile: (projectId: string, path: string) =>
    requestJson<{ success: boolean }>(`${API}/projects/${projectId}/files`, {
      method: 'DELETE',
      body: JSON.stringify({ path })
    }),
  getAssets: (projectId: string) => requestJson<{ assets: any[] }>(`${API}/projects/${projectId}/assets`),

  // Versions
  listVersions: (projectId: string) => requestJson<{ versions: any[] }>(`${API}/projects/${projectId}/versions`),
  createVersion: (projectId: string, summary: string, diffSummary?: string) =>
    requestJson<{ version: any }>(`${API}/projects/${projectId}/versions`, {
      method: 'POST',
      body: JSON.stringify({ summary, diffSummary })
    }),
  restoreVersion: (projectId: string, versionId: string) =>
    requestJson<{ success: boolean; files: ProjectFile[] }>(`${API}/projects/${projectId}/versions/${versionId}/restore`, {
      method: 'POST'
    }),

  // Centralized AI Orchestrator & Website Creator
  getCapabilities: () => requestJson<{ capabilities: Array<{ id: string; name: string; role: string }> }>(`${API}/creator/capabilities`),
  understandIdea: (payload: {
    projectId?: string;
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
    referenceMode?: 'recreate' | 'inspiration';
    githubUrl?: string;
    files?: UploadedInputFile[];
  }) =>
    requestJson<{ project: Project; config: BuildexProjectConfig; usedExternalAi: boolean; providerUsed: string }>(
      `${API}/creator/understand`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  recommendForSpec: (specification: ProjectSpecification) =>
    requestJson<{ customization: BuildexCustomization; plan: any }>(`${API}/creator/recommend`, {
      method: 'POST',
      body: JSON.stringify({ specification })
    }),
  validateStack: (techStack: any, colours: any) =>
    requestJson<{ issues: any[]; contrast: any[] }>(`${API}/creator/validate-stack`, {
      method: 'POST',
      body: JSON.stringify({ techStack, colours })
    }),
  validateRequirements: (specification: any, customization: any, referenceAnalysis?: any, pagePlan?: any) =>
    requestJson<{ report: any }>(`${API}/creator/validate-requirements`, {
      method: 'POST',
      body: JSON.stringify({ specification, customization, referenceAnalysis, pagePlan })
    }),
  generatePagePlan: (payload: {
    specification: ProjectSpecification;
    referenceAnalysis?: WebsiteAnalysisReport;
    currentPlan?: any;
    preserveManualEdits?: boolean;
  }) =>
    requestJson<{ pagePlan: any }>(`${API}/creator/page-plan`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  saveCreatorConfig: (projectId: string, config: BuildexProjectConfig) =>
    requestJson<{ project: Project }>(`${API}/creator/save-config/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(config)
    }),
  generateWebsite: (projectId: string, config?: BuildexProjectConfig) =>
    requestJson<{ success: boolean; project: Project; runId: string; fileCount: number; quality: QualityCheckResult; architecture: any }>(
      `${API}/creator/generate/${projectId}`,
      { method: 'POST', body: JSON.stringify({ config }) }
    ),
  getPipelineStatus: (projectId: string) => requestJson<{ run: any }>(`${API}/creator/status/${projectId}`),

  // Reference Website Analysis & Recreation
  analyzeReference: (payload: {
    projectId?: string;
    sourceType: InputSourceType;
    url?: string;
    githubToken?: string;
    description?: string;
    referenceMode?: 'recreate' | 'inspiration';
    files?: UploadedInputFile[];
  }) =>
    requestJson<{ project: Project; report: WebsiteAnalysisReport }>(`${API}/creator/analyze-reference`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getAnalysisReport: (projectId: string) =>
    requestJson<{ report: WebsiteAnalysisReport }>(`${API}/creator/analysis/${projectId}`),
  recreateFromAnalysis: (projectId: string, referenceMode?: 'recreate' | 'inspiration') =>
    requestJson<{ project: Project; config: BuildexProjectConfig }>(`${API}/creator/recreate/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(referenceMode ? { referenceMode } : {})
    }),

  // Development Studio: AI Assist, Quality, Sandbox, Export
  aiAssist: (projectId: string, prompt: string, activeFilePath?: string, recentError?: string) =>
    requestJson<{ mode: 'answer' | 'edit'; summary: string; explanation?: string; changes: any[]; providerUsed: string }>(
      `${API}/projects/${projectId}/ai-assist`,
      { method: 'POST', body: JSON.stringify({ prompt, activeFilePath, recentError }) }
    ),
  runQualityCheck: (projectId: string) =>
    requestJson<{ result: QualityCheckResult }>(`${API}/studio/quality/run/${projectId}`, { method: 'POST' }),
  getLatestQuality: (projectId: string) =>
    requestJson<{ result: QualityCheckResult }>(`${API}/studio/quality/latest/${projectId}`),
  runSandbox: (projectId: string, command: string) =>
    requestJson<{ command: string; exitCode: number; stdout: string; stderr: string; durationMs: number }>(
      `${API}/studio/sandbox/run`,
      { method: 'POST', body: JSON.stringify({ projectId, command }) }
    ),
  generateAiPrompt: (projectId: string, opts?: { config?: BuildexProjectConfig; variant?: number }) =>
    requestJson<{ prompt: string; variant: number; generatedAt: string }>(
      `${API}/studio/design-system/prompt/${projectId}`,
      { method: 'POST', body: JSON.stringify(opts || {}) }
    ),
  getDesignSystemManifest: (projectId: string) =>
    requestJson<{
      projectId: string;
      projectName: string;
      folderName: string;
      designSystem: { id: string; name: string; tagline: string };
      files: Array<{ filename: string; description: string; sizeBytes: number }>;
      fileCount: number;
      prompt: string;
    }>(`${API}/studio/design-system/manifest/${projectId}`),
  downloadDesignSystemZip: async (
    projectId: string,
    opts?: {
      onProgress?: (pct: number, detail: string) => void;
    }
  ): Promise<{ blobUrl: string; filename: string; byteLength: number; fileCount: number }> => {
    const token = await getActiveAuthToken();
    const url = `${API}/studio/design-system/zip/${projectId}`;
    opts?.onProgress?.(20, 'Compiling reusable design tokens, CSS, and JSON specs...');

    const res = await fetch(url, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (!res.ok) {
      const { data, rawText } = await parseResponseBodyOnce<any>(res);
      throw new Error(formatHttpErrorMessage(res, data, rawText, 'Design System ZIP export failed'));
    }

    const disp = res.headers.get('Content-Disposition') || '';
    const fnMatch = disp.match(/filename="?([^"]+)"?/i);
    const filename = fnMatch ? fnMatch[1] : `project-${projectId}-design-system.zip`;
    const fileCount = Number(res.headers.get('X-Export-File-Count') || '12');
    const contentLength = Number(res.headers.get('Content-Length') || '0');

    opts?.onProgress?.(55, 'Packaging 12 reusable design-system files into ZIP...');

    let blob: Blob;
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          if (contentLength > 0) {
            const pct = Math.min(96, 55 + Math.round((received / contentLength) * 41));
            opts?.onProgress?.(pct, `Downloading ZIP (${Math.round(received / 1024)} KB)...`);
          }
        }
      }
      blob = new Blob(chunks, { type: 'application/zip' });
    } else {
      blob = await res.blob();
    }

    opts?.onProgress?.(100, 'Design System ZIP ready.');
    const blobUrl = URL.createObjectURL(blob);
    return { blobUrl, filename, byteLength: blob.size, fileCount };
  },
  getExportHistory: (projectId: string) => requestJson<{ exports: any[] }>(`${API}/studio/export/history/${projectId}`)
};
