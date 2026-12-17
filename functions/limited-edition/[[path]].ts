export async function onRequest(context: {
  request: Request;
  env: { ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> } };
  next: () => Promise<Response>;
}) {
  const res = await context.next();
  if (res.status !== 404 || !context.env.ASSETS) return res;
  const url = new URL(context.request.url);
  return context.env.ASSETS.fetch(new URL('/limited-edition/view/index.html', url.origin));
}
