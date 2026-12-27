'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CodeView } from '@/code/CodeView'
import type { CodeFileView } from '@/code/highlight'
import { Markdown } from '@/markdown/Markdown'
import { Output } from './CardExample'
import { ChoiceButton, ChoiceFeedback, choiceResult } from './Choice'
import { Workspace } from './Workspace'

// 출력을 먼저 고르고, 고르면 코드 밑에 실행 결과가, 보기 밑에 한두 문장이 나온다. 설명 카드와 출력 예측이 같이 쓴다.
export function Predict({
  code,
  intro,
  choices,
  answer,
  explanation,
  picked,
  onPick,
  children,
}: {
  code: CodeFileView[]
  intro?: string
  choices: string[]
  answer: number
  explanation: string
  picked: number | null
  onPick: (i: number) => void
  children?: ReactNode
}) {
  const t = useTranslations('quiz')
  return (
    <Workspace
      code={
        <>
          {code.map((f) => (
            <CodeView key={f.name} file={f} />
          ))}
          {picked !== null && <Output text={choices[answer]!} />}
        </>
      }
    >
      {intro && <Markdown source={intro} />}
      <p className="font-semibold">{t('question')}</p>
      <div className="border-t border-rule">
        {choices.map((c, i) => (
          <ChoiceButton key={i} result={choiceResult(i, picked, answer)} locked={picked !== null} onPick={() => onPick(i)}>
            <span data-choice translate="no" className="block whitespace-pre font-mono text-sm">
              {c}
            </span>
          </ChoiceButton>
        ))}
      </div>
      {picked !== null && <ChoiceFeedback data-outcome role="status" correct={picked === answer} explanation={explanation} />}
      {children}
    </Workspace>
  )
}
