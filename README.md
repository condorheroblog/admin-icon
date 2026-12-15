<div align="center">
	<a href="https://github.com/condorheroblog/admin-icon/">
		<img alt="Admin-icon Logo" width="192" src="https://github.com/user-attachments/assets/82362d21-6ff8-4af3-9e6a-dd2ad2bf5a9e">
	</a>
	<br />
	<h1>Admin Icon</h1>
	<br />
</div>

# admin-icon

> 基于 Iconify 技术，将项目中的 SVG 图标一键打包成 IconifyJSON 格式，支持按需加载与纯 CSS 双方案。

## 核心优势

| 特性         | 说明                                                                 |
|--------------|----------------------------------------------------------------------|
| 统一管理     | 全部图标集中在一个仓库，版本迭代与权限管理更简单。                   |
| 按需加载     | 构建时仅打包使用到的图标，零运行时依赖，体积最小化。                 |
| 组件化提示   | 配合 Iconify 插件，编辑器自动补全图标名，开发体验友好。              |
| 双模式输出   | 同时生成 IconifyJSON 与纯 CSS 两套产物，React / Vue / 原生 HTML 皆可使用。 |

---

## 在线预览

Playground 基于 admin-icon 构建，支持在浏览器中预览与检索全部图标：

🔗 **https://condorheroblog.github.io/admin-icon/**

两大特色能力：

| 能力         | 说明                                                                 |
|--------------|----------------------------------------------------------------------|
| 大模型文字搜索 | 基于 WebGPU 运行的 `gpu-icons-search` 模型，用自然语言描述即可检索到匹配图标；不支持 WebGPU 时自动回退到静态别名表。 |
| 画图搜索      | 在画板上手绘草图，通过 `sketch-svg-match` 实时匹配最接近的图标，支持分组评分与离线 Worker 加速。 |

---

## 快速开始

admin-icon 是一个示例项目，并没有发布到 npm，构建产物只是一个符合 [IconifyJSON](https://iconify.design/docs/types/iconify-json.html) 规范的仓库，仓库最终的构建产物和 [@iconify-json/ri](https://www.npmjs.com/package/@iconify-json/ri) 基本相同。

1. 克隆仓库

```bash
git clone git+https://github.com/condorheroblog/admin-icon.git
cd admin-icon
```

2. 放入图标

将设计稿中的 SVG 文件直接丢进 `src/svg/`（支持子目录，会自动按文件夹命名）。

3. 重命名包名

打开 `package.json`，把 `name` 改成你的私有 scope，例如 `@your-company/icon`。

4. 构建 & 发布

```bash
npm install
npm run build      # 生成 dist/ 目录（含 IconifyJSON 与 index.css）
npm publish        # 或发到公司内网 npm
```

---

## 从 Iconfont 更新图标

在 iconfont 网站下载自己的项目，将解压内容覆盖到 [iconfont/](iconfont/) 目录，然后依次执行：

```bash
pnpm extract:svg   # 把 iconfont.js 拆成独立 SVG 到 src/svg/
pnpm build         # 生成 dist/ 产物
```

---

## 使用方式

如果项目使用的是 Iconify 和 [unplugin-icons](https://github.com/unplugin/unplugin-icons) 就可以在项目按如下方式使用自己的图标。

```tsx
import Home from '~icons/admin-icon/home';

function App() {
  return (
    <>
      <Home style={{ fontSize: '2em', color: 'red' }} />
    </>
  )
}
```

## CSS 使用方式

除了结合 Iconify 使用，项目的构建产物还提供了一种更加通用的使用方式，在纯 CSS 引入，在 HTML 直接使用类名即可。

> 原理：请查看 Anthony Fu 的博客文章 [《聊聊纯 CSS 图标》](https://antfu.me/posts/icons-in-pure-css-zh)。总结：**在纯 CSS 中使用 SVG 作为图标，且支持单色和彩色**。

项目中构建的产物有一个 `index.css` 文件，你可以在项目中引入这个文件即可使用。

```css
import "admin-icon/dist/index.css"
```

在 HTML 中使用时，图标类名的格式为 `admin-icon-{图标名}`，例如 `admin-icon-home` 对应 `home.svg`。

```html
<i class="admin-icon-home" style="font-size:24px; color:#000;"></i>
```

## 其他资源参考

- [lobe-icons](https://github.com/proj-airi/lobe-icons#readme)
- [OpenTiny Icons](https://github.com/opentiny/icons)
- [@iconify-json/ri](https://www.npmjs.com/package/@iconify-json/ri)
- [Iconify Inspector](https://github.com/nekomeowww/iconify-inspector)

---

## 模板改造清单

本仓库是一个模板项目，用户克隆后落地为自己的图标集时，**仅需替换以下内容**。图标前缀、CSS 类名、`info.json` 中的 name 都会自动取自 `package.json` 的 `name` 字段，无需逐处修改。

### 1. 图标内容（必改）

| 位置 | 说明 |
|------|------|
| `src/svg/` | 清空示例图标，换成你自己的 SVG。支持子目录，会自动按文件夹生成分类。 |

### 2. 包信息（必改，一次全改）

| 位置 | 说明 |
|------|------|
| `package.json` | `name`（直接决定图标前缀、CSS 类名与 `info.json` 中的 name，例如改成 `my-icons` → 类名 `my-icons-home`）、`version`、`description`、`author`、`license`、`homepage`/`repository`/`bugs`、`publishConfig.registry`（私有发布改为内网 npm 地址）。 |
| `LICENSE` | 版权行 `Copyright (c) 2025 CondorHero` 改为你的名称。 |

### 3. 在线预览 Playground（按需改）

| 位置 | 说明 |
|------|------|
| `playground/vite.config.ts` | `base` 与 PWA 的 `start_url`/`scope`（GitHub Pages 部署路径，按你的仓库名调整；部署到根域名可改为 `"/"`）、manifest 的 `name`/`short_name`/`description`。 |
| `playground/index.html` | 站点标题与 meta description。 |
| `playground/public/` | 图标站自己的 favicon、PWA 图标（`admin-icon.svg` 是源文件，改完后重跑 `pnpm pwa:assets`）。 |
| `playground/plugins/admin-icon-data.ts` 与 `src/env.d.ts` | 虚拟模块名 `virtual:admin-icon/*`（仅起内部约定作用，不同步改名也不影响功能）。 |
| `playground/src/composables/useSettings.ts` | localStorage 键名 `admin-icon-playground:settings`。 |

### 4. GitHub Pages 部署（按需改）

| 位置 | 说明 |
|------|------|
| `.github/workflows/deploy.yml` | 部署在打 `v*` 标签时触发；其中 `pnpm --filter icones run build` 是旧包名残留，应改为 `pnpm --filter admin-icon-playground run build`。 |

### 5. Iconfont 同步能力（按需）

从 Iconfont 更新图标的流程依赖仓库根目录的 `iconfont/` 下载包，仅在使用 iconfont 时需要：

| 位置 | 说明 |
|------|------|
| `scripts/extract-svg.ts` | `ICON_PREFIX = "icon-"` 需与你的 iconfont 项目类名前缀一致；不使用 iconfont 可忽略，直接往 `src/svg/` 放 SVG 即可。 |
| `src/svg-meta.json` | 由 extract 脚本自动生成的中文图标名映射，无需手改；该文件不存在时构建会自动跳过 `keywords.json`。 |

> 除以上位置外，其余代码（构建流程、搜索算法、UI 组件）均与具体品牌无关，直接复用即可。
