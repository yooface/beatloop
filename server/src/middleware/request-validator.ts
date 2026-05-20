// Simple request validation middleware
import type { Request, Response, NextFunction } from 'express';
import type { GenerationRequest } from '../types/composition';

export function validateGenerateRequest(req: Request, res: Response, next: NextFunction): void {
  const body = req.body as Partial<GenerationRequest>;
  const errors: string[] = [];

  if (!body.style || !['boom-bap', 'trap'].includes(body.style)) {
    errors.push('style must be "boom-bap" or "trap"');
  }
  if (!body.subStyle || typeof body.subStyle !== 'string') {
    errors.push('subStyle is required');
  }
  if (!body.key || typeof body.key !== 'string') {
    errors.push('key is required (e.g., "D minor")');
  }
  if (!body.bpm || typeof body.bpm !== 'number' || body.bpm < 40 || body.bpm > 200) {
    errors.push('bpm must be a number between 40 and 200');
  }
  if (!body.bars || typeof body.bars !== 'number' || body.bars < 1 || body.bars > 32) {
    errors.push('bars must be a number between 1 and 32');
  }
  if (!body.provider || !['claude', 'openai', 'compatible'].includes(body.provider)) {
    errors.push('provider must be "claude", "openai", or "compatible"');
  }
  if (!body.apiKey || typeof body.apiKey !== 'string') {
    errors.push('apiKey is required');
  }

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
}
