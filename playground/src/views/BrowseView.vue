<script setup lang="ts">
import type { Prediction } from "gpu-icons-search";
import type { PreparedQuery, SketchIndex, Stroke, StrokePoint } from "sketch-svg-match";
import { prepareQuery } from "sketch-svg-match";
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import EmptyState from "../components/EmptyState.vue";
import FilterRail from "../components/FilterRail.vue";
import IconGrid from "../components/IconGrid.vue";
import SearchBar from "../components/SearchBar.vue";
import SketchPanel from "../components/SketchPanel.vue";
import Toolbar from "../components/Toolbar.vue";
import { useSettings } from "../composables/useSettings";
import type { GridBlock } from "../composables/useVirtualGrid";
import { type Catalog, useCatalog } from "../data/catalog";
import { BAND_FLOOR, splitBands } from "../search/bands";
import { extractHighlightTerms } from "../search/highlight";
import { predictWords } from "../search/predict";
import { combineScores } from "../search/score";
import { createTextSearch, type IconMatch, type TextSearch, toScoreArray } from "../search/text";
import { getSketchIndex } from "../sketch";
import { clusterIcons, type Cluster } from "../sketch/cluster";
import { eraseStrokes } from "../sketch/eraser";
import {
  RELATED_LIMIT,
  RELATED_MIN_SCORE,
  type RelatedItem,
  scoreAll,
  tierOf,
} from "../sketch/score";

const SEARCH_DEBOUNCE = 200;
const HOVER_DEBOUNCE = 90;
const MATCH_THROTTLE = 80;
const LOW_END_DEBOUNCE = 180;
const LOW_END_THRESHOLD = 30;
const UNDO_LIMIT = 50;

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const { settings } = useSettings();

const numberFormat = new Intl.NumberFormat("en-US");

const catalog = shallowRef<Catalog | null>(null);
const loading = ref(true);
const loadError = ref<string | null>(null);

// 文字检索
const draft = ref(""); // 输入框内容（即时）
const query = ref(""); // 已生效的查询（防抖后）
const matches = shallowRef<Map<string, IconMatch>>(new Map());
const predictions = shallowRef<Prediction[]>([]);
const textScores = shallowRef<Float32Array | null>(null);
let search: TextSearch | null = null;
let searchController: AbortController | null = null;
let searchTimer: number | undefined;

// 筛选
const filters = reactive({ categories: [] as string[], variants: [] as string[] });
const categorySets = new Map<string, Set<number>>();
const variantSets = new Map<string, Set<number>>();

// 排序与基准：三选一（默认相关度）只在无搜索时生效；搜索时固定按相关度分段
const sort = ref<"related" | "nameAsc" | "nameDesc">("related");
const pinned = ref<string | null>(null);

// 视觉能力
const strokes = shallowRef<Stroke[]>([]);
const tool = ref<"pen" | "eraser">("pen");
const sketchOpen = ref(true);
const index = shallowRef<SketchIndex | null>(null);
const indexStatus = ref<"idle" | "building" | "ready" | "error">("idle");
const progress = ref(0);
const visualScores = shallowRef<Float32Array | null>(null);
const matchMs = ref<number | null>(null);

// 无搜索相关度排序：贪心聚类结果（按簇大小降序），切算法时重算
const clusters = shallowRef<Cluster[] | null>(null);

// 悬浮相似高亮
const hoverIndex = ref<number | null>(null);
const related = shallowRef<Map<number, RelatedItem>>(new Map());
const relatedCache = new Map<string, RelatedItem[]>();
let hoverTimer: number | undefined;

// ───────────────────────── 派生数据 ─────────────────────────

const hasQuery = computed(() => query.value.trim().length > 0);

/** 查询命中的 catalog 下标集合；查询为空时为 null（全部图标） */
const querySet = computed<Set<number> | null>(() => {
  const cat = catalog.value;
  if (!cat || !hasQuery.value) return null;
  const set = new Set<number>();
  for (const name of matches.value.keys()) {
    const position = cat.indexByName.get(name);
    if (position !== undefined) set.add(position);
  }
  return set;
});

function unionOf(names: readonly string[], sets: Map<string, Set<number>>): Set<number> | null {
  if (!names.length) return null;
  const out = new Set<number>();
  for (const name of names) {
    for (const position of sets.get(name) ?? []) out.add(position);
  }
  return out;
}

