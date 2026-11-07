// 결과 % 막대 (메인·순위 카드 공용)
export default function ResultBar({ a, b, labelA, labelB, highlight }: { a: number; b: number; labelA: string; labelB: string; highlight?: 'A' | 'B' | null }) {
  const total = a + b
  const pa = total ? Math.round((a / total) * 100) : 50
  const pb = total ? 100 - pa : 50
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm font-semibold">
        <span className="text-side-a">
          {labelA} {pa}%{highlight === 'A' && ' ✓'}
        </span>
        <span className="text-side-b">
          {highlight === 'B' && '✓ '}
          {pb}% {labelB}
        </span>
      </div>
      {/* 인원수는 막대 양 끝에 고정 (한쪽이 아주 작아도 글자가 잘리지 않게 칸이 아니라 막대 기준으로 배치) */}
      <div className="relative flex h-7 overflow-hidden rounded-full bg-black/5">
        <div className="bg-side-a transition-all duration-700" style={{ width: `${pa}%` }} />
        <div className="bg-side-b transition-all duration-700" style={{ width: `${pb}%` }} />
        <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-white tabular-nums">{a.toLocaleString()}명</span>
        <span className="absolute inset-y-0 right-3 flex items-center text-xs font-bold text-white tabular-nums">{b.toLocaleString()}명</span>
      </div>
    </div>
  )
}
