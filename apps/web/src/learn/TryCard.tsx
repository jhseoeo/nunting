'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LiveCode, sourceOf } from '@/code/LiveCode'
import type { ProblemView } from '@/content/views'
import { Markdown } from '@/markdown/Markdown'
import { useCombo } from './combo'
import { PointLines, type LineRange } from './lines'
import { triesBeforeText, triesDone, type TryRun } from './tries'
import { Workspace } from './Workspace'

// 직접 돌리고 고쳐 보는 설명 카드. 여는 글(intro)과 할 일은 처음부터 다 보이고, 카드의 글은 해 본 뒤에 나온다(triesBeforeText).
// 다 하기 전에는 실행이, 다 하면 다음이 주 버튼이다. 안 하고 넘어가도 된다.
export function TryCard({ view }: { view: Extract<ProblemView, { type: 'card' }> }) {
  const t = useTranslations('try')
  const live = useTranslations('live')
  const { report } = useCombo()
  const file = view.example[0]!
  const tries = view.tries!
  const [done, setDone] = useState(0)
  const [stuck, setStuck] = useState(false) // 돌렸는데 컴파일되지 않았고, 그게 시킨 일도 아니다
  const [pointed, setPointed] = useState<LineRange | null>(null)
  function onRun(run: TryRun) {
    const n = triesDone(tries, done, sourceOf(file), view.expectedOutput, run)
    setStuck(run.outcome.kind === 'compile-error' && n === done)
    setDone(n)
    if (n === tries.length && done < n) report('correct', 'step')
  }
  return (
    <PointLines value={setPointed}>
      <Workspace code={<LiveCode file={file} pointed={pointed} primary={done < tries.length} onRun={onRun} />}>
        {view.intro && <Markdown source={view.intro} />}
        <ol data-tries className="border-t border-rule">
          {tries.map((x, i) => (
            <li key={i} data-done={i < done || undefined} aria-current={i === done ? 'step' : undefined} className="flex items-baseline gap-4 border-b border-rule py-3">
              <div className={`min-w-0 flex-1 space-y-2 ${i === done ? 'font-semibold' : 'text-graphite'}`}>
                <p>{t(x.do, { line: 'line' in x ? x.line : 0, run: live('run'), reset: live('reset') })}</p>
                {x.do === 'replace' && (
                  <pre translate="no" className="overflow-x-auto font-mono text-code-sm">
                    {x.with.trim()}
                  </pre>
                )}
              </div>
              {i < done && <span className="shrink-0 text-label-md text-jade">{t('done')}</span>}
            </li>
          ))}
        </ol>
        <div role="status" className="space-y-6">
          {stuck && <p className="text-sm text-graphite">{t('stuck', { reset: live('reset') })}</p>}
          {done >= triesBeforeText(tries) && (
            <div data-try-text>
              <Markdown source={view.prompt} />
            </div>
          )}
        </div>
      </Workspace>
    </PointLines>
  )
}
