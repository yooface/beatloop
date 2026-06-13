import type { AIUsage } from './provider.interface';
import type { SystemSettings } from '../system-settings.service';

export interface AICostBreakdown {
  currency: 'CNY';
  total: number;
  prompt: number;
  completion: number;
  promptCacheHit: number;
  promptCacheMiss: number;
  estimated: boolean;
  pricingModel: 'deepseek-v4-flash' | 'deepseek-v4-pro';
}

export function mergeUsage(current: AIUsage | undefined, next: AIUsage | undefined): AIUsage | undefined {
  if (!current && !next) return undefined;
  const merged: AIUsage = {};
  for (const key of ['promptTokens', 'completionTokens', 'totalTokens', 'promptCacheHitTokens', 'promptCacheMissTokens'] as const) {
    const value = (current?.[key] || 0) + (next?.[key] || 0);
    if (value > 0) merged[key] = value;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

function cny(tokens: number | undefined, pricePerMillion: number) {
  return ((tokens || 0) / 1_000_000) * pricePerMillion;
}

function chooseDeepSeekPricing(model: string | undefined, settings: SystemSettings) {
  const normalized = (model || '').toLowerCase();
  if (normalized.includes('pro')) {
    return {
      pricingModel: 'deepseek-v4-pro' as const,
      cacheHitInput: settings.deepseekProCacheHitInputCnyPerMTokens,
      cacheMissInput: settings.deepseekProCacheMissInputCnyPerMTokens,
      output: settings.deepseekProOutputCnyPerMTokens,
    };
  }
  return {
    pricingModel: 'deepseek-v4-flash' as const,
    cacheHitInput: settings.deepseekFlashCacheHitInputCnyPerMTokens,
    cacheMissInput: settings.deepseekFlashCacheMissInputCnyPerMTokens,
    output: settings.deepseekFlashOutputCnyPerMTokens,
  };
}

export function estimateDeepSeekCost(usage: AIUsage | undefined, settings: SystemSettings, model?: string): AICostBreakdown | undefined {
  if (!usage) return undefined;

  const cacheHit = usage.promptCacheHitTokens || 0;
  const cacheMiss = usage.promptCacheMissTokens || 0;
  const promptTokens = usage.promptTokens || 0;
  const completionTokens = usage.completionTokens || 0;
  const hasCacheSplit = cacheHit > 0 || cacheMiss > 0;

  if (!promptTokens && !completionTokens && !usage.totalTokens) return undefined;

  const pricing = chooseDeepSeekPricing(model, settings);
  const promptCacheHit = cny(cacheHit, pricing.cacheHitInput);
  const promptCacheMiss = hasCacheSplit
    ? cny(cacheMiss || Math.max(0, promptTokens - cacheHit), pricing.cacheMissInput)
    : cny(promptTokens, pricing.cacheMissInput);
  const completion = cny(completionTokens, pricing.output);
  const prompt = promptCacheHit + promptCacheMiss;

  return {
    currency: 'CNY',
    total: prompt + completion,
    prompt,
    completion,
    promptCacheHit,
    promptCacheMiss,
    estimated: true,
    pricingModel: pricing.pricingModel,
  };
}