/** 同一维度内多选为并集；分类与变体之间为交集 */
const categoryFilter = computed(() => unionOf(filters.categories, categorySets));
const variantFilter = computed(() => unionOf(filters.variants, variantSets));

function countBy(
  sets: Map<string, Set<number>>,
  other: Set<number> | null,
): Record<string, number> {
  const base = querySet.value;
  const out: Record<string, number> = {};
  for (const [name, set] of sets) {
    let count = 0;
    for (const position of set) {
      if ((!base || base.has(position)) && (!other || other.has(position))) count++;
    }
    out[name] = count;
  }
  return out;
}

function countTotal(other: Set<number> | null): number {
  const cat = catalog.value;
  if (!cat) return 0;
  const base = querySet.value;
  if (!base && !other) return cat.entries.length;
  let count = 0;
  for (const position of base ?? other!) {
    if (!base || !other || other.has(position)) count++;
  }
  return count;
}

/** chip 计数随另一维度筛选变化 */
const categoryCounts = computed(() => countBy(categorySets, variantFilter.value));
const variantCounts = computed(() => countBy(variantSets, categoryFilter.value));
const allCategoryCount = computed(() => countTotal(variantFilter.value));
const allVariantCount = computed(() => countTotal(categoryFilter.value));

/** 文字查询或草图任一存在即处于搜索状态 */
const searching = computed(() => hasQuery.value || strokes.value.length > 0);

/**
 * 相关度打分：仅在搜索时计算。
 * - 文字搜索：纯文字分（不掺视觉分，语义可解释）
 * - 草图搜索：纯视觉分
 * - 两者同时存在时：文字优先融合（见搜索结果路径）
 * 无搜索时无意义（相关度排序走贪心聚类，不依赖这个分数）。
 */
const relevance = computed<((position: number) => number) | null>(() => {
  if (!searching.value) return null;
  const text = hasQuery.value ? textScores.value : null;
  const visual = visualScores.value;
  if (text && visual) return (position) => combineScores(text[position] ?? 0, visual[position]);
  if (text) return (position) => text[position] ?? 0;
  if (visual) return (position) => visual[position];
  return null;
});

/** 显示集合 = （字面召回 ∪ 预测召回）∩ 分类筛选 ∩ 变体筛选；搜索时按相关度分段 */
const results = computed<{ order: number[]; blocks: GridBlock[] }>(() => {
  const cat = catalog.value;
  if (!cat) return { order: [], blocks: [] };

  const base = querySet.value;
  const byCategory = categoryFilter.value;
  const byVariant = variantFilter.value;
  let out: number[] = [];
  for (let position = 0; position < cat.entries.length; position++) {
    if (base && !base.has(position)) continue;
    if (byCategory && !byCategory.has(position)) continue;
    if (byVariant && !byVariant.has(position)) continue;
    out.push(position);
  }

  const flat = (list: number[]) => ({
    order: list,
    blocks: [{ key: "all", label: "", count: list.length }],
  });

  const score = relevance.value;
  if (!score) {
    // 无搜索
    if (sort.value === "nameDesc") {
      out.reverse();
      return flat(out);
    }
    if (sort.value === "nameAsc") return flat(out);

    // 相关度：贪心聚类（簇按大小降序），每簇一个 block
    const clusterList = clusters.value;
    if (!clusterList) return flat(out); // 聚类未就绪时退回字母序，避免空白
    const inSet = new Set(out);
    const order: number[] = [];
    const blocks: GridBlock[] = [];
    for (const cluster of clusterList) {
      // canonical 下标 → catalog 下标[]（别名共享视觉分）
      const positions: number[] = [];
      for (const member of cluster.members) {
        const id = cat.indexSource[member]?.id;
        if (!id) continue;
        for (const position of cat.canonicalIndex.get(id) ?? []) {
          if (inSet.has(position)) positions.push(position);
        }
      }
      if (!positions.length) continue;
      // 簇内按字母序，视觉同族里保持稳定可读
      positions.sort((a, b) => a - b);
      blocks.push({
        key: `cluster-${cluster.seed}`,
        label: cat.indexSource[cluster.seed]?.id ?? "",
        count: positions.length,
      });
      order.push(...positions);
    }
    return { order, blocks };
  }

  // 搜索时只展示达到最低分段（>30%）的结果；名称排序不参与，固定按相关度
  out = out.filter((position) => score(position) >= BAND_FLOOR);

  // 相关度并列时保持名称升序
  out.sort((a, b) => score(b) - score(a) || a - b);
  return {
    order: out,
    blocks: splitBands(out, score).map((band) => ({
      key: band.label,
      label: band.label,
      count: band.count,
    })),
  };
});

