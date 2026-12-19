import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import { ENV } from '../config/env.js';
import { LOCAL_WORKSPACE_USER_ID } from '../db/client.js';
import { UserRepo, verifyPassword } from '../db/repositories/user.repo.js';
import {
  createRateLimiter,
  extractRawSessionToken,
  parseCookies,
  requireAuthenticatedUser,
  resolveRequestUserId,
  SESSION_COOKIE_NAME
} from '../middleware/auth.middleware.js';
import { sendPasswordResetOtpEmail, sendVerificationEmail } from '../services/mail.service.js';

export const authRouter = Router();

const authRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 25, keyPrefix: 'auth' });
const otpRequestRateLimit = createRateLimiter({ windowMs: 15 * 60_000, maxRequests: 5, keyPrefix: 'otp_req' });
const otpVerifyRateLimit = createRateLimiter({ windowMs: 15 * 60_000, maxRequests: 10, keyPrefix: 'otp_ver' });

const OAUTH_STATE_COOKIE = 'buildex_oauth_state';

function setSessionCookie(res: Response, rawToken: string) {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: ENV.IS_PROD,
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

function getOAuthCallbackUrl(provider: 'google' | 'github'): string {
  if (provider === 'google' && ENV.GOOGLE.redirectUri) {
    return ENV.GOOGLE.redirectUri;
  }
  if (provider === 'github' && ENV.GITHUB.redirectUri) {
    return ENV.GITHUB.redirectUri;
  }
  return `${ENV.SERVER_PUBLIC_URL}/api/auth/oauth/${provider}/callback`;
}

authRouter.get('/providers', (_req: Request, res: Response) => {
  res.json({
    oauth: ENV.OAUTH,
    smtpConfigured: ENV.SMTP_CONFIGURED
  });
});

authRouter.post('/register', authRateLimit, async (req: Request, res: Response) => {
  const { name, email, password, confirmPassword, tier = 'starter' } = req.body;
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Full name, email, and password are required.' });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const existing = UserRepo.findByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const user = UserRepo.createUser({ name, email, password, tier });
  const verifyToken = UserRepo.createVerificationToken(user.id);
  const verifyUrl = `${ENV.APP_ORIGIN}/verify-email?token=${encodeURIComponent(verifyToken)}`;
  const mailResult = await sendVerificationEmail(user.email, verifyUrl);

  const { rawToken } = UserRepo.createSession(user.id, req.headers['user-agent'] || '', req.ip || '');
  setSessionCookie(res, rawToken);

  res.status(201).json({
    success: true,
    token: rawToken,
    user,
    verificationEmailSent: mailResult.sent,
    smtpConfigured: ENV.SMTP_CONFIGURED
  });
});

authRouter.post('/login', authRateLimit, (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = UserRepo.findByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { rawToken } = UserRepo.createSession(user.id, req.headers['user-agent'] || '', req.ip || '');
  setSessionCookie(res, rawToken);

  res.json({
    success: true,
    token: rawToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tier: user.tier,
      email_verified: user.email_verified,
      created_at: user.created_at
    }
  });
});

authRouter.post('/logout', (req: Request, res: Response) => {
  const token = extractRawSessionToken(req);
  if (token) {
    UserRepo.revokeSessionByRawToken(token);
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ success: true });
});

authRouter.get('/me', (req: Request, res: Response) => {
  const userId = resolveRequestUserId(req);
  if (userId === LOCAL_WORKSPACE_USER_ID) {
    return res.json({ user: null });
  }
  const user = UserRepo.findById(userId);
  if (!user) return res.json({ user: null });
  const full = UserRepo.findFullById(userId);
  const hasPassword = Boolean(full && !full.password_hash.startsWith('oauth_only:'));
  res.json({ user: { ...user, hasPassword } });
});

// ==================== REAL OAUTH 2.0 (GOOGLE & GITHUB) ====================

