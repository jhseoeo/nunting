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

// 답을 고르거나 해 볼 일이 있는 파란 매트. 다 했으면(over) 바탕과 톱니를 걷어서 밑의 설명이 먼저 보이게 한다.
export function Mats({ over, className = '', children }: { over: boolean; className?: string; children: ReactNode }) {
  return (
    <div data-over={over || undefined} className={`mats ${over ? '' : 'on-mat teeth-top teeth-bottom'} ${className}`}>
      {children}
    </div>
  )
}

// 보기 하나가 흰 매트 한 장이다. 오른쪽 점선이 도장 찍을 자리이고, 맞히면 거기에 정답 도장이 찍힌다. 판정은 늘 낱말로도 알린다.
// 고른 뒤 결과는 data-result로도 알린다 (e2e 훅).
export function ChoiceButton({
  result,
  locked,
  onPick,
  className = '',
  children,
}: {
  result: ChoiceResult
  locked: boolean
  onPick: () => void
  className?: string
  children: ReactNode
}) {
  const t = useTranslations('quiz')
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
        {tag && <span className={result === 'correct' ? 'sr-only' : `text-label-md ${result === 'wrong' ? '' : 'text-mat'}`}>{tag}</span>}
        <span aria-hidden className="spot" />
      </span>
      {result === 'correct' && <Stamp word={t('answerTag')} slam />}
    </button>
  )
}

// 고른 뒤의 맞았다/틀렸다와 해설. children은 해설 앞에 둘 그림.
export function ChoiceFeedback({ correct, explanation, children, ...props }: { correct: boolean; explanation: string } & ComponentProps<'div'>) {
  const t = useTranslations('quiz')
  return (
    <div {...props} className="space-y-3">
      <p className={`text-headline-md ${correct ? 'text-mat' : ''}`}>{correct ? t('correct') : t('wrong')}</p>
      {children}
      <Markdown source={explanation} />
    </div>
  )
}
