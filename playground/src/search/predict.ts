import type { Prediction } from "gpu-icons-search";

type PredictFn = (query: string, signal: AbortSignal) => Promise<Prediction[]>;
let loading: Promise<PredictFn> | undefined;

async function loadPredictor(): Promise<PredictFn> {
  const { createPredictor, isSupported } = await import("gpu-icons-search");
  if (isSupported()) {
    try {
      const predictor = await createPredictor({ backend: "webgpu" });
      return (query, signal) => predictor.predict(query, { signal });
    } catch {
      // WebGPU 不可用（浏览器支持但无可用 GPU），回退 CPU
    }
  }
  try {
    const predictor = await createPredictor(); // 默认 CPU 后端
    return (query, signal) => predictor.predict(query, { signal });
  } catch {
    const { loadAliasTable, predictFromTable } = await import("gpu-icons-search/fallback");
    const table = await loadAliasTable();
    return async (query) => predictFromTable(table, query);
  }
}

/** 语义预测词；降级链 WebGPU → CPU → 静态别名表 → 空数组（不报错、不阻塞） */
export async function predictWords(query: string, signal: AbortSignal): Promise<Prediction[]> {
  loading ??= loadPredictor();
  try {
    const predict = await loading;
    return await predict(query, signal);
  } catch {
    loading = Promise.resolve(async () => []);
    return [];
  }
}

/** 预测词权重：低于用户输入的词，且"相关词"低于"纠错/补全" */
export function predictionWeight(p: Prediction): number {
  return (p.kind === "related" ? 0.6 : 0.7) + p.score * 0.3;
}