authRouter.get('/oauth/:provider', (req: Request, res: Response) => {
  const provider = req.params.provider as 'google' | 'github';
  if (provider !== 'google' && provider !== 'github') {
    return res.status(404).json({ error: 'Unsupported OAuth provider.' });
  }

  const configured = provider === 'google' ? ENV.OAUTH.google : ENV.OAUTH.github;
  if (!configured) {
    const vars =
      provider === 'google'
        ? 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET'
        : 'GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET';
    return res.status(503).json({
      error: `${provider === 'google' ? 'Google' : 'GitHub'} OAuth is not configured on this server. Set ${vars} in server .env to enable it.`
    });
  }

  const mode = req.query.mode === 'link' ? 'link' : 'signin';
  const csrf = crypto.randomBytes(24).toString('hex');
  const rawState = `${csrf}.${mode}`;

  res.cookie(OAUTH_STATE_COOKIE, rawState, {
    httpOnly: true,
    sameSite: 'lax',
    secure: ENV.IS_PROD,
    maxAge: 10 * 60 * 1000,
    path: '/'
  });

  const redirectUri = getOAuthCallbackUrl(provider);
  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: ENV.GOOGLE.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state: rawState,
      prompt: 'select_account'
    });
    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  const params = new URLSearchParams({
    client_id: ENV.GITHUB.clientId,
    redirect_uri: redirectUri,
    scope: 'read:user user:email',
    state: rawState
  });
  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

authRouter.get('/oauth/:provider/callback', async (req: Request, res: Response) => {
  const provider = req.params.provider as 'google' | 'github';
  if (provider !== 'google' && provider !== 'github') {
    return res.redirect(`${ENV.APP_ORIGIN}/login?oauth_error=${encodeURIComponent('Unsupported OAuth provider.')}`);
  }

  const { code, state, error } = req.query;
  const cookies = parseCookies(req);
  const expectedState = cookies[OAUTH_STATE_COOKIE] || '';
  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });

  if (error || !code || !state || typeof state !== 'string') {
    return res.redirect(`${ENV.APP_ORIGIN}/login?oauth_error=${encodeURIComponent('OAuth authorization was cancelled or invalid.')}`);
  }

  const bufA = Buffer.from(state);
  const bufB = Buffer.from(expectedState);
  if (!expectedState || bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return res.redirect(`${ENV.APP_ORIGIN}/login?oauth_error=${encodeURIComponent('OAuth state verification failed. Please retry.')}`);
  }

  const mode = state.endsWith('.link') ? 'link' : 'signin';
  const redirectUri = getOAuthCallbackUrl(provider);

  try {
    let providerUserId = '';
    let providerEmail = '';
    let providerEmailVerified = false;
    let displayName = '';
    let avatarUrl = '';

    if (provider === 'google') {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: ENV.GOOGLE.clientId,
          client_secret: ENV.GOOGLE.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });
      const tokenData = (await tokenRes.json()) as any;
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || 'Google token exchange failed.');
      }

      const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const info = (await infoRes.json()) as any;
      if (!infoRes.ok || !info.sub || !info.email) {
        throw new Error('Could not retrieve Google account profile.');
      }
      providerUserId = String(info.sub);
      providerEmail = String(info.email).toLowerCase();
      providerEmailVerified = Boolean(info.email_verified);
      displayName = String(info.name || info.email.split('@')[0]);
      avatarUrl = String(info.picture || '');
    } else {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          client_id: ENV.GITHUB.clientId,
          client_secret: ENV.GITHUB.clientSecret,
          code: String(code),
          redirect_uri: redirectUri
        })
      });
      const tokenData = (await tokenRes.json()) as any;
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || 'GitHub token exchange failed.');
      }

      const ghHeaders = {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'BUILDEX-OAuth'
      };
      const userRes = await fetch('https://api.github.com/user', { headers: ghHeaders });
      const ghUser = (await userRes.json()) as any;
      if (!userRes.ok || !ghUser.id) {
        throw new Error('Could not retrieve GitHub account profile.');
      }

      const emailsRes = await fetch('https://api.github.com/user/emails', { headers: ghHeaders });
      const emailsList = emailsRes.ok ? ((await emailsRes.json()) as any[]) : [];
      const primaryVerified = Array.isArray(emailsList)
        ? emailsList.find((e) => e.primary && e.verified) || emailsList.find((e) => e.verified)
        : null;

      providerUserId = String(ghUser.id);
      providerEmail = String(primaryVerified?.email || ghUser.email || '').toLowerCase();
      providerEmailVerified = Boolean(primaryVerified?.verified);
      displayName = String(ghUser.name || ghUser.login || 'GitHub User');
      avatarUrl = String(ghUser.avatar_url || '');
    }

    if (!providerEmail) {
      throw new Error('No email address was returned by the OAuth provider.');
    }

    const currentSessionToken = extractRawSessionToken(req);
    const activeSession = currentSessionToken ? UserRepo.findSession(currentSessionToken) : undefined;
    const existingLink = UserRepo.findOAuthAccount(provider, providerUserId);

    // Explicit link mode (authenticated user in Account Profile)
    if (mode === 'link' && activeSession) {
      if (existingLink && existingLink.user_id !== activeSession.user_id) {
        return res.redirect(
          `${ENV.APP_ORIGIN}/profile?oauth_error=${encodeURIComponent(`This ${provider} account is already linked to another BUILDEX user.`)}`
        );
      }
      UserRepo.upsertOAuthAccount({
        userId: activeSession.user_id,
        provider,
        providerUserId,
        providerEmail,
        emailVerified: providerEmailVerified,
        avatarUrl
      });
      return res.redirect(`${ENV.APP_ORIGIN}/profile?oauth_linked=${provider}`);
    }

    // Standard OAuth sign-in
    let targetUserId = existingLink?.user_id;
    if (!targetUserId) {
      const existingEmailUser = UserRepo.findByEmail(providerEmail);
      if (existingEmailUser) {
        // Security: NEVER auto-link accounts based on an unverified email address!
        if (!providerEmailVerified || !existingEmailUser.email_verified) {
          return res.redirect(
            `${ENV.APP_ORIGIN}/login?oauth_error=${encodeURIComponent('An account with this email already exists. Please verify your email or sign in with your password, then link OAuth from Account Profile.')}`
          );
        }
        targetUserId = existingEmailUser.id;
      } else {
        const created = UserRepo.createOAuthUser({
          name: displayName,
          email: providerEmail,
          emailVerified: providerEmailVerified
        });
        targetUserId = created.id;
      }
    }

    UserRepo.upsertOAuthAccount({
      userId: targetUserId,
      provider,
      providerUserId,
      providerEmail,
      emailVerified: providerEmailVerified,
      avatarUrl
    });

    const { rawToken } = UserRepo.createSession(targetUserId, req.headers['user-agent'] || '', req.ip || '');
    setSessionCookie(res, rawToken);
    return res.redirect(`${ENV.APP_ORIGIN}/dashboard`);
  } catch (err: any) {
    return res.redirect(`${ENV.APP_ORIGIN}/login?oauth_error=${encodeURIComponent(err?.message || 'OAuth authentication failed.')}`);
  }
});

