# Beat Inspiration MIDI 生成工具 — 开发技术方案

## 项目概述

一个专注 Hip-Hop Beat 领域的 AI 灵感 MIDI 生成工具。用户选择风格/子风格、调式、BPM，AI 输出结构化作曲计划（JSON），后端编译为精准 MIDI 文件，浏览器端可用正弦波预览。MVP 阶段为个人工具，架构预留公开 SaaS 化扩展空间。

**核心差异化：** 专注 Hip-Hop（不跟 Suno/Udio 在 Pop 领域竞争），AI 出创作决策，代码保证 MIDI 格式正确。

---

## 技术栈

| 层 | 选型 | 理由 |
|---|------|------|
| 前端 | React 18 + Vite + TypeScript | 快速开发，暗色主题定制方便 |
| 后端 | Node.js + Express + TypeScript | 复用已有 TrackBuilder，前后端同语言 |
| AI | Claude / OpenAI / 兼容接口 | 抽象层支持多 provider，用户自填 API key |
| 预览 | Web Audio API | 纯前端，零依赖，正弦波/三角波合成 |
| 共享层 | npm workspace `/shared` | JSON Schema 前后端共享，防止合约漂移 |
| 验证 | AJV (JSON Schema 校验) | AI 输出校验 + 自动修复重试 |
| 存储 | 无数据库（MVP） | 内存缓存 Map，10 分钟 TTL |
| 部署 | 单进程 Node 服务 | 个人工具足够，后期可拆微服务 |

---

## 项目结构

```
beat-inspiration/
├── package.json                    # npm workspaces 根
├── shared/                         # 前后端共享
│   └── src/
│       ├── schemas/
│       │   └── composition-plan.schema.json   # 核心合约
│       └── types/
│           ├── composition.ts
│           └── styles.ts
├── server/                         # Express 后端
│   └── src/
│       ├── index.ts                # 入口
│       ├── routes/
│       │   ├── generate.route.ts   # POST /api/generate
│       │   └── styles.route.ts     # GET /api/styles
│       ├── services/
│       │   ├── ai/
│       │   │   ├── provider.interface.ts    # IAIProvider 接口
│       │   │   ├── claude.provider.ts      # Anthropic Claude
│       │   │   ├── openai.provider.ts      # OpenAI GPT
│       │   │   ├── compatible.provider.ts  # 兼容接口（DeepSeek/通义等）
│       │   │   ├── provider-factory.ts     # 工厂函数
│       │   │   ├── prompt-builder.ts       # Prompt 构造器 ★核心
│       │   │   └── response-parser.ts      # JSON 解析 + 修复 + 重试
│       │   ├── midi-compiler.service.ts    # JSON → MIDI 编译器 ★核心
│       │   ├── style-resolver.service.ts   # 风格预设解析
│       │   └── cache.service.ts            # 内存缓存 (TTL 10min)
│       ├── core/
│       │   ├── track-builder.ts            # 从现有 JS 移植，不动行为
│       │   ├── midi-helpers.ts             # VLQ、二进制写入
│       │   └── midi-writer.ts              # 组装 MThd + MTrk
│       └── data/
│           ├── style-presets.ts            # 14 种子风格知识库
│           └── gm-instruments.ts           # GM 音色表
└── client/                         # React 前端
    └── src/
        ├── App.tsx
        ├── theme/
        │   ├── theme.config.ts     # 暗色主题 tokens
        │   └── global.css
        ├── components/
        │   ├── layout/             # AppLayout, Header, Sidebar
        │   ├── generator/          # StyleSelector, ParameterPanel, GenerateButton
        │   ├── results/            # PreviewPlayer, TrackList, UsageGuide, DownloadButton
        │   └── common/             # LoadingSpinner, ErrorAlert, Tooltip
        ├── hooks/
        │   ├── useGeneration.ts    # 生成状态机 (idle→loading→success/error)
        │   ├── usePreview.ts       # 预览引擎 hook
        │   └── useLocalStorage.ts  # API key 本地持久化
        └── services/
            ├── api-client.ts       # 后端请求封装
            └── preview-engine.ts   # Web Audio API 预览引擎
```

