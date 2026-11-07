import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createRemoteJWKSet, jwtVerify } from 'jose'

// 관리자: admin.<도메인>은 Cloudflare Access가 앞에서 막고, 여기서 Access JWT를 한 번 더 검증한다 (DESIGN.md 4장)
// 메인 도메인으로 /admin에 직접 오면 Access를 안 거치므로 호스트까지 확인. 로컬 개발은 ADMIN_LOCAL=1
const ADMIN_HOST = process.env.ADMIN_HOST // 예: admin.vstalk.com
const TEAM_DOMAIN = process.env.CF_ACCESS_TEAM_DOMAIN // 예: https://xxxx.cloudflareaccess.com
const AUD = process.env.CF_ACCESS_AUD
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
const JWKS = TEAM_DOMAIN ? createRemoteJWKSet(new URL(`${TEAM_DOMAIN}/cdn-cgi/access/certs`)) : null

const notFound = () => new NextResponse('Not Found', { status: 404 })

/** 통과하면 관리자 이메일, 아니면 null */
async function verifyAdmin(request: NextRequest): Promise<string | null> {
  if (process.env.ADMIN_LOCAL === '1') return 'local'
  if (!JWKS || !AUD || !ADMIN_HOST || ADMIN_EMAILS.length === 0) return null
  if (request.headers.get('host') !== ADMIN_HOST) return null
  const token = request.headers.get('cf-access-jwt-assertion')
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: TEAM_DOMAIN, audience: AUD })
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : ''
    return ADMIN_EMAILS.includes(email) ? email : null
  } catch {
    return null
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isAdminHost = !!ADMIN_HOST && request.headers.get('host') === ADMIN_HOST

  // CSRF: 상태를 바꾸는 요청이 다른 사이트에서 왔으면 거부 (브라우저는 POST/DELETE에 Origin을 붙임)
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('origin')
    if (origin) {
      let host = ''
      try { host = new URL(origin).host } catch {}
      if (host !== request.headers.get('host')) return new NextResponse('Forbidden', { status: 403 })
    }
  }

  // 관리자 서브도메인에선 관리자 화면·API만 연다
  if (isAdminHost || pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const email = await verifyAdmin(request)
    if (!email) return notFound()
    if (pathname === '/') return NextResponse.redirect(new URL('/admin', request.url))
    if (!pathname.startsWith('/admin') && !pathname.startsWith('/api/admin')) return notFound()
    // 클라이언트가 보낸 x-admin-email은 버리고, 검증된 값만 넘긴다
    const headers = new Headers(request.headers)
    headers.set('x-admin-email', email)
    return NextResponse.next({ request: { headers } })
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
  // 정적 파일은 _next와 favicon.ico뿐(public 폴더 없음). 확장자로 제외하면 /api/admin/comments/1.png 같은 경로가 인증을 건너뛰므로 쓰지 않는다
  matcher: ['/((?!_next/static|_next/image|favicon\.ico$).*)'],
}
