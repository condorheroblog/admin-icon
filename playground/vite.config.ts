import vue from "@vitejs/plugin-vue";
import { codeInspectorPlugin } from "code-inspector-plugin";
import { defineConfig, lazyPlugins, type Plugin, type PluginOption } from "vite-plus";
import { VitePWA } from "vite-plugin-pwa";
import { iconDataPlugin } from "./plugins/icon-data";

/** code-inspector-plugin 仅在开发环境生效，生产构建与测试不注入 */
function devOnly(plugin: PluginOption): PluginOption[] {
  if (process.env.VITEST) return [];
  const list = Array.isArray(plugin) ? plugin : [plugin];
  return list.map((item) => {
    if (!item || typeof item !== "object" || item instanceof Promise || Array.isArray(item)) {
      return item;
    }
    return { ...(item as Plugin), apply: "serve" as const };
  });
}

/** GitHub Pages 部署子路径：克隆后按仓库名修改此处即可（部署到根域名则改为 "/"） */
const BASE_URL = "/admin-icon/";

export default defineConfig({
  base: BASE_URL,
  plugins: lazyPlugins(() => [
    vue(),
    iconDataPlugin(),
    ...devOnly(codeInspectorPlugin({ bundler: "vite", showSwitch: false })),
    VitePWA({
      registerType: "prompt", // 有新版本时提示，不静默刷新（避免丢失画板内容）
      injectRegister: false, // 由 virtual:pwa-register/vue 手动注册
      includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "图标预览",
        short_name: "Icon Preview",
        description: "图标预览与检索：文字搜索、画图搜索、相似图标",
        lang: "zh-CN",
        theme_color: "#2f6feb",
        background_color: "#ffffff",
        display: "standalone",
        // start_url / scope 必须与 base 保持同一路径前缀
        start_url: BASE_URL,
        scope: BASE_URL,
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        // 主 chunk 内联了图标数据（全量图标 JSON），需放宽默认的 2 MiB 上限
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html", // 相对 SW 作用域解析为 base 子路径下的 index.html
        runtimeCaching: [
          {
            // 语义模型权重与别名表：懒加载 + 长期缓存
            urlPattern: /\.(?:bin|json)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "icon-model",
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false }, // 开发期不注册 SW，避免干扰 HMR
    }),
  ]),
  server: { port: 5173, open: true },
  build: { target: "es2022" },
  fmt: {
    // 需求文档保持原样，不参与格式化
    ignorePatterns: ["REQUIREMENTS.md", "dist/**"],
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
