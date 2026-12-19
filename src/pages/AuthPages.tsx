import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Mail,
  User as UserIcon,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  ArrowLeft
} from 'lucide-react';
import { BuildexLogo } from '../components/common/BuildexLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getSupabaseClient } from '../lib/supabase';
import { BuildexApi } from '../services/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import type { AppRoute } from '../components/layout/AppShell';

interface AuthPagesProps {
  mode: 'login' | 'signup' | 'forgot-password' | 'reset-password' | 'verify-email';
  onNavigate: (route: AppRoute) => void;
  onAuthSuccess?: () => void;
}

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const GitHubIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

type ForgotStep = 'email' | 'otp' | 'new-password' | 'done';

export const AuthPages: React.FC<AuthPagesProps> = ({ mode, onNavigate, onAuthSuccess }) => {
  const { login, register, signInWithOAuth, isSupabaseAuth, refreshUser } = useAuth();
  const { notify } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [providers, setProviders] = useState<{ oauth: { google: boolean; facebook: boolean; github: boolean }; smtpConfigured: boolean }>({
    oauth: { google: false, facebook: false, github: false },
    smtpConfigured: false
  });

  // 6-digit OTP Forgot Password state
  const [forgotStep, setForgotStep] = useState<ForgotStep>('email');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifiedResetToken, setVerifiedResetToken] = useState('');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Email verification state
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle');

  useEffect(() => {
    BuildexApi.getAuthProviders().then(setProviders).catch(() => {});
  }, []);

  // Read URL params (oauth_error / reset token)
  useEffect(() => {
    setError(null);
    setInfoMsg(null);
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    if (oauthErr && (mode === 'login' || mode === 'signup')) {
      setError(oauthErr);
    }
    const tokenParam = params.get('token');
    if (mode === 'reset-password' && tokenParam) {
      setResetToken(tokenParam);
    }
    if (mode === 'forgot-password') {
      setForgotStep('email');
      setOtpDigits(['', '', '', '', '', '']);
      setVerifiedResetToken('');
    }
  }, [mode]);

  // Automatic verification on /verify-email?token=...
  useEffect(() => {
    if (mode !== 'verify-email' || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || '';
    if (!token) {
      setVerifyStatus('error');
      setError('No verification token found in this link.');
      return;
    }
    setVerifyStatus('verifying');
    BuildexApi.verifyEmail(token)
      .then(async (res) => {
        setVerifyStatus('success');
        setInfoMsg(res.message || 'Email verified successfully.');
        await refreshUser();
      })
      .catch((err: any) => {
        setVerifyStatus('error');
        setError(err.message || 'Verification token is invalid or expired.');
      });
  }, [mode]);

  // OTP countdown timers
  useEffect(() => {
    if (forgotStep !== 'otp') return;
    const id = window.setInterval(() => {
      setOtpExpirySeconds((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [forgotStep]);

  const finishAuthRedirect = () => {
    if (onAuthSuccess) {
      onAuthSuccess();
    } else {
      onNavigate('home');
    }
  };

  const handleOAuthClick = async (provider: 'google' | 'github') => {
    setError(null);
    setInfoMsg(null);
    if (isSupabaseAuth) {
      try {
        await signInWithOAuth(provider);
      } catch (err: any) {
        setError(err.message || `Could not start ${provider} sign-in.`);
      }
      return;
    }
    const configured = provider === 'google' ? providers.oauth.google : providers.oauth.github;
    if (!configured) {
      const envVars =
        provider === 'google'
          ? 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET'
          : 'GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET';
      setError(
        `${provider === 'google' ? 'Google' : 'GitHub'} OAuth is not configured on this server yet. Add ${envVars} in server .env to enable live OAuth sign-in.`
      );
      return;
    }
    await signInWithOAuth(provider);
  };

  const handleOtpInputChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      // Handle pasting 6 digits
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < 6; i += 1) {
        next[i] = clean[i] || '';
      }
      setOtpDigits(next);
      const focusIdx = Math.min(clean.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid registered email address.');
      return;
    }
    setLoading(true);
    try {
      const sb = getSupabaseClient();
      if (sb) {
        const { error: resetErr } = await sb.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`
        });
        if (resetErr) throw new Error(resetErr.message);
        setInfoMsg('Password recovery email sent via Supabase Auth. Check your inbox or spam folder for the reset link.');
        return;
      }
      const res = await BuildexApi.forgotPassword(email.trim());
      setOtpExpirySeconds(res.expiresInSeconds || 300);
      setResendCooldown(res.resendCooldownSeconds || 60);
      setInfoMsg(res.message);
      setForgotStep('otp');
      setOtpDigits(['', '', '', '', '', '']);
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    } catch (err: any) {
      setError(err.message || 'Unable to request OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const code = otpDigits.join('');
    if (!/^\d{6}$/.test(code)) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await BuildexApi.verifyOtp(email.trim(), code);
      setVerifiedResetToken(res.resetToken);
      setPassword('');
      setConfirmPassword('');
      setInfoMsg(res.message);
      setForgotStep('new-password');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await BuildexApi.resetPassword(verifiedResetToken, password, confirmPassword);
      setInfoMsg(res.message);
      setForgotStep('done');
    } catch (err: any) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Full name is required.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    }

    if (mode === 'reset-password') {
      if (password.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('New Password and Confirm Password do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        notify('Signed in to BUILDEX.', 'success');
        finishAuthRedirect();
      } else if (mode === 'signup') {
        const res = await register(name.trim(), email.trim(), password, confirmPassword);
        notify(
          res.verificationEmailSent
            ? 'Account created! Check your inbox to verify your email.'
            : 'BUILDEX account created.',
          'success'
        );
        finishAuthRedirect();
      } else if (mode === 'reset-password') {
        const sb = getSupabaseClient();
        if (sb && !resetToken.trim()) {
          const { error: upErr } = await sb.auth.updateUser({ password });
          if (upErr) throw new Error(upErr.message);
          setInfoMsg('Password updated successfully via Supabase Auth.');
          setPassword('');
          setConfirmPassword('');
          return;
        }
        const res = await BuildexApi.resetPassword(resetToken.trim(), password, confirmPassword);
        setInfoMsg(res.message);
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setError(err.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen buildex-ambient-bg flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <button type="button" onClick={() => onNavigate('landing')} className="inline-flex">
            <BuildexLogo size={34} showTagline />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#657087] hover:text-[#182238]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to BUILDEX Home</span>
          </button>
        </div>

        <Card padding="lg" className="space-y-5">
          {/* Header */}
          <div>
            <h1 className="font-display text-2xl font-bold text-[#182238]">
              {mode === 'login' && 'Welcome back to BUILDEX'}
              {mode === 'signup' && 'Create your BUILDEX account'}
              {mode === 'forgot-password' && forgotStep === 'email' && 'Recover your password'}
              {mode === 'forgot-password' && forgotStep === 'otp' && 'Enter 6-digit OTP code'}
              {mode === 'forgot-password' && forgotStep === 'new-password' && 'Create a new password'}
              {mode === 'forgot-password' && forgotStep === 'done' && 'Password updated'}
              {mode === 'reset-password' && 'Set a new password'}
              {mode === 'verify-email' && 'Verify your email'}
            </h1>
            <p className="text-xs text-[#657087] mt-1 leading-relaxed">
              {mode === 'login' && 'Sign in to access your private dashboard, projects, and standalone exports.'}
              {mode === 'signup' && 'Start building websites with an isolated, private workspace.'}
              {mode === 'forgot-password' && forgotStep === 'email' && 'Enter your registered email to receive a single-use 6-digit recovery code (valid for 5 minutes).'}
              {mode === 'forgot-password' && forgotStep === 'otp' && `Enter the 6-digit verification code sent to ${email}.`}
              {mode === 'forgot-password' && forgotStep === 'new-password' && 'Choose a strong password of at least 8 characters.'}
              {mode === 'forgot-password' && forgotStep === 'done' && 'Your password has been updated securely and all previous sessions were cleared.'}
              {mode === 'reset-password' && 'Paste your recovery token and choose a new password.'}
              {mode === 'verify-email' && 'Confirming your email address with the BUILDEX authentication server.'}
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="p-3 rounded-xl bg-[#FCEEEF] border border-[#F7C6CB] text-[#9B2934] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-[#EBF8F3] border border-[#BEEAD8] text-[#1D7F5D] text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* OAuth Buttons on Login & Signup */}
          {(mode === 'login' || mode === 'signup') && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOAuthClick('google')}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E8E7ED] bg-white hover:bg-[#F8F7F4] text-xs font-semibold text-[#182238] transition"
                >
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOAuthClick('github')}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E8E7ED] bg-white hover:bg-[#F8F7F4] text-xs font-semibold text-[#182238] transition"
                >
                  <GitHubIcon />
                  <span>Continue with GitHub</span>
                </button>
              </div>
              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#E8E7ED]" />
                <span className="flex-shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-[#8A93A6]">
                  or with email
                </span>
                <div className="flex-grow border-t border-[#E8E7ED]" />
              </div>
            </>
          )}

          {/* Login / Signup / Direct Reset Token Forms */}
          {(mode === 'login' || mode === 'signup' || mode === 'reset-password') && (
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

              {(mode === 'login' || mode === 'signup') && (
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
                  leftIcon={<KeyRound className="w-4 h-4" />}
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              )}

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

              {(mode === 'signup' || mode === 'reset-password') && (
                <Input
                  label="Confirm Password"
                  type="password"
                  required
                  minLength={8}
                  placeholder="Re-enter your password"
                  leftIcon={<ShieldCheck className="w-4 h-4" />}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              )}

              <Button type="submit" loading={loading} className="w-full" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                {mode === 'login' && 'Sign In'}
                {mode === 'signup' && 'Sign up with Email'}
                {mode === 'reset-password' && 'Update Password'}
              </Button>
            </form>
          )}

          {/* Forgot Password — Multi-Step 6-Digit OTP Flow */}
          {mode === 'forgot-password' && forgotStep === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <Input
                label="Registered Email Address"
                type="email"
                required
                placeholder="you@company.com"
                leftIcon={<Mail className="w-4 h-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" loading={loading} className="w-full" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Send 6-Digit OTP
              </Button>
            </form>
          )}

          {mode === 'forgot-password' && forgotStep === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[#182238]">6-Digit Verification Code</span>
                  <span className={otpExpirySeconds > 0 ? 'text-[#5B4BC4]' : 'text-[#D85C67]'}>
                    {otpExpirySeconds > 0 ? `Expires in ${formatTimer(otpExpirySeconds)}` : 'Code expired'}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-2" aria-label="6-digit OTP input">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      aria-label={`OTP digit ${idx + 1}`}
                      value={digit}
                      onChange={(e) => handleOtpInputChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="h-12 w-full text-center font-mono-code text-lg font-bold rounded-xl border border-[#E8E7ED] bg-[#F8F7F4] text-[#182238] focus:outline-none focus:border-[#8B7CF6] focus:bg-white transition"
                    />
                  ))}
                </div>
              </div>

              <Button type="submit" loading={loading} className="w-full" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Verify Code
              </Button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setForgotStep('email')}
                  className="text-[#657087] hover:text-[#182238]"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => handleSendOtp()}
                  className="inline-flex items-center gap-1 font-semibold text-[#5B4BC4] disabled:text-[#8A93A6] disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot-password' && forgotStep === 'new-password' && (
            <form onSubmit={handleOtpPasswordUpdate} className="space-y-4">
              <Input
                label="New Password"
                type="password"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                leftIcon={<Lock className="w-4 h-4" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Input
                label="Confirm Password"
                type="password"
                required
                minLength={8}
                placeholder="Re-enter your new password"
                leftIcon={<ShieldCheck className="w-4 h-4" />}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button type="submit" loading={loading} className="w-full" size="lg" rightIcon={<CheckCircle2 className="w-4 h-4" />}>
                Update Password
              </Button>
            </form>
          )}

          {mode === 'forgot-password' && forgotStep === 'done' && (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-[#EBF8F3] text-[#269B73] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="text-xs text-[#657087]">
                Sign in using your new password to access your BUILDEX workspace.
              </p>
              <Button className="w-full" onClick={() => onNavigate('login')} rightIcon={<ArrowRight className="w-4 h-4" />}>
                Continue to Sign In
              </Button>
            </div>
          )}

          {/* Verify Email Status */}
          {mode === 'verify-email' && (
            <div className="space-y-4 text-center py-2">
              {verifyStatus === 'verifying' && (
                <p className="text-xs text-[#657087]">Verifying your token...</p>
              )}
              {verifyStatus === 'success' && (
                <Button className="w-full" onClick={() => onNavigate('home')}>
                  Open Dashboard
                </Button>
              )}
              {verifyStatus === 'error' && (
                <Button variant="outline" className="w-full" onClick={() => onNavigate('login')}>
                  Back to Sign In
                </Button>
              )}
            </div>
          )}

          {/* Footer switcher links */}
          {mode !== 'verify-email' && (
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
                  {mode === 'forgot-password' && forgotStep === 'email' && (
                    <button type="button" onClick={() => onNavigate('reset-password')} className="hover:text-[#182238] underline">
                      Have a reset token?
                    </button>
                  )}
                </>
              )}
            </div>
          )}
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
