import { Router } from 'express';
import { createProvider } from '../../services/ai/provider-factory';
import { getDefaultSystemModel } from '../../services/model.service';

const router = Router();

function extractTranslation(text: string): string {
  const trimmed = text.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed.translation === 'string') return parsed.translation.trim();
  } catch {}

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      const parsed = JSON.parse(fenced[1]);
      if (typeof parsed.translation === 'string') return parsed.translation.trim();
    } catch {}
  }

  return trimmed;
}

router.post('/', async (req, res) => {
  const { text, targetLanguage = 'zh-CN' } = req.body as { text?: string; targetLanguage?: string };
  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: '需要提供要翻译的文本' });
    return;
  }

  const model = await getDefaultSystemModel();
  if (!model?.api_key) {
    res.status(400).json({ error: '系统未配置可用的默认 AI 模型，请先在模型管理中配置并启用系统模型。' });
    return;
  }

  const provider = createProvider(model.provider, {
    apiKey: model.api_key,
    model: model.model_id || undefined,
    customEndpoint: model.endpoint_url || undefined,
    apiProtocol: model.api_protocol || 'chat_completions',
  });

  const response = await provider.generate({
    maxTokens: Math.min(4096, Math.max(512, Math.ceil(text.length * 1.8))),
    temperature: 0.1,
    systemPrompt: [
      '你是音乐制作、Hip-Hop Beat、MIDI、DAW、VST 和声音设计领域的专业翻译。',
      `把用户文本翻译成${targetLanguage === 'zh-CN' ? '自然、准确的简体中文' : targetLanguage}。`,
      '保留专业术语和产品名，例如 808、Rhodes、Pad、Drill、DAW、VST、MIDI、one-shot、swing、groove。',
      '不要扩写，不要解释，不要添加标题。',
      '只输出 JSON：{"translation":"..."}',
    ].join('\n'),
    userPrompt: text,
  });

  res.json({
    translation: extractTranslation(response.text),
    model: model.name,
    provider: model.provider,
    tokensUsed: response.tokensUsed,
  });
});

export default router;
