import { Router } from 'express';
import { getPool } from '../../db/connection';
import { createProvider } from '../../services/ai/provider-factory';
import { createProviderFromModel, isCodexCliModel } from '../../services/model.service';
import {
  buildCompatibleRequest,
  hasCompatibleResponseShape,
  parseCompatibleResponse,
  resolveCompatibleEndpoint,
  type CompatibleApiProtocol,
} from '../../services/ai/compatible.provider';
import { PROVIDER_CATALOG, discoverProviderModels, getProviderCatalogItem } from '../../services/ai/provider-catalog.service';

const router = Router();

function maskApiKey(value?: string) {
  if (!value) return '';
  if (value.length <= 10) return '****';
  return `${value.slice(0, 6)}****${value.slice(-4)}`;
}

function sanitizeDiagnostic(value: unknown, secret: string, depth = 0): unknown {
  if (depth > 6) return '[Max depth reached]';
  if (typeof value === 'string') {
    return secret ? value.split(secret).join('[REDACTED]') : value;
  }
  if (value === null || value === undefined || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 100).map(item => sanitizeDiagnostic(item, secret, depth + 1));
  }
  if (typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    const keys = new Set([
      ...Object.keys(source),
      ...Object.getOwnPropertyNames(value),
    ]);
    for (const key of keys) {
      if (/authorization|api[-_]?key|access[-_]?token|secret/i.test(key)) {
        result[key] = '[REDACTED]';
        continue;
      }
      try {
        result[key] = sanitizeDiagnostic(source[key], secret, depth + 1);
      } catch {
        result[key] = '[Unreadable]';
      }
    }
    return result;
  }
  return String(value);
}

function assertSafeTestEndpoint(endpoint: string) {
  const url = new URL(endpoint);
  const hostname = url.hostname.toLowerCase();
  const ipv4 = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  const privateIpv4 = ipv4 && (() => {
    const [a, b] = ipv4.slice(1).map(Number);
    return a === 10
      || a === 127
      || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168)
      || (a === 169 && b === 254)
      || a === 0;
  })();
  if (url.protocol !== 'https:' || hostname === 'localhost' || hostname.endsWith('.localhost') || privateIpv4) {
    throw new Error(`不允许测试非 HTTPS 或内网 Endpoint：${endpoint}`);
  }
}

