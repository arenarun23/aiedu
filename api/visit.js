// GET /api/visit — 오늘·전체 방문자 수, POST — 오늘 첫 방문이면 1 더하고 숫자를 돌려준다. 로직은 _lib/visit-core.js
import { handleVisit } from './_lib/visit-core.js';
import { getStore, storeEnvNames } from './_lib/store.js';
import { respond } from './_lib/util.js';

export default async function handler(req, res) {
  try {
    const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const url = new URL(req.url, 'http://local');
    const r = await handleVisit({ method: req.method, headers: req.headers, query: Object.fromEntries(url.searchParams), envNames: storeEnvNames(), ip, env: process.env, store: getStore(), now: Date.now() });
    respond(res, r.status, r.body, r.headers);
  } catch {
    respond(res, 204);
  }
}
