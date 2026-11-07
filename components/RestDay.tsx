/** 주제 미등록 / 긴급 숨김: 블러 처리 + 휴무 안내 */
export default function RestDay() {
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none select-none blur-md">
        <section className="rounded-3xl bg-white p-10 shadow-sm">
          <p className="text-center text-sm text-black/40">오늘의 VS</p>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-6">
            <div className="rounded-2xl border-2 border-side-a/30 py-12 text-center text-2xl font-bold">??????</div>
            <span className="text-2xl font-black text-black/30">VS</span>
            <div className="rounded-2xl border-2 border-side-b/30 py-12 text-center text-2xl font-bold">??????</div>
          </div>
        </section>
        <div className="mt-6 h-48 rounded-3xl bg-white" />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
        <p className="text-4xl">🌙</p>
        <p className="text-2xl font-bold">오늘은 VS가 쉬어요</p>
        <p className="text-black/50">내일 새로운 VS로 만나요. 그동안 순위를 구경해보세요!</p>
      </div>
    </div>
  )
}