async function testCompatibleModel(model: any) {
  const protocol: CompatibleApiProtocol = model.api_protocol === 'responses'
    ? 'responses'
    : 'chat_completions';
  const endpoint = resolveCompatibleEndpoint(model.endpoint_url, protocol);
  assertSafeTestEndpoint(endpoint);
  const testPayload = {
    systemPrompt: 'Return only a short valid JSON object.',
    userPrompt: 'Return {"ok":true}.',
    // 推理模型的 max_tokens 同时包含思考过程；32 很容易在输出正文前就耗尽。
    maxTokens: 512,
    temperature: 0,
  };
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${model.api_key}`,
    },
    body: JSON.stringify(buildCompatibleRequest(model.model_id, testPayload, protocol)),
    signal: AbortSignal.timeout(30_000),
  });
  const rawBody = await response.text();
  const headers = Object.fromEntries(response.headers.entries());
  const contentType = response.headers.get('content-type') || '';
  let parsedBody: any = null;
  let parseError = '';

  try {
    parsedBody = JSON.parse(rawBody);
  } catch (error) {
    parseError = error instanceof Error ? error.message : String(error);
  }

  const normalized = parsedBody ? parseCompatibleResponse(parsedBody, protocol) : null;
  const responseText = normalized?.text;
  const reasoningText = normalized && 'reasoning' in normalized ? normalized.reasoning : '';
  const apiError = normalized?.apiError;
  const schemaValid = hasCompatibleResponseShape(parsedBody, protocol);
  const hasResponseText = typeof responseText === 'string' && responseText.length > 0;
  const ok = response.ok && !apiError && schemaValid;
  let validationError = '';
  let responseWarning = '';

  if (!response.ok) {
    validationError = `HTTP 请求失败：${response.status} ${response.statusText}`;
  } else if (!contentType.toLowerCase().includes('json')) {
    validationError = `接口返回了 ${contentType || '未知 Content-Type'}，不是 JSON。当前地址很可能是网站页面而不是 OpenAI-compatible API。`;
  } else if (parseError) {
    validationError = `响应无法解析为 JSON：${parseError}`;
  } else if (apiError) {
    validationError = `API 返回错误：${typeof apiError === 'string' ? apiError : JSON.stringify(apiError)}`;
  } else if (!schemaValid) {
    validationError = protocol === 'responses'
      ? '响应 JSON 中缺少 Responses API 的 output_text 或 output[].content[].text。'
      : '响应 JSON 中缺少 choices[0].message.content，不符合 Chat Completions 格式。';
  } else if (!hasResponseText && reasoningText && normalized?.finishReason === 'length') {
    responseWarning = '连接与鉴权成功，但测试输出额度被推理过程耗尽；正式生成时请提高 max_tokens 或关闭思考模式。';
  } else if (!hasResponseText) {
    responseWarning = '连接与鉴权成功，但模型本次返回的正文为空。';
  }

  return {
    ok,
    httpStatus: response.status,
    httpStatusText: response.statusText,
    endpoint,
    apiProtocol: protocol,
    contentType,
    validationError: validationError || undefined,
    responseWarning: responseWarning || undefined,
    endpointHint: !ok
      ? `当前按 ${protocol === 'responses' ? 'Responses' : 'Chat Completions'} 协议请求。请确认协议类型和完整请求地址是否与服务商一致。`
      : undefined,
    responseHeaders: headers,
    responseBody: rawBody.slice(0, 100_000),
    responseTruncated: rawBody.length > 100_000,
    parsedResponse: parsedBody,
    responseText: hasResponseText ? responseText : undefined,
  };
}

// GET /api/admin/models — list all system models without exposing raw api_key
router.get('/catalog', (_req, res) => {
  res.json({
    providers: PROVIDER_CATALOG.map(({ authType: _authType, listModelsPath: _listModelsPath, ...item }) => item),
  });
});

router.post('/catalog/:providerId/models', async (req, res) => {
  const provider = getProviderCatalogItem(req.params.providerId);
  const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
  if (!provider) {
    res.status(404).json({ error: '未找到该厂商配置' });
    return;
  }
  if (!apiKey) {
    res.status(400).json({ error: '请先填写 API Key' });
    return;
  }
  const result = await discoverProviderModels(provider, apiKey);
  res.json(result);
});

router.get('/', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT * FROM ai_models ORDER BY sort_order, id',
    ) as any;
    res.json({
      models: rows.map((row: any) => ({
        ...row,
        api_key: '',
        api_key_masked: maskApiKey(row.api_key),
      })),
    });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load models' });
  }
});

router.post('/:id/test', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: '无效的模型 ID' });
    return;
  }

  const [[model]] = await getPool().query(
    'SELECT * FROM ai_models WHERE id = ?',
    [id],
  ) as any;
  if (!model) {
    res.status(404).json({ error: '模型不存在' });
    return;
  }

  const startedAt = Date.now();
  const base = {
    modelId: model.id,
    name: model.name,
    provider: model.provider,
    configuredModel: model.model_id,
    configuredEndpoint: model.endpoint_url || null,
    apiProtocol: model.api_protocol || 'chat_completions',
    apiKey: maskApiKey(model.api_key),
  };

  try {
    if (model.provider === 'compatible') {
      const result = await testCompatibleModel(model);
      res.json({
        ...base,
        ...result,
        elapsedMs: Date.now() - startedAt,
      });
      return;
    }

  const provider = isCodexCliModel(model)
    ? await createProviderFromModel(model.id)
    : createProvider(model.provider, {
      apiKey: model.api_key,
      model: model.model_id,
      customEndpoint: model.endpoint_url || undefined,
      apiProtocol: model.api_protocol || 'chat_completions',
    });
    const response = await provider.generate({
      systemPrompt: 'Return only a short valid JSON object.',
      userPrompt: 'Return {"ok":true}.',
      maxTokens: 32,
      temperature: 0,
    });
    res.json({
      ...base,
      ok: true,
      elapsedMs: Date.now() - startedAt,
      resolvedModel: response.model,
      finishReason: response.finishReason,
      tokensUsed: response.tokensUsed,
      usage: response.usage,
      responseText: response.text,
    });
  } catch (error) {
    res.json({
      ...base,
      ok: false,
      elapsedMs: Date.now() - startedAt,
      error: sanitizeDiagnostic(error, model.api_key),
    });
  }
});

// POST /api/admin/models — create system model
router.post('/', async (req, res) => {
  const { name, provider, model_id, api_key, endpoint_url, api_protocol, is_active, sort_order } = req.body;
  const isCodexCli = endpoint_url === 'local://codex-cli';
  if (!name || !provider || !model_id || (!api_key && !isCodexCli)) {
    res.status(400).json({ error: isCodexCli ? '名称、提供商和模型为必填' : '名称、提供商、模型ID、API Key 为必填' }); return;
  }
  if (api_protocol && !['chat_completions', 'responses'].includes(api_protocol)) {
    res.status(400).json({ error: '不支持的 API 协议' }); return;
  }

  try {
    const [result] = await getPool().query(
      `INSERT INTO ai_models (name, provider, model_id, api_key, endpoint_url, api_protocol, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, provider, model_id, api_key || (isCodexCli ? 'local-agent' : ''), endpoint_url || null, api_protocol || 'chat_completions', is_active ?? 1, sort_order ?? 0],
    ) as any;
    res.status(201).json({
      model: {
        id: result.insertId,
        ...req.body,
        api_key: '',
        api_key_masked: maskApiKey(api_key),
      },
    });
  } catch (e: any) {
    res.status(500).json({ error: '模型添加失败' });
  }
});

// PUT /api/admin/models/:id — update system model
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }
  if (req.body.api_protocol && !['chat_completions', 'responses'].includes(req.body.api_protocol)) {
    res.status(400).json({ error: '不支持的 API 协议' }); return;
  }

  const allowed = ['name', 'provider', 'model_id', 'api_key', 'endpoint_url', 'api_protocol', 'is_active', 'is_default', 'sort_order'];
  const sets: string[] = [];
  const values: any[] = [];
  for (const f of allowed) {
    if (req.body[f] !== undefined) {
      if (f === 'api_key' && String(req.body[f]).trim() === '') continue;
      sets.push(`${f} = ?`);
      values.push(req.body[f]);
    }
  }
  if (sets.length === 0) { res.status(400).json({ error: '没有要更新的字段' }); return; }

  values.push(id);
  await getPool().query(`UPDATE ai_models SET ${sets.join(', ')} WHERE id = ?`, values);
  res.json({ ok: true });
});

// DELETE /api/admin/models/:id
router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await getPool().query('DELETE FROM ai_models WHERE id = ?', [id]);
  res.json({ ok: true });
});

// PUT /api/admin/models/:id/set-default
router.put('/:id/set-default', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }

  await getPool().query('UPDATE ai_models SET is_default = 0');
  await getPool().query('UPDATE ai_models SET is_default = 1 WHERE id = ?', [id]);
  res.json({ ok: true });
});

export default router;
