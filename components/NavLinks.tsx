'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/', label: '오늘' },
  { href: '/ranking', label: '순위' },
] as const

export default function NavLinks() {
  const pathname = usePathname()
  // 관리자 화면(admin.vstalk.com)에선 사용자용 메뉴를 숨긴다 — 이 호스트에선 /·/ranking이 열리지 않음
  if (pathname.startsWith('/admin')) return null
  return (
    <nav className="flex gap-1">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            pathname === href ? 'bg-black text-white' : 'text-black/60 hover:bg-black/5'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
