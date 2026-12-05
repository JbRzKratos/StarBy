import placementsData from '../../../src/data/clothing-designs/custom-placements.json';
import type { EdgePagesContext } from '../../../src/lib/edge-r2-proxy';

export const onRequestGet = async (context: EdgePagesContext): Promise<Response> => {
  const url = new URL(context.request.url);
  const designId = url.searchParams.get('designId')?.trim();
  const all = placementsData as Record<string, unknown>;

  let placements: Record<string, unknown> = all;
  if (designId) {
    const prefix = `${designId}__`;
    const filtered: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(all)) {
      if (k.startsWith(prefix)) {
        filtered[k] = v;
      }
    }
    placements = filtered;
  }

  return new Response(JSON.stringify({ success: true, placements }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
};
