# Beat Loop 开发技术方案

> 更新日期：2026-05-23  
> 说明：本文档按当前代码库现状整理，用于后续重构和迭代沟通。旧文档中提到的 `shared` workspace、Admin 端口 3002、Codex provider 等内容已与实际代码不一致，本文以当前仓库为准。

## 项目定位

Beat Loop 是一个专注 Hip-Hop Beat 的 AI MIDI 灵感生成工具。用户选择风格、子风格、调式、BPM、长度和 AI 模型后，后端调用 AI 生成结构化 `CompositionPlan` JSON，再由服务端 MIDI 编译器生成标准多轨 MIDI 文件。浏览器端提供基于 one-shot sample 的预览、轨道列表、使用指南、下载和历史记录能力。

核心设计原则：

- AI 负责创作决策：和声、旋律、Bass、编曲层次、使用指南。
- 后端负责确定性编译：`CompositionPlan` 到 MIDI 的转换由 `TrackBuilder` / `MidiWriter` 完成。
- 鼓组节奏以数据库模板为准：AI 只输出鼓轨占位，实际预览和 MIDI 编译时使用 DB 中的 step grid 模板。
- 风格、鼓组、Prompt、模型、one-shot sample 都可以通过 Admin 后台管理。

## 技术栈

| 层 | 当前选型 | 说明 |
|---|---|---|
| Monorepo | npm workspaces | 当前 workspace 为 `server`、`client`、`admin` |
| 后端 | Node.js + Express + TypeScript | 开发时使用 `tsx` + `nodemon`，默认端口 `3001` |
| 数据库 | SQLite + sql.js | 每台设备独立保存风格、鼓模板、Prompt、模型和本地素材；生成历史保存在前端本地 |
| AI | Claude / OpenAI / Compatible provider | 模型配置来自 DB，Compatible 可接 DeepSeek 等兼容接口 |
| MIDI | 自研 TrackBuilder / MidiWriter | 生成 Type 1 多轨 MIDI，PPQ 固定 480 |
| 用户前端 | React 18 + Vite + TypeScript + MobX + Ant Design | Vite 默认端口 `5273`，代理 `/api` 和 `/samples` 到后端 |
| Admin 前端 | React 18 + Vite + TypeScript + Ant Design | Vite 默认端口 `5274` |
| 预览 | Web Audio API + one-shot samples | `SamplePreviewEngine` 负责加载 sample、调音高和播放 |
| 样式 | SCSS + Ant Design theme token | 暗色主题，主色 `#1DB954` |
| 图标 | `@iconify/react`、`@ant-design/icons` | 用户前端偏 Iconify，Admin 使用 Ant Design icons |
| Git 质量门禁 | Husky + commitlint | pre-commit 当前检查 server/client TypeScript |

## 当前项目结构

```text
beat-inspiration/
├── package.json                 # 根 workspace: server, client, admin
├── plan.md                      # 本文档
├── AGENTS.md                    # Codex 项目说明
├── server/
│   ├── package.json
│   ├── public/samples/one-shots/ # one-shot wav 文件
│   └── src/
│       ├── index.ts              # Express 入口、路由挂载、启动时表补齐
│       ├── preload.ts            # 环境变量预加载
│       ├── config/               # 端口、DB、JWT、邮件、Admin Key 配置
│       ├── core/                 # MIDI 底层：TrackBuilder、MidiWriter、helper
│       ├── data/                 # 静态 fallback：style presets、GM instruments
│       ├── db/
│       │   ├── connection.ts      # SQLite 持久化连接层
│       │   ├── schema.sql         # SQLite 建表 DDL
│       │   ├── default-data.json  # 不含个人记录的公开初始数据
│       │   └── repositories/      # style / drum / prompt 仓储
│       ├── middleware/           # auth、admin-auth、validator、error handler
│       ├── routes/
│       │   ├── generate.route.ts  # AI 生成、MIDI 编译、下载
│       │   ├── styles.route.ts    # 风格列表、风格 sample 分配
│       │   ├── auth.route.ts      # 登录、注册、验证码、重置密码
│       │   ├── history.route.ts   # 用户生成历史
│       │   ├── models.route.ts    # 用户可用模型和自定义模型
│       │   └── admin/             # Admin API
│       ├── services/
│       │   ├── ai/                # Prompt、provider、response parser
│       │   ├── midi-compiler.service.ts
│       │   ├── drum-pattern.service.ts
│       │   ├── model.service.ts
│       │   ├── cache.service.ts
│       │   └── email.service.ts
│       └── types/
│           └── composition.ts     # 服务端 CompositionPlan 合约
├── client/
│   └── src/
│       ├── App.tsx                # 用户端路由
│       ├── pages/                 # Generator、History、Settings、Auth pages
│       ├── components/            # generator / results / layout / auth / common
│       ├── hooks/                 # usePreview、useGeneration、useLocalStorage
│       ├── services/              # api-client、sample-preview-engine、preview-bridge
│       ├── stores/                # MobX: user、ai、generation、history
│       ├── theme/
│       └── types/composition.ts   # 客户端 CompositionPlan 合约拷贝
└── admin/
    └── src/
        ├── App.tsx                # Admin 路由和 Ant Design 布局
        ├── pages/                 # 风格、鼓组、Prompt、模型、用户、历史、one-shot
        ├── services/admin-api.ts  # Admin API client
        ├── services/drum-machine.ts
        └── stores/                # Admin auth store
```

