import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { reconcileEditionReservations } from '@/lib/limited-edition/inventory';

export const dynamic = 'force-dynamic';

/**
 * Protected housekeeping endpoint for limited-edition stock holds.
 *
 * Schedule this from Vercel Cron, Cloudflare Cron Triggers, or any scheduler:
 *   GET /api/cron/limited-edition
 *   Authorization: Bearer <CRON_SECRET>
 *
 * It releases unpaid, expired reservations so abandoned checkouts do not keep
 * limited stock locked indefinitely.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { success: false, message: 'CRON_SECRET is not configured.' },
      { status: 503 },
    );
  }

  const authorization = request.headers.get('authorization') || '';
  if (authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const editions = await prisma.limitedEdition.findMany({ select: { id: true } });
    await reconcileEditionReservations(editions.map((edition) => edition.id));
    return NextResponse.json({ success: true, editions: editions.length });
  } catch (error) {
    console.error('[cron/limited-edition] reconciliation failed', error);
    return NextResponse.json(
      { success: false, message: 'Could not reconcile limited-edition holds.' },
      { status: 500 },
    );
  }
}
