import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite-plus";

const DIST_DIR = path.resolve(fileURLToPath(new URL("../../dist", import.meta.url)));

const FILES = {
  "virtual:admin-icon/icons": "icons.json",
  "virtual:admin-icon/info": "info.json",
  "virtual:admin-icon/metadata": "metadata.json",
} as const;

export function adminIconDataPlugin(): Plugin {
  const ids = new Set<string>(Object.keys(FILES));
  return {
    name: "admin-icon-data",
    resolveId(id: string) {
      return ids.has(id) ? `\0${id}` : null;
    },
    load(id: string) {
      const key = id.replace("\0", "") as keyof typeof FILES;
      const file = FILES[key];
      if (!file) return null;
      const full = path.join(DIST_DIR, file);
      if (!fs.existsSync(full)) {
        throw new Error(
          `[admin-icon] 未找到 ${full}，请先在仓库根目录执行 \`pnpm build\` 生成 dist/`,
        );
      }
      this.addWatchFile(full); // dist 变更时 dev 自动失效重载
      const raw = fs.readFileSync(full, "utf-8");
      JSON.parse(raw); // 提前校验，坏 JSON 直接报错而不是白屏
      return `export default ${raw.trim()}`;
    },
  };
}
