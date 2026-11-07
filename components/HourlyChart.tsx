// 시간대별 방문·투표 (같은 단위=명 → 한 축, 묶음 막대)
const VISIT = '#e5a50a'
const VOTE = '#3e63dd'

export default function HourlyChart({ data }: { data: { hour: number; visits: number; votes: number }[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.visits, d.votes)))
  const sum = (k: 'visits' | 'votes') => data.reduce((s, d) => s + d[k], 0)
  return (
    <div>
      <div className="mb-3 flex gap-4 text-xs text-black/60">
        <span className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: VISIT }} /> 방문 {sum('visits')}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: VOTE }} /> 투표 {sum('votes')}
        </span>
        <span className="ml-auto text-black/40">최대 {max}명/시간</span>
      </div>
      <div className="flex h-36 items-end gap-[2px] border-b border-black/10">
        {data.map((d) => (
          <div key={d.hour} title={`${d.hour}시 · 방문 ${d.visits} · 투표 ${d.votes}`} className="group flex h-full flex-1 items-end gap-[2px] hover:bg-black/[0.03]">
            <div className="flex-1 rounded-t-[4px]" style={{ height: `${(d.visits / max) * 100}%`, background: VISIT }} />
            <div className="flex-1 rounded-t-[4px]" style={{ height: `${(d.votes / max) * 100}%`, background: VOTE }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-black/40">
        {[0, 6, 12, 18, 23].map((h) => (
          <span key={h}>{h}시</span>
        ))}
      </div>
      <details className="mt-3 text-xs text-black/60">
        <summary className="cursor-pointer text-black/40">표로 보기</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead className="text-black/40">
            <tr>
              <th className="text-left font-medium">시</th>
              <th className="text-right font-medium">방문</th>
              <th className="text-right font-medium">투표</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((d) => d.visits || d.votes)
              .map((d) => (
                <tr key={d.hour}>
                  <td>{d.hour}시</td>
                  <td className="text-right">{d.visits}</td>
                  <td className="text-right">{d.votes}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
