import { spawn } from 'child_process';
import { accessSync, constants, readdirSync } from 'fs';
import { homedir } from 'os';
import { delimiter, dirname, isAbsolute, join } from 'path';

export type LocalAgentId = 'codex' | 'claude' | 'opencode' | 'qwen' | 'kilo' | 'zai';

export interface LocalAgentDefinition {
  id: LocalAgentId;
  name: string;
  command: string;
  aliases: string[];
  providerName: string;
}

export interface LocalAgentStatus extends LocalAgentDefinition {
  available: boolean;
  version?: string;
}

export const LOCAL_AGENT_DEFINITIONS: LocalAgentDefinition[] = [
  { id: 'codex', name: 'Codex CLI', command: 'codex', aliases: ['codex'], providerName: 'codex-cli' },
  { id: 'claude', name: 'Claude Code', command: 'claude', aliases: ['claude'], providerName: 'claude-code' },
  { id: 'opencode', name: 'OpenCode', command: 'opencode', aliases: ['opencode'], providerName: 'opencode' },
  { id: 'qwen', name: 'Qwen Code', command: 'qwen', aliases: ['qwen', 'qwen-code'], providerName: 'qwen-code' },
  { id: 'kilo', name: 'Kilo Code', command: 'kilo', aliases: ['kilo', 'kilocode'], providerName: 'kilo-code' },
  { id: 'zai', name: 'Z Code', command: 'zai', aliases: ['zai', 'z-code'], providerName: 'z-code' },
];

export const LOCAL_AGENT_MODEL_IDS: Record<LocalAgentId, number> = {
  codex: -1001,
  claude: -1002,
  opencode: -1003,
  qwen: -1004,
  kilo: -1005,
  zai: -1006,
};

let localAgentsPromise: Promise<LocalAgentStatus[]> | null = null;

function isExecutable(filePath: string) {
  try {
    accessSync(filePath, process.platform === 'win32' ? constants.F_OK : constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function listVersionBinDirectories(root: string, suffix: string[]) {
  try {
    return readdirSync(root, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort((left, right) => right.localeCompare(left, undefined, { numeric: true }))
      .map(version => join(root, version, ...suffix));
  } catch {
    return [];
  }
}

/**
 * Finder 启动的 macOS App 不会读取用户 shell 配置，因此 PATH 通常不含 NVM、Volta 等目录。
 * 在环境 PATH 之外补充常见用户级安装位置，并返回可直接交给 spawn 的绝对路径。
 */
export function resolveCommandCandidates(aliases: string[]) {
  const home = homedir();
  const searchDirectories = [
    ...(process.env.PATH || '').split(delimiter).filter(Boolean),
    join(home, '.local', 'bin'),
    join(home, '.npm-global', 'bin'),
    join(home, '.volta', 'bin'),
    join(home, '.bun', 'bin'),
    join(home, '.cargo', 'bin'),
    join(home, 'Library', 'pnpm'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/opt/local/bin',
    ...listVersionBinDirectories(join(home, '.nvm', 'versions', 'node'), ['bin']),
    ...listVersionBinDirectories(join(home, '.local', 'share', 'fnm', 'node-versions'), ['installation', 'bin']),
    ...listVersionBinDirectories(join(home, 'Library', 'Application Support', 'fnm', 'node-versions'), ['installation', 'bin']),
  ];
  const executableNames = process.platform === 'win32'
    ? aliases.flatMap(alias => [alias, `${alias}.exe`, `${alias}.cmd`, `${alias}.bat`])
    : aliases;
  const resolved = searchDirectories.flatMap(directory =>
    executableNames.map(executable => join(directory, executable)),
  ).filter(isExecutable);

  // Windows 仍需保留裸命令，以便 shell 使用 PATHEXT 和系统 App Paths 继续查找。
  const fallbackAliases = process.platform === 'win32' ? aliases : [];
  return [...new Set([...resolved, ...fallbackAliases])];
}

/** npm 安装的 CLI 通常使用 `#!/usr/bin/env node`，必须同时让其所在目录中的 Node 可见。 */
export function createCommandEnvironment(command: string, overrides: NodeJS.ProcessEnv = {}) {
  const commandDirectory = isAbsolute(command) ? dirname(command) : '';
  const inheritedPath = overrides.PATH ?? process.env.PATH ?? '';
  return {
    ...process.env,
    ...overrides,
    PATH: [commandDirectory, inheritedPath].filter(Boolean).join(delimiter),
  };
}

function detectCommand(definition: LocalAgentDefinition): Promise<LocalAgentStatus> {
  return new Promise(resolve => {
    let settled = false;
    const candidates = resolveCommandCandidates(definition.aliases);
    let candidateIndex = 0;

    const finish = (status: LocalAgentStatus) => {
      if (settled) return;
      settled = true;
      resolve(status);
    };

    const tryNextCandidate = () => {
      const command = candidates[candidateIndex++];
      if (!command) {
        finish({ ...definition, available: false });
        return;
      }

      let output = '';
      let advanced = false;
      const child = spawn(command, ['--version'], {
        windowsHide: true,
        shell: process.platform === 'win32',
        env: createCommandEnvironment(command),
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const advance = () => {
        if (advanced || settled) return;
        advanced = true;
        clearTimeout(timer);
        tryNextCandidate();
      };
      const timer = setTimeout(() => {
        child.kill();
        advance();
      }, 4500);
      child.stdout?.on('data', chunk => { output += chunk.toString(); });
      child.on('error', advance);
      child.on('close', code => {
        if (advanced || settled) return;
        clearTimeout(timer);
        if (code !== 0) {
          advance();
          return;
        }
        finish({
          ...definition,
          command,
          available: true,
          version: output.trim().split(/\r?\n/)[0].slice(0, 80) || undefined,
        });
      });
    };

    tryNextCandidate();
  });
}

/** 默认复用检测结果；模型列表刷新时可强制重新检测新安装的 Agent。 */
export function detectLocalAgents(refresh = false): Promise<LocalAgentStatus[]> {
  if (refresh) localAgentsPromise = null;
  if (!localAgentsPromise) {
    localAgentsPromise = Promise.all(LOCAL_AGENT_DEFINITIONS.map(detectCommand));
  }
  return localAgentsPromise;
}

export function detectCodexCli(): Promise<Pick<LocalAgentStatus, 'available' | 'version'>> {
  return detectLocalAgents().then(agents => {
    const codex = agents.find(agent => agent.id === 'codex');
    return { available: Boolean(codex?.available), version: codex?.version };
  });
}
