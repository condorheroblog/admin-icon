<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{
  /** 排序方式；仅无搜索时生效，搜索时固定按相关度 */
  sort: "related" | "nameAsc" | "nameDesc";
  /** 搜索中（有输入或有笔画）：排序控件隐藏 */
  searching: boolean;
  /** none：没有搜索且未固定基准，基准为空 */
  anchorKind: "none" | "sketch" | "icon";
  anchorName: string;
  anchorPinned: boolean;
  anchorSvg: string | null;
  predictedWords: string[];
  status: string;
  /** 相关度提示：搜索时展示最高分信息；无搜索时为 null */
  relatedInfo: { score: number; name: string } | null;
}>();

const emit = defineEmits<{
  "update:sort": [value: "related" | "nameAsc" | "nameDesc"];
  unpin: [];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="toolbar">
    <!-- 无搜索：三选一排序；搜索中隐藏，固定按相关度分段 -->
    <div v-if="!searching" class="sort">
      <span class="label">{{ t("toolbar.sort") }}</span>
      <div class="segmented" role="group" :aria-label="t('toolbar.sort')">
        <button
          type="button"
          :class="{ active: sort === 'related' }"
          :aria-pressed="sort === 'related'"
          @click="emit('update:sort', 'related')"
        >
          {{ t("toolbar.related") }}
          <span class="related-help" @click.stop>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17.5" x2="12.01" y2="17.5" />
            </svg>
          </span>
        </button>
        <button
          type="button"
          :class="{ active: sort === 'nameAsc' }"
          :aria-pressed="sort === 'nameAsc'"
          :title="t('toolbar.nameAsc')"
          @click="emit('update:sort', 'nameAsc')"
        >
          {{ t("toolbar.nameAscShort") }}
        </button>
        <button
          type="button"
          :class="{ active: sort === 'nameDesc' }"
          :aria-pressed="sort === 'nameDesc'"
          :title="t('toolbar.nameDesc')"
          @click="emit('update:sort', 'nameDesc')"
        >
          {{ t("toolbar.nameDescShort") }}
        </button>
      </div>
      <div class="help-pop" role="tooltip">
        <div class="help-title">{{ t("toolbar.relatedHelpTitle") }}</div>
        <p v-if="searching">
          {{ t("toolbar.relatedHelpSearch") }}
        </p>
        <p v-else>
          {{ t("toolbar.relatedHelpNoSearch") }}
        </p>
        <p v-if="searching && relatedInfo" class="help-top">
          {{ t("toolbar.relatedHelpTop", { score: relatedInfo.score, name: relatedInfo.name }) }}
        </p>
        <p v-if="anchorKind !== 'none'" class="help-anchor">
          <template v-if="anchorKind === 'sketch'">{{
            t("toolbar.relatedHelpAnchorSketch")
          }}</template>
          <template v-else>{{ t("toolbar.relatedHelpAnchorIcon", { name: anchorName }) }}</template>
        </p>
      </div>
    </div>

    <span v-if="anchorKind !== 'none'" class="anchor">
      <span class="label">{{ t("toolbar.anchor") }}</span>
      <span v-if="anchorKind === 'sketch'" class="anchor-chip is-sketch">
        {{ t("toolbar.anchorSketch") }}
      </span>
      <span v-else class="anchor-chip">
        <span v-if="anchorSvg" class="anchor-icon" v-html="anchorSvg" />
        <span class="anchor-name mono">{{ anchorName }}</span>
        <button
          v-if="anchorPinned"
          type="button"
          class="unpin"
          :title="t('toolbar.unpin')"
          :aria-label="t('toolbar.unpin')"
          @click="emit('unpin')"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </span>
    </span>

    <span class="spacer" />

    <span v-if="predictedWords.length" class="predicted">
      {{ t("toolbar.predicted", { words: predictedWords.join(", ") }) }}
    </span>
    <span class="status mono">{{ status }}</span>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  min-height: 32px;
}

.label {
  color: var(--muted);
  font-size: 12px;
}

.sort,
.anchor {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

/* 联排按钮：三个选项连在一起 */
.segmented {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  overflow: hidden;
}

.segmented button {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  white-space: nowrap;
}

.segmented button + button {
  border-left: 1px solid var(--border);
}

.segmented button:hover {
  color: var(--fg);
}

.segmented button.active {
  background: var(--surface-hover);
  color: var(--fg);
}

/* "相关度" 后面的内联问号 SVG */
.related-help {
  display: inline-flex;
  align-items: center;
  margin-left: 4px;
  vertical-align: middle;
  opacity: 0.45;
  transition: opacity 0.15s;
}

.related-help:hover {
  opacity: 1;
}

.related-help svg {
  width: 12px;
  height: 12px;
  display: block;
}

/* 悬浮提示：挂在 .sort 容器上 */
.sort {
  position: relative;
}

.help-pop {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 100;
  min-width: 220px;
  max-width: 300px;
  padding: 10px 12px;
  border-radius: var(--radius-control);
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s;
  font-size: 12px;
  line-height: 1.6;
  color: var(--fg);
}

/* 只有悬浮到 ? 图标上才显示提示；tooltip 自身可继续悬浮 */
.sort:has(.related-help:hover) .help-pop,
.help-pop:hover {
  opacity: 1;
  pointer-events: auto;
}

.help-pop p {
  margin: 4px 0;
}

.help-title {
  font-weight: 600;
  margin-bottom: 4px;
}

.help-top {
  color: var(--accent);
}

.help-anchor {
  color: var(--muted);
}

.anchor-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
}

.anchor-chip.is-sketch {
  color: var(--accent);
  border-color: var(--related-medium);
}

.anchor-icon {
  width: 16px;
  height: 16px;
  display: inline-flex;
}

.anchor-icon :deep(svg) {
  width: 100%;
  height: 100%;
}

.anchor-name {
  font-size: 12px;
}

.unpin {
  display: inline-flex;
  padding: 2px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
}

.unpin:hover {
  background: var(--surface-hover);
  color: var(--fg);
}

.unpin svg {
  width: 12px;
  height: 12px;
}

.spacer {
  flex: 1;
}

.predicted {
  color: var(--muted);
  font-size: 12px;
  max-width: 40%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  color: var(--muted);
  font-size: 12px;
}
</style>
