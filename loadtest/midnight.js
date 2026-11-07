// 자정 공개 시나리오: 새 사용자가 몰려와서 투표 → 댓글 열람 → 일부는 댓글/추천
// 실행: k6 run -e BASE=http://localhost:3100 -e PEAK=600 loadtest/midnight.js
import http from 'k6/http'
import { check, sleep } from 'k6'

const BASE = __ENV.BASE || 'http://localhost:3100'
const PEAK = Number(__ENV.PEAK || 300)

export const options = {
  scenarios: {
    midnight: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: Math.round(PEAK / 3) },
        { duration: '20s', target: Math.round((PEAK * 2) / 3) },
        { duration: '20s', target: PEAK },
        { duration: '40s', target: PEAK },
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:main}': ['p(95)<800'],
    'http_req_duration{name:vote}': ['p(95)<500'],
    // 아래는 엔드포인트별 수치를 요약에 남기기 위한 등록용
    'http_req_duration{name:comments}': ['p(95)<60000'],
    'http_req_duration{name:today}': ['p(95)<60000'],
    'http_req_duration{name:comment_post}': ['p(95)<60000'],
    'http_req_duration{name:like}': ['p(95)<60000'],
    'http_req_duration{name:comment_like}': ['p(95)<60000'],
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max'],
}

const COMMENTS = ['나는 무조건 이쪽', '반대쪽 사람들 이해 안 됨', '생각보다 팽팽하네', '이건 고민할 필요도 없지', 'ㅋㅋㅋㅋ 둘 다 좋은데']

export default function () {
  // 매 반복 = 새 사용자 (쿠키 초기화 → 새 익명 ID)
  http.cookieJar().clear(BASE)
  const main = http.get(`${BASE}/`, { tags: { name: 'main' } })
  check(main, { 'main 200': (r) => r.status === 200 })
  // v2-a부터 브라우저가 페이지를 받은 뒤 상태를 API로 가져옴 (v1엔 없는 경로 → 404여도 무시)
  if (__ENV.V2) check(http.get(`${BASE}/api/today`, { tags: { name: 'today' } }), { 'today 200': (r) => r.status === 200 })
  sleep(1 + Math.random() * 2)

  const vote = http.post(`${BASE}/api/vote`, JSON.stringify({ choice: Math.random() < 0.5 ? 'A' : 'B' }), { tags: { name: 'vote' } })
  check(vote, { 'vote 200': (r) => r.status === 200 })

  const list = http.get(`${BASE}/api/comments?sort=likes`, { tags: { name: 'comments' } })
  check(list, { 'comments 200': (r) => r.status === 200 })
  sleep(1 + Math.random() * 3)

  if (Math.random() < 0.2) {
    const body = COMMENTS[Math.floor(Math.random() * COMMENTS.length)]
    check(http.post(`${BASE}/api/comments`, JSON.stringify({ body }), { tags: { name: 'comment_post' } }), { 'comment 200': (r) => r.status === 200 })
  }
  if (Math.random() < 0.3) {
    check(http.post(`${BASE}/api/like`, null, { tags: { name: 'like' } }), { 'like 200': (r) => r.status === 200 })
  }
  const items = list.status === 200 ? list.json('items') : []
  if (items && items.length && Math.random() < 0.3) {
    const id = items[Math.floor(Math.random() * items.length)].id
    http.post(`${BASE}/api/comments/${id}/like`, null, { tags: { name: 'comment_like' } })
  }
  sleep(1)
}

export function handleSummary(data) {
  const out = `loadtest/result-${__ENV.LABEL || 'run'}.json`
  return { [out]: JSON.stringify(data, null, 2), stdout: textSummary(data) }
}

// 엔드포인트별 핵심 수치만 간단히 출력
function textSummary(data) {
  const m = data.metrics
  const lines = [`\n=== ${__ENV.LABEL || 'run'} (PEAK ${PEAK} VUs) ===`]
  lines.push(`requests: ${m.http_reqs.values.count}  rps: ${m.http_reqs.values.rate.toFixed(1)}  failed: ${(m.http_req_failed.values.rate * 100).toFixed(2)}%`)
  for (const name of ['main', 'today', 'vote', 'comments', 'comment_post', 'like', 'comment_like']) {
    const t = m[`http_req_duration{name:${name}}`]
    const v = t ? t.values : null
    if (v) lines.push(`${name.padEnd(13)} avg ${v.avg.toFixed(0)}ms  p95 ${v['p(95)'].toFixed(0)}ms  p99 ${v['p(99)'].toFixed(0)}ms  max ${v.max.toFixed(0)}ms`)
  }
  return lines.join('\n') + '\n'
}
