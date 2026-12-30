'use client'

import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { CodeView } from '@/code/CodeView'
import { LiveCode } from '@/code/LiveCode'
import type { CodeValue } from '@/code/Values'
import type { CodeFileView } from '@/code/highlight'
import { InlineMarkdown, Markdown } from '@/markdown/Markdown'
import type { FigureView } from '@/content/figure'
import { Figure } from './Figure'
import { Output } from './CardExample'
import { ChoiceButton, ChoiceFeedback, choiceResult, Mats } from './Choice'
import { PointLines, type LineRange } from './lines'
import { Workspace } from './Workspace'

// 출력이나 무엇을 하는 코드인지(does)를 고르면 보기 밑에 설명이 나온다. 코드는 고르기 전에도 돌리고 고칠 수 있고, 안 돌려 봤으면 고를 때 돌린다. 설명 카드와 출력 예측이 같이 쓴다.
export function Predict({
  code,
  intro,
  does = false,
  choices,
  answer,
  output = choices[answer]!,
  explanation,
  figure,
  values,
  picked,
  onPick,
  children,
}: {
  code: CodeFileView[]
  intro?: string
  does?: boolean
  choices: string[]
  answer: number
  output?: string
  explanation: string
  figure?: FigureView
  values?: CodeValue[] | undefined
  picked: number | null
  onPick: (i: number) => void
  children?: ReactNode
}) {
  const t = useTranslations('quiz')
  const [edited, setEdited] = useState(false) // 그림은 처음 코드의 값이라 고친 코드에서는 숨긴다
  const [pointed, setPointed] = useState<LineRange | null>(null)
  const drawn = figure && !edited && <Figure figure={figure} read={values !== undefined} />
  const after = figure && ['map', 'cases', 'slice'].includes(figure.kind) // 글이 짧은 카드는 글 다음에 그림이다. 나머지는 글이 길어 그림이 화면 밖으로 밀리니 앞에 둔다
  return (
    <PointLines value={setPointed}>
      <Workspace
        code={
          code.length === 1 ? (
            <LiveCode file={code[0]!} pointed={pointed} answered={picked !== null} values={values} onEdit={(content) => setEdited(content !== null)} />
          ) : (
            <>
              {code.map((f) => (
                <CodeView key={f.name} file={f} />
              ))}
              {picked !== null && <Output text={output} />}
            </>
          )
        }
      >
        {intro && <Markdown source={intro} />}
        <Mats over={picked !== null} className="space-y-4">
          <p className="text-headline-md">{t(does ? 'doesQuestion' : 'question')}</p>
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
        {children}
      </Workspace>
    </PointLines>
  )
}
