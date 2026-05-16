// AI Provider Interface — abstraction over Claude, OpenAI, and compatible APIs

export interface AIProviderConfig {
  apiKey: string;
  model?: string;
  customEndpoint?: string;
}

export interface AIProviderResponse {
  text: string;
  tokensUsed?: number;
  model: string;
  finishReason: string;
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
