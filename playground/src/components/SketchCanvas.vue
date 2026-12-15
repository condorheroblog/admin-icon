<script setup lang="ts">
import type { Stroke, StrokePoint } from "sketch-svg-match";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { resolvedTheme } from "../composables/useTheme";

const props = defineProps<{
  strokes: readonly Stroke[];
  tool: "pen" | "eraser";
  lineWidth: number;
  eraserWidth: number;
}>();

const emit = defineEmits<{
  "draw-start": [point: StrokePoint];
  "draw-end": [stroke: Stroke];
  "erase-start": [];
  erase: [from: StrokePoint, to: StrokePoint, radius: number];
  "erase-end": [];
}>();

const MAX_POINTS = 4096;
const MIN_DISTANCE = 0.008;
const MAX_DPR = 2;

const canvas = ref<HTMLCanvasElement | null>(null);

let active: StrokePoint[] | null = null;
let lastErase: StrokePoint | null = null;
let pointerId: number | null = null;
let frame = 0;
let observer: ResizeObserver | undefined;

function side(): number {
  return canvas.value?.getBoundingClientRect().width || 1;
}

/** 归一化坐标 [0, 1]，画布缩放不丢失内容 */
function toNormalized(event: { clientX: number; clientY: number }): StrokePoint {
  const rect = canvas.value!.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  };
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}

function drawStroke(
  context: CanvasRenderingContext2D,
  points: readonly StrokePoint[],
  size: number,
) {
  if (!points.length) return;
  if (points.length === 1) {
    // 单点笔画画成圆点
    context.beginPath();
    context.arc(points[0].x * size, points[0].y * size, props.lineWidth / 2, 0, Math.PI * 2);
    context.fill();
    return;
  }
  context.beginPath();
  context.moveTo(points[0].x * size, points[0].y * size);
  for (let i = 1; i < points.length - 1; i++) {
    const midX = ((points[i].x + points[i + 1].x) / 2) * size;
    const midY = ((points[i].y + points[i + 1].y) / 2) * size;
    context.quadraticCurveTo(points[i].x * size, points[i].y * size, midX, midY);
  }
  const last = points[points.length - 1];
  context.lineTo(last.x * size, last.y * size);
  context.stroke();
}

function draw() {
  frame = 0;
  const element = canvas.value;
  const context = element?.getContext("2d");
  if (!element || !context) return;

  const size = side();
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const pixels = Math.round(size * dpr);
  if (element.width !== pixels || element.height !== pixels) {
    element.width = pixels;
    element.height = pixels;
  }
  // 之后所有绘制使用 CSS px 坐标
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, size, size);

  const styles = getComputedStyle(document.documentElement);
  const border = styles.getPropertyValue("--border").trim();
  const ink = styles.getPropertyValue("--fg").trim();

  // 辅助线
  context.strokeStyle = border;
  context.lineWidth = 1;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(size / 2, 0);
  context.lineTo(size / 2, size);
  context.moveTo(0, size / 2);
  context.lineTo(size, size / 2);
  context.stroke();
  context.setLineDash([]);

  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = props.lineWidth;
  context.strokeStyle = ink;
  context.fillStyle = ink;
  for (const stroke of props.strokes) drawStroke(context, stroke.points, size);
  if (active) drawStroke(context, active, size);
}

function onPointerDown(event: PointerEvent) {
  // 鼠标仅左键
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (pointerId !== null) return;
  pointerId = event.pointerId;
  try {
    canvas.value?.setPointerCapture(event.pointerId);
  } catch {
    // 指针已失效（如合成事件）时无法捕获，继续按普通事件绘制
  }

  const point = toNormalized(event);
  if (props.tool === "pen") {
    active = [point];
    emit("draw-start", point);
  } else {
    lastErase = point;
    emit("erase-start");
    emit("erase", point, point, props.eraserWidth / side());
  }
  schedule();
}

function onPointerMove(event: PointerEvent) {
  if (pointerId !== event.pointerId) return;

  if (props.tool === "pen") {
    if (!active) return;
    // 使用 getCoalescedEvents() 补齐采样
    const coalesced = event.getCoalescedEvents?.() ?? [];
    const samples = coalesced.length ? coalesced : [event];
    for (const sample of samples) {
      if (active.length >= MAX_POINTS) break;
      const point = toNormalized(sample);
      const last = active[active.length - 1];
      // 相邻采样点归一化距离 < 0.008 时丢弃
      if (Math.hypot(point.x - last.x, point.y - last.y) < MIN_DISTANCE) continue;
      active.push(point);
    }
  } else if (lastErase) {
    const point = toNormalized(event);
    emit("erase", lastErase, point, props.eraserWidth / side());
    lastErase = point;
  }
  schedule();
}

function finish(event: PointerEvent) {
  if (pointerId !== event.pointerId) return;
  pointerId = null;
  const element = canvas.value;
  if (element?.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);

  if (props.tool === "pen") {
    if (active) {
      emit("draw-end", { points: active });
      active = null;
    }
  } else if (lastErase) {
    lastErase = null;
    emit("erase-end");
  }
  schedule();
}

watch(() => props.strokes, schedule);
watch(() => props.tool, schedule);
watch(resolvedTheme, schedule);

onMounted(() => {
  schedule();
  if (typeof ResizeObserver !== "undefined" && canvas.value) {
    observer = new ResizeObserver(schedule);
    observer.observe(canvas.value);
  }
});

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame);
  observer?.disconnect();
});
</script>

<template>
  <canvas
    ref="canvas"
    class="sketch-canvas"
    :class="`tool-${tool}`"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="finish"
    @pointercancel="finish"
    @lostpointercapture="finish"
  />
</template>

<style scoped>
.sketch-canvas {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  background: var(--surface);
  border: 1px dashed var(--border);
  touch-action: none;
  cursor: crosshair;
}

.sketch-canvas.tool-eraser {
  cursor: cell;
}
</style>
