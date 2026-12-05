export interface CatalogProductLike {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  categorySlug: string;
  basePrice: number;
  variants: Array<{
    id: string;
    name: string;
    color: string;
    colorHex: string;
    price: number;
    images: string[];
    inStock: boolean;
  }>;
  sizes?: string[];
  sizePrices?: Record<string, number> | null;
  tags?: string[];
  designTags?: string[];
  featured?: boolean;
  comingSoon?: boolean;
  customizable?: boolean;
  cdnThumbnailUrl?: string;
}

export type ProductType = 'plain-tees' | 'tees-designs' | 'posters' | 'split-posters' | 'other';

export const COMING_SOON_CATEGORIES = new Set([
  'mugs-cups',
  'accessories',
  'stationery',
  'skins',
  'frames',
  'laptop-sleeves',
  'totebags',
]);

export function isCategoryComingSoon(slug?: string): boolean {
  return Boolean(slug && COMING_SOON_CATEGORIES.has(slug.toLowerCase()));
}

export function isProductComingSoon(product: CatalogProductLike): boolean {
  return Boolean(product.comingSoon) || isCategoryComingSoon(product.categorySlug);
}

export function classifyProduct(product: CatalogProductLike): ProductType {
  const id = (product.id || '').toLowerCase();
  const slug = (product.slug || '').toLowerCase();
  const categorySlug = (product.categorySlug || '').toLowerCase();
  const tags = Array.isArray(product.tags) ? product.tags.map((t) => t.toLowerCase()) : [];
  const name = (product.name || '').toLowerCase();

  if (
    id.startsWith('plain_') ||
    id.startsWith('plain-') ||
    slug.startsWith('plain-') ||
    slug.startsWith('plain_') ||
    tags.some((t) => ['plain', 'blank', 'blanks', 'plain-apparel', 'essentials', 'unprinted'].includes(t))
  ) {
    return 'plain-tees';
  }

  if (
    id.startsWith('design-') ||
    slug.startsWith('design-') ||
    tags.some((t) => ['clothing-design', 'clothing-art', 'tee-design', 'apparel-graphic', 'graphic-tee'].includes(t))
  ) {
    return 'tees-designs';
  }

  if (
    categorySlug === 'split-posters' ||
    id.startsWith('split-poster') ||
    id.startsWith('split-') ||
    id.startsWith('prod_split') ||
    slug.startsWith('split-') ||
    tags.some((t) => ['split-poster', 'split-posters', 'split-art', 'multi-panel', 'triptych'].includes(t))
  ) {
    return 'split-posters';
  }

  if (
    categorySlug === 'posters' ||
    id.startsWith('poster-') ||
    id.startsWith('poster_') ||
    slug.startsWith('poster') ||
    tags.some((t) => ['poster', 'posters', 'single-poster'].includes(t))
  ) {
    return 'posters';
  }

  if (['tees', 'oversized-tees', 'hoodies'].includes(categorySlug)) {
    return name.includes('plain') || name.includes('blank') ? 'plain-tees' : 'tees-designs';
  }

  return 'other';
}

const PRODUCT_RANK_ORDER: Record<ProductType, number> = {
  'plain-tees': 1,
  'tees-designs': 2,
  posters: 3,
  'split-posters': 4,
  other: 5,
};

const PLAIN_APPAREL_ORDER: Record<string, number> = {
  plain_regular_tee: 1,
  'plain-regular-cotton-tee': 1,
  plain_oversized_tee: 2,
  'plain-oversized-french-terry-tee': 2,
  plain_acid_wash_tee: 3,
  'plain-vintage-acid-wash-tee': 3,
  plain_hoodie: 4,
  plain_heavyweight_hoodie: 4,
  'plain-heavyweight-studio-hoodie': 4,
};

export function sortCatalogProducts<T extends CatalogProductLike>(products: T[], sortMethod: string): T[] {
  if (sortMethod === 'price-asc') {
    return [...products].sort((a, b) => a.basePrice - b.basePrice);
  }
  if (sortMethod === 'price-desc') {
    return [...products].sort((a, b) => b.basePrice - a.basePrice);
  }
  if (sortMethod === 'new') {
    return [...products].sort((a, b) => {
      const aIsNew = a.tags?.includes('new') ? 1 : 0;
      const bIsNew = b.tags?.includes('new') ? 1 : 0;
      return bIsNew - aIsNew;
    });
  }

  return [...products].sort((a, b) => {
    const typeA = classifyProduct(a);
    const typeB = classifyProduct(b);
    const rankDiff = (PRODUCT_RANK_ORDER[typeA] ?? 5) - (PRODUCT_RANK_ORDER[typeB] ?? 5);
    if (rankDiff !== 0) return rankDiff;
    if (typeA === 'plain-tees') {
      const ordA = PLAIN_APPAREL_ORDER[a.id] ?? PLAIN_APPAREL_ORDER[a.slug] ?? 99;
      const ordB = PLAIN_APPAREL_ORDER[b.id] ?? PLAIN_APPAREL_ORDER[b.slug] ?? 99;
      if (ordA !== ordB) return ordA - ordB;
    }
    return 0;
  });
}

