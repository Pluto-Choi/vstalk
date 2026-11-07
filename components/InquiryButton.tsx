'use client'

import { useState } from 'react'

export default function InquiryButton() {
  const [open, setOpen] = useState(false)
  const [body, setBody] = useState('')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)

  async function send() {
    if (!body.trim() || sending) return
    setSending(true)
    const res = await fetch('/api/inquiry', { method: 'POST', body: JSON.stringify({ body, email }) })
    const data = await res.json()
    setSending(false)
    if (!res.ok) return alert(data.error)
    alert('문의가 접수됐어요. 고마워요!')
    setOpen(false)
    setBody('')
    setEmail('')
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-sm text-black/40 underline-offset-4 hover:text-black hover:underline">
        문의하기
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="w-[480px] rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold">문의하기</h3>
            <p className="mt-1 text-sm text-black/50">하루에 한 번 보낼 수 있어요.</p>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 1000))}
              rows={5}
              placeholder="주제 제안, 오류 제보 등 무엇이든"
              className="mt-4 w-full resize-none rounded-xl border border-black/15 px-4 py-3 outline-none focus:border-black/50"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="답장 받을 이메일 (선택)"
              className="mt-2 w-full rounded-xl border border-black/15 px-4 py-3 outline-none focus:border-black/50"
            />
            <p className="mt-2 text-xs text-black/40">
              문의 내용·이메일·IP는 답변에만 쓰고 답변 완료 30일 뒤 지워요. 만 14세 미만은 이메일을 남기지 말아 주세요.{' '}
              <a href="/privacy" target="_blank" className="underline">
                개인정보처리방침
              </a>
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="rounded-xl px-4 py-2 text-black/50 hover:bg-black/5">
                취소
              </button>
              <button onClick={send} disabled={sending || !body.trim()} className="rounded-xl bg-black px-5 py-2 font-semibold text-white disabled:opacity-30">
                보내기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
