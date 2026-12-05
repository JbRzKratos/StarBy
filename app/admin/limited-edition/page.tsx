import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getManifest } from '@/lib/clothing-designs/manifest';
import { editionState, isEditionApparel } from '@/lib/limited-edition/shared';
import { reconcileEditionReservations } from '@/lib/limited-edition/inventory';
import { requireAdmin } from '../lib/auth';
import { RemoveEditionButton } from '@/components/admin/limited-edition/remove-edition-button';
import { removeEdition, saveEdition, toggleEdition } from './actions';

export const dynamic = 'force-dynamic';

const fieldClass =
  'w-full rounded-lg border border-white/15 bg-graphite px-3 py-2 text-sm text-bone';

function istInput(date?: Date | null) {
  return date
    ? new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
        .format(date)
        .replace(' ', 'T')
    : '';
}

export default async function AdminLimitedEdition({
  searchParams,
}: {
  searchParams: { product?: string; saved?: string; removed?: string; error?: string; q?: string };
}) {
  await requireAdmin();
  const search = searchParams.q?.trim();
  const [products, editions] = await Promise.all([
    prisma.product.findMany({
      where: {
        variants: { some: {} },
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                { slug: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    prisma.limitedEdition
      .findMany({
        orderBy: { createdAt: 'desc' },
        include: { product: { select: { name: true } } },
      })
      .catch(() => null),
  ]);
  const product = searchParams.product
    ? await prisma.product.findUnique({
        where: { id: searchParams.product },
        include: { variants: { orderBy: { name: 'asc' } } },
      })
    : null;
  let edition =
    product && editions
      ? await prisma.limitedEdition.findUnique({
          where: { productId: product.id },
          include: { stock: true },
        })
      : null;
  if (edition) {
    await reconcileEditionReservations([edition.id]);
    edition = await prisma.limitedEdition.findUnique({
      where: { id: edition.id },
      include: { stock: true },
    });
  }
  const reservationCount = edition
    ? await prisma.limitedEditionReservation.count({
        where: { stock: { editionId: edition.id } },
      })
    : 0;
  const sizes = product?.sizes.length ? Array.from(new Set(product.sizes)) : [''];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-[#8197ff]">Storefront</p>
        <h1 className="mt-2 text-3xl font-bold">Limited Edition</h1>
        <p className="mt-2 text-sm text-ash">
          Set a fixed run for a catalogue product. The newest drop appears on the homepage.
          A product assigned to a drop is sold through its drop page.
        </p>
      </header>
      {!editions && (
        <p role="alert" className="rounded-lg border border-amber-500/30 p-4 text-sm">
          Limited Edition needs its database tables before you can configure a drop.
        </p>
      )}
      {searchParams.saved && (
        <p role="status" className="text-sm text-green-300">
          Drop saved.
        </p>
      )}
      {searchParams.removed && (
        <p role="status" className="text-sm text-green-300">
          Drop removed. The product is back in the normal catalogue.
        </p>
      )}
      {searchParams.error && (
        <p role="alert" className="text-sm text-red-300">
          {searchParams.error}
        </p>
      )}
      {!!editions?.length && (
        <ul
          aria-label="Configured drops"
          className="space-y-2 rounded-xl border border-white/10 p-4"
        >
          {editions.map((drop, index) => (
            <li key={drop.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <Link
                className="underline underline-offset-4"
                href={`/admin/limited-edition?product=${encodeURIComponent(drop.productId)}`}
              >
                {drop.product.name}
              </Link>
              <span className="capitalize text-ash">
                {index === 0 ? 'Homepage · ' : ''}
                {editionState(drop)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {editions && (
        <form
          method="get"
          className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 p-4"
        >
          <label className="min-w-[180px] flex-1 space-y-2 text-sm">
            <span>Search products</span>
            <input
              type="search"
              name="q"
              defaultValue={searchParams.q || ''}
              placeholder="Name or slug…"
              className={fieldClass}
            />
          </label>
          <label className="min-w-[220px] flex-1 space-y-2 text-sm">
            <span>Catalogue product</span>
            <select name="product" className={fieldClass} defaultValue={product?.id || ''}>
              <option value="" disabled>
                {products.length ? 'Choose a product' : 'No products match'}
              </option>
              {products.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.slug}
                </option>
              ))}
            </select>
          </label>
          <button className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold">
            Load product
          </button>
        </form>
      )}
      {edition && (
        <form
          action={toggleEdition}
          className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4"
        >
          <div>
            <p className="font-semibold">Limited Edition is {edition.enabled ? 'on' : 'paused'}</p>
            <Link
              className="text-sm text-[#a7b7ff] underline"
              href={`/limited-edition/${edition.slug}`}
            >
              Open drop page
            </Link>
          </div>
          <input type="hidden" name="editionId" value={edition.id} />
          <input type="hidden" name="enabled" value={String(!edition.enabled)} />
          <button
            type="submit"
            role="switch"
            aria-checked={edition.enabled}
            aria-label="Limited Edition availability"
            className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 ${edition.enabled ? 'justify-end bg-[#3B5EFF]' : 'bg-white/20'}`}
          >
            <span className="h-6 w-6 rounded-full bg-white" />
          </button>
        </form>
      )}
      {edition && (
        <form
          action={removeEdition}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-950/10 p-4"
        >
          <div>
            <p className="font-semibold text-rose-200">Remove from Limited Edition</p>
            <p className="mt-1 text-xs text-ash">
              {reservationCount > 0
                ? 'This drop has reservations or orders. Disable it instead so order history and stock holds stay intact.'
                : 'Deletes this drop and returns the product to the normal catalogue.'}
            </p>
          </div>
          <input type="hidden" name="editionId" value={edition.id} />
          <RemoveEditionButton disabled={reservationCount > 0} />
        </form>
      )}
      {product && editions && (
        <form
          action={saveEdition}
          className="space-y-5 rounded-xl border border-white/10 p-4 sm:p-6"
        >
          <input type="hidden" name="productId" value={product.id} />
          <h2 className="text-lg font-semibold">{product.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Drop title</span>
              <input
                className={fieldClass}
                name="title"
                maxLength={120}
                defaultValue={edition?.title || product.name}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span>Homepage tagline</span>
              <input
                className={fieldClass}
                name="tagline"
                maxLength={240}
                defaultValue={edition?.tagline || product.tagline}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span>Launch time (IST)</span>
              <input
                className={fieldClass}
                name="startsAt"
                type="datetime-local"
                defaultValue={istInput(edition?.startsAt)}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span>End time (IST)</span>
              <input
                className={fieldClass}
                name="endsAt"
                type="datetime-local"
                defaultValue={istInput(edition?.endsAt)}
              />
            </label>
          </div>
          <p className="text-xs text-ash">
            Leave either time blank for no limit on that side. The switch must be on for scheduled
            sales.
          </p>
          <label className="block space-y-1 text-sm">
            <span>Drop description</span>
            <textarea
              className={fieldClass}
              name="description"
              rows={4}
              maxLength={4000}
              defaultValue={edition?.description || product.description}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>
              Cover image URL <span className="text-ash">(optional)</span>
            </span>
            <input
              className={fieldClass}
              name="coverImage"
              maxLength={2048}
              defaultValue={edition?.coverImage || ''}
              placeholder="Use the product photo when blank"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>
              Gallery photos <span className="text-ash">(optional)</span>
            </span>
            <textarea
              className={fieldClass}
              name="galleryImages"
              rows={3}
              maxLength={16400}
              defaultValue={edition?.galleryImages.join('\n') || ''}
              placeholder="One image URL per line. Leave blank to use the catalogue photos."
            />
          </label>
          {isEditionApparel(product.categorySlug) && (
            <label className="block space-y-2 text-sm">
              <span>Design shown in the 3D Studio</span>
              <select
                className={fieldClass}
                name="designId"
                defaultValue={edition?.designId || ''}
                required
              >
                <option value="" disabled>
                  Choose a studio design
                </option>
                {getManifest().designs.map((design) => (
                  <option key={design.id} value={design.id}>
                    {design.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="text-sm text-ash">
            Enter the total units in this run for each option, including units already sold or held.
            Set an option to zero to omit it from the run.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {product.variants.flatMap((variant) =>
              sizes.map((size) => {
                const stock = edition?.stock.find(
                  (row) => row.variantId === variant.id && row.size === size,
                );
                return (
                  <fieldset
                    key={`${variant.id}:${size}`}
                    className="grid grid-cols-2 gap-2 rounded-lg border border-white/10 p-3 text-sm"
                  >
                    <legend className="px-1">
                      {variant.name}
                      {size && ` · ${size}`}
                    </legend>
                    <label className="space-y-1">
                      <span>Total units</span>
                      <input
                        className={fieldClass}
                        type="number"
                        min={stock ? stock.capacity - stock.available : 0}
                        max={99999}
                        required
                        name={`stock:${variant.id}:${size}`}
                        defaultValue={stock?.capacity ?? 0}
                      />
                    </label>
                    <label className="space-y-1">
                      <span>Price (₹)</span>
                      <input
                        className={fieldClass}
                        type="number"
                        min={1}
                        max={9999999}
                        step="0.01"
                        required
                        name={`price:${variant.id}:${size}`}
                        defaultValue={stock?.price ?? Math.max(1, variant.price)}
                      />
                    </label>
                    {stock && (
                      <span className="col-span-2 text-xs text-ash">
                        {stock.listed ? stock.available : 0} available
                      </span>
                    )}
                  </fieldset>
                );
              }),
            )}
          </div>
          <button className="rounded-lg bg-[#3B5EFF] px-5 py-2.5 text-sm font-semibold text-white">
            {edition ? 'Save drop settings' : 'Create paused drop'}
          </button>
        </form>
      )}
    </div>
  );
}
