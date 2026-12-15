import type { SketchAlgorithm } from "sketch-svg-match";
import { reactive, watch } from "vue";

export const ICON_SIZE = { min: 16, max: 128, step: 4, default: 24 } as const;

export function clampIconSize(size: number): number {
  return Math.min(ICON_SIZE.max, Math.max(ICON_SIZE.min, Math.round(size)));
}

export function parseIconSize(raw: string | null | undefined): number {
  const n = Number(raw);
  return raw && Number.isFinite(n) ? clampIconSize(n) : ICON_SIZE.default;
}

export type ThemeSetting = "light" | "dark" | "system";
export type LocaleSetting = "auto" | "zh-CN" | "en";

export interface Settings {
  version: 1;
  theme: ThemeSetting;
  locale: LocaleSetting;
  iconSize: number;
  /** 网格中是否在图标下方常显名称 */
  showNames: boolean;
  sketchAlgorithm: SketchAlgorithm;
}

export const SKETCH_ALGORITHMS: readonly SketchAlgorithm[] = [
  "hybrid",
  "distance-grid",
  "hog",
  "dhash",
];
export const STORAGE_KEY = "admin-icon-playground:settings";

const THEMES: readonly ThemeSetting[] = ["light", "dark", "system"];
const LOCALES: readonly LocaleSetting[] = ["auto", "zh-CN", "en"];

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  theme: "system",
  locale: "auto",
  iconSize: ICON_SIZE.default,
  showNames: false,
  sketchAlgorithm: "hybrid",
};

/** 读取时校验 version、枚举值与尺寸范围，非法值回退默认 */
export function sanitizeSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
  const value = raw as Partial<Record<keyof Settings, unknown>>;
  if (value.version !== 1) return { ...DEFAULT_SETTINGS };
  return {
    version: 1,
    theme: THEMES.includes(value.theme as ThemeSetting)
      ? (value.theme as ThemeSetting)
      : DEFAULT_SETTINGS.theme,
    locale: LOCALES.includes(value.locale as LocaleSetting)
      ? (value.locale as LocaleSetting)
      : DEFAULT_SETTINGS.locale,
    iconSize:
      typeof value.iconSize === "number" && Number.isFinite(value.iconSize)
        ? clampIconSize(value.iconSize)
        : DEFAULT_SETTINGS.iconSize,
    showNames: typeof value.showNames === "boolean" ? value.showNames : DEFAULT_SETTINGS.showNames,
    sketchAlgorithm: SKETCH_ALGORITHMS.includes(value.sketchAlgorithm as SketchAlgorithm)
      ? (value.sketchAlgorithm as SketchAlgorithm)
      : DEFAULT_SETTINGS.sketchAlgorithm,
  };
}

function readStorage(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

const settings = reactive<Settings>(sanitizeSettings(readStorage()));

watch(settings, () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // 隐私模式等场景下无法写入，忽略
  }
});

export function useSettings() {
  function setTheme(theme: ThemeSetting) {
    settings.theme = theme;
  }

  function setLocale(locale: LocaleSetting) {
    settings.locale = locale;
  }

  function setIconSize(size: number) {
    settings.iconSize = clampIconSize(size);
  }

  function setShowNames(show: boolean) {
    settings.showNames = show;
  }

  function setSketchAlgorithm(algorithm: SketchAlgorithm) {
    settings.sketchAlgorithm = algorithm;
  }

  function resetSettings() {
    Object.assign(settings, DEFAULT_SETTINGS);
  }

  return {
    settings,
    setTheme,
    setLocale,
    setIconSize,
    setShowNames,
    setSketchAlgorithm,
    resetSettings,
  };
}
