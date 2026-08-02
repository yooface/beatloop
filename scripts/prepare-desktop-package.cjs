const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const appDir = path.join(root, 'desktop-app');
const rootPackage = require(path.join(root, 'package.json'));

fs.rmSync(appDir, { recursive: true, force: true });
fs.mkdirSync(appDir, { recursive: true });

for (const relativePath of [
  'desktop',
  'client/dist',
  'server/dist',
  'server/public/samples/one-shots',
  'server/public/samples/midi-references',
  'server/public/samples/drum-midi-kits',
]) {
  const source = path.join(root, relativePath);
  const destination = path.join(appDir, relativePath);
  if (!fs.existsSync(source)) throw new Error(`缺少桌面打包所需文件：${relativePath}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
}

// tsc 不会复制 SQL 等运行时资源，把 SQLite schema 放到 dist/db 与编译后的代码同目录。
const schemaSource = path.join(root, 'server/src/db/schema.sql');
const schemaDestination = path.join(appDir, 'server/dist/db/schema.sql');
fs.mkdirSync(path.dirname(schemaDestination), { recursive: true });
fs.copyFileSync(schemaSource, schemaDestination);
const seedSource = path.join(root, 'server/src/db/default-data.json');
const seedDestination = path.join(appDir, 'server/dist/db/default-data.json');
fs.copyFileSync(seedSource, seedDestination);
const librarySource = path.join(root, 'server/src/db/public-library.json');
const libraryDestination = path.join(appDir, 'server/dist/db/public-library.json');
fs.copyFileSync(librarySource, libraryDestination);

const packageJson = {
  name: 'beat-loop-desktop',
  version: rootPackage.version,
  description: 'Beat Loop 本地音乐灵感工具',
  main: 'desktop/main.cjs',
  private: true,
  dependencies: rootPackage.dependencies,
};

fs.writeFileSync(path.join(appDir, 'package.json'), `${JSON.stringify(packageJson, null, 2)}\n`);
