import type { WallLayoutData } from './types';

/** One frontal room coordinate system. The photograph is never independently cropped. */
export const ROOM_SCENE = {
  src: '/images/wall-studio/charcoal-desk.webp',
  width: 1536,
  height: 1024,
  wallArea: { x: 0.12, y: 0.08, width: 0.76, height: 0.55 },
} as const;

export function getCompositionBounds(layout: WallLayoutData) {
  const left = Math.min(...layout.slots.map((s) => s.x));
  const top = Math.min(...layout.slots.map((s) => s.y));
  const right = Math.max(...layout.slots.map((s) => s.x + s.width));
  const bottom = Math.max(...layout.slots.map((s) => s.y + s.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function getRoomCompositionBox(layout: WallLayoutData) {
  const bounds = getCompositionBounds(layout);
  const area = ROOM_SCENE.wallArea;
  const roomAspect = ROOM_SCENE.width / ROOM_SCENE.height;
  // A shared physical scale for small walls; larger walls zoom out to stay in the safe area.
  const roomWidthMm = Math.max(
    2600,
    (bounds.width * layout.wallWidthMm) / area.width,
    (bounds.height * layout.wallHeightMm * roomAspect) / area.height,
  );
  const width = layout.wallWidthMm / roomWidthMm;
  const height = (layout.wallHeightMm * roomAspect) / roomWidthMm;
  return {
    x: area.x + area.width / 2 - (bounds.x + bounds.width / 2) * width,
    y: area.y + area.height / 2 - (bounds.y + bounds.height / 2) * height,
    width,
    height,
  };
}

export function fitStage(width: number, height: number, aspect: number) {
  const fittedWidth = Math.max(1, Math.min(width, height * aspect));
  return { width: fittedWidth, height: fittedWidth / aspect };
}

/** Split panels count as one choice, but every physical panel must be filled. */
export function getArtworkChoices(layout: WallLayoutData) {
  const seen = new Set<string>();
  return layout.slots.filter((slot) => {
    const key = slot.splitGroupId || slot.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
