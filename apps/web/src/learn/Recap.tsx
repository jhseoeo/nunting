'use client'

import { useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { Stamp } from '@/components/Stamp'
import { InlineMarkdown } from '@/markdown/Markdown'
import type { StepOutcome } from '@/progress/results'
import type { ComboResult } from './combo'
import type { RoundStep } from './RoundSession'

export type RecapRow = { step: RoundStep; outcome: Partial<StepOutcome> | null; opened: boolean; names: string[] }

// 끝 화면의 문제 목록. 줄을 누르면 그 문제로 돌아간다. 답을 열지 않은 문제는 밑구조 이름이 힌트라서 적지 않는다.
export function Recap({ rows, onOpen, focusRef, focusId }: { rows: RecapRow[]; onOpen: (row: RecapRow) => void; focusRef: Ref<HTMLButtonElement>; focusId: string | null }) {
  const t = useTranslations('round')
  const tr = useTranslations('review')
  return (
    <ol data-recap className="border-t-2 border-ink">
      {rows.map((row) => {
        const { step, outcome, opened, names } = row
        return (
          <li key={step.id} data-recap-id={step.id} className="border-b border-rule">
            <button ref={step.id === focusId ? focusRef : undefined} type="button" onClick={() => onOpen(row)} className="recap-row">
              <span className="min-w-0 flex-1">
                <span data-recap-label className="block text-[17px] font-semibold">
                  <InlineMarkdown source={step.label} />
                </span>
                <span data-recap-topic className="flex flex-wrap gap-x-3 text-[15px] text-soft">
                  <span>{t(step.does ? 'stepType.does' : `stepType.${step.type}`)}</span>
                  {opened && names.length > 0 && <span>{names.join(', ')}</span>}
                </span>
              </span>
              {/* 맞음 도장이 같은 낱말을 말하니 글자는 읽어 주는 데만 남긴다. 한판은 유도 말이라 맞음을 옆에 적는다. */}
              <span data-recap-result className={outcome?.result === 'correct' && step.type !== 'review' ? 'sr-only' : 'shrink-0'}>
                {!outcome && opened ? <span className="text-soft">{t('result.ungraded')}</span> : <StepResult r={outcome?.result} fixed={outcome?.fixed} clean={outcome?.clean} />}
              </span>
              {outcome?.result === 'correct' ? <Stamp word={step.type === 'review' ? tr('score.win') : tr('verdict.correct')} /> : <span aria-hidden className="spot" />}
              <span data-recap-action className="w-20 shrink-0 text-right text-[15px] underline underline-offset-4 max-sm:hidden">
                {t(opened ? 'recap.again' : 'recap.solve')}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

// clean: 고칠 것 없는 코드에 지적을 남겼으면 "거의" 대신 어떤 문제였는지 적는다.
export function StepResult({ r, fixed, clean }: { r?: ComboResult; fixed?: boolean; clean?: true }) {
  const t = useTranslations('round')
  return (
    <span className={r === 'correct' ? 'font-bold text-mat' : r === 'wrong' || r === 'partial' ? 'font-bold' : 'text-soft'}>
      {t(`result.${clean && r === 'partial' ? 'clean' : (r ?? 'skipped')}`)}
      {fixed && <span className="font-normal text-soft">, {t('fixed')}</span>}
    </span>
  )
}
