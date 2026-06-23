import { Router } from 'express';
import { getAllStyles, getStyleById } from '../../db/repositories';
import { getPool } from '../../db/connection';
import { createProvider } from '../../services/ai/provider-factory';
import { getDefaultSystemModel } from '../../services/model.service';

const router = Router();

router.get('/', async (_req, res) => {
  const styles = await getAllStyles(true);
  res.json({ styles });
});

function parseArrayField(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter(item => typeof item === 'string');
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : [];
  } catch {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }
}

function parseJsonObjectField(value: unknown): Record<string, unknown> | undefined {
  if (!value) return undefined;
  if (typeof value === 'object') return value as Record<string, unknown>;
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function extractJsonObject(text: string): any {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {}

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {}
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1));
  }

  throw new Error('AI did not return valid JSON');
}

function normalizeDraft(raw: any) {
  const bpmDefault = Number(raw.bpm_default || 140);
  const bpmMin = Number(raw.bpm_min || Math.max(60, bpmDefault - 30));
  const bpmMax = Number(raw.bpm_max || Math.min(220, bpmDefault + 30));
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  const normalizeProgressions = (value: unknown): string[][] => {
    if (Array.isArray(value)) {
      return value
        .map(item => {
          if (Array.isArray(item)) return item.filter(chord => typeof chord === 'string' && chord.trim());
          if (typeof item === 'string') return item.split(/\s*(?:-|→|>|,)\s*/).map(chord => chord.trim()).filter(Boolean);
          return [];
        })
        .filter(item => item.length > 0)
        .slice(0, 6);
    }
    return parseArrayField(value)
      .map(item => item.split(/\s*(?:-|→|>|,)\s*/).map(chord => chord.trim()).filter(Boolean))
      .filter(item => item.length > 0)
      .slice(0, 6);
  };

  return {
    description: String(raw.description || ''),
    bpm_default: clamp(bpmDefault, 40, 240),
    bpm_min: clamp(Math.min(bpmMin, bpmDefault), 40, 240),
    bpm_max: clamp(Math.max(bpmMax, bpmDefault), 40, 240),
    recommended_keys: parseArrayField(raw.recommended_keys).slice(0, 8),
    swing: clamp(Number(raw.swing || 0), 0, 0.4),
    harmonic_character: parseArrayField(raw.harmonic_character).slice(0, 6).join('\n'),
    melodic_character: parseArrayField(raw.melodic_character).slice(0, 6).join('\n'),
    bass_character: parseArrayField(raw.bass_character).slice(0, 6).join('\n'),
    drum_character: parseArrayField(raw.drum_character).slice(0, 6).join('\n'),
    common_progressions: normalizeProgressions(raw.common_progressions),
    production_notes: parseArrayField(raw.production_notes).slice(0, 6).join('\n'),
    instrument_guidance: String(raw.instrument_guidance || ''),
    gm_instrument_pool: raw.gm_instrument_pool && typeof raw.gm_instrument_pool === 'object' ? raw.gm_instrument_pool : undefined,
    display_tags: parseArrayField(raw.display_tags).slice(0, 6),
    mood_tags: parseArrayField(raw.mood_tags).slice(0, 5),
    sound_tags: parseArrayField(raw.sound_tags).slice(0, 5),
    search_aliases: parseArrayField(raw.search_aliases).slice(0, 12),
    card_description: String(raw.card_description || '').slice(0, 255),
  };
}

