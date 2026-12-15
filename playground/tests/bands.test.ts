import { describe, expect, it } from "vite-plus/test";
import { splitBands } from "../src/search/bands";

const scoreOf = (scores: readonly number[]) => (position: number) => scores[position];

describe("splitBands", () => {
  it("按 >95% / >90% / >75% / >50% / >30% 切分并给出个数", () => {
    const scores = [0.99, 0.95, 0.94, 0.9, 0.76, 0.75, 0.5, 0.3];
    const bands = splitBands(
      scores.map((_, position) => position),
      scoreOf(scores),
    );
    expect(bands).toEqual([
      { label: ">95%", start: 0, count: 2 },
      { label: ">90%", start: 2, count: 2 },
      { label: ">75%", start: 4, count: 2 },
      { label: ">50%", start: 6, count: 1 },
      { label: ">30%", start: 7, count: 1 },
    ]);
  });

  it("分段下限含等号", () => {
    const scores = [0.95, 0.9, 0.75, 0.5, 0.3];
    const bands = splitBands([0, 1, 2, 3, 4], scoreOf(scores));
    expect(bands.map((band) => band.label)).toEqual([">95%", ">90%", ">75%", ">50%", ">30%"]);
    expect(bands.every((band) => band.count === 1)).toBe(true);
  });

  it("低于最低分段的结果不返回", () => {
    const bands = splitBands([0, 1, 2], scoreOf([0.6, 0.29, 0.1]));
    expect(bands).toEqual([{ label: ">50%", start: 0, count: 1 }]);
  });

  it("没有结果的空分段不返回", () => {
    expect(splitBands([], () => 0)).toEqual([]);
    expect(splitBands([0, 1], scoreOf([0.4, 0.35]))).toEqual([
      { label: ">30%", start: 0, count: 2 },
    ]);
  });
});
