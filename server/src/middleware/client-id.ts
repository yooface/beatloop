import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { config } from '../config';

const COOKIE_NAME = 'beat_anon_id';
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

declare global {
  namespace Express {
    interface Request {
      anonClientId?: string;
    }
  }
}

function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  return header.split(';').reduce<Record<string, string>>((cookies, part) => {
    const [rawKey, ...rawValue] = part.trim().split('=');
    if (!rawKey || rawValue.length === 0) return cookies;
    cookies[rawKey] = decodeURIComponent(rawValue.join('='));
    return cookies;
  }, {});
}

function isValidClientId(value?: string) {
  return Boolean(value && /^[a-f0-9-]{36}$/i.test(value));
}

export function clientIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const existing = cookies[COOKIE_NAME];
  const clientId = isValidClientId(existing) ? existing! : randomUUID();

  req.anonClientId = clientId;

  if (clientId !== existing) {
    res.cookie(COOKIE_NAME, clientId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: ONE_YEAR_MS,
      path: '/',
    });
  }

  next();
}
