import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 관리자: v1은 로컬(ADMIN_LOCAL=1)에서만. 배포 시 Cloudflare Access JWT 검증으로 교체 (DESIGN.md 4장)
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    if (process.env.ADMIN_LOCAL !== '1') return new NextResponse('Not Found', { status: 404 })
  }

  // 익명 ID 발급: 첫 방문이면 쿠키를 만들고, 이번 요청에서도 바로 쓰이도록 요청 쿠키에도 넣는다
  if (!request.cookies.get('vid')) {
    const vid = crypto.randomUUID()
    request.cookies.set('vid', vid)
    const res = NextResponse.next({ request: { headers: new Headers(request.headers) } })
    res.cookies.set('vid', vid, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365, path: '/' })
    return res
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\.(?:png|jpg|svg|ico)$).*)'],
}
