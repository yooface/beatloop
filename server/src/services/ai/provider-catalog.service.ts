import type { AIProvider } from '../../types/composition';

export interface ProviderCatalogItem {
  id: string;
  name: string;
  region: '国内' | '国外' | '本地';
  provider: AIProvider;
  endpoint: string;
  apiProtocol: 'chat_completions' | 'responses';
  apiKeyPlaceholder: string;
  helpText: string;
  recommendedModels: string[];
  listModelsPath?: string;
  authType: 'bearer' | 'anthropic' | 'none';
  requiresApiKey?: boolean;
}

export const PROVIDER_CATALOG: ProviderCatalogItem[] = [
  { id: 'deepseek', name: 'DeepSeek', region: '国内', provider: 'compatible', endpoint: 'https://api.deepseek.com/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-...', helpText: '推荐 deepseek-chat；推理模型适合复杂任务，但生成速度较慢。', recommendedModels: ['deepseek-chat', 'deepseek-reasoner'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'qwen', name: '阿里云百炼 / 通义千问', region: '国内', provider: 'compatible', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-...', helpText: '使用百炼 API Key；系统会自动使用 OpenAI 兼容接口。', recommendedModels: ['qwen-plus', 'qwen-turbo', 'qwen-max'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'zhipu', name: '智谱 AI（GLM）', region: '国内', provider: 'compatible', endpoint: 'https://open.bigmodel.cn/api/paas/v4', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'xxxxxxxx.xxxxxxxxx', helpText: '使用智谱开放平台 API Key。', recommendedModels: ['glm-4.5', 'glm-4-flash', 'glm-4-plus'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'doubao', name: '火山方舟 / 豆包', region: '国内', provider: 'compatible', endpoint: 'https://ark.cn-beijing.volces.com/api/v3', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'xxxxxxxxxxxxxxxx', helpText: '模型 ID 通常是你在火山方舟创建的推理接入点 ID。', recommendedModels: ['doubao-seed-1-6-250615', 'doubao-pro-32k', 'doubao-lite-32k'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'moonshot', name: 'Moonshot AI / Kimi', region: '国内', provider: 'compatible', endpoint: 'https://api.moonshot.cn/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-...', helpText: '使用 Moonshot 开放平台 API Key。', recommendedModels: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'minimax', name: 'MiniMax', region: '国内', provider: 'compatible', endpoint: 'https://api.minimaxi.com/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'eyJ...', helpText: '使用 MiniMax API Key；如帐号区域不同，请在高级设置调整地址。', recommendedModels: ['MiniMax-Text-01', 'MiniMax-Text-01-lightning'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'openai', name: 'OpenAI', region: '国外', provider: 'openai', endpoint: 'https://api.openai.com/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-...', helpText: '使用 OpenAI Platform 的 API Key。', recommendedModels: ['gpt-4.1', 'gpt-4o', 'gpt-4o-mini'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'anthropic', name: 'Anthropic / Claude', region: '国外', provider: 'claude', endpoint: 'https://api.anthropic.com/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-ant-...', helpText: '使用 Anthropic Console 的 API Key。', recommendedModels: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3-5-haiku-20241022'], listModelsPath: '/models', authType: 'anthropic' },
  { id: 'groq', name: 'Groq', region: '国外', provider: 'compatible', endpoint: 'https://api.groq.com/openai/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'gsk_...', helpText: '低延迟 OpenAI 兼容接口。', recommendedModels: ['llama-3.3-70b-versatile', 'qwen-qwq-32b'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'openrouter', name: 'OpenRouter', region: '国外', provider: 'compatible', endpoint: 'https://openrouter.ai/api/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'sk-or-v1-...', helpText: '一个 Key 可使用多个模型厂商。', recommendedModels: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'deepseek/deepseek-chat'], listModelsPath: '/models', authType: 'bearer' },
  { id: 'mistral', name: 'Mistral AI', region: '国外', provider: 'compatible', endpoint: 'https://api.mistral.ai/v1', apiProtocol: 'chat_completions', apiKeyPlaceholder: 'xxxxxxxx', helpText: 'Mistral 的 OpenAI 兼容接口。', recommendedModels: ['mistral-large-latest', 'mistral-small-latest'], listModelsPath: '/models', authType: 'bearer' },
];

export function getProviderCatalogItem(id: string): ProviderCatalogItem | undefined {
  return PROVIDER_CATALOG.find(item => item.id === id);
}

function toModelNames(payload: any): string[] {
  const source: unknown[] = Array.isArray(payload?.data) ? payload.data
    : Array.isArray(payload?.models) ? payload.models
      : Array.isArray(payload) ? payload : [];
  return source
    .map((item: unknown) => {
      if (typeof item === 'string') return item;
      if (!item || typeof item !== 'object') return undefined;
      const model = item as { id?: unknown; name?: unknown; model?: unknown };
      return model.id || model.name || model.model;
    })
    .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
    .filter((item, index, all) => all.indexOf(item) === index)
    .sort((a, b) => a.localeCompare(b));
}

export async function discoverProviderModels(item: ProviderCatalogItem, apiKey: string): Promise<{
  models: string[];
  source: 'remote' | 'recommended';
  notice?: string;
}> {
  if (item.authType === 'none') {
    return { models: item.recommendedModels, source: 'recommended', notice: '本机 Agent 不提供远程模型列表，将使用当前 Codex 登录所能访问的默认模型。' };
  }
  if (!item.listModelsPath) {
    return { models: item.recommendedModels, source: 'recommended', notice: '该厂商未提供通用模型列表接口，已展示常用模型。' };
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (item.authType === 'anthropic') {
    headers['x-api-key'] = apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  try {
    const response = await fetch(`${item.endpoint.replace(/\/+$/, '')}${item.listModelsPath}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    const body = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const models = toModelNames(JSON.parse(body));
    if (models.length === 0) throw new Error('接口未返回可识别的模型列表');
    return { models, source: 'remote' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : '未知网络错误';
    return {
      models: item.recommendedModels,
      source: 'recommended',
      notice: `暂时无法从厂商读取模型列表（${reason}），已展示常用模型；仍可在高级设置手动填写。`,
    };
  }
}
