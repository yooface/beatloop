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
    console.log(`[OpenAIProvider] Calling model=${this.model}, maxTokens=${payload.maxTokens}, temperature=${payload.temperature}`);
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

    const text = resp.choices[0]?.message?.content || '';
    console.log(
      `[OpenAIProvider] Success. model=${resp.model}, finish=${resp.choices[0]?.finish_reason || 'stop'}, ` +
      `tokens=${resp.usage?.total_tokens ?? 'n/a'}, textLength=${text.length}`,
    );
    console.log(`[OpenAIProvider] Text preview: ${text.slice(0, 500)}`);

    return {
      text,
      tokensUsed: resp.usage?.total_tokens,
      usage: resp.usage ? {
        promptTokens: resp.usage.prompt_tokens,
        completionTokens: resp.usage.completion_tokens,
        totalTokens: resp.usage.total_tokens,
      } : undefined,
      model: resp.model,
      finishReason: resp.choices[0]?.finish_reason || 'stop',
    };
  }
}
