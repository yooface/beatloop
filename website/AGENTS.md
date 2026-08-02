# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## 已确认的官网方向

- 官网使用中文，参考 CC Switch 的开源工具官网节奏，但不复制其内容。
- 品牌延续桌面端：Syne、Beat Loop 手指 Logo、浅色白 / 绿色、暗色黑 / 绿色。
- 首屏主线是 Beat 灵感：描述风格 → 生成多组 MIDI → 拖进 DAW；完整 Beat 和本地素材库作为真实能力展示。
- 官网只展示桌面版下载与 GitHub Release，不出现终端、npm 安装命令或虚构的 MIDI 控件。
- 产品截图优先使用用户提供的真实桌面端截图。
- 官网已确定采用第 2 张“文档式产品页”方向：居中首屏、三行工作流、底部真实产品截图。
- 官网实现为语义化静态 HTML + 原生 JavaScript，避免 React 运行时影响 SEO 抓取。
- 官网文案只描述真实工作流：选择风格、调整 BPM / 调式 / 小节数、生成多组 MIDI、试听 / 下载 / 拖入 DAW。
- 下载区展示当前正式 Release，并明确区分 Windows、Apple Silicon Mac 与 Intel Mac 安装包。
