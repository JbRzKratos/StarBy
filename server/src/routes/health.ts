import { Hono } from 'hono';
import { getCashfreeCredentials } from '../services/cashfree';

export const healthRouter = new Hono();

healthRouter.get('/', (c) => {
  const cf = getCashfreeCredentials();
  return c.json({
    ok: true,
    service: 'fregoro-studios-api',
    database: 'pglite',
    cashfreeMode: cf.configured ? cf.environment : 'local_sandbox_sim',
    timestamp: new Date().toISOString(),
  });
});
