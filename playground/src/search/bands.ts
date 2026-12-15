/** 搜索结果的最低分段：低于它的结果不展示 */
export const BAND_FLOOR = 0.3;

/** 相关度分段，从高到低：>95% / >90% / >75% / >50% / >30% */
export const BAND_THRESHOLDS = [0.95, 0.9, 0.75, 0.5, BAND_FLOOR] as const;

export interface Band {
  label: string;
  /** 该分段在已排序结果中的起始偏移 */
  start: number;
  count: number;
}

/**
 * 把已按分数降序排列的结果切成连续分段；分段下限含等号（score ≥ 0.95 归入 >95%），
 * 低于最低分段的结果不返回。
 */
export function splitBands(sorted: readonly number[], score: (position: number) => number): Band[] {
  const bands: Band[] = [];
  let cursor = 0;
  for (const threshold of BAND_THRESHOLDS) {
    const start = cursor;
    while (cursor < sorted.length && score(sorted[cursor]) >= threshold) cursor++;
    if (cursor > start) {
      bands.push({ label: `>${Math.round(threshold * 100)}%`, start, count: cursor - start });
    }
  }
  return bands;
}
