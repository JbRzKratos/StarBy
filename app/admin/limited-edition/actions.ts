'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getDesignById } from '@/lib/clothing-designs/manifest';
import { EDITION_STOCK_PREFIX, isEditionApparel } from '@/lib/limited-edition/shared';
import { invalidateProductsCache } from '@/lib/services/products-service';
import { requireAdmin } from '../lib/auth';

function refreshEdition(slug: string, category: string, productSlug: string, productId: string) {
  invalidateProductsCache();
  // Drop membership and the hidden-in-catalogue filter are cached by tag.
  revalidateTag('limited-editions');
  revalidateTag('clothing-catalog');
  revalidatePath('/');
  revalidatePath(`/limited-edition/${slug}`);
  revalidatePath(`/products/${category}/${productSlug}`);
  revalidatePath(`/customize/${productSlug}`);
  revalidatePath(`/customize/${productId}`);
  revalidatePath('/admin/limited-edition');
}

class EditionSettingsError extends Error {}

function readSchedule(value: FormDataEntryValue | null) {
  if (!value) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    throw new EditionSettingsError('Enter a valid launch or end time in IST.');
  }
  const date = new Date(`${value}:00+05:30`);
  if (
    !Number.isFinite(date.getTime()) ||
    new Date(date.getTime() + 330 * 60_000).toISOString().slice(0, 16) !== value
  )
    throw new EditionSettingsError('Enter a valid date and time.');
  return date;
}

function isImageUrl(url: string) {
  return url.length <= 2048 && /^https:\/\/[^\s/]+\/\S+$|^\/(?![\\/])\S+$/.test(url);
}

export async function saveEdition(form: FormData) {
  await requireAdmin();
  const productId = String(form.get('productId') || '');
  const adminUrl = `/admin/limited-edition?product=${encodeURIComponent(productId)}`;
  let saved: { slug: string; category: string; productSlug: string };
  try {
    const startsAt = readSchedule(form.get('startsAt'));
    const endsAt = readSchedule(form.get('endsAt'));
    if (startsAt && endsAt && startsAt >= endsAt)
      throw new EditionSettingsError('End time must be after launch time.');
    const coverImage = String(form.get('coverImage') || '').trim();
    const galleryImages = String(form.get('galleryImages') || '')
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean);
    if (
      (coverImage && !isImageUrl(coverImage)) ||
      galleryImages.length > 8 ||
      galleryImages.some((url) => !isImageUrl(url))
    ) {
      throw new EditionSettingsError(
        'Use HTTPS image URLs or paths from the store, with up to eight gallery photos.',
      );
    }
    const details = {
      title: String(form.get('title') || '')
        .trim()
        .slice(0, 120),
      tagline: String(form.get('tagline') || '')
        .trim()
        .slice(0, 240),
      description: String(form.get('description') || '')
        .trim()
        .slice(0, 4000),
      coverImage: coverImage || null,
      galleryImages,
      startsAt,
      endsAt,
    };
    saved = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        include: { variants: true },
      });
      if (!product?.variants.length)
        throw new EditionSettingsError('Choose a catalogue product with at least one variant.');
      const apparel = isEditionApparel(product.categorySlug);
      const designId = apparel ? String(form.get('designId') || '') : null;
      if (apparel && (!designId || !getDesignById(designId))) {
        throw new EditionSettingsError('Choose the design customers should see in 3D.');
      }
      const sizes = Array.from(new Set(product.sizes));
      if (apparel && sizes.length === 0)
        throw new EditionSettingsError('Add sizes to this garment in Products first.');
      const edition = await tx.limitedEdition.upsert({
        where: { productId },
        create: { productId, slug: product.slug, designId, ...details },
        update: { designId, ...details },
      });
      const options = product.variants.flatMap((variant) =>
        (sizes.length ? sizes : ['']).map((size) => ({ variant, size })),
      );
      const existing = await tx.limitedEditionStock.findMany({ where: { editionId: edition.id } });
      const validOptions = new Set(options.map(({ variant, size }) => `${variant.id}:${size}`));
      for (const stock of existing) {
        if (validOptions.has(`${stock.variantId}:${stock.size}`)) continue;
        // Retire removed size options while keeping sales and payment holds traceable.
        await tx.limitedEditionStock.update({ where: { id: stock.id }, data: { listed: false } });
      }
      for (const { variant, size } of options) {
        const value = form.get(`stock:${variant.id}:${size}`);
        if (typeof value !== 'string' || !/^\d{1,5}$/.test(value))
          throw new EditionSettingsError(
            'Enter a whole stock limit from 0 to 99,999 for every option.',
          );
        const capacity = Number(value);
        const priceInput = form.get(`price:${variant.id}:${size}`);
        if (
          typeof priceInput !== 'string' ||
          !/^\d{1,7}(\.\d{1,2})?$/.test(priceInput) ||
          Number(priceInput) < 1
        ) {
          throw new EditionSettingsError('Enter a valid price of at least ₹1 for each option.');
        }
        const price = Number(priceInput);
        const current = existing.find((row) => row.variantId === variant.id && row.size === size);
        if (!current) {
          await tx.limitedEditionStock.create({
            data: {
              id: `${EDITION_STOCK_PREFIX}${randomUUID()}`,
              editionId: edition.id,
              variantId: variant.id,
              size,
              capacity,
              available: capacity,
              price,
            },
          });
        } else {
          const updated = await tx.$executeRaw`
            UPDATE "LimitedEditionStock" SET available = available + ${capacity} - capacity, capacity = ${capacity}, price = ${price}, "listed" = true
            WHERE id = ${current.id} AND capacity - available <= ${capacity}`;
          if (!updated)
            throw new EditionSettingsError(
              `The limit for ${variant.name} ${size} is below the units already sold or held.`,
            );
        }
      }
      return { slug: edition.slug, category: product.categorySlug, productSlug: product.slug };
    });
  } catch (error) {
    if (!(error instanceof EditionSettingsError))
      console.error('Could not save limited edition', error);
    const message =
      error instanceof EditionSettingsError
        ? error.message
        : 'Could not save the drop. Check the database setup and try again.';
    redirect(`${adminUrl}&error=${encodeURIComponent(message)}`);
  }
  refreshEdition(saved.slug, saved.category, saved.productSlug, productId);
  redirect(`${adminUrl}&saved=1`);
}

