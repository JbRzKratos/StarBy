import type { SlotSelection } from './types';
import { wallPreviewImageUrl } from './preview-image';
import { WALL_BACKGROUND_COLOR } from './scene-geometry';
import { getRuntimeApiBase } from '@/lib/api';

async function preload(url: string) {
  await new Promise<void>((resolve, reject) => {
    const image = new Image();
    const timeout = window.setTimeout(() => {
      image.src = '';
      reject(new Error('A poster is still loading. Please try again.'));
    }, 20000);
    image.onload = () => {
      clearTimeout(timeout);
      resolve();
    };
    image.onerror = () => {
      clearTimeout(timeout);
      reject(new Error('A poster could not load. Replace it or try again.'));
    };
    image.src = wallPreviewImageUrl(url);
  });
}

export async function captureWallPreview(
  selections: Record<string, SlotSelection>,
): Promise<string> {
  const element = document.querySelector<HTMLElement>('[data-wall-preview]');
  if (!element) throw new Error('Your wall preview is not ready. Please try again.');
  const sources = Array.from(
    new Set(Object.values(selections).map((selection) => selection.imageUrl)),
  );
  // Avoid decoding an entire high-resolution catalog at once on a phone.
  for (let i = 0; i < sources.length; i += 3)
    await Promise.all(sources.slice(i, i + 3).map(preload));
  const { default: html2canvas } = await import('html2canvas');
  const canvas = await html2canvas(element, {
    backgroundColor: WALL_BACKGROUND_COLOR,
    useCORS: true,
    logging: false,
    scale: Math.max(2, Math.min(4, 2560 / element.offsetWidth)),
    onclone: (document) => {
      document
        .querySelectorAll<HTMLElement>('[data-preview-controls]')
        .forEach((node) => node.remove());
      document.querySelectorAll<HTMLElement>('[data-wall-slot]').forEach((node) => {
        node.style.outline = 'none';
        node.style.boxShadow = 'none';
        node.style.transform = node.dataset.slotRotation
          ? `rotate(${node.dataset.slotRotation}deg)`
          : 'none';
        node.className = '';
      });
    },
  });
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Could not prepare your wall preview.')),
      'image/jpeg',
      0.92,
    ),
  );
  const data = new FormData();
  data.append('file', blob, 'wall-preview.jpg');
  data.append('pixelWidth', String(canvas.width));
  data.append('pixelHeight', String(canvas.height));
  const response = await fetch(`${getRuntimeApiBase()}/api/wall-studio/upload`, { method: 'POST', body: data });
  const result = await response.json();
  if (!response.ok || !result.success || !result.publicUrl)
    throw new Error('Could not save your wall preview. Please try again.');
  return result.publicUrl;
}
