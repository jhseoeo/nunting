'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { ProblemView } from '@/content/views'
import { DexLink } from '@/components/DexLink'
import { Steps } from '@/components/Steps'
import { Wordmark } from '@/components/Wordmark'
import { dexPath, learnPath } from '@/paths'
import { places } from '@/progress/placeClient'
import { mergeOutcome, type StepOutcome } from '@/progress/results'
import { useRunner } from '@/runner/RunnerProvider'
import { Recap, StepResult, type RecapRow } from './Recap'
import { KeepCardContext, RecallContext } from './recall'
import { useRestored } from './restored'
import { StepResults, useCombo, type ComboResult, type StepProgress } from './combo'
import { useLanguage } from './LanguageProvider'
import { stepNumber, urlIndex } from './stepNumber'

// label: 어느 문제인지 떠올릴 한 줄. opened: 새로고침하기 전에 답을 열었다. names: 답이 열렸을 때 적을 밑구조나 개념 이름.
// waits: 출력을 고르거나 직접 돌려 보는 설명 카드. 하기 전에는 다음이 주 버튼이 아니다.
// extra: 스케줄러가 덧붙인 복습 문제 (설계 3.6)
export type RoundStep = { id: string; type: ProblemView['type']; does?: true; label: string; names: string[]; opened: boolean; node: ReactNode; waits?: boolean; extra?: boolean }

type Props = {
  heading: ReactNode
  hint?: ReactNode // 머리줄 바로 밑의 한 줄 (먼저 보면 좋은 레슨)
  // null이면 복습만 푸는 화면이다. 회차 진도("마지막 위치")를 건드리지 않는다.
  round: { unitId: string; roundId: string } | null
  steps: RoundStep[]
  optional?: RoundStep[]
  next: string | null
  initialIndex: number // 처음 보일 자리(0부터). 주소에 ?step=이 있으면 그것, 없으면 보던 화면을 서버가 정한다
  cards?: number // 맨 앞에 이어지는 설명 카드 수
  fresh?: boolean // 처음 열었거나 끝낸 레슨을 다시 열었다. 전에 카드에서 고른 것은 잊는다
  // 새로고침하기 전에 푼 문제의 결과 (문제 id → 결과)
  before?: Record<string, StepOutcome>
  renderId: string
}

