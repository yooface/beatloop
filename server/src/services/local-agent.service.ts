import { spawn } from 'child_process';

export const CODEX_CLI_MODEL_ID = -1001;

export interface LocalAgentStatus {
  available: boolean;
  version?: string;
}

let codexStatusPromise: Promise<LocalAgentStatus> | null = null;

/** 应用加载模型列表时只检测一次，避免每次打开下拉框都启动进程。 */
export function detectCodexCli(): Promise<LocalAgentStatus> {
  if (codexStatusPromise) return codexStatusPromise;
  codexStatusPromise = new Promise(resolve => {
    const child = spawn('codex', ['--version'], {
      windowsHide: true,
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let output = '';
    const finish = (status: LocalAgentStatus) => resolve(status);
    const timer = setTimeout(() => { child.kill(); finish({ available: false }); }, 5000);
    child.stdout.on('data', chunk => { output += chunk.toString(); });
    child.on('error', () => { clearTimeout(timer); finish({ available: false }); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) { finish({ available: false }); return; }
      finish({ available: true, version: output.trim().replace(/^codex-cli\s*/i, '') || undefined });
    });
  });
  return codexStatusPromise;
}
