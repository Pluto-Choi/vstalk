import type { NextRequest } from 'next/server'
import { getAnonId, getIp, json } from '@/lib/request'
import { isBlocked, toggleTopicLike } from '@/lib/data'

export async function POST(req: NextRequest) {
  const anonId = getAnonId(req)
  if (!anonId) return json({ error: '잘못된 요청이에요' }, 400)
  if (await isBlocked(getIp(req))) return json({ error: '차단된 접속이에요' }, 403)
  const r = await toggleTopicLike(anonId)
  if (!r) return json({ error: '오늘은 VS가 없어요' }, 404)
  return json(r)
}
