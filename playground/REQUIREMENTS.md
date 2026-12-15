# Admin Icon Playground · 需求实现文档

> 版本：v1.1（2026-12-15）
> 目标目录：`/Users/david/i/admin-icon/playground`
> 文档性质：**自包含**。实现所需的全部规则、公式、接口签名与代码片段都写在本文件内，不依赖任何其他工程文件。

## 0. 文档约定

- **唯一外部输入**：仓库根目录 `dist/` 构建产物（IconifyJSON）与 npm 依赖。除此之外不读取任何数据源，不请求任何外部图标接口。
- **术语**
  | 术语 | 含义 |
  | --- | --- |
  | 图标集 | `dist/icons.json` 描述的单个 Iconify 图标集（`prefix` 固定） |
  | 目录（catalog） | 由图标集派生出的规范化条目数组，按名称码点升序排列，是全站唯一的图标数据源 |
  | 基准（anchor） | 相关度排序的参照物：草图，或某个图标 |
  | 视觉分 | `sketch-svg-match` 给出的归一化相似度，取值 `[0, 1]` |
  | 文字分 | 文字搜索打分，取值 `[0, 1]` |
- **命名**：图标名一律使用 `icons.json` 中的键（不含 `prefix:` 前缀）。

---

## 1. 目标与范围

### 1.1 目标

为 `admin-icon` 提供一个在线预览站点：读取根 `dist/` 产物，**默认展示全部图标**，支持文字检索、手绘检索、相似图标发现、分类与变体筛选，并可在设置页调整图标尺寸与画图搜索算法。

### 1.2 范围内

1. 用 **Vite+** 创建的 Vue 3 + TypeScript 工程。
2. 读取根 `dist/` 的 IconifyJSON（`icons.json` / `info.json` / `metadata.json`）。
3. 图标网格：**全量展示**，不分页、不截断、不分组。
4. 两种排序：按名称字母顺序；按 `sketch-svg-match` 相关程度（**默认启用**）。
5. 鼠标悬浮图标时，与其相似的图标呈现分级高亮，表达相关性。
6. 展示并筛选图标的 **variants（变体）** 与 **分类**。
7. 输入框搜索：四种词项模式（精确 / 前缀 / 后缀 / 排除）+ 两种组合规则（同时包含 / 任一词），并集成 `gpu-icons-search` 语义预测。
8. 画图搜索（Draw-to-Search）：基于 `sketch-svg-match`，含画板、橡皮、撤销/重做/清空、实时匹配。
9. 设置页：图标尺寸（默认 24px）、画图搜索算法（四选一）。
10. 路由：`vue-router`（hash 模式），浏览页与设置页两条路由。
11. 国际化：`vue-i18n`，中英文双语；明暗双主题。
12. 集成 `code-inspector-plugin`，便于在页面上点击元素直达源码。
13. PWA：`vite-plugin-pwa`，可安装、离线可用（无网络也能打开并完整使用）。

### 1.3 范围外

- 多图标集、集合列表、license 过滤
- 图标打包导出（zip / iconfont / sprite / PNG）、推送通知、后台同步、跨设备同步
- 图标详情页、框架代码片段、批量选择、收藏与最近访问
- AI / Agent 工具接口

---

## 2. 工程初始化

### 2.1 运行环境

| 项 | 要求 |
| --- | --- |
| Node.js | `>=26.0.0` |
| 包管理器 | pnpm（使用已配置的国内镜像，**不要**在仓库内写入 registry 配置，也不要追加国际源参数） |
| Vite+ | `vite-plus@1.10.x`（提供 `vp` 命令） |

### 2.2 创建项目

在仓库根目录执行（`playground/` 已存在且为空目录，Vite+ 允许目标目录只含 `.DS_Store` 这类系统文件；仓库根是既有的 JavaScript 工程，`playground/` 自身不是）：

```bash
# 非交互：vite:application 内部使用 create-vite，--template 属于 create-vite 的参数
pnpm create vite-plus vite:application --directory playground --keep-existing --no-interactive --no-git -- --template vue-ts

# 或交互式
pnpm create vite-plus vite:application
```

要点：

- `--directory` 仅内置模板（含 `vite:application`）与随包发布的 `@org` 模板支持。
- `--no-git`：`playground` **不得**保留独立 git 仓库，跟随根仓库。
- 若 Vite+ 把仓库根识别为"已有 monorepo / 工作区"，`--no-git` 与 `--keep-existing` 不可用；此时改为在仓库外的临时目录执行 `pnpm create vite-plus vite:application --directory tmp-app -- --template vue-ts`，再把生成结果整体移动到 `playground/`，并删除其中的 `.git`。
- 创建后确认根 `pnpm-workspace.yaml` 的 `packages` 含 `playground`（当前文件只有 `allowBuilds`，需补 `packages: [playground]`），然后在根目录执行 `pnpm install`。
- 若 Vite+ 版本对参数有差异，以 `pnpm create vite-plus --help` 与 `vp create --list` 的实际输出为准。

### 2.3 依赖清单

| 包 | 版本 | 用途 |
| --- | --- | --- |
| `vue` | `^3.5` | 框架 |
| `fzf` | `^0.5.2` | 名称匹配（fzf 扩展语法召回） |
| `gpu-icons-search` | `^0.2.0` | 语义预测词（WebGPU / CPU / 静态别名表） |
| `sketch-svg-match` | `^0.1.1` | 视觉索引与相似度打分 |
| `@iconify/utils` | `^3.1.8` | IconifyJSON → SVG（别名解析、变换合并） |
| `@iconify/types`（dev） | `^2.0.0` | `IconifyJSON` / `IconifyInfo` / `IconifyMetaData` 类型 |
| `vue-router` | `^5.7.1` | 路由（hash 模式；v5 对 v4 无破坏性变更） |
| `vue-i18n` | `^11.5.0` | 国际化（Composition API 模式） |
| `vite-plugin-pwa`（dev） | `^2.0.0` | PWA：manifest + Service Worker |
| `@vite-pwa/assets-generator`（dev，可选） | `^2.0.0` | 从 SVG 一次性生成 PWA 图标 |
| `vite-plus`（dev） | `^1.10.0` | 工具链（dev / build / check / test） |
| `@vitejs/plugin-vue`（dev） | 模板自带 | Vue SFC |
| `typescript`（dev） | 模板自带 | 类型 |
| `code-inspector-plugin`（dev） | `^2.0.9` | 页面元素 → IDE 源码定位 |

> `vite-plus` 自带 `vite`（`@voidzero-dev/vite-plus-core`）、`vitest@5.1.2`、`oxlint`、`oxfmt`，无需单独安装。
>
> `vite-plugin-pwa@2` 的 peer 范围覆盖 Vite 3–8，满足 Vite+ 内置的 `@voidzero-dev/vite-plus-core@8.4.x`；`workbox-build` 与 `workbox-window` 已作为它的依赖安装，无需单独添加。

### 2.4 命令与脚本

Vite+ 的内置命令（`vp dev` / `vp build` / `vp preview` / `vp check` / `vp test` / `vp lint` / `vp fmt`）不可改名，自定义脚本用 `vp run <script>`。

```json
{
  "scripts": {
    "dev": "vp dev",
    "build": "vp build",
    "preview": "vp preview",
    "check": "vp check",
    "test": "vp test",
    "pwa:assets": "pwa-assets-generator --preset minimal-2023 public/admin-icon.svg"
  }
}
```

- `vp check` = 格式化 + lint + 类型检查。
- 构建产物为静态站点，部署路径固定为 `/admin-icon/`（如 `https://<user>.github.io/admin-icon/`），构建配置 `base: '/admin-icon/'`。
- 基础路径生效后，开发与预览地址都带前缀：`http://localhost:5173/admin-icon/`、`http://localhost:4173/admin-icon/`。

### 2.5 目录结构

```
playground/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── REQUIREMENTS.md
├── plugins/
│   └── admin-icon-data.ts          # 读取根 dist 的虚拟模块插件
├── public/
│   ├── admin-icon.svg              # PWA 图标源（取自 src/svg/admin-icon.svg）
│   ├── favicon.ico
│   ├── favicon.svg
│   ├── apple-touch-icon-180x180.png
│   ├── pwa-64x64.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── maskable-icon-512x512.png
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── env.d.ts                    # 虚拟模块 + PWA 类型声明
│   ├── router/
│   │   └── index.ts                # vue-router（hash 模式）
│   ├── i18n/
│   │   └── index.ts                # vue-i18n 实例
│   ├── styles/
│   │   ├── tokens.css              # 设计令牌（明/暗）
│   │   └── main.css
│   ├── data/
│   │   ├── load.ts                 # 装载 + 校验
│   │   ├── catalog.ts              # 规范化条目、分类、目录、默认基准
│   │   └── variants.ts             # 变体规则与分桶
│   ├── search/
│   │   ├── text.ts                 # 召回 + 排序 + 预测融合
│   │   ├── score.ts                # scoreName / 扩展查询打分
│   │   ├── highlight.ts            # 命中词提取与分段
│   │   └── predict.ts              # gpu-icons-search 封装
│   ├── sketch/
│   │   ├── index.ts                # 索引构建（Worker）+ 内存缓存
│   │   ├── score.ts                # 全量打分
│   │   ├── eraser.ts               # 橡皮裁剪
│   │   └── sketch-index.worker.ts
│   ├── composables/
│   │   ├── useSettings.ts
│   │   ├── useTheme.ts
│   │   └── useVirtualGrid.ts
│   ├── locales/
│   │   ├── zh-CN.ts
│   │   └── en.ts
│   ├── views/
│   │   ├── BrowseView.vue          # 路由页面：网格 + 搜索 + 筛选 + 画板
│   │   └── SettingsView.vue        # 路由页面：设置
│   └── components/
│       ├── TopBar.vue
│       ├── SearchBar.vue
│       ├── SyntaxHelp.vue
│       ├── FilterRail.vue
│       ├── Toolbar.vue
│       ├── IconGrid.vue
│       ├── IconCell.vue
│       ├── SketchPanel.vue
│       ├── SketchCanvas.vue
│       ├── ReloadPrompt.vue        # PWA 更新 / 离线就绪提示
│       └── EmptyState.vue
└── tests/
    ├── score.test.ts
    ├── variants.test.ts
    └── eraser.test.ts
```

### 2.6 读取根 `dist/` 的数据插件

不复制、不提交 `dist` 副本：通过虚拟模块在 dev 与 build 两个阶段直接读取根 `dist/*.json`。

