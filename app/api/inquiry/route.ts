import type { NextRequest } from 'next/server'
import { getIp, json } from '@/lib/request'
import { addInquiry, isBlocked } from '@/lib/data'

export async function POST(req: NextRequest) {
  const ip = getIp(req)
  if (await isBlocked(ip)) return json({ error: '차단된 접속이에요' }, 403)
  const { body } = await req.json().catch(() => ({}))
  const text = typeof body === 'string' ? body.trim() : ''
  if (!text || text.length > 1000) return json({ error: '건의 내용은 1~1000자로 써주세요' }, 400)
  const r = await addInquiry(text, ip)
  return 'error' in r ? json(r, 429) : json(r)
}
