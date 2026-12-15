import type { IconifyJSON, IconifyMetaData } from "@iconify/types";

export type VariantRule = [label: string, match: string | RegExp];

export interface VariantTheme {
  prefixes?: Record<string, string>;
  suffixes?: Record<string, string>;
}

/** 名称约定：越具体的规则越靠前，命中第一条即停 */
export const VARIANT_RULES: VariantRule[] = [
  ["Outlined", "-outlined"],
  ["Outline", "-outline"],
  ["Filled", "-filled"],
  ["Fill", "-fill"],
  ["Solid", "-solid"],
  ["Line", "-line"],
  ["Linear", "-linear"],
  ["Regular", "-regular"],
  ["Bold", "-bold"],
  ["Light", "-light"],
  ["Thin", "-thin"],
  ["Duotone", "-duotone"],
  ["Twotone", "-twotone"],
  ["Sharp", "-sharp"],
  ["Rounded", "-rounded"],
  ["Broken", "-broken"],
  ["Alt", "-alt"],
];

export const VARIANT_FALLBACK = "Regular";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function resolveVariantRules(theme?: VariantTheme): {
  rules: VariantRule[];
  fallback: string;
} {
  const hasPrefixes = !!theme?.prefixes && Object.keys(theme.prefixes).length > 0;
  const hasSuffixes = !!theme?.suffixes && Object.keys(theme.suffixes).length > 0;

  if (hasPrefixes || hasSuffixes) {
    const rules: VariantRule[] = [];
    let fallback = VARIANT_FALLBACK;
    // 更长（更具体）的键优先
    for (const [key, label] of Object.entries(theme!.prefixes ?? {}).sort(
      ([a], [b]) => b.length - a.length,
    )) {
      if (key === "") fallback = label;
      else rules.push([label, new RegExp(`^${escapeRegExp(key)}-`)]);
    }
    for (const [key, label] of Object.entries(theme!.suffixes ?? {}).sort(
      ([a], [b]) => b.length - a.length,
    )) {
      if (key === "") fallback = label;
      else rules.push([label, `-${key}`]);
    }
    if (rules.length) return { rules, fallback };
  }
  return { rules: VARIANT_RULES, fallback: VARIANT_FALLBACK };
}

/** 变体主题取值：icons.json 内联的 prefixes / suffixes 优先，其次 metadata 的同名字段与 themes */
export function resolveVariantTheme(
  icons: IconifyJSON,
  metadata?: IconifyMetaData,
): VariantTheme | undefined {
  const prefixes = icons.prefixes ?? metadata?.prefixes;
  const suffixes = icons.suffixes ?? metadata?.suffixes;
  if (prefixes || suffixes) return { prefixes, suffixes };

  if (!metadata?.themes) return undefined;
  const fromThemes: Required<VariantTheme> = { prefixes: {}, suffixes: {} };
  for (const theme of Object.values(metadata.themes)) {
    if (theme.prefix) fromThemes.prefixes[theme.prefix.replace(/-+$/, "")] = theme.title;
    if (theme.suffix) fromThemes.suffixes[theme.suffix.replace(/^-+/, "")] = theme.title;
  }
  if (Object.keys(fromThemes.prefixes).length || Object.keys(fromThemes.suffixes).length)
    return fromThemes;
  return undefined;
}

/** 单个名称命中的变体标签；未命中任何规则时落入兜底桶 */
export function variantOf(name: string, rules: readonly VariantRule[], fallback: string): string {
  const hit = rules.find(([, m]) => (typeof m === "string" ? name.endsWith(m) : m.test(name)));
  return hit?.[0] ?? fallback;
}

/** 返回 变体名 → 图标名[]；非空桶少于 2 个时返回 null（不展示变体行） */
export function bucketVariants(
  names: readonly string[],
  theme?: VariantTheme,
): Record<string, string[]> | null {
  const { rules, fallback } = resolveVariantRules(theme);
  const buckets: Record<string, string[]> = {};
  for (const name of names) {
    const label = variantOf(name, rules, fallback);
    (buckets[label] ??= []).push(name);
  }
  return Object.keys(buckets).length >= 2 ? buckets : null;
}
