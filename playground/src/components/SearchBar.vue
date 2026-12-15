<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import SyntaxHelp from "./SyntaxHelp.vue";

const props = defineProps<{ modelValue: string; sketchOpen: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: string]; "toggle-sketch": [] }>();

const { t } = useI18n();

const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const helpOpen = ref(false);

function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return (
    !!target &&
    (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
  );
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "/" && !isTyping(event) && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    input.value?.focus();
    input.value?.select();
    return;
  }
  if (event.key === "Escape") {
    if (helpOpen.value) helpOpen.value = false;
    else if (props.modelValue) emit("update:modelValue", "");
  }
}

function onPointerDown(event: PointerEvent) {
  if (!helpOpen.value) return;
  const target = event.target as Node | null;
  if (root.value && target && !root.value.contains(target)) helpOpen.value = false;
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  document.addEventListener("pointerdown", onPointerDown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  document.removeEventListener("pointerdown", onPointerDown);
});
</script>

<template>
  <div ref="root" class="search-bar">
    <div class="field">
      <svg
        class="field-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref="input"
        class="input"
        type="text"
        inputmode="search"
        autocomplete="off"
        spellcheck="false"
        :value="modelValue"
        :placeholder="t('search.placeholder')"
        :aria-label="t('search.placeholder')"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <button
        v-if="modelValue"
        type="button"
        class="clear"
        :title="t('search.clear')"
        :aria-label="t('search.clear')"
        @click="emit('update:modelValue', '')"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>

    <button
      type="button"
      class="ghost-button"
      :class="{ active: helpOpen }"
      :title="t('search.syntax')"
      :aria-label="t('search.syntax')"
      :aria-expanded="helpOpen"
      @click="helpOpen = !helpOpen"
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
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01" />
      </svg>
    </button>

    <button
      type="button"
      class="ghost-button"
      :class="{ active: sketchOpen }"
      :title="sketchOpen ? t('search.sketchHide') : t('search.sketch')"
      :aria-label="sketchOpen ? t('search.sketchHide') : t('search.sketch')"
      :aria-pressed="sketchOpen"
      @click="emit('toggle-sketch')"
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
        <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
      </svg>
    </button>

    <SyntaxHelp v-if="helpOpen" />
  </div>
</template>

<style scoped>
.search-bar {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
}

.field {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 8px 0 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
}

.field:focus-within {
  border-color: var(--accent);
}

.field-icon {
  width: 16px;
  height: 16px;
  color: var(--muted);
  flex: none;
}

.input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  outline: none;
}

.input::placeholder {
  color: var(--muted);
}

.clear {
  display: inline-flex;
  padding: 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
}

.clear:hover {
  background: var(--surface-hover);
  color: var(--fg);
}

.clear svg {
  width: 14px;
  height: 14px;
}

.ghost-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: transparent;
}

.ghost-button:hover,
.ghost-button.active {
  background: var(--surface-hover);
}

.ghost-button svg {
  width: 18px;
  height: 18px;
}
</style>
