<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { useMessage } from "../composables/useMessage";
import { useSettings } from "../composables/useSettings";
import type { IconEntry } from "../data/catalog";
import { copyText } from "../utils/clipboard";
import { downloadPng, downloadSvg } from "../utils/download";
import { buildNameVariants } from "../utils/icon-names";
import DropdownMenu from "./common/DropdownMenu.vue";
import { OVERLAY_DIRECTIONS, OVERLAY_MODES } from "./common/overlay";
import OverlayPanel from "./common/OverlayPanel.vue";

const PRESET_COLORS = ["#1f2328", "#6b7280", "#2f6feb", "#3d9a7e", "#f5a524", "#e5484d"];
const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const props = defineProps<{ entry: IconEntry | null; prefix: string }>();

const emit = defineEmits<{
  close: [];
  filter: [categories: string[], variants: string[]];
}>();

const { t } = useI18n();
const router = useRouter();
const message = useMessage();
const { settings, setDetailMode, setDetailDirection } = useSettings();

/** 空串表示跟随主题色 */
const color = ref("");
const customColor = ref("");
const selected = ref(0);

const variants = computed(() =>
  props.entry ? buildNameVariants(props.prefix, props.entry.name) : [],
);
const currentName = computed(() => variants.value[selected.value] ?? "");
const hasMeta = computed(
  () => !!props.entry && !!(props.entry.categories.length || props.entry.variant),
);

watch(
  () => props.entry,
  () => {
    color.value = "";
    customColor.value = "";
    selected.value = 0;
  },
);

function themeColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim();
  return HEX_PATTERN.test(value) ? value : "#1f2328";
}

/** 下载用色：未手动选色时取当前主题前景色 */
function resolveColor(): string {
  return color.value || themeColor();
}

function selectColor(value: string) {
  color.value = value;
  customColor.value = value;
}

function useThemeColor() {
  color.value = "";
  customColor.value = "";
}

function onCustomInput(value: string) {
  customColor.value = value;
  const text = value.trim();
  if (HEX_PATTERN.test(text)) color.value = text;
}

async function copyName(text: string) {
  if (!text) return;
  const copied = await copyText(text);
  if (copied) message.success(t("message.copiedName", { text }));
  else message.error(t("message.copyFailed"));
}

/** 下拉里选中某个写法即直接复制 */
function copyVariant(index: number) {
  selected.value = index;
  void copyName(variants.value[index]);
}

function onDownloadSvg() {
  const entry = props.entry;
  if (!entry) return;
  downloadSvg({
    name: entry.name,
    svg: entry.svg,
    viewBox: entry.viewBox,
    color: resolveColor(),
  });
  message.success(t("message.downloadSvg", { name: entry.name }));
}

async function onDownloadPng() {
  const entry = props.entry;
  if (!entry) return;
  try {
    await downloadPng({
      name: entry.name,
      svg: entry.svg,
      viewBox: entry.viewBox,
      color: resolveColor(),
    });
    message.success(t("message.downloadPng", { name: entry.name }));
  } catch (cause) {
    console.error("[admin-icon] PNG 导出失败", cause);
    message.error(t("message.downloadFailed"));
  }
}

async function onCopyLink() {
  const entry = props.entry;
  if (!entry) return;
  const href = router.resolve({ path: "/", query: { icon: entry.name } }).href;
  const url = new URL(href, window.location.origin).href;
  const copied = await copyText(url);
  if (copied) message.success(t("message.copiedLink", { name: entry.name }));
  else message.error(t("message.copyFailed"));
}

function onFilter() {
  const entry = props.entry;
  if (!entry || !hasMeta.value) return;
  emit("filter", entry.categories, entry.variant ? [entry.variant] : []);
}
</script>