const ordered = computed(() => results.value.order);
const blocks = computed(() => results.value.blocks);

/**
 * 基准优先级：草图 > 用户钉住的图标 > 无。
 * 文字搜索不再使用基准（默认基准已移除），避免无关图标噪声污染文字分；
 * 草图搜索的基准就是画笔本身，是核心功能。
 */
const anchor = computed(() => {
  const cat = catalog.value;
  if (strokes.value.length) return { kind: "sketch" as const, name: "", pinned: false };
  if (pinned.value && cat?.indexByName.has(pinned.value)) {
    return { kind: "icon" as const, name: pinned.value, pinned: true };
  }
  return { kind: "none" as const, name: "", pinned: false };
});

const anchorSvg = computed(() => {
  const cat = catalog.value;
  if (!cat || anchor.value.kind !== "icon") return null;
  const position = cat.indexByName.get(anchor.value.name);
  return position === undefined ? null : cat.entries[position].svg;
});

const highlightTerms = computed(() => {
  const terms = extractHighlightTerms(query.value);
  for (const prediction of predictions.value) {
    const word = prediction.word.toLowerCase();
    if (!terms.includes(word)) terms.push(word);
  }
  return terms;
});

const predictedFrom = computed(() => {
  const out = new Map<string, string>();
  for (const [name, match] of matches.value) {
    if (match.predictedFrom) out.set(name, match.predictedFrom.from);
  }
  return out;
});

const predictedWords = computed(() => predictions.value.map((prediction) => prediction.word));

const indexStatusText = computed(() => {
  if (indexStatus.value === "building") {
    return t("toolbar.indexBuilding", { percent: Math.round(progress.value * 100) });
  }
  if (indexStatus.value === "error") return t("toolbar.indexError");
  if (indexStatus.value === "idle") return t("toolbar.indexIdle");
  return t("toolbar.indexReady");
});

/** 工具行：图标数 · 最近一次匹配耗时 */
const statusText = computed(() => {
  if (indexStatus.value !== "ready" || matchMs.value === null) return indexStatusText.value;
  return t("toolbar.stats", {
    count: numberFormat.format(ordered.value.length),
    ms: matchMs.value.toFixed(1),
  });
});

/** 相关度排序提示信息：用于 Toolbar 问号悬浮层 */
const relatedInfo = computed(() => {
  const score = relevance.value;
  if (!score || ordered.value.length === 0) return null;
  const topPosition = ordered.value[0];
  const topScore = score(topPosition);
  const topName = catalog.value?.entries[topPosition].name ?? "";
  return {
    score: Math.round(topScore * 100),
    name: topName,
  };
});

/** 画板状态行：图标数 · 最近一次匹配耗时 */
const sketchStatus = computed(() => {
  const count = numberFormat.format(catalog.value?.entries.length ?? 0);
  if (matchMs.value === null) return count;
  return t("sketch.stats", { count, ms: matchMs.value.toFixed(1) });
});

// ───────────────────────── 文字检索 ─────────────────────────

function applyMatches(next: Map<string, IconMatch>, cat: Catalog) {
  matches.value = next;
  textScores.value = toScoreArray(next, cat.indexByName, cat.entries.length);
}

async function runSearch(value: string) {
  const cat = catalog.value;
  const engine = search;
  if (!cat || !engine) return;

  // 每次新输入取消上一次未完成的预测
  searchController?.abort();
  const controller = new AbortController();
  searchController = controller;

  // 字面结果先提交
  const literal = await engine.literal(value);
  if (controller.signal.aborted) return;
  applyMatches(literal.matches, cat);
  predictions.value = [];

  // 含操作符的查询不触发语义预测
  if (literal.operator || !value.trim()) return;
  const predicted = await predictWords(value, controller.signal);
  if (controller.signal.aborted || !predicted.length) return;

  // 预测结果随后合并
  const merged = await engine.merge(literal, predicted);
  if (controller.signal.aborted) return;
  applyMatches(merged, cat);
  predictions.value = predicted;
}

