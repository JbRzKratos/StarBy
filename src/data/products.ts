import productsJson from './products.json';

export interface ProductVariant {
  id: string;
  name: string;
  color: string;
  colorHex: string;
  price: number;
  images: string[];
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  categorySlug: string;
  basePrice: number;
  variants: ProductVariant[];
  customizable?: boolean;
  tags: string[];
  designTags?: string[];
  featured?: boolean;
  sizes?: string[];
  sizePrices?: Record<string, number> | null;
  comingSoon?: boolean;
  cdnThumbnailUrl?: string;
}

export const products: Product[] = (productsJson as unknown as Product[]).map((p) => ({
  ...p,
  tags: Array.isArray(p.tags) ? p.tags : [],
}));

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug || p.id === slug);
}

export function getProductsByCategory(categorySlug: string): Product[] {
  if (categorySlug === 'all') return products;
  return products.filter((p) => p.categorySlug === categorySlug);
}
