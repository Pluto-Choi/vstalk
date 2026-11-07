import type { NextRequest } from 'next/server'
import { getAnonId, json } from '@/lib/request'
import { deleteComment } from '@/lib/data'

export async function DELETE(req: NextRequest, ctx: RouteContext<'/api/comments/[id]'>) {
  const anonId = getAnonId(req)
  const id = Number((await ctx.params).id)
  if (!anonId || !Number.isInteger(id)) return json({ error: '잘못된 요청이에요' }, 400)
  return (await deleteComment(anonId, id)) ? json({ ok: true }) : json({ error: '삭제할 수 없는 댓글이에요' }, 403)
}
