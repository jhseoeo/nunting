'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LiveCode, sourceOf } from '@/code/LiveCode'
import { Check } from '@/components/Check'
import type { ProblemView } from '@/content/views'
import { Markdown } from '@/markdown/Markdown'
import { Mats } from './Choice'
import { useCombo } from './combo'
import { Folds } from './Folds'
import { PointLines, useFileNav } from './lines'
import { useKeepCard } from './recall'
import { triesBeforeText, triesDone, type TryRun } from './tries'
import { Workspace } from './Workspace'

// 직접 돌리고 고쳐 보는 설명 카드. 여는 글(intro)과 할 일은 처음부터 다 보이고, 카드의 글은 해 본 뒤에 나온다(triesBeforeText).
// 다 하기 전에는 실행이, 다 하면 다음이 주 버튼이다. 안 하고 넘어가도 된다.
// kept: 나갔다 오기 전에 해 본 개수.
export function TryCard({ view, kept = 0 }: { view: Extract<ProblemView, { type: 'card' }>; kept?: number }) {
  const t = useTranslations('try')
  const live = useTranslations('live')
  const { report } = useCombo()
  const keep = useKeepCard()
  const file = view.example[0]!
  const tries = view.tries!
  const [done, setDone] = useState(Math.min(kept, tries.length))
  const [stuck, setStuck] = useState(false) // 돌렸는데 컴파일되지 않았고, 그게 시킨 일도 아니다
  const nav = useFileNav(view.example)
  function onRun(run: TryRun) {
    const n = triesDone(tries, done, sourceOf(file), view.expectedOutput, run)
    setStuck(run.outcome.kind === 'compile-error' && n === done)
    setDone(n)
    if (n > done) keep(view.id, n)
    if (n === tries.length && done < n) report('correct', 'step')
  }
  return (
    <PointLines value={nav.point}>
      <Workspace code={<LiveCode files={[file]} nav={nav} primary={done < tries.length} onRun={onRun} values={view.values} />}>
        {view.intro && <Markdown source={view.intro} />}
        <Folds folds={view.folds} />
        <Mats over={done === tries.length}>
          <ol data-tries className="space-y-2">
            {tries.map((x, i) => (
              <li key={i} data-done={i < done || undefined} aria-current={i === done ? 'step' : undefined} className="mat-choice">
                <div className={`min-w-0 flex-1 space-y-2 ${i === done ? 'font-bold' : 'text-soft'}`}>
                  <p>{t(x.do, { line: 'line' in x ? x.line : 0, run: live('run'), reset: live('reset') })}</p>
                  {x.do === 'replace' && (
                    <pre translate="no" className="overflow-x-auto font-mono text-[15px] text-ink">
                      {x.with.trim()}
                    </pre>
                  )}
                </div>
                {/* 누르는 칸이 아니라서 빈 동그라미를 미리 그리지 않는다 */}
                {i < done && (
                  <span data-done className="flex shrink-0 items-center gap-2.5 text-label-md text-ok">
                    {t('done')}
                    <Check pop />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Mats>
        <div role="status" className="space-y-6 empty:hidden">
          {stuck && <p className="text-soft">{t('stuck', { reset: live('reset') })}</p>}
          {done >= triesBeforeText(tries) && (
            <div data-try-text className="space-y-6">
              <Markdown source={view.prompt} />
              <Folds folds={view.folds} after />
            </div>
          )}
        </div>
      </Workspace>
    </PointLines>
  )
}
