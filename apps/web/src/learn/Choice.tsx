'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { Stamp } from '@/components/Stamp'
import { Markdown } from '@/markdown/Markdown'

// 한 번 고르면 잠기는 객관식 (출력 예측 퀴즈, 리뷰의 "이 코드는 무엇을 하나?").
export type ChoiceResult = 'correct' | 'wrong' | 'answer' | 'none'

export function choiceResult(i: number, picked: number | null, answer: number): ChoiceResult {
  if (picked === null) return 'none'
  if (i === answer) return i === picked ? 'correct' : 'answer'
  return i === picked ? 'wrong' : 'none'
}

// 보기 하나가 흰 매트 한 장이다. 오른쪽 점선이 도장 찍을 자리이고, 맞히면 거기에 한판 도장이 찍힌다. 판정은 늘 낱말로도 알린다.
// 고른 뒤 결과는 data-result로도 알린다 (e2e 훅).
export function ChoiceButton({
  result,
  locked,
  onPick,
  stamp,
  className = '',
  children,
}: {
  result: ChoiceResult
  locked: boolean
  onPick: () => void
  stamp?: string // 맞혔을 때 찍을 낱말. 문제 하나를 통째로 맞힌 것이 아니면 한판 대신 이것을 찍는다
  className?: string
  children: ReactNode
}) {
  const t = useTranslations('quiz')
  const win = useTranslations('review.score')('win')
  const tag = result === 'correct' || result === 'answer' ? t('answerTag') : result === 'wrong' ? t('mineTag') : null
  return (
    <button
      type="button"
      disabled={locked}
      data-result={result}
      onClick={onPick}
      className={`mat-choice ${className}`}
    >
      <span className="min-w-0 overflow-x-auto">{children}</span>
      <span className="flex shrink-0 items-center gap-3">
        {tag && <span className={`text-label-md ${result === 'wrong' ? '' : 'text-seal'} ${result === 'correct' ? 'mr-9' : ''}`}>{tag}</span>}
        <span aria-hidden className="spot" />
      </span>
      {result === 'correct' && <Stamp word={stamp ?? win} slam />}
    </button>
  )
}

// 고른 뒤의 맞았다/틀렸다와 해설. children은 해설 앞에 둘 그림.
export function ChoiceFeedback({ correct, explanation, children, ...props }: { correct: boolean; explanation: string } & ComponentProps<'div'>) {
  const t = useTranslations('quiz')
  return (
    <div {...props} className="space-y-3">
      <p className={`text-headline-md ${correct ? 'text-seal' : ''}`}>{correct ? t('correct') : t('wrong')}</p>
      {children}
      <Markdown source={explanation} />
    </div>
  )
}
