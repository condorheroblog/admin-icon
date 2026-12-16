<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { OVERLAY_DIRECTIONS, OVERLAY_MODES } from "../components/common/overlay";
import {
  ICON_SIZE,
  type LocaleSetting,
  SKETCH_ALGORITHMS,
  type ThemeSetting,
  useSettings,
} from "../composables/useSettings";
import { useCatalog } from "../data/catalog";

const { t } = useI18n();
const route = useRoute();
const {
  settings,
  setTheme,
  setLocale,
  setIconSize,
  setShowNames,
  setVirtualScroll,
  setDetailMode,
  setDetailDirection,
  setSketchAlgorithm,
  resetSettings,
} = useSettings();

const themes: ThemeSetting[] = ["light", "dark", "system"];
const locales: LocaleSetting[] = ["auto", "zh-CN", "en"];

const virtualScrollPros = [
  "settings.virtualScrollPro1",
  "settings.virtualScrollPro2",
  "settings.virtualScrollPro3",
];
const virtualScrollCons = ["settings.virtualScrollCon1", "settings.virtualScrollCon2"];

const themeLabel: Record<ThemeSetting, string> = {
  light: "settings.themeLight",
  dark: "settings.themeDark",
  system: "settings.themeSystem",
};

const localeLabel: Record<LocaleSetting, string> = {
  auto: "settings.languageAuto",
  "zh-CN": "settings.languageZh",
  en: "settings.languageEn",
};

const preview = ref<{ svg: string; name: string } | null>(null);

onMounted(async () => {
  try {
    const catalog = await useCatalog();
    const position = catalog.indexByName.get(catalog.defaultAnchor) ?? 0;
    const entry = catalog.entries[position];
    preview.value = entry ? { svg: entry.svg, name: entry.name } : null;
  } catch {
    preview.value = null;
  }
});

// 与 IconGrid 保持一致的单元格尺寸：列宽 = max(图标最小宽度, 名称宽度 + 左右内边距)；显示名称时行高再 +20
// 预览为单格示意，按预览名称自身宽度计算，体现"名字能放下"的观感
const cellWidth = computed(() => {
  const base = settings.iconSize + 24;
  if (!settings.showNames || !preview.value) return base;
  // 等宽字体近似：11px 字号下单字符约 6.6px；与网格 nameWidth 的兜底口径一致
  const nameW = preview.value.name.length * 11 * 0.6;
  return Math.max(base, nameW + 16);
});
const cellHeight = computed(() => settings.iconSize + 24 + (settings.showNames ? 20 : 0));
</script>

<template>
  <div class="settings">
    <header class="settings-head">
      <RouterLink class="back" :to="{ path: '/', query: route.query }">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M15 5 8 12l7 7" />
        </svg>
        <span>{{ t("settings.back") }}</span>
      </RouterLink>
      <h1>{{ t("settings.title") }}</h1>
    </header>

    <section class="card">
      <h2>{{ t("settings.appearance") }}</h2>

      <div class="field">
        <span class="field-label">{{ t("settings.theme") }}</span>
        <div class="options">
          <button
            v-for="theme in themes"
            :key="theme"
            type="button"
            class="option"
            :class="{ active: settings.theme === theme }"
            @click="setTheme(theme)"
          >
            {{ t(themeLabel[theme]) }}
          </button>
        </div>
      </div>

      <div class="field">
        <span class="field-label">{{ t("settings.language") }}</span>
        <div class="options">
          <button
            v-for="locale in locales"
            :key="locale"
            type="button"
            class="option"
            :class="{ active: settings.locale === locale }"
            @click="setLocale(locale)"
          >
            {{ t(localeLabel[locale]) }}
          </button>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>{{ t("settings.icon") }}</h2>

      <div class="field">
        <label class="field-label" for="icon-size">{{ t("settings.iconSize") }}</label>
        <div class="size">
          <input
            id="icon-size"
            type="range"
            :min="ICON_SIZE.min"
            :max="ICON_SIZE.max"
            :step="ICON_SIZE.step"
            :value="settings.iconSize"
            @input="setIconSize(Number(($event.target as HTMLInputElement).value))"
          />
          <output class="mono" for="icon-size">{{ settings.iconSize }}px</output>
        </div>
      </div>

      <div class="field">
        <span class="field-label">{{ t("settings.showNames") }}</span>
        <label class="toggle">
          <input
            type="checkbox"
            :checked="settings.showNames"
            @change="setShowNames(($event.target as HTMLInputElement).checked)"
          />
          <span>{{ t("settings.showNamesHint") }}</span>
        </label>
      </div>

      <div class="field">
        <span class="field-label">{{ t("settings.virtualScroll") }}</span>
        <label class="toggle">
          <input
            type="checkbox"
            :checked="settings.virtualScroll"
            @change="setVirtualScroll(($event.target as HTMLInputElement).checked)"
          />
          <span>{{ t("settings.virtualScrollHint") }}</span>
        </label>
      </div>

      <div class="notice" :class="{ enabled: settings.virtualScroll }">
        <p class="notice-title">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <span>{{ t("settings.virtualScrollNotice") }}</span>
        </p>
        <div class="notice-cols">
          <div class="notice-col is-pro">
            <span class="notice-head">{{ t("settings.virtualScrollPros") }}</span>
            <ul>
              <li v-for="key in virtualScrollPros" :key="key">{{ t(key) }}</li>
            </ul>
          </div>
          <div class="notice-col is-con">
            <span class="notice-head">{{ t("settings.virtualScrollCons") }}</span>
            <ul>
              <li v-for="key in virtualScrollCons" :key="key">{{ t(key) }}</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="preview-box">
        <div
          v-if="preview"
          class="preview-cell"
          :style="{
            width: `${cellWidth}px`,
            height: `${cellHeight}px`,
          }"
        >
          <span
            class="preview-icon"
            :style="{ width: `${settings.iconSize}px`, height: `${settings.iconSize}px` }"
            v-html="preview.svg"
          />
          <span v-if="settings.showNames" class="preview-name mono">{{ preview.name }}</span>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>{{ t("settings.detail.title") }}</h2>

      <div class="field">
        <span class="field-label">{{ t("settings.detail.mode") }}</span>
        <div class="options">
          <button
            v-for="mode in OVERLAY_MODES"
            :key="mode"
            type="button"
            class="option"
            :class="{ active: settings.detailMode === mode }"
            @click="setDetailMode(mode)"
          >
            {{ t(`settings.detail.modes.${mode}`) }}
          </button>
        </div>
      </div>

      <div v-if="settings.detailMode === 'drawer'" class="field">
        <span class="field-label">{{ t("settings.detail.direction") }}</span>
        <div class="options">
          <button
            v-for="direction in OVERLAY_DIRECTIONS"
            :key="direction"
            type="button"
            class="option"
            :class="{ active: settings.detailDirection === direction }"
            @click="setDetailDirection(direction)"
          >
            {{ t(`settings.detail.directions.${direction}`) }}
          </button>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>{{ t("settings.matcher.title") }}</h2>

      <div class="algorithms">
        <label
          v-for="algorithm in SKETCH_ALGORITHMS"
          :key="algorithm"
          class="algorithm"
          :class="{ active: settings.sketchAlgorithm === algorithm }"
        >
          <span class="algorithm-head">
            <input
              type="radio"
              name="sketch-algorithm"
              :value="algorithm"
              :checked="settings.sketchAlgorithm === algorithm"
              @change="setSketchAlgorithm(algorithm)"
            />
            <span class="algorithm-name">{{ t(`settings.matcherName.${algorithm}`) }}</span>
          </span>
          <span class="algorithm-desc">{{ t(`settings.matcher.${algorithm}`) }}</span>
        </label>
      </div>
    </section>

    <section class="card">
      <h2>{{ t("settings.reset") }}</h2>
      <button type="button" class="reset" @click="resetSettings()">
        {{ t("settings.resetAction") }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 16px;
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 16px;
}

