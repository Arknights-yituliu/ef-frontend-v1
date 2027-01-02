---
title: 项目结构说明
description: 了解项目的技术栈、目录结构以及各个文件和目录的作用
---

# 项目结构说明

本文档将帮助你全面了解项目的技术栈、目录结构以及各个文件和目录的作用。

## 项目主要技术栈

本项目基于以下核心技术构建：

- **Nuxt 4.x** - 基于 Vue.js 的全栈框架
- **Vue 3.x** - 渐进式 JavaScript 框架
- **Vuetify 3.x** - Vue 的 Material Design 组件库
- **TypeScript** - JavaScript 的超集，提供类型系统

---

## 开发所需掌握的技术

在开始开发之前，建议你至少了解以下技术：

### 1. Nuxt

**概念：** Nuxt 是一个基于 Vue.js 的全栈框架，提供了服务端渲染（SSR）、静态站点生成（SSG）、路由、状态管理、模块系统等功能。它遵循"约定优于配置"的理念，自动处理了许多常见的配置任务。

**官方文档：**

- [Nuxt 官方文档（中文）](https://nuxt.com.cn/)
- [Nuxt 官方文档（英文）](https://nuxt.com/docs)

### 2. Vue

**概念：** Vue 是一个渐进式 JavaScript 框架，用于构建用户界面。它采用组件化开发模式，提供了响应式数据绑定、指令系统、组件系统等核心功能。

**官方文档：**

- [Vue 官方文档（中文）](https://cn.vuejs.org/)
- [Vue 官方文档（英文）](https://vuejs.org/)

### 3. Vuetify

**概念：** Vuetify 是基于 Vue 的 Material Design 组件库，提供了大量预构建的 UI 组件，遵循 Google Material Design 设计规范。

**官方文档：**

- [Vuetify 官方文档（中文）](https://vuetifyjs.com/zh-Hans/)
- [Vuetify 官方文档（英文）](https://vuetifyjs.com/en/)

### 4. TypeScript

**概念：** TypeScript 是 JavaScript 的超集，添加了静态类型系统。它可以在开发阶段发现错误，提供更好的 IDE 支持，使代码更易于维护和重构。

**官方文档：**

- [TypeScript 中文网](https://ts.nodejs.cn/)
- [TypeScript 官方文档（英文）](https://www.typescriptlang.org/)

---

## 项目目录结构

### 整体结构

```
ef-frontend-v1/
├── app/                          # Nuxt 应用目录
│   ├── app.vue                   # 应用根组件
│   ├── app.config.ts             # 应用配置文件，相当于项目配置共享中心
│   ├── error.vue                 # 错误页面
│   ├── assets/                   # 静态资源目录
│   │   └── css/                  # CSS 样式文件（原子样式、通用样式、主题变量）
│   ├── components/               # 组件目录
│   │   ├── container/            # 容器组件
│   │   ├── docs/                 # 文档相关组件
│   │   ├── gacha-calculator/     # 抽卡计算器组件
│   │   ├── home/                 # 首页组件
│   │   │   ├── HomeBookmarkCard.vue   # 首页自定义收藏卡片
│   │   │   └── HomeBookmarkDialog.vue # 首页自定义收藏编辑弹窗
│   │   ├── icon/                 # 图标组件
│   │   ├── layout/               # 布局组件
│   │   │   └── UserEntry.vue     # 顶栏用户入口（登录按钮 / 头像菜单）
│   │   ├── skland/               # 森空岛角色数据组件
│   │   │   ├── CardDetail.vue    # 角色档案详情展示
│   │   │   └── CredentialPanel.vue # 凭据获取面板（直接输入 / Token 换取 / 扫码）
│   │   ├── text/                 # 文本相关组件
│   │   ├── tools/                # 工具页面组件
│   │   │   ├── GachaResourceLog.vue # 解锁后展示抽数图表和奖励明细
│   │   │   ├── InternalToolsGate.vue # 内部工具共享密码锁
│   │   │   ├── SklandRewardPoster.vue # 森空岛版本奖励分图预览和导出
│   │   │   ├── VersionRewardEditor.vue # 版本资源作图编辑器
│   │   │   └── VersionRewardPoster.vue # 单个版本的资源汇总图
│   │   └── user-center/          # 用户中心组件
│   │       └── LoginDialog.vue   # 登录 / 注册 / 找回密码弹窗
│   ├── composables/              # 组合式函数目录
│   │   ├── useDocsSearch.ts      # 文档搜索组合式函数
│   │   ├── useHomeCardEditorDrafts.ts # 首页卡片编辑器草稿管理
│   │   ├── useHomeBookmarks.ts   # 首页自定义收藏管理
│   │   ├── usePageSeo.ts         # 页面 SEO 组合式函数
│   │   ├── useSkland.ts          # 森空岛凭据获取与角色数据接口封装
│   │   ├── useTheme.ts           # 主题管理组合式函数
│   │   └── useUserCenter.ts      # UserCenter 会话与账号接口封装
│   ├── layouts/                  # 布局目录
│   │   ├── default.vue           # 默认布局
│   │   └── docs.vue              # 文档布局
│   ├── middleware/               # 路由中间件目录
│   │   └── docs-path-normalize.global.ts # 文档路径规范化全局中间件
│   ├── pages/                    # 页面目录
│   │   ├── index.vue             # 首页
│   │   ├── lb.vue                # 内部工具导航
│   │   ├── playground.vue        # 礼包卡片对比
│   │   ├── aic/                  # AIC 页面
│   │   ├── blueprint/            # 蓝图页面
│   │   │   ├── resource-library.vue # 隐藏的蓝图资源库测试页面
│   │   │   └── zirunwang.vue     # 个人蓝图站页面
│   │   ├── introduction/         # 介绍文档页面
│   │   ├── material-profit/      # 材料收益页面
│   │   ├── operations/           # 行动文档页面
│   │   ├── others/               # 其他页面（含隐藏的首页卡片编辑器）
│   │   ├── resources/            # 资源页面
│   │   ├── tools/                # 工具页面
│   │   │   ├── gacha-income.vue # 终末地抽卡资源流水与云端同步
│   │   │   ├── gacha-resource-log.vue # 版本抽卡资源日志密码入口
│   │   │   ├── skland-endfield.vue # 森空岛终末地角色数据页面
│   │   │   └── version-reward-diy.vue # 单版本资源作图
│   │   └── user/                 # 用户相关页面
│   │       └── center.vue        # 个人中心（隐藏路由 /user/center）
│   └── plugins/                  # 插件目录
│       ├── client-errors.client.ts # 页面资源重试与可选的前端异常上报
│       └── vuetify.ts            # Vuetify 插件配置
├── content/                      # 文档内容目录，按分类存放中英文后缀 .md 文件
│   ├── introduction/             # 开发指南文档
│   │   ├── pack-value-update-zh.md # 礼包性价比更新指南（中文）
│   │   └── pack-value-update-en.md # 礼包性价比更新指南（英文）
│   └── operations/               # 操作指南文档
├── public/                       # 公共静态资源目录
│   ├── blueprints/               # 蓝图 JSON 静态资源
│   │   └── quality-bud-needle-6-min.json
│   ├── favicon.ico               # 网站图标
│   ├── images/                   # 公共图片目录
│   ├── svg/                      # 公共 SVG 文件
│   ├── sitemap.xml               # 网站地图文件
│   ├── site.webmanifest          # PWA 清单文件
│   └── _robots.txt               # Robots.txt 文件
├── i18n/                         # 国际化文件目录（由 @nuxtjs/i18n 识别）
│   └── locales/
│       ├── zh-CN.json            # 中文（简体）翻译文件
│       └── en-US.json            # 英文（美国）翻译文件
├── custom/                       # 自定义文件，用于存放不被 Nuxt 自动识别的配置
│   ├── config/                   # 自定义配置
│   │   └── base-url.ts           # BackEndV3 访问上报与 UserCenter 配置
│   ├── core/                     # 游戏核心数据文件
│   │   ├── gacha/                # 抽卡数据子目录
│   │   │   └── data/             # 攒抽计算器奖励数据
│   │   │       ├── permanent_gypsosia_table.json       # 白垩洲地图和地区建设奖励
│   │   │       ├── permanent_gypsosia_task_table.json  # 白垩洲任务奖励
│   │   │       ├── permanent_valley_IV_table.json      # 四号谷地地图和地区建设奖励
│   │   │       ├── permanent_valley_IV_task_table.json # 四号谷地任务奖励
│   │   │       ├── permanent_wuling_table.json         # 武陵地图和地区建设奖励
│   │   │       └── permanent_wuling_task_table.json    # 武陵任务奖励
│   │   ├── items.ts              # 物品数据
│   │   ├── itemValue.ts          # 物品价值数据
│   │   ├── gachaItem.ts          # 抽卡物品数据
│   │   ├── gacha-luck.ts         # 限定寻访样本和理论运气分布
│   │   ├── gacha-pool-info.ts    # UP 匹配和新池查询
│   │   ├── gacha-tags.ts         # 抽卡标签判定
│   │   ├── gachaPools.json       # 抽卡分析 UP 数据，由 yarn makedata 生成
│   │   ├── homeCards.ts          # 首页卡片配置
│   │   ├── packs.ts              # 礼包数据
│   │   ├── shops.ts              # 商店数据（读取 shops.json 并做类型转换）
│   │   ├── shops.json            # 商店数据（由 scripts/tasks/makeShops.ts 生成）
│   │   ├── gifts.ts              # 礼物数据
│   │   ├── trialOfSwordmancy.ts  # 选剑演武数据
│   │   └── weaponEssence.ts      # 武器与基质数据
│   ├── info/                     # 项目信息文件
│   │   ├── contributors.json     # 贡献者信息
│   │   └── friendLinks.json      # 友链信息
│   ├── blueprint/                # 蓝图资源库数据
│   │   └── collections.ts        # 合集与蓝图条目配置
│   └── route/                    # 自定义路由与文档导航配置目录
│       ├── docNavigation.json    # 文档导航配置
│       └── routes.json           # 侧边栏菜单路由配置
├── shared/                       # 共享工具目录
│   ├── types/                    # TypeScript 类型定义（Nuxt 自动识别）
│   │   ├── common.ts             # 通用类型（如多语言文本 LocalizedText）
│   │   ├── gacha-calculator.ts   # 抽卡计算器类型
│   │   ├── gachaItem.ts          # 抽卡物品类型
│   │   ├── homeCardEditor.ts     # 首页卡片编辑器草稿类型
│   │   ├── homeBookmark.ts       # 首页自定义收藏类型
│   │   ├── itemValue.ts          # 物品价值类型
│   │   ├── shop.ts               # 商店类型
│   │   ├── pack.ts               # 礼包类型
│   │   ├── skland.ts             # 森空岛接口类型
│   │   └── userCenter.ts         # UserCenter 接口类型
│   └── utils/                    # 工具函数（Nuxt 自动识别）
│       ├── gameData/             # 游戏数据工具
│       │   ├── gacha.ts          # 卡池分类和 UP 数据提取
│       │   ├── item.ts           # 物品数据工具
│       │   ├── manifest.ts       # 解包数据版本清单解析
│       │   └── pack.ts           # 礼包数据工具
│       ├── autoFontSizing.ts     # 按容器宽度自适应字号
│       ├── browserStorage.ts     # 浏览器存储访问与失败提示
│       ├── errorReport.ts        # 错误分类与诊断信息脱敏
│       ├── essenceStorage.ts     # 基质规划器存储键与独立重置
│       ├── combinatoricUtil.ts   # 组合数学工具函数
│       ├── dateUtil.ts           # 日期工具函数
│       ├── gacha-calculator.ts   # 攒抽计算公共逻辑
│       ├── i18nUtil.ts           # 多语言文本工具
│       ├── numberUtil.ts         # 数字工具函数
│       ├── sklandSign.ts         # 森空岛 zonai 接口签名工具
│       ├── trialOfSwordmancy.ts  # 选剑演武核心逻辑
│       ├── trialOfSwordmancyDeck.ts # 选剑演武牌库持久化
│       └── trialOfSwordmancyPageState.ts # 选剑演武页面状态
├── scripts/                      # 数据处理脚本
│   ├── fetchGameData.ts          # 按 manifest 最新版本下载解包数据到本地缓存
│   ├── gameData.ts               # 游戏数据入口
│   ├── makeAllData.ts            # 全量数据生成脚本
│   ├── derived/                  # 由解包表派生的集合/索引
│   ├── models/                   # 数据模型定义
│   │   ├── gachaCharPoolTable.ts # 角色池表类型
│   │   ├── gachaWeaponPoolTable.ts # 武器池表类型
│   ├── tasks/                    # 数据处理任务
│   │   ├── makeGachaPools.ts     # 生成抽卡分析 UP 数据
│   ├── utils/                    # 公共工具函数（多语言、JSON 读取等）
│   └── tsconfig.json             # 脚本 TypeScript 配置
├── tests/                        # 回归测试
│   ├── client-recovery.test.ts    # 基质存档迁移及错误报告用例
│   ├── gacha-luck.test.ts         # 限定寻访概率与分位用例
│   └── gacha-tags.test.ts         # 抽卡标签判定用例
├── .github/                      # GitHub 配置
│   ├── copilot-instructions.md   # Copilot 开发指引
│   └── workflows/                # CI/CD 工作流
├── .gitignore                    # Git 忽略文件配置
├── .gitattributes                # Git 行尾符配置（文本文件统一为 LF）
├── .editorconfig                 # 编辑器配置文件
├── .prettierrc.json              # Prettier 代码格式化配置
├── .prettierignore               # Prettier 忽略文件配置
├── eslint.config.mjs             # ESLint 代码检查配置
├── content.config.ts             # Nuxt Content 模块配置
├── nuxt.config.ts                # Nuxt 配置文件
├── tsconfig.json                 # TypeScript 配置文件
├── LICENSE                       # 项目许可证文件
└── package.json                  # 项目依赖配置
```

---

## 目录详细说明

### Nuxt 自动识别的目录

这些目录遵循 Nuxt 的约定，**不建议随意更改结构或命名**。

#### `app/` - Nuxt 应用目录

Nuxt 3+ 使用 `app/` 目录作为应用根目录，替代了之前的根目录结构。

- **`app/app.vue`** - 应用根组件，是应用的入口组件
- **`app/app.config.ts`** - 应用配置文件，用于存放项目级别的配置信息，相当于项目配置共享中心。例如：静态路由配置、全局设置等

#### `app/pages/` - 页面目录

Nuxt 会根据 `pages/` 目录下的文件结构自动生成路由。

- 文件命名使用短横线命名法（kebab-case），例如：`item-value-table.vue`
- 目录结构对应路由结构，例如：`pages/material-profit/shop-value.vue` 对应路由 `/material-profit/shop-value`
- `pages/index.vue` 对应根路由 `/`

**示例：**

```
pages/
├── index.vue                    # 路由: /
└── material-profit/
    ├── shop-value.vue           # 路由: /material-profit/shop-value
    └── package-value.vue        # 路由: /material-profit/package-value
```

#### `app/components/` - 组件目录

存放 Vue 组件，Nuxt 会自动导入这些组件，无需手动 import。

- 组件命名使用 PascalCase（大驼峰命名法）
- 支持嵌套目录结构
- 组件建议按功能分类存放，例如：`layout/`、`text/`、`container/` 等

**示例：**

```
components/
├── layout/
│   ├── Sidebar.vue
│   └── Footer.vue
└── text/
    └── ParticleWord.vue
```

#### `app/layouts/` - 布局目录

存放布局组件，用于定义页面的整体布局结构。

- `default.vue` - 默认布局
- 可以在页面中通过 `definePageMeta({ layout: 'docs' })` 指定使用的布局。

#### `app/composables/` - 组合式函数目录

存放 Vue 3 Composition API 的组合式函数（Composables），Nuxt 会自动导入这些函数。

- 文件名以 `use` 开头，例如：`useTheme.ts`
- 函数内部可以使用 Nuxt 的自动导入功能

**示例：**

```typescript
// composables/useTheme.ts
export const useTheme = () => {
  // 主题相关逻辑
};
```

#### `app/plugins/` - 插件目录

页面访问通过 BackEndV3 的 `POST /access-log` 上报。异常上报默认关闭。构建时可将 `VITE_ERROR_REPORT_URL` 设为独立的错误接收端，接收 JSON POST 请求，字段为路由模板、错误分类与类型、可用的脚本位置、浏览器、系统和时间。请勿将此变量指向访问上报接口。

存放 Nuxt 插件，用于在应用启动时执行代码。

- 插件会在 Vue 应用创建之前执行
- 可以用于注册全局组件、添加 Vue 指令、配置第三方库等
- 文件名会自动注册为插件

**示例：**

```typescript
// plugins/vuetify.ts
import { createVuetify } from 'vuetify';

export default defineNuxtPlugin((nuxtApp) => {
  // Vuetify 配置
});
```

#### `app/middleware/` - 中间件目录

存放在页面导航前执行的路由中间件。

- 支持按需路由中间件（例如 `auth.ts`）和全局中间件（例如 `docs-portal.global.ts`）
- 常见用途包括权限校验、跳转控制和埋点分析等

#### `app/assets/` - 静态资源目录

存放需要处理的静态资源文件，如 CSS、图片、字体等。

- CSS 文件需要在 `nuxt.config.ts` 中引入，或在组件中通过 `~/assets/` 导入
- 资源会被 Vite 处理，支持优化和压缩

**示例：**

```
assets/
└── css/
    └── global.css              # 全局样式文件
```

#### `public/` - 公共静态资源目录

存放不需要处理的静态文件，这些文件会直接复制到输出目录。

- 可以通过 `/` 路径直接访问，例如：`/favicon.ico`
- `blueprints/` 存放可由外部蓝图渲染器读取的 JSON 文件

---

### 模块自动识别的目录

#### `content/` - 内容目录（@nuxt/content 模块）

存放 Markdown 内容文件，`@nuxt/content` 模块会自动识别和处理。

- 采用共享分类目录，通过 `-zh`、`-en` 等后缀区分语言版本
- 文件路径对应路由路径
- 支持 Markdown 语法和 Front Matter

**示例：**

```
content/
└── introduction/
    ├── common-questions-zh.md
    ├── common-questions-en.md
    ├── route-setting-zh.md
    ├── route-setting-en.md
    ├── project-structure-zh.md
    ├── project-structure-en.md
    └── ...
```

#### `i18n/locales/` - 国际化文件目录（@nuxtjs/i18n 模块）

存放国际化翻译文件，`@nuxtjs/i18n` 模块会自动识别。

- 文件命名对应语言代码，例如：`zh-CN.json`、`en-US.json`
- 在 `nuxt.config.ts` 中配置语言和文件路径
- 可以通过 `$t()` 函数在组件中使用翻译

**示例：**

```
i18n/
└── locales/
    ├── zh-CN.json
    └── en-US.json
```

---

### 自定义目录

这些目录是项目自定义的，**可以根据需要修改**。

#### `custom/` - 自定义文件目录

用于存放不被 Nuxt 自动识别的自定义文件。

- **`custom/core/`** - 游戏核心数据文件目录
  - 存放游戏相关的数据文件，如物品信息、物品价值、商店数据、抽卡物品、礼包信息等
  - 文件：`gachaItem.ts`、`itemInfo.ts`、`itemValue.ts`、`packs.ts`、`manualPacks.json`、`shops.ts`

- **`custom/info/`** - 项目信息文件目录
  - 存放项目相关信息文件
  - 文件：`contributors.json` - 包含贡献者信息，包括头像、链接、职位和标签

- **`custom/blueprint/`** - 蓝图资源库数据目录
  - 存放蓝图合集、条目元信息和渲染器配置
  - 文件：`collections.ts` - 每个蓝图条目对应一个 JSON 地址

- **`custom/route/routes.json`** - 自定义路由配置文件
  - 用于配置侧边栏菜单的路由信息
  - 支持一级和二级路由嵌套
  - 在 `app/app.config.ts` 中引用

- **`custom/route/docNavigation.json`** - 文档导航配置文件
  - 用于配置文档系统的左侧导航菜单
  - 定义文档分类和文档列表
  - 支持国际化翻译键

#### `shared/` - 共享工具目录

存放可在多个地方共享使用的工具函数、工具类和 TypeScript 类型定义。

- **`shared/types/`** - TypeScript 类型定义目录
  - 存放 TypeScript 类型定义和接口
  - 该目录会被 Nuxt 自动识别
  - 文件：`common.ts`、`gacha-calculator.ts`、`gachaItem.ts`、`homeCardEditor.ts`、`homeBookmark.ts`、`itemValue.ts`、`shop.ts`、`pack.ts`

- **`shared/utils/`** - 工具函数目录
  - 存放常用操作的工具函数
  - 该目录会被 Nuxt 自动识别，可在无需手动导入的情况下在 pages 和 components 目录下直接使用
  - 文件：`autoFontSizing.ts`、`combinatoricUtil.ts`、`dateUtil.ts`、`gacha-calculator.ts`、`gameData/gacha.ts`、`gameData/item.ts`、`gameData/manifest.ts`、`gameData/pack.ts`、`i18nUtil.ts`、`numberUtil.ts`、`trialOfSwordmancy.ts`、`trialOfSwordmancyDeck.ts`、`trialOfSwordmancyPageState.ts`

---

### 项目根目录文件

#### `AGENTS.md` - AI Agent 开发指南

专为 AI 生成代码时参考的知识文档，包含：

- 新建页面的完整流程和步骤
- 新建文档页面的详细指南
- 国际化更新方法和位置
- 项目重要约定和最佳实践
- 常见问题解答

该文档帮助 AI 快速了解项目结构、开发规范和流程，确保生成的代码符合项目约定。

#### `LICENSE` - 项目许可证文件

包含项目的许可证信息。

#### 配置文件

- **`.gitattributes`** - Git 行尾符配置
  - 统一文本文件的换行符为 LF，避免 Windows 的 `core.autocrlf` 与 Prettier 的 `endOfLine: lf` 冲突而误报文件被修改

- **`.editorconfig`** - 编辑器配置文件
  - 定义不同编辑器的编码风格设置（缩进、字符集等）

- **`.prettierrc.json`** - Prettier 代码格式化配置
  - 配置项目的代码格式化规则

- **`.prettierignore`** - Prettier 忽略文件配置
  - 保持外部蓝图 JSON 文件的原始内容和压缩格式

- **`eslint.config.mjs`** - ESLint 代码检查配置
  - 配置 ESLint 规则，用于代码质量和风格检查
  - 使用 `withNuxt` 扩展 Nuxt 的默认 ESLint 配置

- **`content.config.ts`** - Nuxt Content 模块配置
  - 配置 `@nuxt/content` 模块，定义内容集合和来源

- **`nuxt.config.ts`** - Nuxt 配置文件
  - Nuxt 框架的主配置文件，包括模块、构建设置等

- **`tsconfig.json`** - TypeScript 配置文件
  - 配置 TypeScript 编译器选项和项目设置

- **`package.json`** - 项目依赖配置
  - 定义项目依赖、脚本和元数据

---

## 目录权限说明

### ⚠️ 不建议更改的目录

以下目录遵循框架约定，**不建议随意更改结构或命名**，否则可能导致功能异常：

1. **`app/`** - Nuxt 应用目录
   - 包括其下的所有子目录：`pages/`、`components/`、`layouts/`、`composables/`、`plugins/`、`middleware/`、`assets/`

2. **`public/`** - 公共静态资源目录

3. **`content/`** - 内容目录（被 @nuxt/content 库自动识别）

4. **`i18n/`** - 国际化文件目录（被 @nuxtjs/i18n 库自动识别）

5. **配置文件** - `nuxt.config.ts`、`tsconfig.json`、`package.json` 等

> 💡 **注意：** 虽然这些目录的结构不建议更改，但可以在其中添加、删除或修改文件内容。

### ✅ 可以更改的目录

以下目录是项目自定义的，**可以根据项目需要自由调整**：

1. **`custom/`** - 自定义文件目录
   - 可以添加新的子目录和文件
   - 可以调整目录结构
   - 建议自定义的文件统一存放在此目录下

2. **`shared/`** - 共享工具目录
   - 可以根据需要添加新的工具模块
   - 可以调整目录结构
   - 需要注意，在shared目录下，只有utils和types目录是会被自动识别的，其它自定义的目录仍需要手动导入才能在其它组件中使用

### 📝 建议

- **自定义文件统一存放在 `custom/` 目录下**，便于管理和维护
