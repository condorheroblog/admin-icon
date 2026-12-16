/** 浮层打开方式：居中弹框 / 贴边抽屉 */
export type OverlayMode = "dialog" | "drawer";
/** 抽屉的贴边方向 */
export type OverlayDirection = "top" | "right" | "bottom" | "left";

export const OVERLAY_MODES: readonly OverlayMode[] = ["dialog", "drawer"];
export const OVERLAY_DIRECTIONS: readonly OverlayDirection[] = ["top", "right", "bottom", "left"];
