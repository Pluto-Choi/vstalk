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
      <div className="flex h-3 overflow-hidden rounded-full bg-black/5">
        <div className="bg-side-a transition-all duration-700" style={{ width: `${pa}%` }} />
        <div className="bg-side-b transition-all duration-700" style={{ width: `${pb}%` }} />
      </div>
    </div>
  )
}