authRouter.get('/connected-accounts', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const full = UserRepo.findFullById(userId);
  const accounts = UserRepo.listOAuthAccounts(userId);
  res.json({
    accounts,
    hasPassword: Boolean(full && !full.password_hash.startsWith('oauth_only:'))
  });
});

authRouter.delete('/oauth/:provider', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const result = UserRepo.unlinkOAuthAccount(userId, req.params.provider);
  if (!result.ok) {
    return res.status(400).json({ error: result.error });
  }
  res.json({ success: true });
});

// ==================== 6-DIGIT OTP PASSWORD RECOVERY ====================

authRouter.post('/forgot-password', otpRequestRateLimit, async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const user = UserRepo.findByEmail(email);
  let mailSent = false;
  if (user) {
    const result = UserRepo.createPasswordResetOtp(user.id, 5, 60);
    if (result.otp) {
      const sent = await sendPasswordResetOtpEmail(user.email, result.otp);
      mailSent = sent.sent;
      // Never log or leak raw OTP in HTTP responses
    }
  }

  // Always respond identically to avoid revealing account existence
  res.json({
    success: true,
    smtpConfigured: ENV.SMTP_CONFIGURED,
    emailSent: ENV.SMTP_CONFIGURED ? true : mailSent,
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
    message: ENV.SMTP_CONFIGURED
      ? 'If an account matches that email address, a 6-digit verification code has been sent (valid for 5 minutes).'
      : 'Recovery request recorded. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in server .env to deliver 6-digit OTP codes by email.'
  });
});

