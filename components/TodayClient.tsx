'use client'

import { useEffect, useState } from 'react'
import type { TodayState } from '@/lib/data'
import VoteBox from './VoteBox'
import RestDay from './RestDay'

// 응답이 이보다 늦으면 실패로 보고 재시도한다 (실패 처리가 없으면 로딩 박스에서 영원히 멈춤)
const TIMEOUT_MS = 8000
const RETRY_DELAY_MS = 1500

async function fetchToday() {
  const r = await fetch('/api/today', { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

export default function TodayClient() {
  const [state, setState] = useState<TodayState | 'rest' | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    const apply = (d: { rest?: boolean } & TodayState) => {
      if (cancelled) return
      setState(d.rest ? 'rest' : d)
      if (!d.rest && d.topic.question) document.title = `${d.topic.question} — VS톡`
    }
    // 자동 재시도 1번, 그래도 실패하면 다시 시도 버튼
    fetchToday()
      .catch(() => new Promise((r) => setTimeout(r, RETRY_DELAY_MS)).then(fetchToday))
      .then(apply)
      .catch(() => !cancelled && setState('error'))
    return () => {
      cancelled = true
    }
  }, [attempt])

  if (state === 'error')
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-4 rounded-3xl bg-white">
        <p className="text-black/60">오늘의 VS를 불러오지 못했어요</p>
        <button
          onClick={() => {
            setState(null)
            setAttempt((a) => a + 1)
          }}
          className="rounded-full border border-black/15 px-5 py-2 text-sm font-bold hover:bg-black/5"
        >
          다시 시도
        </button>
      </div>
    )
  if (!state) return <div className="h-80 animate-pulse rounded-3xl bg-white" />
  return state === 'rest' ? <RestDay /> : <VoteBox initial={state} />
}
