import { spawn } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import type { AIProviderConfig, AIProviderResponse, IAIProvider, PromptPayload } from './provider.interface';
import { createCommandEnvironment } from '../local-agent.service';

/** 通过用户已登录的 Codex CLI 运行本机创作任务；不读取或保存任何 API Key。 */
export class CodexCliProvider implements IAIProvider {
  readonly providerName = 'codex-cli';
  readonly model: string;
  private readonly command: string;

  constructor(config: AIProviderConfig & { command?: string }) {
    this.model = config.model || '本机 Codex 默认模型';
    this.command = config.command || 'codex';
  }

  async generate(payload: PromptPayload): Promise<AIProviderResponse> {
    const prompt = [
      '你在 Beat Loop 本机应用中担任音乐编排引擎。',
      '不要读取文件、不要执行命令、不要解释过程。仅输出符合下方要求的 JSON。',
      '', 'SYSTEM INSTRUCTIONS:', payload.systemPrompt,
      '', 'USER REQUEST:', payload.userPrompt,
    ].join('\n');
    const text = await runCodex(this.command, prompt);
    return { text, model: this.model, finishReason: 'stop' };
  }
}

function runCodex(command: string, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const workDir = mkdtempSync(join(tmpdir(), 'beat-loop-codex-'));
    const outputFile = join(workDir, 'result.json');
    const finish = (callback: () => void) => {
      try { rmSync(workDir, { recursive: true, force: true }); } catch { /* noop */ }
      callback();
    };
    const child = spawn(command, ['exec', '--ephemeral', '--sandbox', 'read-only', '--skip-git-repo-check', '-C', workDir, '-o', outputFile, '-'], {
      cwd: workDir,
      windowsHide: true,
      shell: process.platform === 'win32',
      env: createCommandEnvironment(command, { CI: '1', NO_COLOR: '1', FORCE_COLOR: '0' }),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const limit = 5 * 1024 * 1024;
    const timer = setTimeout(() => child.kill(), 180_000);
    child.stdout.on('data', chunk => { if (stdout.length < limit) stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { if (stderr.length < limit) stderr += chunk.toString(); });
    child.stdin.end(prompt);
    child.on('error', error => {
      clearTimeout(timer);
      finish(() => {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') reject(new Error('未检测到 Codex CLI。请先安装并执行 codex login。'));
        else reject(error);
      });
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) {
        finish(() => reject(new Error(`Codex CLI 执行失败（${code ?? '已中断'}）：${stderr.trim().slice(-1200) || '未返回错误详情'}`)));
        return;
      }
      let result = '';
      try { result = readFileSync(outputFile, 'utf-8').trim(); } catch { result = stdout.trim(); }
      finish(() => {
        if (!result) reject(new Error(`Codex CLI 未返回内容：${stderr.trim().slice(-800) || '请确认已完成 codex login'}`));
        else resolve(result);
      });
    });
  });
}
