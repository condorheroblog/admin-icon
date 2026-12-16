const SVG_MIME = "image/svg+xml";
/** PNG 导出时最长边的像素数 */
const PNG_LONG_SIDE = 512;

export interface DownloadSource {
  name: string;
  svg: string;
  viewBox: string;
  color: string;
}

function sizeOf(viewBox: string): [number, number] {
  const [, , width, height] = viewBox.split(/\s+/).map(Number);
  return [width || 24, height || 24];
}

/** 导出用的独立 SVG：补上宽高，并把 currentColor 换成具体颜色 */
function toStandaloneSvg({ svg, viewBox, color }: DownloadSource): string {
  const [width, height] = sizeOf(viewBox);
  return svg
    .replace(/^<svg\b/, `<svg width="${width}" height="${height}"`)
    .replace(/currentColor/g, color);
}

function triggerDownload(filename: string, href: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

export function downloadSvg(source: DownloadSource) {
  const url = URL.createObjectURL(new Blob([toStandaloneSvg(source)], { type: SVG_MIME }));
  triggerDownload(`${source.name}.svg`, url);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PNG：把 SVG 画到 canvas，再以 Base64 data URL 直接下载 */
export async function downloadPng(source: DownloadSource): Promise<void> {
  const data = `data:${SVG_MIME};charset=utf-8,${encodeURIComponent(toStandaloneSvg(source))}`;
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("SVG 渲染失败"));
    image.src = data;
  });

  const [width, height] = sizeOf(source.viewBox);
  const scale = PNG_LONG_SIDE / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 不可用");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  triggerDownload(`${source.name}.png`, canvas.toDataURL("image/png"));
}
