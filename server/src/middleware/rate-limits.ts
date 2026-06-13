import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { getSystemSettings } from '../services/system-settings.service';

function clientIp(req: Request) {
  return ipKeyGenerator(req.ip || req.socket.remoteAddress || 'unknown');
}

function userOrClientKey(req: Request) {
  if (req.user?.userId) return `user:${req.user.userId}`;
  return `anon:${req.anonClientId || 'no-cookie'}:${clientIp(req)}`;
}

function anonymousClientKey(req: Request) {
  return `anon:${req.anonClientId || 'no-cookie'}:${clientIp(req)}`;
}

function anonymousIpKey(req: Request) {
  return `anon-ip:${clientIp(req)}`;
}

const standardHeaders = 'draft-8' as const;

export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders,
  legacyHeaders: false,
  keyGenerator: userOrClientKey,
  message: { error: '请求过于频繁，请稍后再试。', recoverable: true },
});

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders,
  legacyHeaders: false,
  keyGenerator: anonymousIpKey,
  message: { error: '登录尝试过于频繁，请稍后再试。', recoverable: true },
});

export const verificationCodeRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 3,
  standardHeaders,
  legacyHeaders: false,
  keyGenerator: anonymousIpKey,
  message: { error: '验证码发送过于频繁，请稍后再试。', recoverable: true },
});

export const generationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: (req) => req.user?.userId ? 30 : 6,
  standardHeaders,
  legacyHeaders: false,
  keyGenerator: userOrClientKey,
  message: { error: '生成请求过于频繁，请稍后再试。', recoverable: true },
});

export const anonymousGenerationDailyLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: async () => (await getSystemSettings()).guestDailyGenerationLimit,
  standardHeaders,
  legacyHeaders: false,
  skip: (req) => Boolean(req.user?.userId),
  keyGenerator: anonymousClientKey,
  message: { error: '游客每日生成次数已用完，请登录后继续生成。', recoverable: false },
});

export const freeUserGenerationDailyLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: async () => (await getSystemSettings()).freeUserDailyGenerationLimit,
  standardHeaders,
  legacyHeaders: false,
  skip: (req) => !req.user?.userId,
  keyGenerator: (req) => `free-user:${req.user!.userId}`,
  message: { error: '今日免费生成次数已用完。', recoverable: false },
});

export const anonymousGenerationIpDailyLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: async () => Math.max(1, (await getSystemSettings()).guestDailyGenerationLimit * 20),
  standardHeaders,
  legacyHeaders: false,
  skip: (req) => Boolean(req.user?.userId),
  keyGenerator: anonymousIpKey,
  message: { error: '当前网络的游客生成次数过多，请稍后再试或登录后继续生成。', recoverable: false },
});
