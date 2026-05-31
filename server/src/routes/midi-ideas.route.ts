import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { MidiIdeaGenerateRequest, MidiIdeaGenerateResponse } from '../types/midi-ideas';
import { attachMidiToIdeas, generateMidiIdeas, midiIdeaToPlan } from '../services/midi-ideas.service';
import { createProviderFromModel, getModelById } from '../services/ai';
import { getPool } from '../db/connection';
import { authOptional } from '../middleware/auth-jwt';

const router = Router();

function validateRequest(body: Partial<MidiIdeaGenerateRequest>): string[] {
  const errors: string[] = [];
  if (!body.style || typeof body.style !== 'string') errors.push('style is required');
  if (!body.subStyle || typeof body.subStyle !== 'string') errors.push('subStyle is required');
  if (body.key !== undefined && typeof body.key !== 'string') errors.push('key must be a string');
  if (!body.bpm || typeof body.bpm !== 'number' || body.bpm < 40 || body.bpm > 200) errors.push('bpm must be 40-200');
  if (!body.bars || typeof body.bars !== 'number' || body.bars < 1 || body.bars > 16) errors.push('bars must be 1-16');
  if (body.count !== undefined && (typeof body.count !== 'number' || body.count < 1 || body.count > 12)) errors.push('count must be 1-12');
  if (body.loopType !== undefined && !['hook_melody', 'arp_loop', 'chord_melody', 'mixed_batch'].includes(body.loopType)) errors.push('loopType is invalid');
  if (!body.modelId || typeof body.modelId !== 'number') errors.push('modelId is required');
  return errors;
}

router.post('/generate', authOptional, async (req, res, next) => {
  const startTime = Date.now();
  const batchId = `ideas_${uuidv4().slice(0, 8)}`;
  const body = req.body as Partial<MidiIdeaGenerateRequest>;
  const errors = validateRequest(body);

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  const request = {
    style: body.style!,
    subStyle: body.subStyle!,
    key: body.key,
    bpm: body.bpm!,
    bars: body.bars!,
    count: body.count,
    loopType: body.loopType || 'mixed_batch',
    modelId: body.modelId!,
  };

  try {
    console.log(`[MidiIdeas:${batchId}] Request received`, {
      style: request.style,
      subStyle: request.subStyle,
      key: request.key || null,
      bpm: request.bpm,
      bars: request.bars,
      count: request.count || 8,
      loopType: request.loopType,
      modelId: request.modelId,
    });

    const [provider, modelInfo] = await Promise.all([
      createProviderFromModel(request.modelId),
      getModelById(request.modelId),
    ]);
    const generated = await generateMidiIdeas(provider, request);
    const ideas = await attachMidiToIdeas(generated.ideas, request);
    const generationMeta: MidiIdeaGenerateResponse['meta'] = {
      provider: provider.providerName,
      model: provider.model,
      tokensUsed: generated.tokensUsed,
      generationTimeMs: Date.now() - startTime,
    };

    if (req.user) {
      try {
        const pool = getPool();
        for (const idea of ideas) {
          const plan = midiIdeaToPlan(idea, request, generationMeta);
          await pool.query(
            `INSERT INTO generation_history (user_id, style, sub_style, \`key\`, bpm, bars, model_name, model_id, generation_type, batch_id, composition_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              req.user.userId,
              request.style,
              request.subStyle,
              idea.key,
              idea.bpm,
              idea.bars,
              modelInfo?.name || provider.model,
              request.modelId,
              'idea',
              batchId,
              JSON.stringify(plan),
            ],
          );
        }
        console.log(`[MidiIdeas:${batchId}] History saved`, { count: ideas.length });
      } catch (err) {
        console.error(`[MidiIdeas:${batchId}] History save failed`, err);
      }
    }

    const response: MidiIdeaGenerateResponse = {
      batchId,
      ideas,
      meta: generationMeta,
    };

    console.log(`[MidiIdeas:${batchId}] Completed`, {
      ideas: ideas.length,
      elapsedMs: response.meta.generationTimeMs,
      tokensUsed: response.meta.tokensUsed ?? null,
    });

    res.json(response);
  } catch (err) {
    console.error(`[MidiIdeas:${batchId}] Failed`, err);
    next(err);
  }
});

export default router;
