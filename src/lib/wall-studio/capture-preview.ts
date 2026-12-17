import type { SlotSelection } from './types';
import { wallPreviewImageUrl } from './preview-image';
import { WALL_BACKGROUND_COLOR } from './scene-geometry';
import { getRuntimeApiBase } from '@/lib/api';

async function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => {
      image.src = '';
      reject(new Error('A poster is still loading. Please try again.'));
    }, 20000);
    image.onload = () => {
      clearTimeout(timeout);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timeout);
      reject(new Error('A poster could not load. Replace it or try again.'));
    };
    image.src = wallPreviewImageUrl(url);
  });
}

function sanitizeClonedStylesheets(clonedDoc: Document) {
  // Tailwind CSS v4 emits oklab()/oklch()/color-mix() rules which html2canvas v1.4.1
  // cannot parse and throws "Attempting to parse an unsupported color function oklab".
  clonedDoc.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    if (node.tagName === 'LINK') {
      node.remove();
      return;
    }
    const text = node.textContent || '';
    if (/oklab|oklch|\blab\(|\blch\(|color-mix/i.test(text)) {
      node.remove();
    }
  });
}

function styleClonedWallPreview(clonedDoc: Document) {
  const preview = clonedDoc.querySelector<HTMLElement>('[data-wall-preview]');
  if (!preview) return;

  preview.style.backgroundColor = WALL_BACKGROUND_COLOR;
  preview.style.position = 'relative';
  preview.style.overflow = 'hidden';
  preview.style.borderRadius = '8px';

  // Ensure the room scene backdrop fills cleanly without Tailwind utility classes
  preview.querySelectorAll<HTMLImageElement>(':scope > img').forEach((img) => {
    img.style.position = 'absolute';
    img.style.left = '0';
    img.style.top = '0';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    img.style.display = 'block';
  });

  preview.querySelectorAll<HTMLElement>('[data-preview-controls]').forEach((node) => node.remove());

  preview.querySelectorAll<HTMLElement>('[data-wall-slot]').forEach((slotNode) => {
    slotNode.style.outline = 'none';
    slotNode.style.boxShadow = 'none';
    slotNode.style.borderRadius = '2px';
    slotNode.style.transform = slotNode.dataset.slotRotation
      ? `rotate(${slotNode.dataset.slotRotation}deg)`
      : 'none';
    slotNode.className = '';

    // Remove the invisible interactive accessibility button overlay before snapshot
    slotNode.querySelectorAll(':scope > button').forEach((btn) => btn.remove());

    const frameBox = slotNode.querySelector<HTMLElement>(':scope > div');
    if (frameBox) {
      frameBox.className = '';
      frameBox.style.position = 'relative';
      frameBox.style.width = '100%';
      frameBox.style.height = '100%';
      frameBox.style.overflow = 'hidden';
      frameBox.style.borderRadius = '2px';
      frameBox.style.backgroundColor = '#ffffff';
      frameBox.style.border = '1px solid rgba(255, 255, 255, 0.85)';
      frameBox.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.35)';

      const innerWrap = frameBox.querySelector<HTMLElement>(':scope > div');
      if (innerWrap) {
        innerWrap.className = '';
        innerWrap.style.position = 'relative';
        innerWrap.style.width = '100%';
        innerWrap.style.height = '100%';

        innerWrap.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
          img.className = '';
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = 'cover';
          img.style.display = 'block';
        });

        innerWrap.querySelectorAll<HTMLElement>(':scope > div').forEach((child) => {
          child.className = '';
          if (child.style.backgroundImage) {
            child.style.width = '100%';
            child.style.height = '100%';
            child.style.backgroundRepeat = 'no-repeat';
          } else {
            // Remove gradient gloss overlay so it does not inherit stripped styles weirdly
            child.style.position = 'absolute';
            child.style.inset = '0';
          }
        });
      }
    }
  });
}

