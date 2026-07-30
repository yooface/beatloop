import { getPool } from '../db/connection';
import { createProvider } from './ai/provider-factory';
import type { IAIProvider } from './ai/provider.interface';
import type { AIProvider } from '../types/composition';

export interface ModelRecord {
  id: number;
  name: string;
  provider: AIProvider;
  model_id: string;
  api_key: string;
  endpoint_url: string | null;
  api_protocol: 'chat_completions' | 'responses';
  is_default: number;
  is_active: number;
}

export async function getModelById(id: number): Promise<ModelRecord | null> {
  const [sysRows] = await getPool().query(
    'SELECT * FROM ai_models WHERE id = ? AND is_active = 1', [id],
  ) as any;
  return sysRows[0] ? { ...sysRows[0], endpoint_url: sysRows[0].endpoint_url || null } : null;
}

export async function getDefaultSystemModel(): Promise<ModelRecord | null> {
  const [defaultRows] = await getPool().query(
    'SELECT * FROM ai_models WHERE is_active = 1 AND is_default = 1 ORDER BY sort_order, id LIMIT 1',
  ) as any;
  const row = defaultRows[0];
  if (row) return { ...row, endpoint_url: row.endpoint_url || null };

  const [fallbackRows] = await getPool().query(
    'SELECT * FROM ai_models WHERE is_active = 1 ORDER BY sort_order, id LIMIT 1',
  ) as any;
  return fallbackRows[0] ? { ...fallbackRows[0], endpoint_url: fallbackRows[0].endpoint_url || null } : null;
}

function isPrivateHostname(hostname: string) {
  const normalized = hostname.toLowerCase();
  if (normalized === 'localhost' || normalized.endsWith('.localhost')) return true;

  const ipv4 = normalized.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!ipv4) return false;
  const [a, b] = ipv4.slice(1).map(Number);
  return a === 10
    || a === 127
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168)
    || (a === 169 && b === 254)
    || a === 0;
}

function assertSafeEndpoint(endpoint?: string | null) {
  if (!endpoint) return;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error('Invalid model endpoint URL');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Model endpoint must use HTTPS');
  }
  if (isPrivateHostname(url.hostname)) {
    throw new Error('Private model endpoint is not allowed');
  }
}

export async function createProviderFromModel(modelId: number): Promise<IAIProvider> {
  const model = await getModelById(modelId);
  if (!model) throw new Error(`Model not found or inactive: ${modelId}`);
  assertSafeEndpoint(model.endpoint_url);
  return createProvider(model.provider, {
    apiKey: model.api_key,
    model: model.model_id || undefined,
    customEndpoint: model.endpoint_url || undefined,
    apiProtocol: model.api_protocol || 'chat_completions',
  });
}

export function getModelProviderInfo(model: ModelRecord) {
  return { providerName: model.provider, model: model.model_id || model.provider };
}
