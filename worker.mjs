import { handleApi } from './api.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') ??
      (request.method === 'GET' && url.pathname === '/api/status' ? url.origin : null);
    if (!env.CIDA_SITE_ORIGIN || origin !== env.CIDA_SITE_ORIGIN) {
      return new Response('站点来源未获允许。', { status: 403 });
    }
    if (!['/api/status', '/api/intent', '/api/game'].includes(url.pathname)) {
      return new Response(null, { status: 404 });
    }
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const apiKey = env.CIDA_CLOUD_PROVIDER === 'cloudflare' ? undefined : env.SILICONFLOW_API_KEY;
    const result = await handleApi(request, {
      provider: 'cloud',
      apiKey, workersAi: apiKey ? undefined : env.AI,
      allowRequest: async () => {
        const key = request.headers.get('CF-Connecting-IP') || 'shared';
        return (await env.DEMO_LIMIT.limit({ key })).success;
      }
    });
    const headers = new Headers(result.headers);
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
    return new Response(result.body, { status: result.status, headers });
  }
};
