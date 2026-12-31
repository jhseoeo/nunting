import { getLocale, getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { requirePageUser } from '@/auth/server'
import { LanguageLinks, otherOpenLanguages } from '@/components/LanguageLinks'
import { PageFrame } from '@/components/PageFrame'
import { RefreshPlaces } from '@/components/RefreshPlaces'
import { Check } from '@/components/Check'
import { Steps } from '@/components/Steps'
import { lessonOrder, outline } from '@/content/outline'
import { findRound, getContent } from '@/content/server'
import { pickText } from '@/content/text'
import { getDb } from '@/db/client'
import type { Locale } from '@/i18n/locale'
import { requireOpenLanguage } from '@/language-param'
import { LANGUAGES, languageName, type LanguageId } from '@/languages'
import { NextReview } from '@/learn/NextReview'
import { roundLabel } from '@/learn/roundLabel'
import { getReviewStatus } from '@/mastery/repo'
import { learnPath, reviewPath, roundPath } from '@/paths'
import { continueTarget, type LessonRef } from '@/progress/continue'
import { getPlaces } from '@/progress/place'
import { getHomeProgress } from '@/progress/repo'

// 한 언어의 단원 목록. 권장 순서대로 번호를 붙이지만 어느 회차든 바로 열 수 있다 (설계 3.6 자유 이동).
export default async function UnitList({ params }: { params: Promise<{ lang: string }> }) {
  const language = requireOpenLanguage((await params).lang)
  const user = await requirePageUser(learnPath(language))
  const locale = (await getLocale()) as Locale
  const t = await getTranslations('home')
  const tm = await getTranslations('main')
  const content = getContent(language)
  const { curriculum, concepts } = content
  const now = new Date()
  const reviewOf = (l: LanguageId) => getReviewStatus(getDb(), user.id, l, getContent(l), now)
  const [progress, places, review, otherDue] = await Promise.all([
    getHomeProgress(getDb(), user.id, language),
    getPlaces(getDb(), user.id, language, content),
    reviewOf(language),
    Promise.all(otherOpenLanguages(language).map(async (l) => [l, (await reviewOf(l)).due] as const)),
  ])
  const done = new Set(progress.completed)
  const { last } = progress
  const lastKey = last && `${last.unitId}/${last.roundId}`
  const place = lastKey ? places.get(lastKey) : undefined // 마지막으로 보던 화면
  const atEnd = place !== undefined && place.index === place.total
  const { here, next } = continueTarget(curriculum, progress, atEnd && place.completed)
  const nameOf = (r: LessonRef) => roundLabel(findRound(language, r.unitId, r.roundId)!.round, concepts, locale)
  const hrefOf = (r: LessonRef) => roundPath(language, r.unitId, r.roundId)
  const target = here ?? next
  const sections = outline(curriculum)
  const lessons = lessonOrder(curriculum)
  const total = lessons.length
  const unwritten = sections.some((s) => s.lessons.some((l) => 'soon' in l))
  let n = 0
  const soon = LANGUAGES.filter((l) => l.status !== 'open')
  const first = lessons[0]
  const lesson = target
    ? { href: hrefOf(target), label: t('continue', { round: nameOf(target) }) }
    : first && !progress.last
      ? { href: roundPath(language, first.unitId, first.roundId), label: t('begin', { round: roundLabel(first.round, concepts, locale) }) }
      : null
  const allDone = progress.last !== null && !lesson
  const targetKey = target ? `${target.unitId}/${target.roundId}` : null
  // 버튼 위의 한 줄. 어느 레슨의 몇 번째 화면을 보다 나갔는지 말한다. 다 끝냈으면 갈 곳이 없으니 적지 않는다.
  const lastLine =
    place && last && target && findRound(language, last.unitId, last.roundId)
      ? atEnd
        ? t(place.completed ? 'seenDone' : 'seenUnsolved', { round: nameOf(last) })
        : t('seen', { round: nameOf(last), n: place.index + 1, total: place.total })
      : null
  const head = (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <h1 className="text-headline-lg">{languageName(language)}</h1>
            <LanguageLinks current={language} path={learnPath} due={Object.fromEntries(otherDue)} />
            <Link href="/" className="font-semibold text-soft underline underline-offset-4 hover:text-ink">
              {tm('back')}
            </Link>
          </div>
          <p className="text-soft tabular-nums">{t(unwritten ? 'progressOpen' : 'progress', { done: done.size, total })}</p>
        </div>
        <div className="flex h-12 items-center gap-4">
          <span aria-hidden className="text-[18px] font-bold tabular-nums">
            {done.size} / {total}
          </span>
          <Steps total={total} done={(i) => i < done.size} />
        </div>
      </header>
      {/* 할 일: 레슨이 남았으면 레슨이, 다 끝냈으면 복습이 주 버튼이다. 할 복습이 없으면 다음 복습 시각을 알린다. */}
      <div data-todo className="space-y-3">
        {lastLine && <p data-last-place>{lastLine}</p>}
        <div className="flex flex-wrap gap-3">
          {lesson && (
            <Link href={lesson.href} className="btn btn-primary">
              {lesson.label}
            </Link>
          )}
          {/* 끝낸 레슨을 다시 보던 중이거나 안 풀고 끝까지 봤으면 다음 레슨도 함께 둔다 */}
          {here && next && (atEnd || place?.completed) && (
            <Link href={hrefOf(next)} className="btn">
              {t('nextLesson', { round: nameOf(next) })}
            </Link>
          )}
          {review.due > 0 && (
            <Link href={reviewPath(language)} className={`btn ${lesson ? '' : 'btn-primary'}`}>
              {t('review', { n: review.due })}
            </Link>
          )}
        </div>
        {review.due === 0 && review.nextAt && <NextReview at={review.nextAt.toISOString()} />}
        {review.due === 0 && !review.nextAt && allDone && <p>{t('noReviewYet')}</p>}
      </div>
    </div>
  )
  return (
    <PageFrame head={head}>
      <RefreshPlaces renderId={crypto.randomUUID()} />
      <div className="space-y-12">
        {sections.length === 0 && <p>{t('empty')}</p>}
        {sections.map((s) => (
          <section key={s.title.ko} className="grid gap-x-10 gap-y-3 lg:grid-cols-[220px_minmax(0,1fr)]">
            <h2 className="text-headline-md lg:pt-4">{pickText(s.title, locale)}</h2>
            <ol className="border-t border-edge">
              {s.lessons.map((l) => {
                if ('soon' in l)
                  return (
                    <li key={l.soon.ko} data-soon-lesson className="round-row border-b border-rule text-soft">
                      <span className="w-9 shrink-0 text-right font-mono text-[14px] tabular-nums">{++n}</span>
                      <span className="min-w-0 flex-1">{pickText(l.soon, locale)}</span>
                      <span className="text-label-md">{t('soonLesson')}</span>
                    </li>
                  )
                const { unitId, round: r } = l
                const key = `${unitId}/${r.id}`
                const isDone = done.has(key)
                const isLast = key === lastKey
                const at = places.get(key)
                // 보던 자리. 끝낸 레슨은 마지막으로 보던 것일 때만 적는다.
                const seen = at && (at.index < at.total ? !isDone || isLast : !isDone) ? at : undefined
                return (
                  <li key={r.id} className="border-b border-rule">
                    <Link href={roundPath(language, unitId, r.id)} data-next={key === targetKey || undefined} className="round-row">
                      <span className="w-9 shrink-0 text-right font-mono text-[14px] text-soft tabular-nums">{++n}</span>
                      <span className="min-w-0 flex-1 text-[18px] font-bold">{roundLabel(r, concepts, locale)}</span>
                      {seen && (
                        <span data-place className="shrink-0 text-right text-label-md text-soft tabular-nums">
                          {isLast && <span className="text-ink">{t('rowLast')} </span>}
                          {seen.index === seen.total ? (
                            t('rowUnsolved')
                          ) : (
                            <>
                              <span aria-hidden>
                                {seen.index + 1} / {seen.total}
                              </span>
                              <span className="sr-only">{t('rowSeen', { n: seen.index + 1, total: seen.total })}</span>
                            </>
                          )}
                        </span>
                      )}
                      {isDone ? (
                        <span role="img" aria-label={t('completed')} className="flex items-center gap-2.5 text-label-md text-ok">
                          {t('completed')}
                          <Check />
                        </span>
                      ) : (
                        <span aria-hidden className="spot" />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
        {/* 레슨이 하나뿐이면 목록이 덜 불러와진 것처럼 보여서 이것이 전부라고 말한다. */}
        {total === 1 && <p data-only-lesson>{t('onlyLesson', { language: languageName(language) })}</p>}
        {soon.length > 0 && (
          <p data-soon className="text-soft">
            {t('soon', {
              // 영어는 "A, B, and C"로 잇는다. 한국어는 쉼표만 쓴다("및"은 딱딱하다).
              languages: locale === 'en' ? new Intl.ListFormat('en', { type: 'conjunction' }).format(soon.map((l) => l.name)) : soon.map((l) => l.name).join(', '),
            })}
          </p>
        )}
      </div>
    </PageFrame>
  )
}
