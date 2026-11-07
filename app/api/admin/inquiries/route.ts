import type { NextRequest } from 'next/server'
import { sql } from '@/lib/db'
import { logAdmin } from '@/lib/admin'
import { getIp, json } from '@/lib/request'

/** 문의 답변 완료 표시 → 30일 뒤 db/retention.sql이 파기 */
export async function POST(req: NextRequest) {
  const { id } = await req.json().catch(() => ({}))
  if (!Number.isInteger(id)) return json({ error: '잘못된 요청이에요' }, 400)
  const r = await sql`UPDATE inquiries SET answered_at = now() WHERE id = ${id} AND answered_at IS NULL RETURNING 1`
  if (!r.length) return json({ error: '이미 처리된 문의예요' }, 409)
  await logAdmin(req.headers.get('x-admin-email'), getIp(req), 'inquiry.answered', `#${id}`)
  return json({ ok: true })
}