```ts
// playground/plugins/admin-icon-data.ts
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST_DIR = path.resolve(fileURLToPath(new URL('../../dist', import.meta.url)))

const FILES = {
  'virtual:admin-icon/icons': 'icons.json',
  'virtual:admin-icon/info': 'info.json',
  'virtual:admin-icon/metadata': 'metadata.json',
} as const

export function adminIconDataPlugin() {
  const ids = new Set<string>(Object.keys(FILES))
  return {
    name: 'admin-icon-data',
    resolveId(id: string) {
      return ids.has(id) ? `\0${id}` : null
    },
    load(id: string) {
      const key = id.replace('\0', '') as keyof typeof FILES
      const file = FILES[key]
      if (!file)
        return null
      const full = path.join(DIST_DIR, file)
      if (!fs.existsSync(full)) {
        throw new Error(
          `[admin-icon] 未找到 ${full}，请先在仓库根目录执行 \`pnpm build\` 生成 dist/`,
        )
      }
      this.addWatchFile(full)          // dist 变更时 dev 自动失效重载
      const raw = fs.readFileSync(full, 'utf-8')
      JSON.parse(raw)                  // 提前校验，坏 JSON 直接报错而不是白屏
      return `export default ${raw.trim()}`
    },
  }
}
```

```ts
// playground/src/env.d.ts
declare module 'virtual:admin-icon/icons' {
  import type { IconifyJSON } from '@iconify/types'
  const data: IconifyJSON
  export default data
}
declare module 'virtual:admin-icon/info' {
  import type { IconifyInfo } from '@iconify/types'
  const data: IconifyInfo
  export default data
}
declare module 'virtual:admin-icon/metadata' {
  import type { IconifyMetaData } from '@iconify/types'
  const data: IconifyMetaData
  export default data
}
```

```ts
// playground/vite.config.ts
import vue from '@vitejs/plugin-vue'
import { codeInspectorPlugin } from 'code-inspector-plugin'
import { defineConfig } from 'vite-plus'
import { adminIconDataPlugin } from './plugins/admin-icon-data'

export default defineConfig({
  base: '/admin-icon/',
  plugins: [
    vue(),
    adminIconDataPlugin(),
    codeInspectorPlugin({ bundler: 'vite', showSwitch: true }),
  ],
  server: { port: 5173, open: true },
  build: { target: 'es2022' },
})
```

### 2.7 `code-inspector-plugin`

- 作为 devDependency 安装，仅在开发环境生效，生产构建不注入。
- 使用方式：macOS 按住 `Option + Shift`、Windows/Linux 按住 `Alt + Shift`，鼠标移动出现遮罩，点击即在 IDE 中打开对应源码位置；`showSwitch: true` 会在页面右下角显示一个常驻开关。
- 若所用版本需要在生产构建中剔除，可在外层包一层 `{ ...plugin, apply: 'serve' }`（插件返回数组时逐个包裹）。

### 2.8 PWA 接入（`vite-plugin-pwa`）

目标：首次访问后即可**离线可用**，并可安装为本地应用。

```ts
// playground/vite.config.ts（完整）
import vue from '@vitejs/plugin-vue'
import { codeInspectorPlugin } from 'code-inspector-plugin'
import { defineConfig } from 'vite-plus'
import { VitePWA } from 'vite-plugin-pwa'
import { adminIconDataPlugin } from './plugins/admin-icon-data'

export default defineConfig({
  base: '/admin-icon/',
  plugins: [
    vue(),
    adminIconDataPlugin(),
    codeInspectorPlugin({ bundler: 'vite', showSwitch: true }),
    VitePWA({
      registerType: 'prompt',              // 有新版本时提示，不静默刷新（避免丢失画板内容）
      injectRegister: false,               // 由 virtual:pwa-register/vue 手动注册
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Admin Icon Playground',
        short_name: 'Admin Icon',
        description: '图标预览与检索：文字搜索、画图搜索、相似图标',
        lang: 'zh-CN',
        theme_color: '#2f6feb',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/admin-icon/',
        scope: '/admin-icon/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // 主 chunk 内联了图标数据（Remix Icon 约 1.1 MB JSON），需放宽默认的 2 MiB 上限
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',    // 相对 SW 作用域解析为 /admin-icon/index.html
        runtimeCaching: [
          {
            // 语义模型权重与别名表：懒加载 + 长期缓存
            urlPattern: /\.(?:bin|json)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'admin-icon-model',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },     // 开发期不注册 SW，避免干扰 HMR
    }),
  ],
  server: { port: 5173, open: true },
  build: { target: 'es2022' },
})
```

类型声明（`src/env.d.ts` 追加）：

```ts
/// <reference types="vite-plugin-pwa/vue" />
```

入口页 `<head>`（`public/` 下的文件用根路径引用，构建时由 Vite 加上 `base` 前缀）：

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" sizes="any" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png">
```

PWA 图标一次性生成并提交（`@vite-pwa/assets-generator` 依赖 `sharp` 原生模块，仅在需要重新生成时运行）：

```bash
# 在 playground 目录执行；源图取项目自带图标
pnpm exec pwa-assets-generator --preset minimal-2023 public/admin-icon.svg
```

生成物：`favicon.ico`（48×48）、`favicon.svg`、`apple-touch-icon-180x180.png`、`pwa-64x64.png`、`pwa-192x192.png`、`pwa-512x512.png`（`purpose: any`）、`maskable-icon-512x512.png`（`purpose: maskable`）。具体参数以 `pwa-assets-generator --help` 为准。

### 2.9 工作区接入

- 根 `pnpm-workspace.yaml` 增加 `packages: [playground]`。
- 安装依赖在**根目录**执行 `pnpm install`。
- `playground` 内不保留 `.git`、独立 lockfile、独立 registry 配置。

---

## 3. 数据层

### 3.1 输入文件

| 文件 | 结构 | 用途 |
| --- | --- | --- |
| `dist/icons.json` | `IconifyJSON`：`prefix`、`lastModified`、`icons`、可选 `aliases`、根级 `width/height/left/top` 默认值，可选内联 `info` / `categories` / `prefixes` / `suffixes` | 图标本体、分类、变体、集合信息 |
| `dist/info.json` | `IconifyInfo`：`name`、`total`、`version`、`author`、`license`、`samples`、`height`、`category`、`tags`、`palette` | `icons.json.info` 缺失时的回退 |
| `dist/metadata.json` | `IconifyMetaData`：`categories`（可能为空对象）、可选 `prefixes` / `suffixes` / `themes` | `icons.json` 未内联时的回退 |
| `dist/chars.json` | 字符映射（本项目为空） | 忽略 |

**取值优先级**（同一字段在多处出现时）：

| 字段 | 优先 | 回退 |
| --- | --- | --- |
| 集合信息 | `icons.json.info` | `info.json` |
| 分类 | `icons.json.categories` | `metadata.json.categories` |
| 变体主题 | `icons.json.prefixes` / `icons.json.suffixes` | `metadata.json.prefixes` / `suffixes` / `themes` → 名称约定规则表 |

**一致性校验**：若 `info.json` 的 `prefix` / `name` 与 `icons.json` 不一致，以 `icons.json` 为准并在控制台输出一次告警；`samples` 与分类中不存在于目录的图标名直接忽略。

**当前测试数据**（`dist` 已替换为 Remix Icon 4.8.0，用于验证预览效果，格式与本项目产物一致）：

| 项 | 值 |
| --- | --- |
| `prefix` | `ri` |
| 图标数 | 3229 个 `icons` + 15 个 `aliases` |
| 根级尺寸 | `width = height = 24` |
| 内联 `suffixes` | `{ "line": "Line", "fill": "Fill" }` |
| 内联 `categories` | 20 个分类：Arrows、Buildings、Business、Communication、Design、Development、Device、Document、Editor、Finance、Food、Game & Sports、Health & Medical、Logos、Map、Media、Others、System、User & Faces、Weather |
| 内联 `info.samples` | `lock-2-line`、`mark-pen-fill`、`moon-line`、`filter-2-fill`、`text`、`add-line` |
| 无后缀图标 | 151 个（如 `a-b`、`ai`、`align-center`、`bold`、`text`），落入变体兜底桶 |
| `info.json` / `metadata.json` | 仍是旧的本项目数据（`samples` 为 `admin-icon`、`categories` 为空），按上面的优先级与校验规则处理 |
| 文件体积 | `icons.json` 约 1.1 MB |

### 3.2 图标条目规范化

```ts
import type { IconifyJSON } from '@iconify/types'
import { getIconData, iconToSVG } from '@iconify/utils'

export interface IconEntry {
  /** 图标名：icons.json 的键（含别名键） */
  name: string
  /** 解析别名后的真实图标名；视觉索引与相似度以它为准 */
  canonical: string
  /** 完整 <svg>（含 viewBox 与变换），渲染与建索引共用同一份 */
  svg: string
  viewBox: string
  /** width / height */
  ratio: number
  categories: string[]
  variant: string | null
}

/** 别名 → 真实图标名；成环或断链时返回 null */
export function resolveCanonical(set: IconifyJSON, name: string): string | null {
  if (set.icons[name])
    return name
  const seen = new Set<string>()
  let current = name
  while (true) {
    if (seen.has(current))
      return null
    seen.add(current)
    const alias = set.aliases?.[current]
    if (!alias)
      return null
    if (set.icons[alias.parent])
      return alias.parent
    current = alias.parent
  }
}

export function buildEntry(
  set: IconifyJSON,
  name: string,
  categories: string[],
  variant: string | null,
): IconEntry | null {
  const canonical = resolveCanonical(set, name)
  if (!canonical)
    return null
  // getIconData：解析别名链、合并 hFlip / vFlip / rotate、补齐根级尺寸默认值
  const data = getIconData(set, name)
  if (!data)
    return null
  // iconToSVG：输出与 Iconify 一致的 viewBox 与 body（含变换）
  const { attributes, body } = iconToSVG(data, { height: '1em' })
  const [, , w, h] = attributes.viewBox.split(/\s+/).map(Number)
  return {
    name,
    canonical,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${attributes.viewBox}" aria-hidden="true">${body}</svg>`,
    viewBox: attributes.viewBox,
    ratio: w / h,
    categories,
    variant,
  }
}
```

别名解析规则：

1. 若 `icons[name]` 存在，`canonical = name`。
2. 否则沿 `aliases[name].parent` 逐级向上，直到命中 `icons` 中的键；用 `Set` 防止环，成环或断链时丢弃该条目。
3. 翻转/旋转按 Iconify 规则合并：`hFlip` / `vFlip` 取异或，`rotate` 累加后对 4 取模。
4. 渲染直接使用 `getIconData` 的结果；`canonical` 只用于**索引去重与相似度归属**（别名与其父图标共享视觉分）。

> **一致性约束**：视觉索引的输入就是这里的 `svg` 字符串（`{ id: canonical, svg }`），保证"页面上看到的形状"与"参与匹配的形状"完全一致。

### 3.3 分类

- 来源：`icons.json.categories`（优先）→ `metadata.json.categories`（回退），结构为 `Record<string, string[]>`。
- 派生 `icon → categories[]` 反查表；分类名按码点升序，附带图标计数。
- 分类中不存在于目录的图标名直接忽略；`categories` 为空或缺失时，**分类行整体隐藏**。

### 3.4 变体（variants）推导

变体没有独立数据源，按以下优先级推导：

1. 若图标集带 Iconify 主题（`icons.json.prefixes` / `suffixes`，其次 `metadata.json` 的同名或 `themes` 字段；键为前缀/后缀、值为显示名），用它生成规则；
2. 否则使用名称约定规则表 `VARIANT_RULES`（可在 `src/data/variants.ts` 调整）。

```ts
export type VariantRule = [label: string, match: string | RegExp]

export interface VariantTheme {
  prefixes?: Record<string, string>
  suffixes?: Record<string, string>
}

