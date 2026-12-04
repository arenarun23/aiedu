// 허브 첫 화면 아래 "오늘 · 전체 방문자 수" 계산. Vercel·로컬 시험 모두 같은 코드를 쓴다.
//
// 개인정보 최소화: 숫자 두 개(날짜별 방문 수, 전체 방문 수)만 저장한다. 기기 ID·IP·브라우저 정보는 저장하지 않는다.
//   · '하루 한 번'은 기기 쪽 localStorage('aiedu-visit-day')로 거른다(서버는 누가 왔는지 모른다).
//   · 서버는 횟수 제한에만 매일 바뀌는 IP 해시를 쓰고 저장하지 않는다(만료되는 카운터 키에만 쓰임).
//   · 저장소(Upstash Redis)가 연결돼 있지 않거나 VISIT_COUNTER=0 이면 아무것도 하지 않고 204 → 화면에 숫자를 보이지 않는다.
// 이용 기록(LOGGING_ENABLED)과는 별개다: 이용 기록을 꺼 두어도 방문자 수는 동작한다.
import { sha256, kstDay } from './util.js';

const P = 'aiedu:visit:';
const out = (status, body, headers = {}) => ({ status, body, headers });
const DAY_TTL = 400 * 86400;                 // 날짜별 숫자는 400일 뒤 자동 삭제(전체 숫자는 유지)

const sameOrigin = (h) => {
  if (h['sec-fetch-site'] === 'same-origin') return true;
  try { return !!h.origin && new URL(h.origin).host === h.host; } catch { return false; }
};

export async function handleVisit(ctx) {
  const { env, headers, now, store } = ctx;
  // 진단: /api/visit?check=1 → 저장소 연결 여부만 알려 준다(비밀값·숫자 외 정보 없음)
  if (ctx.query && ctx.query.check === '1') return out(200, { ok: true, store: !!store, envNames: ctx.envNames || [], counter: env.VISIT_COUNTER !== '0' }, { 'Cache-Control': 'no-store' });
  if (!store || env.VISIT_COUNTER === '0') return out(204);
  if (ctx.method !== 'GET' && ctx.method !== 'POST') return out(405, 'method', { Allow: 'GET, POST' });
  const day = kstDay(now), dk = `${P}d:${day}`, tk = `${P}total`;
  const noStore = { 'Cache-Control': 'no-store' };
  try {
    if (ctx.method === 'POST' && sameOrigin(headers)) {
      // 횟수 제한: 같은 망(학교 한 반이 같은 IP)에서 하루 400번, 전체 하루 20000번까지만 센다
      const ipk = `${P}rl:${sha256((ctx.ip || '') + '|' + day + '|' + (env.ADMIN_LINK_TOKEN || 'v')).slice(0, 16)}`;
      const [ipn, alln] = await store.exec([['INCR', ipk], ['EXPIRE', ipk, 90000, 'NX'], ['INCR', `${P}cap:${day}`], ['EXPIRE', `${P}cap:${day}`, 90000, 'NX']]).then((r) => [r[0], r[2]]);
      if (ipn <= 400 && alln <= 20000) {
        const r = await store.exec([['INCR', dk], ['EXPIRE', dk, DAY_TTL], ['INCR', tk]]);
        return out(200, { ok: true, today: Number(r[0]), total: Number(r[2]), counted: true }, noStore);
      }
    }
    const r = await store.exec([['GET', dk], ['GET', tk]]);
    return out(200, { ok: true, today: Number(r[0]) || 0, total: Number(r[1]) || 0, counted: false }, noStore);
  } catch {
    return out(204);                           // 저장소 오류는 화면에 숫자를 숨기는 것으로 끝낸다
  }
}
