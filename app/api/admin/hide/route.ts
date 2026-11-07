import type { NextRequest } from 'next/server'
import { sql } from '@/lib/db'
import { kstDate } from '@/lib/kst'
import { logAdmin } from '@/lib/admin'
import { getIp, json } from '@/lib/request'

/** 오늘 VS 긴급 숨김 on/off */
export async function POST(req: NextRequest) {
  const { hidden } = await req.json().catch(() => ({}))
  if (typeof hidden !== 'boolean') return json({ error: '잘못된 요청이에요' }, 400)
  const r = await sql`UPDATE topics SET hidden = ${hidden} WHERE date = ${kstDate()} RETURNING 1`
  if (!r.length) return json({ error: '오늘 등록된 주제가 없어요' }, 404)
  await logAdmin(req.headers.get('x-admin-email'), getIp(req), hidden ? 'topic.hide' : 'topic.unhide', kstDate())
  return json({ ok: true })
}