export async function toggleEdition(form: FormData) {
  await requireAdmin();
  const id = String(form.get('editionId') || '');
  const enabled = form.get('enabled') === 'true';
  const edition = await prisma.limitedEdition.update({
    where: { id },
    data: { enabled },
    include: { product: { select: { categorySlug: true, slug: true } } },
  });
  refreshEdition(edition.slug, edition.product.categorySlug, edition.product.slug, edition.productId);
  redirect(`/admin/limited-edition?product=${encodeURIComponent(edition.productId)}&saved=1`);
}

export async function removeEdition(form: FormData) {
  await requireAdmin();
  const id = String(form.get('editionId') || '');
  const edition = await prisma.limitedEdition.findUnique({
    where: { id },
    include: { product: { select: { categorySlug: true, slug: true } } },
  });
  if (!edition) redirect('/admin/limited-edition?error=Drop%20not%20found');

  const reservationCount = await prisma.limitedEditionReservation.count({
    where: { stock: { editionId: edition.id } },
  });
  if (reservationCount > 0) {
    redirect(
      `/admin/limited-edition?product=${encodeURIComponent(edition.productId)}&error=${encodeURIComponent(
        'This drop has stock reservations or orders. Disable it instead of removing it so order history and stock holds stay intact.',
      )}`,
    );
  }

  await prisma.$transaction([
    prisma.limitedEditionStock.deleteMany({ where: { editionId: edition.id } }),
    prisma.limitedEdition.delete({ where: { id: edition.id } }),
  ]);

  refreshEdition(edition.slug, edition.product.categorySlug, edition.product.slug, edition.productId);
  redirect(`/admin/limited-edition?removed=1`);
}
