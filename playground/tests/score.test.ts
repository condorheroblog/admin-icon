import { describe, expect, it } from "vite-plus/test";
import { combineScores, formatPercent, scoreExtendedQuery, scoreName } from "../src/search/score";

describe("scoreName", () => {
  it("整词命中得满分", () => {
    expect(scoreName("home", ["home"])).toBe(1);
  });

  it("兼容带前缀的名称", () => {
    expect(scoreName("prefix:home", ["home"])).toBe(1);
  });

  it("词首命中 0.7，未覆盖的词拉低分数", () => {
    expect(scoreName("home-outline", ["home"])).toBeCloseTo(1 / 1.5, 6);
  });

  it("非首词命中乘 0.95", () => {
    expect(scoreName("home-outline", ["outline"])).toBeCloseTo((1 / 1.5) * 0.95, 6);
  });

  it("词中命中 0.3", () => {
    expect(scoreName("home-outline", ["me"])).toBeCloseTo((0.3 / 1.5) * 0.95, 6);
  });

  it("完全找不到记 0.1", () => {
    expect(scoreName("home-outline", ["zzz"])).toBeCloseTo((0.1 / 2) * 0.95, 6);
  });
});

describe("scoreExtendedQuery", () => {
  it("取最优分支", () => {
    const { score, matchedTerms } = scoreExtendedQuery("home-outline", "home | house");
    expect(score).toBeCloseTo(1 / 1.5, 6);
    expect(matchedTerms).toEqual(["home"]);
  });

  it("只含排除词的分支记 1 分", () => {
    expect(scoreExtendedQuery("home-outline", "!outline")).toEqual({ score: 1, matchedTerms: [] });
  });

  it("去掉操作符后按正向词项打分", () => {
    const { score, matchedTerms } = scoreExtendedQuery("home-outline", "^home outline$");
    expect(score).toBe(1);
    expect(matchedTerms).toEqual(["home", "outline"]);
  });

  it("空查询记 1 分", () => {
    expect(scoreExtendedQuery("home", "   ")).toEqual({ score: 1, matchedTerms: [] });
  });
});

describe("combineScores", () => {
  it("文字分与视觉分各占一半", () => {
    expect(combineScores(0.4, 0.6)).toBeCloseTo(0.5, 6);
  });

  it("结果限制在 [0, 1]", () => {
    expect(combineScores(2, 2)).toBe(1);
    expect(combineScores(-1, -1)).toBe(0);
  });
});

describe("formatPercent", () => {
  it("保留一位小数并去掉 .0", () => {
    expect(formatPercent(0.5)).toBe("50%");
    expect(formatPercent(0.1234)).toBe("12.3%");
  });

  it("接近 100% 时显示 100%", () => {
    expect(formatPercent(1)).toBe("100%");
    expect(formatPercent(0.9995)).toBe("100%");
    expect(formatPercent(0.9994)).toBe("99.9%");
  });

  it("越界值被限制", () => {
    expect(formatPercent(-1)).toBe("0%");
    expect(formatPercent(2)).toBe("100%");
  });
});
