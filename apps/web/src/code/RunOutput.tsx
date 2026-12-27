'use client'

import { DEFAULT_TIMEOUT_MS } from '@prolang/runner'
import { useTranslations } from 'next-intl'
import { ShownPanel } from '@/learn/OutcomePanel'
import { PrepareStatus } from '@/runner/PrepareStatus'
import type { LastRun } from './LiveCode'

// 코드 바로 밑의 실행 결과. 나온 그대로 보여 준다: 컴파일 에러와 panic도 다듬지 않는다.
// 제목이 어느 코드로 돌린 것인지 말한다: 고친 코드, 처음 코드(돌린 뒤에 고쳤을 때), 그 밖에는 그냥 실행 결과.
export function RunOutput({ busy, last, edited }: { busy: boolean; last: LastRun | null; edited: boolean }) {
  const t = useTranslations('live')
  const w = useTranslations('write')
  if (!busy && !last) return null
  const outcome = last && 'outcome' in last.result ? last.result.outcome : null
  return (
    <figure data-run-output aria-live="polite" className="overflow-hidden rounded-lg border border-rule bg-surface">
      <figcaption className="border-b border-rule px-3 py-1 text-code-sm text-graphite">{busy ? t('running') : t(last!.edited ? 'outputEdited' : edited ? 'outputOriginal' : 'output')}</figcaption>
      <div className={`space-y-2 px-4 py-3 ${busy ? 'opacity-60' : ''}`}>
        {busy && <PrepareStatus />}
        {last && 'error' in last.result && <ShownPanel shown={last.result} />}
        {outcome?.kind === 'compile-error' && (
          <pre data-testid="run-text" translate="no" className="max-h-80 overflow-auto font-mono text-code-sm whitespace-pre-wrap text-red-pen">
            {outcome.diagnostics.length > 0 ? outcome.diagnostics.map((d) => `${d.file}:${d.line}:${d.column}: ${d.code === 'unavailable-package' ? w('unavailablePackage', { pkg: d.pkg ?? '' }) : d.message}`).join('\n') : outcome.raw}
          </pre>
        )}
        {outcome?.kind === 'executed' && (
          <>
            {(outcome.exec.stdout || !outcome.exec.stderr) && (
              <pre data-testid="run-text" translate="no" className="max-h-80 overflow-auto font-mono text-code-sm whitespace-pre">
                {outcome.exec.stdout || ' '}
              </pre>
            )}
            {outcome.exec.stderr && (
              <pre translate="no" className="max-h-80 overflow-auto font-mono text-code-sm whitespace-pre-wrap text-red-pen">
                {outcome.exec.stderr}
              </pre>
            )}
            {outcome.exec.timedOut && <p className="text-sm text-red-pen">{w('timedOut', { seconds: DEFAULT_TIMEOUT_MS / 1000 })}</p>}
            {outcome.exec.truncated && <p className="text-sm text-red-pen">{w('truncated')}</p>}
          </>
        )}
      </div>
    </figure>
  )
}
