module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [2, 'always', [
      'feat',     // 新功能
      'fix',      // 修复 bug
      'docs',     // 文档变更
      'style',    // 代码格式（不影响功能）
      'refactor', // 重构
      'perf',     // 性能优化
      'test',     // 测试
      'chore',    // 构建/工具变更
      'ci',       // CI 配置
      'build',    // 构建系统
      'revert',   // 回滚
      'static',   // 静态资源变更 
    ]],
    'subject-case': [0], // 不限制 subject 大小写（中文提交信息用）
  },
};
