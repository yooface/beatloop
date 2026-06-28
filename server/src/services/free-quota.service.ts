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

export interface UserQuotaStatus extends FreeQuotaStatus {
  customLimit: number | null;
  inheritsSystemLimit: boolean;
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
  if (!req.user?.userId) return settings.guestDailyGenerationLimit;

  const [[user]] = await getPool().query(
    'SELECT daily_generation_limit_override FROM users WHERE id = ?',
    [req.user.userId],
  ) as any;
  const customLimit = user?.daily_generation_limit_override;
  return customLimit === null || customLimit === undefined
    ? settings.freeUserDailyGenerationLimit
    : Math.max(0, Number(customLimit) || 0);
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

export async function consumeFreeQuota(req: Request) {
  await incrementUsed(quotaKey(req));
}

export async function getFreeQuotaStatus(req: Request): Promise<FreeQuotaStatus> {
  const key = quotaKey(req);
  const limit = await quotaLimit(req);
  const used = await readUsed(key);
  return {
    kind: req.user?.userId ? 'free_user' : 'guest',
    limit,
    used,
    remaining: Math.max(0, limit - used),
    resetAt: nextResetAt(),
  };
}

export async function getUserQuotaStatus(userId: number): Promise<UserQuotaStatus> {
  const settings = await getSystemSettings();
  const [[user]] = await getPool().query(
    'SELECT daily_generation_limit_override FROM users WHERE id = ?',
    [userId],
  ) as any;
  const rawCustomLimit = user?.daily_generation_limit_override;
  const customLimit = rawCustomLimit === null || rawCustomLimit === undefined
    ? null
    : Math.max(0, Number(rawCustomLimit) || 0);
  const limit = customLimit ?? settings.freeUserDailyGenerationLimit;
  const used = await readUsed(`free-user:${userId}`);

  return {
    kind: 'free_user',
    limit,
    used,
    remaining: Math.max(0, limit - used),
    resetAt: nextResetAt(),
    customLimit,
    inheritsSystemLimit: customLimit === null,
  };
}

export async function freeGenerationQuota(req: Request, res: Response, next: NextFunction) {
  try {
    const status = await getFreeQuotaStatus(req);
    if (status.remaining <= 0) {
      res.status(429).json({
        error: status.kind === 'guest'
          ? '游客每日生成额度已用完，请登录后继续生成。'
          : '今日剩余生成额度已用完。',
        recoverable: false,
        quota: status,
      });
      return;
    }
    let consumed = false;
    res.locals.consumeFreeGenerationQuota = async () => {
      if (consumed) return;
      consumed = true;
      await consumeFreeQuota(req);
    };
    next();
  } catch (error) {
    next(error);
  }
}
