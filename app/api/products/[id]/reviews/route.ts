import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const ReviewSchema = z.object({
  rating: z.number().min(1).max(5),
  title: z.string().max(100).optional(),
  text: z.string().max(1000).optional(),
});

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      select: { id: true },
    });
    const targetProductId = product?.id || params.id;

    const reviews = await prisma.review.findMany({
      where: { productId: targetProductId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const aggregate = await prisma.review.aggregate({
      where: { productId: targetProductId },
      _avg: { rating: true },
      _count: { id: true },
    });

    return NextResponse.json({
      success: true,
      reviews,
      stats: {
        averageRating: aggregate._avg.rating || 0,
        totalReviews: aggregate._count.id,
      },
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'You must be logged in to leave a review.' },
        { status: 401 },
      );
    }

    // Resolve target product by ID or Slug
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      select: { id: true, slug: true, categorySlug: true },
    });
    const targetProductId = product?.id || params.id;

    // Ensure the user exists in Prisma DB to prevent foreign-key constraints
    const userEmail = user.email || `${user.id}@customer.local`;
    const userName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      userEmail.split('@')[0];

    const dbUser = await prisma.user.upsert({
      where: { id: user.id },
      update: {
        email: userEmail,
        fullName: userName || undefined,
      },
      create: {
        id: user.id,
        email: userEmail,
        fullName: userName || 'Customer',
      },
    });

    // Admins and development environment are allowed to submit without purchasing
    const isAdmin = dbUser.role === 'ADMIN';
    const isDev = process.env.NODE_ENV === 'development';

    if (!isAdmin && !isDev) {
      const hasBought = await prisma.orderItem.findFirst({
        where: {
          productId: targetProductId,
          order: {
            OR: [
              { userId: user.id },
              { shippingAddress: { path: ['email'], equals: user.email } },
            ],
            status: { not: 'cancelled' },
          },
        },
      });

      if (!hasBought) {
        return NextResponse.json(
          { success: false, message: 'You can only review products you have purchased.' },
          { status: 403 },
        );
      }
    }

    const body = await request.json();
    const validation = ReviewSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { success: false, message: 'Invalid review data', errors: validation.error.flatten() },
        { status: 400 },
      );
    }

    const review = await prisma.review.create({
      data: {
        rating: validation.data.rating,
        title: validation.data.title?.trim() || null,
        text: validation.data.text?.trim() || null,
        productId: targetProductId,
        userId: user.id,
      },
      include: {
        user: { select: { fullName: true } },
        product: { select: { name: true, slug: true, categorySlug: true } },
      },
    });

    // Immediately revalidate the homepage & product page so reviews appear right away
    try {
      revalidatePath('/');
      if (product) {
        revalidatePath(`/products/${product.categorySlug}/${product.slug}`);
      }
      revalidateTag('home-reviews');
    } catch (revalErr) {
      console.warn('Review cache revalidation note:', revalErr);
    }

    return NextResponse.json({ success: true, review });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
