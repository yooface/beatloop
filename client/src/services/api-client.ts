import type {
  DiscoveryTag,
  GenerationRequest,
  GenerationResponse,
  MidiIdeaGenerateRequest,
  MidiIdeaGenerateResponse,
  StyleCategoryGroup,
} from '../types/composition';

const BASE = '/api';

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
    const err = await resp.json().catch(() => ({ error: resp.statusText }));
    throw new Error(err.error || `Request failed (${resp.status})`);
  }
  return resp.json();
}

export function fetchStyles(): Promise<{ categories: StyleCategoryGroup[] }> {
  return request('/styles');
}

export function fetchDiscoveryTags(): Promise<{ tags: DiscoveryTag[] }> {
  return request('/styles/discovery-tags');
}

export function generateBeat(params: GenerationRequest, authHeaders?: Record<string, string>): Promise<GenerationResponse> {
  return request('/generate', {
    method: 'POST',
    headers: { ...authHeaders },
    body: JSON.stringify(params),
  });
}

export function generateMidiIdeas(
  params: MidiIdeaGenerateRequest,
  authHeaders?: Record<string, string>,
): Promise<MidiIdeaGenerateResponse> {
  return request('/midi-ideas/generate', {
    method: 'POST',
    headers: { ...authHeaders },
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
  source: 'system' | 'user';
  is_default: boolean;
  is_active: boolean;
}

export function fetchModels(): Promise<{ models: ModelOption[] }> {
  return request('/models');
}

export function createCustomModel(data: {
  name: string; provider: string; model_id: string;
  api_key: string; endpoint_url?: string;
}): Promise<{ id: number }> {
  return request('/models', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateCustomModel(id: number, data: Record<string, unknown>): Promise<{ ok: boolean }> {
  return request(`/models/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteCustomModel(id: number): Promise<{ ok: boolean }> {
  return request(`/models/${id}`, { method: 'DELETE' });
}