---

## 核心架构流程

```
用户选择风格+参数
       ↓
Prompt Builder（注入风格知识库 + 用户参数）
       ↓
AI Provider（Claude / OpenAI / 兼容）
       ↓ 返回原始文本
Response Parser（JSON 提取 → 校验 → 修复 → 重试）
       ↓ 输出 CompositionPlan (JSON)
MIDI Compiler（TrackBuilder 逐轨编译）
       ↓ 输出 MIDI Buffer
返回前端 → 下载 MIDI + 正弦波预览 + 使用指南
```

**关键点：** AI 只负责创作决策（JSON），MIDI 二进制由 TrackBuilder 保证格式 100% 正确。

---

## API 设计

| 方法 | 路径 | 用途 |
|------|------|------|
| `GET` | `/api/styles` | 获取所有风格/子风格预设数据 |
| `POST` | `/api/generate` | 生成 MIDI（传 AI provider + API key + 参数） |
| `GET` | `/api/generate/:id` | 获取缓存结果 |
| `GET` | `/api/generate/:id/download` | 下载原始 MIDI 文件 |

### POST /api/generate 请求

```json
{
  "style": "boom-bap",
  "subStyle": "lofi-hiphop",
  "key": "D minor",
  "bpm": 80,
  "bars": 8,
  "provider": "claude",
  "apiKey": "sk-ant-...",
  "model": "claude-sonnet-4-20250514"
}
```

### POST /api/generate 响应

```json
{
  "id": "gen_abc123",
  "compositionPlan": { /* 完整 AI 作曲计划 JSON */ },
  "midiDataBase64": "TVRoZAAAAAYAAQ...",
  "fileName": "LoFi_HipHop_D_minor_80bpm.mid",
  "meta": {
    "provider": "claude",
    "tokensUsed": 1847,
    "generationTimeMs": 3200,
    "trackCount": 9,
    "totalNotes": 487
  }
}
```

---

## AI 抽象层

### Provider 接口

```typescript
interface IAIProvider {
  providerName: string;
  generateComposition(prompt: PromptPayload): Promise<AIProviderResponse>;
}
```

### 三个实现

| Provider | SDK | 特点 |
|----------|-----|------|
| `ClaudeProvider` | `@anthropic-ai/sdk` | 独立 system prompt，JSON 引导能力强 |
| `OpenAIProvider` | `openai` | `response_format: json_object` 原生支持 |
| `CompatibleProvider` | 通用 HTTP | 适配 DeepSeek、通义千问、Ollama 等 |

### JSON 修复 + 重试策略

1. `JSON.parse()` 尝试直接解析（先去掉 markdown 代码块）
2. 失败 → 修复常见问题（尾部逗号、未引号 key、单引号）
3. 修复后仍失败 → 返回 `AI_RESPONSE_PARSE_ERROR`
4. 解析成功但 schema 校验失败 → 重试一次（错误信息附在 prompt 中）
5. 重试仍失败 → 返回 `AI_RESPONSE_VALIDATION_ERROR`

### API Key 安全

- 每次请求传递，用完即弃，**不落盘**，**不存 session**
- 前端 localStorage 持久化（可选），方便重复使用

---

## Composition Plan JSON Schema（核心合约）

AI 输出的统一结构化格式。以下只展示关键结构，完整 JSON Schema 文件在 `shared/src/schemas/`。

