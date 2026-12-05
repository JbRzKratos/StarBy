import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EditionProduct } from '@/components/shop/edition-product';
import { editionSummary, getEditionBySlug } from '@/lib/limited-edition/catalog';
import { reconcileEditionReservations } from '@/lib/limited-edition/inventory';
import { editionGarment, editionStateLabels, isEditionApparel } from '@/lib/limited-edition/shared';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Limited Edition | Fregoro Studios' };

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

export default async function LimitedEditionPage({ params }: { params: { slug: string } }) {
  const initial = await getEditionBySlug(params.slug);
  if (!initial) notFound();
  await reconcileEditionReservations([initial.id]);
  const edition = await getEditionBySlug(params.slug);
  if (!edition) notFound();
  const summary = editionSummary(edition);
  const live = summary.state === 'live';
  const upcoming = summary.state === 'upcoming';
  const apparel = isEditionApparel(edition.product.categorySlug);

  return (
    <main
      id="main-content"
      className="mx-auto min-h-[65vh] max-w-7xl px-4 pt-24 pb-10 sm:px-6 sm:pt-28 lg:px-10"
    >
      <Link href="/" className="text-sm text-ash hover:text-bone">
        ← Back to the shop
      </Link>
      <header className="my-7 space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-[#a7b7ff]">
          Limited Edition
        </p>
        <h1 className="text-4xl font-bold text-bone sm:text-6xl">{summary.name}</h1>
        {summary.tagline && <p className="text-ash">{summary.tagline}</p>}
      </header>
      {!live && !upcoming ? (
        <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-graphite p-6 text-center">
          {summary.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={summary.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-20 grayscale"
            />
          )}
          <div className="relative space-y-2">
            <h2 className="text-2xl font-semibold text-bone">
              {editionStateLabels[summary.state]}
            </h2>
            {summary.state === 'upcoming' && edition.startsAt && (
              <p className="text-sm text-ash">Opens {dateFormatter.format(edition.startsAt)} IST</p>
            )}
          </div>
        </div>
      ) : (
        <>
          {upcoming && edition.startsAt && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3B5EFF]/30 bg-[#3B5EFF]/10 px-4 py-3">
              <p className="text-sm text-[#a7b7ff]">
                Preview the drop now. Ordering opens{' '}
                <strong className="text-white">{dateFormatter.format(edition.startsAt)} IST</strong>.
              </p>
              <span className="font-mono text-[10px] uppercase tracking-widest text-ash">
                Limited run · {edition.stock.reduce((sum, row) => sum + row.capacity, 0)} pieces
              </span>
            </div>
          )}
          <EditionProduct
            productId={edition.product.id}
            name={summary.name}
            description={edition.description || edition.product.description}
            coverImage={summary.image}
            endsAt={edition.endsAt ? `${dateFormatter.format(edition.endsAt)} IST` : null}
            designId={apparel ? edition.designId : null}
            garment={editionGarment(edition.product.categorySlug, edition.product.slug)}
            options={edition.stock
              .filter((row) => row.capacity > 0)
              .map((row) => ({
                id: row.id,
                label: row.variant.name,
                size: row.size,
                price: row.price,
                available: row.available,
                color: row.variant.colorHex,
                images: edition.galleryImages.length ? edition.galleryImages : row.variant.images,
              }))}
            previewOnly={upcoming}
          />
        </>
      )}
    </main>
  );
}
