import productsData from '../../src/data/products.json';
import wallLayoutsData from '../../src/data/wall-studio/layouts.json';
import wallPrebuiltData from '../../src/data/wall-studio/prebuilt.json';
import wallThemesData from '../../src/data/wall-studio/themes.json';
import wallArtworksData from '../../src/data/wall-studio/artworks.json';
import { getStaticCatalogPage } from '../../src/lib/clothing-designs/catalog-page';
import {
  DEFAULT_R2_PUBLIC_URL,
  edgeJson,
  proxyApiToBackend,
  type EdgePagesContext,
} from '../../src/lib/edge-r2-proxy';

export const onRequest = async (context: EdgePagesContext): Promise<Response> => {
  if (context.request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cart-session',
      },
    });
  }

  // Forward all /api/* requests to the configured standalone backend API.
  const proxied = await proxyApiToBackend(context);
  if (proxied) return proxied;

  // Read-only static fallbacks when no backend URL is configured yet.
  const url = new URL(context.request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = context.request.method.toUpperCase();

  if (method === 'GET' || method === 'HEAD') {
    if (path === 'health') {
      return edgeJson({ ok: true, mode: 'edge-proxy-unconfigured', hasBackendUrl: false });
    }

    if (path === 'products') {
      return edgeJson({ ok: true, products: productsData });
    }

    if (path === 'products/prices') {
      const prices: Record<string, { basePrice: number; variants: Record<string, number> }> = {};
      for (const p of productsData as Array<Record<string, any>>) {
        const variants: Record<string, number> = {};
        if (Array.isArray(p.variants)) {
          for (const v of p.variants) {
            if (v?.id) variants[String(v.id)] = Number(v.price ?? p.basePrice ?? 0);
          }
        }
        if (p?.id) {
          prices[String(p.id)] = { basePrice: Number(p.basePrice ?? 0), variants };
        }
      }
      return edgeJson({ ok: true, prices });
    }

    const previewMatch = path.match(/^clothing-designs\/(design-\d+)\/preview$/);
    if (previewMatch) {
      const designId = previewMatch[1];
      const artId = url.searchParams.get('artId') || 'art-1';
      const type = url.searchParams.get('type') === 'studio' ? 'studio' : 'thumb';
      const r2Base = (context.env.PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');
      return Response.redirect(
        `${r2Base}/clothing-designs/${designId}/previews/${type}_${artId}.webp`,
        302,
      );
    }

    if (path === 'clothing-designs') {
      const res = getStaticCatalogPage({
        page: Number(url.searchParams.get('page') || 1),
        limit: Number(url.searchParams.get('limit') || 24),
        theme: url.searchParams.get('theme'),
        q: url.searchParams.get('q'),
        garment: url.searchParams.get('garment'),
        id: url.searchParams.get('id'),
      });
      return edgeJson({ success: true, ...res });
    }

    if (path === 'wall-studio/layouts') {
      return edgeJson({ success: true, layouts: wallLayoutsData });
    }
    if (path === 'wall-studio/prebuilt') {
      return edgeJson({ success: true, prebuiltWalls: wallPrebuiltData });
    }
    if (path === 'wall-studio/themes') {
      return edgeJson({ success: true, themes: wallThemesData });
    }
    if (path === 'wall-studio/posters') {
      return edgeJson({ success: true, posters: wallArtworksData });
    }
  }

  return edgeJson(
    {
      success: false,
      ok: false,
      error:
        'Backend API URL is not configured on frontend proxy. Set API_URL (or PUBLIC_API_URL) in Cloudflare Pages Settings -> Variables and Secrets.',
    },
    503,
  );
};