/** 名称约定：越具体的规则越靠前，命中第一条即停 */
export const VARIANT_RULES: VariantRule[] = [
  ['Outlined', '-outlined'],
  ['Outline', '-outline'],
  ['Filled', '-filled'],
  ['Fill', '-fill'],
  ['Solid', '-solid'],
  ['Line', '-line'],
  ['Linear', '-linear'],
  ['Regular', '-regular'],
  ['Bold', '-bold'],
  ['Light', '-light'],
  ['Thin', '-thin'],
  ['Duotone', '-duotone'],
  ['Twotone', '-twotone'],
  ['Sharp', '-sharp'],
  ['Rounded', '-rounded'],
  ['Broken', '-broken'],
  ['Alt', '-alt'],
]

export const VARIANT_FALLBACK = 'Regular'

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function resolveVariantRules(theme?: VariantTheme): { rules: VariantRule[], fallback: string } {
  const hasPrefixes = !!theme?.prefixes && Object.keys(theme.prefixes).length > 0
  const hasSuffixes = !!theme?.suffixes && Object.keys(theme.suffixes).length > 0

  if (hasPrefixes || hasSuffixes) {
    const rules: VariantRule[] = []
    let fallback = VARIANT_FALLBACK
    // 更长（更具体）的键优先
    for (const [key, label] of Object.entries(theme!.prefixes ?? {}).sort(([a], [b]) => b.length - a.length)) {
      if (key === '')
        fallback = label
      else
        rules.push([label, new RegExp(`^${escapeRegExp(key)}-`)])
    }
    for (const [key, label] of Object.entries(theme!.suffixes ?? {}).sort(([a], [b]) => b.length - a.length)) {
      if (key === '')
        fallback = label
      else
        rules.push([label, `-${key}`])
    }
    if (rules.length)
      return { rules, fallback }
  }
  return { rules: VARIANT_RULES, fallback: VARIANT_FALLBACK }
}

/** 返回 变体名 → 图标名[]；非空桶少于 2 个时返回 null（不展示变体行） */
export function bucketVariants(
  names: readonly string[],
  theme?: VariantTheme,
): Record<string, string[]> | null {
  const { rules, fallback } = resolveVariantRules(theme)
  const buckets: Record<string, string[]> = {}
  for (const name of names) {
    const hit = rules.find(([, m]) => (typeof m === 'string' ? name.endsWith(m) : m.test(name)))
    const label = hit?.[0] ?? fallback
    ;(buckets[label] ??= []).push(name)
  }
  return Object.keys(buckets).length >= 2 ? buckets : null
}
```

> 当前测试数据自带 `suffixes: { line: "Line", fill: "Fill" }`，变体行展示 **Line / Fill** 两个桶，151 个无后缀图标落入兜底桶（`Regular`，名称可配置）。

### 3.5 目录与默认基准

- `catalog: IconEntry[]`：全部 `icons` 键 + 全部 `aliases` 键，按 `name` **码点升序**排列（唯一规范顺序）。
- `indexByName: Map<string, number>`。
- `canonicalIndex: Map<string, number[]>`：`canonical → catalog 下标[]`（别名与其父图标共享视觉分）。
- **默认基准**：集合信息 `samples` 中**第一个存在于目录**的图标名（`icons.json.info.samples` 优先，回退 `info.json.samples`）；都不存在时取 `catalog[0].name`。当前测试数据下为 `lock-2-line`。

---

## 4. 界面设计

### 4.1 设计原则

1. **单页、单任务**：浏览与检索图标是唯一主任务，所有控件在一屏内可达。
2. **全量可见**：网格永不截断，滚动即见全部；不做"加载更多"。
3. **稳定优先**：悬浮只做高亮，**不重排**；只有显式操作（点击设基准、绘制、切换排序）才改变顺序。
4. **数据驱动**：分类行、变体行、语法面板等在数据不足时自动隐藏，不留空壳。
5. **轻量视觉**：中性色 + 单一强调色，信息密度高但不拥挤。

### 4.2 页面结构

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◆ Admin Icon   1,234 个图标              [中文 | English]  [☀/🌙]  [⚙ 设置]   │ 顶栏 56px（吸顶）
├──────────────────────────────────────────────────────────────────────────────┤
│ [🔍 搜索图标名…                          ]  [? 语法]  [✎ 画图搜索]            │ 搜索行
│  分类   (全部) (Arrows 12) (Buildings 8) (Design 20) …                       │ 有数据才出现
│  变体   (Fill 20) (Line 20) (Regular 20)                                     │ ≥2 个桶才出现
│  排序   [相关度 ▾]    基准 [▣ home-outline ✕]     1,234 个图标 · 匹配 2.1 ms  │ 工具行
├────────────────────────────────────────────────────────┬─────────────────────┤
│  ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢                                      │ 画板（可折叠）       │
│  ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢        图标网格                        │ ┌─────────────────┐ │
│  ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢        悬浮 → 相似图标分级描边           │ │                 │ │
│  ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢                                      │ │   画布 260×260   │ │
│                                                        │ └─────────────────┘ │
│                                                        │ 画笔 橡皮 撤销 重做 清空│
│                                                        │ 索引就绪 · 1,234 · 2.1ms│
└────────────────────────────────────────────────────────┴─────────────────────┘
```

设置页（`#/settings`）：

```
┌──────────────────────────────────────────────┐
│ ← 返回   设置                                 │
├──────────────────────────────────────────────┤
│ 外观                                          │
│   主题   (浅色) (深色) (跟随系统)               │
│   语言   (简体中文) (English)                  │
│ 图标                                          │
│   图标尺寸  ───●──────  24px   [预览 ▣]        │
│ 画图搜索                                      │
│   (•) Hybrid (Default)                        │
│       Combines edge orientation (HOG) and distance-field layout … │
│   ( ) Distance Grid   Matches smoothed ink placement …            │
│   ( ) HOG             Matches spatial edge directions …           │
│   ( ) dHash           Compact 512-bit perceptual hash …           │
│ 重置                                          │
│   [恢复默认设置]                               │
└──────────────────────────────────────────────┘
```

### 4.3 组件清单

| 组件 | 职责 | 关键交互 |
| --- | --- | --- |
| `TopBar` | 品牌、图标总数、语言切换、主题切换、设置入口 | 语言/主题即时生效 |
| `SearchBar` | 搜索输入框 + 清空 + 语法帮助按钮 + 画板开关 | `/` 聚焦、`Esc` 清空 |
| `SyntaxHelp` | 语法面板（6 行） | 点击按钮展开，外部点击/`Esc` 收起 |
| `FilterRail` | 分类 chips、变体 chips | 单击单选，Shift+单击多选 |
| `Toolbar` | 排序切换、基准 chip、统计信息 | 排序下拉；基准 chip 的 ✕ 取消固定 |
| `IconGrid` | 虚拟滚动网格 | 滚动窗口化渲染 |
| `IconCell` | 单个图标单元 | 悬浮 → 相似高亮；点击 → 设为基准 |
| `SketchPanel` | 画板容器、工具条、状态行 | 折叠/展开 |
| `SketchCanvas` | 画布与指针采集 | 画笔/橡皮/撤销/重做/清空 |
| `SettingsView` | 设置页 | 尺寸滑块、算法单选、主题、语言、重置 |
| `EmptyState` | 空态与错误态 | 提供"清空筛选/查询"按钮 |

### 4.4 视觉规范

| 项 | 规范 |
| --- | --- |
| 字体 | 界面 `system-ui`；图标名与代码 `ui-monospace` |
| 间距 | 4 / 8 / 12 / 16 / 24 |
| 圆角 | 控件 8，卡片 12 |
| 网格单元 | `iconSize + 24`（内边距 12），单元间距 8 |
| 图标颜色 | `currentColor`（多色图标保留原色） |
| 焦点 | 2px outline，offset 2px |
| 相关高亮 | 强：`2px` 强调色实线 + 6% 背景；中：`1.5px` 60% 强调色；弱：`1px` 30% 强调色 |
| 悬浮单元 | 背景 `--surface-hover`，底部显示图标名（单行省略） |

设计令牌（`tokens.css`）：

```css
:root {
  --bg: #ffffff;
  --surface: #f6f7f9;
  --surface-hover: #eceef2;
  --border: #e2e5ea;
  --fg: #1f2328;
  --muted: #6b7280;
  --accent: #2f6feb;
  --related-strong: var(--accent);
  --related-medium: color-mix(in srgb, var(--accent) 60%, transparent);
  --related-weak: color-mix(in srgb, var(--accent) 30%, transparent);
}

[data-theme='dark'] {
  --bg: #0d1117;
  --surface: #161b22;
  --surface-hover: #1f2630;
  --border: #2b323c;
  --fg: #e6edf3;
  --muted: #9aa4b2;
  --accent: #5b9bff;
}
```

### 4.5 交互细则

| 场景 | 规则 |
| --- | --- |
| 悬浮图标 | 90ms 防抖后计算相似度；最多高亮 24 个；**不重排**；相似图标右上角显示百分比 |
| 点击图标 | 设为**基准图标**；工具行基准 chip 更新，网格按与它的相似度重排 |
| 再次点击同一图标 / 点 chip 的 ✕ | 取消固定，回到默认基准 |
| 画板有笔画 | 基准自动切换为草图（优先级最高），工具行显示"基准：草图" |
| 键盘 | `/` 聚焦搜索；`Esc` 清空搜索或收起面板；`Ctrl/⌘+Z` 撤销、`Ctrl/⌘+Shift+Z` / `Ctrl+Y` 重做（焦点不在输入框时） |
| 空态 | 查询无匹配 → "没有匹配的图标" + 清空按钮；筛选后为空 → "当前筛选下没有图标" + 重置筛选 |
| 加载态 | 数据加载中显示 6 行骨架网格；索引构建中在工具行显示进度 |
| 错误态 | `dist` 缺失或 JSON 非法 → 全屏错误提示，给出修复命令 |

### 4.6 响应式

| 断点 | 布局 |
| --- | --- |
| `≥ 1024px` | 两栏：网格 + 右侧 320px 画板（可折叠） |
| `< 1024px` | 单栏：画板变为顶部折叠面板 |
| `< 640px` | 顶栏按钮图标化；chips 行横向滚动 |

---

## 5. 功能规则

### 5.1 图标网格

- **全量展示**：不分页、不截断、不分组；滚动到底即见全部。
- **虚拟滚动**：只渲染视口内行 + 上下各 2 行 overscan，滚动容器为页面主体。
- 单元尺寸 = `iconSize + 24`，随设置实时变化并重新计算行列。
- 别名与其父图标都作为独立单元展示。

```ts
export function computeGrid(total: number, width: number, cell: number, gap: number) {
  const cols = Math.max(1, Math.floor((width + gap) / (cell + gap)))
  const rows = Math.ceil(total / cols)
  return { cols, rows, height: rows * (cell + gap) - gap }
}

/** 可见行区间（含 overscan） */
export function visibleRows(scrollTop: number, viewportHeight: number, rowHeight: number, rows: number, overscan = 2) {
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan)
  const end = Math.min(rows, Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan)
  return { start, end }
}
```

### 5.2 排序与基准

**排序模式**（`sort`，仅无搜索时生效；搜索时固定按相关度分段）：

| 模式 | 排序键 | 说明 |
| --- | --- | --- |
| `related`（默认） | 贪心聚类（Leader Clustering） | 阈值 0.9，簇按大小降序；簇内按字母序 |
| `nameAsc` | 名称码点升序 | A→Z |
| `nameDesc` | 名称码点降序 | Z→A |

**基准（anchor）优先级**（仅搜索时使用）：

