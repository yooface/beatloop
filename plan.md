# Beat Inspiration — 开发技术方案

## 项目概述

一个专注 Hip-Hop Beat 领域的 AI 灵感 MIDI 生成工具。用户选择风格/子风格、调式、BPM，AI 输出结构化作曲计划（JSON），后端编译为精准 MIDI 文件，浏览器端可用正弦波预览。管理系统支持配置不同风格鼓组节奏型。

**核心差异化：** 专注 Hip-Hop，AI 出创作决策，后端 TrackBuilder 编译 MIDI 保证格式 100% 正确。

---

## 技术栈

| 层 | 选型 | 理由 |
|---|------|------|
| 前端 | React 18 + Vite + TypeScript | 暗色主题定制方便 |
| 后端 | Node.js + Express + TypeScript (tsx + nodemon) | 前后端同语言 |
| AI | Claude / OpenAI / 兼容接口 | 抽象层支持多 provider，用户自填 API key |
| 预览 | Web Audio API | 纯前端，正弦波合成 |
| 共享层 | npm workspace `/shared` | JSON Schema 前后端共享 |
| 数据库 | MySQL 8.0 + mysql2 | 风格/鼓组/Prompt 持久化管理 |
| Admin UI | 独立 Vite + React + Ant Design 5 暗黑主题 :3002 | 清晰隔离，组件丰富 |
| 样式 | SCSS | 语义化类名，变量/嵌套，可维护 |
| 图标 | @iconify/react | mdi / phosphor 丰富图标库 |
| Git | Husky + commitlint | pre-commit tsc 检查 + Conventional Commits |

---

## 项目结构

```
beat-inspiration/
├── package.json              # monorepo 根 (workspaces: shared, server, client, admin)
├── plan.md                   # 本文件
├── .husky/
│   ├── pre-commit            # tsc --noEmit 检查
│   └── commit-msg            # commitlint 校验
│
├── shared/src/types/         # 前后端共享类型
│   ├── composition.ts        # CompositionPlan, Track, NoteEvent 等
│   └── styles.ts             # SubStyle, SubStylePreset
│
├── server/src/               # Express 后端 :3001
│   ├── index.ts              # 入口（initDb + seedDatabase → listen）
│   ├── config/index.ts       # DB/Admin/端口 环境配置
│   ├── core/                 # MIDI 核心
│   │   ├── track-builder.ts  # 单轨 MIDI 事件构建
│   │   ├── midi-writer.ts    # Type 1 MIDI 组装
│   │   └── midi-helpers.ts   # VLQ、beat→tick
│   ├── db/                   # MySQL 数据库
│   │   ├── connection.ts     # mysql2 连接池
│   │   ├── schema.sql        # 建表 DDL
│   │   ├── seed.ts           # 14 风格 + 56 鼓组模板 + 3 采样套鼓
│   │   └── repositories/     # style / drum / prompt CRUD
│   ├── services/
│   │   ├── ai/               # AI 抽象层
│   │   │   ├── prompt-builder.ts    # DB 读 prompt + 鼓组模板注入
│   │   │   ├── response-parser.ts   # JSON 提取 + 修复 + 重试
│   │   │   └── claude/openai/compatible.provider.ts
│   │   ├── midi-compiler.service.ts # JSON→MIDI（鼓组用模板）
│   │   ├── drum-pattern.service.ts  # DB→step grid→MIDI NoteEvent
│   │   └── cache.service.ts         # 内存缓存 10min TTL
│   ├── routes/
│   │   ├── generate.route.ts  # POST /api/generate
│   │   ├── styles.route.ts    # GET /api/styles
│   │   └── admin/             # Admin API (x-admin-key 鉴权)
│   │       ├── styles.route.ts    # CRUD 风格
│   │       ├── drums.route.ts     # CRUD 鼓组
│   │       ├── prompts.route.ts   # R/U Prompt
│   │       └── kits.route.ts      # R 采样套鼓
│   ├── middleware/            # admin-auth, error-handler, request-validator
│   └── data/                  # 静态数据（style-presets, gm-instruments）
│
├── client/src/               # React 前端 :3000
│   ├── App.tsx               # 主组件
│   ├── components/           # generator/, results/, layout/, common/
│   ├── hooks/                # useGeneration, usePreview, useLocalStorage
│   └── services/             # api-client, preview-engine
│
└── admin/src/                # Admin 后台 :3002
    ├── App.tsx               # Ant Design ConfigProvider
    ├── services/
    │   ├── admin-api.ts      # Admin API 客户端
    │   └── drum-machine.ts   # Web Audio 鼓机引擎
    └── pages/
        ├── LoginPage.tsx/scss     # Admin Key 登录
        ├── StyleManager.tsx/scss  # Collapse 分组 + Table + CRUD
        ├── DrumEditor.tsx/scss    # CSS Grid 64-step + FL 机架式
        ├── PromptEditor.tsx/scss  # Prompt 模板编辑
        └── public/samples/   # 鼓采样 .wav 文件
```

