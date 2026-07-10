// Simple request validation middleware
import type { Request, Response, NextFunction } from 'express';
import type { GenerationRequest } from '../types/composition';
import { validateCreativeIntent } from '../services/creative-intent.service';

export function validateGenerateRequest(req: Request, res: Response, next: NextFunction): void {
  const body = req.body as Partial<GenerationRequest>;
  const errors: string[] = [];

  if (!body.style || typeof body.style !== 'string') {
    errors.push('style is required');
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
  if (!body.modelId || typeof body.modelId !== 'number') {
    errors.push('modelId must be a number (select a valid AI model)');
  }

  errors.push(...validateCreativeIntent(body.creativeIntent));

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  next();
}
