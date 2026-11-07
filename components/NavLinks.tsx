'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/', label: '오늘' },
  { href: '/ranking', label: '순위' },
] as const

export default function NavLinks() {
  const pathname = usePathname()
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
