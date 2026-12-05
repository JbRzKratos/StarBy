import { prisma } from '@/lib/prisma';

export interface HomeReviewItem {
  id: string;
  name: string;
  handle: string;
  title?: string;
  quote: string;
  product: string;
  productSlug?: string;
  categorySlug?: string;
  rating: number;
  createdAt: string;
}

/**
 * Retrieves latest verified positive customer reviews (rating >= 4) from database.
 * Used for the homepage scrolling ticker.
 */
export async function getPositiveHomeReviews(): Promise<HomeReviewItem[]> {
  try {
    const reviews = await prisma.review.findMany({
      where: {
        rating: { gte: 4 }, // Only positive reviews (4 or 5 stars)
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            categorySlug: true,
          },
        },
        user: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 30,
    });

    return reviews.map((r) => {
      const authorName = r.user?.fullName?.trim() || 'Verified Buyer';
      const cleanHandle = `@${authorName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      return {
        id: r.id,
        name: authorName,
        handle: cleanHandle.length > 1 ? cleanHandle : '@verified.buyer',
        title: r.title || undefined,
        quote: (r.text && r.text.trim().length > 0) ? r.text.trim() : (r.title || 'Verified review'),
        product: r.product?.name || 'Verified Purchase',
        productSlug: r.product?.slug,
        categorySlug: r.product?.categorySlug,
        rating: r.rating,
        createdAt: r.createdAt.toISOString(),
      };
    });
  } catch (error) {
    console.error('Error fetching positive reviews for home:', error);
    return [];
  }
}
