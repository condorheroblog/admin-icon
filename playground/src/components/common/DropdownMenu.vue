<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps<{ align?: "left" | "right" }>();

/** 菜单与触发器之间的间隙 */
const MENU_GAP = 4;
/** 菜单与视口边缘的最小间距 */
const MENU_MARGIN = 8;
/** 鼠标从触发器移到菜单途中允许的停顿 */
const CLOSE_DELAY = 150;

const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLElement | null>(null);
const menu = ref<HTMLElement | null>(null);
const open = ref(false);
const position = ref({ top: 0, left: 0 });

let closeTimer: number | undefined;

function cancelClose() {
  window.clearTimeout(closeTimer);
  closeTimer = undefined;
}

/** 菜单挂载在 body 上，按触发器在视口中的位置定位；下方放不下时翻到上方 */
function updatePosition() {
  const element = trigger.value;
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const width = menu.value?.offsetWidth ?? 0;
  const height = menu.value?.offsetHeight ?? 0;
  const below = rect.bottom + MENU_GAP;
  const above = rect.top - MENU_GAP - height;
  const top = below + height > window.innerHeight && above >= 0 ? above : below;
  const rawLeft = props.align === "right" ? rect.right - width : rect.left;
  const left = Math.max(MENU_MARGIN, Math.min(rawLeft, window.innerWidth - width - MENU_MARGIN));
  position.value = { top, left };
}

watch(open, async (value) => {
  if (!value) return;
  await nextTick();
  updatePosition();
});

function onTriggerEnter() {
  cancelClose();
  open.value = true;
}

/** 菜单已不在触发器的 DOM 子树里，移出时延迟关闭，给鼠标留出移动到菜单的时间 */
function onLeave() {
  cancelClose();
  closeTimer = window.setTimeout(() => {
    open.value = false;
  }, CLOSE_DELAY);
}

function onPointerDown(event: PointerEvent) {
  const target = event.target as Node | null;
  if (!open.value || !target) return;
  if (root.value?.contains(target) || menu.value?.contains(target)) return;
  cancelClose();
  open.value = false;
}

function onViewportChange() {
  if (open.value) updatePosition();
}

onMounted(() => {
  document.addEventListener("pointerdown", onPointerDown);
  // 捕获阶段监听，弹框 / 抽屉内部的滚动容器滚动时菜单也能跟随
  window.addEventListener("scroll", onViewportChange, true);
  window.addEventListener("resize", onViewportChange);
});

onBeforeUnmount(() => {
  cancelClose();
  document.removeEventListener("pointerdown", onPointerDown);
  window.removeEventListener("scroll", onViewportChange, true);
  window.removeEventListener("resize", onViewportChange);
});
</script>

<template>
  <!-- 悬浮或点击触发器都会展开；移出整个区域或点击外部收起 -->
  <div ref="root" class="dropdown" @pointerenter="onTriggerEnter" @pointerleave="onLeave">
    <div ref="trigger" class="dropdown-trigger" @click="open = !open">
      <slot name="trigger" :open="open" />
    </div>
  </div>

  <!-- 菜单挂到 body，浮在弹框 / 抽屉之上，不参与业务组件的布局与滚动 -->
  <Teleport to="body">
    <div
      v-if="open"
      ref="menu"
      class="dropdown-menu"
      :style="{ top: `${position.top}px`, left: `${position.left}px` }"
      @pointerenter="cancelClose"
      @pointerleave="onLeave"
    >
      <div class="dropdown-panel" role="menu" @click="open = false">
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dropdown {
  display: inline-flex;
}

.dropdown-trigger {
  display: inline-flex;
}

.dropdown-menu {
  position: fixed;
  z-index: 950;
}

.dropdown-panel {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 160px;
  max-height: 60vh;
  padding: 4px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.14);
}
</style>
