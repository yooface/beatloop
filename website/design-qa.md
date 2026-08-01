# Beat Loop 官网视觉验收

## 视觉真值

- 选中设计稿：`C:\Users\Administrator\.codex\generated_images\019fb378-af92-7d90-b80c-8462dec9600a\exec-36c43042-33d9-4f75-bf1e-593a219fb4da.png`
- 设计稿方向：文档式产品页，居中首屏、单张主界面、三行工作流、底部产品截图
- 真实产品素材：Beat 灵感、完整 Beat、本地素材库、风格选择、参考 MIDI、鼓组编排、One-shot 音色库和生成历史截图
- 参考站点：`https://www.yuque.com/` 和 `https://www.ccswitch.io/zh/`，仅用于观察留白、节奏和信息层级

## 实现证据

- 浅色全页：`website/qa/home-light-final.png`
- 暗色全页：`website/qa/home-dark.png`
- 浏览器视口：1440 × 900 CSS px，devicePixelRatio 1
- 移动端视口：390 × 844 CSS px

## 状态与交互

- 默认浅色主题，可切换暗色主题并通过 localStorage 保留选择
- Header 右侧提供中 / EN 切换，页面主要文案和截图放大层文案同步切换，并通过 localStorage 保留选择
- 主题切换同步更新页面色彩和对应的真实产品截图
- 产品截图支持点击放大、Esc 关闭和关闭按钮退出
- 导航锚点、GitHub 仓库和 GitHub Releases 链接均已验证
- 移动端无横向溢出，主内容保持单列阅读
- 图标使用 Iconify web component，并在构建产物中内置所需图标数据，不依赖图标接口运行

## 对比结果

### 信息架构

首屏直接说明真实工作流：选择风格、调整 BPM / 调式 / 小节数、生成多组 MIDI 灵感、试听后下载或拖进 DAW；下方展示本地 Agent / API Key 接入、本地素材库多类内容、生成历史、风格选择和完整 Beat。没有加入终端、npm 安装命令或截图中不存在的 MIDI 功能。

### 字体与排版

品牌和大标题使用项目现有的 Syne 字体，中文正文使用系统中文字体。页面采用宽屏容器、细分隔线和文档式三行步骤，桌面与移动断点均无截断。

### 颜色与主题

浅色使用白色 / 绿色，暗色使用黑色 / 绿色；主题切换会同步更新背景、文字、边框、按钮和图片素材。

### 图片与素材

Logo 和全部产品界面直接复用项目已有真实图片，没有用 AI 重绘、CSS 绘图或占位图替代。

### SEO 与交付

- `index.html` 为语义化静态 HTML，正文可直接被搜索引擎抓取
- 已加入 title、description、canonical、Open Graph 和 `SoftwareApplication` JSON-LD
- 已移除 React 入口和 React 依赖，保留 Vite 静态构建

## 验证命令

- [x] `npm run build`
- [x] `npm run test:sites`
- [x] 浏览器首屏与暗色主题检查
- [x] 截图放大层检查
- [x] 移动端横向溢出检查
- [x] 本地 Agent 图标和 API Key 接入说明检查
- [x] 本地素材库多图展示和生成历史入口检查

final result: passed
