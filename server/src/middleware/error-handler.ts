// Global error handler middleware
import type { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error(`[Error] ${err.name}: ${err.message}`);
  const isProduction = process.env.NODE_ENV === 'production';

  if (err.message.startsWith('AI_')) {
    res.status(502).json({ error: err.message, recoverable: true });
    return;
  }

  if (err.message.includes('timeout') || err.message.includes('Timeout')) {
    res.status(504).json({ error: 'Generation timed out. Please try again or reduce the bar count.', recoverable: true });
    return;
  }

  if (err.message.includes('rate') || err.message.includes('Rate limit')) {
    res.status(429).json({ error: 'AI provider rate limit reached. Please wait a moment and try again.', recoverable: true });
    return;
  }

  if (err.message.includes('auth') || err.message.includes('api key') || err.message.includes('unauthorized') || err.message.includes('401')) {
    res.status(401).json({ error: 'Invalid API key. Please check your credentials.', recoverable: false });
    return;
  }

  res.status(500).json({
    error: isProduction ? '服务器开了点小差，请稍后再试。' : (err.message || 'Internal server error'),
    recoverable: true,
  });
}