```
草图（画板有笔画）  >  固定基准（点击图标设定）  >  默认基准（info.samples[0] 或字母序首个）
```

**聚类算法**（无搜索时的相关度排序）：

```
剩余集合 = 全部 canonical 图标
while 剩余集合非空:
    种子 = 剩余集合中第一个
    簇 = { 剩余集合中所有与种子相似度 ≥ 0.9 的图标 }
    剩余集合 -= 簇
按簇大小降序扁平展开
```

- 相似度计算复用 `scoreAll` 的同一口径（向量算法 cosine / dhash 汉明距离），保证与搜索结果可比较。
- 在 `ensureIndex` 完成后异步计算一次（`setTimeout(0)`），结果按算法缓存；切算法时重算。
- 聚类未就绪时临时按字母序展示，避免空白。

**搜索时的相关度定义**（单一排序键）：

```
无文字查询：  relevance(i) = visualScore(i)
有文字查询：  relevance(i) = clamp01(0.5 × textScore(i) + 0.5 × visualScore(i))
```

- `visualScore(i)`：图标 i 与基准的视觉相似度（草图 → `prepareQuery(strokes)`；图标 → `prepareQuery({ index, id })`），由 §6.5 的全量打分得到。
- 文字查询只决定**显示哪些图标**与名称高亮；融合分保证"文字最匹配"与"形状最相似"同时被考虑。
- 索引未就绪时：临时按名称排序，工具行显示"索引构建中 xx%"，就绪后自动重排。
- 切换算法、清空草图、取消固定基准 → 重新打分并重排，**保持滚动位置**。

### 5.3 文字搜索

#### 5.3.1 语法

四种词项模式 + 两种组合规则，语法面板固定展示 6 行：

| 示例 | 含义 | 语义 |
| --- | --- | --- |
| `home outline` | 同时包含 | 空格分隔的词项为 **AND**，每个词项各自模糊匹配 |
| `home \| house` | 任一词 | `\|` 分隔的分支为 **OR**，取并集 |
| `'home` | 精确匹配 | 该词项按**精确子串**匹配（不做模糊扩展）；排序时整词命中得分最高 |
| `^home` | 前缀匹配 | 名称以该词项开头 |
| `home$` | 后缀匹配 | 名称以该词项结尾 |
| `!outline` | 不包含 | 排除包含该词项的图标，对所有分支生效 |

实现方式：使用 `fzf` 的**扩展语法**（`extendedMatch`）统一处理全部 6 种语义，不自行拆分逻辑分支；`casing: 'case-insensitive'`；匹配对象为不含前缀的图标名。

```ts
import { AsyncFzf, asyncExtendedMatch } from 'fzf'

const fzf = new AsyncFzf(names, { casing: 'case-insensitive', match: asyncExtendedMatch })
const hits = await fzf.find(query)   // query 原样传入，含操作符
```

#### 5.3.2 语义预测（`gpu-icons-search`）

- **触发条件**：查询**不含**任何操作符（`'`、`^`、`$`、`!`、`|`）且至少含一个词。含操作符时跳过预测，避免语义扩展破坏精确意图。
- **调用**：`predict(query, { limit: 12, minScore: 0.3, signal })`。
- **后端降级链**：WebGPU → CPU → 静态别名表 → 返回空数组（不报错、不阻塞）。

```ts
import type { Prediction } from 'gpu-icons-search'

type PredictFn = (query: string, signal: AbortSignal) => Promise<Prediction[]>
let loading: Promise<PredictFn> | undefined

async function loadPredictor(): Promise<PredictFn> {
  const { createPredictor, isSupported } = await import('gpu-icons-search')
  if (isSupported()) {
    try {
      const predictor = await createPredictor({ backend: 'webgpu' })
      return (query, signal) => predictor.predict(query, { signal })
    }
    catch {
      // WebGPU 不可用（浏览器支持但无可用 GPU），回退 CPU
    }
  }
  try {
    const predictor = await createPredictor() // 默认 CPU 后端
    return (query, signal) => predictor.predict(query, { signal })
  }
  catch {
    const { loadAliasTable, predictFromTable } = await import('gpu-icons-search/fallback')
    const table = await loadAliasTable()
    return async query => predictFromTable(table, query)
  }
}

export async function predictWords(query: string, signal: AbortSignal): Promise<Prediction[]> {
  loading ??= loadPredictor()
  try {
    const predict = await loading
    return await predict(query, signal)
  }
  catch {
    loading = Promise.resolve(async () => [])
    return []
  }
}
```

- **预测词权重**（低于用户输入的词，且"相关词"低于"纠错/补全"）：

```ts
function predictionWeight(p: Prediction): number {
  return (p.kind === 'related' ? 0.6 : 0.7) + p.score * 0.3
}
```

- **预测词召回**：用 `fzf` 的精确语法 `'<word>` 匹配，避免模糊匹配带来噪声。
- **时序**：输入框内容即时更新；停止输入 200ms 后执行检索；字面结果**先提交**，预测结果随后合并；每次新输入用 `AbortController` 取消上一次未完成的预测。

#### 5.3.3 打分与合并

1. 词项拆分：查询按空白拆词，每个词再按 `-` 拆分（`home-outline` → `home`、`outline`）。
2. 字面词项权重为 `1`；预测词项权重为 `predictionWeight(p)`。
3. 每个图标取**所有词项中的最高分**；并列时**用户输入的词项优先**（先加入者胜）。
4. 命中词（`matchedTerms`）与预测来源（`predictedFrom`）随最高分词项一起保留，用于高亮与提示。
5. 含操作符的查询不使用词项权重，改用 §6.2 的扩展查询打分。

```ts
export interface SearchTerm {
  parts: string[]            // 已按 '-' 拆分
  weight: number             // 0..1
  predictedFrom?: { from: string, word: string, kind: 'related' | 'correction' | 'completion' }
}

export interface IconMatch {
  name: string
  score: number
  matchedTerms: string[]
  predictedFrom?: SearchTerm['predictedFrom']
}

export function rankMatches(
  terms: readonly SearchTerm[],
  recalls: readonly (readonly string[])[],
): Map<string, IconMatch> {
  const best = new Map<string, IconMatch>()
  terms.forEach((term, t) => {
    for (const name of recalls[t]) {
      const score = term.weight * scoreName(name, term.parts)
      const prev = best.get(name)
      if (!prev || score > prev.score)   // 严格大于：先加入的词项（用户输入）并列时胜出
        best.set(name, { name, score, matchedTerms: term.parts, predictedFrom: term.predictedFrom })
    }
  })
  return best
}
```

#### 5.3.4 过滤、高亮与展示

- **显示集合** = （字面召回 ∪ 预测召回）∩ 分类筛选 ∩ 变体筛选；查询为空时 = 全部图标。
- 名称中的命中词分段高亮（大小写不敏感，命中区间可重叠合并）。
- 悬浮图标时的提示条展示：文字得分、视觉相似度（百分比，格式见 §6.9）。
- 结果不分组、不按分数截断。

### 5.4 画图搜索（Draw-to-Search）

#### 5.4.1 画板

- 画布 260×260 CSS px（移动端不超过视口宽度 - 32），设备像素比上限 2。
- 笔画以**归一化坐标 `[0, 1]`** 存储，画布缩放不丢失内容。
- 采集：`pointerdown`（鼠标仅左键）→ `setPointerCapture` → `pointermove`（使用 `getCoalescedEvents()` 补齐采样）→ `pointerup / pointercancel / lostpointercapture` 收尾。
- 相邻采样点归一化距离 `< 0.008` 时丢弃；单笔上限 4096 点。
- 绘制：`requestAnimationFrame` 合并重绘；二次曲线平滑；`lineCap` / `lineJoin` 均为 `round`；线宽 4 CSS px；单点笔画画成圆点。
- 工具：画笔、橡皮、撤销、重做、清空；撤销栈上限 50。
- 快捷键：`Ctrl/⌘+Z` 撤销，`Ctrl/⌘+Shift+Z` 或 `Ctrl+Y` 重做（焦点不在输入框时）。

#### 5.4.2 索引

```ts
// src/sketch/sketch-index.worker.ts
import { registerSketchWorker } from 'sketch-svg-match/worker'
registerSketchWorker()
```

```ts
// src/sketch/index.ts
import type { SketchAlgorithm, SketchIndex } from 'sketch-svg-match'
import { deserializeIndex } from 'sketch-svg-match'
import { createWorkerIndexer } from 'sketch-svg-match/worker'
import SketchWorker from './sketch-index.worker?worker'

const indexer = createWorkerIndexer(() => new SketchWorker())
const cache = new Map<SketchAlgorithm, SketchIndex>()

/** source：[{ id: canonical, svg }]，只收 canonical 图标（去重） */
export async function getSketchIndex(
  source: { id: string, svg: string }[],
  algorithm: SketchAlgorithm,
): Promise<SketchIndex> {
  const cached = cache.get(algorithm)
  if (cached)
    return cached
  const buffer = await indexer.build(source, { algorithm, extractContours: true })
  const index = deserializeIndex(buffer)   // 预计算 L2 范数
  cache.set(algorithm, index)
  return index
}
```

- 索引在**首次需要时**构建（打开画板、首次悬浮或首次设基准），在 Worker 中进行，不阻塞主线程。
- 按算法分别缓存于内存；切换算法时构建新索引（构建期间沿用旧索引的结果直到新索引就绪）。
- Web Worker 不可用时 `createWorkerIndexer` 自动回退主线程同步构建。

#### 5.4.3 匹配与实时刷新

- 查询描述符：`prepareQuery(strokes, { algorithm })`；空笔画返回 `null`。
- 打分：§6.5 `scoreAll(index, query)`，得到与 `index.ids` 对齐的 `Float32Array`。
- 刷新策略：
  | 场景 | 策略 |
  | --- | --- |
  | 绘制中 | 节流 80ms（距上次调度不足则顺延） |
  | 抬笔 / 撤销 / 重做 / 清空 | 立即匹配 |
  | 低端设备（近 5 次平均匹配耗时 > 30ms） | 绘制中不刷新，抬笔后 180ms 防抖再匹配 |
  | 同一时刻仅一个匹配在途 | 新请求排队，完成后只提交最后一次 |
- 状态行：`索引状态（构建中 xx% / 就绪） · 图标数 · 最近一次匹配耗时`。
- 清空草图 → 基准回到图标基准，网格重排。

### 5.5 悬浮相似高亮

- 触发：指针进入某个单元，**90ms 防抖**后计算；指针离开网格立即清除。
- 计算：`prepareQuery({ index, id })`（直接复用索引中该图标的向量，零光栅化）→ `scoreAll`。
- 选取：排除自身，`score ≥ 0.60`，取前 24 个。
- 分级：

  | 级别 | 阈值 | 样式 |
  | --- | --- | --- |
  | 强 | `≥ 0.90` | 2px 强调色描边 + 6% 背景 |
  | 中 | `0.75 – 0.90` | 1.5px 60% 强调色描边 |
  | 弱 | `0.60 – 0.75` | 1px 30% 强调色描边 |

- **不改变网格顺序**；高亮图标右上角显示相似度百分比。
- 缓存：`Map<iconId, 相关项列表>`，LRU 上限 512；索引、算法或筛选变化时清空。
- 索引未就绪时不做高亮（不降级为名称相似）。

### 5.6 分类与变体筛选

