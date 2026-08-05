const BASE = '/api/admin';

export interface DiscoveryTag {
  id: string;
  type: 'mood' | 'sound';
  label: string;
  subtitle?: string;
  icon: string;
  sortOrder: number;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: resp.statusText }));
    throw new Error(err.error || `Request failed (${resp.status})`);
  }
  return resp.json();
}

export interface StyleData {
  id: string; name: string; parent_style: string; description: string;
  bpm_default: number; bpm_min: number; bpm_max: number;
  recommended_keys: string[] | string; swing: number;
  harmonic_character: string; melodic_character: string;
  bass_character: string; drum_character: string;
  common_progressions: string; production_notes: string; instrument_guidance: string;
  gm_instrument_pool?: GMInstrumentPool | string;
  is_active: number;
  is_featured: number;
  featured_order: number;
  display_tags: string[] | string;
  mood_tags: string[] | string;
  sound_tags: string[] | string;
  search_aliases: string[] | string;
  card_description: string;
}

export type GMInstrumentPoolRole = 'primary' | 'harmony' | 'texture';

export interface GMInstrumentPoolItem {
  program: number;
  programName: string;
  family: string;
  weight: number;
  enabled?: boolean;
  hint?: string;
}

export interface GMInstrumentPool {
  primary: GMInstrumentPoolItem[];
  harmony: GMInstrumentPoolItem[];
  texture: GMInstrumentPoolItem[];
}

export interface DrumTemplateData {
  id: number; style_id: string; instrument: string; midi_note: number;
  grid_division: number; swing: number; humanize_amount: number;
  steps: string; description: string;
}

export interface DrumMidiPartData {
  id: string;
  kitId: string;
  instrument: string;
  originalFileName: string;
  filePath: string;
  bpm: number;
  bars: number;
  noteCount: number;
  targetMidiNote: number;
  patternCard: string;
  notesJson: Array<{ beat: number; duration: number; midiNote: number; velocity: number }>;
  warnings: string[];
  createdAt?: string;
}