const GENERAL_KEYWORD_SYNONYMS: Record<string, string[]> = {
  car: ['automotive', 'jdm', 'gt3', 'porsche', 'supra', 'bmw', 'gtr', 'f1'],
  cars: ['automotive', 'jdm', 'gt3', 'porsche', 'supra', 'bmw', 'gtr', 'f1'],
  anime: ['manga', 'naruto', 'goku', 'luffy', 'gojo', 'zenitsu', 'itachi', 'zoro'],
  football: ['soccer', 'ronaldo', 'messi', 'mbappe', 'neymar'],
  marvel: ['superhero', 'batman', 'spiderman', 'spider-man', 'venom', 'iron', 'avengers'],
  plain: ['blank', 'essential'],
  blank: ['plain', 'essential'],
  hoodie: ['hoodies', 'fleece'],
  tee: ['tshirt', 'shirt', 'tees'],
};

export function matchesProductSearch(product: CatalogProductLike, rawQuery: string): boolean {
  const clean = rawQuery.toLowerCase().trim();
  if (!clean) return true;
  const tokens = clean.split(/\s+/).filter(Boolean);
  const pType = classifyProduct(product);
  const searchableText = [
    product.name,
    product.tagline,
    product.id,
    product.slug,
    product.categorySlug,
    ...(product.tags || []),
    ...(product.designTags || []),
    ...(product.variants || []).map((v) => `${v.name} ${v.color}`),
    pType,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => {
    if (searchableText.includes(token)) return true;
    const syns = GENERAL_KEYWORD_SYNONYMS[token];
    if (syns && syns.some((s) => searchableText.includes(s))) return true;
    if ((token === 'plain' || token === 'blank') && pType === 'plain-tees') return true;
    if ((token === 'design' || token === 'graphic') && pType === 'tees-designs') return true;
    if ((token === 'poster' || token === 'posters') && pType === 'posters') return true;
    if ((token === 'split' || token === 'panels') && pType === 'split-posters') return true;
    return false;
  });
}

export interface QuickFilterPreset {
  id: string;
  label: string;
  badge?: string;
  icon?: string;
}

export const QUICK_FILTER_PRESETS: QuickFilterPreset[] = [
  { id: 'all', label: 'All Catalog', icon: '✨' },
  { id: 'plain-blanks', label: 'Plain Essentials (Blanks)', badge: 'Blanks', icon: '👕' },
  { id: 'tees-designs', label: 'Tees & Hoodie Graphics', badge: '3D Canvas', icon: '🎨' },
  { id: 'posters', label: 'Posters', badge: 'Wall Art', icon: '🖼️' },
  { id: 'split-posters', label: 'Split Posters', badge: 'Multi-Panel', icon: '🧩' },
  { id: 'oversized', label: 'Oversized Fits', icon: '📐' },
  { id: 'hoodies', label: 'Hoodies', icon: '🧥' },
  { id: 'anime', label: 'Anime & Manga', icon: '⛩️' },
  { id: 'automotive', label: 'Cars & JDM', icon: '🏎️' },
  { id: 'football', label: 'Football & Sports', icon: '⚽' },
  { id: 'marvel', label: 'Superheroes', icon: '⚡' },
  { id: 'vintage', label: 'Vintage Washed', icon: '🎞️' },
];

export function filterByPreset<T extends CatalogProductLike>(products: T[], presetId: string): T[] {
  if (!presetId || presetId === 'all') return products;
  switch (presetId) {
    case 'plain-blanks':
      return products.filter((p) => classifyProduct(p) === 'plain-tees');
    case 'tees-designs':
      return products.filter((p) => classifyProduct(p) === 'tees-designs');
    case 'posters':
      return products.filter((p) => classifyProduct(p) === 'posters');
    case 'split-posters':
      return products.filter((p) => classifyProduct(p) === 'split-posters');
    case 'oversized':
      return products.filter(
        (p) =>
          p.tags?.includes('oversized') ||
          p.name?.toLowerCase().includes('oversized') ||
          p.id === 'plain_oversized_tee',
      );
    case 'hoodies':
      return products.filter(
        (p) =>
          p.categorySlug === 'hoodies' ||
          p.tags?.includes('hoodies') ||
          p.name?.toLowerCase().includes('hoodie') ||
          p.id === 'plain_hoodie',
      );
    case 'anime':
      return products.filter((p) => matchesProductSearch(p, 'anime manga'));
    case 'automotive':
      return products.filter((p) => matchesProductSearch(p, 'car automotive jdm'));
    case 'football':
      return products.filter((p) => matchesProductSearch(p, 'football soccer ronaldo'));
    case 'marvel':
      return products.filter((p) => matchesProductSearch(p, 'marvel superhero batman'));
    case 'vintage':
      return products.filter((p) => matchesProductSearch(p, 'vintage acid wash'));
    default:
      return products.filter((p) => matchesProductSearch(p, presetId));
  }
}

export const SHOP_CATEGORIES = [
  { id: 'all', label: 'All Designs' },
  { id: 'tees', label: 'Tees' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'posters', label: 'Posters' },
  { id: 'split-posters', label: 'Split Posters' },
];