- 两个维度各自一行 chips，首个为"全部"。
- **同一维度内多选为并集；分类与变体之间为交集。**
- 单击 = 单选（再次点击已选中的唯一项即取消）；`Shift + 单击` = 多选切换。
- chip 上显示该维度内的图标数；计数随另一维度筛选变化。
- 筛选与搜索、排序**正交**：筛选决定显示集合，排序决定顺序。
- 状态同步到 URL（§5.10）。

### 5.7 设置页

| 分组 | 项 | 规则 |
| --- | --- | --- |
| 外观 | 主题 | `light` / `dark` / `system`（默认 `system`） |
| 外观 | 语言 | `zh-CN` / `en`（默认按 `navigator.language` 判断） |
| 图标 | 图标尺寸 | 滑块，`min 16`、`max 128`、`step 4`、**默认 24**；实时作用于网格并持久化 |
| 画图搜索 | 匹配算法 | 四选一，默认 `hybrid`；切换后重建索引并重新打分 |
| 重置 | 恢复默认设置 | 主题 `system`、语言自动、尺寸 24、算法 `hybrid` |

四种算法卡片文案（原文）：

| 值 | 名称 | 描述 |
| --- | --- | --- |
| `hybrid` | Hybrid (Default) | Combines edge orientation (HOG) and distance-field layout across stroked and filled sets. |
| `distance-grid` | Distance Grid | Matches smoothed ink placement; tolerant to small position shifts. |
| `hog` | HOG | Matches spatial edge directions; strongest on clean stroked sets. |
| `dhash` | dHash | Compact 512-bit perceptual hash; fastest and smallest index. |

尺寸取值与校验：

```ts
export const ICON_SIZE = { min: 16, max: 128, step: 4, default: 24 } as const

export function clampIconSize(size: number): number {
  return Math.min(ICON_SIZE.max, Math.max(ICON_SIZE.min, Math.round(size)))
}

export function parseIconSize(raw: string | null | undefined): number {
  const n = Number(raw)
  return raw && Number.isFinite(n) ? clampIconSize(n) : ICON_SIZE.default
}
```

### 5.8 国际化（`vue-i18n`）

使用 `vue-i18n@11` 的 Composition API 模式，不自建 i18n。

```ts
// src/i18n/index.ts
import { createI18n } from 'vue-i18n'
import en from '../locales/en'
import zhCN from '../locales/zh-CN'

export type Locale = 'zh-CN' | 'en'

export function resolveLocale(setting: 'auto' | Locale): Locale {
  if (setting !== 'auto')
    return setting
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en'
}

export const i18n = createI18n({
  legacy: false,          // Composition API 模式
  globalInjection: true,  // 模板中可用 $t
  locale: resolveLocale('auto'),
  fallbackLocale: 'en',
  messages: { 'zh-CN': zhCN, en },
})
```

- 文案文件：`src/locales/zh-CN.ts`、`src/locales/en.ts`，导出**同构的嵌套对象**（键路径一致）。示例：

```ts
// src/locales/en.ts（节选）
export default {
  app: { title: 'Admin Icon', icons: '{count} icons' },
  search: {
    placeholder: 'Search icon names…',
    syntax: {
      both: 'both words',
      either: 'either word',
      exact: 'exact match',
      start: 'starts with',
      end: 'ends with',
      not: 'does not contain',
    },
  },
  settings: {
    iconSize: 'Icon size',
    matcher: {
      title: 'Draw-to-Search',
      'hybrid': 'Combines edge orientation (HOG) and distance-field layout across stroked and filled sets.',
      'distance-grid': 'Matches smoothed ink placement; tolerant to small position shifts.',
      hog: 'Matches spatial edge directions; strongest on clean stroked sets.',
      dhash: 'Compact 512-bit perceptual hash; fastest and smallest index.',
    },
  },
  pwa: { update: 'New version available', offlineReady: 'Ready to work offline', reload: 'Reload', close: 'Close' },
}
```

- 组件内使用 `const { t, locale } = useI18n()`；参数插值用命名占位（`t('app.icons', { count })`）。
- 切换语言：`locale.value = next`，即时生效；同步 `document.documentElement.lang` 并写入设置持久化。
- 默认语言：`navigator.language` 以 `zh` 开头 → `zh-CN`，否则 `en`。
- 全部界面文案（含四种算法的名称与描述、语法面板 6 行、PWA 提示）必须走 `t()`；缺失键回退英文。
- 数字与百分比格式固定（百分比见 §6.9），不随语言变化。
- 不使用 SFC 自定义块 `<i18n>`，因此无需 `@intlify/unplugin-vue-i18n`。

### 5.9 主题

- `<html data-theme="light|dark">`，CSS 变量见 §4.4。
- `system` 模式跟随 `prefers-color-scheme` 并监听其变化。
- 图标颜色使用 `currentColor`；画板线条颜色取 `--fg`，辅助线取 `--border`。
- 切换无闪烁（变量切换，不重载）。

### 5.10 路由与 URL（`vue-router`）

```ts
// src/router/index.ts
import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),   // hash 模式 + 部署基础路径 /admin-icon/
  routes: [
    { path: '/', name: 'browse', component: () => import('../views/BrowseView.vue') },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
```

| 路由 | 页面 | 内容 |
| --- | --- | --- |
| `#/` | 图标浏览（主页面） | 网格、搜索、筛选、画板 |
| `#/settings` | 设置页 | 主题、语言、图标尺寸、匹配算法、重置 |

- 路由组件懒加载；`App.vue` 放置 `<RouterView />`；顶栏设置入口用 `<RouterLink to="/settings">`，设置页"返回"用 `<RouterLink to="/">`。
- 选用 hash 模式：部署到 `/admin-icon/` 子路径无需服务器重写规则；基础路径取 `import.meta.env.BASE_URL`（即 `/admin-icon/`），保证直接刷新 `#/settings` 不会 404。
- 未匹配路径统一重定向到浏览页。

**查询参数**（`#/…?key=value`，与路由无关）：

| 参数 | 含义 | 示例 |
| --- | --- | --- |
| `q` | 搜索词（原样，含操作符） | `q=^home` |
| `category` | 分类多选，逗号分隔 | `category=Arrows,Design` |
| `variant` | 变体多选，逗号分隔 | `variant=Fill,Line` |
| `sort` | 无搜索时的排序：`related`（默认）/ `nameAsc` / `nameDesc` | `sort=nameDesc` |
| `anchor` | 固定基准图标名 | `anchor=home-outline` |

- 状态变更用 `router.replace({ query })`（不堆积历史记录）；解析失败回退默认值。
- 路由切换时保留查询参数（从设置页返回浏览页不丢失搜索与筛选）。
- 草图**不进入 URL**。

**设置持久化**：`localStorage['admin-icon-playground:settings']`

```json
{ "version": 1, "theme": "system", "locale": "auto", "iconSize": 24, "sketchAlgorithm": "hybrid" }
```

读取时校验 `version`、枚举值与尺寸范围，非法值回退默认。

### 5.11 PWA（本地可用）

配置见 §2.8，本节定义行为规则。

**注册**：`ReloadPrompt.vue` 使用 `virtual:pwa-register/vue` 的 `useRegisterSW()`，应用挂载后注册 Service Worker。

```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { t } = useI18n()
const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW()

function close() {
  offlineReady.value = false
  needRefresh.value = false
}
</script>

<template>
  <div v-if="offlineReady || needRefresh" class="pwa-toast" role="alert">
    <span>{{ needRefresh ? t('pwa.update') : t('pwa.offlineReady') }}</span>
    <button v-if="needRefresh" @click="updateServiceWorker(true)">
      {{ t('pwa.reload') }}
    </button>
    <button @click="close">
      {{ t('pwa.close') }}
    </button>
  </div>
</template>
```

**更新策略**：`registerType: 'prompt'`。有新版本时不自动刷新，弹出提示由用户决定，避免丢失画板内容与搜索状态；点击"刷新"后 `updateServiceWorker(true)` 重新加载页面。

**缓存策略**：

| 资源 | 策略 | 说明 |
| --- | --- | --- |
| 应用外壳（`index.html`、JS、CSS、PNG/ICO/SVG、字体） | 预缓存 | 构建期生成清单，内容哈希变化才更新 |
| 图标数据 | 预缓存 | 已内联在主 chunk 中，随应用外壳一起缓存 |
| 语义模型 `model.bin`、别名表 `aliases.json` | 运行时 `CacheFirst`，30 天、最多 8 项 | 懒加载，不进预缓存清单，避免拖慢首次安装 |
| 旧版本缓存 | `cleanupOutdatedCaches: true` | 新版本激活时清理 |

**离线能力矩阵**：

| 能力 | 首次访问后离线可用 | 依赖 |
| --- | --- | --- |
| 图标网格、分类/变体筛选、排序 | ✅ | 预缓存的应用外壳与图标数据 |
| 文字搜索（名称匹配） | ✅ | 同上 |
| 画图搜索、相似高亮、基准排序 | ✅ | 索引在本地构建，不依赖网络 |
| 语义预测词 | ✅（首次联网使用后） | 模型权重与别名表命中运行时缓存；从未联网使用过则无预测词，不影响字面搜索 |
| 设置持久化 | ✅ | `localStorage` |

**开发期**：`devOptions.enabled = false`，开发服务器不注册 Service Worker，避免缓存干扰 HMR；PWA 行为只在 `vp build` + `vp preview` 下验证。

**验证步骤**：

1. `vp build && vp preview`，用 Chrome / Edge 打开 `http://localhost:4173/admin-icon/` 并等待"已可离线使用"提示；
2. DevTools → Application → Service Workers 确认已激活，Manifest 无报错；
3. 勾选 Offline 后刷新页面：网格、搜索、画图搜索、设置均可用；
4. 修改源码后重新构建并刷新：出现"有新版本"提示，点击后加载新版本；
5. 地址栏出现安装入口，可安装为独立窗口应用。

---

## 6. 关键算法（完整定义）

### 6.1 `scoreName`：名称与词项的贴合度

规则：整词命中 > 词首命中 > 词中命中 > 仅模糊命中；名称中未被任何词项覆盖的词会拉低分数；命中第一个词额外加分。

```ts
const DASH = 45 // '-'

/**
 * 名称与词项的贴合度，0..1。
 * - 词项与名称中的某个词完全相等：1；词首命中：0.7；词中命中：0.3；完全找不到：0.1
 * - 名称中未被覆盖的词越多，分数越低
 * - 命中名称的第一个词时乘 1，否则乘 0.95
 */
export function scoreName(name: string, parts: readonly string[]): number {
  const start = name.indexOf(':') + 1            // 兼容带前缀的名称
  let words = 1
  for (let i = start; i < name.length; i++) {
    if (name.charCodeAt(i) === DASH)
      words++
  }

  let total = 0
  let first = false
  let matched = 0        // 已覆盖的词位（位图）
  let count = 0

  for (const part of parts) {
    let best = 0
    let bestPosition = -1
    let position = name.indexOf(part, start)
    while (position >= 0) {
      const end = position + part.length
      const atStart = position === start || name.charCodeAt(position - 1) === DASH
      const atEnd = end === name.length || name.charCodeAt(end) === DASH
      const quality = atStart ? (atEnd ? 1 : 0.7) : 0.3
      if (quality > best) {
        best = quality
        bestPosition = position
        if (best === 1)
          break
      }
      position = name.indexOf(part, position + 1)
    }
    if (bestPosition < 0) {
      total += 0.1            // 只在模糊层面命中
      continue
    }
    total += best
    if (bestPosition === start)
      first = true
    let word = 0
    for (let i = start; i < bestPosition; i++) {
      if (name.charCodeAt(i) === DASH)
        word++
    }
    const bit = 1 << (word % 31)
    if (!(matched & bit)) {
      matched |= bit
      count++
    }
  }

  const extra = words - count
  return total / parts.length / (1 + extra * 0.5) * (first ? 1 : 0.95)
}
```

