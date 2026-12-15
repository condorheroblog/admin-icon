import type { IconifyInfo, IconifyJSON, IconifyMetaData } from "@iconify/types";
import iconsJson from "virtual:admin-icon/icons";
import infoJson from "virtual:admin-icon/info";
import keywordsJson from "virtual:admin-icon/keywords";
import metadataJson from "virtual:admin-icon/metadata";

/** info.json 实际带有 prefix 字段，IconifyInfo 类型未声明 */
export type LoadedInfo = IconifyInfo & { prefix?: string };

export interface IconData {
  icons: IconifyJSON;
  /** 集合信息：icons.json 内联优先，回退 info.json */
  info: LoadedInfo | null;
  metadata: IconifyMetaData;
  /** 图标名 → 中文名；iconfont 下载包缺省时为空对象 */
  keywords: Record<string, string>;
}

let warned = false;

function warnOnce(message: string) {
  if (warned) return;
  warned = true;
  console.warn(`[admin-icon] ${message}`);
}

/** 装载并校验根 dist 产物 */
export function validateIconData(
  icons: IconifyJSON,
  info: LoadedInfo | null | undefined,
  metadata: IconifyMetaData | null | undefined,
  keywords: Record<string, string> | null | undefined,
): IconData {
  if (!icons || typeof icons !== "object" || typeof icons.prefix !== "string" || !icons.prefix) {
    throw new Error("icons.json 结构非法：缺少 prefix 字段");
  }
  if (!icons.icons || typeof icons.icons !== "object") {
    throw new Error("icons.json 结构非法：缺少 icons 字段");
  }
  if (!Object.keys(icons.icons).length) {
    throw new Error("icons.json 中没有任何图标");
  }

  const inline = icons.info;
  if (info && (info.prefix !== icons.prefix || (inline?.name && info.name !== inline.name))) {
    warnOnce(
      `info.json（${info.prefix ?? "?"} / ${info.name ?? "?"}）与 icons.json（${icons.prefix} / ${inline?.name ?? "?"}）不一致，已以 icons.json 为准`,
    );
  }

  return {
    icons,
    info: inline ?? info ?? null,
    metadata: metadata ?? {},
    keywords: keywords ?? {},
  };
}

let loading: Promise<IconData> | undefined;

/** 图标数据已内联在 bundle 中；这里只做一次异步让出，让骨架屏先绘制 */
export function loadIconData(): Promise<IconData> {
  loading ??= new Promise<void>((resolve) => setTimeout(resolve, 0)).then(() =>
    validateIconData(iconsJson, infoJson, metadataJson, keywordsJson),
  );
  return loading;
}
