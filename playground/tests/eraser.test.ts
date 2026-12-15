import { describe, expect, it } from "vite-plus/test";
import { eraseStrokes } from "../src/sketch/eraser";

describe("eraseStrokes", () => {
  it("没有被擦到时返回原数组（引用相等）", () => {
    const strokes = [
      {
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.2, y: 0.1 },
        ],
      },
    ];
    expect(eraseStrokes(strokes, { x: 0.8, y: 0.8 }, { x: 0.9, y: 0.9 }, 0.05)).toBe(strokes);
  });

  it("擦除中间一段时拆成前后两段", () => {
    const strokes = [
      {
        points: [
          { x: 0, y: 0.5 },
          { x: 1, y: 0.5 },
        ],
      },
    ];
    const result = eraseStrokes(strokes, { x: 0.5, y: 0.4 }, { x: 0.5, y: 0.6 }, 0.1);

    expect(result).toHaveLength(2);
    expect(result[0].points).toHaveLength(2);
    expect(result[0].points[1].x).toBeCloseTo(0.4, 6);
    expect(result[0].points[1].y).toBeCloseTo(0.5, 6);
    expect(result[1].points[0].x).toBeCloseTo(0.6, 6);
    expect(result[1].points[1].x).toBe(1);
  });

  it("整条笔画被覆盖时移除", () => {
    const strokes = [
      {
        points: [
          { x: 0.45, y: 0.5 },
          { x: 0.55, y: 0.5 },
        ],
      },
    ];
    expect(eraseStrokes(strokes, { x: 0.5, y: 0.4 }, { x: 0.5, y: 0.6 }, 0.1)).toHaveLength(0);
  });

  it("单点笔画落在橡皮内时被移除", () => {
    const strokes = [{ points: [{ x: 0.5, y: 0.5 }] }];
    expect(eraseStrokes(strokes, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, 0.05)).toHaveLength(0);
  });

  it("单点笔画在橡皮外时保留", () => {
    const strokes = [{ points: [{ x: 0.1, y: 0.1 }] }];
    expect(eraseStrokes(strokes, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, 0.05)).toBe(strokes);
  });

  it("只擦掉端点时保留剩余部分", () => {
    const strokes = [
      {
        points: [
          { x: 0, y: 0.5 },
          { x: 1, y: 0.5 },
        ],
      },
    ];
    const result = eraseStrokes(strokes, { x: 0, y: 0.4 }, { x: 0, y: 0.6 }, 0.1);

    expect(result).toHaveLength(1);
    expect(result[0].points[0].x).toBeCloseTo(0.1, 6);
    expect(result[0].points[1].x).toBe(1);
  });
});
