import { Suspense } from 'react'
import { connection } from 'next/server'
import { getAdminDays, getAdminLogs, getBlockedIps, getHourly, getInquiries, getReported } from '@/lib/admin'
import { AnsweredButton, CommentActions, HideToggle, IpBlockForm, TopicForm, UnblockButton } from '@/components/AdminControls'
import HourlyChart from '@/components/HourlyChart'

export const metadata = { title: '관리자 — VS톡', robots: { index: false, follow: false } }

const DAY_LABEL: Record<number, string> = { [-1]: '어제', 0: '오늘', 1: '내일', 2: '모레', 3: '글피' }
const fmt = (d: Date) => d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-black/40">불러오는 중…</p>}>
      <Admin />
    </Suspense>
  )
}

function Card({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="font-bold">
        {title} {note && <span className="text-sm font-normal text-black/40">{note}</span>}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

async function Admin() {
  await connection()
  const [days, hourly, reported, inquiries, blocked, logs] = await Promise.all([
    getAdminDays(),
    getHourly(),
    getReported(),
    getInquiries(),
    getBlockedIps(),
    getAdminLogs(),
  ])
  const today = days.find((d) => d.offset === 0)!

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">관리자</h1>
        {today.topic && <HideToggle hidden={today.topic.hidden} />}
      </div>

      <Card title="① 날짜별 VS · ② 트래픽" note="어제 ~ 글피">
        <table className="w-full text-sm">
          <thead className="text-left text-black/40">
            <tr>
              <th className="py-2 font-medium">날짜</th>
              <th className="font-medium">주제</th>
              <th className="pl-5 text-right font-medium whitespace-nowrap">방문자</th>
              <th className="pl-5 text-right font-medium whitespace-nowrap">투표</th>
              <th className="pl-5 text-right font-medium whitespace-nowrap">결과 %</th>
              <th className="pl-5 text-right font-medium whitespace-nowrap">댓글</th>
              <th className="pl-5 text-right font-medium whitespace-nowrap">추천</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {days.map((d) => {
              const total = d.stats ? d.stats.a + d.stats.b : 0
              const pa = total ? Math.round((d.stats!.a / total) * 100) : null
              const editable = d.offset > 0 || (d.offset === 0 && !d.topic)
              return (
                <tr key={d.date} className={d.offset === 0 ? 'bg-black/[0.02]' : ''}>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="font-semibold">{DAY_LABEL[d.offset]}</span> <span className="text-black/40">{d.date.slice(5)}</span>
                  </td>
                  <td className="pr-4">
                    {editable ? (
                      <TopicForm date={d.date} q={d.topic?.question ?? ''} a={d.topic?.option_a ?? ''} b={d.topic?.option_b ?? ''} />
                    ) : d.topic ? (
                      <span>
                        {d.topic.question && <span className="block text-xs text-black/40">{d.topic.question}</span>}
                        {d.topic.option_a} <span className="text-black/30">vs</span> {d.topic.option_b}
                        {d.topic.hidden && <span className="ml-2 rounded bg-black px-1.5 py-0.5 text-xs text-white">숨김</span>}
                      </span>
                    ) : (
                      <span className="text-black/30">미등록 (휴무)</span>
                    )}
                  </td>
                  <td className="pl-5 text-right tabular-nums whitespace-nowrap">{d.stats?.visitors ?? '–'}</td>
                  <td className="pl-5 text-right tabular-nums whitespace-nowrap">{d.stats ? total : '–'}</td>
                  <td className="pl-5 text-right tabular-nums whitespace-nowrap">{pa === null ? '–' : `${pa} : ${100 - pa}`}</td>
                  <td className="pl-5 text-right tabular-nums whitespace-nowrap">{d.stats?.comments ?? '–'}</td>
                  <td className="pl-5 text-right tabular-nums whitespace-nowrap">{d.stats?.likes ?? '–'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        <Card title="⑥ 오늘 시간대별 방문 · 투표" note="KST">
          <HourlyChart data={hourly} />
        </Card>
        <Card title="⑤ 방어 지표">
          <p className="text-sm text-black/50">
            rate limit 차단 수 · 평균 응답시간 · 에러 수는 v2(Redis 도입)부터 수집해요. 지금(v1)은 부하테스트 결과를 <code>LOADTEST.md</code>에 기록합니다.
          </p>
        </Card>
      </div>

      <Card title="③ 신고된 댓글" note={`${reported.length}건`}>
        {reported.length ? (
          <ul className="divide-y divide-black/5">
            {reported.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-6 py-3 text-sm">
                <div>
                  <p className="text-xs text-black/40">
                    {c.topic_date} · {c.option_a} vs {c.option_b} · #{c.id} · {c.nickname}({c.side}) · 신고 {c.report_count}회
                    {c.status === 'hidden' && <span className="ml-2 rounded bg-side-a px-1.5 py-0.5 text-white">자동 숨김</span>}
                  </p>
                  <p className="mt-1">{c.body}</p>
                </div>
                <CommentActions id={c.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-black/40">처리할 신고가 없어요</p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-6">
        <Card title="④ 건의사항" note={`${inquiries.length}건`}>
          {inquiries.length ? (
            <ul className="max-h-80 divide-y divide-black/5 overflow-y-auto">
              {inquiries.map((q) => (
                <li key={q.id} className="py-3 text-sm">
                  <p className="flex items-center justify-between text-xs text-black/40">
                    <span>
                      {fmt(q.created_at)} · {q.email ?? '이메일 없음'} · {q.ip ?? 'IP 파기됨'}
                    </span>
                    {q.answered_at ? <span>처리 완료 {fmt(q.answered_at)} · 30일 뒤 파기</span> : <AnsweredButton id={q.id} />}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{q.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-black/40">건의가 없어요</p>
          )}
        </Card>

        <Card title="⑦ IP 차단">
          <IpBlockForm />
          <ul className="mt-4 divide-y divide-black/5 text-sm">
            {blocked.map((b) => (
              <li key={b.ip} className="flex items-center justify-between py-2">
                <span>
                  <span className="font-mono">{b.ip}</span> <span className="text-black/40">{b.reason}</span>
                </span>
                <UnblockButton ip={b.ip} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="관리자 행동 기록" note="최근 30건">
        <ul className="space-y-1 font-mono text-xs text-black/60">
          {logs.map((l) => (
            <li key={l.id}>
              {fmt(l.created_at)} · {l.email} · {l.ip} · <span className="font-semibold text-black">{l.action}</span> · {l.target}
            </li>
          ))}
          {!logs.length && <li className="text-black/40">기록 없음</li>}
        </ul>
      </Card>
    </div>
  )
}
