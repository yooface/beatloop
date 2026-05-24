// OpenAI-compatible provider (DeepSeek, Qwen, Ollama, Groq, etc.)
import type { AIProviderConfig, AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';

export class CompatibleProvider implements IAIProvider {
  readonly providerName = 'compatible';
  readonly model: string;
  private endpoint: string;
  private apiKey: string;

  constructor(config: AIProviderConfig) {
    this.model = config.model || 'default';
    this.endpoint = this.normalizeEndpoint(config.customEndpoint || 'http://localhost:11434/v1');
    this.apiKey = config.apiKey;
  }

  private normalizeEndpoint(url: string): string {
    // Strip trailing slash
    let base = url.replace(/\/+$/, '');
    // Auto-append /chat/completions if not already present
    if (!base.endsWith('/chat/completions')) {
      base = `${base}/chat/completions`;
    }
    return base;
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const body = {
      model: this.model,
      max_tokens: payload.maxTokens,
      temperature: payload.temperature,
      messages: [
        { role: 'system', content: payload.systemPrompt },
        { role: 'user', content: payload.userPrompt },
      ],
    };

    console.log(`[CompatibleProvider] Calling ${this.endpoint}`);
    console.log(`[CompatibleProvider] Model: ${this.model}, maxTokens: ${payload.maxTokens}, temperature: ${payload.temperature}`);

    let resp: Response;
    try {
      resp = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      console.error(`[CompatibleProvider] Network error:`, err);
      throw new Error(`Network error calling AI endpoint: ${err instanceof Error ? err.message : String(err)}`);
    }

    console.log(`[CompatibleProvider] HTTP status: ${resp.status} ${resp.statusText}`);

    const rawBody = await resp.text();

    if (!resp.ok) {
      console.error(`[CompatibleProvider] Error response body: ${rawBody.slice(0, 1000)}`);
      throw new Error(`AI provider error (${resp.status}): ${rawBody.slice(0, 500)}`);
    }

    console.log(`[CompatibleProvider] Response body length: ${rawBody.length}`);

    let data: {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
      usage?: { total_tokens?: number };
      model?: string;
      error?: { message?: string };
    };

    try {
      data = JSON.parse(rawBody);
    } catch {
      console.error(`[CompatibleProvider] Failed to parse response as JSON. Raw: ${rawBody.slice(0, 1000)}`);
      throw new Error(`AI returned non-JSON response: ${rawBody.slice(0, 300)}`);
    }

    // Check for API-level errors hidden in 200 responses
    if (data.error?.message) {
      console.error(`[CompatibleProvider] API error in response: ${data.error.message}`);
      throw new Error(`AI API error: ${data.error.message}`);
    }

    // Handle reasoning models (e.g., DeepSeek-R1, DeepSeek-v4-pro)
    // These put thinking in `reasoning_content`, and the actual answer in `content`
    const message = data.choices?.[0]?.message;
    let text = message?.content || '';
    const reasoning = (message as { reasoning_content?: string } | undefined)?.reasoning_content || '';

    // If content is empty but reasoning exists, the model used all tokens on thinking
    if (!text && reasoning) {
      console.error(`[CompatibleProvider] Reasoning model exhausted tokens on thinking.`);
      console.error(`[CompatibleProvider] Reasoning length: ${reasoning.length}, preview: ${reasoning.slice(0, 300)}`);
      console.error(`[CompatibleProvider] Token budget: max_tokens=${payload.maxTokens}, finish_reason=${data.choices?.[0]?.finish_reason}`);

      throw new Error(
        `推理模型 "${this.model}" 在思考阶段耗尽了所有 tokens（${payload.maxTokens}），没有留下空间输出 JSON。\n\n` +
        `解决方案（任选一个）：\n` +
        `1. 换成非推理模型，如 deepseek-chat（DeepSeek-V3）— 推荐，JSON 生成效果最好\n` +
        `2. 或者将 max_tokens 调到 16384 以上（在服务器配置中修改）`
      );
    }

    if (!text) {
      console.error(`[CompatibleProvider] Empty response. Finish reason: ${data.choices?.[0]?.finish_reason || 'none'}. Full keys:`, Object.keys(data).join(', '));
      throw new Error(
        `AI 返回了空内容（finish_reason: ${data.choices?.[0]?.finish_reason || 'none'}）。\n` +
        `模型 "${this.model}" 可能不存在或无权访问。请检查模型名称是否正确。`
      );
    }

    console.log(
      `[CompatibleProvider] Success. model=${data.model || this.model}, finish=${data.choices?.[0]?.finish_reason || 'stop'}, ` +
      `tokens=${data.usage?.total_tokens ?? 'n/a'}, textLength=${text.length}`,
    );
    console.log(`[CompatibleProvider] Text preview: ${text.slice(0, 500)}`);

    return {
      text,
      tokensUsed: data.usage?.total_tokens,
      model: data.model || this.model,
      finishReason: data.choices?.[0]?.finish_reason || 'stop',
    };
  }
}
