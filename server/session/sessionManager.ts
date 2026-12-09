import crypto from 'node:crypto';
import type { Request, Response } from 'express';

export const SESSION_COOKIE_NAME = 'naskahcv_session';
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex'); // 256-bit cryptographically secure random token
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function isValidSessionTokenFormat(token: string): boolean {
  return /^[a-f0-9]{64}$/i.test(token);
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function readSessionTokenFromRequest(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token || !isValidSessionTokenFormat(token)) {
    return null;
  }
  return token;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

export function attachSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];

  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

export function ensureSession(req: Request, res: Response): {
  token: string;
  tokenHash: string;
  isNew: boolean;
} {
  const existing = readSessionTokenFromRequest(req);
  if (existing) {
    return {
      token: existing,
      tokenHash: hashSessionToken(existing),
      isNew: false,
    };
  }

  const token = generateSessionToken();
  attachSessionCookie(req, res, token);
  return {
    token,
    tokenHash: hashSessionToken(token),
    isNew: true,
  };
}

/**
 * Verifies same-origin or explicit X-Requested-With header on cookie-authenticated mutations
 * to mitigate CSRF without requiring login.
 */
export function verifyMutationOrigin(req: Request): boolean {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'XMLHttpRequest' || requestedWith === 'NaskahCV') {
    return true;
  }

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      const expectedHost = host.split(',')[0].trim().toLowerCase();
      return parsedOrigin.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  // Allow server-to-server/test requests that do not send a browser Origin header
  return !origin;
}
