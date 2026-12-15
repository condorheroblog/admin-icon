import type { SketchIndex } from "sketch-svg-match";

/**
 * 贪心聚类（Leader Clustering）：
 * 1. 取未分组中第一个图标作为种子
 * 2. 把所有与种子相似度 ≥ CLUSTER_THRESHOLD 的未分组图标归入该簇
 * 3. 重复直到全部分组完毕
 * 4. 簇按大小降序排列
 *
 * 与 scoreAll 的打分逻辑保持一致：向量算法用 cosine，dhash 用汉明距离。
 */

export const CLUSTER_THRESHOLD = 0.9;
export const CLUSTER_VERSION = 1;

const POPCOUNT = new Uint8Array(256);
for (let i = 0; i < 256; i++) POPCOUNT[i] = (i & 1) + POPCOUNT[i >> 1];

export interface Cluster {
  /** 簇内成员在 index.ids 中的下标列表 */
  members: number[];
  /** 种子下标（簇的代表，用于展示簇标签） */
  seed: number;
}

/** 计算两个向量之间的相似度，输出 [0, 1] */
function similarity(index: SketchIndex, a: number, b: number): number {
  const { dims, algorithm } = index;

  if (algorithm === "dhash") {
    const vecs = index.vectors as Uint8Array;
    const inv = 1 / (dims * 8);
    let diff = 0;
    const baseA = a * dims;
    const baseB = b * dims;
    for (let j = 0; j < dims; j++) diff += POPCOUNT[vecs[baseA + j] ^ vecs[baseB + j]];
    return 1 - diff * inv;
  }

  const vecs = index.vectors as Int8Array;
  const norms = index.norms!;
  const normA = norms[a];
  const normB = norms[b];
  if (normA < 1e-8 || normB < 1e-8) return 0;
  const baseA = a * dims;
  const baseB = b * dims;
  let dot = 0;
  for (let j = 0; j < dims; j++) dot += vecs[baseA + j] * vecs[baseB + j];
  return (dot / (normA * normB) + 1) * 0.5;
}

/**
 * 对索引中全部 canonical 图标做贪心聚类。
 * 返回按簇大小降序排列的簇列表；单元素簇也保留（它就是自己的种子）。
 */
export function clusterIcons(index: SketchIndex, threshold: number = CLUSTER_THRESHOLD): Cluster[] {
  const n = index.ids.length;
  const assigned = new Uint8Array(n);
  const clusters: Cluster[] = [];

  for (let seed = 0; seed < n; seed++) {
    if (assigned[seed]) continue;
    const members: number[] = [seed];
    assigned[seed] = 1;
    for (let j = seed + 1; j < n; j++) {
      if (assigned[j]) continue;
      if (similarity(index, seed, j) >= threshold) {
        members.push(j);
        assigned[j] = 1;
      }
    }
    clusters.push({ seed, members });
  }

  // 按簇大小降序；同大小按种子下标升序（稳定）
  clusters.sort((a, b) => b.members.length - a.members.length || a.seed - b.seed);
  return clusters;
}
