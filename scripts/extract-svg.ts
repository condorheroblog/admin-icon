/* eslint-disable no-console */

/*
 * 抽离脚本：解析 iconfont/iconfont.js 中合并的 SVG symbol，
 * 把每个 symbol 拆成独立的 SVG 文件，输出到 src/svg 目录
 */

import fs from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/* iconfont 生成的 JS 文件 */
const ICONFONT_FILE = fileURLToPath(new URL("../iconfont/iconfont.js", import.meta.url));
/* iconfont 的元数据 JSON（含 UI 上传时填写的中文 name） */
const ICONFONT_META_FILE = fileURLToPath(new URL("../iconfont/iconfont.json", import.meta.url));
/* SVG 输出目录 */
const OUTPUT_DIR = fileURLToPath(new URL("../src/svg", import.meta.url));
/* 沉淀 font_class -> UI 上传名（中文/英文）映射，供 build.ts 使用 */
const META_OUTPUT = fileURLToPath(new URL("../src/svg-meta.json", import.meta.url));
/* iconfont 的类名前缀，文件名中去掉 */
const ICON_PREFIX = "icon-";

const content = fs.readFileSync(ICONFONT_FILE, "utf-8");

/*
 * 解析 iconfont.json，建立 font_class -> name 映射
 * 这样 build.ts 只依赖 src/svg 与 src/svg-meta.json，不再直接读 iconfont/ 目录
 */
const fontMeta = JSON.parse(fs.readFileSync(ICONFONT_META_FILE, "utf-8")) as {
	glyphs: Array<{ name: string; font_class: string }>;
};
const nameByClass: Record<string, string> = {};
for (const g of fontMeta.glyphs) {
	if (g.font_class)
		nameByClass[g.font_class] = g.name;
}

/* 取出挂载到 window 上的 SVG 字符串 */
const svgString = content.match(/window\._iconfont_svg_string_\d+\s*=\s*'([\s\S]*?)'\s*[,;]/)?.[1];
if (!svgString)
	throw new Error(`未找到 SVG 字符串：${ICONFONT_FILE}`);

/* 先清空输出目录里的旧 SVG，避免残留已删除的图标 */
fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

let count = 0;
for (const [, attrs, inner] of svgString.matchAll(/<symbol\b([^>]*)>([\s\S]*?)<\/symbol>/g)) {
	const id = attrs.match(/id="([^"]+)"/)?.[1];
	if (!id)
		continue;

	/* 去掉 id 属性，其余属性（如 viewBox）原样保留到 svg 标签上 */
	const svgAttrs = attrs.replace(/\s*id="[^"]*"/, "");
	const svg = `<svg xmlns="http://www.w3.org/2000/svg"${svgAttrs}>${inner}</svg>`;
	const name = id.startsWith(ICON_PREFIX) ? id.slice(ICON_PREFIX.length) : id;

	fs.writeFileSync(join(OUTPUT_DIR, `${name}.svg`), svg);
	count++;
}

/*
 * 把 font_class -> 中文/英文 name 映射沉淀到 src/svg-meta.json
 * 仅保留本次抽离成功的图标，避免残留已删除的 glyph
 */
const extractedNames = new Set(fs.readdirSync(OUTPUT_DIR).filter(f => f.endsWith(".svg")).map(f => f.replace(/\.svg$/, "")));
const filteredMeta: Record<string, string> = {};
for (const [cls, n] of Object.entries(nameByClass)) {
	if (extractedNames.has(cls))
		filteredMeta[cls] = n;
}
fs.writeFileSync(META_OUTPUT, JSON.stringify(filteredMeta, null, 2) + "\n");

console.log(`✓ 已抽离 ${count} 个 SVG 到 ${OUTPUT_DIR}`);
console.log(`✓ 已写出 ${Object.keys(filteredMeta).length} 条元数据到 ${META_OUTPUT}`);
