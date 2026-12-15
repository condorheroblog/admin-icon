<script setup lang="ts">
import type { Stroke, StrokePoint } from "sketch-svg-match";
import { useI18n } from "vue-i18n";
import SketchCanvas from "./SketchCanvas.vue";

const LINE_WIDTH = 4;
const ERASER_WIDTH = 12;

defineProps<{
  strokes: readonly Stroke[];
  tool: "pen" | "eraser";
  canUndo: boolean;
  canRedo: boolean;
  status: string;
}>();

const emit = defineEmits<{
  "update:tool": [tool: "pen" | "eraser"];
  undo: [];
  redo: [];
  clear: [];
  collapse: [];
  "draw-start": [point: StrokePoint];
  "draw-end": [stroke: Stroke];
  "erase-start": [];
  erase: [from: StrokePoint, to: StrokePoint, radius: number];
  "erase-end": [];
}>();

const { t } = useI18n();
</script>

<template>
  <aside class="sketch-panel">
    <div class="toolbar">
      <!-- 左上角：关闭 / 撤销 / 重做（快捷键 Ctrl/⌘+Z、Ctrl/⌘+Shift+Z） -->
      <div class="group">
        <button
          type="button"
          class="tool"
          :aria-label="t('sketch.collapse')"
          :data-tip="t('sketch.collapse')"
          @click="emit('collapse')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 4l16 16M20 4 4 20" />
          </svg>
        </button>
        <button
          type="button"
          class="tool"
          :class="{ 'is-disabled': !canUndo }"
          :aria-disabled="!canUndo"
          :aria-label="t('sketch.undoTip')"
          :data-tip="t('sketch.undoTip')"
          @click="canUndo && emit('undo')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 14 4 9l5-5" />
            <path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3" />
          </svg>
        </button>
        <button
          type="button"
          class="tool"
          :class="{ 'is-disabled': !canRedo }"
          :aria-disabled="!canRedo"
          :aria-label="t('sketch.redoTip')"
          :data-tip="t('sketch.redoTip')"
          @click="canRedo && emit('redo')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m15 14 5-5-5-5" />
            <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11h3" />
          </svg>
        </button>
      </div>

      <!-- 右上角：画笔 / 橡皮 / 清空 -->
      <div class="group">
        <button
          type="button"
          class="tool"
          :class="{ active: tool === 'pen' }"
          :aria-label="t('sketch.pen')"
          :data-tip="t('sketch.pen')"
          @click="emit('update:tool', 'pen')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 20h4.27L20 8.27l-4.27-4.27L4 15.73V20Z" />
          </svg>
        </button>
        <button
          type="button"
          class="tool"
          :class="{ active: tool === 'eraser' }"
          :aria-label="t('sketch.eraser')"
          :data-tip="t('sketch.eraser')"
          @click="emit('update:tool', 'eraser')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path
              d="M8.03 19.2l-3.43-3.43c-.8-.8-.8-1.99 0-2.71l7.66-7.66c.8-.8 1.99-.8 2.71 0l4.47 4.47c.8.79.8 1.99 0 2.71L12.82 19.2"
            />
            <path d="M20 19.2H8.03" />
            <path d="M6.43 11.22l7.19 7.18" />
          </svg>
        </button>
        <button
          type="button"
          class="tool"
          :class="{ 'is-disabled': !strokes.length }"
          :aria-disabled="!strokes.length"
          :aria-label="t('sketch.clear')"
          :data-tip="t('sketch.clear')"
          @click="strokes.length && emit('clear')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
          </svg>
        </button>
      </div>
    </div>

    <SketchCanvas
      :strokes="strokes"
      :tool="tool"
      :line-width="LINE_WIDTH"
      :eraser-width="ERASER_WIDTH"
      @draw-start="emit('draw-start', $event)"
      @draw-end="emit('draw-end', $event)"
      @erase-start="emit('erase-start')"
      @erase="(from, to, radius) => emit('erase', from, to, radius)"
      @erase-end="emit('erase-end')"
    />

    <p class="status mono">{{ status }}</p>
  </aside>
</template>

<style scoped>
.sketch-panel {
  display: grid;
  gap: 2px;
  padding: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.group {
  display: flex;
  gap: 2px;
}

/* 纯图标按钮：文字只在 hover / 键盘聚焦时以气泡显示 */
.tool {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--fg);
}

.tool.active {
  color: var(--accent);
}

.tool.is-disabled {
  color: var(--muted);
  cursor: not-allowed;
  opacity: 0.55;
}

.tool svg {
  width: 16px;
  height: 16px;
}

.tool::after {
  content: attr(data-tip);
  position: absolute;
  top: calc(100% + 6px);
  z-index: 2;
  padding: 3px 8px;
  border-radius: var(--radius-control);
  background: var(--fg);
  color: var(--bg);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
}

.tool:hover::after,
.tool:focus-visible::after {
  opacity: 1;
}

/* 贴边对齐，气泡不溢出画板 */
.group:first-child .tool::after {
  left: 0;
}

.group:last-child .tool::after {
  right: 0;
}

.status {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 16px;
  text-align: right;
}
</style>