```
CompositionPlan
├── meta: { style, subStyle, bpm, key, timeSignature, bars, ppq, swing }
├── chordProgression: [{ bar, chord, beats, voicing? }]
├── tracks: [                     // ★ 扁平数组，type 字段区分角色
│   {
│     name: "Main Melody",        // 轨道名（DAW 中显示）
│     type: "melody",             // chords|melody|counterMelody|bass|pad|fx|kick|snare|clap|hihat|percussion|drumKit|riser|oneShot
│     midiChannel: 1,             // 0-15，通道 9 为鼓
│     program: 75,                // GM 音色号（鼓轨省略）
│     programName: "Pan Flute",
│     controlChanges: [{ beat, controller, value }],
│     pitchBends: [{ beat, value }],
│     notes: [{ beat, duration, midiNote, velocity }]
│   }, ...
│ ]
└── usageGuide: {
    perTrack: [{ trackName, midiChannel, instrument, suggestedVST, mixNotes }],
    overallNotes: "整体制作建议"
}
```

**关键设计决策：**
- `beat` 始终相对第 1 小节强拍 (0.0)，无歧义
- `tracks` 是扁平数组 + `type` 枚举，比嵌套结构更灵活易扩展
- `chordProgression` 独立于 tracks，描述和声意图，供校验 + 可视化
- `ppq` 固定 480（`const`），AI 不可更改
- 每个 note 直接映射 TrackBuilder 的 `addNote(beat*480, channel, note, vel, dur*480)`

---

## Prompt 工程策略

### 三段式 Prompt 结构

```
[SYSTEM PROMPT]      (~2000 tokens, 静态)
  角色定义 + 音乐理论规范 + MIDI 技术约束 + 输出规则

[STYLE KNOWLEDGE]    (~800 tokens, 根据子风格动态注入)
  风格特征 + BPM/调式推荐 + 节奏型惯例 + 推荐音色 + 制作建议

[USER PROMPT]        (~200 tokens, 根据用户参数拼装)
  具体参数 + 本次生成的特殊要求
```

### System Prompt 核心内容

- 角色：专业嘻哈 Beat 作曲 AI，只输出合法 JSON
- 乐理约束：和弦标记规范、声部进行规则、音域范围
- MIDI 约束：PPQ=480、鼓通道=9、力度范围、音符时长
- GM 鼓映射表（Kick=36, Snare=38, Clap=39, HH=42 等）
- 常用 CC 控制器（7=音量, 10=声像, 64=延音, 74=滤波, 91=混响）
- 输出规则 10 条（严格 JSON、按 beat 排序、不重叠同通道音符等）

### Style Knowledge 示例（Lo-Fi HipHop 被选中时注入）

```
BPM: 70-90 (默认 80) | 常用调: Dm, Am, Em, Fm, Cm
和声特征: 爵士延伸和弦 (m7/m9/maj7/7#9/7b9)，丰富开放排列
鼓组: Kick 在 1,3 拍，军鼓 2,4 重拍 + ghost notes (vel 25-40)
Hi-hat: Swing 8分 (偏移 ~35 ticks)，16分 fill 在 4/8 小节结尾
旋律: 忧郁、怀旧、梦幻，五声/自然小调 + 半音经过音
贝斯: 支撑性，根音为主，八度跳进，弱音/滤波音色
推荐音色: 和弦=Rhodes(5) / 旋律=Pan Flute(75) / 贝斯=Synth Bass 1(39)
```

---

## 风格体系（14 种子风格 × 完整预设数据）

### Boom Bap 家族 (5)

| 子风格 | BPM 默认 | BPM 范围 | 特征 |
|--------|---------|---------|------|
| Jazz HipHop | 90 | 80-100 | 爵士采样、复杂和声、行走贝斯 |
| Lo-Fi HipHop | 80 | 70-90 | 温暖尘土感、梦幻、Swing |
| East Coast | 92 | 85-100 | 硬朗、采样切片、经典 NYC |
| New Boom Bap | 88 | 80-95 | 现代 Boom Bap、干净制作 |
| Hardcore | 94 | 88-105 | 激进、失真鼓、暗黑 |

### Trap 家族 (9)

