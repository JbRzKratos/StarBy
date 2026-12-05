import { NextResponse } from 'next/server';
import { editionSummary, getFeaturedEdition } from '@/lib/limited-edition/catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  const edition = await getFeaturedEdition();
  return NextResponse.json(edition ? editionSummary(edition) : null, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
