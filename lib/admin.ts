import { sql } from './db'
import { kstDate } from './kst'

export type AdminDay = {
  date: string
  offset: number // -1 어제, 0 오늘, 1~3 미래
  topic: { question: string; option_a: string; option_b: string; hidden: boolean } | null
  stats: { visitors: number; a: number; b: number; comments: number; likes: number } | null
}

/** 어제 · 오늘 · 내일 · 모레 · 글피 */
export async function getAdminDays(): Promise<AdminDay[]> {
  const dates = [-1, 0, 1, 2, 3].map((o) => ({ date: kstDate(o), offset: o }))
  const rows = await sql<{ date: string; question: string; option_a: string; option_b: string; hidden: boolean; visitors: number; a: number; b: number; comments: number; likes: number }[]>`
    SELECT t.date, t.question, t.option_a, t.option_b, t.hidden,
      (SELECT count(*)::int FROM visits x WHERE x.topic_date = t.date) AS visitors,
      (SELECT count(*)::int FROM votes v WHERE v.topic_date = t.date AND v.choice = 'A') AS a,
      (SELECT count(*)::int FROM votes v WHERE v.topic_date = t.date AND v.choice = 'B') AS b,
      (SELECT count(*)::int FROM comments c WHERE c.topic_date = t.date AND c.status <> 'deleted') AS comments,
      (SELECT count(*)::int FROM topic_likes l WHERE l.topic_date = t.date) AS likes
    FROM topics t WHERE t.date = ANY(${dates.map((d) => d.date)}::date[])`
  return dates.map(({ date, offset }) => {
    const r = rows.find((x) => x.date === date)
    return {
      date,
      offset,
      topic: r ? { question: r.question, option_a: r.option_a, option_b: r.option_b, hidden: r.hidden } : null,
      stats: r && offset <= 0 ? { visitors: r.visitors, a: r.a, b: r.b, comments: r.comments, likes: r.likes } : null,
    }
  })
}

/** 오늘 시간대별(KST 0~23시) 방문·투표 */
export async function getHourly() {
  const today = kstDate()
  const rows = await sql<{ hour: number; visits: number; votes: number }[]>`
    WITH h AS (SELECT generate_series(0, 23) AS hour),
    vi AS (SELECT extract(hour FROM created_at AT TIME ZONE 'Asia/Seoul')::int AS hour, count(*)::int AS n FROM visits WHERE topic_date = ${today} GROUP BY 1),
    vo AS (SELECT extract(hour FROM created_at AT TIME ZONE 'Asia/Seoul')::int AS hour, count(*)::int AS n FROM votes WHERE topic_date = ${today} GROUP BY 1)
    SELECT h.hour, coalesce(vi.n, 0) AS visits, coalesce(vo.n, 0) AS votes
    FROM h LEFT JOIN vi USING (hour) LEFT JOIN vo USING (hour) ORDER BY h.hour`
  return rows
}

export type ReportedComment = {
  id: number
  topic_date: string
  option_a: string
  option_b: string
  nickname: string
  side: 'A' | 'B'
  body: string
  report_count: number
  status: 'visible' | 'hidden' | 'deleted'
  created_at: Date
}

/** 신고된 댓글 (처리 대기: 숨김 상태 먼저) */
export async function getReported() {
  return sql<ReportedComment[]>`
    SELECT c.id::int AS id, c.topic_date, t.option_a, t.option_b, c.nickname, c.side, c.body, c.report_count, c.status, c.created_at
    FROM comments c JOIN topics t ON t.date = c.topic_date
    WHERE c.report_count > 0 AND c.reviewed_at IS NULL AND c.status <> 'deleted'
    ORDER BY (c.status = 'hidden') DESC, c.report_count DESC, c.created_at DESC
    LIMIT 100`
}

export async function getInquiries() {
  return sql<{ id: number; body: string; email: string | null; ip: string | null; created_at: Date; answered_at: Date | null }[]>`
    SELECT id::int AS id, body, email, ip, created_at, answered_at FROM inquiries ORDER BY (answered_at IS NULL) DESC, created_at DESC LIMIT 50`
}

export async function getBlockedIps() {
  return sql<{ ip: string; reason: string | null; created_at: Date }[]>`SELECT ip, reason, created_at FROM blocked_ips ORDER BY created_at DESC`
}

export async function getAdminLogs() {
  return sql<{ id: number; email: string | null; ip: string | null; action: string; target: string | null; created_at: Date }[]>`
    SELECT id::int AS id, email, ip, action, target, created_at FROM admin_logs ORDER BY created_at DESC LIMIT 30`
}

/** email = proxy.ts가 Cloudflare Access JWT 검증 후 넣어준 x-admin-email */
export async function logAdmin(email: string | null, ip: string, action: string, target: string) {
  await sql`INSERT INTO admin_logs (email, ip, action, target) VALUES (${email}, ${ip}, ${action}, ${target})`
}
