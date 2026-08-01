const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const appDir = path.join(root, 'desktop-app');
const runtimeAppDir = path.join(root, 'release', 'win-unpacked', 'resources', 'app');
const expectedRuntimeRoot = path.join(root, 'release', 'win-unpacked', 'resources');

if (!fs.existsSync(runtimeAppDir)) {
  console.log('未找到 release 运行目录，跳过运行目录同步。');
  process.exit(0);
}

const resolvedRuntimeAppDir = path.resolve(runtimeAppDir);
if (path.dirname(resolvedRuntimeAppDir) !== path.resolve(expectedRuntimeRoot)) {
  throw new Error(`拒绝同步非预期的 Electron 应用目录：${resolvedRuntimeAppDir}`);
}
if (fs.lstatSync(runtimeAppDir).isSymbolicLink()) {
  throw new Error(`拒绝同步符号链接应用目录：${runtimeAppDir}`);
}
if (!fs.existsSync(path.join(appDir, 'node_modules'))) {
  throw new Error('桌面依赖尚未安装，无法同步 release 运行目录。');
}

fs.rmSync(runtimeAppDir, { recursive: true, force: true });
fs.cpSync(appDir, runtimeAppDir, { recursive: true });
console.log(`已同步干净的 Electron 运行目录：${runtimeAppDir}`);