<template>
  <OverlayPanel
    :open="!!entry"
    :mode="settings.detailMode"
    :direction="settings.detailDirection"
    :title="t('detail.title')"
    @close="emit('close')"
  >
    <template #actions>
      <DropdownMenu align="right">
        <template #trigger>
          <button
            type="button"
            class="quick"
            :title="t('detail.quickSettings')"
            :aria-label="t('detail.quickSettings')"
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
              <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
              <circle cx="15" cy="7" r="2" />
              <circle cx="9" cy="17" r="2" />
            </svg>
          </button>
        </template>

        <p class="menu-label">{{ t("settings.detail.mode") }}</p>
        <button
          v-for="mode in OVERLAY_MODES"
          :key="mode"
          type="button"
          class="menu-item"
          :class="{ active: settings.detailMode === mode }"
          @click="setDetailMode(mode)"
        >
          <span class="check-slot">
            <svg
              v-if="settings.detailMode === mode"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span>{{ t(`settings.detail.modes.${mode}`) }}</span>
        </button>

        <template v-if="settings.detailMode === 'drawer'">
          <p class="menu-label">{{ t("settings.detail.direction") }}</p>
          <button
            v-for="direction in OVERLAY_DIRECTIONS"
            :key="direction"
            type="button"
            class="menu-item"
            :class="{ active: settings.detailDirection === direction }"
            @click="setDetailDirection(direction)"
          >
            <span class="check-slot">
              <svg
                v-if="settings.detailDirection === direction"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <span>{{ t(`settings.detail.directions.${direction}`) }}</span>
          </button>
        </template>
      </DropdownMenu>
    </template>

    <div v-if="entry" class="detail">
      <div class="preview">
        <span class="preview-icon" :style="{ color: color || undefined }" v-html="entry.svg" />
      </div>

      <div class="colors">
        <button
          type="button"
          class="swatch is-theme"
          :class="{ active: !color }"
          :title="t('detail.colorTheme')"
          :aria-label="t('detail.colorTheme')"
          @click="useThemeColor"
        />
        <button
          v-for="preset in PRESET_COLORS"
          :key="preset"
          type="button"
          class="swatch"
          :class="{ active: color.toLowerCase() === preset }"
          :style="{ background: preset }"
          :title="preset"
          :aria-label="preset"
          @click="selectColor(preset)"
        />
        <input
          class="color-text mono"
          type="text"
          spellcheck="false"
          :placeholder="t('detail.colorPlaceholder')"
          :aria-label="t('detail.colorCustom')"
          :value="customColor"
          @input="onCustomInput(($event.target as HTMLInputElement).value)"
        />
        <input
          class="color-picker"
          type="color"
          :aria-label="t('detail.colorCustom')"
          :value="color || themeColor()"
          @input="selectColor(($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="name-row">
        <DropdownMenu>
          <template #trigger="{ open }">
            <span class="name-select" :class="{ open }">
              <span class="name-value mono">{{ currentName }}</span>
              <svg
                class="caret"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path v-if="open" d="m6 15 6-6 6 6" />
                <path v-else d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </template>
          <button
            v-for="(variant, index) in variants"
            :key="variant"
            type="button"
            class="menu-item mono"
            :class="{ active: index === selected }"
            @click="copyVariant(index)"
          >
            <span class="check-slot">
              <svg
                v-if="index === selected"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <span>{{ variant }}</span>
          </button>
        </DropdownMenu>
        <button
          type="button"
          class="copy"
          :title="t('detail.copy')"
          :aria-label="t('detail.copy')"
          @click="copyName(currentName)"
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
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M4 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        class="meta"
        :disabled="!hasMeta"
        :title="hasMeta ? t('detail.categoryVariantHint') : undefined"
        @click="onFilter"
      >
        <span class="meta-title">{{ t("detail.categoryVariant") }}</span>
        <span class="meta-chips">
          <span v-for="category in entry.categories" :key="category" class="chip">
            {{ category }}
          </span>
          <span v-if="entry.variant" class="chip is-variant">{{ entry.variant }}</span>
          <span v-if="!hasMeta" class="meta-empty">{{ t("detail.noCategoryVariant") }}</span>
        </span>
      </button>

      <div class="actions">
        <button type="button" class="action" @click="onDownloadSvg">
          {{ t("detail.downloadSvg") }}
        </button>
        <button type="button" class="action" @click="onDownloadPng">
          {{ t("detail.downloadPng") }}
        </button>
        <button type="button" class="action" @click="onCopyLink">
          {{ t("detail.copyLink") }}
        </button>
      </div>
    </div>
  </OverlayPanel>
</template>

<style scoped>
.detail {
  display: grid;
  gap: 16px;
}

.preview {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 160px;
  border: 1px dashed var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
}

.preview-icon {
  display: block;
  width: 96px;
  height: 96px;
}

.preview-icon :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

.colors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.swatch {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px var(--border);
}

.swatch.is-theme {
  background: var(--fg);
}

.swatch.active {
  border-color: var(--accent);
}

.color-text {
  width: 104px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  font-size: 12px;
}

.color-text:focus {
  outline: none;
  border-color: var(--accent);
}

.color-picker {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  cursor: pointer;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.name-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  cursor: pointer;
}

.name-select.open {
  border-color: var(--accent);
}

.name-value {
  font-size: 13px;
}

.caret {
  width: 12px;
  height: 12px;
  color: var(--muted);
}

.copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  color: var(--muted);
}

.copy:hover {
  background: var(--surface-hover);
  color: var(--fg);
}

.copy svg {
  width: 16px;
  height: 16px;
}

.meta {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  text-align: left;
}

.meta:hover:not(:disabled) {
  border-color: var(--accent);
}

.meta:disabled {
  cursor: default;
}

.meta-title {
  color: var(--muted);
  font-size: 12px;
}

.meta-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg);
  font-size: 12px;
}

.chip.is-variant {
  border-color: var(--related-medium);
  color: var(--accent);
}

.meta-empty {
  color: var(--muted);
  font-size: 12px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.action {
  flex: 1;
  min-width: 120px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  font-size: 13px;
}

.action:hover {
  background: var(--surface-hover);
}

/* 面板右上角快捷设置按钮 */
.quick {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--muted);
}

.quick:hover {
  background: var(--surface-hover);
  color: var(--fg);
}

.quick svg {
  width: 16px;
  height: 16px;
}

.menu-label {
  margin: 6px 8px 2px;
  color: var(--muted);
  font-size: 11px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font-size: 13px;
  white-space: nowrap;
  text-align: left;
}

.menu-item:hover {
  background: var(--surface-hover);
}

.menu-item.active {
  color: var(--success);
}

.check-slot {
  flex: none;
  display: inline-flex;
  width: 14px;
  height: 14px;
}

.check-slot svg {
  width: 14px;
  height: 14px;
}
</style>
