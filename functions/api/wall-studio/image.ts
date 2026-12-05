import {
  DEFAULT_R2_PUBLIC_URL,
  proxyApiToBackend,
  type EdgePagesContext,
} from '../../../src/lib/edge-r2-proxy';

export const onRequest = async (context: EdgePagesContext): Promise<Response> => {
  const proxied = await proxyApiToBackend(context);
  if (proxied) return proxied;

  const url = new URL(context.request.url);
  const src = url.searchParams.get('src') || '';
  const r2Base = (context.env.PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');

  let parsed: URL;
  try {
    parsed = new URL(src);
  } catch {
    return new Response('Invalid src parameter', { status: 400 });
  }

  const allowedOrigin = new URL(r2Base).origin;
  if (parsed.origin !== allowedOrigin && parsed.origin !== url.origin) {
    return new Response('Forbidden origin', { status: 403 });
  }

  const upstreamRes = await fetch(parsed.toString());
  if (!upstreamRes.ok) {
    return new Response(upstreamRes.statusText || 'Upstream error', { status: upstreamRes.status });
  }

  const headers = new Headers(upstreamRes.headers);
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers,
  });
};
