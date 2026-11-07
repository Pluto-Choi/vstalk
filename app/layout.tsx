import type { Metadata } from 'next'
import Link from 'next/link'
import NavLinks from '@/components/NavLinks'
import './globals.css'

export const metadata: Metadata = {
  title: 'VS Today — 오늘의 VS',
  description: '매일 하나의 VS, 당신의 선택은?',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body className="min-h-screen font-sans antialiased">
        <header className="border-b border-black/10 bg-white">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
            <Link href="/" className="text-xl font-extrabold tracking-tight">
              VS <span className="text-side-a">To</span><span className="text-side-b">day</span>
            </Link>
            <NavLinks />
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-6 py-10">{children}</main>
      </body>
    </html>
  )
}
