# Beat Loop

面向 Hip-Hop 创作的 AI MIDI 灵感生成工具。选择风格、调性、BPM 与创作偏好后，应用会让 AI 生成结构化作曲计划，再由服务端编译为标准 MIDI 文件；你可以在浏览器中试听、查看轨道并下载结果。

## 功能

- 生成鼓组、和弦、旋律、Bass 等多轨 MIDI 灵感
- 支持多种 Hip-Hop 风格与子风格，包括 Lo-fi、Boom Bap、Trap、Drill、West Coast、Trap Soul 等
- 可设置调性、BPM、段落长度、能量感与乐器偏好
- 浏览器内预览、轨道静音/独奏与 MIDI 下载
- 用户注册、生成历史与自定义模型配置
- 独立管理后台：管理风格、鼓组模板、One-shot、MIDI 参考、提示词、用户与模型
- 支持 OpenAI、Anthropic 和 OpenAI-compatible 接口（如 DeepSeek、通义、Ollama）

## 技术栈

- 前端：React 18、Vite、TypeScript、Web Audio API
- 后端：Node.js、Express、TypeScript、MySQL
- MIDI：`midi-file`
- AI：OpenAI SDK、Anthropic SDK 与兼容接口

## 界面预览

### Beat 灵感

选择风格后，可设定 Loop 类型、调式、BPM、小节数，以及情绪、密度和乐器取向。

![Beat 灵感参数页](docs/images/user-ideas.png)

### 完整 Beat

完整 Beat 模式会根据风格和创作意图生成多条可下载的 MIDI 轨道。

![完整 Beat 页](docs/images/full-beat.png)

### 风格浏览

通过关键词、氛围、声音特征或 Type Beat 快速选择创作方向。

![风格浏览器](docs/images/style-browser.png)

## 快速开始

### 1. 环境要求

- Node.js 18 或更高版本
- npm 9 或更高版本
- MySQL 8

### 2. 安装依赖

```bash
git clone https://github.com/yooface/beatloop.git
cd beatloop
npm install
```

### 3. 初始化数据库

创建一个 MySQL 数据库（例如 `beat_inspiration`），再导入初始化结构与预置数据：

```bash
mysql -u root -p beat_inspiration < sql/beat_inspiration.sql
```

初始化 SQL 不包含任何用户账号、密码或 AI API Key。完成启动后，请自行注册账号，并在管理后台添加模型配置。

### 4. 配置环境变量

复制示例文件，按本地环境填写配置。不要将真实 `.env` 文件提交到 Git。

PowerShell：

```powershell
Copy-Item server/.env.example server/.env.development
Copy-Item client/.env.example client/.env.development
Copy-Item admin/.env.example admin/.env.development
```

macOS / Linux：

```bash
cp server/.env.example server/.env.development
cp client/.env.example client/.env.development
cp admin/.env.example admin/.env.development
```

至少需要在 `server/.env.development` 中配置数据库连接、`ADMIN_KEY` 和 `JWT_SECRET`。生产环境请使用足够长的随机值，并按需配置 SMTP、对象存储。

### 5. 启动开发环境

```bash
npm run dev
```

启动后访问：

| 服务 | 地址 |
| --- | --- |
| 用户端 | http://localhost:5273 |
| 管理后台 | http://localhost:5274 |
| API 健康检查 | http://localhost:3001/api/health |

也可以分别启动：

```bash
npm run dev:server
npm run dev:client
npm run dev:admin
```

## 基本使用

### 配置 AI 模型

1. 打开管理后台并使用 `ADMIN_KEY` 登录。
2. 进入“模型管理”，新增模型。
3. 选择提供商（OpenAI、Anthropic 或 Compatible），填写模型 ID、API Key；兼容接口还需要填写 Endpoint URL。
4. 测试连接成功后，将该模型设为默认模型。

API Key 会保存到数据库中；请使用专门的项目密钥并限制权限，切勿写入代码、SQL 或 `.env.example`。

### 生成 MIDI 灵感

1. 打开用户端，选择一个风格或子风格。
2. 设置调性、BPM、段落长度及乐器/情绪等创作偏好。
3. 点击生成，等待 AI 输出作曲计划并由后端编译 MIDI。
4. 在结果页试听各轨道；可静音、独奏或调整试听内容。
5. 满意后下载 `.mid` 文件并导入 Ableton Live、FL Studio、Logic Pro、Cubase 等 DAW 继续制作。

生成结果用于创作灵感。建议在 DAW 中按自己的音色、编曲与混音需求继续修改。

## 常用命令

```bash
# 构建服务端与用户端
npm run build

# 启动构建后的服务端
npm run start

# 类型检查
npm run typecheck -w server
npm run typecheck -w client
npm run typecheck -w admin
```

## 项目结构

```text
beatloop/
├── client/       # 用户端 React 应用
├── admin/        # 管理后台 React 应用
├── server/       # Express API、AI 服务与 MIDI 编译器
├── sql/          # MySQL 初始化脚本
├── docs/         # 部署与设计文档
└── package.json  # npm workspaces 配置
```

## 部署

生产环境部署请参阅 [传统部署指南](docs/traditional-deployment-guide.md)。部署前请特别确认：

- 所有密钥仅通过部署平台或服务器环境变量提供
- 数据库、SMTP 和对象存储均使用生产环境凭据
- 配置 HTTPS 与受限的 CORS 来源
- 你拥有 `server/public/samples` 内音频素材的再分发授权

## 安全与贡献

- 不要提交 `.env`、数据库导出、用户数据、API Key 或私有音频素材。
- 若发现安全问题，请不要在公开 Issue 中披露密钥或可利用细节。
- 提交前建议运行对应工作区的 TypeScript 类型检查。

## 许可证

仓库当前尚未附带开源许可证。公开使用、修改或再分发前，请由项目维护者添加合适的许可证文件。