## 启动方式

```bash
npm install

# 同时启动后端、用户前端、Admin
npm run dev

# 分别启动
npm run dev:server   # 后端 http://localhost:3001
npm run dev:client   # 用户前端 http://localhost:5273
npm run dev:admin    # Admin http://localhost:5274
```

Vite 代理：

- `client`：`/api`、`/samples` 默认代理到 `http://localhost:3001`
- `admin`：`/api`、`/samples` 默认代理到 `http://localhost:3001`
- 可通过 `VITE_API_TARGET` 覆盖代理目标

## 核心生成链路

```text
Generator 页面选择参数
  -> POST /api/generate
  -> validateGenerateRequest
  -> buildPrompts
       - 优先读取 DB prompt_templates
       - 注入 DB 或静态风格知识
       - 注入 drum_templates 描述
  -> createProviderFromModel
       - 根据 modelId 从 ai_models / user_models 读取配置
       - 创建 Claude / OpenAI / Compatible provider
  -> provider.generate
  -> parseCompositionPlan
       - 提取 JSON
       - 修复常见格式错误
       - 尝试截断修复
       - 校验必需字段
  -> 覆盖 meta 为用户真实参数
  -> DrumPatternService 编译鼓模板 notes，覆盖鼓轨占位 notes
  -> compileCompositionToMidi
       - 旋律类轨道使用 AI notes
       - 鼓轨使用 DB 模板 notes
       - 生成 Type 1 MIDI Buffer
  -> cacheService 缓存结果
   -> 前端将生成结果按设备保存在本地历史记录中；服务端只在内存中短暂缓存 MIDI 下载数据
  -> 返回 CompositionPlan、MIDI base64、文件名、生成 meta
```

## CompositionPlan 合约

当前 `CompositionPlan` 同时存在于：

- `server/src/types/composition.ts`
- `client/src/types/composition.ts`

核心结构：

- `meta`：风格、子风格、BPM、Key、bars、timeSignature、PPQ、swing
- `chordProgression`：小节级和弦进行
- `tracks`：多轨音符、MIDI channel、GM program、CC、pitch bend
- `usageGuide`：中文制作建议和每轨使用建议

注意：当前并没有真实的 `shared` workspace，前后端类型是手动复制。后续重构时建议优先恢复共享 contract 包，减少合约漂移风险。

## 后端 API

