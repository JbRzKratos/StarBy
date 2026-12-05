import type { Metadata } from 'next';
import { getCategoryBySlug, categories as staticCategories, type Category } from '@/data/categories';
import { getLiveProducts } from '@/lib/services/products-service';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { ShopPage } from '@/components/shop';
import { SHOP_CATEGORIES } from '@/components/shop/shop.shared';
import { Suspense } from 'react';
import { getCatalogPage, type CatalogDesignEntry } from '@/lib/clothing-designs/catalog-page';

// ISR: cached for 300 seconds when visited, or immediately refreshed by the
// revalidatePath calls in the admin product actions.
export const revalidate = 300;

/**
 * Prebuild the known storefront tabs at deploy time. Categories created later
 * in the admin panel still render on demand, so new slugs keep working.
 */
export function generateStaticParams() {
  const slugs = new Set<string>(['all']);
  for (const category of staticCategories) slugs.add(category.slug);
  for (const category of SHOP_CATEGORIES) slugs.add(category.id);
  return Array.from(slugs).map((category) => ({ category }));
}

interface CategoryPageProps {
  params: { category: string };
  searchParams: { [key: string]: string | string[] | undefined };
}

async function resolveCategory(slug: string): Promise<Category | undefined> {
  const staticCategory = getCategoryBySlug(slug);
  if (staticCategory || slug === 'all') return staticCategory;

  // Categories created in the admin panel live in Postgres only. Fall back to
  // the DB so a freshly published category does not 404 on the storefront.
  try {
    const dbCategory = await prisma.category.findUnique({ where: { slug } });
    if (!dbCategory) return undefined;
    return {
      slug: dbCategory.slug,
      name: dbCategory.name,
      description: dbCategory.description,
      tagline: dbCategory.tagline,
      productCount: dbCategory.productCount,
      featured: dbCategory.featured,
      gradient: dbCategory.gradient,
      image: dbCategory.image ?? undefined,
      comingSoon: false,
    };
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const cat = await resolveCategory(params.category);
  if (!cat && params.category !== 'all') {
    notFound();
  }
  return {
    title: cat?.name ?? 'Products',
    description: cat?.description ?? 'Browse Fregoro Studios products.',
  };
}

export default async function CategoryPage({ params, searchParams: _searchParams }: CategoryPageProps) {
  const category = await resolveCategory(params.category);

  if (!category && params.category !== 'all') {
    notFound();
  }

  // Fetch live products with real-time pricing from DB
  const liveProducts = await getLiveProducts();

  // Product types created in Admin → Categories automatically get a storefront
  // tab. Established static categories keep the exact tabs they already had.
  let shopTabs: { id: string; label: string }[] = SHOP_CATEGORIES;
  try {
    const dbCategories = await prisma.category.findMany({
      select: { slug: true, name: true },
      orderBy: { name: 'asc' },
    });
    const knownSlugs = new Set([
      ...staticCategories.map((c) => c.slug.toLowerCase()),
      ...SHOP_CATEGORIES.map((c) => c.id.toLowerCase()),
      'all',
    ]);
    const extras = dbCategories
      .filter((c) => c.slug && !knownSlugs.has(c.slug.toLowerCase()))
      .map((c) => ({ id: c.slug, label: c.name || c.slug }));
    if (extras.length > 0) {
      shopTabs = [...SHOP_CATEGORIES, ...extras];
    }
  } catch {
    /* keep the static tabs if the DB lookup fails */
  }

  // Render the first page of curated 3D designs on the server so the gallery
  // thumbnails are part of the initial HTML. Without this the gallery only
  // appears after a client-side round trip and every thumbnail pops in at once
  // several seconds later.
  let initialDesigns: CatalogDesignEntry[] | undefined;
  let initialTotal: number | undefined;
  let initialTotalPages: number | undefined;
  if (params.category === 'tees' || params.category === 'hoodies') {
    try {
      const catalog = await getCatalogPage({
        page: 1,
        limit: 24,
        garment: params.category === 'hoodies' ? 'hoodie' : undefined,
      });
      initialDesigns = catalog.designs;
      initialTotal = catalog.total;
      initialTotalPages = catalog.totalPages;
    } catch (err) {
      console.warn('[Shop] Could not pre-render clothing designs:', err);
    }
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-charcoal" />}>
      <ShopPage
        category={params.category}
        products={liveProducts}
        initialDesigns={initialDesigns}
        initialTotal={initialTotal}
        initialTotalPages={initialTotalPages}
        shopTabs={shopTabs}
      />
    </Suspense>
  );
}
