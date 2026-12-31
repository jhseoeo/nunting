import { getLocale } from 'next-intl/server'
import { requirePageUser } from '@/auth/server'
import { highlightCode } from '@/code/highlight'
import { Desk } from '@/components/home/Desk'
import '@/components/home/home.css'
import { Newcomer } from '@/components/home/Newcomer'
import { RefreshPlaces } from '@/components/RefreshPlaces'
import { getContent, getProblem } from '@/content/server'
import { getDb } from '@/db/client'
import { peekOf } from '@/home/peek'
import { SNIPPETS } from '@/home/snippets'
import { homeView } from '@/home/view'
import type { Locale } from '@/i18n/locale'
import { LANGUAGES } from '@/languages'
import { getHomeRecords } from '@/progress/home'

// 로그인한 사람의 메인. 배우던 것이 있으면 보던 화면으로 이어지는 카드와 언어 목록, 없으면 언어 고르기다 (DESIGN.md Layout).
// 피치와 예시 문제는 로그인 전 화면(/login)에만 둔다.
export default async function Home() {
  const user = await requirePageUser('/')
  const locale = (await getLocale()) as Locale
  const open = LANGUAGES.filter((l) => l.status === 'open').map((l) => l.id)
  const view = homeView(await getHomeRecords(getDb(), user.id, open, getContent, new Date()), getContent, locale)
  return (
    <>
      <RefreshPlaces renderId={crypto.randomUUID()} />
      {view.newcomer ? <Newcomer view={view} samples={await samples()} /> : <Desk view={view} peek={await peekOf(leadProblem(view), locale)} />}
    </>
  )
}

function leadProblem({ seats: [now], due: [due] }: ReturnType<typeof homeView>) {
  if (now) return getProblem(now.id, now.seat.screen)
  return due && getProblem(due.id, due.due[0]!)
}

const samples = async () => Object.fromEntries(await Promise.all(Object.entries(SNIPPETS).map(async ([id, s]) => [id, await highlightCode(s.file, s.code)] as const)))
