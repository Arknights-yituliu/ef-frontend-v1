---
title: Project Structure
description: Learn about the technical stack, directory structure, and file organization of the project
---

# Project Structure

This document will help you fully understand the project's technology stack, directory structure, and the role of each file and directory.

## Main Technology Stack

This project is built on the following core technologies:

- **Nuxt 4.x** - Full-stack framework based on Vue.js
- **Vue 3.x** - Progressive JavaScript framework
- **Vuetify 3.x** - Material Design component library for Vue
- **TypeScript** - Superset of JavaScript with a type system

---

## Technologies Required for Development

Before starting development, it's recommended that you understand at least the following technologies:

### 1. Nuxt

**Concept:** Nuxt is a full-stack framework based on Vue.js that provides server-side rendering (SSR), static site generation (SSG), routing, state management, module system, and more. It follows the "convention over configuration" philosophy and automatically handles many common configuration tasks.

**Documentation:**

- [Nuxt Official Documentation (English)](https://nuxt.com/docs)

### 2. Vue

**Concept:** Vue is a progressive JavaScript framework for building user interfaces. It adopts component-based development and provides core features such as reactive data binding, directive system, and component system.

**Documentation:**

- [Vue Official Documentation (English)](https://vuejs.org/)

### 3. Vuetify

**Concept:** Vuetify is a Material Design component library based on Vue that provides a large number of pre-built UI components following Google Material Design guidelines.

**Documentation:**

- [Vuetify Official Documentation (English)](https://vuetifyjs.com/en/)

### 4. TypeScript

**Concept:** TypeScript is a superset of JavaScript that adds a static type system. It can detect errors during the development phase, provide better IDE support, and make code easier to maintain and refactor.

**Documentation:**

- [TypeScript Official Documentation (English)](https://www.typescriptlang.org/)

---

## Project Directory Structure

### Overall Structure

```
ef-frontend-v1/
├── app/                          # Nuxt application directory
│   ├── app.vue                   # Application root component
│   ├── app.config.ts             # Application configuration file, project config sharing hub
│   ├── error.vue                 # Error page
│   ├── assets/                   # Static resources directory
│   │   └── css/                  # CSS style files (atomic, common, theme variables)
│   ├── components/               # Components directory
│   │   ├── container/            # Container components
│   │   ├── docs/                 # Documentation-related components
│   │   ├── gacha-calculator/     # Gacha calculator components
│   │   ├── home/                 # Home page components
│   │   │   ├── HomeBookmarkCard.vue   # Custom home bookmark card
│   │   │   └── HomeBookmarkDialog.vue # Custom bookmark editor dialog
│   │   ├── icon/                 # Icon components
│   │   ├── layout/               # Layout components
│   │   │   └── UserEntry.vue     # Header user entry (login button / avatar menu)
│   │   ├── skland/               # Skland character data components
│   │   │   ├── CardDetail.vue    # Character card detail display
│   │   │   └── CredentialPanel.vue # Credential panel (direct input / token exchange / QR scan)
│   │   ├── text/                 # Text-related components
│   │   ├── tools/                # Tool page components
│   │   │   ├── GachaResourceLog.vue # Pull charts and reward details after unlocking
│   │   │   ├── InternalToolsGate.vue # Shared password gate for internal tools
│   │   │   ├── SklandRewardPoster.vue # Preview and export reward slides for Skland
│   │   │   ├── VersionRewardEditor.vue # Version reward poster editor
│   │   │   └── VersionRewardPoster.vue # Reward graphic for one version
│   │   └── user-center/          # User center components
│   │       └── LoginDialog.vue   # Login / register / password reset dialog
│   ├── composables/              # Composables directory
│   │   ├── useDocsSearch.ts      # Document search composable
│   │   ├── useHomeCardEditorDrafts.ts # Home card editor draft management
│   │   ├── useHomeBookmarks.ts   # Home bookmark management
│   │   ├── usePageSeo.ts         # Page SEO composable
│   │   ├── useSkland.ts          # Skland credential and character data API wrapper
│   │   ├── useTheme.ts           # Theme management composable
│   │   └── useUserCenter.ts      # UserCenter session and account API wrapper
│   ├── layouts/                  # Layouts directory
│   │   ├── default.vue           # Default layout
│   │   └── docs.vue              # Documentation layout
│   ├── middleware/               # Route middleware directory
│   │   └── docs-path-normalize.global.ts # Global middleware for doc path normalization
│   ├── pages/                    # Pages directory
│   │   ├── index.vue             # Home page
│   │   ├── lb.vue                # Internal tools hub
│   │   ├── playground.vue        # Pack card comparison
│   │   ├── aic/                  # AIC pages
│   │   ├── blueprint/            # Blueprint pages
│   │   │   ├── resource-library.vue # Hidden blueprint resource library test page
│   │   │   └── zirunwang.vue     # Personal blueprint station page
│   │   ├── introduction/         # Introduction doc pages
│   │   ├── material-profit/      # Material profit pages
│   │   ├── operations/           # Operations doc pages
│   │   ├── others/               # Other pages, including the hidden home card editor
│   │   ├── resources/            # Resource pages
│   │   ├── tools/                # Tool pages
│   │   │   ├── gacha-income.vue # Endfield currency history and sync
│   │   │   ├── gacha-resource-log.vue # Password entry for the gacha resource log
│   │   │   ├── skland-endfield.vue # Skland Endfield character data page
│   │   │   └── version-reward-diy.vue # Single-version reward graphics
│   │   └── user/                 # User-related pages
│   │       └── center.vue        # Account center (hidden route /user/center)
│   └── plugins/                  # Plugins directory
│       ├── client-errors.client.ts # Page resource retry and optional error reporting
│       └── vuetify.ts            # Vuetify plugin configuration
├── content/                      # Documentation content directory, organized by category with -zh/-en suffix
│   ├── introduction/             # Development guide docs
│   │   ├── pack-value-update-zh.md # Updating pack values (Chinese)
│   │   └── pack-value-update-en.md # Updating pack values (English)
│   └── operations/               # Operations guide docs
├── public/                       # Public static resources directory
│   ├── blueprints/               # Blueprint JSON static resources
│   │   └── quality-bud-needle-6-min.json
│   ├── favicon.ico               # Website favicon
│   ├── images/                   # Public images directory
│   ├── svg/                      # Public SVG files
│   ├── sitemap.xml               # Sitemap file
│   ├── site.webmanifest          # PWA manifest file
│   └── _robots.txt               # Robots.txt file
├── i18n/                         # Internationalization files directory (recognized by @nuxtjs/i18n)
│   └── locales/
│       ├── zh-CN.json            # Chinese (Simplified) translation file
│       └── en-US.json            # English (US) translation file
├── custom/                       # Custom files, for config not auto-recognized by Nuxt
│   ├── config/                   # Custom config
│   │   └── base-url.ts           # BackEndV3 page view reporting and UserCenter configuration
│   ├── core/                     # Core game data files
│   │   ├── gacha/                # Gacha data subdirectory
│   │   │   └── data/             # Gacha calculator rewards
│   │   │       ├── permanent_gypsosia_table.json       # Gypsosia exploration and development rewards
│   │   │       ├── permanent_gypsosia_task_table.json  # Gypsosia quest rewards
│   │   │       ├── permanent_valley_IV_table.json      # Valley IV exploration and development rewards
│   │   │       ├── permanent_valley_IV_task_table.json # Valley IV quest rewards
│   │   │       ├── permanent_wuling_table.json         # Wuling exploration and development rewards
│   │   │       └── permanent_wuling_task_table.json    # Wuling quest rewards
│   │   ├── items.ts              # Item data
│   │   ├── itemValue.ts          # Item value data
│   │   ├── gachaItem.ts          # Gacha item data
│   │   ├── gacha-luck.ts         # Limited banner sample and theoretical distribution
│   │   ├── gacha-pool-info.ts    # UP matching and new pool lookup
│   │   ├── gacha-tags.ts         # Gacha tag rules
│   │   ├── gachaPools.json       # UP pool data generated by yarn makedata
│   │   ├── homeCards.ts          # Home card configuration
│   │   ├── packs.ts              # Pack data
│   │   ├── shops.ts              # Shop data (reads shops.json and converts types)
│   │   ├── shops.json            # Shop data (generated by scripts/tasks/makeShops.ts)
│   │   ├── gifts.ts              # Gift data
│   │   ├── trialOfSwordmancy.ts  # Trial of Swordmancy data
│   │   └── weaponEssence.ts      # Weapon and essence data
│   ├── info/                     # Project info files
│   │   ├── contributors.json     # Contributor information
│   │   └── friendLinks.json      # Friend link information
│   ├── blueprint/                # Blueprint resource library data
│   │   └── collections.ts        # Collection and blueprint entry config
│   └── route/                    # Custom route and doc navigation config directory
│       ├── docNavigation.json    # Documentation navigation config
│       └── routes.json           # Sidebar menu routing config
├── shared/                       # Shared utilities directory
│   ├── types/                    # TypeScript type definitions (auto-recognized by Nuxt)
│   │   ├── common.ts             # Common types (e.g. localized text LocalizedText)
│   │   ├── gacha-calculator.ts   # Gacha calculator types
│   │   ├── gachaItem.ts          # Gacha item types
│   │   ├── homeCardEditor.ts     # Home card editor draft types
│   │   ├── homeBookmark.ts       # Home bookmark types
│   │   ├── itemValue.ts          # Item value types
│   │   ├── shop.ts               # Shop types
│   │   ├── pack.ts               # Pack types
│   │   ├── skland.ts             # Skland API types
│   │   └── userCenter.ts         # UserCenter API types
│   └── utils/                    # Utility functions (auto-recognized by Nuxt)
│       ├── gameData/             # Game data utilities
│       │   ├── gacha.ts          # Pool classification and UP data extraction
│       │   ├── item.ts           # Item data utility
│       │   ├── manifest.ts       # Game data version lookup
│       │   └── pack.ts           # Pack data utility
│       ├── autoFontSizing.ts     # Fit font size to container width
│       ├── browserStorage.ts     # Browser storage access and failure notification
│       ├── errorReport.ts        # Error classification and diagnostic redaction
│       ├── essenceStorage.ts     # Essence Planner storage keys and scoped reset
│       ├── combinatoricUtil.ts   # Combinatoric utility functions
│       ├── dateUtil.ts           # Date utility functions
│       ├── gacha-calculator.ts   # Shared gacha calculator logic
│       ├── i18nUtil.ts           # Localized text utilities
│       ├── numberUtil.ts         # Number utility functions
│       ├── sklandSign.ts         # Skland zonai API signing utility
│       ├── trialOfSwordmancy.ts  # Trial of Swordmancy core logic
│       ├── trialOfSwordmancyDeck.ts # Trial of Swordmancy deck persistence
│       └── trialOfSwordmancyPageState.ts # Trial of Swordmancy page state
├── scripts/                      # Data processing scripts
│   ├── fetchGameData.ts          # Download the latest unpacked data (per manifest) to local cache
│   ├── gameData.ts               # Game data entry
│   ├── makeAllData.ts            # Full data generation script
│   ├── derived/                  # Derived collections/indexes from unpacked tables
│   ├── models/                   # Data model definitions
│   │   ├── gachaCharPoolTable.ts # Character pool schema
│   │   ├── gachaWeaponPoolTable.ts # Weapon pool schema
│   ├── tasks/                    # Data processing tasks
│   │   ├── makeGachaPools.ts     # Generate UP pool data
│   ├── utils/                    # Shared utility functions (i18n, JSON reading, etc.)
│   └── tsconfig.json             # Script TypeScript config
├── tests/                        # Regression tests
│   ├── client-recovery.test.ts    # Essence migration and diagnostic report cases
│   ├── gacha-luck.test.ts         # Limited banner probability and percentile tests
│   └── gacha-tags.test.ts         # Gacha tag rule cases
├── .github/                      # GitHub configuration
│   ├── copilot-instructions.md   # Copilot development instructions
│   └── workflows/                # CI/CD workflows
├── .gitignore                    # Git ignore file configuration
├── .gitattributes                # Git line-ending configuration (LF for text files)
├── .editorconfig                 # Editor configuration file
├── .prettierrc.json              # Prettier code formatting configuration
├── .prettierignore               # Prettier ignore file configuration
├── eslint.config.mjs             # ESLint code linting configuration
├── content.config.ts             # Nuxt Content module configuration
├── nuxt.config.ts                # Nuxt configuration file
├── tsconfig.json                 # TypeScript configuration file
├── LICENSE                       # Project license file
└── package.json                  # Project dependencies configuration
```

---

## Detailed Directory Descriptions

### Auto-recognized Directories by Nuxt

These directories follow Nuxt conventions and **should not be changed arbitrarily**.

#### `app/` - Nuxt Application Directory

Nuxt 3+ uses the `app/` directory as the application root directory, replacing the previous root directory structure.

- **`app/app.vue`** - Application root component, the entry component of the application
- **`app/app.config.ts`** - Application configuration file for storing project-level configuration information, equivalent to the project configuration sharing center. For example: static route configuration, global settings, etc.

#### `app/pages/` - Pages Directory

Nuxt automatically generates routes based on the file structure in the `pages/` directory.

- File naming uses kebab-case, e.g., `item-value-table.vue`
- Directory structure corresponds to route structure, e.g., `pages/material-profit/shop-value.vue` corresponds to route `/material-profit/shop-value`
- `pages/index.vue` corresponds to root route `/`

**Example:**

```
pages/
├── index.vue                    # Route: /
└── material-profit/
    ├── shop-value.vue           # Route: /material-profit/shop-value
    └── package-value.vue        # Route: /material-profit/package-value
```

#### `app/components/` - Components Directory

Stores Vue components. Nuxt automatically imports these components without manual import.

- Component naming uses PascalCase
- Supports nested directory structure
- Components are recommended to be organized by function, e.g., `layout/`, `text/`, `container/`, etc.

**Example:**

```
components/
├── layout/
│   ├── Sidebar.vue
│   └── Footer.vue
└── text/
    └── ParticleWord.vue
```

#### `app/layouts/` - Layouts Directory

Stores layout components used to define the overall layout structure of pages.

- `default.vue` - Default layout
- You can specify the layout to use in pages via `definePageMeta({ layout: 'docs' })`

#### `app/composables/` - Composables Directory

Stores Vue 3 Composition API composables. Nuxt automatically imports these functions.

- File names start with `use`, e.g., `useTheme.ts`
- Functions can use Nuxt's auto-import feature internally

**Example:**

```typescript
// composables/useTheme.ts
export const useTheme = () => {
  // Theme-related logic
};
```

#### `app/plugins/` - Plugins Directory

Page views go to BackEndV3 via `POST /access-log`. Error reporting is disabled by default. To enable it, set `VITE_ERROR_REPORT_URL` at build time to a separate endpoint that accepts JSON POST requests. Reports contain the route template, error category and type, script location when available, browser, operating system and time. Keep this endpoint separate from page views.

Stores Nuxt plugins used to execute code when the application starts.

- Plugins execute before the Vue application is created
- Can be used to register global components, add Vue directives, configure third-party libraries, etc.
- File names are automatically registered as plugins

**Example:**

```typescript
// plugins/vuetify.ts
import { createVuetify } from 'vuetify';

export default defineNuxtPlugin((nuxtApp) => {
  // Vuetify configuration
});
```

#### `app/middleware/` - Middleware Directory

Stores route middleware that runs before navigating to a page.

- Supports both per-route middleware (e.g., `auth.ts`) and global middleware (e.g., `docs-portal.global.ts`)
- Common use cases include authentication checks, redirects, and analytics hooks

#### `app/assets/` - Static Resources Directory

Stores static resource files that need processing, such as CSS, images, fonts, etc.

- CSS files need to be imported in `nuxt.config.ts` or in components via `~/assets/`
- Resources are processed by Vite, supporting optimization and compression

**Example:**

```
assets/
└── css/
    └── global.css              # Global style file
```

#### `public/` - Public Static Resources Directory

Stores static files that don't need processing. These files are directly copied to the output directory.

- Can be accessed directly via `/` path, e.g., `/favicon.ico`
- `blueprints/` stores JSON files consumed by the external blueprint renderer

---

### Auto-recognized Directories by Modules

#### `content/` - Content Directory (@nuxt/content module)

Stores Markdown content files. The `@nuxt/content` module automatically recognizes and processes them.

- Uses shared category folders with language-specific suffixes such as `-zh` and `-en`
- File paths correspond to route paths
- Supports Markdown syntax and Front Matter

**Example:**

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

#### `i18n/locales/` - Internationalization Files Directory (@nuxtjs/i18n module)

Stores internationalization translation files. The `@nuxtjs/i18n` module automatically recognizes them.

- File names correspond to language codes, e.g., `zh-CN.json`, `en-US.json`
- Configure languages and file paths in `nuxt.config.ts`
- Use translations in components via `$t()` function

**Example:**

```
i18n/
└── locales/
    ├── zh-CN.json
    └── en-US.json
```

---

### Custom Directories

These directories are custom and **can be modified as needed**.

#### `custom/` - Custom Files Directory

Used to store custom files not automatically recognized by Nuxt.

- **`custom/core/`** - Core game data files directory
  - Stores game-related data files such as item information, item values, shop data, gacha items, and pack information
  - Files: `gachaItem.ts`, `itemInfo.ts`, `itemValue.ts`, `packs.ts`, `manualPacks.json`, `shops.ts`

- **`custom/info/`** - Project information files directory
  - Stores project-related information files
  - Files: `contributors.json` - Contains contributor information with avatars, links, positions, and tags

- **`custom/blueprint/`** - Blueprint resource library data directory
  - Stores blueprint collections, entry metadata, and renderer options
  - File: `collections.ts` - Each blueprint entry maps to one JSON URL

- **`custom/route/routes.json`** - Custom route configuration file
  - Used to configure route information for the sidebar menu
  - Supports first and second-level route nesting
  - Referenced in `app/app.config.ts`

- **`custom/route/docNavigation.json`** - Documentation navigation configuration file
  - Used to configure the left navigation menu of the documentation system
  - Defines document categories and document lists
  - Supports internationalization translation keys

#### `shared/` - Shared Utilities Directory

Stores utility functions, utility classes, and TypeScript type definitions that can be shared in multiple places.

- **`shared/types/`** - TypeScript type definitions directory
  - Stores TypeScript type definitions and interfaces
  - This directory is auto-recognized by Nuxt
  - Files: `common.ts`, `gacha-calculator.ts`, `gachaItem.ts`, `homeCardEditor.ts`, `homeBookmark.ts`, `itemValue.ts`, `shop.ts`, `pack.ts`

- **`shared/utils/`** - Utility functions directory
  - Stores utility functions for common operations
  - This directory is auto-recognized by Nuxt and can be used directly in pages and components without manual import
  - Files: `autoFontSizing.ts`, `combinatoricUtil.ts`, `dateUtil.ts`, `gacha-calculator.ts`, `gameData/gacha.ts`, `gameData/item.ts`, `gameData/manifest.ts`, `gameData/pack.ts`, `i18nUtil.ts`, `numberUtil.ts`, `trialOfSwordmancy.ts`, `trialOfSwordmancyDeck.ts`, `trialOfSwordmancyPageState.ts`

---

### Project Root Directory Files

#### `AGENTS.md` - AI Agent Development Guide

A knowledge document specifically for AI reference during code generation, containing:

- Complete workflow and steps for creating new pages
- Detailed guide for creating new documentation pages
- Internationalization update methods and locations
- Project important conventions and best practices
- Frequently asked questions and answers

This document helps AI quickly understand project structure, development conventions, and workflows, ensuring generated code aligns with project standards.

#### `LICENSE` - Project License File

Contains the project's license information.

#### Configuration Files

- **`.gitattributes`** - Git line-ending configuration
  - Normalizes text files to LF, preventing Windows `core.autocrlf` from conflicting with Prettier's `endOfLine: lf` and reporting files as modified

- **`.editorconfig`** - Editor configuration file
  - Defines coding style settings for different editors (indentation, charset, etc.)

- **`.prettierrc.json`** - Prettier code formatter configuration
  - Configures code formatting rules for the project

- **`.prettierignore`** - Prettier ignore file configuration
  - Keeps externally defined blueprint JSON files in their original compact form

- **`eslint.config.mjs`** - ESLint code linting configuration
  - Configures ESLint rules for code quality and style checking
  - Extends Nuxt's default ESLint configuration using `withNuxt`

- **`content.config.ts`** - Nuxt Content module configuration
  - Configures the `@nuxt/content` module, defines content collections and sources

- **`nuxt.config.ts`** - Nuxt configuration file
  - Main configuration file for Nuxt framework, including modules, build settings, etc.

- **`tsconfig.json`** - TypeScript configuration file
  - Configures TypeScript compiler options and project settings

- **`package.json`** - Project dependencies configuration
  - Defines project dependencies, scripts, and metadata

---

## Directory Permission Notes

### ⚠️ Directories Not Recommended to Change

The following directories follow framework conventions and **should not be changed arbitrarily**, otherwise functionality may be affected:

1. **`app/`** - Nuxt application directory
   - Including all subdirectories: `pages/`, `components/`, `layouts/`, `composables/`, `plugins/`, `middleware/`, `assets/`

2. **`public/`** - Public static resources directory

3. **`content/`** - Content directory (auto-recognized by @nuxt/content)

4. **`i18n/`** - Internationalization files directory (auto-recognized by @nuxtjs/i18n)

5. **Configuration files** - `nuxt.config.ts`, `tsconfig.json`, `package.json`, etc.

> 💡 **Note:** While the structure of these directories is not recommended to change, you can add, delete, or modify file contents within them.

### ✅ Directories That Can Be Changed

The following directories are custom and **can be adjusted freely according to project needs**:

1. **`custom/`** - Custom files directory
   - Can add new subdirectories and files
   - Can adjust directory structure
   - Recommended to store custom files uniformly in this directory

2. **`shared/`** - Shared utilities directory
   - Can add new utility modules as needed
   - Can adjust directory structure
   - Note that only `utils` and `types` directories under `shared` are auto-recognized by Nuxt; other custom directories still need manual import to be used in other components

### 📝 Recommendations

- **Store custom files uniformly in the `custom/` directory** for easier management and maintenance
