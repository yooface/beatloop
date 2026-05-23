# Instrument-First Track Model 重构方案

> 目标：把 Beat Loop 从“固定声部模板生成器”升级为“按风格选择乐器，并为每个乐器轨道赋予音乐功能”的生成系统。  
> 核心原则：主语应该是乐器，功能是属性；一个 beat 是一组被选择出来的乐器轨道，不是一套固定的 `chords + melody + bass + pad + fx + drums` 清单。

## 背景问题

当前生成逻辑在 Prompt 和数据结构上都偏向固定声部模板：

```text
chords + melody + counterMelody + bass + pad + fx + drums
```

这会带来几个问题：

- 所有风格都容易被拉进同一个“完整编曲”模板。
- Cloud Rap、Drill、Trap、Boom Bap、Rage 等风格听起来趋同。
- AI 容易为了填满 checklist 而强行生成 chords、pad、bass、fx。
- Admin 的风格音色配置也被迫按“功能位”分配，而不是按真实配器直觉管理。
- 用户看到的是“这条是 melody / chords / bass”，而不是“这条是 Flute / Rhodes / Guitar / 808 Sub”。

真实的制作直觉更接近：

```text
这首 beat 需要哪些乐器？
每个乐器在这首 beat 里做什么？
它是主角、支撑、纹理，还是点缀？
它的旋律、节奏、密度和音区应该怎样服务风格？
```

所以新的方向不是简单给旧 `TrackType` 加几个字段，而是逐步把系统迁移到 **Instrument-First Track Model**。

## 核心判断

### 1. AI 仍然负责创造

AI 仍然应该负责：

- 选择这次 beat 的配器组合。
- 写旋律、和声、808/bass 线、纹理音符。
- 给出风格理解和轨道功能。
- 保留随机性和灵感。

不应该让后端全面接管作曲。

### 2. 后端不是作曲家

后端只是写死的程序，不能保证旋律好听，也不能真正理解风格。

后端适合负责：

- JSON/MIDI 格式稳定。
- 音符排序、范围、裁剪。
- 鼓模板替换。
- 非争议性的小修正，例如 velocity 不要全部一样。
- 诊断明显问题，例如轨道过满、声明 sparse 却音符太多。

后端不应该在早期重写旋律、重写和声，或者从几个标签凭空生成整首曲子。

### 3. DSL 化不是必然终点

“DSL 化”指的是让 AI 输出更高层的音乐指令，再由后端生成 notes。例如：

```json
{
  "type": "pad",
  "behavior": "floating_cloud_pad",
  "density": "sparse",
  "chordStyle": "extended_static",
  "notes": []
}
```

这个方向有风险：

- 后端规则太少会导致高度同质化。
- AI 输出的行为名称可能和后端不匹配。
- AI 的创造力会被压缩成“选标签”。
- `generateCloudPad()` 这类函数如果模板不够丰富，可能每次听起来都差不多。

因此本文档不把全量 DSL 作为明确目标。更合理的长期方向是：

```text
AI 给乐器、功能、意图和 notes
后端先诊断，再只做低风险护栏
只有少数稳定轨道可考虑局部规则化
```

## 新的数据模型方向

当前 `TrackType` 混合了三类概念：

```ts
type TrackType =
  | 'chords' | 'melody' | 'counterMelody' | 'bass' | 'pad' | 'fx'
  | 'kick' | 'snare' | 'clap' | 'hihat' | 'percussion' | 'drumKit'
  | 'riser' | 'oneShot';
```

其中：

- `chords / melody / counterMelody / bass` 是音乐功能。
- `pad / fx / riser / oneShot` 更像声音角色或音色类型。
- `kick / snare / hihat` 是具体鼓件。
- 它没有真正表达“这条轨道是什么乐器”。

新的模型应该拆开：

