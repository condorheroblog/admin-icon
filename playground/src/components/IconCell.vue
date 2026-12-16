<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { IconEntry } from "../data/catalog";
import { splitHighlightSegments } from "../search/highlight";
import { formatPercent } from "../search/score";

const props = defineProps<{
  index: number;
  entry: IconEntry;
  size: number;
  /** 是否在图标下方常显名称 */
  showName: boolean;
  /** 文字查询或草图存在时为 true；无搜索时悬浮提示只显示名字 */
  searching: boolean;
  terms: readonly string[];
  related?: { score: number; tier: "strong" | "medium" | "weak" };
  hovered: boolean;
  textScore: number | null;
  visualScore: number | null;
  predictedFrom?: string;
  /** URL 基准图标：常显激活描边 */
  active: boolean;
}>();

const emit = defineEmits<{
  enter: [index: number];
  select: [index: number];
  /** 复制图标下方的文字：label = 中文名，name = code */
  copy: [kind: "label" | "name"];
}>();

const { t } = useI18n();

const segments = computed(() => splitHighlightSegments(props.entry.name, props.terms));
const labelSegments = computed(() =>
  props.entry.label ? splitHighlightSegments(props.entry.label, props.terms) : [],
);
</script>

<template>
  <button
    type="button"
    class="icon-cell"
    :class="[related ? `related-${related.tier}` : '', { hovered, 'with-name': showName, active }]"
    :aria-label="entry.name"
    @pointerenter="emit('enter', index)"
    @click="emit('select', index)"
  >
    <span class="icon" :style="{ width: `${size}px`, height: `${size}px` }" v-html="entry.svg" />

    <span v-if="related" class="badge mono">{{ formatPercent(related.score) }}</span>

    <span v-if="showName" class="name mono">
      <span
        v-if="entry.label"
        class="name-label"
        :title="t('grid.copyHint')"
        @click.stop="emit('copy', 'label')"
      >
        <template v-for="(segment, position) in labelSegments" :key="position">
          <mark v-if="segment.match">{{ segment.text }}</mark>
          <template v-else>{{ segment.text }}</template>
        </template>
      </span>
      <span class="name-code" :title="t('grid.copyHint')" @click.stop="emit('copy', 'name')">
        <template v-for="(segment, position) in segments" :key="position">
          <mark v-if="segment.match">{{ segment.text }}</mark>
          <template v-else>{{ segment.text }}</template>
        </template>
      </span>
    </span>

    <span v-if="hovered" class="tip">
      <span v-if="entry.label" class="tip-label">{{ entry.label }}</span>
      <span class="tip-name mono">{{ entry.name }}</span>
      <template v-if="searching">
        <span v-if="textScore !== null"
          >{{ t("grid.textScore") }} {{ formatPercent(textScore) }}</span
        >
        <span v-if="visualScore !== null"
          >{{ t("grid.visualScore") }} {{ formatPercent(visualScore) }}</span
        >
        <span v-if="predictedFrom">{{ t("grid.predictedFrom", { from: predictedFrom }) }}</span>
      </template>
    </span>
  </button>
</template>

<style scoped>
.icon-cell {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--fg);
}

/* 名称区占位：图标仍在上方区域内居中；有中文名时两行 */
.icon-cell.with-name {
  padding-bottom: 32px;
}

.icon-cell.with-name:has(.name-label) {
  padding-bottom: 46px;
}

.icon-cell:hover,
.icon-cell.hovered {
  background: var(--surface-hover);
  z-index: 10;
}

/* URL 基准图标：浅淡同色系卡片，参考"General"选中态风格。
   用淡色底 + 同色系细描边 + 中色图标，轻盈但能识别，不喧宾夺主。 */
.icon-cell.active {
  border: 1px solid color-mix(in srgb, var(--anchor) 45%, transparent);
  background: color-mix(in srgb, var(--anchor) 10%, transparent);
  color: var(--anchor);
}

/* 激活状态下的名称：同色系中色，不抢图标 */
.icon-cell.active .name {
  color: var(--anchor);
}

.icon-cell.active .name mark {
  background: color-mix(in srgb, var(--anchor) 20%, transparent);
  color: var(--anchor);
}

.icon-cell.active .badge {
  color: var(--anchor);
}

.icon {
  display: block;
}

.icon :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

/* 名称在单元格宽度内单行截断为省略号，完整名称见悬浮 tooltip */
.name {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  text-align: center;
  color: var(--muted);
  pointer-events: none;
}

/* 中文名在上（主显示），code 在下（次要）；各自单行截断，点击即复制 */
.name-label,
.name-code {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: auto;
  cursor: copy;
}

.name-label:hover,
.name-code:hover {
  color: var(--accent);
}

.name-label {
  color: var(--fg);
  font-weight: 500;
  margin-bottom: 2px;
}

.name-code {
  color: var(--muted);
}

.name mark {
  background: var(--search-highlight-bg);
  color: inherit;
  border-radius: 2px;
}

.badge {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 9px;
  line-height: 12px;
  color: var(--accent);
  pointer-events: none;
}

.related-strong {
  border: 2px solid var(--related-strong);
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}

.related-medium {
  border: 1.5px solid var(--related-medium);
}

.related-weak {
  border: 1px solid var(--related-weak);
}

.tip {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  z-index: 5;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 8px;
  border-radius: var(--radius-control);
  background: var(--fg);
  color: var(--bg);
  font-size: 11px;
  line-height: 14px;
  white-space: nowrap;
  pointer-events: none;
}

.tip-name {
  font-weight: 600;
}
</style>
