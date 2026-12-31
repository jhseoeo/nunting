'use client'

import { useState } from 'react'
import type { ProblemView } from '@/content/views'
import { Markdown } from '@/markdown/Markdown'
import { CardExample } from './CardExample'
import { useCombo } from './combo'
import { Folds } from './Folds'
import { Predict } from './Predict'
import { useKeepCard } from './recall'
import { TryCard } from './TryCard'
import { Workspace } from './Workspace'

// 설명 카드. 보기가 있으면(predict) 답을 먼저 고르고, 카드의 글은 고른 뒤에 나온다. 여는 글(intro)은 그 전에도 보인다. 고른 것은 답으로 기록하지 않고 보던 자리와 함께만 남긴다(kept). 해 볼 것이 있으면(tries) TryCard다.
export function CardStep({ view, kept }: { view: Extract<ProblemView, { type: 'card' }>; kept?: number }) {
  const [picked, setPicked] = useState<number | null>(kept !== undefined && view.predict && kept < view.predict.choices.length ? kept : null)
  const keep = useKeepCard()
  const { report } = useCombo()
  const { predict } = view
  if (predict) {
    function pick(i: number) {
      setPicked(i)
      keep(view.id, i)
      report(i === predict!.answer ? 'correct' : 'wrong', 'step')
    }
    return <Predict code={view.example} intro={view.intro} {...predict} explanation={view.prompt} figure={view.figure} values={view.values} folds={view.folds} picked={picked} onPick={pick} />
  }
  if (view.tries) return <TryCard view={view} kept={kept} />
  return (
    <Workspace code={<CardExample view={view} />}>
      <Markdown source={view.prompt} />
      <Folds folds={view.folds} />
    </Workspace>
  )
}
