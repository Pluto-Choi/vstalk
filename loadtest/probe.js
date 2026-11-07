// 병목 분리용: 한 경로만 쉬지 않고 두드려 처리량(rps) 측정
import http from 'k6/http'
const BASE = __ENV.BASE || 'http://localhost:3100'
export const options = { vus: Number(__ENV.VUS || 100), duration: __ENV.DUR || '20s', summaryTrendStats: ['avg', 'p(95)', 'max'] }
export default function () {
  if (__ENV.FRESH) http.cookieJar().clear(BASE)
  http.request(__ENV.METHOD || 'GET', `${BASE}${__ENV.URLPATH || '/'}`, __ENV.BODY || null)
}
export function handleSummary(d) {
  const v = d.metrics.http_req_duration.values
  return { stdout: `${(__ENV.METHOD || 'GET').padEnd(4)} ${(__ENV.URLPATH || '/').padEnd(16)} fresh=${!!__ENV.FRESH} rps ${d.metrics.http_reqs.values.rate.toFixed(0)}  avg ${v.avg.toFixed(0)}ms  p95 ${v['p(95)'].toFixed(0)}ms  fail ${(d.metrics.http_req_failed.values.rate * 100).toFixed(1)}%\n` }
}
