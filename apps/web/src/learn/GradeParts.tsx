'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { Stamp } from '@/components/Stamp'
import { Markdown } from '@/markdown/Markdown'
import type { LearnedEvent } from '@/mastery/learned'
import { dexPath } from '@/paths'
import { useLanguage } from './LanguageProvider'

// 서버가 채점하는 단계(리뷰, 조건 쓰기)가 같이 쓰는 조각. 문구는 review 네임스페이스에 있다.

// 이 코드(또는 이번 일)를 시킨 요청.
export function RequestPanel({ request }: { request: string }) {
  const t = useTranslations('review')
  return (
    // 요청은 라벨 없이 따옴표 인용으로 둔다. 무엇의 요청인지는 지문 첫 문장이 말한다. 화면 낭독기용 이름만 붙인다.
    <blockquote data-request aria-label={t('request')} className="quote text-[21px] font-bold">
      <Markdown source={request} />
    </blockquote>
  )
}

type Unauthorized = { error: 'E_UNAUTHORIZED' }

// 채점·정답 보기 서버 액션 부르기. 로그인이 풀렸으면 다시 로그인할 링크를, 실패하면 다시 하라는 안내를 띄운다.
export function useGradeSubmit() {
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState<'grade' | 'reveal' | null>(null)
  const [expiredNext, setExpiredNext] = useState<string | null>(null)

  async function submit<R extends object>(call: () => Promise<R | Unauthorized>, onResult: (r: R) => void, kind: 'grade' | 'reveal' = 'grade') {
    setSubmitting(true)
    setFailed(null)
    setExpiredNext(null)
    try {
      const r = await call()
      if ('error' in r) setExpiredNext(window.location.pathname + window.location.search)
      else onResult(r as R)
    } catch {
      setFailed(kind)
    } finally {
      setSubmitting(false)
    }
  }

  return { submitting, failed, expiredNext, submit }
}

export function GradeAlerts({ failed, expiredNext }: { failed: 'grade' | 'reveal' | null; expiredNext: string | null }) {
  const t = useTranslations('review')
  return (
    <>
      {failed && (
        <p role="alert" className="text-[15px] font-semibold text-alert">
          {t(failed === 'reveal' ? 'revealError' : 'error')}
        </p>
      )}
      {expiredNext && (
        <p role="alert" className="text-[15px] font-semibold text-alert">
          {t('sessionExpired')}{' '}
          {/* 이 탭을 떠나면 쓰던 글이 사라진다. 새 탭에서 로그인하고 돌아와 다시 제출한다. */}
          <Link href={`/login?next=${encodeURIComponent(expiredNext)}`} target="_blank" className="underline">
            {t('login')}
          </Link>
        </p>
      )}
    </>
  )
}

// 이번 채점으로 도감이 바뀐 함정.
export function LearnedBanner({ learned }: { learned: LearnedEvent[] }) {
  const t = useTranslations('review')
  const language = useLanguage()
  if (learned.length === 0) return null
  return (
    <p data-learned className="text-[15px] text-soft">
      {learned.map((l) => (
        <span key={l.pitfallId}>{t(`learned.${l.event}`, { name: l.name })}. </span>
      ))}
      <Link href={dexPath(language)} className="underline underline-offset-4 hover:text-ink">
        {t('learned.open')}
      </Link>
    </p>
  )
}

// 채점 뒤 고쳐 쓰는 동안: 남은 것, 다시 제출, 답 보기. 정답을 열면 사라진다.
export function RewriteBar({
  left,
  note,
  settled,
  submitting,
  canSubmit,
  onSubmit,
  onReveal,
  examples,
  children,
}: {
  left: string[]
  note?: string | undefined // 남은 것을 찾는 데 도움이 될 말
  settled: boolean
  submitting: boolean
  canSubmit: boolean
  onSubmit: () => void
  onReveal: () => void
  examples?: ReactNode // 받은 코드가 언제 어긋나는지 (MissExamples)
  children: ReactNode
}) {
  const t = useTranslations('review')
  return (
    <div data-rewrite className="space-y-4">
      {left.length > 0 && <p className="text-headline-md tabular-nums">{left.join(', ')}</p>}
      {note && (
        <p data-feedback className="text-[16px]">
          {note}
        </p>
      )}
      {settled && <p className="text-[15px] text-soft">{t('rewrite.firstOnly')}</p>}
      {examples}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!canSubmit || submitting} onClick={onSubmit} className="btn btn-primary">
          {submitting ? t('submitting') : t('rewrite.submit')}
        </button>
        <button type="button" disabled={submitting} onClick={onReveal} className="btn">
          {t('rewrite.reveal')}
        </button>
        {children}
      </div>
    </div>
  )
}

// 점수판. 채점기가 줄과 지시를 따로 판정하므로 줄 찾기와 지시 쓰기가 절반씩이고, 둘을 다 맞히면 한판이다.
// line, said: 다 맞혔으면 true, 일부만 맞혔으면 "1/2" 같은 글자.
export function Score({ line, said }: { line: boolean | string; said: boolean | string }) {
  const t = useTranslations('review.score')
  const both = line === true && said === true
  const cell = (got: boolean | string, name: 'line' | 'said') => (
    <div data-got={got === true || undefined}>
      {got === true ? <b>{t('half')}</b> : null}
      <span>
        {t(name)}
        {typeof got === 'string' && ` ${got}`}
      </span>
    </div>
  )
  return (
    <div className="space-y-2">
      <div className="relative">
        <div data-score className="score">
          {cell(line, 'line')}
          {cell(said, 'said')}
        </div>
        {both && <Stamp word={t('win')} slam className="absolute top-1/2 left-1/2 -mt-[52px] -ml-[52px] w-[104px] sm:-mt-[68px] sm:-ml-[68px] sm:w-[136px]" />}
      </div>
      <p className={`text-[15px] text-soft ${both ? 'pt-6' : ''}`}>{t('rule')}</p>
    </div>
  )
}