| 子风格 | BPM 默认 | BPM 范围 | 特征 |
|--------|---------|---------|------|
| Dark Trap | 140 | 120-160 | 阴暗、小调、808 主奏 |
| Drill | 140 | 130-150 | UK 风、滑音 808、军鼓滚奏 |
| Emo Rap | 140 | 120-155 | 情绪化、吉他采样、旋律为主 |
| Cloud Rap | 130 | 110-145 | 梦幻氛围、大混响、空灵 |
| Memphis | 145 | 130-155 | 老派、牛铃、反复 loop |
| Rage | 145 | 135-160 | 高能、锯齿波合成器、激烈 |
| Plugg | 135 | 125-145 | 轻盈、弹性 808、空间感 |
| Melodic Rap | 140 | 120-155 | 旋律驱动、流行结构、抓耳 Hook |
| Pop Trap | 135 | 120-150 | 商业流行 Trap、干净制作 |

每种子风格都有完整预设：默认 BPM、推荐调式、Swing 量、和声/鼓组/旋律/贝斯特征描述、推荐 GM 音色、常见和弦走向、制作建议。

---

## 前端组件树

```
<App>
  <AppLayout>
    <Header>                          # Logo + 标题 + AI Provider 选择
    </Header>
    <Sidebar collapsible>             # 左侧可折叠
      <ApiKeyInput />                 # 掩码输入，localStorage 持久化
      <StyleSelector>
        <CategoryButton />             # Boom Bap / Trap 切换
        <SubStyleGrid>
          <SubStyleCard />             # 子风格卡片，选中高亮
        </SubStyleGrid>
      </StyleSelector>
      <ParameterPanel>
        <KeySelector />                # 推荐调式优先显示
        <BPMSlider />                  # 风格默认值居中
        <BarCountInput />              # 1-32
      </ParameterPanel>
      <GenerateButton />               # 主 CTA，loading 时显示动画
    </Sidebar>
    <main>
      {idle     → <EmptyState />}      # "选择一个风格开始"
      {loading  → <LoadingSpinner />}  # "AI 正在作曲..."
      {error    → <ErrorAlert />}      # 错误 + 重试
      {success  →
        <ResultsPanel>
          <PreviewPlayer />            # ▶ ⏸ ⏹ 播放控制 + 进度条
          <TrackList />                # 每轨 Sol/Mute + 音色信息
          <ChordProgressionDisplay />  # 和弦走向可视化
          <UsageGuide />               # VST 加载说明 + 混音建议
          <DownloadButton />           # MIDI 下载
        </ResultsPanel>
      }
    </main>
  </AppLayout>
</App>
```

### 状态管理

- **`useGeneration` hook** — 封装完整生成生命周期：idle → loading → success/error，管理 fetch、超时、重试
- **`usePreview` hook** — 封装 preview-engine.ts，暴露 `{ isPlaying, currentBeat, play, pause, stop, toggleSolo, toggleMute }`
- **`useLocalStorage`** — API key 本地持久化（仅在用户明确勾选"记住"时）

---

## 预览引擎设计

- **Web Audio API**，纯前端运行，不走服务器
- 根据 track type 选振荡器波形：Bass/Kick=Sine, Snare=Triangle, Hi-hat=Square, 旋律=Triangle, Pad=Sine, FX=Sawtooth
- 力度映射增益：vel/127 × 0.25
- 简易 AD 包络：Attack ~5ms, Sustain 70%, Release 指数衰减
- `requestAnimationFrame` 跟踪播放位置（节拍级精度，非采样级）
- Solo/Mute：播放时实时过滤，切换后下次 play 生效

### 预览 UI

```
┌─────────────────────────────────────────┐
│  ▶  ⏸  ⏹   [━━━━━●━━━━━━]   1:23 / 3:12│
│  Bar: 3  Beat: 2  和弦: Dm9             │
│                                          │
│  ☑ Chords - Rhodes EP     [S] [M]      │
│  ☑ Main Melody            [S] [M]      │
│  ☑ Bass - Synth Bass 1    [S] [M]      │
│  ☐ Kick                   [S] [M] (静音) │
└─────────────────────────────────────────┘
```

---

## 配色方案（Splice/Spotify 暗色风格）