authRouter.post('/verify-otp', otpVerifyRateLimit, (req: Request, res: Response) => {
  const { email, otp } = req.body;
  if (!email?.trim() || !/^\d{6}$/.test(String(otp || '').trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address and 6-digit verification code.' });
  }

  const check = UserRepo.verifyPasswordResetOtp(email, String(otp).trim());
  if (!check.ok || !check.resetToken) {
    return res.status(400).json({ error: check.error || 'Invalid or expired verification code.' });
  }

  res.json({
    success: true,
    resetToken: check.resetToken,
    message: 'Verification code confirmed. You may now set a new password.'
  });
});

authRouter.post('/reset-password', authRateLimit, (req: Request, res: Response) => {
  const { token, resetToken, password, confirmPassword } = req.body;
  const effectiveToken = String(token || resetToken || '').trim();
  if (!effectiveToken || !password) {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ error: 'New Password and Confirm Password do not match.' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const consumed = UserRepo.consumeResetToken(effectiveToken, password);
  if (!consumed) {
    return res.status(400).json({ error: 'Reset token is invalid, expired, or has already been used.' });
  }

  res.json({ success: true, message: 'Password updated successfully. You can now sign in with your new password.' });
});

// ==================== EMAIL VERIFICATION & ACCOUNT MANAGEMENT ====================

authRouter.post('/request-verification', requireAuthenticatedUser, async (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const user = UserRepo.findById(userId);
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  const rawToken = UserRepo.createVerificationToken(userId);
  const verifyUrl = `${ENV.APP_ORIGIN}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const mailResult = await sendVerificationEmail(user.email, verifyUrl);

  res.json({
    success: true,
    smtpConfigured: ENV.SMTP_CONFIGURED,
    sent: mailResult.sent,
    message: mailResult.sent
      ? 'Verification link sent to your email address.'
      : 'SMTP is not configured on this server; configure SMTP credentials in .env to send verification emails.'
  });
});

authRouter.post('/verify-email', authRateLimit, (req: Request, res: Response) => {
  const { token } = req.body;
  if (!token?.trim()) {
    return res.status(400).json({ error: 'Verification token is required.' });
  }
  const ok = UserRepo.consumeVerificationToken(token.trim());
  if (!ok) {
    return res.status(400).json({ error: 'Verification token is invalid or expired.' });
  }
  res.json({ success: true, message: 'Email verified successfully.' });
});

authRouter.patch('/profile', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const { name, email } = req.body;
  const updated = UserRepo.updateProfile(userId, { name, email });
  if (!updated) return res.status(404).json({ error: 'Account not found.' });
  res.json({ success: true, user: updated });
});

authRouter.post('/change-password', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }
  const fullUser = UserRepo.findFullById(userId);
  if (!fullUser) return res.status(404).json({ error: 'Account not found.' });

  const hasPassword = !fullUser.password_hash.startsWith('oauth_only:');
  if (hasPassword && (!currentPassword || !verifyPassword(currentPassword, fullUser.password_hash))) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  UserRepo.updatePassword(userId, newPassword);
  res.json({ success: true });
});

authRouter.get('/sessions', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const currentSessionId = (req as any).authSessionId as string;
  const sessions = UserRepo.listSessions(userId).map((s: any) => ({
    ...s,
    isCurrent: s.id === currentSessionId
  }));
  res.json({ sessions });
});

authRouter.delete('/sessions/:sessionId', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const revoked = UserRepo.revokeSession(req.params.sessionId, userId);
  if (!revoked) return res.status(404).json({ error: 'Session not found.' });
  res.json({ success: true });
});

authRouter.delete('/account', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const { password } = req.body || {};
  const fullUser = UserRepo.findFullById(userId);
  if (!fullUser) return res.status(404).json({ error: 'Account not found.' });
  const hasPassword = !fullUser.password_hash.startsWith('oauth_only:');
  if (hasPassword && (!password || !verifyPassword(password, fullUser.password_hash))) {
    return res.status(401).json({ error: 'Please confirm your current password to delete your account.' });
  }
  UserRepo.deleteAccount(userId);
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ success: true });
});

authRouter.get('/settings', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const settings = UserRepo.getSettings(userId);
  res.json({
    defaultProvider: settings.defaultProvider,
    apiKeys: settings.apiKeys,
    preferences: settings.preferences,
    connectedAccounts: settings.connectedAccounts
  });
});

authRouter.post('/settings', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  const { defaultProvider, apiKeys, preferences, connectedAccounts } = req.body;
  const saved = UserRepo.saveSettings(userId, { defaultProvider, apiKeys, preferences, connectedAccounts });
  res.json({
    success: true,
    defaultProvider: saved.defaultProvider,
    apiKeys: saved.apiKeys,
    preferences: saved.preferences,
    connectedAccounts: saved.connectedAccounts
  });
});
