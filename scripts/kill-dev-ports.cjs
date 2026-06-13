const { execFileSync } = require('node:child_process');
const os = require('node:os');

const DEFAULT_PORTS = [3001, 5273, 5274];
const projectRoot = process.cwd().toLowerCase();
const ports = (process.env.DEV_PORTS || process.argv.slice(2).join(','))
  .split(',')
  .map(port => Number(port.trim()))
  .filter(Number.isInteger);

const targetPorts = ports.length > 0 ? ports : DEFAULT_PORTS;
const dryRun = process.argv.includes('--dry-run');

function run(command, args) {
  return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function findWindowsListeners() {
  const output = run('netstat', ['-ano', '-p', 'tcp']);
  const listeners = [];

  for (const line of output.split(/\r?\n/)) {
    const match = line.trim().match(/^TCP\s+(\S+)\s+\S+\s+LISTENING\s+(\d+)$/i);
    if (!match) continue;

    const localAddress = match[1];
    const pid = Number(match[2]);
    const portMatch = localAddress.match(/:(\d+)$/);
    if (!portMatch || !Number.isInteger(pid)) continue;

    const port = Number(portMatch[1]);
    if (targetPorts.includes(port)) {
      listeners.push({ port, pid });
    }
  }

  return listeners;
}

function getWindowsProcessMap() {
  try {
    const output = run('powershell', [
      '-NoProfile',
      '-Command',
      'Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress',
    ]);
    const parsed = JSON.parse(output);
    const rows = Array.isArray(parsed) ? parsed : [parsed];
    return new Map(rows
      .filter(row => Number.isInteger(Number(row.ProcessId)))
      .map(row => [Number(row.ProcessId), {
        pid: Number(row.ProcessId),
        parentPid: Number(row.ParentProcessId),
        commandLine: String(row.CommandLine || ''),
      }]));
  } catch {
    return new Map();
  }
}

function isDevSupervisor(commandLine) {
  const text = commandLine.toLowerCase();
  return text.includes(projectRoot)
    || text.includes('nodemon')
    || text.includes('concurrently')
    || text.includes('vite')
    || text.includes('tsx')
    || text.includes('npm-cli')
    || text.includes('npm run');
}

function chooseWindowsKillTarget(pid, processMap) {
  let target = pid;
  let current = processMap.get(pid);
  const visited = new Set();

  while (current && !visited.has(current.pid)) {
    visited.add(current.pid);
    const parent = processMap.get(current.parentPid);
    if (!parent || parent.pid === process.pid || parent.pid === process.ppid) break;
    if (!isDevSupervisor(parent.commandLine)) break;
    target = parent.pid;
    current = parent;
  }

  return target;
}

function findUnixListeners() {
  const listeners = [];

  for (const port of targetPorts) {
    try {
      const output = run('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN']);
      for (const line of output.split(/\r?\n/)) {
        const pid = Number(line.trim());
        if (Number.isInteger(pid)) listeners.push({ port, pid });
      }
    } catch {
      // lsof exits non-zero when no process is listening.
    }
  }

  return listeners;
}

function killWindows(pid) {
  try {
    run('taskkill', ['/PID', String(pid), '/T', '/F']);
  } catch (error) {
    const stderr = error && typeof error === 'object' && 'stderr' in error ? String(error.stderr) : '';
    if (!stderr.includes('not found')) throw error;
  }
}

function killUnix(pid) {
  run('kill', ['-TERM', String(pid)]);
}

function main() {
  const isWindows = os.platform() === 'win32';
  const listeners = isWindows ? findWindowsListeners() : findUnixListeners();
  const processMap = isWindows ? getWindowsProcessMap() : new Map();
  const unique = [...new Map(listeners.map(item => {
    const killPid = isWindows ? chooseWindowsKillTarget(item.pid, processMap) : item.pid;
    return [killPid, { ...item, killPid }];
  })).values()].filter(item => item.killPid !== process.pid && item.killPid !== process.ppid);

  if (unique.length === 0) {
    console.log(`[dev-ports] Ports are free: ${targetPorts.join(', ')}`);
    return;
  }

  for (const item of unique) {
    const target = item.killPid === item.pid ? `PID ${item.pid}` : `PID ${item.killPid} for listener PID ${item.pid}`;
    const message = `[dev-ports] ${dryRun ? 'Would kill' : 'Killing'} ${target} on port ${item.port}`;
    console.log(message);
    if (!dryRun) {
      isWindows ? killWindows(item.killPid) : killUnix(item.killPid);
    }
  }
}

try {
  main();
} catch (error) {
  console.error('[dev-ports] Failed to clean dev ports.');
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
