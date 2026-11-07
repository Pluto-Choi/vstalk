import type { NextRequest } from 'next/server'
import { getAnonId, getIp, json } from '@/lib/request'
import { isBlocked, reportComment } from '@/lib/data'

export async function POST(req: NextRequest, ctx: RouteContext<'/api/comments/[id]/report'>) {
  const anonId = getAnonId(req)
  const ip = getIp(req)
  const id = Number((await ctx.params).id)
  if (!anonId || !Number.isInteger(id)) return json({ error: '잘못된 요청이에요' }, 400)
  if (await isBlocked(ip)) return json({ error: '차단된 접속이에요' }, 403)
  const r = await reportComment(anonId, id, ip)
  return 'error' in r ? json(r, 400) : json(r)
}
