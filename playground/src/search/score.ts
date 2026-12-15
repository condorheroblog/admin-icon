const DASH = 45; // '-'

/**
 * 名称与词项的贴合度，0..1。
 * - 词项与名称中的某个词完全相等：1；词首命中：0.7；词中命中：0.3；完全找不到：0.1
 * - 名称中未被覆盖的词越多，分数越低
 * - 命中名称的第一个词时乘 1，否则乘 0.95
 */
export function scoreName(name: string, parts: readonly string[]): number {
  const start = name.indexOf(":") + 1; // 兼容带前缀的名称
  let words = 1;
  for (let i = start; i < name.length; i++) {
    if (name.charCodeAt(i) === DASH) words++;
  }

  let total = 0;
  let first = false;
  let matched = 0; // 已覆盖的词位（位图）
  let count = 0;

  for (const part of parts) {
    let best = 0;
    let bestPosition = -1;
    let position = name.indexOf(part, start);
    while (position >= 0) {
      const end = position + part.length;
      const atStart = position === start || name.charCodeAt(position - 1) === DASH;
      const atEnd = end === name.length || name.charCodeAt(end) === DASH;
      const quality = atStart ? (atEnd ? 1 : 0.7) : 0.3;
      if (quality > best) {
        best = quality;
        bestPosition = position;
        if (best === 1) break;
      }
      position = name.indexOf(part, position + 1);
    }
    if (bestPosition < 0) {
      total += 0.1; // 只在模糊层面命中
      continue;
    }
    total += best;
    if (bestPosition === start) first = true;
    let word = 0;
    for (let i = start; i < bestPosition; i++) {
      if (name.charCodeAt(i) === DASH) word++;
    }
    const bit = 1 << (word % 31);
    if (!(matched & bit)) {
      matched |= bit;
      count++;
    }
  }

  const extra = words - count;
  return (total / parts.length / (1 + extra * 0.5)) * (first ? 1 : 0.95);
}

/**
 * 含操作符查询的打分：fzf 负责"是否命中"，这里只负责"命中后排多前"。
 * 去掉操作符与被排除的词项，对每个 `|` 分支取正向词项打分，取最优分支；只含过滤词的分支记 1 分。
 */
export function scoreExtendedQuery(
  name: string,
  query: string,
): { score: number; matchedTerms: string[] } {
  const alternatives = query
    .toLowerCase()
    .split("|")
    .map((a) => a.trim())
    .filter(Boolean);
  if (!alternatives.length) return { score: 1, matchedTerms: [] };

  let bestScore = -1;
  let bestTerms: string[] = [];
  let hadFilterOnlyAlt = false;

  for (const alt of alternatives) {
    const tokens = alt.split(/\s+/).filter(Boolean);
    const positiveParts: string[] = [];
    let hasPrefixOrNegation = false;

    for (const raw of tokens) {
      if (raw.startsWith("!")) {
        // 排除词不参与打分
        hasPrefixOrNegation = true;
        continue;
      }
      let cleaned = raw.replace(/^['^]+/, "").replace(/\$+$/, "");
      if (!cleaned) continue;
      const colon = cleaned.indexOf(":");
      if (colon >= 0) {
        // 兼容 prefix:name 写法
        hasPrefixOrNegation = true;
        cleaned = cleaned.slice(colon + 1);
      }
      if (!cleaned) continue;
      for (const piece of cleaned.split("-")) {
        if (piece) positiveParts.push(piece);
      }
    }

    if (!positiveParts.length) {
      if (hasPrefixOrNegation) hadFilterOnlyAlt = true;
      continue;
    }

    const score = scoreName(name, positiveParts);
    if (score > bestScore) {
      bestScore = score;
      bestTerms = positiveParts;
    }
  }

  if (bestScore >= 0) return { score: bestScore, matchedTerms: bestTerms };
  if (hadFilterOnlyAlt) return { score: 1, matchedTerms: [] };
  return { score: 0, matchedTerms: [] };
}

/** 融合分：文字分与视觉分各占一半 */
export function combineScores(textScore: number, visualScore: number): number {
  return Math.max(0, Math.min(1, (textScore + visualScore) * 0.5));
}

export function formatPercent(score: number): string {
  const v = Math.max(0, Math.min(1, score)) * 100;
  if (v >= 99.95) return "100%";
  const s = v.toFixed(1);
  return s.endsWith(".0") ? `${s.slice(0, -2)}%` : `${s}%`;
}
