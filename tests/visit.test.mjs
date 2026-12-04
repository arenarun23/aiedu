// 방문자 수 API 자동 시험:  node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleVisit } from '../api/_lib/visit-core.js';
import { createMemoryStore } from '../api/_lib/store.js';

const HOST = 'aiedu.test';
const T0 = Date.UTC(2026, 11, 3, 14, 30);          // 한국 시각 12월 3일 23:30
const mk = () => { const clock = { t: T0 }; return { clock, store: createMemoryStore(() => clock.t) }; };
const req = (method, o = {}) => ({ method, headers: { host: HOST, origin: 'https://' + HOST, ...o.headers }, ip: o.ip || '203.0.113.9', env: o.env || {}, store: o.store, now: o.now });

test('저장소가 없으면 204(화면에 숫자를 숨김)', async () => {
  assert.equal((await handleVisit(req('POST', { store: null, now: T0 }))).status, 204);
});
test('VISIT_COUNTER=0 이면 동작하지 않는다', async () => {
  const { store } = mk();
  assert.equal((await handleVisit(req('POST', { store, now: T0, env: { VISIT_COUNTER: '0' } }))).status, 204);
  assert.equal(store.data.size, 0);
});
test('POST 는 오늘·전체에 1씩 더하고, GET 은 읽기만 한다', async () => {
  const { store } = mk();
  let r = await handleVisit(req('POST', { store, now: T0 }));
  assert.deepEqual([r.body.today, r.body.total, r.body.counted], [1, 1, true]);
  r = await handleVisit(req('POST', { store, now: T0, ip: '198.51.100.1' }));
  assert.deepEqual([r.body.today, r.body.total], [2, 2]);
  r = await handleVisit(req('GET', { store, now: T0 }));
  assert.deepEqual([r.body.today, r.body.total, r.body.counted], [2, 2, false]);
  assert.equal(r.headers['Cache-Control'], 'no-store');
});
test('한국 시각 자정이 지나면 오늘은 0부터, 전체는 이어진다', async () => {
  const { store } = mk();
  await handleVisit(req('POST', { store, now: T0 }));
  const next = T0 + 31 * 60000;                     // 12월 4일 00:01(KST)
  let r = await handleVisit(req('GET', { store, now: next }));
  assert.deepEqual([r.body.today, r.body.total], [0, 1]);
  r = await handleVisit(req('POST', { store, now: next }));
  assert.deepEqual([r.body.today, r.body.total], [1, 2]);
});
test('다른 출처에서 온 POST 는 세지 않는다', async () => {
  const { store } = mk();
  const r = await handleVisit(req('POST', { store, now: T0, headers: { origin: 'https://evil.example' } }));
  assert.deepEqual([r.body.today, r.body.total, r.body.counted], [0, 0, false]);
});
test('같은 망에서 하루 400번을 넘으면 더 세지 않는다', async () => {
  const { store } = mk();
  let r; for (let i = 0; i < 405; i++) r = await handleVisit(req('POST', { store, now: T0 }));
  assert.equal(r.body.total, 400); assert.equal(r.body.counted, false);
});
test('저장하는 키는 숫자와 만료되는 횟수 제한 키뿐(기기·IP 원문 없음)', async () => {
  const { store } = mk();
  await handleVisit(req('POST', { store, now: T0, ip: '203.0.113.9' }));
  const keys = [...store.data.keys()];
  assert.ok(keys.every((k) => k.startsWith('aiedu:visit:')));
  assert.ok(!JSON.stringify([...store.data.entries()]).includes('203.0.113'));
});
test('접두어가 붙은 환경변수 이름(예: STORAGE_KV_REST_API_URL)으로도 저장소를 찾는다', async () => {
  const { restConfig, storeEnvNames } = await import('../api/_lib/store.js');
  const env = { STORAGE_KV_REST_API_URL: 'https://x.upstash.io/', STORAGE_KV_REST_API_TOKEN: 'tok', STORAGE_KV_REST_API_READ_ONLY_TOKEN: 'ro' };
  assert.deepEqual(restConfig(env), { url: 'https://x.upstash.io', token: 'tok' });
  assert.deepEqual(storeEnvNames(env), ['STORAGE_KV_REST_API_TOKEN', 'STORAGE_KV_REST_API_URL']);
  assert.equal(restConfig({}), null);
});
test('check=1 은 연결 여부와 변수 이름만 알려 준다', async () => {
  const r = await handleVisit({ method: 'GET', headers: {}, query: { check: '1' }, envNames: ['KV_REST_API_URL'], env: {}, store: null, now: T0 });
  assert.deepEqual(r.body, { ok: true, store: false, envNames: ['KV_REST_API_URL'], counter: true });
});
