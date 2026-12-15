import type { Ref } from "vue";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

/** 一段连续的结果：带标题（相关度分段）或不带标题（平铺） */
export interface GridBlock {
  key: string;
  /** 标题文本；空串表示不渲染标题行 */
  label: string;
  count: number;
}

export interface GridRow {
  kind: "header" | "cells";
  /** 所属块下标 */
  block: number;
  /** 标题文本（仅标题行） */
  label: string;
  /** 该行第一个条目在 order 中的偏移 */
  start: number;
  /** 该行条目数（标题行为 0） */
  count: number;
  y: number;
  height: number;
}

export interface GridLayout {
  cols: number;
  rows: GridRow[];
  height: number;
}

/** 逐块排布：标题行（可选）+ 若干单元格行，返回全部行的位置与总高度 */
export function layoutBlocks(
  blocks: readonly GridBlock[],
  width: number,
  cellWidth: number,
  cellHeight: number,
  gap: number,
  headerHeight: number,
): GridLayout {
  const cols = Math.max(1, Math.floor((width + gap) / (cellWidth + gap)));
  const rows: GridRow[] = [];
  let y = 0;
  let start = 0;

  blocks.forEach((block, index) => {
    if (block.label) {
      rows.push({
        kind: "header",
        block: index,
        label: block.label,
        start,
        count: 0,
        y,
        height: headerHeight,
      });
      y += headerHeight;
    }
    const rowCount = Math.ceil(block.count / cols);
    for (let row = 0; row < rowCount; row++) {
      rows.push({
        kind: "cells",
        block: index,
        label: "",
        start: start + row * cols,
        count: Math.min(cols, block.count - row * cols),
        y,
        height: cellHeight,
      });
      y += cellHeight + gap;
    }
    if (rowCount > 0) y -= gap;
    start += block.count;
  });

  return { cols, rows, height: y };
}

/** 与 [top, bottom] 相交的行区间（含上下各 overscan 行） */
export function visibleRows(rows: readonly GridRow[], top: number, bottom: number, overscan = 2) {
  let first = -1;
  let last = -1;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.y + row.height < top) continue;
    if (row.y > bottom) break;
    if (first < 0) first = i;
    last = i;
  }
  if (first < 0) return { start: 0, end: 0 };
  return { start: Math.max(0, first - overscan), end: Math.min(rows.length, last + 1 + overscan) };
}

export interface VirtualGridOptions {
  blocks: Ref<readonly GridBlock[]>;
  cellWidth: Ref<number>;
  cellHeight: Ref<number>;
  gap?: number;
  headerHeight?: number;
  overscan?: number;
}

/** 页面主体为滚动容器的虚拟网格：只渲染视口内行 + 上下各 overscan 行 */
export function useVirtualGrid(options: VirtualGridOptions) {
  const { blocks, cellWidth, cellHeight, gap = 8, headerHeight = 36, overscan = 2 } = options;

  const container = ref<HTMLElement | null>(null);
  const width = ref(0);
  const viewportHeight = ref(0);
  /** 视口顶部越过网格顶部的距离 */
  const scrollTop = ref(0);

  const layout = computed(() =>
    layoutBlocks(blocks.value, width.value, cellWidth.value, cellHeight.value, gap, headerHeight),
  );
  const range = computed(() =>
    visibleRows(
      layout.value.rows,
      scrollTop.value,
      scrollTop.value + viewportHeight.value,
      overscan,
    ),
  );

  function measure() {
    const element = container.value;
    if (!element) return;
    width.value = element.clientWidth;
    viewportHeight.value = window.innerHeight;
    scrollTop.value = window.scrollY - (element.getBoundingClientRect().top + window.scrollY);
  }

  let observer: ResizeObserver | undefined;

  onMounted(() => {
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    if (typeof ResizeObserver !== "undefined" && container.value) {
      observer = new ResizeObserver(measure);
      observer.observe(container.value);
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener("scroll", measure);
    window.removeEventListener("resize", measure);
    observer?.disconnect();
  });

  watch([blocks, cellWidth, cellHeight], () => {
    // 布局变化后网格顶部位置可能改变，下一帧重新测量
    requestAnimationFrame(measure);
  });

  return { container, layout, range, measure };
}
