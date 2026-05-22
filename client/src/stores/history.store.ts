import { makeAutoObservable } from 'mobx';
import type { CompositionPlan } from '../types/composition';
import { userStore } from './user.store';

const GUEST_KEY = 'beat-inspiration-guest-history';
const MAX_GUEST = 5;

export interface HistoryItem {
  id?: number;
  compositionPlan: CompositionPlan;
  style: string;
  subStyle: string;
  key: string;
  bpm: number;
  bars: number;
  modelName: string;
  createdAt: string;
}

class HistoryStore {
  items: HistoryItem[] = [];
  previewPlan: CompositionPlan | null = null;

  constructor() {
    this.items = this.loadGuest();
    makeAutoObservable(this);
  }

  private loadGuest(): HistoryItem[] {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  private saveGuest() {
    localStorage.setItem(GUEST_KEY, JSON.stringify(this.items.slice(0, MAX_GUEST)));
  }

  async fetch() {
    if (!userStore.isLoggedIn) {
      this.items = this.loadGuest();
      return;
    }
    try {
      const resp = await fetch('/api/history', { headers: userStore.authHeaders });
      const data = await resp.json();
      this.items = (data.history || []).map((r: any) => ({
        id: r.id,
        compositionPlan: typeof r.composition_json === 'string' ? JSON.parse(r.composition_json) : r.composition_json,
        style: r.style,
        subStyle: r.sub_style,
        key: r.key_name,
        bpm: r.bpm,
        bars: r.bars,
        modelName: r.model_name || '',
        createdAt: r.created_at,
      }));
    } catch { /* */ }
  }

  async add(plan: CompositionPlan) {
    const item: HistoryItem = {
      id: Date.now(),
      compositionPlan: plan,
      style: plan.meta.style,
      subStyle: plan.meta.subStyle,
      key: plan.meta.key,
      bpm: plan.meta.bpm,
      bars: plan.meta.bars,
      modelName: '',
      createdAt: new Date().toISOString(),
    };

    // Logged-in users: server auto-saves via generate route, just refresh list
    if (userStore.isLoggedIn) {
      try {
        const resp = await fetch('/api/history', { headers: userStore.authHeaders });
        const data = await resp.json();
        this.items = (data.history || []).map((r: any) => ({
          id: r.id,
          compositionPlan: typeof r.composition_json === 'string' ? JSON.parse(r.composition_json) : r.composition_json,
          style: r.style,
          subStyle: r.sub_style,
          key: r.key_name,
          bpm: r.bpm,
          bars: r.bars,
          modelName: r.model_name || '',
          createdAt: r.created_at,
        }));
        return;
      } catch { /* fallback */ }
    }

    // Guest: localStorage only
    this.items.unshift(item);
    if (this.items.length > MAX_GUEST) this.items = this.items.slice(0, MAX_GUEST);
    this.saveGuest();
  }

  async remove(id: number | undefined) {
    if (!id) return;
    if (userStore.isLoggedIn) {
      try {
        await fetch(`/api/history/${id}`, { method: 'DELETE', headers: userStore.authHeaders });
      } catch { /* */ }
    }
    this.items = this.items.filter(i => i.id !== id);
    if (!userStore.isLoggedIn) this.saveGuest();
  }

  get limitReached() {
    return !userStore.isLoggedIn && this.items.length >= MAX_GUEST;
  }

  get limitWarning() {
    if (!userStore.isLoggedIn && this.items.length >= MAX_GUEST) {
      return `已保存 ${MAX_GUEST} 条记录，登录后可无限保存`;
    }
    return null;
  }
}

export const historyStore = new HistoryStore();
