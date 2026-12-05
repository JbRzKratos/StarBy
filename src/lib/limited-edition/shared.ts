export const EDITION_STOCK_PREFIX = 'edition-stock-';
export const EDITION_PAUSED_MESSAGE = 'We’ll be back soon';

export type EditionState = 'paused' | 'upcoming' | 'ended' | 'live';

export function editionState(
  edition: { enabled: boolean; startsAt: Date | null; endsAt: Date | null },
  now = new Date(),
): EditionState {
  if (!edition.enabled) return 'paused';
  if (edition.startsAt && edition.startsAt > now) return 'upcoming';
  if (edition.endsAt && edition.endsAt <= now) return 'ended';
  return 'live';
}

export const editionStateLabels: Record<EditionState, string> = {
  live: 'Shop the drop',
  paused: EDITION_PAUSED_MESSAGE,
  upcoming: 'Launching soon',
  ended: 'This drop has ended',
};

export function isEditionStockId(id?: string | null) {
  return id?.startsWith(EDITION_STOCK_PREFIX) === true;
}

export function isEditionApparel(category: string) {
  return ['tees', 'oversized-tees', 'acid-wash-tees', 'hoodies'].includes(category);
}

export function editionGarment(category: string, slug: string) {
  if (category === 'hoodies') return slug.includes('zip') ? 'zip-hoodie' : 'hoodie';
  if (category === 'acid-wash-tees' || /acid[-_]wash/.test(slug)) return 'acid-wash-t-shirt';
  if (category === 'oversized-tees' || slug.includes('oversized')) return 'oversized-t-shirt';
  return 'regular-t-shirt';
}
