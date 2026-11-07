'use client'

import { useState } from 'react'

export default function InquiryButton() {
  const [open, setOpen] = useState(false)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  async function send() {
    if (!body.trim() || sending) return
    setSending(true)
    const res = await fetch('/api/inquiry', { method: 'POST', body: JSON.stringify({ body }) })
    const data = await res.json()
    setSending(false)
    if (!res.ok) return alert(data.error)
    alert('건의가 접수됐어요. 고마워요!')
    setOpen(false)
    setBody('')
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-full border border-black/15 bg-white px-6 py-3 text-base font-semibold text-black/70 shadow-sm transition hover:border-black/40 hover:text-black"
      >
        💡 건의하기
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="w-[480px] rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold">건의하기</h3>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 1000))}
              rows={5}
              placeholder="주제 제안, 오류 제보 등 무엇이든"
              className="mt-4 w-full resize-none rounded-xl border border-black/15 px-4 py-3 outline-none focus:border-black/50"
            />
            <p className="mt-2 text-xs text-black/40">
              건의 내용·IP는 검토에만 쓰고 처리 완료 30일 뒤 지워요. 이름·연락처는 쓰지 말아 주세요.{' '}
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
