const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const nodeModules = path.join(root, 'desktop-app', 'node_modules');

// 部分 SDK 将类型声明错误地放在 production dependencies 中，Node 运行时
// 不会读取这些目录，删除它们不会影响功能。
const typesDirectory = path.join(nodeModules, '@types');
if (fs.existsSync(typesDirectory)) {
  fs.rmSync(typesDirectory, { recursive: true, force: true });
  console.log('已移除桌面依赖中的类型声明：@types');
}

function keepOnly(packageName, relativeFiles) {
  const packageDir = path.join(nodeModules, ...packageName.split('/'));
  if (!fs.existsSync(packageDir)) return;

  const keep = new Set(relativeFiles.map(file => path.resolve(packageDir, file)));
  const removeUnkept = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.resolve(directory, entry.name);
      if (entry.isDirectory()) {
        removeUnkept(entryPath);
        if (!keep.has(entryPath) && fs.readdirSync(entryPath).length === 0) {
          fs.rmSync(entryPath, { recursive: true, force: true });
        }
      } else if (!keep.has(entryPath)) {
        fs.rmSync(entryPath, { force: true });
      }
    }
  };

  // 先删掉不在保留清单中的文件，再清理空目录。保留文件所在的父目录
  // 会自然留下，不会影响 Node 的模块解析。
  removeUnkept(packageDir);
  console.log(`已精简桌面依赖：${packageName}`);
}

// sql.js 的 npm 包同时包含 asm.js、debug、浏览器 worker 等构建产物。
// 服务端只通过默认的 sql-wasm 构建运行 SQLite。
keepOnly('sql.js', [
  'package.json',
  'dist/sql-wasm.js',
  'dist/sql-wasm.wasm',
]);

// TOS 在桌面端默认使用本地素材存储，但保留其 Node 入口以兼容用户
// 自行配置 TOS 的场景；浏览器和小程序构建不会被桌面端加载。
keepOnly('@volcengine/tos-sdk', [
  'package.json',
  'dist/index.js',
  'dist/tos.cjs.production.min.js',
]);

keepOnly('tos-crc64-js', [
  'package.json',
  'crc64_ecma182.js',
  'dist/crc.js',
]);
