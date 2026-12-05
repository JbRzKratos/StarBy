export async function onRequest(context: {
  request: Request;
  env: { ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> } };
  next: () => Promise<Response>;
}) {
  if (context.env.ASSETS) {
    const url = new URL(context.request.url);
    return context.env.ASSETS.fetch(new URL('/wall-studio/share/index.html', url.origin));
  }
  return context.next();
}
