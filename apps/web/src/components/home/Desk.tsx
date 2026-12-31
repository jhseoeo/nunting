import { useTranslations } from 'next-intl'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Scene } from '@/components/landing/Scene'
import type { Peek } from '@/home/peek'
import type { HomeView, LanguageView, Seat } from '@/home/view'
import { NextReview } from '@/learn/NextReview'
import { InlineMarkdown } from '@/markdown/Markdown'
import { learnPath, reviewPath } from '@/paths'
import { CodePeek, Progress, ScreenAt } from './parts'

// 배우던 사람의 메인. 보던 화면의 코드가 가장 크고, 카드 어디를 눌러도 그 화면이 열린다. 그 밑에서 언어를 고른다.
// peek: 카드에 보일 화면의 조각.
export function Desk({ view, peek }: { view: HomeView; peek: Peek | null }) {
  const t = useTranslations('main')
  const [now, ...others] = view.seats
  const [due, ...moreDue] = view.due
  return (
    <div className="home-page" data-home="desk">
      {now ? (
        <section className="desk">
          <Lead language={now.name} title={now.seat.name} href={now.seat.href} action={actionOf(now.seat)} peek={peek}>
            <Said seat={now.seat} />
            <ScreenAt seat={now.seat} />
          </Lead>
          {now.seat.next && (
            <Link href={now.seat.next.href} className="desk-row">
              <span className="desk-name">
                <span>{now.name}</span> {now.seat.next.name}
              </span>
              <span className="desk-go">{t('openNext')}</span>
            </Link>
          )}
          {others.map((l) => (
            <Link key={l.id} href={l.seat.href} className="desk-row">
              <span className="desk-name">
                <span>{l.name}</span> {l.seat.name}
              </span>
              <ScreenAt seat={l.seat} />
              <span className="desk-go">{t(actionOf(l.seat))}</span>
            </Link>
          ))}
          {due && (
            <div className="desk-row" data-reviews>
              <span className="desk-name">{t('reviewToday')}</span>
              <span className="flex flex-wrap gap-3">
                {view.due.map((l) => (
                  <Link key={l.id} href={reviewPath(l.id)} className="btn">
                    {t('reviewOf', { language: l.name, n: l.due.length })}
                  </Link>
                ))}
              </span>
            </div>
          )}
        </section>
      ) : due ? (
        // 이어 볼 레슨이 없으면 복습이 카드다
        <section className="desk">
          <Lead language={due.name} title={t('reviewTitle', { n: due.due.length })} href={reviewPath(due.id)} action="reviewStart" peek={peek}>
            {view.finished.length > 0 && <Finished view={view} />}
          </Lead>
          {moreDue.map((l) => (
            <Link key={l.id} href={reviewPath(l.id)} className="desk-row">
              <span className="desk-name">{t('reviewIn', { language: l.name, n: l.due.length })}</span>
              <span className="desk-go">{t('reviewStart')}</span>
            </Link>
          ))}
        </section>
      ) : (
        <Nothing view={view} />
      )}
      <section className="shelf">
        <h2>{t('pick')}</h2>
        <Scene each className="shelf-rows">
          {view.languages.map((l) => (
            <ShelfRow key={l.id} language={l} next={l.id !== now?.id || !now.seat.next} />
          ))}
        </Scene>
      </section>
    </div>
  )
}

const actionOf = (s: Seat) => (s.kind === 'next' ? 'openNext' : 'resume')

// 다시 보던 중이거나 막 끝냈으면 몇 번째 화면인지만으로는 왜 이 레슨인지 모른다
function Said({ seat }: { seat: Seat }) {
  const t = useTranslations('main')
  if (seat.kind === 'again') return <p>{t('again')}</p>
  return seat.finished === null ? null : <p>{t('finishedLesson', { round: seat.finished })}</p>
}

function Finished({ view }: { view: HomeView }) {
  const t = useTranslations('main')
  const total = view.finished.reduce((n, l) => n + l.total, 0)
  return <>{view.allDone ? t('allDone', { total }) : t('doneIn', { languages: view.finished.map((l) => l.name).join(', '), total })}</>
}

function Lead({ language, title, href, action, peek, children }: { language: string; title: string; href: string; action: 'resume' | 'openNext' | 'reviewStart'; peek: Peek | null; children: ReactNode }) {
  const t = useTranslations('main')
  return (
    <div className="lead" data-lead>
      <div className="lead-text">
        <h1>
          <span>{language}</span> {title}
        </h1>
        <div className="space-y-6">
          <div className="lead-foot">{children}</div>
          <Link href={href} className="btn btn-primary lead-go">
            <span className="sr-only">
              {language} {title}{' '}
            </span>
            {t(action)}
          </Link>
        </div>
      </div>
      {peek && (
        <div className="lead-code">
          {peek.kind === 'code' ? (
            <div className="min-w-0">
              {peek.files.length > 1 && (
                <p aria-hidden translate="no" className="lead-files">
                  {peek.files.map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </p>
              )}
              <CodePeek lines={peek.lines} from={peek.from} />
            </div>
          ) : (
            <blockquote className="lead-request">
              <InlineMarkdown source={peek.text} />
            </blockquote>
          )}
        </div>
      )}
    </div>
  )
}

// 이어 볼 레슨도 오늘 할 복습도 없는 날. 기록을 못 읽었으면 끝냈다고 말하지 않는다.
function Nothing({ view }: { view: HomeView }) {
  const t = useTranslations('main')
  const th = useTranslations('home')
  if (view.finished.length === 0)
    return (
      <header className="home-ask">
        <h1>{t('failedTitle')}</h1>
        <p>{t('failedText')}</p>
      </header>
    )
  return (
    <header className="home-ask">
      <h1>
        <Finished view={view} />
      </h1>
      <p>{t(view.allDone ? 'readAgain' : 'another')}</p>
      {view.nextAt ? <NextReview at={view.nextAt} /> : <p>{th('noReviewYet')}</p>}
    </header>
  )
}

function ShelfRow({ language: l, next }: { language: LanguageView; next: boolean }) {
  const t = useTranslations('main')
  const { upcoming } = l
  const inside = (
    <>
      <span className="shelf-name">{l.name}</span>
      <span className="shelf-at">{upcoming && (upcoming.kind === 'first' || next) && t(upcoming.kind === 'first' ? 'first' : 'nextLesson', { round: upcoming.name })}</span>
      <Progress language={l} />
    </>
  )
  return l.open ? (
    <Link href={learnPath(l.id)} className="shelf-row">
      {inside}
    </Link>
  ) : (
    <div className="shelf-row" data-soon>
      {inside}
    </div>
  )
}
