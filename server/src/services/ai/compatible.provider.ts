// OpenAI-compatible provider (DeepSeek, Qwen, Ollama, Groq, etc.)
import type { AIProviderConfig, AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';

export type CompatibleApiProtocol = 'chat_completions' | 'responses';

export function resolveCompatibleEndpoint(url: string | null | undefined, protocol: CompatibleApiProtocol): string {
  const base = String(url || '').replace(/\/+$/, '');
  if (base.endsWith('/chat/completions') || base.endsWith('/responses')) return base;
  return `${base}/${protocol === 'responses' ? 'responses' : 'chat/completions'}`;
}

export function buildCompatibleRequest(
  model: string,
  payload: PromptPayload,
  protocol: CompatibleApiProtocol,
) {
  if (protocol === 'responses') {
    return {
      model,
      max_output_tokens: Math.min(payload.maxTokens, 8192),
      reasoning: { effort: 'low' },
      instructions: payload.systemPrompt,
      input: payload.userPrompt,
    };
  }

  return {
    model,
    max_tokens: payload.maxTokens,
    temperature: payload.temperature,
    messages: [
      { role: 'system', content: payload.systemPrompt },
      { role: 'user', content: payload.userPrompt },
    ],
  };
}

export function parseCompatibleResponse(data: any, protocol: CompatibleApiProtocol) {
  if (protocol === 'responses') {
    const outputText = typeof data?.output_text === 'string'
      ? data.output_text
      : data?.output
        ?.flatMap((item: any) => item?.content || [])
        ?.filter((item: any) => item?.type === 'output_text' && typeof item?.text === 'string')
        ?.map((item: any) => item.text)
        ?.join('') || '';

    return {
      text: outputText,
      model: data?.model,
      finishReason: data?.status || 'completed',
      usage: data?.usage ? {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens,
        totalTokens: data.usage.total_tokens,
        promptCacheHitTokens: data.usage.input_tokens_details?.cached_tokens,
      } : undefined,
      apiError: data?.error,
    };
  }

  const message = data?.choices?.[0]?.message;
  return {
    text: message?.content || '',
    reasoning: message?.reasoning_content || '',
    model: data?.model,
    finishReason: data?.choices?.[0]?.finish_reason || 'stop',
    usage: data?.usage ? {
      promptTokens: data.usage.prompt_tokens,
      completionTokens: data.usage.completion_tokens,
      totalTokens: data.usage.total_tokens,
      promptCacheHitTokens: data.usage.prompt_cache_hit_tokens,
      promptCacheMissTokens: data.usage.prompt_cache_miss_tokens,
    } : undefined,
    apiError: data?.error,
  };
}

/** 验证兼容接口的响应结构；正文允许为空，因为推理模型可能在 token 截断时只返回 reasoning_content。 */
export function hasCompatibleResponseShape(data: any, protocol: CompatibleApiProtocol) {
  if (protocol === 'responses') {
    return typeof data?.output_text === 'string' || Array.isArray(data?.output);
  }
  const message = data?.choices?.[0]?.message;
  return Array.isArray(data?.choices)
    && typeof message === 'object'
    && message !== null
    && Object.prototype.hasOwnProperty.call(message, 'content')
    && (message.content === null || typeof message.content === 'string');
}

export class CompatibleProvider implements IAIProvider {
  readonly providerName = 'compatible';
  readonly model: string;
  private endpoint: string;
  private apiKey: string;
  private apiProtocol: CompatibleApiProtocol;

  constructor(config: AIProviderConfig) {
    this.model = config.model || 'default';
    this.apiProtocol = config.apiProtocol || 'chat_completions';
    this.endpoint = resolveCompatibleEndpoint(
      config.customEndpoint || 'http://localhost:11434/v1',
      this.apiProtocol,
    );
    this.apiKey = config.apiKey;
  }

  private describeNetworkError(err: unknown): string {
    const message = err instanceof Error ? err.message : String(err);
    const cause = err instanceof Error ? (err as Error & { cause?: { code?: string; message?: string } }).cause : undefined;
    const code = cause?.code;

    if (code === 'UND_ERR_CONNECT_TIMEOUT') {
      return `连接 AI 服务超时，请检查网络、代理或接口地址是否可访问：${this.endpoint}`;
    }
    if (code === 'ENOTFOUND') {
      return `无法解析 AI 服务域名，请检查接口地址或 DNS：${this.endpoint}`;
    }
    if (code === 'ECONNREFUSED') {
      return `AI 服务拒绝连接，请检查接口地址和服务状态：${this.endpoint}`;
    }
    if (code === 'ECONNRESET') {
      return `AI 服务连接被重置，请稍后重试或检查网络代理：${this.endpoint}`;
    }

    return `调用 AI 服务失败：${message}`;
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const body = buildCompatibleRequest(this.model, payload, this.apiProtocol);
    const effectiveMaxTokens = this.apiProtocol === 'responses'
      ? Math.min(payload.maxTokens, 8192)
      : payload.maxTokens;

    console.log(`[CompatibleProvider] Calling ${this.endpoint}`);
    console.log(
      `[CompatibleProvider] Protocol: ${this.apiProtocol}, model: ${this.model}, ` +
      `maxTokens: ${effectiveMaxTokens}, temperature: ${this.apiProtocol === 'responses' ? 'omitted' : payload.temperature}, ` +
      `reasoningEffort: ${this.apiProtocol === 'responses' ? 'low' : 'default'}`,
    );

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
      throw new Error(this.describeNetworkError(err));
    }

    console.log(`[CompatibleProvider] HTTP status: ${resp.status} ${resp.statusText}`);

    const rawBody = await resp.text();

    if (!resp.ok) {
      console.error(`[CompatibleProvider] Error response body: ${rawBody.slice(0, 1000)}`);
      throw new Error(`AI provider error (${resp.status}): ${rawBody.slice(0, 500)}`);
    }

    console.log(`[CompatibleProvider] Response body length: ${rawBody.length}`);

    let data: any;

    try {
      data = JSON.parse(rawBody);
    } catch {
      console.error(`[CompatibleProvider] Failed to parse response as JSON. Raw: ${rawBody.slice(0, 1000)}`);
      throw new Error(`AI returned non-JSON response: ${rawBody.slice(0, 300)}`);
    }

    // Check for API-level errors hidden in 200 responses
    const parsed = parseCompatibleResponse(data, this.apiProtocol);
    const apiErrorMessage = typeof parsed.apiError === 'string'
      ? parsed.apiError
      : parsed.apiError?.message;
    if (apiErrorMessage) {
      console.error(`[CompatibleProvider] API error in response: ${apiErrorMessage}`);
      throw new Error(`AI API error: ${apiErrorMessage}`);
    }

    const text = parsed.text;
    const reasoning = 'reasoning' in parsed ? parsed.reasoning || '' : '';

    // If content is empty but reasoning exists, the model used all tokens on thinking
    if (!text && reasoning) {
      console.error(`[CompatibleProvider] Reasoning model exhausted tokens on thinking.`);
      console.error(`[CompatibleProvider] Reasoning length: ${reasoning.length}, preview: ${reasoning.slice(0, 300)}`);
      console.error(`[CompatibleProvider] Token budget: max_tokens=${payload.maxTokens}, finish_reason=${parsed.finishReason}`);

      throw new Error(
        `推理模型 "${this.model}" 在思考阶段耗尽了所有 tokens（${payload.maxTokens}），没有留下空间输出 JSON。\n\n` +
        `解决方案（任选一个）：\n` +
        `1. 换成非推理模型，如 deepseek-chat（DeepSeek-V3）— 推荐，JSON 生成效果最好\n` +
        `2. 或者将 max_tokens 调到 16384 以上（在服务器配置中修改）`
      );
    }

    if (!text) {
      console.error(`[CompatibleProvider] Empty response. Finish reason: ${parsed.finishReason || 'none'}. Full keys:`, Object.keys(data).join(', '));
      throw new Error(
        `AI 返回了空内容（finish_reason: ${parsed.finishReason || 'none'}）。\n` +
        `模型 "${this.model}" 可能不存在或无权访问。请检查模型名称是否正确。`
      );
    }

    console.log(
      `[CompatibleProvider] Success. model=${parsed.model || this.model}, finish=${parsed.finishReason}, ` +
      `tokens=${parsed.usage?.totalTokens ?? 'n/a'}, textLength=${text.length}`,
    );
    console.log(`[CompatibleProvider] Text preview: ${text.slice(0, 500)}`);

    return {
      text,
      tokensUsed: parsed.usage?.totalTokens,
      usage: parsed.usage,
      model: parsed.model || this.model,
      finishReason: parsed.finishReason,
    };
  }
}
