import { ref } from "vue";

export type MessageType = "success" | "error";

export interface MessageItem {
  id: number;
  type: MessageType;
  text: string;
}

const DEFAULT_DURATION = 2600;
const MAX_ITEMS = 4;

const items = ref<MessageItem[]>([]);
const timers = new Map<number, number>();
let seed = 0;

function dismiss(id: number) {
  const timer = timers.get(id);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timers.delete(id);
  }
  items.value = items.value.filter((item) => item.id !== id);
}

function push(type: MessageType, text: string, duration = DEFAULT_DURATION) {
  const id = ++seed;
  items.value = [...items.value, { id, type, text }].slice(-MAX_ITEMS);
  timers.set(
    id,
    window.setTimeout(() => dismiss(id), duration),
  );
}

/** 全局轻提示；宿主组件 <AppMessage /> 挂在 App 根节点 */
export function useMessage() {
  return {
    items,
    dismiss,
    success: (text: string, duration?: number) => push("success", text, duration),
    error: (text: string, duration?: number) => push("error", text, duration),
  };
}
