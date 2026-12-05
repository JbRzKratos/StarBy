import { Prisma } from '@prisma/client';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { editionState } from './shared';

const editionInclude = {
  product: {
    select: { id: true, slug: true, name: true, tagline: true, description: true, categorySlug: true },
  },
  stock: {
    where: { listed: true },
    orderBy: [{ variantId: 'asc' }, { size: 'asc' }],
    include: {
      variant: {
        select: { id: true, name: true, color: true, colorHex: true, price: true, images: true },
      },
    },
  },
} satisfies Prisma.LimitedEditionInclude;

const summaryInclude = {
  product: {
    select: { name: true, tagline: true },
  },
  stock: {
    where: { listed: true },
    select: { variant: { select: { images: true } } },
  },
} satisfies Prisma.LimitedEditionInclude;

export type Edition = Prisma.LimitedEditionGetPayload<{ include: typeof editionInclude }>;
type EditionSummaryRecord = Prisma.LimitedEditionGetPayload<{ include: typeof summaryInclude }>;

export function editionSummary(edition: Edition | EditionSummaryRecord) {
  return {
    slug: edition.slug,
    name: edition.title || edition.product.name,
    tagline: edition.tagline || edition.product.tagline,
    image:
      edition.coverImage ||
      edition.galleryImages[0] ||
      edition.stock.flatMap((row) => row.variant.images)[0] ||
      '',
    startsAt: edition.startsAt?.toISOString() ?? null,
    endsAt: edition.endsAt?.toISOString() ?? null,
    state: editionState(edition),
  };
}

export async function getFeaturedEdition() {
  try {
    return await prisma.limitedEdition.findFirst({
      orderBy: { createdAt: 'desc' },
      include: summaryInclude,
    });
  } catch (error) {
    // The homepage can still render while the additive schema is being rolled out.
    console.error('Could not load featured limited edition', error);
    return null;
  }
}

function isMissingEditionTable(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021';
}

export async function getEditionBySlug(slug: string) {
  try {
    return await prisma.limitedEdition.findUnique({ where: { slug }, include: editionInclude });
  } catch (error) {
    if (isMissingEditionTable(error)) return null;
    throw error;
  }
}

export async function getEditionSlugForProduct(productId: string, slug?: string) {
  const links = await getEditionLinks();
  const match = links.find(
    (edition) =>
      edition.designId === productId ||
      (slug ? edition.designId === slug : false) ||
      // Base products are only redirected when the edition has no design
      // override (for example a poster or accessory drop).
      (edition.designId === null &&
        (edition.productId === productId || (slug ? edition.product.slug === slug : false))),
  );
  return match?.slug;
}

/**
 * Every edition-to-product link, cached under the `limited-editions` tag.
 *
 * The product page only needs to know whether a catalogue item is sold through
 * a drop, and the catalogue filter needs the same list. Reading it once keeps
 * both paths from issuing an identical query per render.
 */
export async function getEditionLinks() {
  try {
    return await cachedEditionLinks();
  } catch (error) {
    if (isMissingEditionTable(error)) return [];
    throw error;
  }
}

const cachedEditionLinks = unstable_cache(
  async () =>
    prisma.limitedEdition.findMany({
      select: {
        productId: true,
        designId: true,
        slug: true,
        product: { select: { slug: true } },
      },
    }),
  ['limited-edition-links'],
  { revalidate: 300, tags: ['limited-editions'] },
);

export async function getEditionsForCheckout(productIds: string[], stockIds: string[]) {
  if (!productIds.length) return [];
  try {
    return await prisma.limitedEdition.findMany({
      where: { productId: { in: productIds } },
      include: {
        stock: {
          where: { id: { in: stockIds } },
          include: { variant: { select: { name: true, color: true } } },
        },
      },
    });
  } catch (error) {
    if (isMissingEditionTable(error)) return [];
    throw error;
  }
}