// 서버가 그린 뒤에 바뀐 것이 있으면(뒤로 가기로 되살아났거나, 방금 본 화면이 아직 저장되지 않았으면) 자리는 브라우저가 아는 것으로 열고,
// 푼 답은 다시 받아서 한 번 새로 그린다.
export function RoundSession(props: Props) {
  const { renderId, round, steps, optional = [], cards = 1 } = props
  const router = useRouter()
  const language = useLanguage()
  const restored = useRestored(renderId)
  const [firstId] = useState(renderId)
  const [known] = useState(() => {
    if (restored) return fromUrl()
    const unsaved = round && typeof window !== 'undefined' && !window.location.search.includes('step=') ? places().unsaved({ language, ...round }) : undefined
    return unsaved && indexOf(unsaved.screen)
  })
  function fromUrl() {
    const q = new URLSearchParams(window.location.search)
    return urlIndex(q.get('step'), q.get('card'), cards, steps.length + optional.length)
  }
  function indexOf(screen: string | null) {
    const at = screen === null ? steps.length : steps.findIndex((s) => s.id === screen)
    return at < 0 ? undefined : at
  }
  const stale = known !== undefined
  useEffect(() => {
    if (stale) void places().settled().then(() => router.refresh())
  }, [stale, router])
  const again = stale && renderId !== firstId
  const keepCard = useCallback(
    (id: string, n: number) => {
      if (round) places().see({ language, ...round }, { screen: id, cards: { [id]: n } })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- round는 렌더마다 새로 만든 같은 값이다
    [language, round?.unitId, round?.roundId],
  )
  return (
    <KeepCardContext value={keepCard}>
      <Session key={again ? 'again' : 'first'} {...props} initialIndex={again ? fromUrl() : (known ?? props.initialIndex)} />
    </KeepCardContext>
  )
}

// 회차 진행: 카드 → 실습 → 평가. 모든 단계를 마운트해 두고 현재 것만 보인다
// (뒤로 가도 쓰기 문제의 편집 내용이 남는다).
// 현재 단계는 URL(?step=, 1부터)에 담는다: 새로고침해도 그 자리에서 이어 간다. 단계 수 + 1은 마친 화면, 범위 밖이면 처음.
// 주소에 단계가 없으면(목록이나 첫 화면에서 열면) 서버가 저장된 자리(progress/place.ts)를 찾아 준다.
// 기록은 바꿔 쓴다(replaceState). 그래서 브라우저의 뒤로 가기는 앞 화면이 아니라 레슨을 열기 전 화면으로 간다.
// 선택 문제(optional)는 마친 화면에서 열고 단계 수 + 2부터의 번호를 쓴다. 단계 수에도 진도에도 들어가지 않는다.
// 번호는 설명 카드가 몇 장이든 카드를 한 단계로 센다(stepNumber). 둘째 카드부터는 ?card=를 덧붙인다.
// 마친 화면에서도 ?step을 남겨 두어야 새로고침 때 서버가 덧붙인 복습 문제를 다시 고르지 않는다.
function Session({
  heading,
  hint,
  round,
  steps,
  optional = [],
  next,
  initialIndex,
  cards = 1,
  fresh = false,
  before = {},
}: Props) {
  const t = useTranslations()
  const [index, setIndex] = useState(initialIndex)
  // 끝 화면에서 줄을 눌러 연 문제. recall은 이미 답이 열려 있어서 다시 보기만 한다. 주소와 진도는 끝 화면에 그대로 둔다.
  const [visit, setVisit] = useState<{ id: string; recall: boolean } | null>(null)
  const [left, setLeft] = useState<string | null>(null) // 방금 보고 온 문제. 끝 화면에서 그 줄에 포커스를 되돌린다
  const { prepare } = useRunner()
  const language = useLanguage()
  const { combo } = useCombo()
  // 이 화면에서 푼 단계별 결과. 새로고침 전에 푼 것은 before에 있고, 마친 화면은 둘을 합쳐 보여 준다(shownResult).
  // result는 첫 답이고, 다시 써서 맞히면 fixed가 붙는다.
  const [results, setResults] = useState<Record<string, { result?: ComboResult } & StepProgress>>({})
  const record = useCallback(
    (id: string, p: { result?: ComboResult } & StepProgress) => setResults((m) => ({ ...m, [id]: { ...m[id], ...p } })),
    [],
  )

  // 설계 4.3: 학습자가 첫 화면을 읽는 동안 실행기를 미리 받는다. 어느 화면에서나 코드를 돌릴 수 있다.
  useEffect(() => prepare(), [prepare])

  const shownResult = (s: RoundStep) => mergeOutcome(before[s.id], results[s.id], s.type)
  // 문제가 있는 레슨인데 하나도 안 풀었다. 화면을 넘겨 보기만 했으면 끝까지 가도 끝낸 것이 아니다.
  // 몇 문제를 건너뛰는 것은 괜찮고 맞았는지도 보지 않는다. 덧붙인 복습은 이 레슨의 문제가 아니라 세지 않는다.
  const problems = steps.filter((s) => s.type !== 'card' && !s.extra)
  const untouched = problems.length > 0 && !problems.some((s) => shownResult(s) || isOpened(s))

  // 보던 화면을 남긴다. 기다리지 않고, 실패해도 학습은 막지 않는다 (progress/placeQueue.ts).
  function save(to: number, first = false) {
    if (!round || to > steps.length) return // 선택 문제는 레슨을 끝낸 뒤라 저장할 것이 없다
    places().see({ language, ...round }, { screen: steps[to]?.id ?? null, done: to === steps.length && !untouched, fresh: first && fresh })
  }
  // 회차를 연 것도 "마지막 위치"다. 뒤에 숨은 탭으로 열었으면 그 탭을 볼 때 남긴다.
  // 주소에도 단계를 남긴다. 새로고침이 다른 탭에서 보던 자리로 가지 않고, 복습은 풀면 "할 복습"에서 빠지는데도 같은 문제가 나온다.
  useEffect(() => {
    showStep(initialIndex)
    if (document.visibilityState === 'visible') return save(initialIndex, true)
    const seen = () => save(initialIndex, true)
    document.addEventListener('visibilitychange', seen, { once: true })
    return () => document.removeEventListener('visibilitychange', seen)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 열 때 한 번
  }, [])

  // 숨겨 둔 단계를 바꿔 보여 주므로 스크롤이 그대로 남지 않게: 새로 보인 단계의 두 열을 맨 위로.
  // 숨겨진(display:none) 동안에는 스크롤을 바꿀 수 없어 보인 뒤에 한다.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    document.querySelectorAll<HTMLElement>(`[data-step-index="${index}"] [data-scroll]`).forEach((el) => el.scrollTo({ top: 0 }))
    window.scrollTo({ top: 0 }) // 좁은 화면에서는 페이지가 통째로 스크롤된다
    // 누른 줄이 사라지므로 포커스를 연 문제로 옮긴다. 다시 볼 때는 오른쪽은 해설, 왼쪽은 내가 표시한 줄(없으면 놓친 줄)로 옮긴다.
    if (!visit) return
    const step = document.querySelector<HTMLElement>(`[data-step-index="${index}"]`)
    step?.focus({ preventScroll: true })
    if (!visit.recall) return
    // 출력 예측은 해설 바로 위에 내가 고른 보기가 있어서 둘 다 보일 만큼만 내린다.
    step?.querySelector('[data-outcome]')?.scrollIntoView({ block: step.querySelector('[data-choice]') ? 'nearest' : 'start' })
    // 변경 리뷰는 열지 않은 파일도 숨겨 둔 채 그려져 있다. 보이는 것만 찾는다.
    const code = step?.querySelector('[data-code-column]')
    const visible = (selector: string) => [...(code?.querySelectorAll<HTMLElement>(selector) ?? [])].find((el) => el.offsetParent !== null)
    ;(visible('textarea') ?? visible('[data-state="answer"]'))?.scrollIntoView({ block: 'center' })
  }, [index, visit])

  const returnRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (left) returnRef.current?.focus()
  }, [left])

  function open({ step, opened }: RecapRow) {
    setLeft(null)
    setVisit({ id: step.id, recall: opened && step.type !== 'write' }) // 쓰기는 고친 코드가 그대로 남아 있어 이어서 고칠 수 있다
    setIndex(steps.indexOf(step))
  }

  function back() {
    setLeft(visit!.id)
    setVisit(null)
    setIndex(steps.length)
    if (!visit!.recall && !untouched) save(steps.length) // 하나도 안 풀고 왔다가 여기서 풀었으면 이제 끝낸 것이다
  }

  function go(to: number) {
    setIndex(to)
    save(to)
    showStep(to)
  }

  function showStep(to: number) {
    const url = new URL(window.location.href)
    url.searchParams.set('step', String(stepNumber(to, cards)))
    if (to > 0 && to < cards) url.searchParams.set('card', String(to + 1))
    else url.searchParams.delete('card')
    window.history.replaceState(null, '', url)
  }

  // 답이 열렸는지. 쓰기의 해설은 통과해야 열리고, 새로고침하면 코드와 함께 사라진다.
  function isOpened(s: RoundStep) {
    const r = results[s.id]
    if (s.type === 'write') return r?.result === 'correct'
    return s.opened || (s.type === 'quiz' ? r?.result !== undefined : r?.open === false)
  }
  const done = index === steps.length
  const extraStep = optional[index - steps.length - 1] // 열어 둔 선택 문제
  const all = [...steps, null, ...optional] // 번호 순서. null은 마친 화면 자리
  const current = steps[index] ?? extraStep
  const currentResult = current && results[current.id]
  // 설명 카드, 그리고 답을 내고 결과가 나온 단계에서는 다음이 그 화면의 주 버튼이다 (DESIGN.md: 노란 버튼은 화면에 하나).
  // 쓰기는 실패하면 고쳐서 다시 채점하는 것이 먼저라 통과한 뒤에만. 리뷰와 조건 쓰기도 고쳐 쓰는 중(open)에는 다시 제출이 주 버튼이다.
  const solved = currentResult?.result
  const nextIsPrimary =
    (current?.type === 'card' && !current.waits) ||
    (current?.type === 'write' ? solved === 'correct' : currentResult?.open === undefined ? solved !== undefined || current?.opened : !currentResult.open)
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {/* 레슨의 머리줄: 어디인지, 연속 정답, 진행 */}
      <header data-lesson-belt className="belt">
        <Link href="/" className="belt-patch shrink-0 max-lg:pr-1 lg:ml-7">
          <Wordmark label={t('common.appName')} short />
        </Link>
        <div className="belt-patch min-w-0 flex-1 lg:flex-none">{heading}</div>
        <div className="flex items-center self-stretch lg:ml-auto">
          <span aria-live="polite" className="max-lg:hidden">
            {combo >= 2 && (
              // key로 숫자가 바뀔 때마다 다시 붙여 애니메이션을 다시 튼다
              <span className="belt-patch block">
                <span key={combo} data-combo className="combo">
                  {t('round.combo', { n: combo })}
                </span>
              </span>
            )}
          </span>
          <span className="belt-patch text-label-md max-lg:hidden">
            <DexLink>{t('common.dex')}</DexLink>
          </span>
          {index < steps.length && (
            <span className="belt-patch font-bold whitespace-nowrap tabular-nums max-lg:px-2">
              {index + 1} / {steps.length}
            </span>
          )}
          <Steps total={steps.length} done={(i) => i < index} current={index} />
        </div>
      </header>
      {hint && <div className="mt-1 bg-key px-5 py-2 text-[15px] lg:px-10">{hint}</div>}
      <div className="relative flex-1 pt-1 lg:min-h-0">
        {all.map(
          (s, i) =>
            s && (
              <div key={s.id} hidden={i !== index} tabIndex={-1} data-step={s.id} data-step-index={i} data-extra={s.extra || undefined} className="outline-none lg:h-full">
                <RecallContext value={visit?.recall === true && visit.id === s.id}>
                  <StepNode id={s.id} record={record}>
                    {s.node}
                  </StepNode>
                </RecallContext>
              </div>
            ),
        )}
        {done && (
          <div className="lg:h-full lg:overflow-y-auto">
            <div className="on-mat relative">
              <div className="mx-auto max-w-content space-y-6 px-5 pt-11 pb-14 lg:px-10">
                <div className="space-y-2">
                  <h2 className="text-headline-lg">{round ? t('round.done') : t('round.reviewDone')}</h2>
                  {round && untouched && <p data-unsolved>{t('round.unsolved')}</p>}
                </div>
                <div className="flex flex-wrap gap-3">
                  {next ? (
                    <Link href={next} className="btn btn-primary">
                      {t('round.nextRound')}
                    </Link>
                  ) : (
                    <Link href={learnPath(language)} className="btn btn-primary">
                      {t('round.backToList')}
                    </Link>
                  )}
                  <Link href={dexPath(language)} className="btn">
                    {t('round.openDex')}
                  </Link>
                </div>
              </div>
            </div>
            <div className="mx-auto max-w-content space-y-10 px-5 py-10 lg:px-10">
              {steps.some((s) => s.type !== 'card') && (
                <Recap
                  rows={steps
                    .filter((s) => s.type !== 'card')
                    .map((s) => ({ step: s, outcome: shownResult(s), opened: isOpened(s), names: [...new Set(results[s.id]?.names ?? s.names)] }))}
                  onOpen={open}
                  focusRef={returnRef}
                  focusId={left}
                />
              )}
              {optional.map((s, i) => (
                <div key={s.id} data-optional={s.id} className="space-y-3">
                  <h3 className="text-headline-md">{t('round.optional.title')}</h3>
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => go(steps.length + 1 + i)} className="btn">
                      {t('round.optional.open')}
                    </button>
                    {shownResult(s) && <StepResult r={shownResult(s)!.result} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* 끝 화면에는 바를 두지 않는다: 할 일은 화면 안의 다음 레슨 버튼 하나다 */}
      {!done && (
        <nav className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-rule bg-gi px-5 py-2.5 lg:px-7">
          {!extraStep && !visit && (
            <div className="flex gap-3">
              <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="btn">
                {t('common.prev')}
              </button>
              {round && index > 1 && (
                <button type="button" onClick={() => go(0)} className="btn">
                  {t('round.fromStart')}
                </button>
              )}
            </div>
          )}
          {extraStep && <p className="text-[15px]">{t('round.optional.note')}</p>}
          {visit && <p className="text-[15px]">{visit.recall && t('round.recap.note')}</p>}
          {current?.extra && (
            <span className="rounded-[4px] bg-key px-2 py-0.5 text-label-md">{t('round.review')}</span>
          )}
          <button type="button" onClick={() => (visit ? back() : go(extraStep ? steps.length : index + 1))} className={`btn shrink-0 whitespace-nowrap ${nextIsPrimary ? 'btn-primary' : ''}`}>
            {extraStep || visit ? t('round.optional.back') : t('common.next')}
          </button>
        </nav>
      )}
    </div>
  )
}

// 단계마다 결과를 받아 회차 상태에 적는다. id를 묶어 둬서 StepResults의 onResult가 렌더마다 바뀌지 않는다.
function StepNode({ id, record, children }: { id: string; record: (id: string, p: { result?: ComboResult } & StepProgress) => void; children: ReactNode }) {
  const onResult = useCallback((r: ComboResult) => record(id, { result: r }), [id, record])
  const onUpdate = useCallback((p: StepProgress) => record(id, p), [id, record])
  return <StepResults onResult={onResult} onUpdate={onUpdate}>{children}</StepResults>
}
