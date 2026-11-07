'use client'

import { useEffect, useState } from 'react'
import type { TodayState } from '@/lib/data'
import VoteBox from './VoteBox'
import RestDay from './RestDay'

export default function TodayClient() {
  const [state, setState] = useState<TodayState | 'rest' | null>(null)

  useEffect(() => {
    fetch('/api/today')
      .then((r) => r.json())
      .then((d) => {
        setState(d.rest ? 'rest' : d)
        if (!d.rest && d.topic.question) document.title = `${d.topic.question} — VS톡`
      })
  }, [])

  if (!state) return <div className="h-80 animate-pulse rounded-3xl bg-white" />
  return state === 'rest' ? <RestDay /> : <VoteBox initial={state} />
}
