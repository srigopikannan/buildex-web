import { Request, Response, NextFunction } from 'express';
import { LOCAL_WORKSPACE_USER_ID } from '../db/client.js';
import { UserRepo } from '../db/repositories/user.repo.js';

export const SESSION_COOKIE_NAME = 'buildex_session';

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const cookies: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

export function extractRawSessionToken(req: Request): string | undefined {
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return undefined;
}

export function resolveRequestUserId(req: Request): string {
  const rawToken = extractRawSessionToken(req);
  if (rawToken) {
    const session = UserRepo.findSession(rawToken);
    if (session) return session.user_id;
  }
  return LOCAL_WORKSPACE_USER_ID;
}

export function requireAuthenticatedUser(req: Request, res: Response, next: NextFunction) {
  const rawToken = extractRawSessionToken(req);
  if (!rawToken) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const session = UserRepo.findSession(rawToken);
  if (!session) {
    return res.status(401).json({ error: 'Your session expired or is invalid. Please sign in again.' });
  }
  (req as any).authUserId = session.user_id;
  (req as any).authSessionId = session.id;
  next();
}

export function createRateLimiter(options: { windowMs: number; maxRequests: number; keyPrefix: string }) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const recent = (hits.get(key) || []).filter(ts => ts > cutoff);

    if (recent.length >= options.maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait briefly before trying again.'
      });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error('[BUILDEX API Error]', err);
  const status = typeof err?.status === 'number' ? err.status : 500;
  res.status(status).json({
    error: err?.message || 'Unexpected server error'
  });
}
