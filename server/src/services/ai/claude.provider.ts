// Claude (Anthropic) AI Provider
import Anthropic from '@anthropic-ai/sdk';
import type { AIProviderConfig, AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';

export class ClaudeProvider implements IAIProvider {
  readonly providerName = 'claude';
  readonly model: string;
  private client: Anthropic;

  constructor(config: AIProviderConfig) {
    this.model = config.model || 'claude-sonnet-4-20250514';
    this.client = new Anthropic({ apiKey: config.apiKey });
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const resp = await this.client.messages.create({
      model: this.model,
      max_tokens: payload.maxTokens,
      temperature: payload.temperature,
      system: payload.systemPrompt,
      messages: [{ role: 'user', content: payload.userPrompt }],
    });

    const text = resp.content
      .filter(block => block.type === 'text')
      .map(block => (block as { type: 'text'; text: string }).text)
      .join('\n');

    return {
      text,
      tokensUsed: resp.usage?.input_tokens !== undefined && resp.usage?.output_tokens !== undefined
        ? resp.usage.input_tokens + resp.usage.output_tokens
        : undefined,
      model: resp.model,
      finishReason: resp.stop_reason || 'end_turn',
    };
  }
}
