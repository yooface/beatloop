# Beat Loop 官网视觉验收

## 视觉真值

- 主要设计稿：`C:\Users\Administrator\.codex\generated_images\019fb378-af92-7d90-b80c-8462dec9600a\exec-5f06215c-9459-49a0-bf1e-8d0c818c3a16.png`
- 设计稿像素：1536 × 1024
- 辅助产品素材：`website/public/assets/home-beat-inspiration-light.png`、`website/public/assets/full-beat-dark.png`、`website/public/assets/local-library-light.png`、`website/public/assets/local-library-dark.png`
- 参考站点：`https://www.ccswitch.io/zh/`（用于开源工具官网的信息节奏与留白，不直接复制其内容）

## 实现证据

- 浅色首屏：`website/qa/home-light-1440x1024-final.png`
- 暗色首屏：`website/qa/home-dark-1440x1024-final-2.png`
- 暗色截图放大层：`website/qa/lightbox-dark.png`
- 浏览器视口：1440 × 1024 CSS px，devicePixelRatio 1
- 页面实际交互检查时也在默认视口 2552 × 1308 CSS px 下复核了一次

## 状态与交互

- 浅色主题默认状态
- 暗色主题切换状态
- 截图区域默认选中“本地素材库”
- 已验证切换到“Beat 灵感”后主截图与说明同步更新
- 已验证截图放大层可打开，Esc / 关闭按钮可退出
- 已验证导航锚点、GitHub 仓库和 GitHub Releases 链接存在且指向正确地址

## 对比结果

### 信息架构

首屏沿用选定方向的左右分栏：左侧以一句核心承诺、桌面版下载和 GitHub 入口为主，右侧以真实桌面端截图建立产品可信度；下方依次展示 Beat 灵感流程、本地素材库和真实界面画廊。没有加入终端、npm、虚构的 API 配置流程或不存在的 MIDI 功能。

### 字体与排版

使用项目现有的 Syne 字体作为品牌和大标题，中文正文使用系统中文字体；首屏标题在 1440 × 1024 下稳定为三行，按钮、导航和说明文字未出现截断。

### 间距与布局

桌面端使用宽屏内容容器、细分隔线和大留白；截图卡片有轻微叠放关系但没有遮挡主要内容。移动断点切换为单列，截图和步骤均可纵向阅读。

### 颜色与主题

浅色使用白色 / 绿色，暗色使用黑色 / 绿色；主题切换会同步更新页面背景、文字、边框、按钮和截图选择状态，并通过 localStorage 保留选择。

### 图片与素材

Logo 直接复用项目现有 `logo.png`；官网中的首页、完整 Beat、本地素材库和风格管理截图均使用用户提供的真实截图，没有用 CSS 图形或占位图替代。

### 文案与产品准确性

文案主打 Beat 灵感：描述风格、设置 BPM / 调式、生成多组 MIDI、试听并拖进 DAW；完整 Beat 作为后续能力展示。本地素材库明确包含风格、MIDI DSL、鼓的 MIDI Key、One-shot 音色库和提示词管理。

## 对比历史

1. 初次实现：首屏标题在目标视口下多换行一行。
2. 修复：扩大首屏左栏、将标题最大字号调整为 64px，标题稳定为“把一句灵感 / 变成可以直接 / 拖进 DAW 的 Beat”三行。
3. 复核：浅色和暗色首屏、截图切换、截图放大层均通过；无 P0 / P1 / P2 级问题。

## Implementation Checklist

- [x] 浅色 / 暗色主题
- [x] GitHub Releases 下载入口
- [x] GitHub 仓库入口
- [x] Beat 灵感 / 完整 Beat / 本地素材库真实截图
- [x] 截图切换与放大查看
- [x] 响应式移动布局
- [x] `npm run build`
- [x] `npm run test:sites`

## Follow-up Polish

- [P3] 后续可补一张真实的浅色“完整 Beat”截图，让浅色主题的三张素材也全部来自对应主题。
- [P3] 接入 GitHub Release API 后，可以在下载按钮旁显示最新版本号。

final result: passed
