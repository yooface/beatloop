import type { NextFunction, Request, Response } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import { getSystemSettings } from './system-settings.service';

type QuotaKind = 'guest' | 'free_user';

export interface FreeQuotaStatus {
  kind: QuotaKind;
  limit: number;
  used: number;
  remaining: number;
  resetAt: string;
}

const usageByKey = new Map<string, { day: string; used: number }>();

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

async function quotaLimit(req: Request) {
  const settings = await getSystemSettings();
  return req.user?.userId ? settings.freeUserDailyGenerationLimit : settings.guestDailyGenerationLimit;
}

function readUsed(key: string) {
  const today = dayKey();
  const record = usageByKey.get(key);
  if (!record || record.day !== today) return 0;
  return record.used;
}

function setUsed(key: string, used: number) {
  usageByKey.set(key, { day: dayKey(), used });
}

export async function getFreeQuotaStatus(req: Request): Promise<FreeQuotaStatus> {
  const key = quotaKey(req);
  const limit = await quotaLimit(req);
  const used = Math.min(readUsed(key), limit);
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
    setUsed(key, status.used + 1);
    next();
  } catch (error) {
    next(error);
  }
}
