import type { SketchAlgorithm, SketchIndex } from "sketch-svg-match";
import { deserializeIndex, mergeIndexes } from "sketch-svg-match";
import { createWorkerIndexer } from "sketch-svg-match/worker";
import SketchWorker from "./sketch-index.worker?worker";

export interface SketchSource {
  id: string;
  svg: string;
}

/** 分块构建：Worker 不回报进度，按块完成后合并（mergeIndexes），进度才有真实刻度 */
const CHUNK_SIZE = 512;

const indexer = createWorkerIndexer(() => new SketchWorker());
const cache = new Map<SketchAlgorithm, SketchIndex>();
const inflight = new Map<SketchAlgorithm, Promise<SketchIndex>>();

function chunkSource(source: readonly SketchSource[]): SketchSource[][] {
  const chunks: SketchSource[][] = [];
  for (let i = 0; i < source.length; i += CHUNK_SIZE) chunks.push(source.slice(i, i + CHUNK_SIZE));
  return chunks;
}

async function build(
  source: readonly SketchSource[],
  algorithm: SketchAlgorithm,
  onProgress?: (ratio: number) => void,
): Promise<SketchIndex> {
  const chunks = chunkSource(source);
  if (!chunks.length) throw new Error("没有可索引的图标");

  const parts: SketchIndex[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const buffer = await indexer.build(chunks[i], { algorithm, extractContours: true });
    parts.push(deserializeIndex(buffer)); // 预计算 L2 范数
    onProgress?.((i + 1) / chunks.length);
  }

  const index = parts.length === 1 ? parts[0] : mergeIndexes(parts);
  cache.set(algorithm, index);
  return index;
}

/** source：[{ id: canonical, svg }]，只收 canonical 图标（去重）；按算法缓存于内存 */
export function getSketchIndex(
  source: readonly SketchSource[],
  algorithm: SketchAlgorithm,
  onProgress?: (ratio: number) => void,
): Promise<SketchIndex> {
  const cached = cache.get(algorithm);
  if (cached) return Promise.resolve(cached);

  const pending = inflight.get(algorithm);
  if (pending) return pending;

  const task = build(source, algorithm, onProgress).finally(() => inflight.delete(algorithm));
  inflight.set(algorithm, task);
  return task;
}
