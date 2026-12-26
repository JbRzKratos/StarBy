export interface EdgePagesContext {
  request: Request;
  env: {
    ASSETS?: { fetch: (input: RequestInfo | Request) => Promise<Response> };
    PUBLIC_R2_PUBLIC_URL?: string;
    API_URL?: string;
    BACKEND_URL?: string;
    PUBLIC_API_URL?: string;
  };
  params: Record<string, string | string[] | undefined>;
  waitUntil?: (promise: Promise<unknown>) => void;
}

export const DEFAULT_R2_PUBLIC_URL = 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

export function edgeJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

const HOP_BY_HOP_REQUEST_HEADERS = [
  'host',
  'connection',
  'content-length',
  'cf-connecting-ip',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
];

export async function proxyApiToBackend(context: EdgePagesContext): Promise<Response | null> {
  const rawBackend =
    context.env.API_URL || context.env.BACKEND_URL || context.env.PUBLIC_API_URL;
  const backendBase = rawBackend?.trim().replace(/\/+$/, '');
  if (!backendBase) return null;

  const incomingUrl = new URL(context.request.url);
  const targetUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, backendBase);

  try {
    const headers = new Headers(context.request.headers);
    for (const h of HOP_BY_HOP_REQUEST_HEADERS) {
      headers.delete(h);
    }
    headers.set('x-forwarded-origin', incomingUrl.origin);

    const init: RequestInit = {
      method: context.request.method,
      headers,
      redirect: 'manual',
    };
    if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
      const contentType = (context.request.headers.get('content-type') || '').toLowerCase();
      init.body = contentType.includes('multipart/form-data')
        ? context.request.body
        : await context.request.arrayBuffer();
    }

    return await fetch(targetUrl.toString(), init);
  } catch (err) {
    return edgeJson(
      {
        ok: false,
        success: false,
        error: `Backend proxy unreachable: ${err instanceof Error ? err.message : 'unknown error'}`,
      },
      502,
    );
  }
}

const EDGE_ASSET_CACHE_CONTROL = 'public, max-age=604800, stale-while-revalidate=2592000';

export async function proxyR2Prefix(
  context: EdgePagesContext,
  prefix: string,
): Promise<Response> {
  const incomingUrl = new URL(context.request.url);
  const isGet = context.request.method === 'GET';
  const edgeCache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const cacheKey = isGet ? new Request(incomingUrl.toString(), { method: 'GET' }) : null;

  if (edgeCache && cacheKey) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Ignore Edge Cache lookup errors and continue to origin
    }
  }

  const writeEdgeCache = (res: Response) => {
    if (!edgeCache || !cacheKey || res.status !== 200) return;
    try {
      const putPromise = edgeCache.put(cacheKey, res.clone());
      if (context.waitUntil) context.waitUntil(putPromise);
    } catch {
      // Ignore non-fatal cache store errors
    }
  };

  if (context.env.ASSETS) {
    try {
      const assetUrl = new URL(incomingUrl.pathname, incomingUrl.origin);
      const assetReq = new Request(assetUrl.toString(), {
        method: context.request.method === 'HEAD' ? 'HEAD' : 'GET',
      });
      const assetRes = await context.env.ASSETS.fetch(assetReq);
      if (assetRes.ok) {
        const headers = new Headers(assetRes.headers);
        headers.set('Access-Control-Allow-Origin', '*');
        headers.set('Cache-Control', EDGE_ASSET_CACHE_CONTROL);
        const finalRes = new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        });
        writeEdgeCache(finalRes);
        return finalRes;
      }
    } catch {
      // Fallback to R2 below
    }
  }

  const r2Base = (context.env.PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');
  const cleanPrefix = prefix.replace(/^\/+|\/+$/g, '');
  const pathPart = incomingUrl.pathname.replace(/^\/+/, '');
  const finalPath = pathPart.startsWith(cleanPrefix) ? pathPart : `${cleanPrefix}/${pathPart}`;
  const r2Url = `${r2Base}/${finalPath}${incomingUrl.search}`;

  const upstream = await fetch(r2Url, {
    method: context.request.method,
    headers: { Accept: context.request.headers.get('Accept') || '*/*' },
  });

  if (!upstream.ok) {
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  }

  const headers = new Headers(upstream.headers);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Cache-Control', EDGE_ASSET_CACHE_CONTROL);
  const finalRes = new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
  writeEdgeCache(finalRes);
  return finalRes;
}
