import React, { useEffect, useState } from 'react';
import {
  Settings,
  User as UserIcon,
  Key,
  Shield,
  Sliders,
  LogOut,
  Trash2,
  Link2,
  Laptop,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMotion } from '../context/MotionContext';
import { useToast } from '../context/ToastContext';
import { BuildexApi } from '../services/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { PageTransition } from '../components/ui/MotionPrimitives';
import type { AppRoute } from '../components/layout/AppShell';

export const SettingsPage: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  const { user, refreshUser, logout } = useAuth();
  const { reducedMotion, setReducedMotion } = useMotion();
  const { notify } = useToast();

  // Profile
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');

  // Sessions & OAuth Providers
  const [sessions, setSessions] = useState<any[]>([]);
  const [providers, setProviders] = useState<{ oauth: { google: boolean; facebook: boolean; github: boolean }; smtpConfigured: boolean }>({
    oauth: { google: false, facebook: false, github: false },
    smtpConfigured: false
  });

  // AI Provider Keys
  const [defaultProvider, setDefaultProvider] = useState('auto');
  const [geminiKey, setGeminiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [savedKeys, setSavedKeys] = useState({ gemini: false, openai: false, anthropic: false });

  // Account delete
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfileEmail(user?.email || '');
  }, [user]);

  useEffect(() => {
    BuildexApi.getAuthProviders().then(setProviders).catch(() => {});
    BuildexApi.getSettings()
      .then(res => {
        setDefaultProvider(res.defaultProvider || 'auto');
        setSavedKeys(res.apiKeys);
      })
      .catch(() => {});
    if (user) {
      BuildexApi.listSessions()
        .then(res => setSessions(res.sessions || []))
        .catch(() => {});
    } else {
      setSessions([]);
    }
  }, [user?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await BuildexApi.updateProfile({ name: profileName, email: profileEmail });
      await refreshUser();
      notify('Profile updated.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await BuildexApi.changePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      notify('Password updated.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAiSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await BuildexApi.saveSettings({
        defaultProvider,
        apiKeys: {
          ...(geminiKey.trim() ? { gemini: geminiKey.trim() } : {}),
          ...(openaiKey.trim() ? { openai: openaiKey.trim() } : {}),
          ...(anthropicKey.trim() ? { anthropic: anthropicKey.trim() } : {})
        },
        preferences: { reducedMotion }
      });
      setSavedKeys(res.apiKeys);
      setGeminiKey('');
      setOpenaiKey('');
      setAnthropicKey('');
      notify('AI provider settings saved.', 'success');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await BuildexApi.deleteAccount(deletePw);
      setDeleteOpen(false);
      await logout();
      notify('Account and projects permanently deleted.', 'info');
      onNavigate('home');
    } catch (err: any) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="p-5 sm:p-8 lg:p-10 max-w-4xl mx-auto w-full space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#182238] flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#8B7CF6]" />
          <span>Settings &amp; Account</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#657087] mt-1">
          Manage your BUILDEX profile, connected providers, security sessions, AI models, and accessibility preferences.
        </p>
      </div>

      {/* Account Profile */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#182238] flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-[#8B7CF6]" />
            <span>Account Profile</span>
          </h2>
          {user ? (
            <div className="flex items-center gap-2">
              <Badge tone={user.email_verified ? 'success' : 'warning'}>
                {user.email_verified ? 'Verified' : 'Unverified Email'}
              </Badge>
              <Button variant="outline" size="xs" onClick={logout} leftIcon={<LogOut className="w-3.5 h-3.5" />}>
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button size="xs" onClick={() => onNavigate('login')}>Sign In</Button>
              <Button size="xs" variant="secondary" onClick={() => onNavigate('signup')}>Create Account</Button>
            </div>
          )}
        </div>

        {user ? (
          <div className="space-y-5">
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Display Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
              <Input label="Email Address" type="email" value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} required />
              <div className="sm:col-span-2 flex items-center justify-between">
                {!user.email_verified && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await BuildexApi.requestVerification();
                      notify(res.message, 'info');
                    }}
                    className="text-xs font-semibold text-[#5B4BC4] hover:underline"
                  >
                    Request verification email
                  </button>
                )}
                <Button type="submit" size="sm" loading={saving} className="ml-auto">
                  Save Profile
                </Button>
              </div>
            </form>

            {/* Change Password */}
            <form onSubmit={handlePasswordChange} className="pt-4 border-t border-[#E8E7ED] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <Input label="Current Password" type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} required />
              <Input label="New Password (8+ chars)" type="password" minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
              <Button type="submit" variant="secondary" loading={saving}>Update Password</Button>
            </form>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E8E7ED] text-xs text-[#657087]">
            You are currently using the local workspace. Sign in or create an account to isolate projects per user and manage sessions.
          </div>
        )}
      </Card>

      {/* Connected Accounts & Auth Providers */}
      <Card className="space-y-4">
        <h2 className="text-sm font-bold text-[#182238] flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#8B7CF6]" />
          <span>Connected Accounts &amp; Identity Providers</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { name: 'Google OAuth', configured: providers.oauth.google, envHint: 'GOOGLE_CLIENT_ID / SECRET' },
            { name: 'GitHub OAuth', configured: providers.oauth.github, envHint: 'GITHUB_CLIENT_ID / SECRET' },
            { name: 'Facebook Login', configured: providers.oauth.facebook, envHint: 'FACEBOOK_APP_ID / SECRET' }
          ].map(p => (
            <div key={p.name} className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#182238]">{p.name}</span>
                <Badge tone={p.configured ? 'success' : 'neutral'}>
                  {p.configured ? 'Configured' : 'Not Configured'}
                </Badge>
              </div>
              <p className="text-[11px] text-[#657087]">
                {p.configured ? 'Ready for OAuth connection.' : `Set ${p.envHint} in server .env to enable.`}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* AI Orchestrator Model & API Keys */}
      <Card>
        <form onSubmit={handleSaveAiSettings} className="space-y-5">
          <div>
            <h2 className="text-sm font-bold text-[#182238] flex items-center gap-2">
              <Key className="w-4 h-4 text-[#8B7CF6]" />
              <span>AI Orchestrator &amp; Model Providers</span>
            </h2>
            <p className="text-xs text-[#657087] mt-1">
              BUILDEX works out of the box locally and upgrades automatically when you supply a Gemini, OpenAI, or Anthropic API key. Keys remain strictly server-side.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { id: 'auto', label: 'Auto' },
              { id: 'gemini', label: 'Gemini' },
              { id: 'openai', label: 'OpenAI' },
              { id: 'anthropic', label: 'Anthropic' },
              { id: 'local', label: 'Local Only' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDefaultProvider(opt.id)}
                className={`p-3 rounded-xl border text-xs font-semibold transition text-center ${
                  defaultProvider === opt.id
                    ? 'bg-[#182238] text-white border-[#182238]'
                    : 'bg-[#F8F7F4] text-[#657087] border-[#E8E7ED] hover:text-[#182238]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Google Gemini Key"
              type="password"
              placeholder={savedKeys.gemini ? 'Stored (enter to replace)' : 'AIza...'}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
            />
            <Input
              label="OpenAI API Key"
              type="password"
              placeholder={savedKeys.openai ? 'Stored (enter to replace)' : 'sk-...'}
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
            />
            <Input
              label="Anthropic API Key"
              type="password"
              placeholder={savedKeys.anthropic ? 'Stored (enter to replace)' : 'sk-ant-...'}
              value={anthropicKey}
              onChange={(e) => setAnthropicKey(e.target.value)}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
              Save AI Settings
            </Button>
          </div>
        </form>
      </Card>

      {/* Active Sessions */}
      {user && (
        <Card className="space-y-4">
          <h2 className="text-sm font-bold text-[#182238] flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#8B7CF6]" />
            <span>Active Sessions ({sessions.length})</span>
          </h2>
          <div className="space-y-2">
            {sessions.map(s => (
              <div key={s.id} className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E8E7ED] flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#182238] truncate">
                    {s.user_agent || 'Browser Session'} {s.isCurrent && <Badge tone="success" className="ml-1.5">Current</Badge>}
                  </div>
                  <div className="text-[11px] text-[#657087]">
                    Started {new Date(s.created_at).toLocaleString()} · Expires {new Date(s.expires_at).toLocaleDateString()}
                  </div>
                </div>
                {!s.isCurrent && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={async () => {
                      await BuildexApi.revokeSession(s.id);
                      setSessions(prev => prev.filter(x => x.id !== s.id));
                      notify('Session revoked.', 'info');
                    }}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Motion & Accessibility */}
      <Card className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#182238] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#8B7CF6]" />
            <span>Reduced Motion</span>
          </h3>
          <p className="text-xs text-[#657087] mt-0.5">Minimize slide, hover, and page animations across BUILDEX.</p>
        </div>
        <Button
          variant={reducedMotion ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setReducedMotion(!reducedMotion)}
        >
          {reducedMotion ? 'Enabled' : 'Disabled'}
        </Button>
      </Card>

      {/* Danger Zone */}
      {user && (
        <Card className="border-[#F7C6CB] bg-[#FCEEEF]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#9B2934] flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span>Delete Account</span>
            </h3>
            <p className="text-xs text-[#657087] mt-0.5">
              Permanently erase your user profile, sessions, and all BUILDEX projects.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)} leftIcon={<Trash2 className="w-3.5 h-3.5" />}>
            Delete Account
          </Button>
        </Card>
      )}

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Confirm Account Deletion">
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-xs text-[#657087]">
            Enter your password to permanently delete your account and all projects. This cannot be undone.
          </p>
          <Input label="Password" type="password" required value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving}>Permanently Delete</Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
