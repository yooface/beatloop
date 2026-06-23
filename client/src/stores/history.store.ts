import { makeAutoObservable } from 'mobx';
import type { CompositionPlan } from '../types/composition';
import { userStore } from './user.store';

const GUEST_KEY = 'beat-inspiration-guest-history';
const DEFAULT_GUEST_HISTORY_LIMIT = 5;

export interface HistoryItem {
  id?: number;
  compositionPlan: CompositionPlan;
  generationType: 'beat' | 'idea';
  batchId?: string | null;
  style: string;
  subStyle: string;
  key: string;
  bpm: number;
  bars: number;
  modelName: string;
  createdAt: string;
  isStarred: boolean;
}

function parseCompositionJson(value: unknown): CompositionPlan {
  return typeof value === 'string' ? JSON.parse(value) : value as CompositionPlan;
}

function normalizeHistoryItem(item: HistoryItem): HistoryItem {
  return {
    ...item,
    generationType: item.generationType || 'beat',
    isStarred: Boolean(item.isStarred),
  };
}

function mapServerHistory(record: any): HistoryItem {
  return {
    id: record.id,
    compositionPlan: parseCompositionJson(record.composition_json),
    generationType: record.generation_type === 'idea' ? 'idea' : 'beat',
    batchId: record.batch_id || null,
    style: record.style,
    subStyle: record.sub_style,
    key: record.key_name,
    bpm: record.bpm,
    bars: record.bars,
    modelName: record.model_name || '',
    createdAt: record.created_at,
    isStarred: record.is_starred === 1 || record.is_starred === true,
  };
}

function historyGroupKey(item: HistoryItem) {
  if (item.generationType === 'idea') return `idea:${item.batchId || item.id || item.createdAt}`;
  return `beat:${item.id || item.createdAt}`;
}

function pruneGuestHistory(items: HistoryItem[], limit = DEFAULT_GUEST_HISTORY_LIMIT) {
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const key = historyGroupKey(item);
    groups.set(key, [...(groups.get(key) || []), item]);
  }

  return [...groups.values()]
    .sort((a, b) => newestCreatedAt(b).localeCompare(newestCreatedAt(a)))
    .slice(0, limit)
    .flat();
}

function newestCreatedAt(items: HistoryItem[]) {
  return items.reduce((latest, item) => item.createdAt > latest ? item.createdAt : latest, items[0]?.createdAt || '');
}

function guestGroupCount(items: HistoryItem[]) {
  return new Set(items.map(historyGroupKey)).size;
}

class HistoryStore {
  items: HistoryItem[] = [];
  previewPlan: CompositionPlan | null = null;
  showStarredOnly = false;
  guestHistoryGroupLimit = DEFAULT_GUEST_HISTORY_LIMIT;
  hideCompleteBeatMode = false;
  beatIdeaGenerationCount = 6;

  constructor() {
    this.items = this.loadGuest();
    makeAutoObservable(this);
  }

  private loadGuest(): HistoryItem[] {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      const items = raw ? JSON.parse(raw) as HistoryItem[] : [];
      return pruneGuestHistory(items.map(normalizeHistoryItem), this.guestHistoryGroupLimit);
    } catch {
      return [];
    }
  }

  private saveGuest() {
    localStorage.setItem(GUEST_KEY, JSON.stringify(pruneGuestHistory(this.items, this.guestHistoryGroupLimit)));
  }

  private replaceItem(id: number | undefined, createdAt: string, patch: Partial<HistoryItem>) {
    this.items = this.items.map(item => {
      const sameItem = id ? item.id === id : item.createdAt === createdAt;
      return sameItem ? { ...item, ...patch } : item;
    });
  }

  async fetch() {
    await this.fetchPublicSettings();
    if (!userStore.isLoggedIn) {
      this.items = this.loadGuest();
      return;
    }

    try {
      const resp = await fetch('/api/history', { headers: userStore.authHeaders });
      const data = await resp.json();
      this.items = (data.history || []).map(mapServerHistory);
    } catch {
      // 历史记录不是生成主流程，失败时保留当前列表。
    }
  }

  async add(plan: CompositionPlan, options: { generationType?: 'beat' | 'idea'; batchId?: string | null } = {}) {
    const item: HistoryItem = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      compositionPlan: plan,
      generationType: options.generationType || 'beat',
      batchId: options.batchId || null,
      style: plan.meta.style,
      subStyle: plan.meta.subStyle,
      key: plan.meta.key,
      bpm: plan.meta.bpm,
      bars: plan.meta.bars,
      modelName: '',
      createdAt: new Date().toISOString(),
      isStarred: false,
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
    this.items = pruneGuestHistory(this.items, this.guestHistoryGroupLimit);
    this.saveGuest();
  }

  async fetchPublicSettings() {
    try {
      const resp = await fetch('/api/settings/public');
      if (!resp.ok) return;
      const data = await resp.json();
      const limit = Number(data.settings?.guestHistoryGroupLimit);
      if (Number.isFinite(limit)) {
        this.guestHistoryGroupLimit = Math.max(0, Math.floor(limit));
        this.items = pruneGuestHistory(this.items, this.guestHistoryGroupLimit);
        if (!userStore.isLoggedIn) this.saveGuest();
      }
      this.hideCompleteBeatMode = Boolean(data.settings?.hideCompleteBeatMode);
      const ideaCount = Number(data.settings?.beatIdeaGenerationCount);
      if (Number.isFinite(ideaCount)) {
        this.beatIdeaGenerationCount = Math.max(1, Math.min(12, Math.floor(ideaCount)));
      }
    } catch {
      // 设置读取失败时沿用默认游客历史上限。
    }
  }

  async toggleStar(item: HistoryItem) {
    const nextValue = !item.isStarred;
    this.replaceItem(item.id, item.createdAt, { isStarred: nextValue });

    if (!userStore.isLoggedIn) {
      this.saveGuest();
      return;
    }

    if (!item.id) return;

    try {
      const resp = await fetch(`/api/history/${item.id}/star`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...userStore.authHeaders },
        body: JSON.stringify({ starred: nextValue }),
      });

      if (!resp.ok) throw new Error('Star update failed');
    } catch (error) {
      this.replaceItem(item.id, item.createdAt, { isStarred: item.isStarred });
      throw error;
    }
  }

  async remove(id: number | undefined) {
    if (!id) return;
    if (userStore.isLoggedIn) {
      try {
        await fetch(`/api/history/${id}`, { method: 'DELETE', headers: userStore.authHeaders });
      } catch {
        // 删除失败时仍从当前视图移除，下次刷新会以服务端为准。
      }
    }

    this.items = this.items.filter(item => item.id !== id);
    if (!userStore.isLoggedIn) this.saveGuest();
  }

  setShowStarredOnly(value: boolean) {
    this.showStarredOnly = value;
  }

  get starredCount() {
    return this.items.filter(item => item.isStarred).length;
  }

  get visibleItems() {
    return this.showStarredOnly ? this.items.filter(item => item.isStarred) : this.items;
  }

  async removeMany(ids: Array<number | undefined>) {
    for (const id of ids) {
      await this.remove(id);
    }
  }

  get limitReached() {
    return !userStore.isLoggedIn && guestGroupCount(this.items) >= this.guestHistoryGroupLimit;
  }

  get limitWarning() {
    if (!userStore.isLoggedIn && guestGroupCount(this.items) >= this.guestHistoryGroupLimit) {
      return `已保存 ${this.guestHistoryGroupLimit} 次生成记录，登录后可保存更多`;
    }
    return null;
  }
}

export const historyStore = new HistoryStore();