watch(draft, (value) => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    query.value = value;
  }, SEARCH_DEBOUNCE);
});

watch(query, (value) => {
  void runSearch(value);
});

function clearQuery() {
  draft.value = "";
  query.value = "";
}

// ───────────────────────── 筛选 ─────────────────────────

function toggleFilter(kind: "category" | "variant", name: string | null, multi: boolean) {
  const list = kind === "category" ? filters.categories : filters.variants;
  if (!name) {
    list.length = 0;
    return;
  }
  const position = list.indexOf(name);
  if (multi) {
    if (position >= 0) list.splice(position, 1);
    else list.push(name);
    return;
  }
  // 单击 = 单选；再次点击已选中的唯一项即取消
  if (list.length === 1 && position === 0) list.length = 0;
  else {
    list.length = 0;
    list.push(name);
  }
}

function resetFilters() {
  filters.categories.length = 0;
  filters.variants.length = 0;
}

// ───────────────────────── 视觉索引与打分 ─────────────────────────

let buildToken = 0;

async function ensureIndex() {
  const cat = catalog.value;
  if (!cat) return;
  const algorithm = settings.sketchAlgorithm;
  const token = ++buildToken;
  indexStatus.value = "building";
  progress.value = 0;
  try {
    // 构建期间沿用旧索引的结果，直到新索引就绪
    const built = await getSketchIndex(cat.indexSource, algorithm, (ratio) => {
      if (token === buildToken) progress.value = ratio;
    });
    if (token !== buildToken) return;
    index.value = built;
    indexStatus.value = "ready";
    progress.value = 1;
    // 聚类是纯主线程计算（dhash 约 50ms，hybrid 约 200-400ms），异步切到下一拍避免阻塞索引就绪回调
    clusters.value = null;
    window.setTimeout(() => {
      if (token !== buildToken) return;
      clusters.value = clusterIcons(built);
    }, 0);
  } catch (cause) {
    if (token !== buildToken) return;
    indexStatus.value = "error";
    console.error("[admin-icon] 视觉索引构建失败", cause);
  }
}

function recomputeVisual() {
  const cat = catalog.value;
  const built = index.value;
  if (!cat || !built || anchor.value.kind === "none") {
    visualScores.value = null;
    return;
  }

  let prepared: PreparedQuery | null = null;
  if (anchor.value.kind === "sketch") {
    prepared = prepareQuery(strokes.value, { algorithm: built.algorithm });
  } else {
    const position = cat.indexByName.get(anchor.value.name);
    if (position !== undefined) {
      // 直接复用索引中该图标的向量，零光栅化
      prepared = prepareQuery(
        { index: built, id: cat.entries[position].canonical },
        { algorithm: built.algorithm },
      );
    }
  }
  if (!prepared) {
    visualScores.value = null;
    return;
  }

  // index.ids 为 canonical 名；别名与其父图标共享同一分数
  const raw = scoreAll(built, prepared);
  const out = new Float32Array(cat.entries.length);
  for (let i = 0; i < built.ids.length; i++) {
    const positions = cat.canonicalIndex.get(built.ids[i]);
    if (!positions) continue;
    for (const position of positions) out[position] = raw[i];
  }
  visualScores.value = out;
}

// 基准随 索引 / 固定基准 / 是否有文字查询 变化
watch([index, pinned, hasQuery], () => {
  requestMatch("commit");
});

watch(
  () => settings.sketchAlgorithm,
  () => {
    void ensureIndex();
  },
);

// 实时匹配：同一时刻仅一个匹配在途，新请求排队，完成后只提交最后一次
const durations: number[] = [];
let matchTimer: number | undefined;
let lastScheduled = 0;
let inFlight = false;
let queued = false;

function isLowEnd(): boolean {
  if (durations.length < 5) return false;
  const total = durations.reduce((sum, value) => sum + value, 0);
  return total / durations.length > LOW_END_THRESHOLD;
}

