// API Client — fetches from the Express backend
import type { GenerationRequest, GenerationResponse, StyleCategoryGroup } from '../types/composition';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: resp.statusText }));
    throw new Error(err.error || `Request failed (${resp.status})`);
  }
  return resp.json();
}

export function fetchStyles(): Promise<{ categories: StyleCategoryGroup[] }> {
  return request('/styles');
}

export function generateBeat(params: GenerationRequest): Promise<GenerationResponse> {
  return request('/generate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function getResult(id: string): Promise<GenerationResponse> {
  return request(`/generate/${id}`);
}

export function getDownloadUrl(id: string): string {
  return `${BASE}/generate/${id}/download`;
}
