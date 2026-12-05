import { NextResponse } from 'next/server';
import { getPositiveHomeReviews } from '@/lib/services/reviews-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const reviews = await getPositiveHomeReviews();
    return NextResponse.json(
      {
        success: true,
        reviews,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Error in /api/reviews/home:', error);
    return NextResponse.json(
      { success: false, reviews: [] },
      { status: 500 }
    );
  }
}
