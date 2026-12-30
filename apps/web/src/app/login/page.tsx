import { getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { readAuthEnv } from '@/auth/config'
import { safeNext } from '@/auth/next'
import { getUser } from '@/auth/server'
import { Landing } from '@/components/landing/Landing'
import { getContent } from '@/content/server'
import { LANGUAGES } from '@/languages'
import { LoginButtons } from './LoginButtons'

// 열린 언어마다 지금 있는 레슨 수
const lessonCounts = () =>
  LANGUAGES.filter((l) => l.status === 'open').map((l) => [l.name, getContent(l.id).curriculum.units.reduce((n, u) => n + u.rounds.length, 0)] as const)

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> }) {
  const sp = await searchParams
  const next = safeNext(typeof sp.next === 'string' ? sp.next : undefined)
  if (await getUser()) redirect(next)
  const t = await getTranslations('login')
  const devLogin = readAuthEnv().devLogin
  return (
    <Landing
      openRounds={getContent('go').curriculum.units.flatMap((u) => u.rounds.map((r) => r.id))}
      closing={<LoginButtons next={next} devLogin={devLogin} only />}
      actions={
        <div className="space-y-3">
          {sp.error && (
            <p role="alert" className="font-semibold text-alert">
              {t('error')}
            </p>
          )}
          <LoginButtons next={next} devLogin={devLogin} />
          <p data-lessons className="text-soft">
            {t('lessons', { list: lessonCounts().map(([language, n]) => t('lessonCount', { language, n })).join(', ') })}
          </p>
        </div>
      }
    />
  )
}
