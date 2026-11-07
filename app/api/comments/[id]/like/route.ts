import type { NextRequest } from 'next/server'
import { getAnonId, getIp, json } from '@/lib/request'
import { isBlocked, toggleCommentLike } from '@/lib/data'

export async function POST(req: NextRequest, ctx: RouteContext<'/api/comments/[id]/like'>) {
  const anonId = getAnonId(req)
  const id = Number((await ctx.params).id)
  if (!anonId || !Number.isInteger(id)) return json({ error: '잘못된 요청이에요' }, 400)
  if (await isBlocked(getIp(req))) return json({ error: '차단된 접속이에요' }, 403)
  const r = await toggleCommentLike(anonId, id)
  return r ? json(r) : json({ error: '추천할 수 없는 댓글이에요' }, 404)
}
