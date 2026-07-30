import type { AIUsage } from './provider.interface';

export function mergeUsage(current: AIUsage | undefined, next: AIUsage | undefined): AIUsage | undefined {
  if (!current && !next) return undefined;
  const merged: AIUsage = {};
  for (const key of ['promptTokens', 'completionTokens', 'totalTokens', 'promptCacheHitTokens', 'promptCacheMissTokens'] as const) {
    const value = (current?.[key] || 0) + (next?.[key] || 0);
    if (value > 0) merged[key] = value;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}