### 6.2 `scoreExtendedQuery`：含操作符查询的打分

fzf 负责"是否命中"，这里只负责"命中后排多前"：去掉操作符与被排除的词项，对每个 `|` 分支取正向词项打分，取最优分支；只含过滤词的分支记 1 分。

```ts
export function scoreExtendedQuery(
  name: string,
  query: string,
): { score: number, matchedTerms: string[] } {
  const alternatives = query.toLowerCase().split('|').map(a => a.trim()).filter(Boolean)
  if (!alternatives.length)
    return { score: 1, matchedTerms: [] }

  let bestScore = -1
  let bestTerms: string[] = []
  let hadFilterOnlyAlt = false

  for (const alt of alternatives) {
    const tokens = alt.split(/\s+/).filter(Boolean)
    const positiveParts: string[] = []
    let hasPrefixOrNegation = false

    for (const raw of tokens) {
      if (raw.startsWith('!')) {           // 排除词不参与打分
        hasPrefixOrNegation = true
        continue
      }
      let cleaned = raw.replace(/^['^]+/, '').replace(/\$+$/, '')
      if (!cleaned)
        continue
      const colon = cleaned.indexOf(':')
      if (colon >= 0) {                    // 兼容 prefix:name 写法
        hasPrefixOrNegation = true
        cleaned = cleaned.slice(colon + 1)
      }
      if (!cleaned)
        continue
      for (const piece of cleaned.split('-')) {
        if (piece)
          positiveParts.push(piece)
      }
    }

    if (!positiveParts.length) {
      if (hasPrefixOrNegation)
        hadFilterOnlyAlt = true
      continue
    }

    const score = scoreName(name, positiveParts)
    if (score > bestScore) {
      bestScore = score
      bestTerms = positiveParts
    }
  }

  if (bestScore >= 0)
    return { score: bestScore, matchedTerms: bestTerms }
  if (hadFilterOnlyAlt)
    return { score: 1, matchedTerms: [] }
  return { score: 0, matchedTerms: [] }
}
```

### 6.3 融合分

```ts
export function combineScores(textScore: number, visualScore: number): number {
  return Math.max(0, Math.min(1, (textScore + visualScore) * 0.5))
}
```

### 6.4 高亮分段

```ts
export interface Segment { text: string, match: boolean }

/** 提取正向词项：去掉操作符与排除词，按 '-' 拆分，去重 */
export function extractHighlightTerms(query: string): string[] {
  const terms: string[] = []
  const seen = new Set<string>()
  for (const raw of query.trim().toLowerCase().split(/[\s|]+/)) {
    if (!raw || raw.startsWith('!'))
      continue
    let cleaned = raw.replace(/^['^]+/, '').replace(/\$+$/, '')
    const colon = cleaned.indexOf(':')
    if (colon >= 0)
      cleaned = cleaned.slice(colon + 1)
    for (const part of cleaned.split('-')) {
      if (part && !seen.has(part)) {
        seen.add(part)
        terms.push(part)
      }
    }
  }
  return terms
}

/** 把文本切成命中/未命中片段，区间重叠时合并 */
export function splitHighlightSegments(text: string, terms: readonly string[]): Segment[] {
  if (!text || !terms.length)
    return [{ text, match: false }]

  const lower = text.toLowerCase()
  const spans: [number, number][] = []
  for (const raw of terms) {
    const term = raw.toLowerCase()
    if (!term)
      continue
    let pos = lower.indexOf(term)
    while (pos >= 0) {
      spans.push([pos, pos + term.length])
      pos = lower.indexOf(term, pos + term.length)
    }
  }
  if (!spans.length)
    return [{ text, match: false }]

  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const merged: [number, number][] = [spans[0]]
  for (let i = 1; i < spans.length; i++) {
    const [s, e] = spans[i]
    const last = merged[merged.length - 1]
    if (s <= last[1])
      last[1] = Math.max(last[1], e)
    else
      merged.push([s, e])
  }

  const out: Segment[] = []
  let cursor = 0
  for (const [s, e] of merged) {
    if (s > cursor)
      out.push({ text: text.slice(cursor, s), match: false })
    out.push({ text: text.slice(s, e), match: true })
    cursor = e
  }
  if (cursor < text.length)
    out.push({ text: text.slice(cursor), match: false })
  return out
}
```

### 6.5 视觉全量打分 `scoreAll`

对索引中**全部**图标打分（不截断 top-K），输出与 `index.ids` 对齐的 `Float32Array`：

- 向量算法（`hybrid` / `distance-grid` / `hog`）：余弦相似度映射到 `[0, 1]`，`sim = (cos + 1) / 2`；
- `dhash`：按位汉明距离映射，`sim = 1 - hamming / (dims × 8)`；
- 范数 `< 1e-8` 的条目视为无效，跳过（分数保持 0）。

```ts
import type { PreparedQuery, SketchIndex } from 'sketch-svg-match'

const POPCOUNT = new Uint8Array(256)
for (let i = 0; i < 256; i++)
  POPCOUNT[i] = (i & 1) + POPCOUNT[i >> 1]

export function scoreAll(index: SketchIndex, query: PreparedQuery): Float32Array {
  const { ids, dims, algorithm } = index
  const out = new Float32Array(ids.length)
  if (algorithm !== query.algorithm || dims !== query.dims)
    return out

  if (algorithm === 'dhash') {
    const vecs = index.vectors as Uint8Array
    const q = query.vectors as Uint8Array
    const inv = 1 / (dims * 8)
    for (let i = 0; i < ids.length; i++) {
      const base = i * dims
      let diff = 0
      for (let j = 0; j < dims; j++)
        diff += POPCOUNT[q[j] ^ vecs[base + j]]
      out[i] = 1 - diff * inv
    }
    return out
  }

  const vecs = index.vectors as Int8Array
  const norms = index.norms!
  const q = query.vectors as Int8Array
  const qNorm = query.norms?.[0] ?? 0
  if (qNorm < 1e-8)
    return out
  const invQ = 1 / qNorm
  for (let i = 0; i < ids.length; i++) {
    const norm = norms[i]
    if (norm < 1e-8)
      continue
    const base = i * dims
    let dot = 0
    for (let j = 0; j < dims; j++)
      dot += q[j] * vecs[base + j]
    out[i] = (dot * invQ / norm + 1) * 0.5
  }
  return out
}
```

> 本项目不启用 `mirror` / `rotate` 变体，`query.variantCount` 恒为 1；若启用，需对每个变体取最大相似度。

**索引 → 目录的映射**：`index.ids[i]` 为 `canonical` 名；通过 `canonicalIndex` 把分数回填到目录条目（别名与其父图标共享同一分数）。

### 6.6 橡皮擦：胶囊扫掠裁剪

橡皮从 `from` 扫到 `to` 扫过的区域是"矩形 + 两端半圆"的胶囊。对每条笔画的每条线段：

1. 变换到橡皮坐标系（x 轴沿扫掠方向，原点在 `from`）；
2. 分别求线段与**起始圆**、**中部矩形**、**终止圆**的相交参数区间；
3. 取三者并集得到被擦除的参数区间 `[start, end]`；
4. 保留区间外的部分，必要时把笔画拆成前后两段。

```ts
import type { Stroke, StrokePoint } from 'sketch-svg-match'

type Interval = [start: number, end: number]

/** 线段在轴向 [min, max] 内的参数区间 */
function axisInterval(start: number, delta: number, min: number, max: number): Interval | null {
  if (delta === 0)
    return start > min && start < max ? [0, 1] : null
  const enter = (min - start) / delta
  const exit = (max - start) / delta
  return [Math.max(0, Math.min(enter, exit)), Math.min(1, Math.max(enter, exit))]
}

/** 线段与圆（圆心在原点）的参数区间 */
function circleInterval(x: number, y: number, dx: number, dy: number, radius: number): Interval | null {
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0)
    return x * x + y * y < radius * radius ? [0, 1] : null
  const projection = -(x * dx + y * dy) / lenSq
  const cross = x * dy - y * dx
  const halfSpanSq = (radius * radius - cross * cross / lenSq) / lenSq
  if (halfSpanSq <= 0)
    return null
  const halfSpan = Math.sqrt(halfSpanSq)
  return [Math.max(0, projection - halfSpan), Math.min(1, projection + halfSpan)]
}

function lerp(a: StrokePoint, b: StrokePoint, t: number): StrokePoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

/** 没有任何笔画被擦到时返回原数组（引用相等），便于跳过重绘与重算 */
export function eraseStrokes(
  strokes: readonly Stroke[],
  from: StrokePoint,
  to: StrokePoint,
  radius: number,
): Stroke[] {
  const travelX = to.x - from.x
  const travelY = to.y - from.y
  const length = Math.hypot(travelX, travelY)
  const cos = length ? travelX / length : 1
  const sin = length ? travelY / length : 0

  function erasedInterval(a: StrokePoint, b: StrokePoint): Interval | null {
    const ox = a.x - from.x
    const oy = a.y - from.y
    const x = ox * cos + oy * sin
    const y = oy * cos - ox * sin
    const dx = (b.x - a.x) * cos + (b.y - a.y) * sin
    const dy = (b.y - a.y) * cos - (b.x - a.x) * sin

    const startCap = circleInterval(x, y, dx, dy, radius)
    if (!length)
      return startCap && startCap[0] < startCap[1] ? startCap : null

    const along = axisInterval(x, dx, 0, length)
    const across = axisInterval(y, dy, -radius, radius)
    const middle: Interval | null = along && across
      ? [Math.max(along[0], across[0]), Math.min(along[1], across[1])]
      : null
    const endCap = circleInterval(x - length, y, dx, dy, radius)

    let start = 1
    let end = 0
    for (const iv of [startCap, middle, endCap]) {
      if (iv && iv[0] < iv[1]) {
        start = Math.min(start, iv[0])
        end = Math.max(end, iv[1])
      }
    }
    return start < end ? [start, end] : null
  }

  let changed = false
  const remaining = strokes.flatMap((stroke) => {
    const pts = stroke.points
    if (pts.length <= 1) {
      if (pts.length && erasedInterval(pts[0], pts[0])) {
        changed = true
        return []
      }
      return [stroke]
    }

    let clipped = false
    let fragment: StrokePoint[] = [pts[0]]
    const fragments: Stroke[] = []
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]
      const b = pts[i]
      const iv = erasedInterval(a, b)
      if (!iv) {
        if (!fragment.length)
          fragment.push(a)
        fragment.push(b)
        continue
      }
      clipped = true
      const [s, e] = iv
      if (s > 0) {
        if (!fragment.length)
          fragment.push(a)
        fragment.push(lerp(a, b, s))
      }
      if (fragment.length > 1)
        fragments.push({ ...stroke, points: fragment })
      fragment = e < 1 ? [lerp(a, b, e), b] : []
    }

    if (!clipped)
      return [stroke]
    if (fragment.length > 1)
      fragments.push({ ...stroke, points: fragment })
    changed = true
    return fragments
  })

  return changed ? remaining : (strokes as Stroke[])
}
```

