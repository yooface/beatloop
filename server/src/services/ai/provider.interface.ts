// AI Provider Interface — abstraction over Claude, OpenAI, and compatible APIs

export interface AIProviderConfig {
  apiKey: string;
  model?: string;
  customEndpoint?: string;
  apiProtocol?: 'chat_completions' | 'responses';
}

export interface AIProviderResponse {
  text: string;
  tokensUsed?: number;
  usage?: AIUsage;
  model: string;
  finishReason: string;
}

export interface AIUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  promptCacheHitTokens?: number;
  promptCacheMissTokens?: number;
}

export interface PromptPayload {
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

export interface IAIProvider {
  readonly providerName: string;
  readonly model: string;
  generate(payload: PromptPayload): Promise<AIProviderResponse>;
}
