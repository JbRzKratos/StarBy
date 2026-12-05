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
import { handleEdgeSupabaseAuth, resolveEdgeAdminActor } from '../../src/lib/edge-supabase-auth';
import { handleSupabaseAdminApi } from '../../src/lib/supabase-admin-api';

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

  // Prefer forwarding to live backend API when API_URL / BACKEND_URL / PUBLIC_API_URL is set.
  const proxied = await proxyApiToBackend(context);
  if (proxied) return proxied;

  // Standalone Cloudflare Pages edge fallback for Supabase Auth, Admin Postgres, and read-only storefront endpoints.
  const url = new URL(context.request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = context.request.method.toUpperCase();

  const authResponse = await handleEdgeSupabaseAuth(context, path, method);
  if (authResponse) return authResponse;

  const dbUrl = (context.env.DATABASE_URL || context.env.DIRECT_URL || '').trim();
  const isAdminPath = path.startsWith('admin/');
  const isWallLayoutWrite = path === 'wall-studio/layouts' && method === 'POST';

  if (isAdminPath || isWallLayoutWrite || (path === 'wall-studio/layouts' && method === 'GET' && dbUrl)) {
    if (!dbUrl) {
      return edgeJson(
        {
          ok: false,
          error:
            'Database is not configured for static edge deployment. Set DATABASE_URL in Cloudflare Pages environment variables.',
        },
        503,
      );
    }

    try {
      const actor =
        isAdminPath || isWallLayoutWrite ? await resolveEdgeAdminActor(context) : null;
      const result = await handleSupabaseAdminApi({
        dbUrl,
        path,
        method,
        actor,
        readJson: () => context.request.json().catch(() => null),
      });
      if (result) {
        return edgeJson(result.body, result.status);
      }
    } catch (err) {
      return edgeJson(
        {
          ok: false,
          error: err instanceof Error ? err.message : 'Supabase database query failed',
        },
        502,
      );
    }
  }

  if (method === 'GET' || method === 'HEAD') {
    if (path === 'health') {
      return edgeJson({ ok: true, mode: 'edge-static' });
    }

    if (path === 'products') {
      const category = url.searchParams.get('category')?.toLowerCase().trim();
      const featured = url.searchParams.get('featured');
      const q = url.searchParams.get('q')?.toLowerCase().trim();
      const idsParam = url.searchParams.get('ids')?.trim();
      const limit = Number(url.searchParams.get('limit') || 0);

      let items = productsData as Array<Record<string, unknown>>;
      if (idsParam) {
        const idSet = new Set(
          idsParam
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean),
        );
        items = items.filter((p) => idSet.has(String(p.id || '')));
      }
      if (category && category !== 'all') {
        items = items.filter((p) => String(p.categorySlug || '').toLowerCase() === category);
      }
      if (featured === 'true') {
        items = items.filter((p) => Boolean(p.featured));
      }
      if (q) {
        items = items.filter(
          (p) =>
            String(p.name || '').toLowerCase().includes(q) ||
            String(p.tagline || '').toLowerCase().includes(q) ||
            String(p.categorySlug || '').toLowerCase().includes(q),
        );
      }
      if (limit > 0) {
        items = items.slice(0, limit);
      }
      return edgeJson({ success: true, ok: true, products: items, total: items.length });
    }

    const productMatch = path.match(/^products\/([^/]+)$/);
    if (productMatch) {
      const slug = decodeURIComponent(productMatch[1]);
      const found = (productsData as Array<Record<string, unknown>>).find(
        (p) => String(p.slug || '') === slug || String(p.id || '') === slug,
      );
      if (!found) return edgeJson({ success: false, error: 'Product not found' }, 404);
      return edgeJson({ success: true, product: found });
    }

    const designPreviewMatch = path.match(/^clothing-designs\/(design-\d+)\/preview$/);
    if (designPreviewMatch) {
      const designId = designPreviewMatch[1];
      const artId = url.searchParams.get('artId') || 'art-1';
      const type = url.searchParams.get('type') === 'studio' ? 'studio' : 'thumb';
      const r2Base = (context.env.PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');
      const targetUrl = `${r2Base}/clothing-designs/${designId}/previews/${type}_${artId}.webp`;
      const upstream = await fetch(targetUrl);
      if (!upstream.ok) {
        return new Response('Preview not found', { status: upstream.status });
      }
      const headers = new Headers(upstream.headers);
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(upstream.body, { status: upstream.status, headers });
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
      error: 'Backend API unavailable in standalone static mode. Configure API_URL on Cloudflare Pages.',
    },
    503,
  );
};