async function renderWallCanvasFallback(element: HTMLElement): Promise<HTMLCanvasElement> {
  const rect = element.getBoundingClientRect();
  const targetWidth = 1400;
  const aspect = rect.height > 0 && rect.width > 0 ? rect.height / rect.width : 1024 / 1536;
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = Math.max(400, Math.round(targetWidth * aspect));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = WALL_BACKGROUND_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const roomImgEl = element.querySelector<HTMLImageElement>(':scope > img');
  if (roomImgEl?.src) {
    try {
      const loadedRoom = await loadImageElement(roomImgEl.src);
      ctx.drawImage(loadedRoom, 0, 0, canvas.width, canvas.height);
    } catch {
      // Room background fallback already filled with WALL_BACKGROUND_COLOR
    }
  }

  const slotEls = Array.from(element.querySelectorAll<HTMLElement>('[data-wall-slot]'));
  for (const slotEl of slotEls) {
    const sRect = slotEl.getBoundingClientRect();
    const x = ((sRect.left - rect.left) / rect.width) * canvas.width;
    const y = ((sRect.top - rect.top) / rect.height) * canvas.height;
    const w = (sRect.width / rect.width) * canvas.width;
    const h = (sRect.height / rect.height) * canvas.height;
    if (w <= 0 || h <= 0) continue;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);

    const imgEl = slotEl.querySelector<HTMLImageElement>('img');
    const bgDiv = slotEl.querySelector<HTMLElement>('[style*="background-image"]');
    let imgSrc = imgEl?.getAttribute('src') || '';
    if (!imgSrc && bgDiv) {
      const m = bgDiv.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/i);
      if (m?.[1]) imgSrc = m[1];
    }
    if (imgSrc) {
      try {
        const img = await loadImageElement(imgSrc);
        ctx.drawImage(img, x + 2, y + 2, Math.max(1, w - 4), Math.max(1, h - 4));
      } catch {
        // Keep clean white frame rectangle
      }
    }
    ctx.restore();
  }

  return canvas;
}

export async function captureWallPreview(
  selections: Record<string, SlotSelection>,
): Promise<string> {
  const element = document.querySelector<HTMLElement>('[data-wall-preview]');
  if (!element) throw new Error('Your wall preview is not ready. Please try again.');
  const sources = Array.from(
    new Set(Object.values(selections).map((selection) => selection.imageUrl).filter(Boolean)),
  );
  // Avoid decoding an entire high-resolution catalog at once on a phone.
  for (let i = 0; i < sources.length; i += 3) {
    await Promise.all(sources.slice(i, i + 3).map((src) => loadImageElement(src)));
  }

  let canvas: HTMLCanvasElement;
  try {
    const { default: html2canvas } = await import('html2canvas');
    canvas = await html2canvas(element, {
      backgroundColor: WALL_BACKGROUND_COLOR,
      useCORS: true,
      allowTaint: false,
      logging: false,
      scale: Math.max(1.5, Math.min(3, 1800 / Math.max(1, element.offsetWidth))),
      onclone: (clonedDoc) => {
        sanitizeClonedStylesheets(clonedDoc);
        styleClonedWallPreview(clonedDoc);
      },
    });
  } catch (err) {
    console.warn('[WallStudio] html2canvas fallback activated:', err);
    canvas = await renderWallCanvasFallback(element);
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Could not prepare your wall preview.')),
      'image/jpeg',
      0.88,
    ),
  );

  try {
    const data = new FormData();
    data.append('file', blob, 'wall-preview.jpg');
    data.append('pixelWidth', String(canvas.width));
    data.append('pixelHeight', String(canvas.height));
    const response = await fetch(`${getRuntimeApiBase()}/api/wall-studio/upload`, {
      method: 'POST',
      body: data,
    });
    const result = await response.json();
    if (response.ok && result.success && result.publicUrl) {
      return result.publicUrl as string;
    }
  } catch (uploadErr) {
    console.warn('[WallStudio] Preview upload fallback:', uploadErr);
  }

  // Graceful fallback to compact image data or first poster artwork so cart addition never blocks
  return sources[0] || canvas.toDataURL('image/jpeg', 0.72);
}
