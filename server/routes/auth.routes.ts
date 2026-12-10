import { Router, Request, Response } from 'express';
import { ENV } from '../config/env';
import { LOCAL_WORKSPACE_USER_ID } from '../db/client';
import { UserRepo, verifyPassword } from '../db/repositories/user.repo';
import {
  createRateLimiter,
  extractRawSessionToken,
  requireAuthenticatedUser,
  resolveRequestUserId,
  SESSION_COOKIE_NAME
} from '../middleware/auth.middleware';

export const authRouter = Router();

const authRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: 25, keyPrefix: 'auth' });

function setSessionCookie(res: Response, rawToken: string) {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: ENV.IS_PROD,
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

authRouter.get('/providers', (_req: Request, res: Response) => {
  res.json({
    oauth: ENV.OAUTH,
    smtpConfigured: ENV.SMTP_CONFIGURED
  });
});

authRouter.post('/register', authRateLimit, (req: Request, res: Response) => {
  const { name, email, password, tier = 'starter' } = req.body;
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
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
  const { rawToken } = UserRepo.createSession(user.id, req.headers['user-agent'] || '', req.ip || '');
  setSessionCookie(res, rawToken);

  res.status(201).json({
    success: true,
    token: rawToken,
    user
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
  res.json({ user: user || null });
});

authRouter.post('/forgot-password', authRateLimit, (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email?.trim()) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  const user = UserRepo.findByEmail(email);
  if (user) {
    UserRepo.createResetToken(user.id);
    // Notice: token is never leaked in HTTP response. SMTP delivery occurs only when SMTP is configured.
  }

  res.json({
    success: true,
    smtpConfigured: ENV.SMTP_CONFIGURED,
    message: ENV.SMTP_CONFIGURED
      ? 'If an account matches that email address, password reset instructions have been sent.'
      : 'Recovery request recorded. Configure SMTP credentials in server .env to dispatch reset emails automatically.'
  });
});

authRouter.post('/reset-password', authRateLimit, (req: Request, res: Response) => {
  const { token, password } = req.body;
  if (!token?.trim() || !password) {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const consumed = UserRepo.consumeResetToken(token.trim(), password);
  if (!consumed) {
    return res.status(400).json({ error: 'Reset token is invalid, expired, or has already been used.' });
  }

  res.json({ success: true, message: 'Password updated successfully. Please sign in.' });
});

authRouter.post('/request-verification', requireAuthenticatedUser, (req: Request, res: Response) => {
  const userId = (req as any).authUserId as string;
  UserRepo.createVerificationToken(userId);
  res.json({
    success: true,
    smtpConfigured: ENV.SMTP_CONFIGURED,
    message: ENV.SMTP_CONFIGURED
      ? 'Verification link queued for delivery.'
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
  if (!currentPassword || !newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Current password and an 8+ character new password are required.' });
  }
  const fullUser = UserRepo.findFullById(userId);
  if (!fullUser || !verifyPassword(currentPassword, fullUser.password_hash)) {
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
  if (!fullUser || !password || !verifyPassword(password, fullUser.password_hash)) {
    return res.status(401).json({ error: 'Please confirm your current password to delete your account.' });
  }
  UserRepo.deleteAccount(userId);
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ success: true });
});

authRouter.get('/settings', (req: Request, res: Response) => {
  const userId = resolveRequestUserId(req);
  const settings = UserRepo.getSettings(userId);
  res.json({
    defaultProvider: settings.defaultProvider,
    apiKeys: settings.apiKeys,
    preferences: settings.preferences,
    connectedAccounts: settings.connectedAccounts
  });
});

authRouter.post('/settings', (req: Request, res: Response) => {
  const userId = resolveRequestUserId(req);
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
