import type {
  DiscoveryTag,
  GenerationRequest,
  GenerationResponse,
  MidiIdeaGenerateRequest,
  MidiIdeaGenerateResponse,
  StyleCategoryGroup,
} from '../types/composition';

const BASE = '/api';

type ApiErrorPayload = { error?: string; details?: string[]; requestId?: string };

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const opts: RequestInit = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string> || {}),
    },
  };
  const resp = await fetch(`${BASE}${url}`, opts);
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: resp.statusText })) as ApiErrorPayload;
    const details = Array.isArray(err.details) && err.details.length ? `\n${err.details.join('；')}` : '';
    const requestId = err.requestId ? `\n错误编号：${err.requestId}` : '';
    throw new Error(`${err.error || `请求失败（${resp.status}）`}${details}${requestId}`);
  }
  return resp.json();
}

export function fetchStyles(): Promise<{ categories: StyleCategoryGroup[] }> {
  return request('/styles');
}

export function fetchDiscoveryTags(): Promise<{ tags: DiscoveryTag[] }> {
  return request('/styles/discovery-tags');
}

export function generateBeat(
  params: GenerationRequest,
  authHeaders?: Record<string, string>,
  progressId?: string,
): Promise<GenerationResponse> {
  return request('/generate', {
    method: 'POST',
    headers: { ...authHeaders, ...generationProgressHeader(progressId) },
    body: JSON.stringify(params),
  });
}

export type GenerationProgressPhase = 'preparing' | 'generating' | 'validating' | 'compiling' | 'completed' | 'failed';

export interface GenerationProgress {
  requestId: string;
  mode: 'beat' | 'ideas';
  phase: GenerationProgressPhase;
  message: string;
  startedAt: number;
  updatedAt: number;
  elapsedMs: number;
}

export function createGenerationRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `generation_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function fetchGenerationProgress(requestId: string): Promise<GenerationProgress> {
  return request(`/generation-progress/${encodeURIComponent(requestId)}`);
}

export function generationProgressHeader(requestId?: string): Record<string, string> {
  return requestId ? { 'X-Generation-Request-Id': requestId } : {};
}

export function generateMidiIdeas(
  params: MidiIdeaGenerateRequest,
  authHeaders?: Record<string, string>,
  progressId?: string,
): Promise<MidiIdeaGenerateResponse> {
  return request('/midi-ideas/generate', {
    method: 'POST',
    headers: { ...authHeaders, ...generationProgressHeader(progressId) },
    body: JSON.stringify(params),
  });
}

export function getResult(id: string): Promise<GenerationResponse> {
  return request(`/generate/${id}`);
}

export function getDownloadUrl(id: string): string {
  return `${BASE}/generate/${id}/download`;
}

// Model API

export interface ModelOption {
  id: number;
  name: string;
  provider: string;
  model_id: string;
  source: 'local' | 'local-agent';
  is_default: boolean;
  is_active: boolean;
  local_agent?: 'codex' | 'claude' | 'opencode' | 'qwen' | 'kilo' | 'zai';
  version?: string;
}

export function fetchModels(): Promise<{ models: ModelOption[] }> {
  return request('/models');
}
