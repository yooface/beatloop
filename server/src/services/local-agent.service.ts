import { spawn } from 'child_process';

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

function detectCommand(definition: LocalAgentDefinition): Promise<LocalAgentStatus> {
  return new Promise(resolve => {
    let settled = false;
    let aliasIndex = 0;
    let child: ReturnType<typeof spawn> | null = null;

    const finish = (status: LocalAgentStatus) => {
      if (settled) return;
      settled = true;
      resolve(status);
    };

    const tryNextAlias = () => {
      const alias = definition.aliases[aliasIndex++];
      if (!alias) {
        finish({ ...definition, available: false });
        return;
      }

      let output = '';
      child = spawn(alias, ['--version'], {
        windowsHide: true,
        shell: process.platform === 'win32',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const timer = setTimeout(() => {
        child?.kill();
        tryNextAlias();
      }, 4500);
      child.stdout?.on('data', chunk => { output += chunk.toString(); });
      child.on('error', () => { clearTimeout(timer); tryNextAlias(); });
      child.on('close', code => {
        clearTimeout(timer);
        if (code !== 0) {
          tryNextAlias();
          return;
        }
        finish({
          ...definition,
          command: alias,
          available: true,
          version: output.trim().split(/\r?\n/)[0].slice(0, 80) || undefined,
        });
      });
    };

    tryNextAlias();
  });
}

/** 应用加载模型列表时只检测一次，未安装的本机 Agent 不会出现在下拉框中。 */
export function detectLocalAgents(): Promise<LocalAgentStatus[]> {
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
