export async function onRequest(context: {
  request: Request;
  env: { ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> } };
  next: () => Promise<Response>;
}) {
  if (context.env.ASSETS) {
    const url = new URL(context.request.url);
    if (/\/invoice\/?$/.test(url.pathname)) {
      return context.env.ASSETS.fetch(new URL('/account/orders/invoice/index.html', url.origin));
    }
    if (/\/track\/?$/.test(url.pathname)) {
      return context.env.ASSETS.fetch(new URL('/account/orders/track/index.html', url.origin));
    }
  }
  return context.next();
}
