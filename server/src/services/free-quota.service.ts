import type { NextFunction, Request, Response } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import { getSystemSettings } from './system-settings.service';
import { getPool } from '../db/connection';

type QuotaKind = 'guest' | 'free_user';

export interface FreeQuotaStatus {
  kind: QuotaKind;
  limit: number;
  used: number;
  remaining: number;
  resetAt: string;
}

function clientIp(req: Request) {
  return ipKeyGenerator(req.ip || req.socket.remoteAddress || 'unknown');
}

function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function nextResetAt() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

function quotaKey(req: Request) {
  if (req.user?.userId) return `free-user:${req.user.userId}`;
  return `guest:${req.anonClientId || 'no-cookie'}:${clientIp(req)}`;
}

export async function ensureFreeQuotaTable() {
  await getPool().query(`CREATE TABLE IF NOT EXISTS free_generation_usage (
    subject_key VARCHAR(160) NOT NULL,
    usage_date DATE NOT NULL,
    used INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (subject_key, usage_date)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

async function quotaLimit(req: Request) {
  const settings = await getSystemSettings();
  return req.user?.userId ? settings.freeUserDailyGenerationLimit : settings.guestDailyGenerationLimit;
}

async function readUsed(key: string) {
  await ensureFreeQuotaTable();
  const [[row]] = await getPool().query(
    'SELECT used FROM free_generation_usage WHERE subject_key = ? AND usage_date = ?',
    [key, dayKey()],
  ) as any;
  return Math.max(0, Number(row?.used) || 0);
}

async function incrementUsed(key: string) {
  await ensureFreeQuotaTable();
  await getPool().query(
    `INSERT INTO free_generation_usage (subject_key, usage_date, used)
     VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE used = used + 1`,
    [key, dayKey()],
  );
}

export async function getFreeQuotaStatus(req: Request): Promise<FreeQuotaStatus> {
  const key = quotaKey(req);
  const limit = await quotaLimit(req);
  const used = Math.min(await readUsed(key), limit);
  return {
    kind: req.user?.userId ? 'free_user' : 'guest',
    limit,
    used,
    remaining: Math.max(0, limit - used),
    resetAt: nextResetAt(),
  };
}

export async function freeGenerationQuota(req: Request, res: Response, next: NextFunction) {
  try {
    const key = quotaKey(req);
    const status = await getFreeQuotaStatus(req);
    if (status.remaining <= 0) {
      res.status(429).json({
        error: status.kind === 'guest'
          ? '游客每日生成次数已用完，请登录后继续生成。'
          : '今日免费生成次数已用完。',
        recoverable: false,
        quota: status,
      });
      return;
    }
    await incrementUsed(key);
    next();
  } catch (error) {
    next(error);
  }
}
