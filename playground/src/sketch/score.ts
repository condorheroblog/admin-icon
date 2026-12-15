import type { PreparedQuery, SketchIndex } from "sketch-svg-match";

const POPCOUNT = new Uint8Array(256);
for (let i = 0; i < 256; i++) POPCOUNT[i] = (i & 1) + POPCOUNT[i >> 1];

export type RelatedTier = "strong" | "medium" | "weak";

export interface RelatedItem {
  /** catalog 下标 */
  index: number;
  score: number;
  tier: RelatedTier;
}

/** 悬浮相似高亮：score ≥ 0.60，取前 24 个 */
export const RELATED_MIN_SCORE = 0.6;
export const RELATED_LIMIT = 24;

export function tierOf(score: number): RelatedTier {
  if (score >= 0.9) return "strong";
  if (score >= 0.75) return "medium";
  return "weak";
}

/**
 * 对索引中全部图标打分（不截断 top-K），输出与 index.ids 对齐的 Float32Array。
 * - 向量算法：余弦相似度映射到 [0, 1]
 * - dhash：按位汉明距离映射
 * - 范数过小的条目视为无效，跳过（分数保持 0）
 */
export function scoreAll(index: SketchIndex, query: PreparedQuery): Float32Array {
  const { ids, dims, algorithm } = index;
  const out = new Float32Array(ids.length);
  if (algorithm !== query.algorithm || dims !== query.dims) return out;

  if (algorithm === "dhash") {
    const vecs = index.vectors as Uint8Array;
    const q = query.vectors as Uint8Array;
    const inv = 1 / (dims * 8);
    for (let i = 0; i < ids.length; i++) {
      const base = i * dims;
      let diff = 0;
      for (let j = 0; j < dims; j++) diff += POPCOUNT[q[j] ^ vecs[base + j]];
      out[i] = 1 - diff * inv;
    }
    return out;
  }

  const vecs = index.vectors as Int8Array;
  const norms = index.norms!;
  const q = query.vectors as Int8Array;
  const qNorm = query.norms?.[0] ?? 0;
  if (qNorm < 1e-8) return out;
  const invQ = 1 / qNorm;
  for (let i = 0; i < ids.length; i++) {
    const norm = norms[i];
    if (norm < 1e-8) continue;
    const base = i * dims;
    let dot = 0;
    for (let j = 0; j < dims; j++) dot += q[j] * vecs[base + j];
    out[i] = ((dot * invQ) / norm + 1) * 0.5;
  }
  return out;
}
