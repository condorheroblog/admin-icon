import { computed, ref, watch } from "vue";
import { useSettings } from "./useSettings";

export type ResolvedTheme = "light" | "dark";

const media =
  typeof window === "undefined" ? null : window.matchMedia("(prefers-color-scheme: dark)");
const systemDark = ref(media?.matches ?? false);

media?.addEventListener("change", (event) => {
  systemDark.value = event.matches;
});

/** 实际生效的主题；system 模式跟随 prefers-color-scheme 并监听其变化 */
export const resolvedTheme = computed<ResolvedTheme>(() => {
  const { settings } = useSettings();
  if (settings.theme === "system") return systemDark.value ? "dark" : "light";
  return settings.theme;
});

/** 在 App 根组件调用一次：把主题写到 <html data-theme> */
export function useTheme() {
  const { setTheme } = useSettings();

  watch(
    resolvedTheme,
    (value) => {
      document.documentElement.dataset.theme = value;
    },
    { immediate: true },
  );

  return { theme: resolvedTheme, setTheme };
}
