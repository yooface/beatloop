import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import dayjs from 'dayjs';
import type { GenerationRequest, GenerationResponse } from '../types/composition';
import { validateGenerateRequest } from '../middleware/request-validator';
import { authOptional } from '../middleware/auth-jwt';
import {
  buildPrompts,
  parseCompositionPlan,
  buildRetryMessage,
  ParseError,
  createProviderFromModel,
  getModelById,
} from '../services/ai';
import { compileCompositionToMidi, generateFileName } from '../services/midi-compiler.service';
import { drumPatternService } from '../services/drum-pattern.service';
import { cacheService } from '../services/cache.service';
import { getPool } from '../db/connection';
import { config } from '../config';
import { anonymousGenerationIpDailyLimit, generationRateLimit } from '../middleware/rate-limits';
import { getSystemSettings } from '../services/system-settings.service';
import { estimateDeepSeekCost, mergeUsage } from '../services/ai/usage-cost';
import { freeGenerationQuota } from '../services/free-quota.service';
import { calculateVelocityNormalizationGain, normalizeCompositionVelocity } from '../services/velocity-normalizer.service';
import { enforceCreativeInstrumentIntent } from '../services/creative-intent.service';

const router = Router();

function logGenerate(id: string, message: string, data?: Record<string, unknown>) {
  const suffix = data ? ` ${JSON.stringify(data)}` : '';
  console.log(`[Generate:${id}] ${message}${suffix}`);
}

function logGenerateError(id: string, message: string, err: unknown, data?: Record<string, unknown>) {
  const error = err instanceof Error
    ? { name: err.name, message: err.message, stack: err.stack?.split('\n').slice(0, 6).join('\n') }
    : { message: String(err) };
  console.error(`[Generate:${id}] ${message}`, { ...data, error });
}

