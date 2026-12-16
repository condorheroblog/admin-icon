<div align="center">
	<a href="https://github.com/condorheroblog/admin-icon/">
		<img alt="Admin-icon Logo" width="192" src="https://github.com/user-attachments/assets/82362d21-6ff8-4af3-9e6a-dd2ad2bf5a9e">
	</a>
	<br />
	<h1>Admin Icon</h1>
	<br />
</div>

# admin-icon

> 一个基于 Iconify 的**图标集模板项目**：把 SVG 丢进 `src/svg/`，一条命令打包成符合 IconifyJSON 规范的图标库，同时输出组件可用的 JSON 数据与一份纯 CSS 样式表。仓库自带 Playground 预览站，支持文字语义搜索与手绘草图搜索。

## 你会得到什么

`pnpm build` 后，`dist/` 目录产物：

| 产物 | 用途 |
|------|------|
| `icons.json` | 全部图标数据（IconifyJSON 规范），配合 Iconify / unplugin-icons 按需引用 |
| `index.css` | 纯 CSS 图标样式表，任何框架引入即用 |
| `info.json` / `metadata.json` | 分类与元信息，供预览站与工具链使用 |

🔗 **在线预览**：https://condorheroblog.github.io/admin-icon/

---

## 快速开始

前置条件：Node ≥ 20、pnpm。

```bash
git clone https://github.com/condorheroblog/admin-icon.git
cd admin-icon

pnpm install
pnpm build                 # 生成 dist/ 产物
pnpm --filter admin-icon-playground dev   # 启动本地预览站
```

然后把 `src/svg/` 清空，换成你自己的 SVG（文件名即图标名，子文件夹会自动归类为分组），并把 [package.json](package.json) 的 `name` 改成你的私有 scope——图标前缀、CSS 类名、`info.json` 中的 name 都会自动取自它。

---

## 使用方式

### 方式 A：组件式引用（配合 unplugin-icons）

```tsx
import { Home } from '~icons/admin-icon/home';

function App() {
  return (
    <Home style={{ fontSize: '2em', color: 'red' }} />
  )
}
```

其中 `admin-icon` 是 `package.json` 里的包名，`home` 对应 `home.svg`。配合 Iconify 插件可获得编辑器自动补全。

### 方式 B：纯 CSS 引入

引入构建产物中的 CSS，HTML 里写类名即可。

```css
@import "admin-icon/dist/index.css";
```

```html
<i class="admin-icon-home" style="font-size:24px; color:#000;"></i>
```

> 原理参见 Anthony Fu 的博客：[《聊聊纯 CSS 图标》](https://antfu.me/posts/icons-in-pure-css-zh)。

---

## 发布

```bash
npm login
pnpm publish        # 或发到公司内网 npm
```

私有发布时改 [package.json](package.json) 的 `publishConfig.registry` 为内网 npm 地址。

---

## 从 Iconfont 同步图标

把 iconfont 网站下载的解压内容覆盖到根目录的 [iconfont/](iconfont/)，然后：

```bash
pnpm extract:svg   # iconfont.js → 独立 SVG 到 src/svg/
pnpm build
```

[scripts/extract-svg.ts](scripts/extract-svg.ts) 里的 `ICON_PREFIX = "icon-"` 需与你的 iconfont 项目类名前缀一致。不使用 iconfont 可忽略，直接往 `src/svg/` 放 SVG 即可。

---

## 定制清单（克隆后按需替换）

### 1. 图标内容（必改）

| 位置 | 说明 |
|------|------|
| [src/svg/](src/svg/) | 清空示例图标，换成你自己的 SVG。支持子目录，自动按文件夹生成分类。 |

### 2. 包信息（必改）

| 位置 | 说明 |
|------|------|
| [package.json](package.json) | `name`（决定图标前缀与 CSS 类名）、`version`、`description`、`author`、`license`、`homepage` / `repository` / `bugs`、`publishConfig.registry`。 |
| [LICENSE](LICENSE) | 版权行 `Copyright (c) 2025 CondorHero` 改为你的名称。 |

> 💡 **关于拼写检查误报**：改完 `name` 后，你的新包名（以及 `Iconify` 这类专有名词）可能被 VS Code 的 Code Spell Checker 标记为拼写错误（红色波浪线）。这只是编辑器拼写提示，**不影响任何构建与运行**。处理方式二选一：
>
> - 快速方式：把光标移到波浪线上 → `Cmd + .`（Quick Fix）→ 选择「Add *xxx* to workspace settings」，IDE 会自动把它加入白名单；
> - 手动方式：直接编辑 [.vscode/settings.json](.vscode/settings.json) 的 `cSpell.words` 数组，把需要忽略的词逐个追加进去（仓库内置了 `Iconify` 作为示例）。

### 3. 在线预览 Playground（按需改）

| 位置 | 说明 |
|------|------|
| [playground/vite.config.ts](playground/vite.config.ts) | `base` 与 PWA 的 `start_url` / `scope`（GitHub Pages 部署路径，按仓库名调整；部署到根域名可改为 `"/"`）、manifest 的 `name` / `short_name` / `description`。 |
| [playground/index.html](playground/index.html) | 站点标题与 meta description。 |
| [playground/public/](playground/public/) | 预览站 favicon、PWA 图标（`admin-icon.svg` 是源文件，改完后重跑 `pnpm pwa:assets`）。 |
| [playground/plugins/admin-icon-data.ts](playground/plugins/admin-icon-data.ts) 与 [src/env.d.ts](src/env.d.ts) | 虚拟模块名 `virtual:admin-icon/*`（仅内部约定，不同步改名不影响功能）。 |
| [playground/src/composables/useSettings.ts](playground/src/composables/useSettings.ts) | localStorage 键名 `admin-icon-playground:settings`。 |

### 4. GitHub Pages 部署（按需改）

| 位置 | 说明 |
|------|------|
| [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | 打 `v*` 标签时触发部署；其中 `pnpm --filter icones run build` 是旧包名残留，应改为 `pnpm --filter admin-icon-playground run build`。 |

---

## 附录：Playground 高级搜索能力

| 能力 | 说明 |
|------|------|
| 大模型文字搜索 | 基于 WebGPU 运行的 `gpu-icons-search` 模型，用自然语言描述检索匹配图标；不支持 WebGPU 时自动回退到静态别名表。 |
| 画图搜索 | 画板上手绘草图，通过 `sketch-svg-match` 实时匹配最接近的图标，支持分组评分与离线 Worker 加速。 |

输入框支持四种词项操作符：`'精确`、`^前缀`、`$后缀`、`!排除`；空格为 AND，`|` 为 OR。

---

## 其他资源参考

- [lobe-icons](https://github.com/proj-airi/lobe-icons#readme)
- [OpenTiny Icons](https://github.com/opentiny/icons)
- [@iconify-json/ri](https://www.npmjs.com/package/@iconify-json/ri)
- [Iconify Inspector](https://github.com/nekomeowww/iconify-inspector)
