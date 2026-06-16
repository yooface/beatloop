import { makeAutoObservable, runInAction } from 'mobx';
import { userStore } from './user.store';

export interface FreeQuota {
  kind: 'guest' | 'free_user';
  limit: number;
  used: number;
  remaining: number;
  resetAt: string;
}

class QuotaStore {
  quota: FreeQuota | null = null;
  loading = false;

  constructor() {
    makeAutoObservable(this);
  }

  get label() {
    if (!this.quota) return '';
    return `今日剩余额度 ${this.quota.remaining}/${this.quota.limit}`;
  }

  async fetch() {
    this.loading = true;
    try {
      const resp = await fetch('/api/usage/free-quota', {
        headers: userStore.authHeaders,
      });
      if (!resp.ok) throw new Error(resp.statusText);
      const data = await resp.json();
      runInAction(() => {
        this.quota = data.quota;
        this.loading = false;
      });
    } catch {
      runInAction(() => {
        this.quota = null;
        this.loading = false;
      });
    }
  }
}

export const quotaStore = new QuotaStore();