```ts
export type TrackKind = 'melodic' | 'drum' | 'fx' | 'oneShot';

export type TrackRole =
  | 'lead'
  | 'chords'
  | 'counter'
  | 'bass'
  | 'texture'
  | 'rhythm'
  | 'accent'
  | 'transition';

export type TrackImportance = 'primary' | 'support' | 'texture' | 'optional';
export type TrackDensity = 'verySparse' | 'sparse' | 'medium' | 'dense';

export interface TrackInstrument {
  id?: string;
  name: string;
  family?: string;
  program?: number;
  programName?: string;
}

export interface CompositionTrack {
  name: string;

  // 兼容旧系统，第一阶段保留
  type: TrackType;

  // 新模型核心
  kind?: TrackKind;
  instrument?: TrackInstrument;
  role?: TrackRole | string;
  importance?: TrackImportance;
  density?: TrackDensity;
  behavior?: string;

  midiChannel: number;
  program?: number;
  programName?: string;
  controlChanges?: ControlChangeEvent[];
  pitchBends?: PitchBendEvent[];
  notes: NoteEvent[];
}
```

第一阶段先保留 `type`，避免 MIDI compiler、Preview、PianoRoll、历史 JSON 断裂。  
但 Prompt 和前端展示要开始转向 `instrument + role`。

## 新旧表达对比

旧表达：

```json
{
  "name": "Melody - Flute",
  "type": "melody",
  "program": 73,
  "programName": "Flute",
  "notes": []
}
```

新表达：

```json
{
  "name": "Flute - Floating Motif",
  "type": "melody",
  "kind": "melodic",
  "instrument": {
    "name": "Flute",
    "family": "woodwind",
    "program": 73,
    "programName": "Flute"
  },
  "role": "lead",
  "importance": "primary",
  "density": "sparse",
  "behavior": "short floating motif with long rests and unresolved endings",
  "midiChannel": 1,
  "program": 73,
  "programName": "Flute",
  "notes": []
}
```

这里 `type` 只是兼容字段；真正给 AI 和用户看的，是 Flute 这个乐器，以及它在 beat 中承担的 `lead / floating motif` 功能。

## Prompt 重写方向

### 旧 Prompt 的核心问题

旧 Prompt 让 AI 先满足：

- 轨道完整。
- JSON 正确。
- 每种功能都要有。
- 和弦、旋律、Bass、Pad、FX、Drums 都出现。

这会让 AI 更像在填 DAW 模板，而不是像 producer 在选配器。

### 新 Prompt 的核心规则

建议系统提示词加入：

```text
Think like a hip-hop producer, not a pianist.

Choose instruments first, then assign each instrument a musical role.
A beat is not a fixed checklist of chords, melody, bass, pad, and FX.

For the requested style, select only the instruments that serve the vibe.
Do not add chords, pads, bass, or FX just to fill a template.
Some styles may have no explicit chord track.
Some styles may use 808 as the bass role.
Some styles may need only one strong melodic instrument.

Every non-drum track must describe:
- instrument: the actual instrument or sound source
- role: what this instrument does in the beat
- importance: primary/support/texture/optional
- density: verySparse/sparse/medium/dense
- behavior: how it moves, repeats, rests, or evolves

AI still writes notes. Do not output only labels.
The notes must reflect the selected instrument and role.
```

### 用户提示词调整

旧：

```text
Compose a 8-bar cloud-rap beat.
Follow the Arrangement Arc.
```

新：

```text
Create an 8-bar cloud-rap beat in F minor at 130 BPM.

First choose a small set of instruments that fit this style.
For each instrument track, define its role and write notes that match that role.
Use loop-native variation: repetition, rests, density changes, register shifts, and subtle mutations.

Do not force a chord track, pad, bass, or FX unless this beat needs it.
Output JSON only.
```

## 风格配器示例

### Cloud Rap

可能配器：

