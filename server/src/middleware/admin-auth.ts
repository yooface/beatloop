import type { Request, Response, NextFunction } from 'express';
import { config } from '../config';

export function adminAuth(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers['x-admin-key'] as string;
  if (key !== config.adminKey) {
    res.status(401).json({ error: 'Unauthorized. Provide valid admin key.' });
    return;
  }
  next();
}
