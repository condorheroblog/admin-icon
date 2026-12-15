<script setup lang="ts">
import { useI18n } from "vue-i18n";

const { t } = useI18n();

/** 语法面板固定 6 行 */
const rows = [
  ["home outline", "search.help.both"],
  ["home | house", "search.help.either"],
  ["'home", "search.help.exact"],
  ["^home", "search.help.start"],
  ["home$", "search.help.end"],
  ["!outline", "search.help.not"],
] as const;
</script>

<template>
  <div class="syntax-help" role="dialog" :aria-label="t('search.help.title')">
    <p class="title">{{ t("search.help.title") }}</p>
    <ul>
      <li v-for="[example, key] in rows" :key="example">
        <code class="mono">{{ example }}</code>
        <span>{{ t(key) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.syntax-help {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 20;
  min-width: 280px;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  box-shadow: 0 8px 24px rgb(0 0 0 / 12%);
}

.title {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 12px;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 4px;
}

li {
  display: grid;
  grid-template-columns: 132px 1fr;
  align-items: center;
  gap: 8px;
}

code {
  padding: 2px 6px;
  background: var(--surface);
  border-radius: 4px;
  font-size: 12px;
}
</style>
