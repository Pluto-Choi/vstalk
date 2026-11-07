import TodayClient from '@/components/TodayClient'
import InquiryButton from '@/components/InquiryButton'

// v2-a: 사용자와 무관한 정적 껍데기 (서버 렌더링 비용 0, 배포 시 CDN 캐시). 데이터는 /api/today
export default function Home() {
  return (
    <>
      <TodayClient />
      <footer className="mt-16 flex justify-center">
        <InquiryButton />
      </footer>
    </>
  )
}
