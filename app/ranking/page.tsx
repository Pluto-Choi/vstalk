import { Suspense } from 'react'
import { cacheLife } from 'next/cache'
import { getRanking } from '@/lib/data'
import ResultBar from '@/components/ResultBar'

export const metadata = { title: '순위 — VS톡' }

const MEDALS = ['🥇', '🥈', '🥉']

export default function RankingPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">명예의 전당</h1>
      <p className="mt-1 text-black/50">지금까지 가장 많은 추천을 받은 VS</p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-white" />}>
        <RankingList />
      </Suspense>
    </>
  )
}

// v2-a: 순위는 모두에게 같으니 1분 캐시 (요청마다 DB·렌더링 X)
async function RankingList() {
  'use cache'
  cacheLife('minutes')
  const items = await getRanking()
  if (!items.length) return <p className="mt-16 text-center text-black/40">아직 마감된 VS가 없어요</p>
  return (
    <ol className="mt-8 space-y-4">
      {items.map((t, i) => (
        <li key={t.date} className="rounded-3xl bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{MEDALS[i]}</span>
              <div>
                <p className="text-xs text-black/40">{t.date.replaceAll('-', '.')}{t.question && ` · ${t.question}`}</p>
                <p className="text-xl font-bold">
                  <span className="text-side-a">{t.option_a}</span> <span className="text-black/25">vs</span> <span className="text-side-b">{t.option_b}</span>
                </p>
              </div>
            </div>
            <span className="text-sm font-semibold text-black/60">👍 {t.likes.toLocaleString()}</span>
          </div>
          <div className="mt-6">
            <ResultBar a={t.a} b={t.b} labelA={t.option_a} labelB={t.option_b} />
            <p className="mt-2 text-right text-xs text-black/40">참여 {(t.a + t.b).toLocaleString()}명</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
