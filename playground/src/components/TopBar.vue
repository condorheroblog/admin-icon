<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { useSettings } from "../composables/useSettings";
import { resolvedTheme } from "../composables/useTheme";

defineProps<{ total: number }>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { settings, setLocale, setTheme } = useSettings();

const numberFormat = new Intl.NumberFormat("en-US");

function toggleTheme() {
  setTheme(resolvedTheme.value === "dark" ? "light" : "dark");
}

function toggleSettings() {
  if (route.path === "/settings") router.back();
  else void router.push({ path: "/settings", query: route.query });
}
</script>

<template>
  <header class="topbar">
    <RouterLink class="brand" :to="{ path: '/', query: route.query }">
      <span class="brand-mark" aria-hidden="true" />
      <span class="brand-name">{{ t("app.title") }}</span>
    </RouterLink>
    <span class="total">{{ t("app.icons", { count: numberFormat.format(total) }) }}</span>

    <div class="spacer" />

    <div class="segmented" role="group" :aria-label="t('topbar.language')">
      <button
        type="button"
        :class="{ active: settings.locale === 'zh-CN' }"
        @click="setLocale('zh-CN')"
      >
        中文
      </button>
      <button type="button" :class="{ active: settings.locale === 'en' }" @click="setLocale('en')">
        English
      </button>
    </div>

    <button
      type="button"
      class="icon-button"
      :title="t('topbar.theme')"
      :aria-label="t('topbar.theme')"
      @click="toggleTheme"
    >
      <svg
        v-if="resolvedTheme === 'dark'"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg
        v-else
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"
        />
      </svg>
    </button>

    <button
      type="button"
      class="icon-button"
      :class="{ active: route.path === '/settings' }"
      :title="t('app.settings')"
      :aria-label="t('app.settings')"
      @click="toggleSettings"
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
          d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"
        />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </button>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: 56px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--fg);
  font-weight: 600;
}

.brand-mark {
  width: 12px;
  height: 12px;
  background: var(--accent);
  transform: rotate(45deg);
  border-radius: 2px;
}

.total {
  color: var(--muted);
  white-space: nowrap;
}

.spacer {
  flex: 1;
}

.segmented {
  display: flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  overflow: hidden;
}

.segmented button {
  padding: 4px 10px;
  border: 0;
  background: transparent;
  color: var(--muted);
}

.segmented button + button {
  border-left: 1px solid var(--border);
}

.segmented button.active {
  background: var(--surface-hover);
  color: var(--fg);
}

.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--fg);
}

.icon-button:hover {
  background: var(--surface-hover);
}

.icon-button.active {
  background: var(--surface-hover);
  color: var(--accent);
}

.icon-button svg {
  width: 18px;
  height: 18px;
}

@media (max-width: 639px) {
  .topbar {
    gap: 8px;
    padding: 0 12px;
  }

  .total {
    display: none;
  }
}
</style>
