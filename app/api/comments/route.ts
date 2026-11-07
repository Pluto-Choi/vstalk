import type { NextRequest } from 'next/server'
import { getAnonId, getIp, json } from '@/lib/request'
import { addComment, isBlocked, listComments, type CommentSort } from '@/lib/data'

const SORTS: CommentSort[] = ['likes', 'new', 'old']

export async function GET(req: NextRequest) {
  const anonId = getAnonId(req)
  if (!anonId) return json({ error: '잘못된 요청이에요' }, 400)
  const sp = req.nextUrl.searchParams
  const sort = SORTS.includes(sp.get('sort') as CommentSort) ? (sp.get('sort') as CommentSort) : 'likes'
  const offset = Math.max(0, Number(sp.get('offset')) || 0)
  const r = await listComments(anonId, sort, offset)
  if (!r) return json({ error: '투표 후에 댓글을 볼 수 있어요' }, 403)
  return json(r)
}

export async function POST(req: NextRequest) {
  const anonId = getAnonId(req)
  const ip = getIp(req)
  if (!anonId) return json({ error: '잘못된 요청이에요' }, 400)
  if (await isBlocked(ip)) return json({ error: '차단된 접속이에요' }, 403)
  const { body } = await req.json().catch(() => ({}))
  const text = typeof body === 'string' ? body.trim() : ''
  if (!text || text.length > 200) return json({ error: '댓글은 1~200자로 써주세요' }, 400)
  const r = await addComment(anonId, text, ip)
  return 'error' in r ? json(r, 400) : json(r)
}
