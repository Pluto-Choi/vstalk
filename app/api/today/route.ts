import type { NextRequest } from 'next/server'
import { getAnonId, json } from '@/lib/request'
import { getTodayState, recordVisit } from '@/lib/data'

/** v2-a: 메인 페이지는 정적 껍데기, 개인별 상태는 여기서 받아감 */
export async function GET(req: NextRequest) {
  const anonId = getAnonId(req)
  if (anonId) await recordVisit(anonId)
  const state = await getTodayState(anonId)
  return json(state ?? { rest: true })
}
