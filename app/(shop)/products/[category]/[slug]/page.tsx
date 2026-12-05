import { cache } from 'react';
import type { Metadata } from 'next';
import { getLiveProductBySlug } from '@/lib/services/products-service';
import { ProductDetailClient } from '@/components/product/product-detail-client';
import { getPrebuiltWallBySlug } from '@/lib/wall-studio/prebuilt-walls-data';
import { PrebuiltWallDetail } from '@/components/wall-studio/prebuilt-wall-detail';
import { prisma } from '@/lib/prisma';
import { getDesignById } from '@/lib/clothing-designs/manifest';
import { toClientSafeDesign } from '@/lib/clothing-designs/client-safe';
import { getServerPlacementsForDesign } from '@/lib/clothing-designs/placements-store';
import type {
  ClothingDesignEntry,
  DesignPlacementTarget,
  SavedPlacementItem,
} from '@/lib/clothing-designs/types';
import { notFound, redirect } from 'next/navigation';
import { getEditionSlugForProduct } from '@/lib/limited-edition/catalog';

// ISR: cached for 300 seconds when visited, or immediately refreshed by the
// revalidatePath calls in the admin product actions.
export const revalidate = 300;

interface ProductPageProps {
  params: { category: string; slug: string };
}

const getProductRating = cache(async (productId: string) => {
  try {
    const aggregate = await prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { id: true },
    });

    if (aggregate._count.id > 0) {
      return {
        '@type': 'AggregateRating',
        ratingValue: aggregate._avg.rating?.toFixed(1),
        reviewCount: aggregate._count.id,
      };
    }
  } catch (error) {
    console.error('Failed to fetch aggregate rating for SEO', error);
  }
  return undefined;
});

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const prebuilt = getPrebuiltWallBySlug(params.slug);
  if (prebuilt) {
    return {
      title: `${prebuilt.title} — Fregoro Wall Studio`,
      description: prebuilt.description,
    };
  }

  const product = await getLiveProductBySlug(params.slug);
  return {
    title: product?.name ?? 'Product',
    description: product?.description ?? 'Fregoro Studios premium product.',
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  // Check if this is a prebuilt theme wall setup
  const prebuilt = getPrebuiltWallBySlug(params.slug);
  if (prebuilt) {
    return <PrebuiltWallDetail wall={prebuilt} />;
  }

  const product = await getLiveProductBySlug(params.slug);
  if (!product) return notFound();
  const editionSlug = await getEditionSlugForProduct(product.id, product.slug);
  if (editionSlug) redirect(`/limited-edition/${editionSlug}`);

  const clothingDesignRaw = getDesignById(product.id) || getDesignById(product.slug) || null;

  // Seeded placements let the modal open on the artist's saved side instead of
  // flashing the manifest's suggested side until the client fetch completes.
  let clothingDesign: ClothingDesignEntry | null = null;
  if (clothingDesignRaw) {
    const placementGarment = params.category.includes('hood')
      ? 'hoodie'
      : params.category.includes('oversized')
        ? 'oversized-t-shirt'
        : params.category.includes('acid')
          ? 'acid-wash-t-shirt'
          : 'regular-t-shirt';
    const serverPlacements: Record<string, SavedPlacementItem> = await getServerPlacementsForDesign(
      clothingDesignRaw.id,
      placementGarment,
    ).catch(() => ({}));
    const enrichedDesign = {
      ...clothingDesignRaw,
      artworks: (clothingDesignRaw.artworks || []).map((art) => {
        const artKey = `${clothingDesignRaw.id}__${placementGarment}__${art.id.toLowerCase()}`;
        const targetKey = `${clothingDesignRaw.id}__${placementGarment}__${art.suggestedPlacement}`;
        // Art-specific records are authoritative about their own side;
        // the manifest's suggestedPlacement is only a fallback.
        const saved = serverPlacements[artKey] || serverPlacements[targetKey];
        if (!saved) return art;
        return {
          ...art,
          suggestedPlacement: (saved.placementTarget || art.suggestedPlacement) as DesignPlacementTarget,
          calibratedPlacement: saved,
          hidden: saved.hidden === true || saved.opacity === 0,
          removed: saved.removed === true,
        };
      }),
    };
    clothingDesign = toClientSafeDesign(enrichedDesign);
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const productUrl = `${baseUrl}/products/${params.category}/${params.slug}`;

  // Fetch aggregate rating for SEO (memoized per-request)
  const aggregateRating = await getProductRating(product.id);

  // Compute real stock status: in stock if at least one variant has inStock: true
  const isInStock = product.variants.some((v) => v.inStock !== false);

  const rawImg = product.variants?.[0]?.images?.[0];
  const productImageUrl = rawImg
    ? rawImg.startsWith('http')
      ? rawImg
      : `${baseUrl}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`
    : '';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: productImageUrl,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'INR',
      price: product.basePrice,
      availability: isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(aggregateRating && { aggregateRating }),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: params.category,
        item: `${baseUrl}/products/${params.category}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: productUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <ProductDetailClient product={product} clothingDesign={clothingDesign} />
    </>
  );
}
