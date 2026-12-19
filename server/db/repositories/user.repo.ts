import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../client.js';

export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: string;
  tier: string;
  email_verified: number;
  created_at: string;
  updated_at: string;
}

export type PublicUser = Omit<UserRecord, 'password_hash'>;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export const UserRepo = {
  findByEmail(email: string): UserRecord | undefined {
    return db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRecord | undefined;
  },

  findById(userId: string): PublicUser | undefined {
    return db
      .prepare('SELECT id, email, name, role, tier, email_verified, created_at, updated_at FROM users WHERE id = ?')
      .get(userId) as PublicUser | undefined;
  },

  findFullById(userId: string): UserRecord | undefined {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRecord | undefined;
  },

  ensureSupabaseShadowUser(params: {
    id: string;
    email?: string;
    name?: string;
    emailVerified?: boolean;
  }): PublicUser {
    const existingById = this.findById(params.id);
    if (existingById) return existingById;

    const rawEmail = (params.email || '').trim().toLowerCase();
    const conflict = rawEmail ? this.findByEmail(rawEmail) : undefined;
    // Avoid UNIQUE(email) collisions with unrelated local accounts while preserving FK integrity for Supabase user UUIDs.
    const safeEmail = rawEmail && !conflict ? rawEmail : `${params.id}@supabase.local`;
    const safeName = (params.name || rawEmail.split('@')[0] || 'BUILDEX Creator').trim();

    db.prepare(`
      INSERT OR IGNORE INTO users (id, email, password_hash, name, role, tier, email_verified)
      VALUES (?, ?, '!supabase-auth!', ?, 'creator', 'starter', ?)
    `).run(params.id, safeEmail, safeName, params.emailVerified ? 1 : 0);

    db.prepare(`
      INSERT OR IGNORE INTO user_settings (user_id, default_provider, api_keys_json, preferences_json, connected_accounts_json)
      VALUES (?, 'auto', '{}', ?, '{}')
    `).run(params.id, JSON.stringify({ reducedMotion: false, editorTheme: 'light', autoSave: true }));

    return this.findById(params.id)!;
  },

  createUser(params: { name: string; email: string; password: string; tier?: string }): PublicUser {
    const id = `usr_${uuidv4().slice(0, 10)}`;
    const normalizedEmail = params.email.trim().toLowerCase();
    const passwordHash = hashPassword(params.password);

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, tier, email_verified)
      VALUES (?, ?, ?, ?, 'creator', ?, 0)
    `).run(id, normalizedEmail, passwordHash, params.name.trim(), params.tier || 'starter');

    db.prepare(`
      INSERT OR IGNORE INTO user_settings (user_id, default_provider, api_keys_json, preferences_json, connected_accounts_json)
      VALUES (?, 'auto', '{}', ?, '{}')
    `).run(id, JSON.stringify({ reducedMotion: false, editorTheme: 'light', autoSave: true }));

    return this.findById(id)!;
  },

  updateProfile(userId: string, updates: { name?: string; email?: string }): PublicUser | undefined {
    const existing = this.findById(userId);
    if (!existing) return undefined;

    const nextName = updates.name?.trim() || existing.name;
    const nextEmail = updates.email?.trim().toLowerCase() || existing.email;
    const emailChanged = nextEmail !== existing.email;

    db.prepare(`
      UPDATE users
      SET name = ?, email = ?, email_verified = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(nextName, nextEmail, emailChanged ? 0 : existing.email_verified, userId);

    return this.findById(userId);
  },

  updatePassword(userId: string, newPassword: string): void {
    const passwordHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(passwordHash, userId);
  },

  markEmailVerified(userId: string): void {
    db.prepare('UPDATE users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(userId);
  },

  deleteAccount(userId: string): boolean {
    const res = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    return Number(res.changes) > 0;
  },

  createSession(userId: string, userAgent = '', ipAddress = '', ttlDays = 14) {
    const id = `ses_${uuidv4().slice(0, 10)}`;
    const rawToken = `bx_ses_${crypto.randomBytes(32).toString('hex')}`;
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, userId, tokenHash, userAgent.slice(0, 220), ipAddress.slice(0, 64), expiresAt);

    return { sessionId: id, rawToken, expiresAt };
  },

  findSession(rawToken: string): { id: string; user_id: string; expires_at: string } | undefined {
    const tokenHash = hashToken(rawToken);
    const row = db
      .prepare('SELECT id, user_id, expires_at FROM sessions WHERE token_hash = ?')
      .get(tokenHash) as { id: string; user_id: string; expires_at: string } | undefined;

    if (!row) return undefined;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(row.id);
      return undefined;
    }
    return row;
  },

  listSessions(userId: string) {
    return db
      .prepare('SELECT id, user_agent, ip_address, expires_at, created_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId);
  },

  revokeSession(sessionId: string, userId: string): boolean {
    const res = db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(sessionId, userId);
    return Number(res.changes) > 0;
  },

  revokeSessionByRawToken(rawToken: string): void {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
  },

  createResetToken(userId: string, ttlMinutes = 30): string {
    const id = `rst_${uuidv4().slice(0, 10)}`;
    const rawToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

    // Invalidate prior unused tokens for this user
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0').run(userId);

    db.prepare(`
      INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used)
      VALUES (?, ?, ?, ?, 0)
    `).run(id, userId, hashToken(rawToken), expiresAt);

    return rawToken;
  },

  consumeResetToken(rawToken: string, newPassword: string): boolean {
    const row = db
      .prepare('SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used = 0')
      .get(hashToken(rawToken)) as { id: string; user_id: string; expires_at: string } | undefined;

    if (!row) return false;
    if (new Date(row.expires_at).getTime() <= Date.now()) return false;

    this.updatePassword(row.user_id, newPassword);
    db.prepare('UPDATE password_reset_tokens SET used = 1 WHERE id = ?').run(row.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
    return true;
  },

  createPasswordResetOtp(
    userId: string,
    ttlMinutes = 5,
    cooldownSeconds = 60
  ): { otp?: string; cooldownRemainingSec?: number } {
    const latest = db
      .prepare('SELECT created_at FROM password_reset_otps WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
      .get(userId) as { created_at: string } | undefined;

    if (latest) {
      const createdMs = Date.parse(latest.created_at.includes('Z') ? latest.created_at : `${latest.created_at.replace(' ', 'T')}Z`);
      if (!Number.isNaN(createdMs)) {
        const elapsedSec = (Date.now() - createdMs) / 1000;
        if (elapsedSec < cooldownSeconds) {
          return { cooldownRemainingSec: Math.ceil(cooldownSeconds - elapsedSec) };
        }
      }
    }

    // Invalidate all previous unused OTPs for this user
    db.prepare('UPDATE password_reset_otps SET used = 1 WHERE user_id = ? AND used = 0').run(userId);

    const id = `otp_${uuidv4().slice(0, 10)}`;
    const otp = crypto.randomInt(100000, 1000000).toString();
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = `${salt}:${crypto.createHash('sha256').update(`${salt}:${otp}`).digest('hex')}`;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO password_reset_otps (id, user_id, otp_hash, expires_at, attempts, used)
      VALUES (?, ?, ?, ?, 0, 0)
    `).run(id, userId, otpHash, expiresAt);

    return { otp };
  },

  verifyPasswordResetOtp(
    email: string,
    rawOtp: string
  ): { ok: boolean; resetToken?: string; error?: string } {
    const user = this.findByEmail(email);
    if (!user) {
      return { ok: false, error: 'Invalid or expired verification code.' };
    }

    const row = db
      .prepare(
        'SELECT * FROM password_reset_otps WHERE user_id = ? AND used = 0 ORDER BY created_at DESC LIMIT 1'
      )
      .get(user.id) as
      | { id: string; user_id: string; otp_hash: string; expires_at: string; attempts: number }
      | undefined;

    if (!row) {
      return { ok: false, error: 'Invalid or expired verification code.' };
    }
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(row.id);
      return { ok: false, error: 'Verification code has expired. Please request a new code.' };
    }
    if (row.attempts >= 5) {
      db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(row.id);
      return { ok: false, error: 'Maximum verification attempts exceeded. Please request a new code.' };
    }

    const [salt, storedHex] = row.otp_hash.split(':');
    const computedHex = crypto.createHash('sha256').update(`${salt}:${String(rawOtp).trim()}`).digest('hex');
    const a = Buffer.from(storedHex || '', 'hex');
    const b = Buffer.from(computedHex, 'hex');
    const matched = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matched) {
      const nextAttempts = row.attempts + 1;
      db.prepare('UPDATE password_reset_otps SET attempts = ?, used = ? WHERE id = ?').run(
        nextAttempts,
        nextAttempts >= 5 ? 1 : 0,
        row.id
      );
      const remaining = Math.max(0, 5 - nextAttempts);
      return {
        ok: false,
        error:
          remaining > 0
            ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Maximum verification attempts exceeded. Please request a new code.'
      };
    }

    // Consume OTP (single-use) and issue short-lived 10-minute reset token
    db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(row.id);
    const resetToken = this.createResetToken(user.id, 10);
    return { ok: true, resetToken };
  },

  createOAuthUser(params: { name: string; email: string; emailVerified: boolean }): PublicUser {
    const id = `usr_${uuidv4().slice(0, 10)}`;
    const normalizedEmail = params.email.trim().toLowerCase();
    // Unusable password format prevents password-login until explicitly set via OTP recovery
    const lockedHash = `oauth_only:${crypto.randomBytes(24).toString('hex')}`;

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, tier, email_verified)
      VALUES (?, ?, ?, ?, 'creator', 'starter', ?)
    `).run(id, normalizedEmail, lockedHash, params.name.trim() || normalizedEmail.split('@')[0], params.emailVerified ? 1 : 0);

    db.prepare(`
      INSERT OR IGNORE INTO user_settings (user_id, default_provider, api_keys_json, preferences_json, connected_accounts_json)
      VALUES (?, 'auto', '{}', ?, '{}')
    `).run(id, JSON.stringify({ reducedMotion: false, autoSave: true }));

    return this.findById(id)!;
  },

  findOAuthAccount(provider: string, providerUserId: string) {
    return db
      .prepare('SELECT * FROM oauth_accounts WHERE provider = ? AND provider_user_id = ?')
      .get(provider, providerUserId) as
      | {
          id: string;
          user_id: string;
          provider: string;
          provider_user_id: string;
          provider_email: string;
          email_verified: number;
          avatar_url: string;
          created_at: string;
        }
      | undefined;
  },

  listOAuthAccounts(userId: string) {
    return db
      .prepare(
        'SELECT provider, provider_email, email_verified, avatar_url, created_at FROM oauth_accounts WHERE user_id = ? ORDER BY created_at ASC'
      )
      .all(userId);
  },

  upsertOAuthAccount(params: {
    userId: string;
    provider: 'google' | 'github';
    providerUserId: string;
    providerEmail: string;
    emailVerified: boolean;
    avatarUrl?: string;
  }): void {
    const id = `oa_${uuidv4().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, provider_email, email_verified, avatar_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(provider, provider_user_id) DO UPDATE SET
        provider_email = excluded.provider_email,
        email_verified = excluded.email_verified,
        avatar_url = excluded.avatar_url
    `).run(
      id,
      params.userId,
      params.provider,
      params.providerUserId,
      params.providerEmail.toLowerCase(),
      params.emailVerified ? 1 : 0,
      params.avatarUrl || ''
    );
  },

  unlinkOAuthAccount(userId: string, provider: string): { ok: boolean; error?: string } {
    const full = this.findFullById(userId);
    if (!full) return { ok: false, error: 'Account not found.' };
    const accounts = this.listOAuthAccounts(userId) as Array<{ provider: string }>;
    const hasPassword = !full.password_hash.startsWith('oauth_only:');
    if (!hasPassword && accounts.length <= 1) {
      return {
        ok: false,
        error: 'Set a password via Forgot Password recovery before unlinking your only sign-in method.'
      };
    }
    const res = db.prepare('DELETE FROM oauth_accounts WHERE user_id = ? AND provider = ?').run(userId, provider);
    if (Number(res.changes) === 0) return { ok: false, error: 'Connected account not found.' };
    return { ok: true };
  },

  createVerificationToken(userId: string, ttlHours = 24): string {
    const id = `ver_${uuidv4().slice(0, 10)}`;
    const rawToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, used)
      VALUES (?, ?, ?, ?, 0)
    `).run(id, userId, hashToken(rawToken), expiresAt);

    return rawToken;
  },

  consumeVerificationToken(rawToken: string): boolean {
    const row = db
      .prepare('SELECT * FROM email_verification_tokens WHERE token_hash = ? AND used = 0')
      .get(hashToken(rawToken)) as { id: string; user_id: string; expires_at: string } | undefined;

    if (!row) return false;
    if (new Date(row.expires_at).getTime() <= Date.now()) return false;

    this.markEmailVerified(row.user_id);
    db.prepare('UPDATE email_verification_tokens SET used = 1 WHERE id = ?').run(row.id);
    return true;
  },

  getSettings(userId: string) {
    const row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId) as any;
    if (!row) {
      return {
        defaultProvider: 'auto',
        apiKeys: { gemini: false, openai: false, anthropic: false },
        rawApiKeys: {},
        preferences: { reducedMotion: false, editorTheme: 'light', autoSave: true },
        connectedAccounts: {}
      };
    }
    const keys = JSON.parse(row.api_keys_json || '{}');
    return {
      defaultProvider: row.default_provider || 'auto',
      apiKeys: {
        gemini: Boolean(keys.gemini),
        openai: Boolean(keys.openai),
        anthropic: Boolean(keys.anthropic)
      },
      rawApiKeys: keys,
      preferences: JSON.parse(row.preferences_json || '{}'),
      connectedAccounts: JSON.parse(row.connected_accounts_json || '{}')
    };
  },

  saveSettings(
    userId: string,
    payload: {
      defaultProvider?: string;
      apiKeys?: Record<string, string>;
      preferences?: Record<string, any>;
      connectedAccounts?: Record<string, any>;
    }
  ) {
    const existing = this.getSettings(userId);
    const mergedKeys = {
      ...existing.rawApiKeys,
      ...(payload.apiKeys?.gemini !== undefined ? (payload.apiKeys.gemini ? { gemini: payload.apiKeys.gemini } : {}) : {}),
      ...(payload.apiKeys?.openai !== undefined ? (payload.apiKeys.openai ? { openai: payload.apiKeys.openai } : {}) : {}),
      ...(payload.apiKeys?.anthropic !== undefined
        ? payload.apiKeys.anthropic
          ? { anthropic: payload.apiKeys.anthropic }
          : {}
        : {})
    };
    const mergedPrefs = { ...existing.preferences, ...(payload.preferences || {}) };
    const mergedAccounts = { ...existing.connectedAccounts, ...(payload.connectedAccounts || {}) };
    const provider = payload.defaultProvider || existing.defaultProvider || 'auto';

    db.prepare(`
      INSERT INTO user_settings (user_id, default_provider, api_keys_json, preferences_json, connected_accounts_json)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        default_provider = excluded.default_provider,
        api_keys_json = excluded.api_keys_json,
        preferences_json = excluded.preferences_json,
        connected_accounts_json = excluded.connected_accounts_json
    `).run(userId, provider, JSON.stringify(mergedKeys), JSON.stringify(mergedPrefs), JSON.stringify(mergedAccounts));

    return this.getSettings(userId);
  }
};
