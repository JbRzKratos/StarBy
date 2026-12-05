import type { EdgePagesContext } from '../../../src/lib/edge-r2-proxy';

export const onRequestGet = async (_context: EdgePagesContext): Promise<Response> => {
  return new Response(JSON.stringify({ ok: true, templates: [] }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
};
