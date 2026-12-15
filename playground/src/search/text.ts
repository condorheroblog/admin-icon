import type { Prediction } from "gpu-icons-search";
import { AsyncFzf, asyncExtendedMatch } from "fzf";
import { predictionWeight } from "./predict";
import { scoreExtendedQuery, scoreName } from "./score";

export interface SearchTerm {
  /** 已按 '-' 拆分 */
  parts: string[];
  /** 0..1 */
  weight: number;
  predictedFrom?: { from: string; word: string; kind: "related" | "correction" | "completion" };
}

export interface IconMatch {
  name: string;
  score: number;
  matchedTerms: string[];
  predictedFrom?: SearchTerm["predictedFrom"];
}

export interface LiteralResult {
  matches: Map<string, IconMatch>;
  terms: SearchTerm[];
  /** 与 terms 对齐的召回列表 */
  recalls: string[][];
  /** 含操作符的查询不使用词项权重 */
  operator: boolean;
}

/** 每个图标取所有词项中的最高分；并列时先加入的词项（用户输入）胜出 */
export function rankMatches(
  terms: readonly SearchTerm[],
  recalls: readonly (readonly string[])[],
  /** 图标名 → 中文名；中文名与图标名分别打分后取最高 */
  labels: ReadonlyMap<string, string> = new Map(),
): Map<string, IconMatch> {
  const best = new Map<string, IconMatch>();
  terms.forEach((term, t) => {
    for (const name of recalls[t]) {
      // 图标名与中文名分别打分，取较高者
      let score = term.weight * scoreName(name.toLowerCase(), term.parts);
      const label = labels.get(name);
      if (label) {
        const labelScore = term.weight * scoreName(label.toLowerCase(), term.parts);
        if (labelScore > score) score = labelScore;
      }
      const prev = best.get(name);
      if (!prev || score > prev.score) {
        best.set(name, {
          name,
          score,
          matchedTerms: term.parts,
          predictedFrom: term.predictedFrom,
        });
      }
    }
  });
  return best;
}

const OPERATOR = /['^$!|]/;

/** 查询是否含操作符（精确 / 前缀 / 后缀 / 排除 / 或） */
export function hasOperators(query: string): boolean {
  return OPERATOR.test(query);
}

function splitParts(token: string): string[] {
  return token.toLowerCase().split("-").filter(Boolean);
}

export interface TextSearch {
  /** 字面检索：fzf 扩展语法原样处理 6 种语义 */
  literal(query: string): Promise<LiteralResult>;
  /** 预测词合并：用精确语法 `'<word>` 召回，与字面词项一起取最高分 */
  merge(
    literal: LiteralResult,
    predictions: readonly Prediction[],
  ): Promise<Map<string, IconMatch>>;
}

export function createTextSearch(
  names: readonly string[],
  /** 图标名 → 中文名；中文名同时进入 fzf 索引与打分 */
  labels: ReadonlyMap<string, string> = new Map(),
): TextSearch {
  // fzf 索引条目 = 图标名 + 中文名（中文按空格参与分词），命中后统一映射回图标名
  const entries: string[] = [];
  const entryToName = new Map<string, string>();
  for (const name of names) {
    entries.push(name);
    entryToName.set(name, name);
    const label = labels.get(name);
    if (label) {
      const labelEntry = label.replace(/\s+/g, " ").trim();
      if (labelEntry && !entries.includes(labelEntry)) {
        entries.push(labelEntry);
        entryToName.set(labelEntry, name);
      }
    }
  }
  const fzf = new AsyncFzf(entries, {
    casing: "case-insensitive",
    match: asyncExtendedMatch,
  });

  return {
    async literal(query) {
      const trimmed = query.trim();
      if (!trimmed) return { matches: new Map(), terms: [], recalls: [], operator: false };

      // query 原样传入，含操作符
      const hits = await fzf.find(trimmed);
      const recalled = [...new Set(hits.map((hit) => entryToName.get(hit.item) ?? hit.item))];

      if (hasOperators(trimmed)) {
        const matches = new Map<string, IconMatch>();
        for (const name of recalled) {
          // 操作符查询：图标名与中文名都参与打分，取最高
          const nameScore = scoreExtendedQuery(name.toLowerCase(), trimmed);
          const labelEntry = labels.get(name);
          const labelScore = labelEntry
            ? scoreExtendedQuery(`${name} ${labelEntry.toLowerCase()}`, trimmed)
            : null;
          const best = labelScore && labelScore.score > nameScore.score ? labelScore : nameScore;
          matches.set(name, { name, score: best.score, matchedTerms: best.matchedTerms });
        }
        return { matches, terms: [], recalls: [], operator: true };
      }

      // 空格分隔的词为 AND：整条查询的召回集合供每个词项共用
      const terms: SearchTerm[] = trimmed
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({ parts: splitParts(token), weight: 1 }));
      const recalls = terms.map(() => recalled);
      return { matches: rankMatches(terms, recalls, labels), terms, recalls, operator: false };
    },

    async merge(literal, predictions) {
      if (literal.operator || !predictions.length) return literal.matches;

      const terms = [...literal.terms];
      const recalls = [...literal.recalls];
      for (const prediction of predictions) {
        const word = prediction.word.trim().toLowerCase();
        if (!word) continue;
        const hits = await fzf.find(`'${word}`);
        if (!hits.length) continue;
        terms.push({
          parts: splitParts(word),
          weight: predictionWeight(prediction),
          predictedFrom: { from: prediction.from, word: prediction.word, kind: prediction.kind },
        });
        recalls.push([...new Set(hits.map((hit) => entryToName.get(hit.item) ?? hit.item))]);
      }
      return rankMatches(terms, recalls, labels);
    },
  };
}

/** 与 catalog 对齐的文字分；未命中的图标为 0 */
export function toScoreArray(
  matches: ReadonlyMap<string, IconMatch>,
  indexByName: ReadonlyMap<string, number>,
  total: number,
): Float32Array {
  const out = new Float32Array(total);
  for (const [name, match] of matches) {
    const index = indexByName.get(name);
    if (index !== undefined) out[index] = match.score;
  }
  return out;
}
