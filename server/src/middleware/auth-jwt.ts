import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { getPool } from '../db/connection';

export interface AuthUser { userId: number; email: string; }

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

async function isActiveUser(payload: AuthUser) {
  const [[row]] = await getPool().query(
    'SELECT id FROM users WHERE id = ? AND email = ? AND is_active = 1',
    [payload.userId, payload.email],
  ) as any;
  return Boolean(row);
}

export async function authJWT(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: '请先登录' });
    return;
  }

  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as AuthUser;
    if (!await isActiveUser(payload)) {
      res.status(401).json({ error: '账号不可用，请重新登录' });
      return;
    }
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: '登录已过期，请重新登录' });
  }
}

/** Optional auth — sets req.user if token present, but doesn't reject */
export async function authOptional(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), config.jwtSecret) as AuthUser;
      if (await isActiveUser(payload)) req.user = payload;
    } catch { /* ignore */ }
  }
  next();
}
