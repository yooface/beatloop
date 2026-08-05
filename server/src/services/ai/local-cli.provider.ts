import { spawn } from 'child_process';
import { mkdtempSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import type { AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';
import type { LocalAgentStatus } from '../local-agent.service';
import { createCommandEnvironment } from '../local-agent.service';

const LOCAL_AGENT_TIMEOUT_MS = Math.max(
  60_000,
  Number(process.env.BEAT_LOOP_LOCAL_AGENT_TIMEOUT_MS || 600_000),
);

export class LocalCliProvider implements IAIProvider {
  readonly providerName: string;
  readonly model: string;

  constructor(private readonly agent: LocalAgentStatus, model?: string) {
    this.providerName = agent.providerName;
    this.model = model || `本机 ${agent.name} 默认模型`;
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const prompt = [
      '你在 Beat Loop 本机应用中担任音乐编排引擎。',
      '不要读取文件、不要执行命令、不要解释过程。仅输出符合下方要求的 JSON。',
      '', 'SYSTEM INSTRUCTIONS:', payload.systemPrompt,
      '', 'USER REQUEST:', payload.userPrompt,
    ].join('\n');
    const text = await runLocalCli(this.agent, prompt);
    return { text, model: this.model, finishReason: 'stop' };
  }
}

function argsForAgent(agent: LocalAgentStatus): string[] {
  switch (agent.id) {
    case 'codex': return ['exec', '--ephemeral', '--sandbox', 'read-only', '--skip-git-repo-check', '-'];
    case 'claude': return ['-p', '--output-format', 'text'];
    // 显式指定默认文本格式，避免用户的 OpenCode 配置把输出切成事件 JSON。
    case 'opencode': return ['run', '--format', 'default'];
    case 'qwen': return ['-p'];
    case 'kilo': return ['run'];
    case 'zai': return ['-p'];
  }
}

function runLocalCli(agent: LocalAgentStatus, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const workDir = mkdtempSync(join(tmpdir(), 'beat-loop-agent-'));
    const cleanup = () => {
      try { rmSync(workDir, { recursive: true, force: true }); } catch { /* 临时目录会由系统清理 */ }
    };
    const finish = (callback: () => void) => {
      cleanup();
      callback();
    };
    const child = spawn(agent.command, argsForAgent(agent), {
      cwd: workDir,
      windowsHide: true,
      shell: process.platform === 'win32',
      env: createCommandEnvironment(agent.command, { CI: '1', NO_COLOR: '1', FORCE_COLOR: '0' }),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const limit = 8 * 1024 * 1024;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, LOCAL_AGENT_TIMEOUT_MS);
    child.stdout.on('data', chunk => { if (stdout.length < limit) stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { if (stderr.length < limit) stderr += chunk.toString(); });
    child.stdin.end(prompt);
    child.on('error', error => {
      clearTimeout(timer);
      finish(() => reject((error as NodeJS.ErrnoException).code === 'ENOENT'
        ? new Error(`未检测到 ${agent.name}。请先安装并完成登录。`)
        : error));
    });
    child.on('close', code => {
      clearTimeout(timer);
      const errorTail = stderr.trim().slice(-1800);
      if (timedOut) {
        finish(() => reject(new Error(`${agent.name} 执行超时（${Math.round(LOCAL_AGENT_TIMEOUT_MS / 1000)} 秒）。${errorTail || '未返回错误详情，请确认本机 Agent 登录状态和当前模型。'}`)));
        return;
      }
      if (code !== 0) {
        finish(() => reject(new Error(`${agent.name} 执行失败（${code ?? '已中断'}）：${errorTail || '未返回错误详情'}`)));
        return;
      }
      const result = stdout.trim();
      if (!result) {
        finish(() => reject(new Error(`${agent.name} 未返回内容：${errorTail.slice(-1200) || '请确认本机 Agent 已完成登录'}`)));
        return;
      }
      finish(() => resolve(result));
    });
  });
}
