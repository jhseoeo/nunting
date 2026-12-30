'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { LiveCode } from '@/code/LiveCode'
import type { CodeValue } from '@/code/Values'
import type { CodeFileView } from '@/code/highlight'
import { InlineMarkdown, Markdown } from '@/markdown/Markdown'
import type { FigureView } from '@/content/figure'
import type { FoldView } from '@/content/folds'
import { Figure } from './Figure'
import { Folds } from './Folds'
import { ChoiceButton, ChoiceFeedback, choiceResult, Mats } from './Choice'
import { PlaceLinks, PointLines, useFileNav } from './lines'
import { Workspace } from './Workspace'

// 출력이나 무엇을 하는 코드인지(does, 질문을 따로 적었으면 question)를 고르면 보기 밑에 설명이 나온다. 코드는 고르기 전에도 돌리고 고칠 수 있고, 안 돌려 봤으면 고를 때 돌린다. 설명 카드와 출력 예측이 같이 쓴다.
export function Predict({
  code,
  intro,
  does = false,
  question,
  choices,
  answer,
  explanation,
  figure,
  values,
  folds,
  picked,
  onPick,
  children,
}: {
  code: CodeFileView[]
  intro?: string
  does?: boolean
  question?: string
  choices: string[]
  answer: number
  explanation: string
  figure?: FigureView
  values?: CodeValue[] | undefined
  folds?: FoldView[]
  picked: number | null
  onPick: (i: number) => void
  children?: ReactNode
}) {
  const t = useTranslations('quiz')
  const [edited, setEdited] = useState(false) // 그림은 처음 코드의 값이라 고친 코드에서는 숨긴다
  const nav = useFileNav(code)
  const drawn = figure && !edited && <Figure figure={figure} read={values !== undefined} />
  const after = figure && ['map', 'cases', 'slice'].includes(figure.kind) // 글이 짧은 카드는 글 다음에 그림이다. 나머지는 글이 길어 그림이 화면 밖으로 밀리니 앞에 둔다
  return (
    <PointLines value={nav.point}>
      <Workspace
        code={
          <PlaceLinks nav={nav}>
            <LiveCode files={code} nav={nav} answered={picked !== null} values={values} onEdit={(files) => setEdited(files !== null)} />
          </PlaceLinks>
        }
      >
        {intro && <Markdown source={intro} />}
        <Folds folds={folds} />
        <Mats over={picked !== null} className="space-y-4">
          <p className="text-headline-md [&_code]:text-[0.86em]">{question ? <InlineMarkdown source={question} /> : t(does ? 'doesQuestion' : 'question')}</p>
          <div className="space-y-2">
            {choices.map((c, i) => (
              <ChoiceButton key={i} result={choiceResult(i, picked, answer)} locked={picked !== null} onPick={() => onPick(i)}>
                {/* 폰에서는 줄이고 접는다. 옆으로 넘치면 끝이 잘린 줄로 보인다 */}
                {does ? (
                  <InlineMarkdown source={c} />
                ) : (
                  <span data-choice translate="no" className="block whitespace-pre font-mono text-[17px] leading-[1.55] font-bold max-sm:text-[14px] max-sm:whitespace-pre-wrap max-sm:wrap-anywhere">
                    {c}
                  </span>
                )}
              </ChoiceButton>
            ))}
          </div>
        </Mats>
        {picked !== null && <ChoiceFeedback data-outcome role="status" correct={picked === answer} explanation={explanation}>{drawn && !after && <div className="py-3">{drawn}</div>}</ChoiceFeedback>}
        {picked !== null && after && drawn}
        {picked !== null && <Folds folds={folds} after />}
        {children}
      </Workspace>
    </PointLines>
  )
}
