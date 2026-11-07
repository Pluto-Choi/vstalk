import type { NextRequest } from 'next/server'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function anonIdOf(value: string | undefined): string | null {
  return value && UUID.test(value) ? value : null
}

export function getAnonId(req: NextRequest): string | null {
  return anonIdOf(req.cookies.get('vid')?.value)
}

// Vercel은 x-forwarded-for를 실제 접속 IP로 덮어씀 → 첫 값 사용
export function getIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1'
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status })
}
