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

function mapServerHistory(record: any): HistoryItem {
  return {
    id: record.id,
    compositionPlan: typeof record.composition_json === 'string' ? JSON.parse(record.composition_json) : record.composition_json,
    style: record.style,
    subStyle: record.sub_style,
    key: record.key_name,
    bpm: record.bpm,
    bars: record.bars,
    modelName: record.model_name || '',
    createdAt: record.created_at,
  };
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
    } catch {
      return [];
    }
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
      this.items = (data.history || []).map(mapServerHistory);
    } catch {
      // 历史记录不是生成主流程，失败时保持当前列表。
    }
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

    if (userStore.isLoggedIn) {
      try {
        const resp = await fetch('/api/history', { headers: userStore.authHeaders });
        const data = await resp.json();
        this.items = (data.history || []).map(mapServerHistory);
        return;
      } catch {
        // 登录态刷新失败时回退到本地追加，避免用户看不到刚生成的内容。
      }
    }

    this.items.unshift(item);
    if (this.items.length > MAX_GUEST) this.items = this.items.slice(0, MAX_GUEST);
    this.saveGuest();
  }

  async remove(id: number | undefined) {
    if (!id) return;
    if (userStore.isLoggedIn) {
      try {
        await fetch(`/api/history/${id}`, { method: 'DELETE', headers: userStore.authHeaders });
      } catch {
        // 删除失败时仍然从当前视图移除，下一次刷新会以服务端为准。
      }
    }
    this.items = this.items.filter(item => item.id !== id);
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
