<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps<{ variant: "query" | "filter" | "error"; message?: string }>();
defineEmits<{ action: [] }>();

const { t } = useI18n();

const title = computed(() => {
  if (props.variant === "error") return t("error.title");
  return props.variant === "query" ? t("grid.emptyQuery") : t("grid.emptyFilter");
});

const actionLabel = computed(() =>
  props.variant === "query" ? t("grid.clearQuery") : t("grid.resetFilters"),
);

const subtitle = computed(() => {
  if (props.variant === "query") return t("grid.emptyQueryHint");
  if (props.variant === "filter") return t("grid.emptyFilterHint");
  return "";
});
</script>

<template>
  <div class="empty-card">
    <div class="empty-illustration" aria-hidden="true">
      <svg
        v-if="variant === 'query'"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="28" cy="28" r="16" />
        <path d="M40 40l12 12" />
        <path d="M22 28h12" />
        <path d="M28 22v12" />
      </svg>
      <svg
        v-else-if="variant === 'filter'"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 20h40" />
        <path d="M18 12v16" />
        <path d="M26 12v16" />
        <path d="M34 12v16" />
        <path d="M42 12v16" />
        <path d="M12 40h40" />
        <path d="M20 32v16" />
        <path d="M32 32v16" />
        <path d="M44 32v16" />
      </svg>
      <svg
        v-else
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="32" cy="32" r="24" />
        <path d="M32 20v14" />
        <path d="M32 42h.01" />
      </svg>
    </div>
    <p class="title">{{ title }}</p>
    <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
    <template v-if="variant === 'error'">
      <p class="detail mono">{{ message }}</p>
      <p class="hint">{{ t("error.hint") }}</p>
    </template>
    <button v-else type="button" class="action" @click="$emit('action')">
      {{ actionLabel }}
    </button>
  </div>
</template>

<style scoped>
.empty-card {
  display: grid;
  justify-items: center;
  gap: 12px;
  margin: 32px auto;
  padding: 48px 32px;
  max-width: 420px;
  text-align: center;
  border: 2px dashed var(--border);
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--surface) 50%, transparent);
}

.empty-illustration {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--muted) 10%, transparent);
  color: var(--muted);
}

.empty-illustration svg {
  width: 32px;
  height: 32px;
}

.title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--fg);
}

.subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.5;
}

.detail,
.hint {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.detail {
  max-width: 340px;
  overflow-wrap: anywhere;
}

.action {
  height: 34px;
  padding: 0 16px;
  margin-top: 4px;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.action:hover {
  background: var(--surface-hover);
  border-color: var(--accent);
}
</style>
