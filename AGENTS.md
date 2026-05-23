# Beat Loop — AI 嘻哈 Beat MIDI 生成工具

## Codex 语言规则

- **Codex 在本项目中默认使用中文回复。**
- 所有沟通、计划、总结、代码评审、提交说明、文档和用户可见文案都使用中文。
- 专业术语、插件名、库名、艺人名、DAW 名、API 名和代码标识符可以保留英文。
- 代码注释优先使用中文；如果周围代码已有英文注释风格，可保持一致。
- 只有用户明确要求英文时，才切换为英文。

## 项目概述

一个专注 Hip-Hop Beat 领域的 AI 灵感 MIDI 生成工具。
用户选择风格/子风格、调式、BPM，AI 输出结构化作曲计划（JSON），
后端编译为精准 MIDI 文件，浏览器端用正弦波预览。

**核心设计：** AI 出创作决策（JSON），后端 TrackBuilder 编译 MIDI，保证格式 100% 正确。

## 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18 + Vite + TypeScript |
| 后端 | Node.js + Express + TypeScript (tsx 运行) |
| AI | Codex / OpenAI / 兼容接口 (DeepSeek 等) |
| 预览 | Web Audio API (正弦波合成) |
| 包管理 | npm workspaces (monorepo) |

## 项目结构

```text
beat-inspiration/
├── package.json          # monorepo 根 (workspaces: shared, server, client)
├── shared/src/           # 前后端共享类型和 Schema
│   ├── types/composition.ts   # CompositionPlan, Track, GenerationRequest 等
│   └── types/styles.ts
├── server/src/           # Express 后端 (端口 3001)
│   ├── index.ts               # 入口
│   ├── core/                  # MIDI 核心 (TrackBuilder, MidiWriter)
│   ├── data/style-presets.ts  # 14 种子风格完整知识库
│   ├── data/gm-instruments.ts # GM 音色表 + 鼓映射
│   ├── services/ai/           # AI 抽象层
│   │   ├── prompt-builder.ts       # 三段式 Prompt 构造
│   │   ├── response-parser.ts      # JSON 提取 + 修复 + 截断修复
│   │   ├── Codex.provider.ts
│   │   ├── openai.provider.ts
│   │   └── compatible.provider.ts  # DeepSeek / 通义 / Ollama
│   ├── services/midi-compiler.service.ts
│   ├── routes/generate.route.ts
│   └── routes/styles.route.ts
└── client/src/           # React 前端 (端口 3000, Vite 代理 /api -> 3001)
    ├── App.tsx                # 主组件 (状态管理 + 所有面板)
    ├── theme/                 # 暗色主题 (Splice/Spotify 风格)
    ├── components/generator/  # StyleSelector, ParameterPanel, APIKeyInput
    ├── components/results/    # PreviewPlayer, TrackList, UsageGuide, DownloadButton
    ├── hooks/                 # useGeneration, usePreview, useLocalStorage
    └── services/              # api-client, preview-engine
```

## 启动方式

```bash
cd beat-inspiration
npm install

# 同时启动前后端 (推荐)
npm run dev

# 或分别启动
npm run dev:server   # 后端 :3001
npm run dev:client   # 前端 :3000
```

## 编码约定

- TypeScript 严格模式，所有新代码必须通过 `npx tsc --noEmit` 检查
- 文件命名：kebab-case (如 `midi-compiler.service.ts`)
- React 组件：PascalCase (如 `StyleSelector.tsx`)
- 后端服务类：PascalCase + `.service.ts` 后缀
- Pre-commit hook 会自动跑前后端 TypeScript 编译检查
- JSON Schema 是 AI 输出合约，修改它必须同步更新 prompt-builder 和 response-parser
- **图标：** 使用 `@iconify/react` 的 `<Icon>` 组件，禁止 emoji/unicode 字符图标

## 当前状态

- MVP v0.1.0 开发中
- Codex provider 可用；OpenAI provider 代码已写好但未测试
- 兼容接口已针对 DeepSeek API 调试通过 (`deepseek-v4-flash` 可用)
- 14 种子风格预设完整，prompt 系统输出中文使用指南
- 截断 JSON 自动修复已实现
- Plan 文档位于 `C:\Users\Administrator\.Codex\plans\parallel-honking-cocoa.md`

## 已知问题

- `deepseek-v4-pro` (推理模型) 思考阶段耗尽 tokens，需用 `deepseek-v4-flash` 或极大的 max_tokens
- Solo/Mute 切换后下次播放才生效
- 和弦走向可视化图表未实现
