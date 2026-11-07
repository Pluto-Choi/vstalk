import type { NextRequest } from 'next/server'
import { sql } from '@/lib/db'
import { kstDate } from '@/lib/kst'
import { logAdmin } from '@/lib/admin'
import { getIp, json } from '@/lib/request'

/** 주제 등록/수정. 오늘은 비어 있을 때 등록만, 내일~글피는 수정 가능, 지난 날짜는 불가 */
export async function POST(req: NextRequest) {
  const { date, q, a, b } = await req.json().catch(() => ({}))
  const question = typeof q === 'string' ? q.trim() : ''
  const optA = typeof a === 'string' ? a.trim() : ''
  const optB = typeof b === 'string' ? b.trim() : ''
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !question || question.length > 40 || !optA || !optB || optA.length > 30 || optB.length > 30)
    return json({ error: '날짜, 주제(40자 이하), 선택지 A/B(30자 이하)를 확인해주세요' }, 400)
  const today = kstDate()
  if (date < today || date > kstDate(3)) return json({ error: '오늘~글피만 편집할 수 있어요' }, 400)
  const r =
    date === today
      ? await sql`INSERT INTO topics (date, question, option_a, option_b) VALUES (${date}, ${question}, ${optA}, ${optB}) ON CONFLICT DO NOTHING RETURNING 1`
      : await sql`INSERT INTO topics (date, question, option_a, option_b) VALUES (${date}, ${question}, ${optA}, ${optB})
          ON CONFLICT (date) DO UPDATE SET question = EXCLUDED.question, option_a = EXCLUDED.option_a, option_b = EXCLUDED.option_b RETURNING 1`
  if (!r.length) return json({ error: '오늘 주제는 이미 공개 중이라 바꿀 수 없어요' }, 409)
  await logAdmin(req.headers.get('x-admin-email'), getIp(req), 'topic.save', `${date} ${question} — ${optA} vs ${optB}`)
  return json({ ok: true })
}
