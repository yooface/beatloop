import { makeAutoObservable, runInAction } from 'mobx';
import { fetchModels } from '../services/api-client';

const STORAGE_KEY = 'beat-inspiration-selected-model';

export interface ModelOption {
  id: number;
  name: string;
  provider: string;
  model_id: string;
  source: 'system' | 'user';
  is_default: boolean;
  is_active: boolean;
}

class AIStore {
  selectedModelId: number | null = null;
  models: ModelOption[] = [];
  modelsLoaded = false;
  loading = false;

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) this.selectedModelId = parseInt(saved, 10);
    makeAutoObservable(this);
  }

  setSelectedModel = (id: number) => {
    this.selectedModelId = id;
    localStorage.setItem(STORAGE_KEY, String(id));
  };

  async loadModels() {
    if (this.loading) return;
    this.loading = true;
    try {
      const data = await fetchModels();
      runInAction(() => {
        this.models = data.models;
        this.modelsLoaded = true;
        if (!this.selectedModelId || !this.models.find(m => m.id === this.selectedModelId)) {
          const def = this.models.find(m => m.is_default);
          if (def) this.selectedModelId = def.id;
          else if (this.models.length > 0) this.selectedModelId = this.models[0].id;
        }
      });
    } catch {
      // Silently fail — models will be empty
      runInAction(() => { this.modelsLoaded = true; });
    } finally {
      runInAction(() => { this.loading = false; });
    }
  }

  get systemModels() { return this.models.filter(m => m.source === 'system'); }
  get userModels() { return this.models.filter(m => m.source === 'user'); }
  get selectedModel() { return this.models.find(m => m.id === this.selectedModelId); }

  clear() {
    this.selectedModelId = null;
    this.models = [];
    this.modelsLoaded = false;
    localStorage.removeItem(STORAGE_KEY);
  }
}

export const aiStore = new AIStore();
