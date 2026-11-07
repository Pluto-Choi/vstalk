import type { NextRequest } from 'next/server'
import { getAnonId, getIp, json } from '@/lib/request'
import { isBlocked, vote } from '@/lib/data'

export async function POST(req: NextRequest) {
  const anonId = getAnonId(req)
  const ip = getIp(req)
  if (!anonId) return json({ error: '잘못된 요청이에요' }, 400)
  if (await isBlocked(ip)) return json({ error: '차단된 접속이에요' }, 403)
  const { choice } = await req.json().catch(() => ({}))
  if (choice !== 'A' && choice !== 'B') return json({ error: '잘못된 선택이에요' }, 400)
  const state = await vote(anonId, choice, ip)
  if (!state) return json({ error: '오늘은 VS가 없어요' }, 404)
  return json(state)
}
