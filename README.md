# Beat Loop

Beat Loop 是一款面向 Hip-Hop 制作的桌面 MIDI 灵感工具。选择风格、调式、BPM 和小节数，生成可以试听、下载并直接拖入 DAW 的 Beat 灵感。

它是本地桌面应用：不需要注册账号，也不依赖在线网页版。模型连接、API Key、创作素材和生成历史都由用户在自己的设备上管理。

### 数据存储与隐私

- 桌面版使用 SQLite，数据库位于当前用户的 Electron `userData` 目录；不会连接 MySQL，也不会共享给其他设备。
- 首次安装时模型列表为空，不内置 API Key、账号、生成历史或开发机配置。用户填写的 API Key 只保存在自己的本机数据库中。
- 生成历史保存在当前应用的本地存储中；上传的 MIDI、鼓组和 One-shot 素材保存在当前用户数据目录，不写入安装目录。
- 仓库中的公开初始数据包含风格知识、参考 MIDI、鼓 MIDI Key、One-shot 和 Prompt，不包含个人生成记录或凭据。

## 下载

前往 [GitHub Releases](https://github.com/yooface/beatloop/releases/latest) 下载最新版本。

| 平台 | 文件 | 说明 |
| --- | --- | --- |
| Windows 10/11 | `Beat-Loop-Setup-0.1.3.exe` | 安装版，支持自定义安装目录 |

macOS 版本正在准备中，本次 Release 暂不提供 macOS 下载。后续完成签名与公证后再单独发布。

## 核心功能

- **Beat 灵感**：按风格、子风格、调式、BPM、小节数和创作意图生成多组 MIDI 灵感。
- **完整 Beat**：根据当前选择生成更完整的编曲草图，并在 MIDI 总览中查看各轨道。
- **试听与导出**：在钢琴窗中查看 MIDI，试听轨道，下载文件，或直接将钢琴窗中的内容拖进 Ableton Live、FL Studio、Logic Pro、Cubase 等 DAW。
- **本地素材库**：维护风格、MIDI DSL / 参考 MIDI、风格对应的鼓 MIDI Key、One-shot 音色和生成提示词。素材只在当前设备使用。
- **生成历史**：在本机查看之前生成的 Beat 灵感和完整 Beat，按需重新下载 MIDI。
- **主题与布局**：支持明暗主题，适配不同窗口尺寸。

## 模型接入

打开应用中的“模型设置”，选择一种接入方式即可：

### 本地 Agent

应用启动时会检测本机可用的命令。如果已经安装并登录，以下工具会直接出现在模型选择列表中：

- Codex CLI
- Claude Code
- OpenCode

未安装的工具不会显示在列表中。更多本地 Agent 仍在适配。

### API Key

也可以选择模型供应商并填写 API Key。应用支持常见的 OpenAI、Anthropic，以及 DeepSeek、通义、Ollama 等 OpenAI-compatible 接口；部分供应商支持在填写 Key 后直接获取可用模型列表。

API Key 只保存在本机配置中。请使用权限受限的项目 Key，不要把真实 Key 写入代码、截图或提交记录。

## 基本使用

1. 打开 Beat Loop，选择一个风格或子风格。
2. 设置调式、BPM、小节数，以及想要的情绪、密度和乐器方向。
3. 在右侧选择可用的本地 Agent 或 API 模型，点击生成。
4. 在结果区试听不同轨道，展开 MIDI 总览查看音符和结构。
5. 点击下载保存 MIDI，或把钢琴窗中的内容拖进 DAW 继续制作。
6. 需要调整本地知识库时，从左侧进入本地素材库；之前的结果可在生成历史中找到。

## 界面预览

### Beat 灵感

选择风格、调式、BPM 和小节数，生成多组可试听的 Beat 灵感。

![Beat Loop Beat 灵感工作区](website/public/assets/home-beat-inspiration-light.png)

### 完整 Beat 与 MIDI 总览

完整 Beat 工作区展示编曲草图和各个 MIDI 轨道。

![Beat Loop 完整 Beat 工作区](website/public/assets/full-beat-dark.png)

### 本地素材库

风格、参考 MIDI、鼓 MIDI Key、One-shot 和提示词都可以在本地素材库中维护。

![Beat Loop 本地素材库](website/public/assets/local-library-light.png)

![Beat Loop 风格选择](website/public/assets/style-modal-light.png)

### 生成历史

生成结果保存在当前设备，方便回看和再次下载。

![Beat Loop 生成历史](website/public/assets/generation-history-light.png)

## 从源码运行

最终用户直接使用 Releases 中的安装包即可，不需要安装 Node.js、数据库或额外服务。

如果要参与开发：

```bash
git clone https://github.com/yooface/beatloop.git
cd beatloop
npm install

# 开发模式：启动本地 API、前端和 Electron 窗口
npm run desktop:dev
```

Windows 安装包构建：

```bash
npm run desktop:package
```

macOS 安装包需要在 macOS 上使用 Electron Builder 构建。构建产物请放在本地 `release-latest/` 目录，不要提交到 Git。

## 项目结构

```text
beatloop/
├── client/       # 桌面应用前端与 MIDI 工作区
├── admin/        # 本地素材库页面
├── server/       # 本地 API、模型接入与 MIDI 编译
├── desktop/      # Electron 窗口、启动动画与安装器配置
├── website/      # Beat Loop 官网静态页面
└── package.json
```

## 安全与贡献

- 不要提交 `.env`、API Key、数据库导出、用户数据或未获授权的音频素材。
- 本地 Agent 使用各自 CLI 的登录状态；Beat Loop 不会读取或保存它们的 API Key。
- 提交前请确认安装包、`release-latest/` 和其他构建产物没有进入 Git 暂存区。
- 欢迎提交 Issue 或 Pull Request，反馈模型接入、MIDI 编译和桌面端体验问题。

## 许可证

仓库当前尚未附带许可证文件。若要进行公开分发、修改或再发布，请先与项目维护者确认许可证安排。
