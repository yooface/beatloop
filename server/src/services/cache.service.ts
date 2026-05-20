// In-memory cache for generated results (TTL-based, no database)

import type { CompositionPlan } from '../types/composition';

interface CacheEntry {
  compositionPlan: CompositionPlan;
  midiBuffer: Buffer;
  midiDataBase64: string;
  fileName: string;
  meta: {
    provider: string;
    model: string;
    tokensUsed?: number;
    generationTimeMs: number;
    trackCount: number;
    totalNotes: number;
  };
  createdAt: number;
}

const TTL_MS = 10 * 60 * 1000; // 10 minutes
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // Clean every 5 minutes

class CacheService {
  private cache = new Map<string, CacheEntry>();
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.startCleanup();
  }

  set(id: string, entry: CacheEntry): void {
    this.cache.set(id, entry);
  }

  get(id: string): CacheEntry | undefined {
    const entry = this.cache.get(id);
    if (!entry) return undefined;
    if (Date.now() - entry.createdAt > TTL_MS) {
      this.cache.delete(id);
      return undefined;
    }
    return entry;
  }

  getMidiBuffer(id: string): Buffer | undefined {
    return this.get(id)?.midiBuffer;
  }

  private startCleanup(): void {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [id, entry] of this.cache) {
        if (now - entry.createdAt > TTL_MS) {
          this.cache.delete(id);
        }
      }
    }, CLEANUP_INTERVAL_MS);
  }

  stop(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  get size(): number {
    return this.cache.size;
  }
}

export const cacheService = new CacheService();
