import { renderDiscCollage } from './render';
import type { DiscDocument } from './model';

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode canvas'));
      },
      mime,
      quality,
    );
  });
}

export function buildExportCanvas(
  doc: DiscDocument,
  imageMap: Map<string, HTMLImageElement>,
): HTMLCanvasElement {
  const { exportConfig } = doc;
  const size = exportConfig.size;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // If JPEG or non-transparent outside, fill solid backdrop first
  if (exportConfig.format === 'jpeg' || !exportConfig.transparentOutside) {
    ctx.fillStyle = doc.style.bgType === 'transparent' ? '#FFFFFF' : doc.style.bgColor;
    ctx.fillRect(0, 0, size, size);
  }

  // Render clean full-resolution artwork
  const layer = document.createElement('canvas');
  layer.width = size;
  layer.height = size;
  const lctx = layer.getContext('2d')!;
  renderDiscCollage(lctx, doc, imageMap, {
    size,
    mode: 'export',
    showGuides: false,
    applyTone: exportConfig.applyTone,
    clipMask: exportConfig.clipMask,
    transparentOutside: exportConfig.transparentOutside,
  });

  ctx.drawImage(layer, 0, 0);
  return canvas;
}

export async function downloadDiscImage(
  doc: DiscDocument,
  imageMap: Map<string, HTMLImageElement>,
): Promise<{ filename: string; size: number }> {
  const canvas = buildExportCanvas(doc, imageMap);
  const ext = doc.exportConfig.format === 'jpeg' ? 'jpg' : doc.exportConfig.format;
  const mime =
    doc.exportConfig.format === 'jpeg'
      ? 'image/jpeg'
      : doc.exportConfig.format === 'webp'
        ? 'image/webp'
        : 'image/png';
  const blob = await canvasToBlob(canvas, mime, 0.94);

  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
  const filename = `discring-${doc.disc.preset}-${doc.exportConfig.size}-${stamp}.${ext}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { filename, size: doc.exportConfig.size };
}

export async function copyDiscImageToClipboard(
  doc: DiscDocument,
  imageMap: Map<string, HTMLImageElement>,
): Promise<void> {
  const canvas = buildExportCanvas(doc, imageMap);
  const blob = await canvasToBlob(canvas, 'image/png', 1);
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard API unsupported');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
