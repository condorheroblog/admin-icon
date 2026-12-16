<script setup lang="ts">
import { onMounted, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import EmptyState from "./components/EmptyState.vue";
import ReloadPrompt from "./components/ReloadPrompt.vue";
import TopBar from "./components/TopBar.vue";
import AppMessage from "./components/common/AppMessage.vue";
import { useSettings } from "./composables/useSettings";
import { useTheme } from "./composables/useTheme";
import { type Catalog, useCatalog } from "./data/catalog";
import { resolveLocale } from "./i18n";

const { locale } = useI18n();
const { settings } = useSettings();

useTheme();

const catalog = shallowRef<Catalog | null>(null);
const error = ref<string | null>(null);

watch(
  () => settings.locale,
  (value) => {
    const next = resolveLocale(value);
    locale.value = next;
    document.documentElement.lang = next;
  },
  { immediate: true },
);

onMounted(async () => {
  try {
    catalog.value = await useCatalog();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause);
  }
});
</script>

<template>
  <div class="app">
    <TopBar :total="catalog?.entries.length ?? 0" />
    <main v-if="error" class="app-main">
      <EmptyState variant="error" :message="error" />
    </main>
    <RouterView v-else />
    <ReloadPrompt />
    <AppMessage />
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
</style>