.settings-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.settings-head h1 {
  margin: 0;
  font-size: 18px;
}

.back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  color: var(--fg);
}

.back:hover {
  background: var(--surface-hover);
}

.back svg {
  width: 16px;
  height: 16px;
}

.card {
  display: grid;
  gap: 16px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
}

.card h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.field {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
}

.field-label {
  color: var(--muted);
}

.options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.option {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
}

.option:hover {
  background: var(--surface-hover);
}

.option.active {
  border-color: var(--accent);
  color: var(--accent);
}

.size {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.size input[type="range"] {
  flex: 1;
  min-width: 0;
  accent-color: var(--accent);
}

.size output {
  width: 48px;
  text-align: right;
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.toggle input {
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--accent);
}

.toggle span {
  color: var(--muted);
  font-size: 12px;
}

/* 虚拟滚动利弊说明：开启后整块高亮，避免用户没看到影响就打开 */
.notice {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-control);
  background: var(--bg);
}

.notice.enabled {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--bg));
}

.notice-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}

.notice-title svg {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--accent);
}

.notice-cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.notice-col {
  display: grid;
  align-content: start;
  gap: 4px;
}

.notice-head {
  font-size: 12px;
  font-weight: 600;
}

.notice-col.is-pro .notice-head {
  color: var(--success);
}

.notice-col.is-con .notice-head {
  color: var(--danger);
}

.notice-col ul {
  margin: 0;
  padding-left: 16px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

/* 固定尺寸的预览区：图标尺寸变化只影响预览区内部，不挤压其他布局 */
.preview-box {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 160px;
  background: var(--bg);
  border: 1px dashed var(--border);
  border-radius: var(--radius-control);
}

/* 预览单元格：与真实网格同尺寸，直观展示图标 + 名称的整体占比 */
.preview-cell {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
}

.preview-icon {
  flex: none;
  display: inline-flex;
}

.preview-icon :deep(svg) {
  width: 100%;
  height: 100%;
}

.preview-name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  color: var(--muted);
}

.algorithms {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.algorithm {
  display: grid;
  align-content: start;
  gap: 4px;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  cursor: pointer;
}

.algorithm.active {
  border-color: var(--accent);
}

.algorithm-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.algorithm input {
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--accent);
}

.algorithm-name {
  font-weight: 600;
}

.algorithm-desc {
  padding-left: 24px;
  color: var(--muted);
  font-size: 12px;
}

.reset {
  justify-self: start;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
}

.reset:hover {
  background: var(--surface-hover);
}

@media (max-width: 639px) {
  .field {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .notice-cols {
    grid-template-columns: minmax(0, 1fr);
  }

  .algorithms {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
