import type { EdgePagesContext } from '../../src/lib/edge-r2-proxy';

export const onRequest = async (context: EdgePagesContext): Promise<Response> => {
  if (!context.env.ASSETS) {
    return new Response('Assets binding unavailable', { status: 500 });
  }
  const direct = await context.env.ASSETS.fetch(context.request);
  if (direct.status !== 404) {
    return direct;
  }
  const url = new URL(context.request.url);
  url.pathname = '/admin/index.html';
  return context.env.ASSETS.fetch(new Request(url.toString(), context.request));
};
