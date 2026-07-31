const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const electronDist = path.join(root, 'node_modules', 'electron', 'dist');
const appSource = path.join(root, 'desktop-app');
const output = path.join(root, 'release', 'Beat Loop-win32-x64-portable');
const appTarget = path.join(output, 'resources', 'app');

if (!fs.existsSync(path.join(electronDist, 'electron.exe'))) {
  throw new Error('未找到 Electron 运行时，请先执行 npm rebuild electron。');
}
if (!fs.existsSync(path.join(appSource, 'package.json'))) {
  throw new Error('未找到桌面应用目录，请先执行 npm run desktop:prepare。');
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.cpSync(electronDist, output, { recursive: true });
fs.mkdirSync(appTarget, { recursive: true });
fs.cpSync(appSource, appTarget, {
  recursive: true,
  // npm workspace 会生成回指项目根目录的 Junction；桌面包中必须跳过它，避免递归复制。
  filter: source => !fs.lstatSync(source).isSymbolicLink(),
});
fs.renameSync(path.join(output, 'electron.exe'), path.join(output, 'Beat Loop.exe'));

const executable = path.join(output, 'Beat Loop.exe');
const icon = path.join(root, 'desktop', 'icon.ico');
const rcedit = path.join(root, 'node_modules', 'electron-winstaller', 'vendor', 'rcedit.exe');
if (!fs.existsSync(icon)) throw new Error(`未找到桌面图标：${icon}`);
if (!fs.existsSync(rcedit)) throw new Error(`未找到 Windows 资源编辑器：${rcedit}`);
execFileSync(rcedit, [executable, '--set-icon', icon]);

console.log(`便携版已生成：${output}`);
