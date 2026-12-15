import type { IconifyJSON } from "@iconify/types";
import { getIconData, iconToSVG } from "@iconify/utils";
import type { IconData } from "./load";
import { loadIconData } from "./load";
import { bucketVariants, resolveVariantRules, resolveVariantTheme, variantOf } from "./variants";

export interface IconEntry {
  /** 图标名：icons.json 的键（含别名键） */
  name: string;
  /** iconfont 下载包提供的中文名；无则为 null */
  label: string | null;
  /** 解析别名后的真实图标名；视觉索引与相似度以它为准 */
  canonical: string;
  /** 完整 <svg>（含 viewBox 与变换），渲染与建索引共用同一份 */
  svg: string;
  viewBox: string;
  /** width / height */
  ratio: number;
  categories: string[];
  variant: string | null;
}

export interface CategoryItem {
  name: string;
  count: number;
  names: string[];
}

export interface VariantItem {
  label: string;
  count: number;
  names: string[];
}

export interface Catalog {
  prefix: string;
  /** 全部 icons 键 + 全部 aliases 键，按 name 码点升序（唯一规范顺序） */
  entries: IconEntry[];
  names: string[];
  indexByName: Map<string, number>;
  /** canonical → catalog 下标[]（别名与其父图标共享视觉分） */
  canonicalIndex: Map<string, number[]>;
  categories: CategoryItem[];
  /** 非空桶少于 2 个时为 null（不展示变体行） */
  variants: VariantItem[] | null;
  /** 视觉索引输入：只收 canonical 图标（去重） */
  indexSource: { id: string; svg: string }[];
  defaultAnchor: string;
}

/** 别名 → 真实图标名；成环或断链时返回 null */
export function resolveCanonical(set: IconifyJSON, name: string): string | null {
  if (set.icons[name]) return name;
  const seen = new Set<string>();
  let current = name;
  while (true) {
    if (seen.has(current)) return null;
    seen.add(current);
    const alias = set.aliases?.[current];
    if (!alias) return null;
    if (set.icons[alias.parent]) return alias.parent;
    current = alias.parent;
  }
}

export function buildEntry(
  set: IconifyJSON,
  name: string,
  categories: string[],
  variant: string | null,
  label: string | null,
): IconEntry | null {
  const canonical = resolveCanonical(set, name);
  if (!canonical) return null;
  // getIconData：解析别名链、合并 hFlip / vFlip / rotate、补齐根级尺寸默认值
  const data = getIconData(set, name);
  if (!data) return null;
  // iconToSVG：输出与 Iconify 一致的 viewBox 与 body（含变换）
  const { attributes, body } = iconToSVG(data, { height: "1em" });
  const [, , w, h] = attributes.viewBox.split(/\s+/).map(Number);
  return {
    name,
    label,
    canonical,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${attributes.viewBox}" aria-hidden="true">${body}</svg>`,
    viewBox: attributes.viewBox,
    ratio: w / h,
    categories,
    variant,
  };
}

export function buildCatalog(data: IconData): Catalog {
  const { icons, metadata, keywords } = data;

  // 分类：icons.json 优先，回退 metadata.json；派生 图标 → 分类[] 反查表
  const rawCategories = icons.categories ?? metadata.categories ?? {};
  const categoriesOf = new Map<string, string[]>();
  for (const [category, list] of Object.entries(rawCategories)) {
    for (const name of list) {
      const existing = categoriesOf.get(name);
      if (existing) existing.push(category);
      else categoriesOf.set(name, [category]);
    }
  }

  // 变体：主题规则优先，否则名称约定
  const theme = resolveVariantTheme(icons, metadata);
  const { rules, fallback } = resolveVariantRules(theme);

  const names = [...Object.keys(icons.icons), ...Object.keys(icons.aliases ?? {})].sort();
  const entries: IconEntry[] = [];
  for (const name of names) {
    const entry = buildEntry(
      icons,
      name,
      categoriesOf.get(name) ?? [],
      variantOf(name, rules, fallback),
      keywords[name] ? keywords[name] : null,
    );
    if (entry) entries.push(entry);
  }

  const indexByName = new Map<string, number>();
  const canonicalIndex = new Map<string, number[]>();
  const indexSource: { id: string; svg: string }[] = [];
  entries.forEach((entry, index) => {
    indexByName.set(entry.name, index);
    const canonicalEntries = canonicalIndex.get(entry.canonical);
    if (canonicalEntries) canonicalEntries.push(index);
    else {
      canonicalIndex.set(entry.canonical, [index]);
      indexSource.push({ id: entry.canonical, svg: entry.svg });
    }
  });

  // 分类行：忽略不存在于目录的图标名，空分类丢弃
  const categoryNames = new Map<string, string[]>();
  for (const entry of entries) {
    for (const category of entry.categories) {
      const list = categoryNames.get(category);
      if (list) list.push(entry.name);
      else categoryNames.set(category, [entry.name]);
    }
  }
  const categories: CategoryItem[] = [...categoryNames.keys()].sort().map((name) => ({
    name,
    count: categoryNames.get(name)!.length,
    names: categoryNames.get(name)!,
  }));

  // 变体行：非空桶少于 2 个时不展示
  const buckets = bucketVariants(
    entries.map((entry) => entry.name),
    theme,
  );
  const variants: VariantItem[] | null = buckets
    ? Object.keys(buckets)
        .sort()
        .map((label) => ({ label, count: buckets[label].length, names: buckets[label] }))
    : null;

  // 默认基准：集合信息 samples 中第一个存在于目录的图标名；都不存在时取字母序首个
  const defaultAnchor =
    data.info?.samples?.find((name) => indexByName.has(name)) ?? entries[0].name;

  return {
    prefix: icons.prefix,
    entries,
    names: entries.map((entry) => entry.name),
    indexByName,
    canonicalIndex,
    categories,
    variants,
    indexSource,
    defaultAnchor,
  };
}

let loading: Promise<Catalog> | undefined;

/** 全站唯一的图标目录；App 与浏览页共享同一份 */
export function useCatalog(): Promise<Catalog> {
  loading ??= loadIconData().then(buildCatalog);
  return loading;
}