裁剪半径（归一化坐标）：`radius = 线宽 / 画布边长`。

### 6.7 变体分桶

见 §3.4（`resolveVariantRules` + `bucketVariants`）。

### 6.8 虚拟网格

见 §5.1（`computeGrid` + `visibleRows`）。

### 6.9 百分比格式化

```ts
export function formatPercent(score: number): string {
  const v = Math.max(0, Math.min(1, score)) * 100
  if (v >= 99.95)
    return '100%'
  const s = v.toFixed(1)
  return s.endsWith('.0') ? `${s.slice(0, -2)}%` : `${s}%`
}
```

---

## 7. 第三方 API 速查

### 7.1 `gpu-icons-search`

```ts
type Backend = 'webgpu' | 'cpu'
type PredictionKind = 'completion' | 'correction' | 'related'
interface Prediction { word: string, score: number, from: string, kind: PredictionKind }

interface PredictorOptions { weights?: ArrayBuffer | URL | string, backend?: Backend, device?: GPUDevice }
interface PredictOptions { limit?: number /* 12 */, minScore?: number /* 0.3 */, signal?: AbortSignal }
interface Predictor {
  predict: (query: string, options?: PredictOptions) => Promise<Prediction[]>
  readonly vocabulary: readonly string[]
  readonly backend: Backend
  dispose: () => void
}

function isSupported(): boolean
function createPredictor(options?: PredictorOptions): Promise<Predictor>
function predict(query: string, options?: PredictOptions): Promise<Prediction[]>  // 共享 CPU 预测器

// gpu-icons-search/fallback
type AliasTable = Record<string, string[]>
function loadAliasTable(url?: URL | string): Promise<AliasTable>
function predictFromTable(table: AliasTable, query: string, limit?: number): Prediction[]
```

- 权重文件约 0.9 MB、别名表约 0.25 MB，通过 `new URL('./model.bin' | './aliases.json', import.meta.url)` 在运行时拉取；打包时确保这些静态资源可被解析。
- CPU 后端单次调用约 1–8 ms，会阻塞调用线程；必要时可整体放入 Worker。

### 7.2 `sketch-svg-match`

```ts
type SketchAlgorithm = 'hybrid' | 'distance-grid' | 'hog' | 'dhash'

interface StrokePoint { x: number, y: number }
interface Stroke { points: readonly StrokePoint[], width?: number }
type StrokeInput = Stroke | readonly StrokePoint[] | readonly (readonly [number, number])[]

interface IconSvgInput { id: string, body: string, width?: number, height?: number, left?: number, top?: number }
interface SvgStringInput { id: string, svg: string }
type IndexSource = IconifyJSONLike | readonly (SvgStringInput | IconSvgInput)[] | Readonly<Record<string, string>>

interface SketchIndex {
  readonly algorithm: SketchAlgorithm
  readonly dims: number
  readonly ids: readonly string[]
  readonly vectors: Int8Array | Uint8Array   // 向量算法 Int8；dhash 为按位打包的 Uint8
  readonly norms?: Float32Array              // 向量算法的 L2 范数
}

interface PreparedQuery {
  readonly algorithm: SketchAlgorithm
  readonly dims: number
  readonly variantCount: number
  readonly vectors: Int8Array | Uint8Array
  readonly norms?: Float32Array
}

interface SketchMatch { id: string, score: number }

interface CreateIndexOptions { algorithm?: SketchAlgorithm, includePrefix?: boolean, extractContours?: boolean, onProgress?: (done: number, total: number) => void }
interface MatchOptions { limit?: number, mirror?: boolean, rotate?: boolean, filterIds?: ReadonlySet<string>, excludeIds?: ReadonlySet<string>, minScore?: number }
interface PrepareQueryOptions { algorithm?: SketchAlgorithm, mirror?: boolean, rotate?: boolean }

function createIndex(source: IndexSource, options?: CreateIndexOptions): SketchIndex
function prepareQuery(query: readonly StrokeInput[] | string | SvgQueryInput | { index: SketchIndex | readonly SketchIndex[], id: string }, options?: PrepareQueryOptions): PreparedQuery | null
function match(index: SketchIndex | readonly SketchIndex[], query: MatchQuery, options?: MatchOptions): SketchMatch[]
function matchById(index: SketchIndex | readonly SketchIndex[], id: string, options?: Pick<MatchOptions, 'limit' | 'minScore' | 'filterIds' | 'excludeIds'>): SketchMatch[]
function mergeMatches(a: readonly SketchMatch[], b: readonly SketchMatch[], limit: number): SketchMatch[]
function mergeIndexes(indexes: readonly SketchIndex[]): SketchIndex
function filterIndex(index: SketchIndex, predicate: (id: string, idx: number) => boolean): SketchIndex
function serializeIndex(index: SketchIndex): ArrayBuffer
function deserializeIndex(input: ArrayBuffer | ArrayBufferView): SketchIndex
function isSketchIndexBuffer(input: ArrayBuffer | ArrayBufferView): boolean

// sketch-svg-match/worker
function registerSketchWorker(scope?): void
function createWorkerIndexer(createWorker: () => SketchWorkerLike): {
  build: (source: IndexSource, options?: Omit<CreateIndexOptions, 'onProgress'>) => Promise<ArrayBuffer>
  dispose: () => void
}
```

算法参数：

| 算法 | 维度 | 每图标存储 | 打分 | 特点 |
| --- | ---: | --- | --- | --- |
| `hybrid`（默认） | 164 | 164 B（Int8） | 余弦 | HOG（4×4×8 方向）+ 6×6 软距离场，描边与填充图标兼顾 |
| `hog` | 128 | 128 B（Int8） | 余弦 | 边缘方向与精细几何结构 |
| `distance-grid` | 144 | 144 B（Int8） | 余弦 | 12×12 距离场，对手绘抖动与偏移更宽容 |
| `dhash` | 64 | 64 B（512 bit） | 汉明 | 体积最小、扫描最快 |

处理管线（库内部）：SVG / 笔画 → 32×32 墨迹位图 → 裁剪到墨迹包围盒并居中缩放 → 3×3 形态学梯度提取轮廓（`extractContours`，默认开启，使填充图标与手绘线条处于同一视觉域）→ 特征提取并量化到 `Int8`（或 512 bit 哈希）→ 匹配。

`SKM1` 二进制索引格式：`[0..3] uint32 'SKM1'`、`[4] uint8 版本`、`[5] uint8 算法码`、`[6..7] uint16 dims`、`[8..11] uint32 图标数`、`[12..15] uint32 ID 区字节长度`、`[16..] UTF-8 换行分隔的 ID（4 字节对齐）`、其后为连续向量区。

### 7.3 `fzf`

```ts
class Fzf<L extends ReadonlyArray<any>> { constructor(list: L, options?); find(query: string): FzfResultItem<ArrayElement<L>>[] }
class AsyncFzf<L extends ReadonlyArray<any>> { constructor(list: L, options?); find(query: string): Promise<FzfResultItem<ArrayElement<L>>[]> }

function basicMatch / extendedMatch          // 同步
function asyncBasicMatch / asyncExtendedMatch // 异步

interface BaseOptions { limit, selector, casing: 'smart-case' | 'case-sensitive' | 'case-insensitive', normalize, fuzzy: 'v1' | 'v2' | false, tiebreakers, sort }
interface FzfResultItem<U> { item: U, positions: Set<number>, score: number, start: number, end: number }
```

扩展语法（`extendedMatch`）：空格 = AND，`|` = OR，`!` 前缀 = 排除，`^` 前缀 = 开头，`$` 后缀 = 结尾，`'` 前缀 = 精确子串。

### 7.4 `@iconify/utils`

```ts
function getIconData(icons: IconifyJSON, name: string): ExtendedIconifyIcon | null
function iconToSVG(icon: IconifyIcon, customisations?: { width?, height?, hFlip?, vFlip?, rotate? }): {
  attributes: { width?: string, height?: string, viewBox: string }
  viewBox: { left: number, top: number, width: number, height: number }
  body: string
}
```

### 7.5 `code-inspector-plugin`

```ts
import { codeInspectorPlugin } from 'code-inspector-plugin'
codeInspectorPlugin({ bundler: 'vite', showSwitch?: boolean })
```

### 7.6 `vue-router`

```ts
import { createRouter, createWebHashHistory } from 'vue-router'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'

const router = createRouter({ history: createWebHashHistory(import.meta.env.BASE_URL), routes })
router.replace({ query })            // 同步查询参数，不堆积历史
route.query.q                        // 读取查询参数（值为 string | string[] | undefined）
```

- v5 对 v4 用户无破坏性变更（未使用文件式路由时直接升级即可）。
- `createWebHashHistory(base?)` 适用于无法配置服务端重写的部署；`base` 传入 `import.meta.env.BASE_URL`（`/admin-icon/`）。

### 7.7 `vue-i18n`

```ts
import { createI18n, useI18n } from 'vue-i18n'

const i18n = createI18n({ legacy: false, globalInjection: true, locale, fallbackLocale: 'en', messages })
const { t, locale } = useI18n()
t('app.icons', { count })            // 命名插值
locale.value = 'en'                  // 切换语言，即时生效
```

### 7.8 `vite-plugin-pwa`

```ts
import { VitePWA } from 'vite-plugin-pwa'
import { useRegisterSW } from 'virtual:pwa-register/vue'

VitePWA({ registerType: 'prompt', injectRegister: false, manifest, workbox, devOptions })
const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW()
await updateServiceWorker(true)      // 重新加载并启用新版本
```

- 类型声明：`/// <reference types="vite-plugin-pwa/vue" />`。
- `registerType` 默认即 `'prompt'`；`generateSW` 策略下 `workbox.cleanupOutdatedCaches` 默认开启。
- `workbox.maximumFileSizeToCacheInBytes` 默认 2 MiB，超过该体积的产物不会进入预缓存清单。

---

## 8. 状态模型

```ts
import type { Prediction, SketchAlgorithm, SketchIndex, Stroke } from 'sketch-svg-match'
import type { IconEntry } from './data/catalog'

interface Settings {
  version: 1
  theme: 'light' | 'dark' | 'system'
  locale: 'auto' | 'zh-CN' | 'en'
  iconSize: number
  sketchAlgorithm: SketchAlgorithm
}

interface AppState {
  /** 规范化目录（名称码点升序） */
  catalog: IconEntry[]
  filters: { categories: string[], variants: string[] }
  query: string                       // 已生效的查询（防抖后）
  draft: string                       // 输入框内容（即时）
  /** 无搜索时的排序；搜索时固定按相关度分段 */
  sort: 'related' | 'nameAsc' | 'nameDesc'
  anchor:
    | { kind: 'sketch' }
    | { kind: 'icon', name: string, pinned: boolean }
  /** 与 catalog 对齐的分数；null 表示尚未计算 */
  scores: { text: Float32Array | null, visual: Float32Array | null }
  hover: { name: string | null, related: { index: number, score: number, tier: 'strong' | 'medium' | 'weak' }[] }
  sketch: {
    open: boolean
    strokes: Stroke[]
    tool: 'pen' | 'eraser'
    algorithm: SketchAlgorithm
    index: SketchIndex | null
    indexStatus: 'idle' | 'building' | 'ready' | 'error'
    progress: number                  // 0..1
    lastMatchMs: number | null
  }
  predictions: Prediction[]
  settings: Settings
  /** PWA 提示状态（由 useRegisterSW 提供） */
  pwa: { needRefresh: boolean, offlineReady: boolean }
}

/** 路由状态由 vue-router 持有：route.name（browse / settings）与 route.query */
```

