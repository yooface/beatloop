import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import dayjs from 'dayjs';
import type { GenerationRequest, GenerationResponse } from '../types/composition';
import { validateGenerateRequest } from '../middleware/request-validator';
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
import { config } from '../config';
import { mergeUsage } from '../services/ai/usage-cost';
import { calculateVelocityNormalizationGain, normalizeCompositionVelocity } from '../services/velocity-normalizer.service';
import { enforceCreativeInstrumentIntent } from '../services/creative-intent.service';
import { generationProgressService, readGenerationRequestId } from '../services/generation-progress.service';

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

router.post('/', validateGenerateRequest, async (req, res, next) => {
  const startTime = Date.now();
  const requestId = uuidv4().slice(0, 8);
  res.locals.requestId = requestId;
  const genRequest = req.body as GenerationRequest;
  const progressId = readGenerationRequestId(req.header('x-generation-request-id')) || requestId;
  generationProgressService.start(progressId, 'beat', '正在读取风格、参考 MIDI 与创作参数');

  try {
    logGenerate(requestId, 'Request received', {
      style: genRequest.style,
      subStyle: genRequest.subStyle,
      key: genRequest.key,
      bpm: genRequest.bpm,
      bars: genRequest.bars,
      modelId: genRequest.modelId,
    });

    const prompts = await buildPrompts(genRequest);
    generationProgressService.update(progressId, 'preparing', '正在整理模型上下文与作曲约束');
    logGenerate(requestId, 'Prompts built', {
      systemChars: prompts.systemPrompt.length,
      userChars: prompts.userPrompt.length,
      maxTokens: prompts.maxTokens,
      temperature: prompts.temperature,
    });

    if (config.debugSavePrompts) {
      try {
        const promptDir = join(config.debugDir, 'prompts');
        mkdirSync(promptDir, { recursive: true });
        const ts = dayjs().format('MM-DD_HH-mm-ss');
        const fileName = `${genRequest.subStyle}_${genRequest.key.replace(/\s+/g, '-')}_${genRequest.bpm}bpm_${ts}.txt`;
        const modelInfo = await getModelById(genRequest.modelId);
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

    const modelInfo = await getModelById(genRequest.modelId);
    logGenerate(requestId, 'Model resolved', {
      modelName: modelInfo?.name || null,
      provider: modelInfo?.provider || null,
      model: modelInfo?.model_id || null,
      endpoint: modelInfo?.endpoint_url || null,
    });

    const provider = await createProviderFromModel(genRequest.modelId);
    logGenerate(requestId, 'Provider created', {
      provider: provider.providerName,
      model: provider.model,
    });

    let compositionPlan;
    let tokensUsed: number | undefined;
    let usage;

    try {
      logGenerate(requestId, 'AI call start');
      generationProgressService.update(progressId, 'generating', '模型正在编写和弦、旋律与律动结构');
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
      generationProgressService.update(progressId, 'validating', '正在检查音符、轨道与段落结构');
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
          generationProgressService.update(progressId, 'generating', '模型正在补全推理结果与作曲结构');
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
          generationProgressService.update(progressId, 'validating', '正在检查补全后的音符与轨道结构');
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
        generationProgressService.update(progressId, 'generating', '模型正在按格式反馈修正作曲结果');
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
        generationProgressService.update(progressId, 'validating', '正在检查修正后的音符与段落结构');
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
        writeFileSync(join(config.debugDir, 'last_plan.json'), JSON.stringify(compositionPlan, null, 2), 'utf-8');
        logGenerate(requestId, 'Plan saved', { file: join(config.debugDir, 'last_plan.json') });
      } catch (err) {
        logGenerateError(requestId, 'Plan save failed', err);
      }
    }

    const velocityNormalizationGain = calculateVelocityNormalizationGain(compositionPlan);
    normalizeCompositionVelocity(compositionPlan);

    logGenerate(requestId, 'MIDI compile start');
    generationProgressService.update(progressId, 'compiling', '正在合并鼓组、整理音符并编译 MIDI');
    const compileResult = await compileCompositionToMidi(compositionPlan);
    logGenerate(requestId, 'MIDI compile completed', {
      trackCount: compileResult.trackCount,
      totalNotes: compileResult.totalNotes,
      bytes: compileResult.midiBuffer.length,
    });

    const fileName = generateFileName(compositionPlan);

    if (config.debugSavePrompts) {
      try {
        writeFileSync(join(config.debugDir, 'last_generated.mid'), compileResult.midiBuffer);
        logGenerate(requestId, 'MIDI saved', { file: join(config.debugDir, 'last_generated.mid') });
      } catch (err) {
        logGenerateError(requestId, 'MIDI save failed', err);
      }
    }

    const id = `gen_${uuidv4().slice(0, 8)}`;
    const generationMeta = {
      provider: provider.providerName,
      model: provider.model,
      tokensUsed,
      usage,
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

    const response: GenerationResponse = {
      id,
      compositionPlan,
      fileName,
      meta: generationMeta,
    };

    logGenerate(requestId, 'Request completed', {
      id,
      fileName,
      elapsedMs: Date.now() - startTime,
      tokensUsed: tokensUsed ?? null,
    });
    generationProgressService.update(progressId, 'completed', 'MIDI 已生成，正在打开结果');
    res.json(response);
  } catch (err) {
    generationProgressService.update(progressId, 'failed', '生成未完成，请查看错误详情');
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
