// POST /api/generate — orchestrates AI generation + MIDI compilation
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { GenerationRequest, GenerationResponse } from '../types/composition';
import { validateGenerateRequest } from '../middleware/request-validator';
import { authOptional } from '../middleware/auth-jwt';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import dayjs from 'dayjs';
import { createProvider, buildPrompts, parseCompositionPlan, buildRetryMessage, ParseError, createProviderFromModel, getModelById } from '../services/ai';
import { compileCompositionToMidi, generateFileName } from '../services/midi-compiler.service';
import { drumPatternService } from '../services/drum-pattern.service';
import { cacheService } from '../services/cache.service';
import { getPool } from '../db/connection';
import { config } from '../config';

const router = Router();

router.post('/', authOptional, validateGenerateRequest, async (req, res, next) => {
  const startTime = Date.now();
  const genRequest = req.body as GenerationRequest;

  try {
    // 1. Build prompts (async — fetches drum templates from DB)
    const prompts = await buildPrompts(genRequest);

    // 1.5 Debug: save full prompt to disk for optimization iteration
    if (config.debugSavePrompts) {
      try {
        const promptDir = join(__dirname, '../../../debug/prompts');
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
          '─── SYSTEM PROMPT ───',
          '',
          prompts.systemPrompt,
          '',
          '─── USER PROMPT ───',
          '',
          prompts.userPrompt,
        ].join('\n');
        writeFileSync(join(promptDir, fileName), content, 'utf-8');
        console.log(`[Generate] Prompt saved → debug/prompts/${fileName}`);
      } catch { /* debug save failure must not block generation */ }
    }

    // 2. Create AI provider from DB-stored model config
    const provider = await createProviderFromModel(genRequest.modelId);

    // 3. Call AI with retry logic
    let compositionPlan;
    let tokensUsed: number | undefined;

    try {
      const response = await provider.generate(prompts);
      tokensUsed = response.tokensUsed;
      compositionPlan = parseCompositionPlan(response.text);
    } catch (err) {
      // Handle reasoning model token exhaustion — retry with higher budget
      const errMsg = err instanceof Error ? err.message : '';
      if (errMsg.includes('推理模型') && errMsg.includes('耗尽了所有 tokens')) {
        console.log('[Generate] Detected reasoning model exhaustion, retrying with 32768 max_tokens...');
        try {
          const response = await provider.generate({
            ...prompts,
            maxTokens: 32768,
          });
          tokensUsed = (tokensUsed || 0) + (response.tokensUsed || 0);
          compositionPlan = parseCompositionPlan(response.text);
        } catch (retryErr) {
          throw retryErr;
        }
      } else if (err instanceof ParseError && err.recoverable) {
        // Retry once with error feedback for validation failures
        const retryPrompt = buildRetryMessage(prompts.userPrompt, err.message);
        const retryResponse = await provider.generate({
          ...prompts,
          userPrompt: retryPrompt,
        });
        tokensUsed = (tokensUsed || 0) + (retryResponse.tokensUsed || 0);
        compositionPlan = parseCompositionPlan(retryResponse.text);
      } else {
        throw err;
      }
    }

    // 4. Override meta with user's actual parameters (AI might hallucinate these)
    compositionPlan.meta = {
      ...compositionPlan.meta,
      style: genRequest.style,
      subStyle: genRequest.subStyle,
      bpm: genRequest.bpm,
      key: genRequest.key,
      bars: genRequest.bars,
      ppq: 480,
    };

    // 4.5 Merge drum template notes into plan so preview has real drum patterns
    try {
      const drumNotes = await drumPatternService.compileAllDrums(compositionPlan.meta.subStyle, compositionPlan.meta.bars);
      const DRUM_TYPES = new Set(['kick', 'snare', 'clap', 'hihat', 'percussion', 'drumKit']);
      for (const track of compositionPlan.tracks as any[]) {
        if (DRUM_TYPES.has(track.type) && drumNotes.has(track.type)) {
          track.notes = drumNotes.get(track.type);
        }
      }
    } catch { /* preview will use AI placeholder notes as fallback */ }

    // 4.6 Debug: save plan to project root
    if (config.debugSavePrompts) {
      try { writeFileSync(join(__dirname, '../../../last_plan.json'), JSON.stringify(compositionPlan, null, 2), 'utf-8'); } catch (_) {}
    }

    // 5. Compile to MIDI — drum patterns from DB templates (no randomness)
    const compileResult = await compileCompositionToMidi(compositionPlan);
    const fileName = generateFileName(compositionPlan);

    // Debug: save output for troubleshooting
    if (config.debugSavePrompts) {
      try { writeFileSync(join(__dirname, '../../../last_generated.mid'), compileResult.midiBuffer); } catch (_) {}
    }

    // 6. Cache the result
    const id = `gen_${uuidv4().slice(0, 8)}`;
    const generationMeta = {
      provider: provider.providerName,
      model: provider.model,
      tokensUsed,
      generationTimeMs: Date.now() - startTime,
      trackCount: compileResult.trackCount,
      totalNotes: compileResult.totalNotes,
    };

    cacheService.set(id, {
      compositionPlan,
      midiBuffer: compileResult.midiBuffer,
      midiDataBase64: compileResult.midiBuffer.toString('base64'),
      fileName,
      meta: generationMeta,
      createdAt: Date.now(),
    });

    // 6.5 Auto-save history for authenticated users
    if (req.user) {
      try {
        const modelInfo = await getModelById(genRequest.modelId);
        await getPool().query(
          `INSERT INTO generation_history (user_id, style, sub_style, \`key\`, bpm, bars, model_name, model_id, composition_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            req.user.userId, genRequest.style, genRequest.subStyle,
            genRequest.key, genRequest.bpm, genRequest.bars,
            modelInfo?.name || '', genRequest.modelId,
            JSON.stringify(compositionPlan),
          ],
        );
      } catch { /* non-critical */ }
    }

    // 7. Respond
    const response: GenerationResponse = {
      id,
      compositionPlan,
      midiDataBase64: compileResult.midiBuffer.toString('base64'),
      fileName,
      meta: generationMeta,
    };

    res.json(response);
  } catch (err) {
    next(err);
  }
});

// GET /api/generate/:id — retrieve cached result
router.get('/:id', (req, res) => {
  const cached = cacheService.get(req.params.id);
  if (!cached) {
    res.status(404).json({ error: 'Generation not found or expired. Please regenerate.' });
    return;
  }
  res.json({
    id: req.params.id,
    compositionPlan: cached.compositionPlan,
    midiDataBase64: cached.midiDataBase64,
    fileName: cached.fileName,
    meta: cached.meta,
  });
});

// POST /api/generate/download-from-json — regenerate MIDI from stored composition JSON
router.post('/download-from-json', async (req, res) => {
  try {
    const plan = req.body.compositionPlan;
    if (!plan?.tracks) { res.status(400).json({ error: 'Invalid composition plan' }); return; }

    const compileResult = await compileCompositionToMidi(plan);
    const fileName = generateFileName(plan);

    res.setHeader('Content-Type', 'audio/midi');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.send(compileResult.midiBuffer);
  } catch (err) {
    console.error('[Generate] download-from-json error:', err);
    res.status(500).json({ error: 'MIDI 生成失败' });
  }
});

// GET /api/generate/:id/download — download MIDI file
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
