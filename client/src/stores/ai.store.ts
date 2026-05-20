import { makeAutoObservable } from 'mobx';
import type { AIProvider } from '../types/composition';

const STORAGE_KEY = 'beat-inspiration-ai-config';

interface PersistedAI {
  provider: AIProvider;
  apiKey: string;
  model: string;
  endpoint: string;
}

function load(): PersistedAI {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { provider: 'claude', apiKey: '', model: '', endpoint: 'https://api.deepseek.com/v1/chat/completions' };
}

class AIStore {
  provider: AIProvider = 'claude';
  apiKey = '';
  model = '';
  endpoint = 'https://api.deepseek.com/v1/chat/completions';

  constructor() {
    const saved = load();
    this.provider = saved.provider;
    this.apiKey = saved.apiKey;
    this.model = saved.model;
    this.endpoint = saved.endpoint;

    makeAutoObservable(this);
  }

  private save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      provider: this.provider,
      apiKey: this.apiKey,
      model: this.model,
      endpoint: this.endpoint,
    }));
  }

  setProvider = (p: AIProvider) => { this.provider = p; this.save(); };
  setApiKey = (k: string) => { this.apiKey = k; this.save(); };
  setModel = (m: string) => { this.model = m; this.save(); };
  setEndpoint = (e: string) => { this.endpoint = e; this.save(); };
}

export const aiStore = new AIStore();
