'use client'

import { useCallback, useEffect, useState } from 'react'
import type { CommentItem, CommentSort } from '@/lib/data'

const SORTS: { key: CommentSort; label: string }[] = [
  { key: 'likes', label: '추천순' },
  { key: 'new', label: '최신순' },
  { key: 'old', label: '오래된순' },
]

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return '방금'
  if (s < 3600) return `${Math.floor(s / 60)}분 전`
  return `${Math.floor(s / 3600)}시간 전`
}

type Page = { items: CommentItem[]; hasMore: boolean; total: number }

async function fetchPage(sort: CommentSort, offset: number): Promise<Page | null> {
  const res = await fetch(`/api/comments?sort=${sort}&offset=${offset}`)
  return res.ok ? res.json() : null
}

export default function Comments() {
  const [sort, setSort] = useState<CommentSort>('likes')
  const [items, setItems] = useState<CommentItem[]>([])
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)

  const apply = useCallback((data: Page | null, offset: number) => {
    if (!data) return
    setItems((prev) => (offset ? [...prev, ...data.items] : data.items))
    setHasMore(data.hasMore)
    setTotal(data.total)
  }, [])

  const load = (s: CommentSort, offset: number) => fetchPage(s, offset).then((d) => apply(d, offset))

  useEffect(() => {
    let alive = true
    fetchPage(sort, 0).then((d) => alive && apply(d, 0))
    return () => {
      alive = false
    }
  }, [sort, apply])

  async function post() {
    if (!text.trim() || posting) return
    setPosting(true)
    const res = await fetch('/api/comments', { method: 'POST', body: JSON.stringify({ body: text }) })
    const data = await res.json()
    setPosting(false)
    if (!res.ok) return alert(data.error)
    setText('')
    if (sort === 'new') load('new', 0)
    else setSort('new') // 내가 쓴 댓글이 바로 보이도록
  }

  function patch(id: number, p: Partial<CommentItem>) {
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, ...p } : c)))
  }

  async function like(c: CommentItem) {
    if (c.liked) return
    const res = await fetch(`/api/comments/${c.id}/like`, { method: 'POST' })
    const data = await res.json()
    if (!res.ok) return alert(data.error)
    patch(c.id, data)
  }

  async function report(c: CommentItem) {
    if (!confirm('이 댓글을 신고할까요?')) return
    const res = await fetch(`/api/comments/${c.id}/report`, { method: 'POST' })
    const data = await res.json()
    if (!res.ok) return alert(data.error)
    patch(c.id, { reported: true })
  }

  async function remove(c: CommentItem) {
    if (!confirm('댓글을 삭제할까요?')) return
    const res = await fetch(`/api/comments/${c.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) return alert(data.error)
    patch(c.id, { deleted: true, body: null })
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">
          댓글 <span className="text-black/40">{total.toLocaleString()}</span>
        </h2>
        <div className="flex gap-1">
          {SORTS.map((s) => (
            <button
              key={s.key}
              onClick={() => setSort(s.key)}
              className={`rounded-full px-3 py-1 text-sm ${sort === s.key ? 'bg-black font-semibold text-white' : 'text-black/50 hover:bg-black/5'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex gap-3">
        <div className="relative flex-1">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 200))}
            placeholder="내 생각을 남겨보세요"
            rows={2}
            className="w-full resize-none rounded-xl border border-black/15 px-4 py-3 pr-16 outline-none focus:border-black/50"
          />
          <span className="absolute right-3 bottom-3 text-xs text-black/40">{text.length}/200</span>
        </div>
        <button onClick={post} disabled={posting || !text.trim()} className="rounded-xl bg-black px-6 font-semibold text-white disabled:opacity-30">
          등록
        </button>
      </div>

      <ul className="mt-6 divide-y divide-black/5">
        {items.map((c) => (
          <li key={c.id} className="py-4">
            {c.deleted ? (
              <p className="text-sm text-black/35">삭제된 댓글입니다</p>
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`rounded px-1.5 py-0.5 text-xs font-bold text-white ${c.side === 'A' ? 'bg-side-a' : 'bg-side-b'}`}>{c.side}</span>
                  <span className="font-semibold">{c.nickname}</span>
                  {c.mine && <span className="text-xs text-black/40">(나)</span>}
                  <span className="text-black/35">{timeAgo(c.createdAt)}</span>
                </div>
                <p className="mt-2 break-words whitespace-pre-wrap">{c.body}</p>
                <div className="mt-2 flex gap-3 text-sm">
                  <button onClick={() => like(c)} disabled={c.liked} className={c.liked ? 'cursor-default font-semibold text-black' : 'text-black/45 hover:text-black'}>
                    👍 {c.likeCount}
                  </button>
                  {c.mine ? (
                    <button onClick={() => remove(c)} className="text-black/35 hover:text-black">
                      삭제
                    </button>
                  ) : (
                    <button onClick={() => report(c)} disabled={c.reported} className="text-black/35 hover:text-black disabled:hover:text-black/35">
                      {c.reported ? '신고됨' : '신고'}
                    </button>
                  )}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      {!items.length && <p className="py-10 text-center text-sm text-black/40">첫 댓글을 남겨보세요</p>}
      {hasMore && (
        <button onClick={() => load(sort, items.length)} className="mt-2 w-full rounded-xl border border-black/10 py-3 text-sm text-black/60 hover:bg-black/5">
          더 보기
        </button>
      )}
    </div>
  )
}