### Public / User API

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/health` | 健康检查 |
| `GET` | `/api/styles` | 获取风格和子风格 |
| `GET` | `/api/styles/:id/instruments` | 获取指定风格的 one-shot 分配 |
| `GET` | `/api/instrument-types` | 获取乐器类型 |
| `GET` | `/api/one-shots/defaults` | 获取默认 one-shot |
| `POST` | `/api/generate` | 生成 CompositionPlan 和 MIDI |
| `GET` | `/api/generate/:id` | 获取缓存结果 |
| `GET` | `/api/generate/:id/download` | 下载缓存 MIDI |
| `POST` | `/api/generate/download-from-json` | 从历史 JSON 重新生成 MIDI 下载 |
| `POST` | `/api/auth/send-code` | 发送验证码 |
| `POST` | `/api/auth/login` | 登录 |
| `POST` | `/api/auth/register` | 注册 |
| `POST` | `/api/auth/reset-password` | 重置密码 |
| `GET` | `/api/models` | 获取系统模型和当前用户模型 |
| `POST` | `/api/models` | 新建用户自定义模型 |
| `PUT` | `/api/models/:id` | 更新用户自定义模型 |
| `DELETE` | `/api/models/:id` | 删除用户自定义模型 |
| `GET` | `/api/history` | 获取当前用户历史 |
| `GET` | `/api/history/:id` | 获取历史详情 |
| `POST` | `/api/history` | 保存历史 |
| `DELETE` | `/api/history/:id` | 删除历史 |

### Admin API

Admin API 统一挂载在 `/api/admin`，使用 `x-admin-key` 鉴权。

| 模块 | 主要路径 | 说明 |
|---|---|---|
| Styles | `/api/admin/styles` | 风格 CRUD |
| Style instruments | `/api/admin/styles/:id/instruments` | 风格与 one-shot 分配 |
| Drums | `/api/admin/drums/:styleId` | 鼓模板 CRUD |
| Prompts | `/api/admin/prompts` | Prompt 更新、版本历史、版本激活 |
| One-shots | `/api/admin/one-shots` | one-shot 上传、编辑、删除、设默认 |
| Models | `/api/admin/models` | 系统模型 CRUD、设默认 |
| Users | `/api/admin/users` | 用户列表、启停、删除 |
| History | `/api/admin/history` | 全站生成历史列表和详情 |

## 数据库表

主要表：

- `style_presets`：风格和子风格知识库，可由 Admin 编辑。
- `drum_templates`：每个风格下的鼓组 step grid 模板。
- `prompt_templates`：System/User Prompt 模板。
- `prompt_versions`：Prompt 版本历史。
- `instrument_types`：乐器/鼓组类型。
- `one_shots`：sample 文件元数据。
- `style_instruments`：风格到 one-shot 的分配。
- `ai_models`：当前设备的模型配置（包含用户自行填写的 API Key），首次启动为空。
- `style_midi_references` / `style_drum_midi_kits`：当前设备的 MIDI 参考与鼓组素材元数据。
- 生成历史不进入服务端数据库，由客户端本地存储管理。

当前数据库初始化来源：

- `server/src/db/schema.sql`
- `server/src/db/default-data.json` 中不含用户凭据的公开初始数据
- `server/src/db/seed-default-data.ts` 中的首次启动种子逻辑

## 前端架构

### 用户端

主要页面：

- `Generator`：生成器主界面，负责风格选择、参数选择、模型选择、生成、预览、下载。
- `History`：历史记录，支持从历史 JSON 重新下载 MIDI，也可把 plan 传回生成页预览。
- `Settings`：用户模型管理。
- `Register` / `ForgotPassword` / `LoginModal`：认证相关。

状态管理：

- `userStore`：JWT、用户信息、登录弹窗。
- `aiStore`：模型列表、当前模型。
- `generationStore`：生成状态、生成结果、错误。
- `historyStore`：本地游客历史和登录用户历史。
- `usePreview`：预览播放状态、solo/mute、loop、seek、sample 预加载。

需要注意的现状：

- `useGeneration` 仍保留一套旧生成 state machine，但主页面实际使用 `generationStore`。
- 历史到生成页的预览传递使用模块级 `preview-bridge`，不是路由 state。
- Solo/Mute 切换在当前播放中不会立即重建播放计划，需要下次播放或 seek 后才完全生效。

### Admin 端

主要页面：

- `StyleManager`：风格 CRUD、风格知识库编辑、风格 sample 分配。
- `DrumEditor`：鼓模板 step grid 编辑和 sample 预览。
- `PromptEditor`：Prompt 编辑、版本历史、版本激活。
- `OneShotManager`：sample 上传、编辑、删除、设默认。
- `ModelManager`：系统模型配置。
- `UserManager`：用户启停和删除。
- `HistoryViewer`：全站生成历史查看。

## MIDI 与预览

### MIDI 编译

`compileCompositionToMidi(plan)` 的行为：

- PPQ 固定 `480`。
- 每个 `CompositionTrack` 生成一个 MIDI track。
- 非鼓轨如果有 `program`，写入 program change。
- 写入 CC 和 pitch bend。
- 鼓轨类型包括 `kick`、`snare`、`clap`、`hihat`、`percussion`、`drumKit`，编译时使用 DB 鼓模板 notes。
- 所有 note 会被裁剪在歌曲总长度内，保证 EndOfTrack 是最后事件。
- Meta track 放在最后，用于 FL Studio 兼容。

### 浏览器预览

当前预览不是直接播放 MIDI，而是：

- 后端返回 `CompositionPlan`。
- 前端 `usePreview` 加载 plan。
- `SamplePreviewEngine` 根据 track type / programName 找 one-shot。
- 按 note 的 `beat`、`duration`、`midiNote`、`velocity` 调度 Web Audio 播放。
- 风格 one-shot 优先来自 `/api/styles/:id/instruments`，兜底来自 `/api/one-shots/defaults`。

## 当前已实现能力

- 14 个 Hip-Hop 子风格知识库。
- DB 可编辑风格、鼓组、Prompt、模型、one-shot。
- Claude / OpenAI / Compatible provider 抽象层。
- DeepSeek 等兼容接口可通过 `compatible` provider 配置。
- AI 输出 JSON 自动提取、修复、截断修复和一次 retry。
- 登录、注册、验证码、重置密码。
- 用户自定义模型。
- 登录用户历史自动保存，游客本地保存最多 5 条。
- Admin 管理风格、鼓组、Prompt、one-shot、模型、用户、历史。
- MIDI 生成和下载。
- 从历史 JSON 重新生成 MIDI 下载。

## 已知问题与重构观察点

1. `generate.route.ts` 责任过重  
   当前同时承担 HTTP、AI 编排、debug 落盘、重试、plan 修正、鼓轨覆盖、MIDI 编译、缓存、历史保存。建议抽出 `GenerationService` 或 use-case 层。

2. 前后端类型未共享  
   `CompositionPlan` 在 server/client 两边复制，后续应建立真实 `shared` workspace 或单独 contract 包。

3. DB schema 初始化不集中  
   `schema.sql` 和 `index.ts` 启动补表并存，建议引入显式 migration/seed 流程。

4. 前端状态边界需要收束  
   `generationStore`、`useGeneration`、`usePreview`、`preview-bridge` 分散。后续可以按“生成状态、预览状态、历史状态、模型状态”重新划分。

5. 文案和文件编码需要检查  
   当前多个文件在 PowerShell 输出中出现 mojibake，可能是终端编码问题，也可能是文件内容已损坏。后续修改中文文案前应先确认实际文件编码。

6. 错误处理大量静默 catch  
   很多 API 和服务层失败被吞掉，方便 MVP 容错，但不利于排查生产问题。

7. TypeScript 类型仍有较多 `any`  
   DB row、Admin API、历史 JSON、解析器里有不少 `any`，重构 shared contract 后可以逐步收紧。

8. pre-commit 未覆盖 Admin  
   当前 `.husky/pre-commit` 检查 server/client，没有检查 admin。

9. OpenAI provider 状态需重新验证  
   provider 代码存在，但当前项目说明里仍标注“未测试”，建议用真实配置验证一次。

10. 和弦走向可视化尚未实现  
    目前 `TrackList` 展示和弦信息，但没有完整和弦图表。

11. 固定声部模板削弱风格差异  
    当前 Prompt 倾向要求所有风格都生成 chords / melody / bass / pad / fx / drums，容易让不同 Hip-Hop 子风格听起来像同一个通用编曲模板。新的重构方向是 Instrument-First Track Model：先选择乐器，再定义每个乐器的音乐功能。详见 `docs/track-intent-refactor-plan.md`。

## 编码约定

- TypeScript 严格模式，新代码应通过对应 workspace 的 `npm run typecheck`。
- 文件命名使用 kebab-case，例如 `midi-compiler.service.ts`。
- React 组件使用 PascalCase。
- 后端服务类使用 PascalCase，服务文件使用 `.service.ts` 后缀。
- 修改 `CompositionPlan` 合约时，必须同步检查：
  - AI Prompt 输出规则
  - `response-parser`
  - MIDI compiler
  - client preview / TrackList / UsageGuide
  - history JSON 兼容
- 用户可见文案默认中文。
- 图标优先使用项目已引入的图标库，不使用 emoji 作为功能图标。

## 验证方式

文档变更不需要构建。代码变更建议至少执行：

```bash
npm run typecheck -w server
npm run typecheck -w client
npm run typecheck -w admin
```

端到端手动验证建议：

1. 启动后端并确认 `/api/health` 正常。
2. 启动用户端，选择风格、模型、参数并生成。
3. 确认预览、solo/mute、loop、seek、下载 MIDI。
4. 登录后生成，确认历史自动保存。
5. 从历史记录重新预览和下载 MIDI。
6. 启动 Admin，修改风格、鼓模板、Prompt、one-shot 分配。
7. 重新生成，确认 Admin 修改对生成和预览生效。
8. 将下载的 MIDI 导入 FL Studio 或其他 DAW，确认多轨、音色、鼓轨和长度正常。
# 2026-05-29 更新：Beat 灵感 GM 音色池与生成链路

## 当前产品重心

短期优先把首页 `MIDI Ideas / Beat 灵感` 做成核心能力：一次生成多条可直接试听、下载、拖进 DAW 的 melody/chord loop seed。完整 Beat 生成链路继续保留，但不作为本轮质量优化重点。

## Beat 灵感新链路

```text
用户选择风格 / 调式 / BPM / bars / 模型
  -> POST /api/midi-ideas/generate
  -> 后端读取 style_presets.gm_instrument_pool
  -> 按 primary / harmony / texture 权重抽取本次候选 GM 音色
  -> Prompt 要求 AI 输出 compact pattern：
       layout + primaryInstrument + optional contextInstrument
       chords 使用 Roman degree
       melody 使用 scale degree
  -> 后端做乐理校正：
       音阶修正
       强拍贴合和弦音
       bars 补齐
       compact degree 转 MIDI note
  -> 根据 layout 编译 CompositionPlan：
       integrated：一个乐器同时包含 chordNotes + melodyNotes
       melody_with_context：主旋律乐器 + 可变 context 和声音色
       single_line：纯单线条旋律，不强制补和弦轨
  -> compileCompositionToMidi
   -> 生成结果由桌面端本地历史记录管理，不写入账号或共享数据库
