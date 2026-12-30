'use client'

import { editorSetup } from '@/code/editorSetup'
import { useSyntax } from '@/code/editorSyntax'
import type { RunOutcome, SourceFile, TestOutcome } from '@prolang/runner'
import CodeMirror from '@uiw/react-codemirror'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ProblemView } from '@/content/views'
import { Check } from '@/components/Check'
import { Markdown } from '@/markdown/Markdown'
import { Folds } from './Folds'
import { recordAttemptAction } from '@/progress/actions'
import { useCombo } from './combo'
import { useRunKey } from '@/runner/useRunKey'
import { ShownPanel, type Shown } from './OutcomePanel'
import { PrepareStatus } from '@/runner/PrepareStatus'
import { useRunner } from '@/runner/RunnerProvider'
import { useLanguage } from './LanguageProvider'
import { Workspace } from './Workspace'

// 쓰기 문제: 브라우저에서 실행하고 숨긴 테스트로 채점한다 (설계 3.4, 4.3).
export function WriteStep({ view }: { view: Extract<ProblemView, { type: 'write' }> }) {
  const language = useLanguage()
  const syntax = useSyntax(language)
  const t = useTranslations('write')
  const live = useTranslations('live')
  const win = useTranslations('review')('verdict.correct')
  const { runner, prepare } = useRunner()
  const [files, setFiles] = useState<SourceFile[]>(view.starter)
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState<Shown>(null)
  const [explain, setExplain] = useState(false)
  const [graded, setGraded] = useState(false)
  const busyRef = useRef(false)
  const [passed, setPassed] = useState(false)
  const { report } = useCombo()

  // 다른 화면으로 가면 진행 중인 실행을 멈춘다.
  useEffect(
    () => () => {
      if (busyRef.current) runner.cancel()
    },
    [runner],
  )

  async function start(call: () => Promise<RunOutcome | TestOutcome>, tested = false) {
    prepare()
    busyRef.current = true
    setBusy(true)
    try {
      const r = await call()
      if (r.kind === 'cancelled') return
      setShown({ outcome: r })
      // "테스트" 결과만 시도로 남긴다. 실행기 오류(받기 실패 등)는 남기지 않는다.
      if (tested && (r.kind === 'tested' || r.kind === 'compile-error')) {
        setGraded(true)
        const result = r.kind === 'tested' && r.allPassed ? 'correct' : 'wrong'
        // 콤보는 처음 통과할 때만 올린다. 실패한 채점은 코드를 고쳐 가는 과정이라 콤보를 끊지 않고 단계 결과로만 남긴다.
        // 한 번 통과했으면 그 뒤에 고치다 실패해도 통과로 둔다.
        if (!passed) report(result, result === 'correct' ? undefined : 'step')
        recordAttemptAction({ language, problemId: view.id, result }).catch((e: unknown) => console.warn('attempt not saved', e))
      }
      if (r.kind === 'tested' && r.allPassed) {
        setExplain(true)
        setPassed(true)
      }
    } catch (e) {
      setShown({ error: e })
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const root = useRef<HTMLDivElement>(null)
  useRunKey(root, () => void (busyRef.current || start(() => runner.run(files))))

  const file = files[active] ?? files[0]
  const name = file?.name ?? ''
  const extensions = useMemo(() => [editorSetup(name, live('editor', { file: name })), syntax], [name, live, syntax])
  return (
    <Workspace
      code={
        <div ref={root} translate="no" className="min-w-0">
          {/* 파일이 하나면 읽기 화면의 코드 패널과 같은 파일 이름 줄, 여럿일 때만 탭 */}
          {files.length === 1 ? (
            <p className="px-5 pb-1 font-mono text-code-sm text-soft">{files[0]!.name}</p>
          ) : (
            <div className="flex flex-wrap gap-2 px-5 pb-2">
              {files.map((f, i) => (
                <button
                  key={f.name}
                  type="button"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                  className="file-tab"
                >
                  {f.name}
                </button>
              ))}
            </div>
          )}
          {file && (
            <CodeMirror
              value={file.content}
              onChange={(content) => setFiles((fs) => fs.map((f, i) => (i === active ? { ...f, content } : f)))}
              // 구성은 LiveCode와 같다(editorSetup). 라이브러리가 따로 얹는 것은 모두 끈다.
              extensions={extensions}
              theme="none"
              basicSetup={false}
              indentWithTab={false}
              minHeight="24rem"
              className="cm-live"
            />
          )}
        </div>
      }
    >
      <Markdown source={view.prompt} />
      <Folds folds={view.folds} />
      <PrepareStatus />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => start(() => runner.run(files))} className="btn">
          {t('run')}
        </button>
        <button type="button" disabled={busy} onClick={() => start(() => runner.test(files, view.tests), true)} className={`btn ${passed ? '' : 'btn-primary'}`}>
          {t('grade')}
        </button>
        {busy && (
          <button type="button" onClick={() => runner.cancel()} className="btn">
            {t('stop')}
          </button>
        )}
      </div>
      <div aria-live="polite" className="space-y-6">
        {busy && <p className="text-[15px] text-soft">{t('running')}</p>}
        <ShownPanel shown={shown} />
      </div>
      {explain && (
        <div className="space-y-4 border-t-2 border-ink pt-5">
          {passed && (
            <p className="flex items-center gap-3 text-headline-md text-ok">
              <Check pop className="w-10" />
              {win}
            </p>
          )}
          <Markdown source={view.explanation} />
          <Folds folds={view.folds} after />
        </div>
      )}
      {/* 해설은 한 번 채점해 본 뒤에만 열 수 있다. 초기화와 해설은 주 동작이 아니라 글자 버튼이다. */}
      <div className="flex flex-wrap gap-6 text-[15px] text-soft">
        <button type="button" disabled={busy} onClick={() => setFiles(view.starter)} className="text-btn">
          {t('reset')}
        </button>
        {graded && (
          <button type="button" onClick={() => setExplain((x) => !x)} className="text-btn">
            {explain ? t('hideExplanation') : t('showExplanation')}
          </button>
        )}
      </div>
    </Workspace>
  )
}
