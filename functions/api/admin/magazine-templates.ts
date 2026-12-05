import { edgeJson, proxyApiToBackend, type EdgePagesContext } from '../../../src/lib/edge-r2-proxy';

export const onRequest = async (context: EdgePagesContext): Promise<Response> => {
  const proxied = await proxyApiToBackend(context);
  if (proxied) return proxied;

  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    return edgeJson(
      { ok: false, success: false, error: 'Backend API unavailable in standalone static mode. Configure API_URL.' },
      503,
    );
  }

  return edgeJson({ ok: true, templates: [] }, 200);
};