---

## 核心架构流程

```
用户选择风格+参数
       ↓
Prompt Builder（DB 读取 prompt + 风格知识 + 鼓组模板 JSON）
       ↓
AI Provider（Claude / OpenAI / 兼容）
       ↓
Response Parser（JSON 提取 → 修复 → 重试）
       ↓
CompositionPlan（和声/旋律/贝斯由 AI 出，鼓组来自 DB 模板）
       ↓
MIDI Compiler（鼓组轨 = DrumPatternService 编译的模板 notes）
       ↓                    （旋律轨 = AI 生成的 notes）
  MIDI Buffer
       ↓
返回前端 → 下载 MIDI + 正弦波预览 + 使用指南
```

**鼓组不再由 AI 自由发挥。** DB 中的 16-step grid 模板定义了每种风格的灵魂节奏型，
AI 只负责和声走向、旋律、贝斯线条。

---

## 数据库 Schema（MySQL 8.0，6 张表）

- **style_presets** — 14 种风格预设（替代硬编码 style-presets.ts）
- **drum_templates** — 56+ 条鼓组模板，每风格 4+ 乐器，16-step JSON grid
- **drum_fills** — 鼓组 Fill 模板
- **prompt_templates** — System / User prompt 模板（DB 热更新）
- **instrument_presets** — 风格→GM 乐器推荐
- **sample_kits** — 采样套鼓（TR-808 / TR-909 / Lofi Dusty）

鼓组 Step 格式：
```json
{"pos": 0, "vel": 100, "prob": 1.0, "ghost": false, "flam": false}
```

---

## API 设计

### 用户 API
| 方法 | 路径 | 用途 |
|------|------|------|
| `GET` | `/api/styles` | 获取所有风格/子风格预设 |
| `POST` | `/api/generate` | 生成 MIDI |
| `GET` | `/api/generate/:id` | 获取缓存结果 |
| `GET` | `/api/generate/:id/download` | 下载 MIDI |

### Admin API（x-admin-key 鉴权）
| 方法 | 路径 | 用途 |
|------|------|------|
| `GET` / `POST` | `/api/admin/styles` | 列表/新增风格 |
| `PUT` / `DELETE` | `/api/admin/styles/:id` | 编辑/删除风格 |
| `GET` / `POST` | `/api/admin/drums/:styleId` | 获取/新增鼓组模板 |
| `PUT` / `DELETE` | `/api/admin/drums/:styleId/:drumId` | 编辑/删除鼓组模板 |
| `GET` / `PUT` | `/api/admin/prompts` | 获取/编辑 Prompt 模板 |
| `GET` | `/api/admin/kits` | 获取采样套鼓列表 |

---

## Admin 后台（:3002）

| 页面 | 功能 |
|------|------|
| **LoginPage** | Admin Key 登录 |
| **StyleManager** | Collapse 分组（BoomBap/Trap），Table + 新增/编辑/删除 |
| **DrumEditor** | CSS Grid 64-step（4 bar × 16），交替深浅色区分 bar，Off→Accent→Ghost 循环，右键力度，采样预览 |
| **PromptEditor** | System/User prompt 模板编辑，monospace textarea |

---

## 配色方案（Splice/Spotify 暗色风格）

