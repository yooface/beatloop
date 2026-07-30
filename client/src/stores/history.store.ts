import { makeAutoObservable } from 'mobx';
import type { CompositionPlan } from '../types/composition';

const GUEST_KEY = 'beat-inspiration-guest-history';
const LOCAL_HISTORY_LIMIT = 200;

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

function normalizeHistoryItem(item: HistoryItem): HistoryItem {
  return {
    ...item,
    generationType: item.generationType || 'beat',
    isStarred: Boolean(item.isStarred),
  };
}

function historyGroupKey(item: HistoryItem) {
  if (item.generationType === 'idea') return `idea:${item.batchId || item.id || item.createdAt}`;
  return `beat:${item.id || item.createdAt}`;
}

function pruneGuestHistory(items: HistoryItem[], limit = LOCAL_HISTORY_LIMIT) {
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
  guestHistoryGroupLimit = LOCAL_HISTORY_LIMIT;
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
    this.items = this.loadGuest();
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

    this.items.unshift(item);
    this.items = pruneGuestHistory(this.items, this.guestHistoryGroupLimit);
    this.saveGuest();
  }

  async toggleStar(item: HistoryItem) {
    const nextValue = !item.isStarred;
    this.replaceItem(item.id, item.createdAt, { isStarred: nextValue });

    this.saveGuest();
  }

  async remove(id: number | undefined) {
    if (!id) return;
    this.items = this.items.filter(item => item.id !== id);
    this.saveGuest();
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
    return false;
  }

  get limitWarning() {
    return null;
  }
}

export const historyStore = new HistoryStore();
