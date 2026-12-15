<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useRegisterSW } from "virtual:pwa-register/vue";

const { t } = useI18n();
const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW();

function close() {
  offlineReady.value = false;
  needRefresh.value = false;
}
</script>

<template>
  <div v-if="offlineReady || needRefresh" class="pwa-toast" role="alert">
    <span>{{ needRefresh ? t("pwa.update") : t("pwa.offlineReady") }}</span>
    <button v-if="needRefresh" type="button" @click="updateServiceWorker(true)">
      {{ t("pwa.reload") }}
    </button>
    <button type="button" @click="close">
      {{ t("pwa.close") }}
    </button>
  </div>
</template>

<style scoped>
.pwa-toast {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--fg);
  color: var(--bg);
  border-radius: var(--radius-card);
  box-shadow: 0 8px 24px rgb(0 0 0 / 20%);
}

.pwa-toast button {
  height: 28px;
  padding: 0 10px;
  border: 1px solid currentColor;
  border-radius: var(--radius-control);
  background: transparent;
}
</style>
