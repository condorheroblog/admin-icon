import { createI18n } from "vue-i18n";
import en from "../locales/en";
import zhCN from "../locales/zh-CN";

export type Locale = "zh-CN" | "en";

export function resolveLocale(setting: "auto" | Locale): Locale {
  if (setting !== "auto") return setting;
  return navigator.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export const i18n = createI18n({
  legacy: false, // Composition API 模式
  globalInjection: true, // 模板中可用 $t
  locale: resolveLocale("auto"),
  fallbackLocale: "en",
  messages: { "zh-CN": zhCN, en },
});