async function executeMatch() {
  if (inFlight) {
    queued = true;
    return;
  }
  inFlight = true;
  try {
    const start = performance.now();
    recomputeVisual();
    matchMs.value = performance.now() - start;
    durations.push(matchMs.value);
    if (durations.length > 5) durations.shift();
  } finally {
    inFlight = false;
    if (queued) {
      queued = false;
      void executeMatch();
    }
  }
}

function requestMatch(mode: "draw" | "commit") {
  if (mode === "draw") {
    // 绘制中：节流 80ms；低端设备绘制中不刷新
    if (isLowEnd()) return;
    const wait = MATCH_THROTTLE - (performance.now() - lastScheduled);
    if (wait <= 0) {
      lastScheduled = performance.now();
      void executeMatch();
    } else if (matchTimer === undefined) {
      matchTimer = window.setTimeout(() => {
        matchTimer = undefined;
        lastScheduled = performance.now();
        void executeMatch();
      }, wait);
    }
    return;
  }

  // 抬笔 / 撤销 / 重做 / 清空：立即匹配；低端设备抬笔后 180ms 防抖
  window.clearTimeout(matchTimer);
  matchTimer = undefined;
  if (isLowEnd()) {
    matchTimer = window.setTimeout(() => {
      matchTimer = undefined;
      void executeMatch();
    }, LOW_END_DEBOUNCE);
    return;
  }
  void executeMatch();
}

// ───────────────────────── 悬浮相似高亮 ─────────────────────────

function computeRelated(catalogIndex: number): Map<number, RelatedItem> {
  const cat = catalog.value;
  const built = index.value;
  if (!cat || !built) return new Map();

  const canonical = cat.entries[catalogIndex].canonical;
  let list = relatedCache.get(canonical);
  if (!list) {
    const prepared = prepareQuery({ index: built, id: canonical }, { algorithm: built.algorithm });
    const raw = prepared ? scoreAll(built, prepared) : null;
    const picked: { id: string; score: number }[] = [];
    if (raw) {
      for (let i = 0; i < built.ids.length; i++) {
        if (built.ids[i] === canonical || raw[i] < RELATED_MIN_SCORE) continue;
        picked.push({ id: built.ids[i], score: raw[i] });
      }
    }
    picked.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

    // 排除自身；最多高亮 24 个
    list = [];
    for (const item of picked) {
      for (const position of cat.canonicalIndex.get(item.id) ?? []) {
        if (list.length >= RELATED_LIMIT) break;
        list.push({ index: position, score: item.score, tier: tierOf(item.score) });
      }
      if (list.length >= RELATED_LIMIT) break;
    }

    relatedCache.set(canonical, list);
    if (relatedCache.size > 512) {
      const oldest = relatedCache.keys().next().value;
      if (oldest !== undefined) relatedCache.delete(oldest);
    }
  }

  return new Map(list.map((item) => [item.index, item]));
}

function onHover(catalogIndex: number) {
  window.clearTimeout(hoverTimer);
  hoverTimer = window.setTimeout(() => {
    hoverIndex.value = catalogIndex;
    related.value = computeRelated(catalogIndex);
  }, HOVER_DEBOUNCE);
}

function clearHover() {
  window.clearTimeout(hoverTimer);
  hoverIndex.value = null;
  related.value = new Map();
}

// 索引、算法或筛选变化时清空缓存与高亮
watch(
  [
    index,
    () => settings.sketchAlgorithm,
    () => filters.categories.join(","),
    () => filters.variants.join(","),
  ],
  () => {
    relatedCache.clear();
    clearHover();
  },
);

function onSelect(catalogIndex: number) {
  const name = catalog.value?.entries[catalogIndex].name;
  if (!name) return;
  // 再次点击同一图标 → 取消钉住；点击其他图标 → 改钉新基准
  pinned.value = pinned.value === name ? null : name;
}

// ───────────────────────── 画板 ─────────────────────────

const history = shallowRef<Stroke[][]>([[]]);
const historyIndex = ref(0);
const canUndo = computed(() => historyIndex.value > 0);
const canRedo = computed(() => historyIndex.value < history.value.length - 1);
let eraseDirty = false;

