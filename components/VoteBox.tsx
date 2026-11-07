'use client'

import { useState } from 'react'
import type { Choice, TodayState } from '@/lib/data'
import ResultBar from './ResultBar'
import Comments from './Comments'

function formatDate(date: string) {
  const day = '일월화수목금토'[new Date(`${date}T12:00:00Z`).getUTCDay()]
  return `${date.replaceAll('-', '.')} (${day})`
}

export default function VoteBox({ initial }: { initial: TodayState }) {
  const [state, setState] = useState(initial)
  const [busy, setBusy] = useState(false)
  const { topic, myVote, counts } = state

  async function vote(choice: Choice) {
    if (busy || myVote) return
    setBusy(true)
    const res = await fetch('/api/vote', { method: 'POST', body: JSON.stringify({ choice }) })
    const data = await res.json()
    setBusy(false)
    if (!res.ok) return alert(data.error)
    setState(data)
  }

  async function like() {
    if (state.liked) return
    const res = await fetch('/api/like', { method: 'POST' })
    const data = await res.json()
    if (!res.ok) return alert(data.error)
    setState((s) => ({ ...s, liked: data.liked, likeCount: data.likeCount }))
  }

  const total = counts ? counts.a + counts.b : 0

  return (
    <>
      <section className="rounded-3xl bg-white p-10 shadow-sm">
        <p className="text-center text-sm font-medium text-black/40">{formatDate(topic.date)} · 오늘의 VS</p>
        {topic.question && <h1 className="mt-3 text-center text-2xl font-bold">{topic.question}</h1>}

        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          <OptionButton label={topic.option_a} side="A" myVote={myVote} disabled={busy} onClick={() => vote('A')} />
          <span className="text-3xl font-black text-black/20">VS</span>
          <OptionButton label={topic.option_b} side="B" myVote={myVote} disabled={busy} onClick={() => vote('B')} />
        </div>

        {counts ? (
          <div className="mt-10">
            <ResultBar a={counts.a} b={counts.b} labelA={topic.option_a} labelB={topic.option_b} highlight={myVote} />
          </div>
        ) : (
          <p className="mt-10 text-center text-sm text-black/40">하나를 고르면 다른 사람들의 선택을 볼 수 있어요</p>
        )}

        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm text-black/50">{counts && `참여 ${total.toLocaleString()}명`}</span>
          <button
            onClick={like}
            disabled={state.liked}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              state.liked ? 'cursor-default border-black bg-black text-white' : 'border-black/15 hover:border-black/40'
            }`}
          >
            👍 추천 {state.likeCount.toLocaleString()}
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-10 shadow-sm">
        {myVote ? (
          <Comments />
        ) : (
          <div className="py-10 text-center">
            <p className="text-3xl">🔒</p>
            <p className="mt-2 font-semibold">투표하면 댓글을 볼 수 있어요</p>
          </div>
        )}
      </section>
    </>
  )
}

function OptionButton({ label, side, myVote, disabled, onClick }: { label: string; side: Choice; myVote: Choice | null; disabled: boolean; onClick: () => void }) {
  const color = side === 'A' ? 'border-side-a text-side-a' : 'border-side-b text-side-b'
  const filled = side === 'A' ? 'bg-side-a text-white border-side-a' : 'bg-side-b text-white border-side-b'
  const state = myVote === side ? filled : myVote ? 'border-black/10 text-black/30' : `${color} hover:scale-[1.02] hover:shadow-md`
  return (
    <button
      onClick={onClick}
      disabled={disabled || !!myVote}
      className={`rounded-2xl border-2 px-6 py-12 text-2xl font-bold transition ${state} ${myVote ? 'cursor-default' : 'cursor-pointer'}`}
    >
      {label}
    </button>
  )
}
