import { spawn } from 'child_process';
import type { AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';
import type { LocalAgentStatus } from '../local-agent.service';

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
    case 'opencode': return ['run'];
    case 'qwen': return ['-p'];
    case 'kilo': return ['run'];
    case 'zai': return ['-p'];
  }
}

function runLocalCli(agent: LocalAgentStatus, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(agent.command, argsForAgent(agent), {
      windowsHide: true,
      shell: process.platform === 'win32',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const limit = 8 * 1024 * 1024;
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`${agent.name} 执行超时，请检查本机登录状态。`));
    }, 180_000);
    child.stdout.on('data', chunk => { if (stdout.length < limit) stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { if (stderr.length < limit) stderr += chunk.toString(); });
    child.stdin.end(prompt);
    child.on('error', error => {
      clearTimeout(timer);
      reject((error as NodeJS.ErrnoException).code === 'ENOENT'
        ? new Error(`未检测到 ${agent.name}。请先安装并完成登录。`)
        : error);
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`${agent.name} 执行失败（${code ?? '已中断'}）：${stderr.trim().slice(-1200) || '未返回错误详情'}`));
        return;
      }
      const result = stdout.trim();
      if (!result) {
        reject(new Error(`${agent.name} 未返回内容：${stderr.trim().slice(-800) || '请确认本机 Agent 已完成登录'}`));
        return;
      }
      resolve(result);
    });
  });
}
