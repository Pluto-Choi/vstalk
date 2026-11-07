'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

function useAdminPost() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  async function post(url: string, body: unknown) {
    setBusy(true)
    const res = await fetch(url, { method: 'POST', body: JSON.stringify(body) })
    const data = await res.json()
    setBusy(false)
    if (!res.ok) {
      alert(data.error)
      return false
    }
    router.refresh()
    return true
  }
  return { post, busy }
}

export function TopicForm({ date, q, a, b }: { date: string; q: string; a: string; b: string }) {
  const { post, busy } = useAdminPost()
  const [question, setQ] = useState(q)
  const [optA, setA] = useState(a)
  const [optB, setB] = useState(b)
  const changed = question !== q || optA !== a || optB !== b
  return (
    <form
      className="flex max-w-md flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        post('/api/admin/topics', { date, q: question, a: optA, b: optB })
      }}
    >
      <input value={question} onChange={(e) => setQ(e.target.value)} maxLength={40} placeholder="주제 (예: 둘이 싸우면 누가 이길까?)" className="w-full rounded-lg border border-black/15 px-2 py-1" />
      <input value={optA} onChange={(e) => setA(e.target.value)} maxLength={30} placeholder="선택지 A" className="w-32 rounded-lg border border-black/15 px-2 py-1" />
      <span className="text-black/30">vs</span>
      <input value={optB} onChange={(e) => setB(e.target.value)} maxLength={30} placeholder="선택지 B" className="w-32 rounded-lg border border-black/15 px-2 py-1" />
      <button disabled={busy || !changed || !question.trim() || !optA.trim() || !optB.trim()} className="rounded-lg bg-black px-3 py-1 text-white disabled:opacity-20">
        {a ? '수정' : '등록'}
      </button>
    </form>
  )
}

export function HideToggle({ hidden }: { hidden: boolean }) {
  const { post, busy } = useAdminPost()
  return (
    <button
      disabled={busy}
      onClick={() => {
        if (confirm(hidden ? '오늘 VS를 다시 공개할까요?' : '오늘 VS를 긴급 숨김할까요? 메인이 휴무 화면으로 바뀝니다.')) post('/api/admin/hide', { hidden: !hidden })
      }}
      className={`rounded-xl px-4 py-2 text-sm font-semibold ${hidden ? 'bg-black text-white' : 'border-2 border-side-a text-side-a hover:bg-side-a hover:text-white'}`}
    >
      {hidden ? '⏯ 오늘 VS 다시 공개' : '🚨 오늘 VS 긴급 숨김'}
    </button>
  )
}

export function CommentActions({ id }: { id: number }) {
  const { post, busy } = useAdminPost()
  return (
    <div className="flex shrink-0 gap-2">
      <button disabled={busy} onClick={() => post(`/api/admin/comments/${id}`, { action: 'restore' })} className="rounded-lg border border-black/15 px-3 py-1 hover:bg-black/5">
        복구
      </button>
      <button
        disabled={busy}
        onClick={() => confirm('삭제할까요? (원문은 DB에 보존)') && post(`/api/admin/comments/${id}`, { action: 'delete' })}
        className="rounded-lg bg-side-a px-3 py-1 text-white"
      >
        삭제
      </button>
    </div>
  )
}

export function IpBlockForm() {
  const { post, busy } = useAdminPost()
  const [ip, setIp] = useState('')
  const [reason, setReason] = useState('')
  return (
    <form
      className="flex gap-2 text-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        if (await post('/api/admin/ips', { ip, reason, action: 'block' })) {
          setIp('')
          setReason('')
        }
      }}
    >
      <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="IP" className="w-36 min-w-0 rounded-lg border border-black/15 px-2 py-1 font-mono" />
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="사유 (선택)" className="min-w-0 flex-1 rounded-lg border border-black/15 px-2 py-1" />
      <button disabled={busy || !ip.trim()} className="shrink-0 rounded-lg bg-black px-3 py-1 whitespace-nowrap text-white disabled:opacity-20">
        차단
      </button>
    </form>
  )
}

export function UnblockButton({ ip }: { ip: string }) {
  const { post, busy } = useAdminPost()
  return (
    <button disabled={busy} onClick={() => post('/api/admin/ips', { ip, action: 'unblock' })} className="text-black/40 hover:text-black">
      해제
    </button>
  )
}

export function AnsweredButton({ id }: { id: number }) {
  const { post, busy } = useAdminPost()
  return (
    <button disabled={busy} onClick={() => post('/api/admin/inquiries', { id })} className="rounded-lg border border-black/15 px-2 py-0.5 text-xs hover:bg-black/5">
      처리 완료
    </button>
  )
}
