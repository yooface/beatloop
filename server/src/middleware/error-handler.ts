// Global error handler middleware
import type { Request, Response, NextFunction } from 'express';

function sanitizeErrorMessage(value: unknown): string {
  const message = value instanceof Error ? value.message : String(value || '未知错误');
  return message
    .replace(/(Bearer\s+)[^\s,;"']+/gi, '$1***')
    .replace(/((?:api[_ -]?key|authorization)\s*[:=]\s*)[^\s,;"']+/gi, '$1***')
    .replace(/\b(sk-[a-zA-Z0-9_-]{8,})\b/g, 'sk-***')
    .slice(0, 1800);
}

function getSafeMessage(message: string): string {
  // 本机 Agent 的 stderr 是排查 CLI 失败的唯一线索，保留已脱敏的详细信息。
  if (/^(?:Codex CLI|Claude Code|OpenCode|Qwen Code|Kilo Code|Z Code)\b/i.test(message)) return message;
  if (/model not found|inactive|未找到.*模型|模型.*不存在/i.test(message)) return '所选 API 连接不可用，请到“模型设置”检查它是否已启用。';
  if (/unauthorized|\b401\b|invalid api key|api key.*invalid|认证/i.test(message)) return 'API Key 无效或已过期，请到“模型设置”更新后重新测试。';
  if (/rate limit|\b429\b|限流/i.test(message)) return '模型服务触发限流，请稍后再试或更换 API 连接。';
  if (/timeout|timed out|超时/i.test(message)) return '调用模型服务超时，请检查网络、代理或稍后重试。';
  if (/ECONNREFUSED|ENOTFOUND|network|fetch failed|无法解析|拒绝连接|连接 AI 服务/i.test(message)) return `无法连接模型服务：${message}`;
  if (/parse|json|格式/i.test(message)) return `模型返回内容无法解析：${message}`;
  return message || '生成过程发生未知错误。';
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  const requestId = String(res.locals.requestId || `err_${Date.now().toString(36)}`);
  const rawMessage = sanitizeErrorMessage(err);
  const safeMessage = getSafeMessage(rawMessage);
  console.error(`[Error:${requestId}] ${err.name}: ${rawMessage}`);

  if (rawMessage.startsWith('AI_')) {
    res.status(502).json({ error: rawMessage, requestId, recoverable: true });
    return;
  }

  if (/timeout/i.test(rawMessage)) {
    res.status(504).json({ error: safeMessage, requestId, recoverable: true });
    return;
  }

  if (/rate limit|\b429\b/i.test(rawMessage)) {
    res.status(429).json({ error: safeMessage, requestId, recoverable: true });
    return;
  }

  if (/auth|api key|unauthorized|\b401\b/i.test(rawMessage)) {
    res.status(401).json({ error: safeMessage, requestId, recoverable: false });
    return;
  }

  res.status(500).json({ error: safeMessage, requestId, recoverable: true });
}
