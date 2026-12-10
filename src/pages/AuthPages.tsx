import React, { useEffect, useState } from 'react';
import { Lock, Mail, User as UserIcon, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { BuildexLogo } from '../components/common/BuildexLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BuildexApi } from '../services/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import type { AppRoute } from '../components/layout/AppShell';

interface AuthPagesProps {
  mode: 'login' | 'signup' | 'forgot-password' | 'reset-password';
  onNavigate: (route: AppRoute) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({ mode, onNavigate }) => {
  const { login, register } = useAuth();
  const { notify } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [providers, setProviders] = useState<{ oauth: { google: boolean; facebook: boolean; github: boolean }; smtpConfigured: boolean }>({
    oauth: { google: false, facebook: false, github: false },
    smtpConfigured: false
  });

  useEffect(() => {
    BuildexApi.getAuthProviders().then(setProviders).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        notify('Signed in to BUILDEX.', 'success');
        onNavigate('home');
      } else if (mode === 'signup') {
        await register(name, email, password);
        notify('BUILDEX account created.', 'success');
        onNavigate('home');
      } else if (mode === 'forgot-password') {
        const res = await BuildexApi.forgotPassword(email);
        setInfoMsg(res.message);
      } else if (mode === 'reset-password') {
        const res = await BuildexApi.resetPassword(resetToken, password);
        setInfoMsg(res.message);
      }
    } catch (err: any) {
      setError(err.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const anyOAuthConfigured = providers.oauth.google || providers.oauth.facebook || providers.oauth.github;

  return (
    <div className="min-h-screen buildex-ambient-bg flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <button type="button" onClick={() => onNavigate('home')} className="inline-flex">
            <BuildexLogo size={34} showTagline />
          </button>
        </div>

        <Card padding="lg" className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#182238]">
              {mode === 'login' && 'Welcome back to BUILDEX'}
              {mode === 'signup' && 'Create your BUILDEX account'}
              {mode === 'forgot-password' && 'Recover your password'}
              {mode === 'reset-password' && 'Set a new password'}
            </h1>
            <p className="text-xs text-[#657087] mt-1">
              {mode === 'login' && 'Sign in to access your private projects, generated code, and studio settings.'}
              {mode === 'signup' && 'Start with an isolated workspace — zero demo clutter.'}
              {mode === 'forgot-password' && 'Enter your email address to request a single-use recovery link.'}
              {mode === 'reset-password' && 'Paste your single-use recovery token and choose an 8+ character password.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <Input
                label="Full Name"
                required
                placeholder="Alex Morgan"
                leftIcon={<UserIcon className="w-4 h-4" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}

            {(mode === 'login' || mode === 'signup' || mode === 'forgot-password') && (
              <Input
                label="Email Address"
                type="email"
                required
                placeholder="you@company.com"
                leftIcon={<Mail className="w-4 h-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}

            {mode === 'reset-password' && (
              <Input
                label="Single-Use Recovery Token"
                required
                placeholder="Paste reset token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
              />
            )}

            {mode !== 'forgot-password' && (
              <Input
                label={mode === 'reset-password' ? 'New Password' : 'Password'}
                type="password"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                leftIcon={<Lock className="w-4 h-4" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
              {mode === 'login' && 'Sign In'}
              {mode === 'signup' && 'Create Account'}
              {mode === 'forgot-password' && 'Request Recovery'}
              {mode === 'reset-password' && 'Reset Password'}
            </Button>
          </form>

          {anyOAuthConfigured && (mode === 'login' || mode === 'signup') && (
            <div className="pt-3 border-t border-[#E8E7ED] space-y-2">
              <p className="text-[11px] text-center text-[#657087]">Configured Identity Providers</p>
              <div className="flex gap-2">
                {providers.oauth.google && (
                  <Button variant="outline" className="flex-1" type="button">
                    Continue with Google
                  </Button>
                )}
                {providers.oauth.facebook && (
                  <Button variant="outline" className="flex-1" type="button">
                    Continue with Facebook
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E8E7ED] flex flex-wrap items-center justify-between gap-2 text-xs text-[#657087]">
            {mode === 'login' ? (
              <>
                <button type="button" onClick={() => onNavigate('forgot-password')} className="hover:text-[#182238] underline">
                  Forgot password?
                </button>
                <button type="button" onClick={() => onNavigate('signup')} className="text-[#5B4BC4] font-semibold hover:underline">
                  Create account
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => onNavigate('login')} className="text-[#5B4BC4] font-semibold hover:underline">
                  Back to Sign In
                </button>
                {mode === 'forgot-password' && (
                  <button type="button" onClick={() => onNavigate('reset-password')} className="hover:text-[#182238] underline">
                    Have a token? Reset password
                  </button>
                )}
              </>
            )}
          </div>
        </Card>

        <div className="flex items-center justify-center gap-4 text-[11px] text-[#657087]">
          <button type="button" onClick={() => onNavigate('privacy-policy')} className="hover:text-[#182238]">Privacy Policy</button>
          <span>·</span>
          <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#182238]">Terms</button>
          <span>·</span>
          <button type="button" onClick={() => onNavigate('cookie-policy')} className="hover:text-[#182238]">Cookie Policy</button>
        </div>
      </div>
    </div>
  );
};