export interface DrumMidiKitData {
  id: string;
  styleId: string;
  name: string;
  enabled: boolean;
  quality: 'curated' | 'draft';
  rating: number;
  notes: string;
  parts: DrumMidiPartData[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MidiReferenceData {
  id: string;
  styleId: string;
  subStyleId: string;
  title: string;
  originalFileName: string;
  filePath: string;
  key: string;
  bpm: number;
  bars: number;
  quality: 'curated' | 'dev-placeholder';
  enabled: boolean;
  loopType: 'hook_melody' | 'arp_loop' | 'chord_melody' | 'unknown';
  layout: 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';
  rating: number;
  approved: boolean;
  tags: string[];
  notes?: string;
  patternCard: string;
  melodyDsl: string[];
  analysisJson: any;
  warnings: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PromptTemplateData {
  id: string; name: string; content: string; version: number;
}

export const fetchAllStyles = () => request<{ styles: StyleData[] }>('/styles');
export const fetchDiscoveryTags = async () => {
  const resp = await fetch('/api/styles/discovery-tags');
  if (!resp.ok) throw new Error('Failed to load discovery tags');
  return resp.json() as Promise<{ tags: DiscoveryTag[] }>;
};
export const updateStyle = (id: string, data: Partial<StyleData>) =>
  request<{ style: StyleData }>(`/styles/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const createStyle = (data: Partial<StyleData>) =>
  request<{ style: StyleData }>('/styles', { method: 'POST', body: JSON.stringify(data) });
export const deleteStyle = (id: string) =>
  request<{ ok: boolean }>(`/styles/${id}`, { method: 'DELETE' });
export const generateStyleDraft = (data: Pick<StyleData, 'id' | 'name' | 'parent_style'> & { description?: string }) =>
  request<{ draft: Partial<StyleData>; model: string; provider: string; tokensUsed?: number }>('/styles/draft', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const fetchMidiReferences = (styleId = 'trap', subStyleId = 'trap') =>
  request<{ references: MidiReferenceData[] }>(`/midi-references?styleId=${encodeURIComponent(styleId)}&subStyleId=${encodeURIComponent(subStyleId)}`);

export async function uploadMidiReference(form: FormData): Promise<{ reference: MidiReferenceData }> {
  const resp = await fetch(`${BASE}/midi-references`, {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: resp.statusText }));
    throw new Error(err.error || `Request failed (${resp.status})`);
  }
  return resp.json();
}

export const updateMidiReference = (id: string, data: Partial<Pick<MidiReferenceData, 'enabled' | 'title' | 'quality' | 'loopType' | 'layout' | 'rating' | 'approved' | 'tags' | 'notes'>>) =>
  request<{ reference: MidiReferenceData }>(`/midi-references/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteMidiReference = (id: string) =>
  request<{ ok: boolean }>(`/midi-references/${id}`, { method: 'DELETE' });

export const fetchDrums = (styleId: string) =>
  request<{ drums: DrumTemplateData[] }>(`/drums/${styleId}`);
export const updateDrum = (styleId: string, drumId: number, data: Partial<DrumTemplateData>) =>
  request<{ ok: boolean }>(`/drums/${styleId}/${drumId}`, { method: 'PUT', body: JSON.stringify(data) });
export const createDrum = (styleId: string, data: Partial<DrumTemplateData>) =>
  request<{ id: number }>(`/drums/${styleId}`, { method: 'POST', body: JSON.stringify(data) });
export const deleteDrum = (styleId: string, drumId: number) =>
  request<{ ok: boolean }>(`/drums/${styleId}/${drumId}`, { method: 'DELETE' });

export const fetchDrumMidiKits = (styleId: string) =>
  request<{ kits: DrumMidiKitData[] }>(`/drum-midi-kits?styleId=${encodeURIComponent(styleId)}`);
export const createDrumMidiKit = (styleId: string, name?: string) =>
  request<{ kit: DrumMidiKitData }>('/drum-midi-kits', { method: 'POST', body: JSON.stringify({ styleId, name }) });
export const updateDrumMidiKit = (id: string, data: Partial<Pick<DrumMidiKitData, 'name' | 'enabled' | 'quality' | 'rating' | 'notes'>>) =>
  request<{ kit: DrumMidiKitData }>(`/drum-midi-kits/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteDrumMidiKit = (id: string) =>
  request<{ ok: boolean }>(`/drum-midi-kits/${id}`, { method: 'DELETE' });

export async function uploadDrumMidiPart(kitId: string, form: FormData): Promise<{ part: DrumMidiPartData }> {
  const resp = await fetch(`${BASE}/drum-midi-kits/${kitId}/parts`, {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: resp.statusText }));
    throw new Error(err.error || `Request failed (${resp.status})`);
  }
  return resp.json();
}

export const deleteDrumMidiPart = (partId: string) =>
  request<{ ok: boolean }>(`/drum-midi-kits/parts/${partId}`, { method: 'DELETE' });

export const fetchAllPrompts = () => request<{ prompts: PromptTemplateData[] }>('/prompts');
export const updatePrompt = (id: string, content: string) =>
  request<{ ok: boolean }>(`/prompts/${id}`, { method: 'PUT', body: JSON.stringify({ content }) });

export interface PromptVersion { id: number; prompt_id: string; version: number; content: string; created_at: string; }
export const fetchPromptVersions = (promptId: string) =>
  request<{ versions: PromptVersion[] }>(`/prompts/${promptId}/versions`);
export const activatePromptVersion = (promptId: string, version: number) =>
  request<{ ok: boolean }>(`/prompts/${promptId}/activate/${version}`, { method: 'PUT' });

export const fetchStyleInstruments = (styleId: string) =>
  request<{ instruments: { role: string; one_shot_id: number; name: string; instrument_type: string; file_path: string }[] }>(`/styles/${styleId}/instruments`);
export const updateStyleInstruments = (styleId: string, instruments: Record<string, number | null>) =>
  request<{ ok: boolean }>(`/styles/${styleId}/instruments`, { method: 'PUT', body: JSON.stringify({ instruments }) });

// Model management
export interface ModelData {
  id: number; name: string; provider: string; model_id: string;
  api_key: string; endpoint_url: string;
  api_protocol: 'chat_completions' | 'responses';
  api_key_masked?: string;
  is_default: number; is_active: number; sort_order: number;
  created_at: string; updated_at: string;
}

export interface ProviderCatalogData {
  id: string;
  name: string;
  region: '国内' | '国外' | '本地';
  provider: ModelData['provider'];
  endpoint: string;
  apiProtocol: ModelData['api_protocol'];
  apiKeyPlaceholder: string;
  helpText: string;
  recommendedModels: string[];
  requiresApiKey?: boolean;
}

export interface ModelTestResult {
  ok: boolean;
  modelId: number;
  name: string;
  provider: string;
  configuredModel: string;
  configuredEndpoint: string | null;
  apiProtocol?: 'chat_completions' | 'responses';
  apiKey: string;
  elapsedMs: number;
  httpStatus?: number;
  httpStatusText?: string;
  endpoint?: string;
  contentType?: string;
  validationError?: string;
  responseWarning?: string;
  endpointHint?: string;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  responseTruncated?: boolean;
  parsedResponse?: unknown;
  resolvedModel?: string;
  finishReason?: string;
  tokensUsed?: number;
  usage?: Record<string, number>;
  responseText?: string;
  error?: unknown;
}

export const fetchAllModels = () => request<{ models: ModelData[] }>('/models');
export const fetchProviderCatalog = () => request<{ providers: ProviderCatalogData[] }>('/models/catalog');
export const discoverProviderModels = (providerId: string, apiKey: string) =>
  request<{ models: string[]; source: 'remote' | 'recommended'; notice?: string }>(`/models/catalog/${encodeURIComponent(providerId)}/models`, {
    method: 'POST', body: JSON.stringify({ apiKey }),
  });
export const createModel = (data: Partial<ModelData>) =>
  request<{ model: ModelData }>('/models', { method: 'POST', body: JSON.stringify(data) });
export const updateModel = (id: number, data: Partial<ModelData>) =>
  request<{ ok: boolean }>(`/models/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteModel = (id: number) =>
  request<{ ok: boolean }>(`/models/${id}`, { method: 'DELETE' });
export const setDefaultModel = (id: number) =>
  request<{ ok: boolean }>(`/models/${id}/set-default`, { method: 'PUT' });
export const testModel = (id: number) =>
  request<ModelTestResult>(`/models/${id}/test`, { method: 'POST' });

export const translateText = (text: string, targetLanguage = 'zh-CN') =>
  request<{ translation: string; model: string; provider: string; tokensUsed?: number }>('/translate', {
    method: 'POST',
    body: JSON.stringify({ text, targetLanguage }),
  });

// User management
export interface UserData {
  id: number; email: string; nickname: string;
  is_active: number;
  daily_generation_limit_override: number | null;
  effective_daily_generation_limit: number;
  today_generation_used: number;
  today_generation_remaining: number;
  inherits_system_limit: boolean;
  created_at: string; updated_at: string;
}

export const fetchAllUsers = () => request<{ users: UserData[] }>('/users');
export const updateUser = (id: number, data: { is_active?: number; daily_generation_limit_override?: number | null }) =>
  request<{ ok: boolean }>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteUser = (id: number) =>
  request<{ ok: boolean }>(`/users/${id}`, { method: 'DELETE' });

// History management
export interface HistoryRecord {
  id: number; user_id: number; email: string; nickname: string;
  style: string; sub_style: string; key_name: string;
  bpm: number; bars: number;
  model_name: string; model_id: number;
  trackCount: number; chordCount: number;
  created_at: string;
}

export interface HistoryDetail {
  id: number; userId: number; email: string; nickname: string;
  style: string; subStyle: string; key: string;
  bpm: number; bars: number;
  modelName: string; modelId: number;
  compositionPlan: any;
  createdAt: string;
}

export const fetchAllHistory = (page = 1, pageSize = 20) =>
  request<{ records: HistoryRecord[]; total: number; page: number; pageSize: number }>(`/history?page=${page}&pageSize=${pageSize}`);
export const fetchHistoryDetail = (id: number) =>
  request<{ record: HistoryDetail }>(`/history/${id}`);

export interface DashboardSummary {
  totalUsers: number;
  newUsersToday: number;
  activeUsers: number;
  totalGenerations: number;
  todayGenerations: number;
  todayBeatGenerations: number;
  todayIdeaGenerations: number;
  totalTokens: number;
  totalEstimatedCostCny: number;
  todayEstimatedCostCny: number;
  averageGenerationTimeMs: number;
  starredGroups: number;
  starRate: number;
}

export interface DashboardMetricItem {
  name: string;
  value: number;
}

export interface DashboardDailyUsage {
  date: string;
  beat: number;
  idea: number;
  total: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  dailyUsage: DashboardDailyUsage[];
  topStyles: DashboardMetricItem[];
  topSubStyles: DashboardMetricItem[];
  modelTokenUsage: DashboardMetricItem[];
  modelCostUsage: DashboardMetricItem[];
  starredSubStyles: DashboardMetricItem[];
}

export const fetchDashboard = () => request<DashboardData>('/dashboard');

export interface SystemSettingsData {
  guestDailyGenerationLimit: number;
  freeUserDailyGenerationLimit: number;
  guestHistoryGroupLimit: number;
  hideCompleteBeatMode: boolean;
  beatIdeaGenerationCount: number;
  deepseekFlashCacheHitInputCnyPerMTokens: number;
  deepseekFlashCacheMissInputCnyPerMTokens: number;
  deepseekFlashOutputCnyPerMTokens: number;
  deepseekProCacheHitInputCnyPerMTokens: number;
  deepseekProCacheMissInputCnyPerMTokens: number;
  deepseekProOutputCnyPerMTokens: number;
}

export const fetchSystemSettings = () =>
  request<{ settings: SystemSettingsData }>('/settings');

export const updateSystemSettings = (data: Partial<SystemSettingsData>) =>
  request<{ settings: SystemSettingsData }>('/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
