<script setup lang="ts">
import { computed, toRef } from "vue";
import { type GridBlock, useVirtualGrid } from "../composables/useVirtualGrid";
import type { IconEntry } from "../data/catalog";
import type { RelatedItem } from "../sketch/score";
import IconCell from "./IconCell.vue";

const GAP = 8;
const HEADER_HEIGHT = 36;
/** 名称行占位：单行 14px + 底部留白 6px；有中文名时两行再加 16px */
const NAME_BLOCK = 20;
const NAME_BLOCK_TWO_LINES = 36;

const props = defineProps<{
  /** 扁平顺序：各分段按顺序拼接 */
  order: number[];
  blocks: GridBlock[];
  entries: IconEntry[];
  iconSize: number;
  showNames: boolean;
  searching: boolean;
  terms: readonly string[];
  related: Map<number, RelatedItem>;
  hoverIndex: number | null;
  textScores: Float32Array | null;
  visualScores: Float32Array | null;
  predictedFrom: Map<string, string>;
  /** 是否启用虚拟滚动；关闭时渲染全部图标，浏览器页内搜索才能跳转到任意图标 */
  virtual: boolean;
  /** URL 基准图标名；该图标常显激活态 */
  baseName: string | null;
}>();

const emit = defineEmits<{
  hover: [index: number];
  leave: [];
  select: [index: number];
  copy: [index: number, kind: "label" | "name"];
}>();

// 名称宽度按实际等宽字体测量并缓存
const NAME_FONT_SIZE = 11;
const widths = new Map<string, number>();
let context: CanvasRenderingContext2D | null = null;

function nameWidth(name: string): number {
  let width = widths.get(name);
  if (width === undefined) {
    if (!context) {
      context = document.createElement("canvas").getContext("2d");
      const family = getComputedStyle(document.documentElement)
        .getPropertyValue("--font-mono")
        .trim();
      if (context) context.font = `${NAME_FONT_SIZE}px ${family || "monospace"}`;
    }
    width = context ? context.measureText(name).width : name.length * NAME_FONT_SIZE * 0.6;
    widths.set(name, width);
  }
  return width;
}

/** 列宽基准：当前显示集合名称宽度的 80 分位数（P80）——80% 的名称完整显示，最宽的 20% 由 IconCell 省略号截断 */
const nameWidthP80 = computed(() => {
  if (!props.showNames) return 0;
  if (props.order.length === 0) return 0;
  // 有中文名时取中文名与 code 中较宽者；否则只用 code
  const list = props.order.map((position) => {
    const entry = props.entries[position];
    const name = nameWidth(entry.name);
    const label = entry.label ? nameWidth(entry.label) : 0;
    return Math.max(name, label);
  });
  list.sort((a, b) => a - b);
  // P80：线性插值，避免极端长名（如 'align-item-left-line'）把整行撑得过宽
  const rank = (list.length - 1) * 0.8;
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return list[lo];
  return list[lo] + (list[hi] - list[lo]) * (rank - lo);
});

// 列宽 = max(图标最小宽度, P80 名称宽度 + 左右内边距)；与真实网格单元内边距 8+8 对齐
const cellWidth = computed(() => Math.max(props.iconSize + 24, nameWidthP80.value + 16));
/** 当前显示集合中是否存在中文名；决定名称行是否为两行 */
const hasLabel = computed(() => props.order.some((position) => props.entries[position].label));
const cellHeight = computed(() => {
  if (!props.showNames) return props.iconSize + 24;
  return props.iconSize + 24 + (hasLabel.value ? NAME_BLOCK_TWO_LINES : NAME_BLOCK);
});

const {
  container,
  layout,
  range: visibleRange,
} = useVirtualGrid({
  blocks: toRef(props, "blocks"),
  cellWidth,
  cellHeight,
  gap: GAP,
  headerHeight: HEADER_HEIGHT,
});

const range = computed(() =>
  props.virtual ? visibleRange.value : { start: 0, end: layout.value.rows.length },
);

const rendered = computed(() => {
  const cells: { index: number; x: number; y: number }[] = [];
  const headers: { key: string; label: string; count: number; y: number; first: boolean }[] = [];
  const { rows } = layout.value;
  const { start, end } = range.value;
  for (let i = start; i < end; i++) {
    const row = rows[i];
    if (row.kind === "header") {
      const block = props.blocks[row.block];
      headers.push({
        key: block.key,
        label: block.label,
        count: block.count,
        y: row.y,
        first: row.block === 0,
      });
      continue;
    }
    for (let col = 0; col < row.count; col++) {
      cells.push({
        index: props.order[row.start + col],
        x: col * (cellWidth.value + GAP),
        y: row.y,
      });
    }
  }
  return { cells, headers };
});
</script>

<template>
  <div
    ref="container"
    class="icon-grid"
    :style="{ height: `${layout.height}px` }"
    @pointerleave="emit('leave')"
  >
    <div
      v-for="header in rendered.headers"
      :key="header.key"
      class="band"
      :class="{ first: header.first }"
      :style="{ transform: `translateY(${header.y}px)`, height: `${HEADER_HEIGHT}px` }"
    >
      <span class="band-label mono">{{ header.label }}</span>
      <span class="band-count mono">{{ header.count }}</span>
    </div>

    <IconCell
      v-for="item in rendered.cells"
      :key="item.index"
      :index="item.index"
      :entry="entries[item.index]"
      :size="iconSize"
      :show-name="showNames"
      :searching="searching"
      :terms="terms"
      :related="related.get(item.index)"
      :hovered="hoverIndex === item.index"
      :text-score="textScores ? textScores[item.index] : null"
      :visual-score="visualScores ? visualScores[item.index] : null"
      :predicted-from="predictedFrom.get(entries[item.index].name)"
      :active="baseName !== null && entries[item.index].name === baseName"
      :style="{
        transform: `translate(${item.x}px, ${item.y}px)`,
        width: `${cellWidth}px`,
        height: `${cellHeight}px`,
      }"
      @enter="emit('hover', $event)"
      @select="emit('select', $event)"
      @copy="(kind) => emit('copy', item.index, kind)"
    />
  </div>
</template>

<style scoped>
.icon-grid {
  position: relative;
  width: 100%;
}

.band {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.band.first {
  border-top-color: transparent;
}

.band-label {
  font-size: 12px;
  font-weight: 600;
}

.band-count {
  color: var(--muted);
  font-size: 12px;
}
</style>
