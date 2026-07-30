# Beat Loop 本地部署指南

Beat Loop 是本地优先应用：没有账号、登录、在线额度或独立运营后台。素材库与 API 设置均由使用者在自己的设备上维护。

## 环境要求

- Node.js 18+、npm 9+
- MySQL 8+

## 启动开发环境

```bash
npm install
npm run dev
```

打开 `http://localhost:5273`。在顶部“模型设置”中添加自己的 API 连接，再在“本地素材库”中维护风格、MIDI 参考、鼓 MIDI Kit、One-shot 与 Prompt。

## 数据库与环境变量

创建本地数据库后，将 [server/.env.example](../server/.env.example) 复制为 `server/.env.development`，填写 `DB_HOST`、`DB_USER`、`DB_PASSWORD` 与 `DB_NAME`。

初始化结构位于 `server/src/db/schema.sql`。初始化文件不包含 API Key 或用户账号数据。

## 本地生产运行

```bash
npm run build
npm run start
```

服务端默认监听 `http://localhost:3001`。若部署到受控的内网环境，请由反向代理托管 `client/dist`，并将 `CORS_ORIGIN` 设置为该前端地址。

## 桌面开发窗口

```bash
npm run desktop:dev
```

该命令会启动前后端开发服务并打开宽屏桌面窗口。发布前请使用专门的 API Key，避免将数据库导出、`.env` 或本地素材直接提交到开源仓库。

## Windows 便携版

```bash
npm run desktop:portable
```

生成后将 `release/Beat Loop-win32-x64-portable/` 整个目录交付给使用者。解压后运行其中的 `Beat Loop.exe`，无需额外安装 Node.js。
