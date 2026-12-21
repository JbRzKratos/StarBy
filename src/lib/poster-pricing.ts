export const POSTER_GLOSS_SURCHARGE_INR = 20;
export const POSTER_DEFAULT_BASE_PRICE_INR = 20;

export const POSTER_PAPER_SIZE_PRICES: Record<string, number> = {
  'A6 (4.1" x 5.8")': 20,
  'A5 (5.8" x 8.3")': 30,
  'A4 (8.3" x 11.7")': 40,
  'A3 (11.7" x 16.5")': 80,
  '13" x 19" (Studio)': 129,
};

export const POSTER_ALUMINIUM_SIZE_PRICES: Record<string, number> = {
  '300x200mm (A4)': 640,
  '600x300mm': 1640,
  '600x1200mm': 6200,
};

export const ALL_POSTER_SIZE_PRICES: Record<string, number> = {
  ...POSTER_PAPER_SIZE_PRICES,
  ...POSTER_ALUMINIUM_SIZE_PRICES,
};

export function isAluminiumVariant(variantId?: string | null, variantName?: string | null): boolean {
  const hay = `${variantId || ''} ${variantName || ''}`.toLowerCase();
  return (
    hay.includes('aluminium') ||
    hay.includes('aluminum') ||
    hay.includes('sublimation') ||
    hay.includes('metal')
  );
}

export function isGlossyFinish(variantId?: string | null, variantName?: string | null): boolean {
  if (isAluminiumVariant(variantId, variantName)) return false;
  const hay = `${variantId || ''} ${variantName || ''}`.toLowerCase();
  return hay.includes('gloss');
}

export function resolvePosterUnitPrice(params: {
  sizePrices?: Record<string, number> | null;
  basePrice?: number | null;
  variantPrice?: number | null;
  variantId?: string | null;
  variantName?: string | null;
  size?: string | null;
  isSinglePoster?: boolean;
}): number {
  const sizeKey = params.size || '';
  const aluminium = isAluminiumVariant(params.variantId, params.variantName);
  const gloss = !aluminium && isGlossyFinish(params.variantId, params.variantName);

  if (aluminium) {
    const sizeVal =
      (sizeKey && params.sizePrices?.[sizeKey]) ||
      (sizeKey && POSTER_ALUMINIUM_SIZE_PRICES[sizeKey]) ||
      POSTER_ALUMINIUM_SIZE_PRICES['300x200mm (A4)'];
    return Math.round(sizeVal);
  }

  const mappedSizePrice =
    (sizeKey && typeof params.sizePrices?.[sizeKey] === 'number' && params.sizePrices[sizeKey] > 0
      ? params.sizePrices[sizeKey]
      : undefined) ??
    (sizeKey && POSTER_PAPER_SIZE_PRICES[sizeKey] ? POSTER_PAPER_SIZE_PRICES[sizeKey] : undefined);

  if (typeof mappedSizePrice === 'number' && mappedSizePrice > 0) {
    return Math.round(mappedSizePrice + (gloss ? POSTER_GLOSS_SURCHARGE_INR : 0));
  }

  if (params.isSinglePoster) {
    const base =
      typeof params.basePrice === 'number' && params.basePrice > 0
        ? params.basePrice
        : POSTER_DEFAULT_BASE_PRICE_INR;
    return Math.round(base + (gloss ? POSTER_GLOSS_SURCHARGE_INR : 0));
  }

  const fallback =
    (typeof params.variantPrice === 'number' && params.variantPrice > 0
      ? params.variantPrice
      : undefined) ??
    (typeof params.basePrice === 'number' && params.basePrice > 0 ? params.basePrice : 40);
  return Math.round(fallback);
}
