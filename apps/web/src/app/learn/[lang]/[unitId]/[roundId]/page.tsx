import { getLocale, getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requirePageUser } from '@/auth/server'
import { nextRound } from '@/content/nav'
import { sectionTitle } from '@/content/outline'
import { findRound, getContent } from '@/content/server'
import { pickText } from '@/content/text'
import { getDb } from '@/db/client'
import type { Locale } from '@/i18n/locale'
import { requireOpenLanguage } from '@/language-param'
import { RoundSession } from '@/learn/RoundSession'
import { roundLabel } from '@/learn/roundLabel'
import { problemSteps } from '@/learn/steps'
import { getLearnedConcepts, getRoundAttempts, openRound, outcomesOf } from '@/mastery/repo'
import { missingPrereqs } from '@/mastery/schedule'
import { languageName } from '@/languages'
import { learnPath, roundPath } from '@/paths'
import { cardCount, getPlace, lessonScreens, openIndex } from '@/progress/place'

export default async function RoundPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; unitId: string; roundId: string }>
  searchParams: Promise<{ step?: string | string[]; card?: string | string[] }>
}) {
  const { lang, unitId, roundId } = await params
  const language = requireOpenLanguage(lang)
  const { step, card } = await searchParams
  const asked = typeof step === 'string'
  const user = await requirePageUser(roundPath(language, unitId, roundId, asked ? step : undefined))
  const found = findRound(language, unitId, roundId)
  if (!found) notFound()
  const { unit, round } = found
  const locale = (await getLocale()) as Locale
  const t = await getTranslations('round')
  const content = getContent(language)
  const db = getDb()

  // 주소에 자리가 없으면 보던 화면에서 연다. 끝까지 보고 끝낸 레슨은 처음부터 새로 연다.
  const place = await getPlace(db, user.id, language, unit.id, round)
  const resuming = asked || (place !== null && !(place.completed && place.screen === null))
  const learned = await getLearnedConcepts(db, user.id, language, content, round)
  await openRound(db, user.id, language, unit.id, round.id, { resuming, now: new Date() })
  const attempts = await getRoundAttempts(db, user.id, language, unit.id, round.id)
  const before = outcomesOf(content, attempts)
  const missing = missingPrereqs(language, content, round, learned)
  const conceptName = new Map(content.concepts.map((c) => [c.id, pickText(c.name, locale)]))

  const cards = cardCount(round)
  const ids = lessonScreens(round)
  const steps = await problemSteps(language, ids, locale, { lessonCard: round.card, attempts, ...(resuming && place && { cards: place.cards }) })
  const optional = await problemSteps(language, round.optional ?? [], locale)
  const url = asked ? { step, card: typeof card === 'string' ? card : undefined } : {}
  const initialIndex = openIndex(ids, resuming ? place : null, url, { cards, optional: optional.length })
  const nr = nextRound(content.curriculum, unit.id, round.id)

  const heading = (
    <div className="flex min-w-0 items-baseline gap-2">
      <nav aria-label={t('breadcrumb')} className="flex shrink-0 items-baseline gap-2 text-label-md text-soft max-lg:hidden">
        <Link href={learnPath(language)} className="hover:text-ink">
          {languageName(language)}
        </Link>
        <span aria-hidden>/</span>
        <span>{pickText(sectionTitle(content.curriculum, round.id) ?? unit.title, locale)}</span>
        <span aria-hidden>/</span>
      </nav>
      <h1 className="truncate text-[18px] font-extrabold">{roundLabel(round, content.concepts, locale)}</h1>
    </div>
  )
  const hint = missing.length > 0 && (
    <p data-prereq-hint>
      {t('prereqHint')}{' '}
      {missing.map((m, i) => (
        <span key={m.conceptId}>
          {i > 0 && ', '}
          {m.href ? (
            <Link href={m.href} className="font-bold underline underline-offset-4">
              {conceptName.get(m.conceptId) ?? m.conceptId}
            </Link>
          ) : (
            (conceptName.get(m.conceptId) ?? m.conceptId)
          )}
        </span>
      ))}
    </p>
  )

  return (
    <RoundSession
      heading={heading}
      hint={hint}
      round={{ unitId: unit.id, roundId: round.id }}
      steps={steps}
      optional={optional}
      next={nr ? roundPath(language, nr.unitId, nr.roundId) : null}
      initialIndex={initialIndex}
      cards={cards}
      fresh={!resuming}
      before={before}
      renderId={crypto.randomUUID()}
    />
  )
}