```

## GM 音色池配置

`style_presets` 新增 `gm_instrument_pool JSON`。结构示例：

```json
{
  "primary": [
    { "program": 14, "programName": "Tubular Bells", "family": "bell", "weight": 80, "enabled": true, "hint": "dark hook" }
  ],
  "harmony": [
    { "program": 5, "programName": "Electric Piano 2 (Rhodes)", "family": "keys", "weight": 70, "enabled": true, "hint": "chord bed" }
  ],
  "texture": [
    { "program": 89, "programName": "Pad 2 (Warm)", "family": "pad", "weight": 60, "enabled": true, "hint": "atmosphere" }
  ]
}
```

Admin 风格管理的音乐特征页新增 GM 音色权重编辑区。旧的 `instrument_guidance` 继续用于完整 Beat 的文字提示，新字段用于 Beat 灵感的结构化音色控制。

## 与完整 Beat 的差异

完整 Beat：一次输出完整 `CompositionPlan`，Prompt 注入风格知识、鼓组模板、编曲弧线、低频、pad、fx、usageGuide，AI 直接输出 MIDI note。

Beat 灵感：一次输出多条 melody/chord loop seed，AI 输出 compact degree pattern，后端负责乐理校正、MIDI note 编译和 layout 轨道组装。音色选择来自风格配置里的 GM 音色池权重，而不是硬编码小名单。

---

# 2026-05-29 更新：重点风格 GM 音色池预设

已为下列重点风格补齐 Admin 可编辑的 GM 音色池默认配置：Trap、Dark Trap、Melodic Trap、Pain Rap、Cloud Rap、Ambient Trap、Rage、Plugg、PluggnB、Jerk、Drill、Jersey Club Rap、Boom Bap、Lo-Fi Hip-Hop、Emo Rap、Hyperpop Rap、Jazz Rap、Soul Sample、Memphis Rap、Phonk。

每个风格按 `primary / harmony / texture` 三组配置：

- `primary`：主旋律、hook、单线条 motif、和弦上层旋律。
- `harmony`：和声铺底、和弦支撑、可与主旋律合并的键盘/吉他/Pad。
- `texture`：氛围、点缀、FX、短音色装饰。

后端启动时会把这些预设写入 `style_presets.gm_instrument_pool`，但只填充空配置；如果 Admin 已经手工编辑过某个风格，不会被默认预设覆盖。Beat 灵感生成链路会优先读取数据库配置，数据库缺失时再回落到静态预设。
