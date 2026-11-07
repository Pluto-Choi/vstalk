import type { NextRequest } from 'next/server'
import { getIp, json } from '@/lib/request'
import { addInquiry, isBlocked } from '@/lib/data'

export async function POST(req: NextRequest) {
  const ip = getIp(req)
  if (await isBlocked(ip)) return json({ error: '차단된 접속이에요' }, 403)
  const { body } = await req.json().catch(() => ({}))
  const text = typeof body === 'string' ? body.trim() : ''
  if (!text || text.length > 1000) return json({ error: '건의 내용은 1~1000자로 써주세요' }, 400)
  // 건의하기는 답장용 이메일을 받지 않는다(11-08). inquiries.email 칸은 예전 데이터 호환용으로만 남김
  const r = await addInquiry(text, null, ip)
  return 'error' in r ? json(r, 429) : json(r)
}
