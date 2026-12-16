import { describe, expect, it } from "vite-plus/test";
import { layoutBlocks, visibleRows } from "../src/composables/useVirtualGrid";

describe("layoutBlocks", () => {
	it("平铺块：每行 cols 个，行间留 gap", () => {
		// (100 + 8) / (40 + 8) → 2 列
		const { cols, rows, height } = layoutBlocks(
			[
				{ key: "all", label: "", count: 5 },
			],
			100,
			40,
			40,
			8,
			36,
		);
		expect(cols).toBe(2);
		expect(rows.map(row => [row.kind, row.start, row.count, row.y])).toEqual([
			["cells", 0, 2, 0],
			["cells", 2, 2, 48],
			["cells", 4, 1, 96],
		]);
		expect(height).toBe(136);
	});

	it("带标题的分段：标题行 + 单元格行，偏移跨块累加", () => {
		const { rows, height } = layoutBlocks(
			[
				{ key: ">90%", label: ">90%", count: 2 },
				{ key: ">30%", label: ">30%", count: 1 },
			],
			100,
			40,
			40,
			8,
			36,
		);
		expect(rows).toEqual([
			{
				kind: "header",
				block: 0,
				label: ">90%",
				start: 0,
				count: 0,
				y: 0,
				height: 36,
			},
			{
				kind: "cells",
				block: 0,
				label: "",
				start: 0,
				count: 2,
				y: 36,
				height: 40,
			},
			{
				kind: "header",
				block: 1,
				label: ">30%",
				start: 2,
				count: 0,
				y: 76,
				height: 36,
			},
			{
				kind: "cells",
				block: 1,
				label: "",
				start: 2,
				count: 1,
				y: 112,
				height: 40,
			},
		]);
		expect(height).toBe(152);
	});

	it("空块不占高度", () => {
		const { rows, height } = layoutBlocks(
			[
				{ key: "all", label: "", count: 0 },
			],
			100,
			40,
			40,
			8,
			36,
		);
		expect(rows).toEqual([]);
		expect(height).toBe(0);
	});
});

describe("visibleRows", () => {
	// 2 列 × 10 行，每行 48px
	const rows = layoutBlocks([
		{ key: "all", label: "", count: 20 },
	], 100, 40, 40, 8, 36).rows;

	it("返回与视口相交的行，上下各扩 overscan 行", () => {
		expect(visibleRows(rows, 200, 300, 2)).toEqual({ start: 2, end: 9 });
	});

	it("视口完全在网格之外时为空", () => {
		expect(visibleRows(rows, -500, -400, 2)).toEqual({ start: 0, end: 0 });
		expect(visibleRows(rows, 5000, 5100, 2)).toEqual({ start: 0, end: 0 });
	});

	it("没有行时为空", () => {
		expect(visibleRows([], 0, 100)).toEqual({ start: 0, end: 0 });
	});
});
