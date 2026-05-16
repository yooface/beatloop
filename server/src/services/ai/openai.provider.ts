// OpenAI GPT Provider
import OpenAI from 'openai';
import type { AIProviderConfig, AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';

export class OpenAIProvider implements IAIProvider {
  readonly providerName = 'openai';
  readonly model: string;
  private client: OpenAI;

  constructor(config: AIProviderConfig) {
    this.model = config.model || 'gpt-4o';
    this.client = new OpenAI({ apiKey: config.apiKey });
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const resp = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: payload.maxTokens,
      temperature: payload.temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: payload.systemPrompt },
        { role: 'user', content: payload.userPrompt },
      ],
    });

    return {
      text: resp.choices[0]?.message?.content || '',
      tokensUsed: resp.usage?.total_tokens,
      model: resp.model,
      finishReason: resp.choices[0]?.finish_reason || 'stop',
    };
  }
}
