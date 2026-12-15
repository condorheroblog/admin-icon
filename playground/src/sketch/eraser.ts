import type { Stroke, StrokePoint } from "sketch-svg-match";

type Interval = [start: number, end: number];

/** 线段在轴向 [min, max] 内的参数区间 */
function axisInterval(start: number, delta: number, min: number, max: number): Interval | null {
  if (delta === 0) return start > min && start < max ? [0, 1] : null;
  const enter = (min - start) / delta;
  const exit = (max - start) / delta;
  return [Math.max(0, Math.min(enter, exit)), Math.min(1, Math.max(enter, exit))];
}

/** 线段与圆（圆心在原点）的参数区间 */
function circleInterval(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
): Interval | null {
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return x * x + y * y < radius * radius ? [0, 1] : null;
  const projection = -(x * dx + y * dy) / lenSq;
  const cross = x * dy - y * dx;
  const halfSpanSq = (radius * radius - (cross * cross) / lenSq) / lenSq;
  if (halfSpanSq <= 0) return null;
  const halfSpan = Math.sqrt(halfSpanSq);
  return [Math.max(0, projection - halfSpan), Math.min(1, projection + halfSpan)];
}

function lerp(a: StrokePoint, b: StrokePoint, t: number): StrokePoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** 没有任何笔画被擦到时返回原数组（引用相等），便于跳过重绘与重算 */
export function eraseStrokes(
  strokes: readonly Stroke[],
  from: StrokePoint,
  to: StrokePoint,
  radius: number,
): Stroke[] {
  const travelX = to.x - from.x;
  const travelY = to.y - from.y;
  const length = Math.hypot(travelX, travelY);
  const cos = length ? travelX / length : 1;
  const sin = length ? travelY / length : 0;

  function erasedInterval(a: StrokePoint, b: StrokePoint): Interval | null {
    const ox = a.x - from.x;
    const oy = a.y - from.y;
    const x = ox * cos + oy * sin;
    const y = oy * cos - ox * sin;
    const dx = (b.x - a.x) * cos + (b.y - a.y) * sin;
    const dy = (b.y - a.y) * cos - (b.x - a.x) * sin;

    const startCap = circleInterval(x, y, dx, dy, radius);
    if (!length) return startCap && startCap[0] < startCap[1] ? startCap : null;

    const along = axisInterval(x, dx, 0, length);
    const across = axisInterval(y, dy, -radius, radius);
    const middle: Interval | null =
      along && across ? [Math.max(along[0], across[0]), Math.min(along[1], across[1])] : null;
    const endCap = circleInterval(x - length, y, dx, dy, radius);

    let start = 1;
    let end = 0;
    for (const iv of [startCap, middle, endCap]) {
      if (iv && iv[0] < iv[1]) {
        start = Math.min(start, iv[0]);
        end = Math.max(end, iv[1]);
      }
    }
    return start < end ? [start, end] : null;
  }

  let changed = false;
  const remaining = strokes.flatMap((stroke) => {
    const pts = stroke.points;
    if (pts.length <= 1) {
      if (pts.length && erasedInterval(pts[0], pts[0])) {
        changed = true;
        return [];
      }
      return [stroke];
    }

    let clipped = false;
    let fragment: StrokePoint[] = [pts[0]];
    const fragments: Stroke[] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const iv = erasedInterval(a, b);
      if (!iv) {
        if (!fragment.length) fragment.push(a);
        fragment.push(b);
        continue;
      }
      clipped = true;
      const [s, e] = iv;
      if (s > 0) {
        if (!fragment.length) fragment.push(a);
        fragment.push(lerp(a, b, s));
      }
      if (fragment.length > 1) fragments.push({ ...stroke, points: fragment });
      fragment = e < 1 ? [lerp(a, b, e), b] : [];
    }

    if (!clipped) return [stroke];
    if (fragment.length > 1) fragments.push({ ...stroke, points: fragment });
    changed = true;
    return fragments;
  });

  return changed ? remaining : (strokes as Stroke[]);
}