| Token | 值 | 用途 |
|-------|---|------|
| `--bg-primary` | `#121212` | 主背景 |
| `--bg-secondary` | `#1E1E1E` | 卡片/面板背景 |
| `--bg-tertiary` | `#282828` | Hover/激活态 |
| `--text-primary` | `#FFFFFF` | 主文字 |
| `--text-secondary` | `#B3B3B3` | 次要文字 |
| `--text-tertiary` | `#727272` | 提示文字 |
| `--accent-primary` | `#1DB954` | 主强调色（Spotify 绿：按钮/选中态） |
| `--accent-secondary` | `#1ED760` | Hover 亮绿 |
| `--border` | `#333333` | 边框/分割线 |
| `--error` | `#E74C3C` | 错误/危险 |
| `--warning` | `#F39C12` | 警告 |

**灵感参考：** Splice 的暗色仪表板、Spotify 的黑底绿字、FL Studio 的暗色 Channel Rack。

---

## MVP vs 后续迭代

### v0.1.0 MVP（预计 4-6 周单人开发）

- [x] 14 种子风格预设数据完整
- [x] Claude provider（单 provider 先验证流程）
- [x] 调式 / BPM / 小节数 参数控制
- [x] MIDI 编译（TrackBuilder 完整移植）
- [x] MIDI 下载（单文件 .mid）
- [x] 使用指南展示
- [x] 正弦波基础预览（Play/Pause/Stop）
- [x] 暗色主题 UI
- [x] 基本错误处理 + 重试
- [x] API Key 输入（掩码 + localStorage）

### v0.2.0

- [ ] OpenAI + Compatible provider
- [ ] Solo/Mute 每轨
- [ ] 和弦走向可视化图表
- [ ] 生成重试优化（更详细的错误提示）

### v0.3.0

- [ ] 预览拖拽进度条
- [ ] 单轨音量控制
- [ ] 锁定某轨重新生成（其他轨不变）
- [ ] MIDI 文件元数据（版权、作者标签）

### v1.0.0 公开 SaaS

- [ ] 用户注册/登录（JWT + OAuth）
- [ ] 作品历史库
- [ ] 公开分享/社区
- [ ] 多 AI provider 路由 + 自动切换
- [ ] 服务器端 API key 管理
- [ ] 速率限制 + 积分系统
- [ ] 高级预览（AudioWorklet 采样回放）
- [ ] WAV/MP3 导出

---

## 关键架构决策

1. **JSON Schema 是唯一真相源** — 位于 `/shared`，前后端共享，AI 输出的合约
2. **TrackBuilder 零依赖纯模块** — 从现有 JS 移植到 TS，行为不变，方便单元测试
3. **AI key 不落盘** — 每次请求传递，用后即弃，最简单安全模型
4. **预览用 compositionPlan JSON，不解析 MIDI** — 避免浏览器端 MIDI 解析库，直接用已返回的 JSON
5. **扁平 tracks 数组 + type 枚举** — 比嵌套结构更灵活，新轨道类型只需加一个 enum 值
6. **和弦走向独立于 tracks** — 和声意图单独描述，用于校验 + 可视化 + 自动配置（后期）
7. **内存缓存 Map + TTL** — 无数据库 MVP，10 分钟过期，服务器重启即清空
8. **Type 1 MIDI 格式** — 多轨同步，导入 DAW 后每个乐器独立一轨
9. **480 PPQ 固定** — 行业标准（Logic/Ableton/FL 默认），不开放配置
10. **服务端生成 MIDI + 客户端预览** — 自然分工，不互相污染

---

## 验证方式

1. **TrackBuilder 单元测试** — 用已知输入验证输出 MIDI 字节精确匹配预期
2. **MIDI Compiler 集成测试** — 用 sample-composition-plan.json 生成 MIDI，导入 FL Studio 验证
3. **Prompt 效果测试** — 用固定参数调 AI，验证 JSON 合法率、schema 合规率
4. **预览引擎测试** — 浏览器手动验证播放/暂停/停止、Solo/Mute
5. **E2E 测试** — 从选择风格到下载 MIDI 的完整流程
