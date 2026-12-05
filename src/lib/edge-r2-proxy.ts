export const DEFAULT_R2_PUBLIC_URL = 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

export interface EdgePagesContext {
  request: Request;
  env: {
    ASSETS?: { fetch: (input: RequestInfo | Request) => Promise<Response> };
    PUBLIC_R2_PUBLIC_URL?: string;
    API_URL?: string;
    BACKEND_URL?: string;
    PUBLIC_API_URL?: string;
    SUPABASE_URL?: string;
    PUBLIC_SUPABASE_URL?: string;
    NEXT_PUBLIC_SUPABASE_URL?: string;
    SUPABASE_ANON_KEY?: string;
    PUBLIC_SUPABASE_ANON_KEY?: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
    SUPERADMIN_EMAILS?: string;
    DATABASE_URL?: string;
    DIRECT_URL?: string;
  };
  params: Record<string, string | string[] | undefined>;
}

const API_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cart-session',
};

export function edgeJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...API_CORS_HEADERS,
    },
  });
}

export async function proxyApiToBackend(context: EdgePagesContext): Promise<Response | null> {
  const rawBase =
    context.env.API_URL || context.env.BACKEND_URL || context.env.PUBLIC_API_URL || '';
  const backendBase = rawBase.replace(/\/+$/, '');
  if (!backendBase) return null;

  const reqUrl = new URL(context.request.url);
  let targetUrl: URL;
  try {
    targetUrl = new URL(`${reqUrl.pathname}${reqUrl.search}`, backendBase);
  } catch {
    return null;
  }

  // Prevent recursive self-calls if PUBLIC_API_URL points at the Pages origin itself
  if (targetUrl.origin === reqUrl.origin) return null;

  const headers = new Headers(context.request.headers);
  headers.set('x-forwarded-host', reqUrl.host);
  headers.set('x-forwarded-proto', reqUrl.protocol.replace(':', ''));
  headers.delete('host');

  const method = context.request.method.toUpperCase();
  const init: RequestInit = {
    method,
    headers,
    redirect: 'manual',
  };
  if (method !== 'GET' && method !== 'HEAD' && context.request.body) {
    init.body = context.request.body;
  }

  try {
    const upstreamRes = await fetch(targetUrl.toString(), init);
    const resHeaders = new Headers(upstreamRes.headers);
    for (const [k, v] of Object.entries(API_CORS_HEADERS)) {
      if (!resHeaders.has(k)) resHeaders.set(k, v);
    }
    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: resHeaders,
    });
  } catch {
    return null;
  }
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, Content-Type, If-None-Match, If-Modified-Since',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag',
};

function withCorsAndCache(res: Response, cacheControl?: string): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  if (cacheControl && (res.status === 200 || res.status === 206)) {
    headers.set('Cache-Control', cacheControl);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

/**
 * Serves static assets from Cloudflare Pages ASSETS if committed, or falls back
 * transparently to the public R2 bucket on the same origin with CORS headers.
 */
export async function proxyR2Prefix(context: EdgePagesContext, prefix: string): Promise<Response> {
  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Prefer committed static assets in dist/ (e.g. tracked files under /images/*)
  if (context.env.ASSETS) {
    try {
      const staticRes = await context.env.ASSETS.fetch(context.request);
      if (staticRes.status !== 404) {
        return withCorsAndCache(staticRes);
      }
    } catch {
      // Fall through to R2 lookup
    }
  }

  const rawParam = context.params.path;
  const segments = Array.isArray(rawParam) ? rawParam : rawParam ? [rawParam] : [];
  if (segments.length === 0) {
    return new Response('Not found', { status: 404, headers: CORS_HEADERS });
  }

  const encodedPath = segments.map((s) => encodeURIComponent(decodeURIComponent(s))).join('/');
  const r2Base = (context.env.PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');
  const upstreamUrl = `${r2Base}/${prefix}/${encodedPath}`;

  const upstreamHeaders = new Headers();
  const range = context.request.headers.get('Range');
  if (range) upstreamHeaders.set('Range', range);
  const ifNoneMatch = context.request.headers.get('If-None-Match');
  if (ifNoneMatch) upstreamHeaders.set('If-None-Match', ifNoneMatch);
  const ifMod = context.request.headers.get('If-Modified-Since');
  if (ifMod) upstreamHeaders.set('If-Modified-Since', ifMod);

  const upstreamRes = await fetch(upstreamUrl, {
    method: context.request.method === 'HEAD' ? 'HEAD' : 'GET',
    headers: upstreamHeaders,
  });

  if (!upstreamRes.ok && upstreamRes.status !== 206 && upstreamRes.status !== 304) {
    return new Response(upstreamRes.statusText || 'Not found', {
      status: upstreamRes.status,
      headers: CORS_HEADERS,
    });
  }

  return withCorsAndCache(upstreamRes, 'public, max-age=31536000, immutable');
}
