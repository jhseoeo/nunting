'use client'

import { DEFAULT_TIMEOUT_MS, reportOf } from '@prolang/runner'
import { useTranslations } from 'next-intl'
import { Places } from '@/learn/lines'
import { ShownPanel } from '@/learn/OutcomePanel'
import { PrepareStatus } from '@/runner/PrepareStatus'
import type { LastRun } from './LiveCode'

const text = 'max-h-56 overflow-auto font-mono'

// 줄바꿈 글자는 덩이 안에 남긴다. 복사해도 줄이 그대로 나뉜다.
const errorLines = (s: string) => s.split(/(?<=\n)/).map((line, i) => (
  <span key={i}>
    <Places text={line} />
  </span>
))

// 테스트를 돌린 글. 테스트마다의 결과 줄만 색이 다르고, 준비 줄(=== RUN)은 흐리다. 글자는 도구가 찍은 그대로다.
const lineLook = (line: string) => {
  const word = /^\s*(?:--- )?(PASS|FAIL|SKIP)\b/.exec(line)?.[1]
  return word === 'PASS' ? 'text-ok' : word === 'FAIL' ? 'text-alert' : word === 'SKIP' || line.startsWith('=== ') ? 'text-soft' : undefined
}
const reportLines = (s: string) => s.split(/(?<=\n)/).map((line, i) => (
  <span key={i} className={lineLook(line)}>
    <Places text={line} />
  </span>
))

// 출력 칸에 나오는 실행 결과. 나온 그대로 보여 준다: 컴파일 에러와 panic도 다듬지 않는다. 한두 줄짜리 짧은 결과는 크게 띄운다.
export function RunOutput({ busy, last }: { busy: boolean; last: LastRun | null }) {
  const w = useTranslations('write')
  if (!busy && !last) return null
  const outcome = last && 'outcome' in last.result ? last.result.outcome : null
  const stdout = outcome?.kind === 'executed' ? outcome.exec.stdout : ''
  const lines = stdout.trimEnd().split('\n')
  const short = lines.length <= 2 && lines.every((l) => [...l].length <= 16) && stdout.trim() !== ''
  return (
    <div className={`space-y-2 px-5 py-4 ${busy ? 'opacity-60' : ''}`}>
      {busy && <PrepareStatus />}
      {last && 'error' in last.result && <ShownPanel shown={last.result} />}
      {outcome?.kind === 'compile-error' && (
        <pre data-testid="run-text" translate="no" className={`${text} board-error`}>
          {errorLines(outcome.diagnostics.length > 0 ? outcome.diagnostics.map((d) => `${d.file}:${d.line}:${d.column}: ${d.code === 'unavailable-package' ? w('unavailablePackage', { pkg: d.pkg ?? '' }) : d.message}`).join('\n') : outcome.raw)}
        </pre>
      )}
      {outcome?.kind === 'executed' && (
        <>
          {(stdout || !outcome.exec.stderr) && (
            <pre data-testid="run-text" translate="no" className={`${text} whitespace-pre ${short ? 'board-short' : 'text-[15px] leading-[1.7] font-medium'}`}>
              {stdout || ' '}
            </pre>
          )}
          {outcome.exec.stderr && (
            <pre translate="no" className={`${text} board-error`}>
              {errorLines(outcome.exec.stderr)}
            </pre>
          )}
        </>
      )}
      {outcome?.kind === 'tested' && (
        <pre data-testid="run-text" data-passed={outcome.allPassed} translate="no" className="max-h-72 overflow-auto font-mono text-[14px] leading-[1.65] font-medium whitespace-pre-wrap">
          {reportLines(reportOf(outcome) || ' ')}
        </pre>
      )}
      {(outcome?.kind === 'executed' || outcome?.kind === 'tested') && (
        <>
          {outcome.exec.timedOut && <p className="text-[15px] text-board-alert">{w('timedOut', { seconds: DEFAULT_TIMEOUT_MS / 1000 })}</p>}
          {outcome.exec.truncated && <p className="text-[15px] text-board-alert">{w('truncated')}</p>}
        </>
      )}
    </div>
  )
}