router.post('/draft', async (req, res) => {
  const { id, name, parent_style, description = '' } = req.body as {
    id?: string;
    name?: string;
    parent_style?: string;
    description?: string;
  };

  if (!id || !name || !parent_style) {
    res.status(400).json({ error: 'id, name, parent_style required' });
    return;
  }

  const model = await getDefaultSystemModel();
  if (!model?.api_key) {
    res.status(400).json({ error: '系统未配置可用的默认 AI 模型，请先在模型管理中配置并启用系统模型。' });
    return;
  }

  const styles = await getAllStyles(true);
  const examples = styles
    .filter(style => style.parent_style === parent_style)
    .slice(0, 6)
    .map(style => ({
      id: style.id,
      name: style.name,
      description: style.description,
      bpm_default: style.bpm_default,
      bpm_min: style.bpm_min,
      bpm_max: style.bpm_max,
      recommended_keys: parseArrayField(style.recommended_keys),
      swing: style.swing,
      harmonic_character: String(style.harmonic_character || '').split('\n').filter(Boolean),
      melodic_character: String(style.melodic_character || '').split('\n').filter(Boolean),
      bass_character: String(style.bass_character || '').split('\n').filter(Boolean),
      drum_character: String(style.drum_character || '').split('\n').filter(Boolean),
      production_notes: String(style.production_notes || '').split('\n').filter(Boolean),
      instrument_guidance: style.instrument_guidance || '',
      gm_instrument_pool: parseJsonObjectField(style.gm_instrument_pool),
      display_tags: parseArrayField(style.display_tags),
      mood_tags: parseArrayField(style.mood_tags),
      sound_tags: parseArrayField(style.sound_tags),
      search_aliases: parseArrayField(style.search_aliases),
      card_description: style.card_description || '',
    }));

  const [tagRows] = await getPool().query(
    'SELECT id, type, label FROM discovery_tags WHERE is_active = 1 ORDER BY type, sort_order',
  ) as any;

  const provider = createProvider(model.provider, {
    apiKey: model.api_key,
    model: model.model_id || undefined,
    customEndpoint: model.endpoint_url || undefined,
    apiProtocol: model.api_protocol || 'chat_completions',
  });

  try {
    const response = await provider.generate({
      maxTokens: 4096,
      temperature: 0.35,
      systemPrompt: [
        '你是 Hip-Hop Beat 风格知识库编辑器，负责为 Beat Loop 后台生成新风格预设草稿。',
        '必须参考给定 examples 的字段粒度、语气和写法，但不要复制某一个风格。',
        '输出内容用于 AI 生成 MIDI 的 prompt 知识库，要求具体、制作向、loop-native，避免空泛营销词。',
        'harmonic_character、melodic_character、bass_character、drum_character、production_notes 必须是英文短句数组。',
        'instrument_guidance 用英文写成一段清晰指令，可包含 preferred/avoid 之类的约束。',
        'display_tags、mood_tags、sound_tags 必须优先使用 availableDiscoveryTags 中的 id。',
        'search_aliases 可以包含英文别名、无空格写法、常见中文搜索词。',
        '只输出 JSON 对象，不要 Markdown，不要解释。',
      ].join('\n'),
      userPrompt: JSON.stringify({
        target: { id, name, parent_style, description },
        availableDiscoveryTags: tagRows,
        examples,
        outputSchema: {
          description: 'string',
          bpm_default: 'number',
          bpm_min: 'number',
          bpm_max: 'number',
          recommended_keys: ['A minor', 'C minor'],
          swing: 'number 0-0.4',
          harmonic_character: ['English bullet sentence'],
          melodic_character: ['English bullet sentence'],
          bass_character: ['English bullet sentence'],
          drum_character: ['English bullet sentence'],
          common_progressions: [['Am', 'F', 'C', 'G']],
          production_notes: ['English bullet sentence'],
          instrument_guidance: 'English paragraph',
          gm_instrument_pool: {
            primary: [{ program: 14, programName: 'Tubular Bells', family: 'bell', weight: 80, hint: 'dark hook' }],
            harmony: [{ program: 5, programName: 'Electric Piano 2 (Rhodes)', family: 'keys', weight: 70, hint: 'chord bed' }],
            texture: [{ program: 89, programName: 'Pad 2 (Warm)', family: 'pad', weight: 60, hint: 'atmosphere' }],
          },
          display_tags: ['tag-id'],
          mood_tags: ['tag-id'],
          sound_tags: ['tag-id'],
          search_aliases: ['alias'],
          card_description: 'Chinese short card description, <= 80 chars',
        },
      }),
    });

    res.json({
      draft: normalizeDraft(extractJsonObject(response.text)),
      model: model.name,
      provider: model.provider,
      tokensUsed: response.tokensUsed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[StyleDraft] AI draft generation failed:', message);
    res.status(502).json({
      error: message,
      hint: '请检查模型管理中的 endpoint_url、API key、当前网络/代理，或稍后重试。',
    });
  }
});

router.get('/:id', async (req, res) => {
  const style = await getStyleById(req.params.id, true);
  if (!style) { res.status(404).json({ error: 'Style not found' }); return; }
  res.json({ style });
});

router.put('/:id', async (req, res) => {
  // Exclude auto-managed columns — MySQL handles these automatically
  const fields = Object.keys(req.body).filter((k: string) =>
    k !== 'id' && k !== 'created_at' && k !== 'updated_at',
  );
  if (fields.length > 0) {
    const setClause = fields.map(f => `\`${f}\` = ?`).join(', ');
    const values = fields.map(f => {
      const v = (req.body as any)[f];
      return (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
    });
    await getPool().query(`UPDATE style_presets SET ${setClause} WHERE id = ?`, [...values, req.params.id]);
  }
  const updated = await getStyleById(req.params.id);
  res.json({ style: updated });
});

router.post('/', async (req, res) => {
  const { id, name, parent_style } = req.body;
  if (!id || !name || !parent_style) {
    res.status(400).json({ error: 'id, name, parent_style required' });
    return;
  }
  await getPool().query(
    `INSERT INTO style_presets (id, name, parent_style, description, bpm_default, bpm_min, bpm_max,
     recommended_keys, harmonic_character, melodic_character, bass_character, drum_character,
     common_progressions, production_notes, instrument_guidance, gm_instrument_pool)
     VALUES (?, ?, ?, ?, 140, 70, 180, '[]', '', '', '', '', '[]', '', '', ?)`,
    [id, name, parent_style, req.body.description || '', req.body.gm_instrument_pool ? JSON.stringify(req.body.gm_instrument_pool) : null],
  );
  const style = await getStyleById(id);
  res.status(201).json({ style });
});

router.delete('/:id', async (req, res) => {
  await getPool().query('DELETE FROM style_presets WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

export default router;
