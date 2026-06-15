import type { Request, Response, NextFunction } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { config } from '../config';

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const key = typeof req.headers['x-admin-key'] === 'string' ? req.headers['x-admin-key'] : '';
  if (!config.adminKey || !safeEqual(key, config.adminKey)) {
    res.status(401).json({ error: 'Unauthorized. Provide valid admin key.' });
    return;
  }
  next();
}
