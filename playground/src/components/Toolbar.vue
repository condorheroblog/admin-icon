<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{
  /** 排序方式；仅无搜索时生效，搜索时固定按相关度 */
  sort: "nameAsc" | "nameDesc";
  /** 搜索中（有输入、有笔画或有基准图标）：排序控件隐藏 */
  searching: boolean;
  /** none：没有搜索且没有基准图标 */
  baseKind: "none" | "sketch" | "icon";
  baseName: string;
  baseSvg: string | null;
  predictedWords: string[];
  status: string;
}>();

const emit = defineEmits<{
  "update:sort": [value: "nameAsc" | "nameDesc"];
  unpin: [];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="toolbar">
    <!-- 无搜索：名称排序；搜索中隐藏，固定按相关度分段 -->
    <div v-if="!searching" class="sort">
      <span class="label">{{ t("toolbar.sort") }}</span>
      <div class="segmented" role="group" :aria-label="t('toolbar.sort')">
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
    </div>

    <span v-if="baseKind !== 'none'" class="anchor">
      <span class="label">{{ t("toolbar.anchor") }}</span>
      <span v-if="baseKind === 'sketch'" class="anchor-chip is-sketch">
        {{ t("toolbar.anchorSketch") }}
      </span>
      <span v-else class="anchor-chip">
        <span v-if="baseSvg" class="anchor-icon" v-html="baseSvg" />
        <span class="anchor-name mono">{{ baseName }}</span>
        <button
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

/* 联排按钮：两个选项连在一起 */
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
