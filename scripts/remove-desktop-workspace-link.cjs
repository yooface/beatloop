const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const rootPackage = require(path.join(root, 'package.json'));
const workspaceLink = path.join(root, 'desktop-app', 'node_modules', rootPackage.name);

if (!fs.existsSync(workspaceLink)) process.exit(0);

const stat = fs.lstatSync(workspaceLink);
const resolvedTarget = fs.realpathSync(workspaceLink);

if (!stat.isSymbolicLink() || resolvedTarget !== root) {
  throw new Error(`拒绝删除非预期的桌面依赖路径：${workspaceLink}`);
}

// npm 在工作区根目录执行 --prefix 安装时会创建回指根项目的 Junction。
// electron-builder 会跟随它并把 release 目录递归打进安装包，因此这里只移除链接本身。
fs.unlinkSync(workspaceLink);
console.log(`已移除桌面打包工作区链接：${workspaceLink}`);
