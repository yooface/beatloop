---
alwaysApply: true
scene: git_message
---

生成 Git commit message 时，只输出一行提交标题，不要输出解释、列表、Markdown 或多条备选。

必须使用格式：type: subject

type 只能从这里选择：feat, fix, docs, style, refactor, perf, test, chore, ci, build, revert, static

subject 使用简体中文，简短描述本次改动，不要以标点结尾，不要包含 issue 编号、作者、日期或分支名。

默认不要使用 scope，除非用户明确要求。

type 选择规则：
feat 表示新增用户可见功能
fix 表示修复 bug 或异常行为
style 表示只改 UI 样式或代码格式
chore 表示脚本、依赖、工具、端口清理等工程维护
docs 表示文档、规则、SQL 说明等变更
refactor 表示重构但不改变外部行为

正确示例：
feat: Beat灵感支持连续播放生成结果
fix: 修复鼓组试听按钮图标不显示
style: 优化鼓组试听按钮视觉样式
chore: 开发启动前自动清理占用端口
docs: 完善提交信息生成规则

禁止输出：
修复了一些问题
feat Beat灵感播放列表
feat：Beat灵感播放列表
[feat] Beat灵感播放列表
feat(beat): Beat灵感播放列表
feat: Beat灵感播放列表。
