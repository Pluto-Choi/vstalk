import type { NextRequest } from 'next/server'
import { sql } from '@/lib/db'
import { logAdmin } from '@/lib/admin'
import { getIp, json } from '@/lib/request'

/** 신고 댓글 처리: restore(복구, 이후 자동 숨김 안 함) / delete(소프트 삭제) */
export async function POST(req: NextRequest, ctx: RouteContext<'/api/admin/comments/[id]'>) {
  const id = Number((await ctx.params).id)
  const { action } = await req.json().catch(() => ({}))
  if (!Number.isInteger(id) || (action !== 'restore' && action !== 'delete')) return json({ error: '잘못된 요청이에요' }, 400)
  const r =
    action === 'restore'
      ? await sql`UPDATE comments SET status = 'visible', reviewed_at = now() WHERE id = ${id} AND status <> 'deleted' RETURNING 1`
      : await sql`UPDATE comments SET status = 'deleted', deleted_at = now(), reviewed_at = now() WHERE id = ${id} AND status <> 'deleted' RETURNING 1`
  if (!r.length) return json({ error: '이미 처리된 댓글이에요' }, 409)
  await logAdmin(req.headers.get('x-admin-email'), getIp(req), `comment.${action}`, `#${id}`)
  return json({ ok: true })
}
