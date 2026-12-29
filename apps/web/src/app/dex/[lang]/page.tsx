import { getLocale, getTranslations } from 'next-intl/server'
import { requirePageUser } from '@/auth/server'
import { LanguageLinks } from '@/components/LanguageLinks'
import { PageFrame } from '@/components/PageFrame'
import { Stamp } from '@/components/Stamp'
import { getContent } from '@/content/server'
import { pickText } from '@/content/text'
import { getDb } from '@/db/client'
import type { Locale } from '@/i18n/locale'
import { requireOpenLanguage } from '@/language-param'
import { languageName } from '@/languages'
import { getSkills } from '@/mastery/repo'
import { MASTERY } from '@/mastery/rules'
import { dexPath } from '@/paths'

// 도감 (설계 3.8, 구조·지시 계획 3·7장). 밑구조와 관례 두 칸으로 나눈다. 잡은 적 없음 → 이름만, 처음 잡으면 카드가 열리고, 마스터하면 카드가 바뀐다.
// 언어마다 따로다.
export default async function DexPage({ params }: { params: Promise<{ lang: string }> }) {
  const language = requireOpenLanguage((await params).lang)
  const user = await requirePageUser(dexPath(language))
  const locale = (await getLocale()) as Locale
  const t = await getTranslations('dex')
  const name = languageName(language)
  const { pitfalls } = getContent(language)
  const skills = new Map((await getSkills(getDb(), user.id, language)).filter((s) => s.kind === 'pitfall').map((s) => [s.tagId, s]))
  const stateOf = (id: string) => {
    const s = skills.get(id)
    return s?.masteredAt ? 'mastered' : s && s.count > 0 ? 'caught' : 'locked'
  }
  const caught = pitfalls.filter((p) => stateOf(p.id) !== 'locked').length
  const mastered = pitfalls.filter((p) => stateOf(p.id) === 'mastered').length

  const head = (
    <header className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <h1 className="text-headline-lg">
          {name} {t('title')}
        </h1>
        <LanguageLinks current={language} path={dexPath} />
      </div>
      <p className="max-w-[44em] leading-[1.7]">{t('intro', { language: name, needed: MASTERY.needed })}</p>
      <p className="font-bold tabular-nums">{t('summary', { caught, total: pitfalls.length, mastered })}</p>
    </header>
  )
  return (
    <PageFrame head={head}>
      <div className="space-y-14">
        {(['structure', 'idiom'] as const).map((kind) => {
          const items = pitfalls.filter((p) => p.kind === kind)
          if (items.length === 0) return null
          return (
            <section key={kind} data-kind={kind} className="space-y-4">
              <h2 className="text-headline-md">{t(kind, { language: name })}</h2>
              {/* 명패를 거는 벽. 못 잡은 항목은 빈 걸이 밑에 이름만, 잡은 항목은 패에 설명과 몇 번 잡았는지를 적는다 */}
              <ul className="grid gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((p) => {
                  const state = stateOf(p.id)
                  const count = Math.min(skills.get(p.id)?.count ?? 0, MASTERY.needed)
                  return (
                    <li key={p.id} data-pitfall={p.id} data-state={state} className="rail flex flex-col">
                      <div data-state={state} className="plate flex-1">
                        {state === 'locked' ? (
                          <h3 className="px-2 text-center font-medium text-soft">{pickText(p.name, locale)}</h3>
                        ) : (
                          <div className="relative space-y-3 rounded-[4px] bg-mat px-5 pt-5 pb-6 text-white">
                            <h3 className="text-headline-md">{pickText(p.name, locale)}</h3>
                            <p className="text-[15px] leading-[1.65]">{pickText(p.summary, locale)}</p>
                            {state === 'mastered' ? (
                              <div className="flex justify-end">
                                <span className="flex size-24 items-center justify-center rounded-full bg-white">
                                  <span className="sr-only">{t('mastered')}</span>
                                  <Stamp word={t('mastered')} className="w-20" />
                                </span>
                              </div>
                            ) : (
                              <p className="text-label-md tabular-nums">{t('progressLabel', { count, needed: MASTERY.needed })}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </PageFrame>
  )
}
