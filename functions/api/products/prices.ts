import productsData from '../../../src/data/products.json';
import wallLayoutsData from '../../../src/data/wall-studio/layouts.json';
import prebuiltWallsData from '../../../src/data/wall-studio/prebuilt.json';
import { proxyApiToBackend, type EdgePagesContext } from '../../../src/lib/edge-r2-proxy';

export const onRequest = async (context: EdgePagesContext): Promise<Response> => {
  const proxied = await proxyApiToBackend(context);
  if (proxied) return proxied;

  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const products: Record<string, number> = {};
  const wallLayouts: Record<string, number> = {};

  for (const p of productsData as Array<{ id: string; slug?: string; basePrice: number }>) {
    products[p.id] = p.basePrice;
    if (p.slug) products[p.slug] = p.basePrice;
  }

  for (const wl of wallLayoutsData as Array<{ id: string; slug?: string; basePrice?: number }>) {
    const bp = wl.basePrice ?? 1299;
    wallLayouts[wl.id] = bp;
    if (wl.slug) wallLayouts[wl.slug] = bp;
    products[`wall_${wl.slug || wl.id}`] = bp;
    products[`wall_${wl.id}`] = bp;
  }

  for (const pw of prebuiltWallsData as Array<{ id: string; slug?: string; basePrice?: number }>) {
    const bp = pw.basePrice ?? 1499;
    products[`prebuilt_${pw.slug || pw.id}`] = bp;
    products[`prebuilt_${pw.id}`] = bp;
  }

  return new Response(JSON.stringify({ success: true, timestamp: Date.now(), products, wallLayouts }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
};