- Warm Pad / Cloud Pad：texture，低密度，长音，氛围床。
- Flute / Bell / Pluck：lead 或 counter，短 motif，留白多。
- Rhodes：support 或 texture，稀疏双音或长 sustain，不要钢琴练习式琶音。
- 808 Sub：bass role，温暖、持续、简单。
- Soft Snare / Sparse Hat / Washed Kick：鼓组模板占位。

避免：

- 强行完整 chord progression。
- 每小节都重新写 melody。
- busy lead line。
- 所有层全程同时播放。

### Trap / Dark Trap

可能配器：

- 808 Sub：bass role，主低频。
- Bell / Pluck / Saw Lead：lead，短重复 motif。
- Dark Pad：texture，可选。
- Kick / Snare / Clap / Hihat：鼓组模板占位。

避免：

- traditional bass 和 808 同时抢低频。
- 太复杂的和弦。
- 为了“完整”强行加入 pad/fx。

### Drill

可能配器：

- 808 Sub：bass role，紧张、滑动、切分。
- String / Bell / Choir / Pluck：lead 或 texture，短促、阴冷。
- FX Hit / Riser：accent 或 transition，可选。
- Kick / Snare / Hihat：鼓组模板占位。

避免：

- 温柔流畅的 pop melody。
- 铺满式 pad。
- 太“讲故事”的旋律线。

### Boom Bap

可能配器：

- Rhodes / Jazz Guitar / Brass / Sample Chop：primary，可能承担 implied harmony。
- Upright Bass / Finger Bass：support。
- Horn stab / Keys fragment：accent 或 counter。
- Kick / Snare / Hihat / Percussion：鼓组模板占位。

避免：

- 所有轨道都过干净、过量化。
- trap 式 808 替代一切。
- 和弦钢琴练习感。

## Admin 音色库方向

当前 Admin 给某些风格配置音色库时，容易被固定功能位限制。后续更合理的是配置“风格可用乐器池”。

示例：

```json
{
  "styleId": "cloud-rap",
  "instruments": [
    {
      "name": "Warm Pad",
      "family": "synth_pad",
      "allowedRoles": ["texture", "chords"],
      "priority": "high",
      "probability": 0.7
    },
    {
      "name": "Flute",
      "family": "woodwind",
      "allowedRoles": ["lead", "counter"],
      "priority": "medium",
      "probability": 0.35
    },
    {
      "name": "808 Sub",
      "family": "bass",
      "allowedRoles": ["bass"],
      "priority": "high",
      "probability": 0.9
    }
  ]
}
```

这比“这个风格的 melody 音色 / chords 音色 / bass 音色”更接近真实制作过程。

第一阶段不需要立刻改 DB schema，但 Prompt 可以先基于现有 `instrumentGuidance` 输出乐器优先的轨道。

## 后端处理策略

### 第一阶段：只做 Prompt + Contract 兼容升级

第一阶段只做：

- 类型增加 `instrument / kind / role / importance / density / behavior` 可选字段。
- Prompt 改成乐器优先。
- Parser 对旧数据和缺失字段做兼容。
- TrackList 改成乐器优先展示。

不做：

- 后端重写旋律。
- 后端重写和声。
- 全量 DSL 化。
- DB schema 大改。
- MIDI compiler 大改。

### 第二阶段：诊断工具，而不是直接治疗

在后端或 debug 输出中加入 plan 诊断，例如：

- 轨道数量是否过多。
- 是否仍然固定出现 chords/pad/bass/fx 全套。
- `density=sparse` 但音符是否过多。
- velocity 是否大量相同。
- melody 是否每小节都完全不同。
- chordProgression 是否过度套路。

诊断先用于开发判断，不直接自动改 notes。

### 第三阶段：低风险护栏

只有确认收益稳定后，再做低风险后处理：

- velocity 轻微变化。
- note beat 排序。
- note 范围和总长度保护。
- 去掉明显越界/重复错误。

谨慎对待：

- 删除 melody notes。
- 重复 motif。
- 改和声。
- 从零生成某条乐器轨。

