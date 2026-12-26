# 终末地一图流网站

基于 Nuxt 4.x 开发的《明日方舟：终末地》一图流网站

## 🚀 快速开始

### 克隆项目

```bash
git clone --depth 1 --branch dev https://github.com/Arknights-yituliu/ef-frontend-v1.git
```

### 安装依赖

```bash
cd ef-frontend-v1
yarn install
```

### 开发环境

启动开发服务器，访问地址：`http://localhost:3000`

```bash
yarn dev
```

### 生产构建

构建生产版本（SSG）：

```bash
yarn generate
```

预览生产构建：

```bash
yarn preview
```

### 版本抽卡资源日志的访问密码

`/tools/gacha-resource-log` 仅通过直链访问。页面在浏览器本地比对密码的 SHA-256 哈希。
解锁后，浏览器在 localStorage 中保存与当前密码关联的解锁标记。刷新或重新打开页面时无需再次输入密码。
点击「锁定」会清除标记并同步锁定其他标签页。更换密码后，旧标记失效。
修改密码时，更新 `app/pages/tools/gacha-resource-log.vue` 中的 `passwordHash`（小写十六进制）。
前端校验可以被绕过，奖励数据仍然公开。

## 📚 项目文档

### 开发指南

- [格式化规范](./content/introduction/format-specification-zh.md) - 了解项目的代码格式化规范
- [项目结构说明](./content/introduction/project-structure-zh.md) - 了解项目的技术栈和目录结构
- [路由设置指南](./content/introduction/route-setting-zh.md) - 学习如何配置和管理路由
- [文档编写指南](./content/introduction/docs-setting-zh.md) - 学习如何为项目编写新的文档
- [常见问题解答](./content/introduction/common-questions-zh.md) - 解决开发过程中的常见问题

### AI 开发建议
项目默认以 AGENTS.md 文件作为 AI 开发的主要上下文文件。推荐使用 Claude Code 或 OpenCode 以获得最佳开发体验。若使用其他 AI 编程工具，为避免上下文文件过于杂乱，可将其配置文件添加到 .gitignore 中。
- [OpenCode 兼容性](https://opencode.ai/docs/zh-cn/rules/#claude-code-%E5%85%BC%E5%AE%B9%E6%80%A7) - 了解 OpenCode 兼容 Claude Code 的规则
- [CC Switch](https://github.com/farion1231/cc-switch) - 便捷切换 Claude Code / OpenCode 对接的AI服务供应商的工具
- [Anthropic Skills](https://github.com/anthropics/skills) - Anthropic 官方提供的 Agent Skills
- [OMO Multi Agent Suite](https://github.com/alvinunreal/oh-my-opencode-slim) - 轻量级的 OpenCode 多智能体工作流编排套件

### 相关资源

- [Nuxt 4.x 官方文档](https://nuxt.com/docs/4.x/getting-started/introduction)
- [Vue 3 官方文档](https://vuejs.org/)
- [Nuxt Content 文档](https://content.nuxt.com)
