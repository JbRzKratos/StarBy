import { proxyR2Prefix, type EdgePagesContext } from '../../src/lib/edge-r2-proxy';

export const onRequest = (context: EdgePagesContext) => proxyR2Prefix(context, 'clothing-designs');