| Token | 值 | 用途 |
|-------|---|------|
| `--bg-primary` | `#121212` | 主背景 |
| `--bg-secondary` | `#1E1E1E` | 卡片/面板 |
| `--bg-tertiary` | `#282828` | Hover/激活态 |
| `--text-primary` | `#FFFFFF` | 主文字 |
| `--text-secondary` | `#B3B3B3` | 次要文字 |
| `--accent-primary` | `#1DB954` | 主强调色（Spotify 绿） |
| `--border` | `#333333` | 边框/分割线 |
| `--error` | `#E74C3C` | 错误 |

---

## 风格体系（14 种子风格）

### BoomBap (5)
| 子风格 | BPM | 特征 |
|--------|-----|------|
| Jazz HipHop | 80-100 (90) | 爵士采样、复杂和声 |
| Lo-Fi HipHop | 70-90 (80) | 温暖尘土感、Swing |
| East Coast | 85-100 (92) | 硬朗、经典 NYC |
| New Boom Bap | 80-95 (88) | 现代 Boom Bap |
| Hardcore | 88-105 (94) | 激进、失真鼓 |

### Trap (9)
| 子风格 | BPM | 特征 |
|--------|-----|------|
| Dark Trap | 120-160 (140) | 阴暗、808 主奏 |
| Drill | 130-150 (140) | UK 风、滑音 808 |
| Emo Rap | 120-155 (140) | 情绪化、吉他采样 |
| Cloud Rap | 110-145 (130) | 梦幻氛围 |
| Memphis | 130-155 (145) | 牛铃、反复 loop |
| Rage | 135-160 (145) | 高能、锯齿波 |
| Plugg | 125-145 (135) | 弹性 808 |
| Melodic Rap | 120-155 (140) | 旋律驱动 |
| Pop Trap | 120-150 (135) | 商业流行 Trap |

---

## 关键架构决策

1. **鼓组模板化** — DB 存储结构化的 16-step grid，MIDI 编译时直接使用，AI 不自由发挥鼓组
2. **Prompt 模板 DB 化** — System/User prompt 从 DB 读取，Admin 后台编辑实时生效
3. **FL Studio 兼容** — Meta 轨放最后，每乐器轨自带 tempo/time sig
4. **Admin 独立项目** — 独立 Vite + Ant Design workspace，清晰隔离
5. **SCSS 语义化** — 复杂 grid 布局用 CSS Grid + SCSS 变量，不用 inline style
6. **采样预览引擎** — Web Audio API 鼓机，管理多套鼓组

---

## 已完成 vs 待定

### v0.1.0 ✅
- [x] 14 种子风格预设 + Prompt 系统
- [x] Claude / OpenAI / Compatible provider
- [x] MIDI 编译 + 正弦波预览 + 下载
- [x] 暗色主题 UI + API Key 管理

### v0.2.0 ✅
- [x] MySQL 数据库 + 完整 Schema + 种子数据
- [x] 56 条鼓组模板（14 风格 × 4 乐器）
- [x] DrumPatternService + MIDI Compiler 集成
- [x] Prompt Builder DB 化 + 变量替换
- [x] FL Studio MIDI 兼容修复
- [x] Admin 独立项目（Ant Design 暗黑 + SCSS + CSS Grid）
- [x] 风格管理 + 鼓组编辑器（4 bar 64-step + 采样预览）
- [x] Prompt 模板热更新
- [x] Husky + commitlint
- [x] @iconify/react 图标库
- [x] 用户提供鼓采样 .wav 文件

### 待定

- [ ] OpenAI Provider 测试
- [ ] 和弦走向可视化图表
- [ ] Solo/Mute 实时生效
- [ ] 更多风格 / 鼓组变奏

---

## 验证方式

1. `npm run dev:server` — 后端 :3001（连接 MySQL + 种子数据）
2. `npm run dev:client` — 前端 :3000（选择风格 → AI 生成 → 预览 → 下载 MIDI）
3. `npm run dev:admin` — Admin :3002（管理风格/鼓组/Prompt）
4. 生成 MIDI → 导入 FL Studio 验证多轨
5. Admin 修改鼓组模板 → 重新生成验证生效