function commit(next: Stroke[]) {
  const list = history.value.slice(0, historyIndex.value + 1);
  list.push(next);
  if (list.length > UNDO_LIMIT + 1) list.shift(); // 撤销栈上限 50
  history.value = list;
  historyIndex.value = list.length - 1;
  strokes.value = next;
}

function undo() {
  if (!canUndo.value) return;
  historyIndex.value -= 1;
  strokes.value = history.value[historyIndex.value];
  requestMatch("commit");
}

function redo() {
  if (!canRedo.value) return;
  historyIndex.value += 1;
  strokes.value = history.value[historyIndex.value];
  requestMatch("commit");
}

function clearSketch() {
  if (!strokes.value.length) return;
  commit([]);
  requestMatch("commit");
}

function onDrawEnd(stroke: Stroke) {
  commit([...strokes.value, stroke]);
  requestMatch("commit");
}

function onEraseStart() {
  eraseDirty = false;
}

function onErase(from: StrokePoint, to: StrokePoint, radius: number) {
  const next = eraseStrokes(strokes.value, from, to, radius);
  if (next === strokes.value) return;
  eraseDirty = true;
  strokes.value = next;
  requestMatch("draw");
}

function onEraseEnd() {
  if (!eraseDirty) return;
  commit(strokes.value);
  requestMatch("commit");
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
  )
    return;
  if (!event.metaKey && !event.ctrlKey) return;
  const key = event.key.toLowerCase();
  if (key === "z") {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
  } else if (key === "y") {
    event.preventDefault();
    redo();
  }
}

// ───────────────────────── 路由与 URL ─────────────────────────

