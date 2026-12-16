<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import type { OverlayDirection, OverlayMode } from "./overlay";

const props = defineProps<{
  open: boolean;
  mode: OverlayMode;
  direction: OverlayDirection;
  title?: string;
}>();

const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();

// 打开期间锁定页面滚动，避免背景跟随滚动
watch(
  () => props.open,
  (open) => {
    document.body.style.overflow = open ? "hidden" : "";
  },
  { immediate: true },
);

// Esc 关闭；在捕获阶段拦截，避免同时触发页面上其他 Esc 逻辑（如清空搜索框）
function onKeydown(event: KeyboardEvent) {
  if (!props.open || event.key !== "Escape") return;
  event.stopPropagation();
  emit("close");
}

onMounted(() => {
  document.addEventListener("keydown", onKeydown, true);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKeydown, true);
  document.body.style.overflow = "";
});
</script>

<template>
  <Teleport to="body">
    <Transition name="overlay">
      <div v-if="open" class="overlay" :class="[`is-${mode}`, `from-${direction}`]">
        <div class="overlay-mask" @click="emit('close')" />
        <section class="overlay-panel" role="dialog" aria-modal="true" :aria-label="title">
          <header class="overlay-head">
            <h2 class="overlay-title">{{ title }}</h2>
            <div class="overlay-actions">
              <slot name="actions" />
              <button
                type="button"
                class="overlay-close"
                :title="t('common.close')"
                :aria-label="t('common.close')"
                @click="emit('close')"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          </header>
          <div class="overlay-body">
            <slot />
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 900;
  display: flex;
}

.overlay-mask {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
}

.overlay-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--bg);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.24);
}

/* 弹框：居中 */
.overlay.is-dialog {
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.overlay.is-dialog .overlay-panel {
  width: min(520px, 100%);
  max-height: 100%;
  border-radius: var(--radius-card);
}

/* 抽屉：贴边 */
.overlay.is-drawer.from-top {
  align-items: flex-start;
}

.overlay.is-drawer.from-bottom {
  align-items: flex-end;
}

.overlay.is-drawer.from-top .overlay-panel,
.overlay.is-drawer.from-bottom .overlay-panel {
  width: 100%;
  max-height: 80vh;
}

.overlay.is-drawer.from-top .overlay-panel {
  border-radius: 0 0 var(--radius-card) var(--radius-card);
}

.overlay.is-drawer.from-bottom .overlay-panel {
  border-radius: var(--radius-card) var(--radius-card) 0 0;
}

.overlay.is-drawer.from-left {
  justify-content: flex-start;
}

.overlay.is-drawer.from-right {
  justify-content: flex-end;
}

.overlay.is-drawer.from-left .overlay-panel,
.overlay.is-drawer.from-right .overlay-panel {
  width: min(420px, 90vw);
  height: 100%;
}

.overlay-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
}

.overlay-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.overlay-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.overlay-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--muted);
}

.overlay-close:hover {
  background: var(--surface-hover);
  color: var(--fg);
}

.overlay-close svg {
  width: 16px;
  height: 16px;
}

.overlay-body {
  flex: 1;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity 0.2s ease;
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

.overlay-enter-active .overlay-panel,
.overlay-leave-active .overlay-panel {
  transition: transform 0.2s ease;
}

.overlay-enter-from .overlay-panel,
.overlay-leave-to .overlay-panel {
  transform: scale(0.96);
}

.overlay.from-top.overlay-enter-from .overlay-panel,
.overlay.from-top.overlay-leave-to .overlay-panel {
  transform: translateY(-100%);
}

.overlay.from-bottom.overlay-enter-from .overlay-panel,
.overlay.from-bottom.overlay-leave-to .overlay-panel {
  transform: translateY(100%);
}

.overlay.from-left.overlay-enter-from .overlay-panel,
.overlay.from-left.overlay-leave-to .overlay-panel {
  transform: translateX(-100%);
}

.overlay.from-right.overlay-enter-from .overlay-panel,
.overlay.from-right.overlay-leave-to .overlay-panel {
  transform: translateX(100%);
}
</style>
