import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { Header } from '@/components/Header'
import { InkFilter } from '@/components/Stamp'
// 글꼴은 자체 호스팅한다 (빌드 때 네트워크가 필요 없다). 한글은 유니코드 구간별로 나뉘어 쓰는 글자만 받는다. 라이선스는 각 폴더의 OFL.txt.
import '@/fonts/wanted-sans/index.css'
import '@/fonts/martian-mono/index.css'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common')
  return { title: t('appName') }
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light',
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale()
  const tc = await getTranslations('common')
  return (
    <html lang={locale}>
      <body className="min-h-screen text-ink">
        <InkFilter />
        <NextIntlClientProvider>
          <a href="#main" className="absolute top-2 left-2 z-50 -translate-y-16 bg-ink px-3 py-2 font-bold text-white focus:translate-y-0">
            {tc('skipToMain')}
          </a>
          <Header />
          {/* 너비는 화면마다 정한다: 목록 화면은 PageFrame, 회차는 화면 전체를 쓰는 작업대 */}
          <main id="main">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