这些操作可能改变审美，不能轻易自动化。

### 第四阶段：选择性轨道修复，而不是全量 DSL

如果某类轨道长期表现很差，可以单独做修复器，例如：

- Pad 太 block chord：做 voicing cleanup。
- Melody 太满：提示 AI 降低密度，而不是后端硬删。
- 808 与 bass 冲突：检测并提示或降级其中一条。

只有 riser、fx、texture drone、simple one-shot accent 这类高度规则化轨道，才考虑局部 DSL 或后端生成。

## 迁移步骤

### 阶段 1：Instrument-First JSON

预计修改：

- `server/src/types/composition.ts`
- `client/src/types/composition.ts`
- `server/src/services/ai/prompt-builder.ts`
- `server/src/services/ai/response-parser.ts`
- `client/src/components/results/TrackList.tsx`
- `client/src/components/results/TrackList.scss`

验收：

- AI 不再固定生成 chords / melody / bass / pad / fx 全套。
- 每条非鼓轨尽量有 `instrument`、`role`、`importance`、`density`、`behavior`。
- TrackList 主标题以乐器为核心展示。
- 旧历史 JSON 仍能展示和预览。
- MIDI 下载不受影响。

### 阶段 2：Prompt 针对重点风格细化

优先风格：

- Cloud Rap
- Dark Trap / Trap
- Drill
- Boom Bap

每个风格补充：

- 推荐乐器池。
- 常见乐器角色。
- 不应该出现的固定模板。
- melody / harmony / bass 的写法禁忌。

### 阶段 3：Admin 乐器池重构方案

单独设计 Admin 音色库模型：

- 乐器名称。
- 乐器 family。
- 可承担角色。
- 风格权重。
- 是否必选。
- 是否可用于 preview sample。

这一步改动较大，放在生成端稳定之后。

## 第一阶段最小验收标准

使用同一组参数：

```text
Style: trap > cloud-rap
Key: F minor
BPM: 130
Bars: 8
```

检查 JSON：

- 轨道像“乐器列表”，不是“功能清单”。
- 可能出现 `Flute - Floating Motif`、`Warm Pad - Cloud Bed`、`808 Sub - Low End`。
- 不强制出现 chords。
- 不强制出现 traditional bass。
- melody 轨道能说明所选乐器和功能。
- notes 仍然由 AI 提供，而不是空的标签。

检查功能：

- 前端可正常生成、预览、下载。
- TrackList 能展示乐器和功能。
- 历史 JSON 能保存和回放。
- 旧历史没有新字段也不会报错。

## 风险与控制

### 风险：AI 输出 instrument 名称不规范

控制：

- 第一阶段 `instrument.name` 是自由文本。
- `program/programName` 仍作为 GM 音色兜底。
- 后续再引入 Admin 乐器池匹配，不在第一阶段强行匹配。

### 风险：AI 仍然输出旧式 type

控制：

- 保留 `type` 兼容旧系统。
- Parser 可根据 `type/programName` 补 `kind/instrument/role` 的默认值。

### 风险：后端规则导致同质化

控制：

- 第一阶段不让后端生成 notes。
- 不做全量 DSL。
- 后处理只做低风险护栏。

### 风险：Prompt 太长

控制：

- 缩短 GM 全量乐器表。
- 把重点放在当前风格可用乐器池。
- 技术约束放在 Prompt 后段，producer 规则放前段。

## 当前结论

最值得先做的是：

```text
Instrument-First Prompt + 兼容式 CompositionTrack 字段升级
```

暂不做：

```text
全量 DSL
后端从零生成 melody/chords
大规模 humanizer 自动改旋律
Admin DB schema 大改
```

这条路线保留 AI 的创造力，同时修正当前系统最根本的偏差：  
不是先问“这条是 melody 还是 chords”，而是先问“这首 beat 选择了什么乐器，它在这里做什么”。