function isDeepSeekModel(providerName: string, model: string, modelInfo?: Awaited<ReturnType<typeof getModelById>> | null) {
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

function validateDownloadPlan(plan: any): string | null {
  const tracks = Array.isArray(plan?.tracks) ? plan.tracks : [];
  const bars = Number(plan?.meta?.bars || 0);
  if (!tracks.length) return 'Invalid composition plan';
  if (!Number.isFinite(bars) || bars < 1 || bars > 64) return 'bars must be 1-64';
  if (tracks.length > 32) return 'too many tracks';

  let noteCount = 0;
  for (const track of tracks) {
    const notes = Array.isArray(track?.notes) ? track.notes : [];
    if (notes.length > 1200) return 'too many notes in one track';
    noteCount += notes.length;
    if (noteCount > 8000) return 'too many notes';
  }
  return null;
}

router.post('/', authOptional, generationRateLimit, anonymousGenerationIpDailyLimit, freeGenerationQuota, validateGenerateRequest, async (req, res, next) => {
  const startTime = Date.now();
  const requestId = uuidv4().slice(0, 8);
  const genRequest = req.body as GenerationRequest;

  try {
    logGenerate(requestId, 'Request received', {
      style: genRequest.style,
      subStyle: genRequest.subStyle,
      key: genRequest.key,
      bpm: genRequest.bpm,
      bars: genRequest.bars,
      modelId: genRequest.modelId,
      userId: req.user?.userId ?? null,
    });

    const prompts = await buildPrompts(genRequest);
    logGenerate(requestId, 'Prompts built', {
      systemChars: prompts.systemPrompt.length,
      userChars: prompts.userPrompt.length,
      maxTokens: prompts.maxTokens,
      temperature: prompts.temperature,
    });

    if (config.debugSavePrompts) {
      try {
        const promptDir = join(__dirname, '../../../debug/prompts');
        mkdirSync(promptDir, { recursive: true });
        const ts = dayjs().format('MM-DD_HH-mm-ss');
        const fileName = `${genRequest.subStyle}_${genRequest.key.replace(/\s+/g, '-')}_${genRequest.bpm}bpm_${ts}.txt`;
        const modelInfo = await getModelById(genRequest.modelId, req.user?.userId);
        const content = [
          '='.repeat(60),
          `Style: ${genRequest.style} > ${genRequest.subStyle}`,
          `Key: ${genRequest.key}  BPM: ${genRequest.bpm}  Bars: ${genRequest.bars}`,
          `Model: ${modelInfo?.name || 'unknown'} (${modelInfo?.provider || '?'}/${modelInfo?.model_id || '?'})`,
          '='.repeat(60),
          '',
          '--- SYSTEM PROMPT ---',
          '',
          prompts.systemPrompt,
          '',
          '--- USER PROMPT ---',
          '',
          prompts.userPrompt,
        ].join('\n');
        writeFileSync(join(promptDir, fileName), content, 'utf-8');
        logGenerate(requestId, 'Prompt saved', { file: `debug/prompts/${fileName}` });
      } catch (err) {
        logGenerateError(requestId, 'Prompt save failed', err);
      }
    }

    const modelInfo = await getModelById(genRequest.modelId, req.user?.userId);
    logGenerate(requestId, 'Model resolved', {
      modelName: modelInfo?.name || null,
      provider: modelInfo?.provider || null,
      model: modelInfo?.model_id || null,
      endpoint: modelInfo?.endpoint_url || null,
    });

    const provider = await createProviderFromModel(genRequest.modelId, req.user?.userId);
    logGenerate(requestId, 'Provider created', {
      provider: provider.providerName,
      model: provider.model,
    });

    let compositionPlan;
    let tokensUsed: number | undefined;
    let usage;

    try {
      logGenerate(requestId, 'AI call start');
      const response = await provider.generate(prompts);
      tokensUsed = (tokensUsed || 0) + (response.tokensUsed || 0);
      usage = mergeUsage(usage, response.usage);
      logGenerate(requestId, 'AI call completed', {
        provider: provider.providerName,
        model: response.model,
        finishReason: response.finishReason,
        tokensUsed: response.tokensUsed ?? null,
        textChars: response.text.length,
      });

      logGenerate(requestId, 'Parse start');
      compositionPlan = parseCompositionPlan(response.text);
      logGenerate(requestId, 'Parse completed', {
        tracks: compositionPlan.tracks?.length ?? 0,
        chords: compositionPlan.chordProgression?.length ?? 0,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : '';
      const isReasoningExhaustion = errMsg.includes('推理模型') || errMsg.includes('Reasoning model exhausted tokens');

      if (isReasoningExhaustion) {
        logGenerateError(requestId, 'Reasoning model exhausted tokens, retrying with 32768 max_tokens', err);
        try {
          const response = await provider.generate({ ...prompts, maxTokens: 32768 });
          tokensUsed = (tokensUsed || 0) + (response.tokensUsed || 0);
          usage = mergeUsage(usage, response.usage);
          logGenerate(requestId, 'Reasoning retry AI call completed', {
            provider: provider.providerName,
            model: response.model,
            finishReason: response.finishReason,
            tokensUsed: response.tokensUsed ?? null,
            textChars: response.text.length,
          });
          logGenerate(requestId, 'Reasoning retry parse start');
          compositionPlan = parseCompositionPlan(response.text);
          logGenerate(requestId, 'Reasoning retry parse completed', {
            tracks: compositionPlan.tracks?.length ?? 0,
            chords: compositionPlan.chordProgression?.length ?? 0,
          });
        } catch (retryErr) {
          logGenerateError(requestId, 'Reasoning retry failed', retryErr);
          throw retryErr;
        }
      } else if (err instanceof ParseError && err.recoverable) {
        logGenerateError(requestId, 'Parse failed with recoverable error, retrying AI with validation feedback', err);
        const retryPrompt = buildRetryMessage(prompts.userPrompt, err.message);
        const retryResponse = await provider.generate({ ...prompts, userPrompt: retryPrompt });
        tokensUsed = (tokensUsed || 0) + (retryResponse.tokensUsed || 0);
        usage = mergeUsage(usage, retryResponse.usage);
        logGenerate(requestId, 'Validation retry AI call completed', {
          provider: provider.providerName,
          model: retryResponse.model,
          finishReason: retryResponse.finishReason,
          tokensUsed: retryResponse.tokensUsed ?? null,
          textChars: retryResponse.text.length,
        });
        logGenerate(requestId, 'Validation retry parse start');
        compositionPlan = parseCompositionPlan(retryResponse.text);
        logGenerate(requestId, 'Validation retry parse completed', {
          tracks: compositionPlan.tracks?.length ?? 0,
          chords: compositionPlan.chordProgression?.length ?? 0,
        });
      } else {
        logGenerateError(requestId, 'AI or parse failed without retry', err);
        throw err;
      }
    }

    compositionPlan.meta = {
      ...compositionPlan.meta,
      style: genRequest.style,
      subStyle: genRequest.subStyle,
      bpm: genRequest.bpm,
      key: genRequest.key,
      bars: genRequest.bars,
      ppq: 480,
    };
    // 由请求侧保存创作意图，避免模型自行生成的描述与实际用户选择不一致。
    compositionPlan.creativeIntent = genRequest.creativeIntent;
    enforceCreativeInstrumentIntent(compositionPlan, genRequest.creativeIntent);

    try {
      const drumNotes = await drumPatternService.compileAllDrums(compositionPlan.meta.subStyle, compositionPlan.meta.bars);
      const drumTypes = new Set(['kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit', 'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc']);
      const drumCounts: Record<string, number> = {};
      const existingTypes = new Set((compositionPlan.tracks as any[]).map(track => track.type));
      for (const track of compositionPlan.tracks as any[]) {
        if (drumTypes.has(track.type) && drumNotes.has(track.type)) {
          track.notes = drumNotes.get(track.type);
          drumCounts[track.type] = track.notes?.length || 0;
        }
      }
      for (const [type, notes] of drumNotes.entries()) {
        if (!drumTypes.has(type) || existingTypes.has(type)) continue;
        (compositionPlan.tracks as any[]).push({
          name: type === 'oh' ? 'Open Hat' : type === '808' ? '808' : type.charAt(0).toUpperCase() + type.slice(1),
          type,
          kind: 'drum',
          midiChannel: 9,
          role: 'rhythm',
          importance: type === 'kick' || type === 'snare' || type === 'hihat' ? 'primary' : 'support',
          density: notes.length > compositionPlan.meta.bars * 6 ? 'dense' : notes.length > compositionPlan.meta.bars * 3 ? 'medium' : 'sparse',
          behavior: 'Generated from uploaded drum MIDI kit part.',
          notes,
        });
        drumCounts[type] = notes.length;
      }
      logGenerate(requestId, 'Drum templates merged', drumCounts);
    } catch (err) {
      logGenerateError(requestId, 'Drum template merge failed; preview will use AI notes fallback', err);
    }

    if (config.debugSavePrompts) {
      try {
        writeFileSync(join(__dirname, '../../../last_plan.json'), JSON.stringify(compositionPlan, null, 2), 'utf-8');
        logGenerate(requestId, 'Plan saved', { file: 'last_plan.json' });
      } catch (err) {
        logGenerateError(requestId, 'Plan save failed', err);
      }
    }

    const velocityNormalizationGain = calculateVelocityNormalizationGain(compositionPlan);
    normalizeCompositionVelocity(compositionPlan);

    logGenerate(requestId, 'MIDI compile start');
    const compileResult = await compileCompositionToMidi(compositionPlan);
    logGenerate(requestId, 'MIDI compile completed', {
      trackCount: compileResult.trackCount,
      totalNotes: compileResult.totalNotes,
      bytes: compileResult.midiBuffer.length,
    });

    const fileName = generateFileName(compositionPlan);

    if (config.debugSavePrompts) {
      try {
        writeFileSync(join(__dirname, '../../../last_generated.mid'), compileResult.midiBuffer);
        logGenerate(requestId, 'MIDI saved', { file: 'last_generated.mid' });
      } catch (err) {
        logGenerateError(requestId, 'MIDI save failed', err);
      }
    }

    const id = `gen_${uuidv4().slice(0, 8)}`;
    const settings = await getSystemSettings();
    const estimatedCost = isDeepSeekModel(provider.providerName, provider.model, modelInfo)
      ? estimateDeepSeekCost(usage, settings, provider.model)
      : undefined;
    const generationMeta = {
      provider: provider.providerName,
      model: provider.model,
      tokensUsed,
      usage,
      estimatedCost,
      generationTimeMs: Date.now() - startTime,
      trackCount: compileResult.trackCount,
      totalNotes: compileResult.totalNotes,
      velocityNormalizationGain: Number(velocityNormalizationGain.toFixed(3)),
    };
    compositionPlan.generationMeta = generationMeta;

    cacheService.set(id, {
      compositionPlan,
      midiBuffer: compileResult.midiBuffer,
      fileName,
      meta: generationMeta,
      createdAt: Date.now(),
    });

    if (req.user) {
      try {
        await getPool().query(
          `INSERT INTO generation_history (user_id, style, sub_style, \`key\`, bpm, bars, model_name, model_id, generation_type, composition_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            req.user.userId,
            genRequest.style,
            genRequest.subStyle,
            genRequest.key,
            genRequest.bpm,
            genRequest.bars,
            modelInfo?.name || '',
            genRequest.modelId,
            'beat',
            JSON.stringify(compositionPlan),
          ],
        );
        logGenerate(requestId, 'History saved');
      } catch (err) {
        logGenerateError(requestId, 'History save failed', err);
      }
    }

    const response: GenerationResponse = {
      id,
      compositionPlan,
      fileName,
      meta: generationMeta,
    };

    await res.locals.consumeFreeGenerationQuota?.();

    logGenerate(requestId, 'Request completed', {
      id,
      fileName,
      elapsedMs: Date.now() - startTime,
      tokensUsed: tokensUsed ?? null,
    });
    res.json(response);
  } catch (err) {
    logGenerateError(requestId, 'Request failed', err, {
      elapsedMs: Date.now() - startTime,
    });
    next(err);
  }
});

router.get('/:id', (req, res) => {
  const cached = cacheService.get(req.params.id);
  if (!cached) {
    res.status(404).json({ error: 'Generation not found or expired. Please regenerate.' });
    return;
  }
  res.json({
    id: req.params.id,
    compositionPlan: cached.compositionPlan,
    fileName: cached.fileName,
    meta: cached.meta,
  });
});

router.post('/download-from-json', async (req, res) => {
  try {
    const plan = req.body.compositionPlan;
    const validationError = validateDownloadPlan(plan);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const normalizedPlan = normalizeCompositionVelocity(plan);
    const compileResult = await compileCompositionToMidi(normalizedPlan);
    const fileName = generateFileName(normalizedPlan);

    res.setHeader('Content-Type', 'audio/midi');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.send(compileResult.midiBuffer);
  } catch (err) {
    console.error('[Generate] download-from-json error:', err);
    res.status(500).json({ error: 'MIDI 生成失败' });
  }
});

router.get('/:id/download', (req, res) => {
  const cached = cacheService.get(req.params.id);
  if (!cached) {
    res.status(404).json({ error: 'Generation not found or expired. Please regenerate.' });
    return;
  }
  res.setHeader('Content-Type', 'audio/midi');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(cached.fileName)}"`);
  res.send(cached.midiBuffer);
});

export default router;
