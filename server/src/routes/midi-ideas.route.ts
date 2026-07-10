import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { MidiIdeaGenerateRequest, MidiIdeaGenerateResponse } from '../types/midi-ideas';
import { attachMidiToIdeas, generateMidiIdeas, midiIdeaToPlan } from '../services/midi-ideas.service';
import { createProviderFromModel, getModelById } from '../services/ai';
import { getPool } from '../db/connection';
import { authOptional } from '../middleware/auth-jwt';
import { listDrumMidiKits, type DrumMidiKit } from '../services/drum-midi-kit.service';
import type { CompositionTrack, NoteEvent, TrackType } from '../types/composition';
import { anonymousGenerationIpDailyLimit, generationRateLimit } from '../middleware/rate-limits';
import { getSystemSettings } from '../services/system-settings.service';
import { estimateDeepSeekCost } from '../services/ai/usage-cost';
import { freeGenerationQuota } from '../services/free-quota.service';
import { validateCreativeIntent } from '../services/creative-intent.service';

const router = Router();

const DRUM_TRACK_LABELS: Record<string, string> = {
  kick: 'Kick',
  '808': '808',
  snare: 'Snare',
  clap: 'Clap',
  hihat: 'Hi-hat',
  oh: 'Open Hat',
  crash: 'Crash',
  perc: 'Perc',
  percussion: 'Percussion',
  cowbell: 'Cowbell',
  tom: 'Tom',
  ride: 'Ride',
  rimshot: 'Rimshot',
  tambourine: 'Tambourine',
  shaker: 'Shaker',
};

function densityFromNoteCount(noteCount: number, bars: number): CompositionTrack['density'] {
  const perBar = noteCount / Math.max(1, bars);
  if (perBar >= 6) return 'dense';
  if (perBar >= 3) return 'medium';
  return 'sparse';
}

function roundBeat(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function compileKitTracks(kit: DrumMidiKit, bars: number): CompositionTrack[] {
  const notesByType = new Map<string, NoteEvent[]>();
  for (const part of kit.parts) {
    const sourceBars = Math.max(1, part.bars);
    const notes = notesByType.get(part.instrument) || [];
    for (let bar = 0; bar < bars; bar += sourceBars) {
      const offset = bar * 4;
      for (const note of part.notesJson) {
        const beat = roundBeat(offset + note.beat);
        if (beat >= bars * 4) continue;
        notes.push({ ...note, beat });
      }
    }
    notesByType.set(part.instrument, notes);
  }

  return [...notesByType.entries()].map(([type, notes]) => ({
    name: DRUM_TRACK_LABELS[type] || type.charAt(0).toUpperCase() + type.slice(1),
    type: type as TrackType,
    kind: 'drum',
    midiChannel: 9,
    role: 'rhythm',
    importance: type === 'kick' || type === '808' || type === 'snare' || type === 'hihat' ? 'primary' : 'support',
    density: densityFromNoteCount(notes.length, bars),
    behavior: `Temporary drum MIDI kit layer: ${kit.name}.`,
    notes: notes.sort((a, b) => a.beat - b.beat),
  }));
}

function isDeepSeekModel(providerName: string, model: string, modelInfo: any) {
  const haystack = [
    providerName,
    model,
    modelInfo?.name,
    modelInfo?.provider,
    modelInfo?.model_id,
    modelInfo?.endpoint_url,
  ].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes('deepseek') || /\bds[-_]/.test(haystack);
}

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
  errors.push(...validateCreativeIntent(body.creativeIntent));
  return errors;
}

router.get('/drum-preview', async (req, res, next) => {
  try {
    const styleId = typeof req.query.styleId === 'string' ? req.query.styleId.trim() : '';
    const bars = Math.max(1, Math.min(16, Number(req.query.bars || 8)));
    if (!styleId) {
      res.status(400).json({ error: 'styleId is required' });
      return;
    }

    const kits = shuffle((await listDrumMidiKits(styleId))
      .filter(kit => kit.enabled && kit.quality === 'curated' && kit.rating >= 4 && kit.parts.length > 0))
      .slice(0, 3);

    if (kits.length === 0) {
      res.json({ kits: [] });
      return;
    }

    res.json({
      kits: kits.map((kit, index) => ({
        id: kit.id,
        name: kit.name,
        label: `鼓组${['一', '二', '三'][index]}`,
        tracks: compileKitTracks(kit, bars),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/generate', authOptional, generationRateLimit, anonymousGenerationIpDailyLimit, freeGenerationQuota, async (req, res, next) => {
  const startTime = Date.now();
  const batchId = `ideas_${uuidv4().slice(0, 8)}`;
  const body = req.body as Partial<MidiIdeaGenerateRequest>;
  const errors = validateRequest(body);

  if (errors.length > 0) {
    res.status(400).json({ error: 'Validation failed', details: errors });
    return;
  }

  try {
    const settings = await getSystemSettings();
    const request = {
      style: body.style!,
      subStyle: body.subStyle!,
      key: body.key,
      bpm: body.bpm!,
      bars: body.bars!,
      count: settings.beatIdeaGenerationCount,
      loopType: body.loopType || 'mixed_batch',
      modelId: body.modelId!,
      creativeIntent: body.creativeIntent,
    };

    console.log(`[MidiIdeas:${batchId}] Request received`, {
      style: request.style,
      subStyle: request.subStyle,
      key: request.key || null,
      bpm: request.bpm,
      bars: request.bars,
      count: request.count || 8,
      loopType: request.loopType,
      modelId: request.modelId,
      creativeIntent: request.creativeIntent || null,
    });

    const [provider, modelInfo] = await Promise.all([
      createProviderFromModel(request.modelId, req.user?.userId),
      getModelById(request.modelId, req.user?.userId),
    ]);
    const generated = await generateMidiIdeas(provider, request);
    const ideas = attachMidiToIdeas(generated.ideas, request);
    const estimatedCost = isDeepSeekModel(provider.providerName, provider.model, modelInfo)
      ? estimateDeepSeekCost(generated.usage, settings, provider.model)
      : undefined;
    const generationMeta: MidiIdeaGenerateResponse['meta'] = {
      provider: provider.providerName,
      model: provider.model,
      tokensUsed: generated.tokensUsed,
      usage: generated.usage,
      estimatedCost,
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
      creativeIntent: request.creativeIntent,
      meta: generationMeta,
    };

    await res.locals.consumeFreeGenerationQuota?.();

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