function parseList(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function applyRouteQuery() {
  const cat = catalog.value;
  if (!cat) return;
  const params = route.query;

  const nextQuery = typeof params.q === "string" ? params.q : "";
  if (draft.value !== nextQuery) draft.value = nextQuery;
  if (query.value !== nextQuery) query.value = nextQuery;

  const nextCategories = parseList(params.category).filter((name) => categorySets.has(name));
  if (filters.categories.join(",") !== nextCategories.join(","))
    filters.categories = nextCategories;

  const nextVariants = parseList(params.variant).filter((label) => variantSets.has(label));
  if (filters.variants.join(",") !== nextVariants.join(",")) filters.variants = nextVariants;

  const nextSort =
    params.sort === "nameAsc" || params.sort === "nameDesc" ? params.sort : "related";
  if (sort.value !== nextSort) sort.value = nextSort;

  const nextPinned =
    typeof params.anchor === "string" && cat.indexByName.has(params.anchor) ? params.anchor : null;
  if (pinned.value !== nextPinned) pinned.value = nextPinned;
}

function syncRoute() {
  const next: Record<string, string> = {};
  if (hasQuery.value) next.q = query.value;
  if (filters.categories.length) next.category = filters.categories.join(",");
  if (filters.variants.length) next.variant = filters.variants.join(",");
  // 排序只在无搜索时有意义，URL 也只在此时写入；默认 related 省略
  if (!searching.value && sort.value !== "related") next.sort = sort.value;
  if (pinned.value) next.anchor = pinned.value;

  const current = route.query;
  const same =
    Object.keys(next).every((key) => current[key] === next[key]) &&
    Object.keys(current).every((key) => next[key] === current[key]);
  if (same) return;
  // 不堆积历史记录
  void router.replace({ query: next });
}

watch(
  () => route.fullPath,
  () => {
    applyRouteQuery();
  },
);

watch(
  [
    query,
    sort,
    pinned,
    () => filters.categories.join(","),
    () => filters.variants.join(","),
    () => strokes.length,
  ],
  () => {
    syncRoute();
  },
);

// ───────────────────────── 生命周期 ─────────────────────────

function toIndexSet(names: readonly string[], cat: Catalog): Set<number> {
  const set = new Set<number>();
  for (const name of names) {
    const position = cat.indexByName.get(name);
    if (position !== undefined) set.add(position);
  }
  return set;
}

onMounted(async () => {
  window.addEventListener("keydown", onKeydown);
  try {
    const cat = await useCatalog();
    catalog.value = cat;
    for (const category of cat.categories)
      categorySets.set(category.name, toIndexSet(category.names, cat));
    for (const variant of cat.variants ?? [])
      variantSets.set(variant.label, toIndexSet(variant.names, cat));
    // 文字搜索同时索引中文名（label）；无中文名时 labels 为空映射，行为不变
    const labels = new Map<string, string>();
    for (const entry of cat.entries) if (entry.label) labels.set(entry.name, entry.label);
    search = createTextSearch(cat.names, labels);
    applyRouteQuery();
    loading.value = false;
    // 默认按相关度排序，索引在首次需要时构建（Worker 中进行，不阻塞主线程）
    void ensureIndex();
  } catch (cause) {
    loadError.value = cause instanceof Error ? cause.message : String(cause);
    loading.value = false;
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  window.clearTimeout(searchTimer);
  window.clearTimeout(hoverTimer);
  window.clearTimeout(matchTimer);
  searchController?.abort();
});
</script>

<template>
  <div class="browse" :class="{ 'with-sketch': sketchOpen }">
    <section class="browse-main">
      <SearchBar
        v-model="draft"
        :sketch-open="sketchOpen"
        @toggle-sketch="sketchOpen = !sketchOpen"
      />

      <FilterRail
        v-if="catalog"
        :categories="catalog.categories"
        :variants="catalog.variants ?? []"
        :selected-categories="filters.categories"
        :selected-variants="filters.variants"
        :category-counts="categoryCounts"
        :variant-counts="variantCounts"
        :all-category-count="allCategoryCount"
        :all-variant-count="allVariantCount"
        @toggle-category="(name, multi) => toggleFilter('category', name, multi)"
        @toggle-variant="(label, multi) => toggleFilter('variant', label, multi)"
      />

      <Toolbar
        v-if="catalog"
        :sort="sort"
        :searching="searching"
        :anchor-kind="anchor.kind"
        :anchor-name="anchor.name"
        :anchor-pinned="anchor.pinned"
        :anchor-svg="anchorSvg"
        :predicted-words="predictedWords"
        :status="statusText"
        :related-info="relatedInfo"
        @update:sort="sort = $event"
        @unpin="pinned = null"
      />

      <div v-if="loading" class="skeleton" aria-busy="true">
        <div v-for="row in 6" :key="row" class="skeleton-row">
          <span v-for="column in 12" :key="column" class="skeleton-cell" />
        </div>
      </div>
      <EmptyState v-else-if="loadError" variant="error" :message="loadError" />
      <EmptyState
        v-else-if="!ordered.length"
        :variant="hasQuery ? 'query' : 'filter'"
        @action="hasQuery ? clearQuery() : resetFilters()"
      />
      <IconGrid
        v-else-if="catalog"
        :order="ordered"
        :blocks="blocks"
        :entries="catalog.entries"
        :icon-size="settings.iconSize"
        :show-names="settings.showNames"
        :searching="searching"
        :terms="highlightTerms"
        :related="related"
        :hover-index="hoverIndex"
        :text-scores="hasQuery ? textScores : null"
        :visual-scores="visualScores"
        :predicted-from="predictedFrom"
        :pinned-name="pinned"
        @hover="onHover"
        @leave="clearHover"
        @select="onSelect"
      />
    </section>

    <SketchPanel
      v-if="sketchOpen"
      :strokes="strokes"
      :tool="tool"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :status="sketchStatus"
      @update:tool="tool = $event"
      @undo="undo"
      @redo="redo"
      @clear="clearSketch"
      @collapse="sketchOpen = false"
      @draw-end="onDrawEnd"
      @erase-start="onEraseStart"
      @erase="onErase"
      @erase-end="onEraseEnd"
    />
  </div>
</template>

<style scoped>
.browse {
  display: grid;
  gap: 16px;
  align-items: start;
  padding: 16px;
}

.browse.with-sketch {
  grid-template-columns: minmax(0, 1fr) 320px;
}

.browse-main {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.skeleton {
  display: grid;
  gap: 8px;
}

.skeleton-row {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 8px;
}

.skeleton-cell {
  aspect-ratio: 1;
  border-radius: var(--radius-control);
  background: var(--surface);
}

@media (max-width: 1023px) {
  .browse.with-sketch {
    grid-template-columns: minmax(0, 1fr);
  }

  /* 单栏：画板变为顶部折叠面板 */
  .browse.with-sketch :deep(.sketch-panel) {
    order: -1;
  }
}
</style>
