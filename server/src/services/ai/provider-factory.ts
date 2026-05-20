// Provider Factory — creates the right AI provider based on config
import type { AIProvider } from '../../types/composition';
import type { AIProviderConfig, IAIProvider } from './provider.interface';
import { ClaudeProvider } from './claude.provider';
import { OpenAIProvider } from './openai.provider';
import { CompatibleProvider } from './compatible.provider';

export function createProvider(type: AIProvider, config: AIProviderConfig): IAIProvider {
  switch (type) {
    case 'claude':
      return new ClaudeProvider(config);
    case 'openai':
      return new OpenAIProvider(config);
    case 'compatible':
      return new CompatibleProvider(config);
    default:
      throw new Error(`Unknown AI provider: ${type}`);
  }
}
