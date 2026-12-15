import { describe, expect, it } from "vite-plus/test";
import {
  bucketVariants,
  resolveVariantRules,
  resolveVariantTheme,
  VARIANT_FALLBACK,
  VARIANT_RULES,
  variantOf,
} from "../src/data/variants";

describe("resolveVariantRules", () => {
  it("无主题时使用名称约定规则", () => {
    const { rules, fallback } = resolveVariantRules();
    expect(rules).toHaveLength(VARIANT_RULES.length);
    expect(fallback).toBe(VARIANT_FALLBACK);
  });

  it("主题后缀生成规则，空键作为兜底桶", () => {
    const { rules, fallback } = resolveVariantRules({
      suffixes: { line: "Line", fill: "Fill", "": "Base" },
    });
    expect(rules).toEqual([
      ["Line", "-line"],
      ["Fill", "-fill"],
    ]);
    expect(fallback).toBe("Base");
  });

  it("主题前缀生成正则规则", () => {
    const { rules } = resolveVariantRules({ prefixes: { outlined: "Outlined" } });
    expect(rules[0][0]).toBe("Outlined");
    expect((rules[0][1] as RegExp).test("outlined-home")).toBe(true);
    expect((rules[0][1] as RegExp).test("home-outlined")).toBe(false);
  });
});

describe("resolveVariantTheme", () => {
  it("icons.json 内联的 suffixes 优先", () => {
    const theme = resolveVariantTheme(
      { prefix: "x", icons: {}, suffixes: { line: "Line" } },
      { suffixes: { fill: "Fill" } },
    );
    expect(theme).toEqual({ prefixes: undefined, suffixes: { line: "Line" } });
  });

  it("metadata.themes 旧格式转换为前后缀", () => {
    const theme = resolveVariantTheme(
      { prefix: "x", icons: {} },
      { themes: { filled: { title: "Filled", suffix: "-filled" } } },
    );
    expect(theme).toEqual({ prefixes: {}, suffixes: { filled: "Filled" } });
  });

  it("没有主题信息时返回 undefined", () => {
    expect(resolveVariantTheme({ prefix: "x", icons: {} }, { categories: {} })).toBeUndefined();
  });
});

describe("variantOf", () => {
  it("命中第一条规则即停", () => {
    const { rules, fallback } = resolveVariantRules();
    expect(variantOf("home-outlined", rules, fallback)).toBe("Outlined");
    expect(variantOf("home-outline", rules, fallback)).toBe("Outline");
    expect(variantOf("text", rules, fallback)).toBe(fallback);
  });
});

describe("bucketVariants", () => {
  it("非空桶少于 2 个时返回 null", () => {
    expect(bucketVariants(["home-line", "user-line"], { suffixes: { line: "Line" } })).toBeNull();
  });

  it("按后缀分桶，未命中落入兜底桶", () => {
    expect(
      bucketVariants(["home-line", "home-fill", "text"], {
        suffixes: { line: "Line", fill: "Fill" },
      }),
    ).toEqual({
      Line: ["home-line"],
      Fill: ["home-fill"],
      Regular: ["text"],
    });
  });

  it("名称约定分桶", () => {
    const buckets = bucketVariants(["home-outlined", "home-outline", "home-filled"]);
    expect(buckets).toEqual({
      Outlined: ["home-outlined"],
      Outline: ["home-outline"],
      Filled: ["home-filled"],
    });
  });
});