**派生数据流**：

```mermaid
flowchart LR
  A[根 dist/*.json] -->|虚拟模块| B[校验 + 规范化]
  B --> C[catalog 目录]
  C --> D[分类 / 变体分桶]
  C --> E[fzf 名称匹配]
  C --> F[SVG 字符串]
  E --> G[文字分 text]
  H[gpu-icons-search] -->|预测词| E
  F --> I[Worker 构建视觉索引]
  I --> J[全量打分 scoreAll]
  K[画板笔画 / 基准图标] --> J
  J --> L[视觉分 visual]
  G --> M[融合与排序]
  L --> M
  D --> N[显示集合]
  M --> O[网格渲染]
  N --> O
```

**基准决策**：

```mermaid
flowchart TD
  S[需要排序] --> Q{画板有笔画?}
  Q -- 是 --> A[基准 = 草图]
  Q -- 否 --> P{已固定基准图标?}
  P -- 是 --> B[基准 = 该图标]
  P -- 否 --> D[基准 = info.samples 0 或字母序首个]
  A --> R[scoreAll 全量打分]
  B --> R
  D --> R
  R --> T{有文字查询?}
  T -- 否 --> U[relevance = visual]
  T -- 是 --> V[relevance = 0.5 text + 0.5 visual]
  U --> W[降序排序，并列按名称]
  V --> W
```

---

## 9. 性能预算

| 指标 | 预算 | 说明 |
| --- | --- | --- |
| 首屏（数据装载 + 网格首帧） | ≤ 1.5 s（本地） | 图标数据内联在 bundle 中，无额外请求 |
| 主 chunk 体积 | gzip 后 ≤ 400 KB | 当前测试数据 `icons.json` 约 1.1 MB（gzip 约 250 KB） |
| 索引构建 | 1k 图标 ≤ 300 ms；3.2k 图标 ≤ 600 ms；10k 图标 ≤ 3 s | Worker 中进行；参考吞吐约 8.6k 图标/s（hybrid） |
| 全量打分 | 1k 图标 ≤ 1 ms；3.2k 图标 ≤ 2 ms；16k 图标 ≤ 5 ms | `scoreAll` 线性扫描 |
| 悬浮高亮计算 | ≤ 5 ms | 90 ms 防抖 + 结果缓存 |
| 文字检索 | 字面结果 ≤ 30 ms；预测合并 ≤ 200 ms | 200 ms 防抖 + `AbortController` |
| 画板实时匹配 | 绘制中 ≤ 80 ms 一次 | 低端设备降级为抬笔后防抖 |
| 网格滚动 | 60 fps | 虚拟滚动 + overscan 2 行 |
| 语义模型下载 | 懒加载，不阻塞首屏 | 首次搜索时拉取（约 0.9 MB） |
| 预缓存体积 | ≤ 3 MB | 应用外壳 + 图标数据；模型资源走运行时缓存 |
| 离线首屏 | ≤ 1 s | Service Worker 命中缓存后 |

---

## 10. 验收标准

1. 根目录 `pnpm install` 后，`playground` 可 `vp dev` 启动，页面无报错。
2. 网格默认展示 `icons.json` 中**全部**图标（含别名），无分页、无"加载更多"、无分组截断。
3. 默认排序为"相关度"；切换"名称"后按码点升序；切换排序保持滚动位置。
4. 未固定基准且无草图时，基准为集合信息 `samples` 中第一个存在于目录的图标（当前为 `lock-2-line`；都不存在则字母序首个），工具行可见基准 chip。
5. 点击图标后基准更新，网格按与它的相似度重排；再次点击或点 ✕ 回到默认基准。
6. 悬浮图标 90 ms 后最多 24 个相似图标出现分级描边，顺序不变；移开后高亮消失。
7. `home outline` 只显示同时含两个词的图标；`home | house` 显示任一；`'home`、`^home`、`home$`、`!outline` 语义与语法表一致。
8. 查询含操作符时不触发语义预测；纯词查询时预测词命中的图标出现在结果中且名称高亮。
9. 语法面板固定 6 行，语义与实现一致。
10. 当前测试数据下分类行显示 20 个分类、变体行显示 Line / Fill（151 个无后缀图标落入兜底桶）；数据不足时两行自动隐藏；同维度多选为并集，跨维度为交集，计数正确。
11. 画板绘制时网格实时重排，抬笔后立即最终匹配；清空草图后回到图标基准。
12. 橡皮可擦除笔画局部并正确拆分笔画；撤销 / 重做 / 清空与快捷键可用。
13. 设置页图标尺寸默认 24，范围 16–128、步长 4，网格实时生效并刷新后保持。
14. 设置页四种算法可选，切换后索引重建，当前草图 / 基准重新打分。
15. `vue-i18n` 中英文切换覆盖全部界面文案（含四种算法名称与描述、语法面板、PWA 提示），缺失键回退英文；明暗主题切换无闪烁并持久化。
16. 开发环境下 `Option/Alt + Shift` 点击元素可在 IDE 打开源码；生产构建不注入检查器代码。
17. 根 `dist/` 缺失或 JSON 非法时给出明确错误提示与修复命令，不白屏。
18. 页面不请求任何外部图标数据源（仅根 `dist` 与 npm 依赖自带资源）。
19. `playground` 目录内不存在独立 `.git`。
20. 性能：1k 图标全量打分 ≤ 1 ms；悬浮高亮 ≤ 5 ms；首屏 ≤ 1.5 s（本地）。
21. `vue-router` 两条路由可用：`#/` 浏览页、`#/settings` 设置页；浏览器前进/后退正常；未匹配路径重定向到浏览页；从设置页返回保留搜索与筛选。
22. `vite-plugin-pwa`：`vp build` 产物含 `manifest.webmanifest` 与 Service Worker；首次加载后断网刷新，网格、搜索、画图搜索、设置均可用。
23. 有新版本时出现更新提示、不自动刷新；点击刷新后加载新版本，旧缓存被清理。
24. 开发环境不注册 Service Worker（`devOptions.enabled = false`），HMR 正常。
25. 部署在 `/admin-icon/` 子路径下：静态资源、路由、manifest 均正确——直接刷新 `#/settings` 不 404，Service Worker 作用域为 `/admin-icon/`，`start_url` 为 `/admin-icon/`。

---

## 11. 实现计划

| 阶段 | 内容 | 产出 |
| --- | --- | --- |
| **P1 骨架与浏览** | Vite+ 工程、数据插件、catalog、分类/变体、虚拟网格、名称排序、筛选、`vue-router` 路由、`vue-i18n`、主题、设置 | 可浏览全部图标、可筛选、可设置、可切换语言与路由 |
| **P2 文字检索** | fzf 召回、`scoreName` / 扩展查询打分、预测词融合、高亮、语法面板 | 6 行语法全部可用，预测词生效 |
| **P3 视觉能力** | Worker 索引、`scoreAll`、基准排序、画板（画笔/橡皮/撤销重做/清空）、实时匹配、悬浮高亮 | 相关度排序、画图搜索、相似高亮 |
| **P4 PWA 与验收发布** | `vite-plugin-pwa` 接入与图标生成、离线 / 更新验证、单元测试（打分 / 变体 / 橡皮）、性能核对、验收清单逐条验证、静态构建与部署 | 可安装、可离线的发布站点 |

依赖关系：P1 → P2 / P3 可并行；P4 依赖前三阶段。

---

## 12. 取舍、风险与后续可选项

### 12.1 取舍

| 决策 | 理由 |
| --- | --- |
| 悬浮只高亮、不重排 | 重排会让网格在鼠标扫过时跳动，破坏浏览体验；重排只在显式操作时发生 |
| 基准图标由点击设定 | 参照物稳定可预期，且能在工具行看到/取消 |
| 草图优先于基准图标 | 画图搜索的意图最强，用户画完即期望按形状排序 |
| 文字查询只过滤、融合进相关度 | 保持"两种排序"的单一排序键，同时让文字匹配与形状相似共同决定顺序 |
| 视觉相似只用形状，不掺名称语义 | 规则简单、可解释，且与"按 `sketch-svg-match` 相关程度排序"一致 |
| 索引在 Worker 构建、按算法内存缓存 | 单图标集规模可控，避免引入 IndexedDB 与失效逻辑 |
| 图标数据内联进 bundle | 免去运行时请求与路径配置；图标量极大时可改为 `?url` 懒加载 |
| 路由用 hash 模式 + 固定 `base: '/admin-icon/'` | 子路径部署无需服务器重写规则，PWA 的 `start_url` / `scope` 直接用绝对路径，行为更明确 |
| PWA 用 `prompt` 而非 `autoUpdate` | 静默更新会丢失画板笔画与搜索状态，提示更新更安全 |
| 模型资源运行时缓存而非预缓存 | 预缓存会拖慢首次安装；语义预测本就是懒加载能力 |

### 12.2 风险

| 风险 | 应对 |
| --- | --- |
| 测试数据为第三方图标集（Remix Icon 4.8.0，Apache-2.0） | 仅用于验证预览效果；正式发布前换回本项目 `dist`，并保留 `info.json` 中的许可信息 |
| `dist` 中 `info.json` / `metadata.json` 与 `icons.json` 不同步 | 按 §3.1 的优先级取值并告警，不单独信任某一个文件 |
| 主 chunk 体积偏大（图标数据内联） | 预缓存上限放宽到 5 MiB；图标量继续增长时改为 `?url` 懒加载并纳入运行时缓存 |
| Service Worker 缓存导致"改了没生效" | 开发期禁用 SW；生产用 `prompt` 提示更新；`cleanupOutdatedCaches` 清理旧缓存 |
| `vite-plugin-pwa` 与 Vite+ 的兼容性 | peer 范围覆盖 Vite 8；如遇构建异常先升级到最新 `vite-plugin-pwa@2.x` 再排查 |
| 变体依赖命名约定 | 规则表集中在 `src/data/variants.ts`，可按图标集调整；也可由元数据 `prefixes`/`suffixes` 覆盖 |
| 语义模型体积与首屏 | 懒加载 + 仅在纯词查询时触发 |
| CPU 预测阻塞主线程 | 单次 1–8 ms 可接受；必要时整体移入 Worker |
| 索引构建期间无视觉分 | 临时按名称排序并在工具行显示进度，就绪后自动重排 |

### 12.3 后续可选项（不在本期范围）

- 构建期预生成 `SKM1` 索引（`serializeIndex` → `public/sketch-index-<algorithm>.bin`，运行时 `isSketchIndexBuffer` 校验后 `deserializeIndex`，失败回退 Worker 构建）。
- 图标详情面板、复制名称 / SVG / CSS 类名。
- 草图编码进 URL 以便分享。
- 收藏、最近访问、批量选择与导出。
- 画板 `mirror` / `rotate` 变体匹配。
