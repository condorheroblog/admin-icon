/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vue" />

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, unknown>;
  export default component;
}

declare module "virtual:admin-icon/icons" {
  import type { IconifyJSON } from "@iconify/types";
  const data: IconifyJSON;
  export default data;
}
declare module "virtual:admin-icon/info" {
  import type { IconifyInfo } from "@iconify/types";
  // info.json 实际带有 prefix 字段，IconifyInfo 类型未声明
  const data: IconifyInfo & { prefix?: string };
  export default data;
}
declare module "virtual:admin-icon/metadata" {
  import type { IconifyMetaData } from "@iconify/types";
  const data: IconifyMetaData;
  export default data;
}
declare module "virtual:admin-icon/keywords" {
  /** 图标名 → 中文名；iconfont 下载包缺省时为空对象 */
  const data: Record<string, string>;
  export default data;
}
