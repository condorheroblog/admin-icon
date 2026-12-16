<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

/** 滚动超过该距离时才显示按钮 */
const SHOW_AFTER = 240;
/** 动画滚动时长 */
const DURATION = 320;

const visible = ref(false);
let raf = 0;

function onScroll() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    visible.value = window.scrollY > SHOW_AFTER;
  });
}

function scrollTop() {
  const start = window.scrollY;
  if (start <= 0) return;
  const startTime = performance.now();
  const step = (now: number) => {
    const ratio = Math.min((now - startTime) / DURATION, 1);
    // ease-out：先快后慢
    const eased = 1 - (1 - ratio) * (1 - ratio);
    window.scrollTo(0, start * (1 - eased));
    if (ratio < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

onMounted(() => {
  visible.value = window.scrollY > SHOW_AFTER;
  window.addEventListener("scroll", onScroll, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  cancelAnimationFrame(raf);
});
</script>

<template>
  <button
    v-show="visible"
    type="button"
    class="back-to-top"
    :title="t('common.backToTop')"
    :aria-label="t('common.backToTop')"
    @click="scrollTop"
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
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </svg>
  </button>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--bg);
  color: var(--fg);
  box-shadow: 0 2px 8px rgba(15, 17, 22, 0.12);
  transition:
    background-color 150ms ease,
    transform 150ms ease;
}

.back-to-top:hover {
  background: var(--surface-hover);
  transform: translateY(-1px);
}

.back-to-top svg {
  width: 20px;
  height: 20px;
}

@media (max-width: 639px) {
  .back-to-top {
    right: 16px;
    bottom: 16px;
  }
}
</style>
