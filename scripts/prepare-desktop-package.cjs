const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const appDir = path.join(root, 'desktop-app');
const rootPackage = require(path.join(root, 'package.json'));

fs.rmSync(appDir, { recursive: true, force: true });
fs.mkdirSync(appDir, { recursive: true });

for (const relativePath of ['desktop', 'client/dist', 'server/dist', 'server/public']) {
  const source = path.join(root, relativePath);
  const destination = path.join(appDir, relativePath);
  if (!fs.existsSync(source)) throw new Error(`缺少桌面打包所需文件：${relativePath}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
}

const packageJson = {
  name: 'beat-loop-desktop',
  version: rootPackage.version,
  description: 'Beat Loop 本地音乐灵感工具',
  main: 'desktop/main.cjs',
  private: true,
  dependencies: rootPackage.dependencies,
};

fs.writeFileSync(path.join(appDir, 'package.json'), `${JSON.stringify(packageJson, null, 2)}\n`);
