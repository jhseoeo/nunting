'use client'

import type { RunOutcome, SourceFile, TestOutcome } from '@prolang/runner'
import { isolateHistory } from '@codemirror/commands'
import { Compartment, Decoration, EditorSelection, EditorState, EditorView, GutterMarker, lineNumberMarkers, RangeSet, StateEffect, StateField, WidgetType, type DecorationSet, type Range } from '@uiw/react-codemirror'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useLanguage } from '@/learn/LanguageProvider'
import type { FileNav, LineRange } from '@/learn/lines'
import { InlineMarkdown } from '@/markdown/Markdown'
import { RunOutput } from './RunOutput'
import { useRunner } from '@/runner/RunnerProvider'
import { useRunKey } from '@/runner/useRunKey'
import { CodeView, type LineState } from './CodeView'
import { editorSetup } from './editorSetup'
import { useSyntax } from './editorSyntax'
import { FileTabs, panelId, tabId } from './FileTabs'
import type { CodeFileView } from './highlight'
import { carryLines, sameLines, type Origin } from './origin'
import { isTestFile } from './testFile'
import { Values, type CodeValue } from './Values'
import { wideCode } from './wide'

// 바로 고치고 돌릴 수 있는 코드. 설명 카드, 출력 예측, 리뷰가 같이 쓴다. 편집 모드가 따로 없다: 코드 글자를 누르면 고치고,
// 리뷰에서는 줄 번호를 누르면 그 줄에 지시를 단다(onLine). 지시와 판정은 처음 코드의 줄 번호로 다룬다. 줄이 밀리면 붙은 줄을 따라간다.
// 파일이 여럿이면 탭이 생긴다. 편집기(EditorView)는 하나이고 파일마다 EditorState를 갖고 있다가 바꿔 끼운다. 그래서 고친 글, 커서, 되돌리기가 파일마다 남는다.
// 파일은 이름으로만 가린다. 이름에 폴더가 들어 있어도(store/store.go) 된다.
export type LiveReview = {
  lineState: (line: number) => LineState
  lineNote: (line: number) => ReactNode
  items: Map<number, ReactNode>
  onLine?: (line: number) => void
}

// shown은 마지막으로 돌린 결과. edited는 고친 코드로 돌렸는지.
export type LastRun = { edited: boolean; result: { outcome: Exclude<RunOutcome | TestOutcome, { kind: 'cancelled' }> } | { error: unknown } }

export const sourceOf = (file: CodeFileView): string => file.lines.map((l) => l.tokens.map((t) => t.content).join('')).join('\n') + '\n'

type Doc = { text: string; origin: Origin }
type Row = { origin: number; state: LineState; label: string | null } // label이 있으면 번호가 버튼이다
type Marks = { deco: DecorationSet; numbers: RangeSet<GutterMarker> }
const setMarks = StateEffect.define<Marks>()
const marksField = StateField.define<Marks>({
  create: () => ({ deco: Decoration.none, numbers: RangeSet.empty }),
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setMarks)) return e.value
    return tr.docChanged ? { deco: value.deco.map(tr.changes), numbers: value.numbers.map(tr.changes) } : value
  },
  provide: (f) => [EditorView.decorations.from(f, (v) => v.deco), lineNumberMarkers.from(f, (v) => v.numbers)],
})

// React가 그리는 칸(지시 입력, 판정, ?)을 끼워 넣는 자리. 같은 key면 같은 DOM을 다시 써서 입력하던 글과 초점이 남는다.
class Slot extends WidgetType {
  constructor(
    readonly dom: HTMLElement,
    readonly shown = false, // 보여 주기만 하는 칸(값). 여기를 눌러도 편집기가 받아서 커서가 남는다
  ) {
    super()
  }
  eq(other: Slot) {
    return other.dom === this.dom
  }
  ignoreEvent() {
    return !this.shown
  }
  toDOM() {
    return this.dom
  }
}

// 리뷰의 줄 번호. 누르면 그 줄에 지시를 다는 버튼이고, 판정이 나오면 번호에 표시가 남는다. CodeMirror의 줄 번호 자리에 대신 들어간다(lineNumberMarkers).
class LineNumber extends GutterMarker {
  constructor(
    readonly n: number,
    readonly row: Row,
  ) {
    super()
  }
  eq(o: LineNumber) {
    return o.n === this.n && o.row.label === this.row.label && o.row.state === this.row.state && o.row.origin === this.row.origin
  }
  toDOM() {
    const { label, state, origin } = this.row
    const el = document.createElement(label ? 'button' : 'span')
    el.textContent = String(this.n)
    el.className = 'live-number'
    el.dataset.line = String(origin)
    el.dataset.state = state
    if (label) {
      el.setAttribute('type', 'button')
      el.setAttribute('aria-label', label)
      el.setAttribute('aria-pressed', String(state !== 'none'))
      el.tabIndex = origin === 1 ? 0 : -1 // 번호 전체가 Tab 한 번이다. ↑↓로 옮긴다
    }
    return el
  }
}

// nav: 연 파일과 글이 지금 가리키는 줄(useFileNav). onEdit: 고친 파일이 있으면 모든 파일을, 모두 처음 코드면 null을 알린다.
// 테스트 파일이 있으면 실행이 프로그램 대신 테스트를 돌린다. 테스트도 그 자리에서 고친다.
// onRun: 프로그램을 돌리고 나면 돌린 코드(첫 파일)와 결과를 알린다. primary: 실행이 이 화면의 주 버튼이다. review: 파일마다 지시와 판정. note: 탭 끝 글자. guide: 탭과 코드 사이의 한 줄.
// values: 줄 밑에 매다는 값. 처음 코드를 돌렸거나 답을 고른 뒤(answered)에만 보이고, 코드를 고치면 사라진다: 처음 코드의 값이라 고친 코드에는 맞지 않을 수 있다. 처음 코드로 되돌리면 다시 보인다.
export function LiveCode({
  files,
  nav,
  review: reviewOf,
  note,
  guide,
  onEdit,
  onRun,
  answered = false,
  primary = false,
  values = [],
}: {
  files: CodeFileView[]
  nav: FileNav
  review?: (file: string) => LiveReview
  note?: (file: string) => ReactNode
  guide?: ReactNode
  onEdit?: (files: SourceFile[] | null) => void
  onRun?: (run: { content: string; outcome: RunOutcome }) => void
  answered?: boolean
  primary?: boolean
  values?: CodeValue[] | undefined
}) {
  const t = useTranslations('live')
  const id = useId()
  const { open } = nav
  const many = files.length > 1
  const file = files.find((f) => f.name === open)!
  const review = reviewOf?.(open)
  const originals = useState(() => new Map(files.map((f) => [f.name, sourceOf(f)])))[0]
  const syntax = useSyntax(useLanguage())
  const { runner, prepare } = useRunner()
  const host = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const tablist = useRef<HTMLDivElement>(null)
  const runButton = useRef<HTMLButtonElement>(null)
  const view = useRef<EditorView | null>(null)
  const [ready, setReady] = useState(false)
  const [docs, setDocs] = useState(() => new Map(files.map((f): [string, Doc] => [f.name, { text: originals.get(f.name)!, origin: sameLines(f.lines.length) }])))
  const doc = docs.get(open)!
  const [hint, setHint] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<LastRun | null>(null)
  const [ranOriginal, setRanOriginal] = useState(false) // 처음 코드가 끝까지 돌았다
  const changed = (name: string) => docs.get(name)!.text !== originals.get(name)
  const edited = files.some((f) => changed(f.name))
  const syntaxSlot = useState(() => new Compartment())[0]
  const slots = useRef(new Map<string, HTMLElement>())
  const states = useRef(new Map<string, EditorState>()) // 닫힌 파일의 편집기 상태
  const inView = useRef(open) // 편집기에 지금 끼워진 파일
  const written = useRef(docs) // docs와 같다. 한 번에 여러 파일을 되돌릴 때 앞의 것을 바로 읽는다
  const tops = useRef(new Map<string, number>()) // 파일마다 읽던 자리
  const swapped = useRef(false) // 파일을 바꾼 뒤 아직 편집기에 들어가지 않았다
  const latest = useRef({ review, onEdit, nav, open })
  useLayoutEffect(() => {
    latest.current = { review, onEdit, nav, open }
  })

  // 한 파일의 글이 바뀌었다. 처음 코드의 줄이 지금 어디 있는지 따라간다.
  function write(name: string, state: EditorState) {
    const original = originals.get(name)!
    const was = written.current.get(name)!
    const text = state.doc.toString() + '\n'
    const origin = text === original ? sameLines(splitDoc(original).length) : carryLines(was.origin, splitDoc(was.text), splitDoc(text), splitDoc(original))
    written.current = new Map(written.current).set(name, { text, origin })
    setDocs(written.current)
    const now = files.map((f) => ({ name: f.name, content: written.current.get(f.name)!.text }))
    latest.current.onEdit?.(now.every((f) => f.content === originals.get(f.name)) ? null : now)
    if (latest.current.nav.place?.now) latest.current.nav.point(null) // 에러가 가리키던 줄은 고치면 밀린다
  }

  useEffect(() => {
    const kept = slots.current
    const all = states.current
    for (const f of files)
      all.set(
        f.name,
        EditorState.create({
          // 끝 줄바꿈은 편집기에 빈 줄로 보여서 뺀다. 돌릴 때 다시 붙인다.
          doc: originals.get(f.name)!.replace(/\n$/, ''),
          extensions: [
            editorSetup(f.name, t('editor', { file: f.name })),
            marksField,
            syntaxSlot.of([]),
            EditorView.updateListener.of((u) => {
              if (u.docChanged) write(f.name, u.state)
            }),
          ],
        }),
      )
    inView.current = latest.current.open
    const v = new EditorView({ parent: host.current!, state: all.get(inView.current)! })
    // CodeMirror는 줄 번호를 낭독기에서 숨긴다. 리뷰에서는 번호가 지시를 다는 버튼이다.
    if (review) v.dom.querySelector('.cm-gutters')?.removeAttribute('aria-hidden')
    view.current = v
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 편집기는 브라우저에서만 만든다. 그 전에는 서버가 그린 코드를 보여 준다
    setReady(true)
    return () => {
      v.destroy()
      view.current = null
      kept.clear()
      all.clear()
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 편집기는 한 번만 만든다
  }, [])

  // 다른 파일을 연다: 지금 파일의 상태를 넣어 두고 그 파일의 상태를 끼운다. 읽던 자리도 파일마다 돌아간다.
  useLayoutEffect(() => {
    const v = view.current
    const from = inView.current
    if (!v || from === open) return
    const column = scroller(v.dom)
    const top = () => v.dom.getBoundingClientRect().top - tablist.current!.firstElementChild!.getBoundingClientRect().bottom
    const at = top()
    tops.current.set(from, at)
    states.current.set(from, v.state)
    v.setState(states.current.get(open)!)
    if (review) v.dom.querySelector('.cm-gutters')?.removeAttribute('aria-hidden')
    inView.current = open
    swapped.current = true
    // 탭이 위에 붙어 있을 때만 옮긴다. 글이 바뀐 자리를 모르고 중간부터 읽지 않게, 처음 여는 파일은 맨 위부터다.
    const want = Math.min(tops.current.get(open) ?? 0, 0)
    if (at >= 0 && want === 0) return
    const settle = () => {
      if (Math.abs(top() - want) > 1) column.scrollBy(0, top() - want)
    }
    settle()
    // 새 파일의 높이는 편집기가 줄을 재고 나서야 맞는다
    v.requestMeasure({ read: () => null, write: () => requestAnimationFrame(settle) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 파일을 바꾼 순간 한 번
  }, [open])

  useLayoutEffect(() => {
    view.current?.dispatch({ effects: syntaxSlot.reconfigure(syntax) })
  }, [syntax, syntaxSlot, ready, open])

  // 줄마다 붙는 것: 줄 끝(판정이나 ?)과 줄 밑(문법 설명, 지시 칸).
  const slot = (name: string, block: boolean) => {
    const key = `${open}/${name}`
    let el = slots.current.get(key)
    if (!el) {
      el = document.createElement(block ? 'div' : 'span')
      el.className = block ? 'live-block' : 'live-end'
      slots.current.set(key, el)
    }
    return el
  }
  const shown = !edited && (answered || ranOriginal) ? values.filter((v) => (v.file ?? files[0]!.name) === open) : []
  const ends: { line: number; key: string; node: ReactNode }[] = []
  const blocks: { line: number; key: string; node: ReactNode }[] = []
  for (let n = 1; n <= file.lines.length; n++) {
    const note = review?.lineNote(n)
    const help = file.hints?.find((h) => h.line === n)
    if (note) ends.push({ line: n, key: `note-${n}`, node: <span data-note className="line-note">{note}</span> })
    else if (help)
      ends.push({
        line: n,
        key: `help-${n}`,
        node: (
          <button type="button" data-hint-line={n} aria-expanded={hint === `${open}:${n}`} aria-label={t('hint', { line: n })} title={t('hint', { line: n })} onClick={() => setHint(hint === `${open}:${n}` ? null : `${open}:${n}`)} className="code-hint">
            ?
          </button>
        ),
      })
    if (help && hint === `${open}:${n}`)
      blocks.push({
        line: n,
        key: `hint-${n}`,
        node: (
          <p data-hint-text className="py-1 pr-12 font-sans text-[15px] leading-relaxed text-soft">
            <InlineMarkdown source={help.text} />
          </p>
        ),
      })
    const here = shown.filter((v) => v.line === n)
    if (here.length > 0) blocks.push({ line: n, key: `values-${n}`, node: <Values values={here} /> })
    const item = review?.items.get(n)
    if (item)
      blocks.push({
        line: n,
        key: `item-${n}`,
        node: (
          <div data-rail-item={n} className="mr-4 space-y-2 border-l-0 pt-2 pb-4 font-sans text-[16px] leading-[1.6]">
            {item}
          </div>
        ),
      })
  }

  // 붙일 자리나 줄 상태가 바뀔 때만 편집기에 알린다. 칸 안의 글은 React가 그 자리에서 고친다.
  const pointed = nav.place && (nav.place.file ?? files[0]!.name) === open ? nav.place : null
  const lineStates = file.lines.map((_, i) => review?.lineState(i + 1) ?? 'none')
  const signature = JSON.stringify([ready, open, changed(open), doc.origin, lineStates, ends.map((e) => e.key), blocks.map((b) => b.key), !!review?.onLine, pointed])
  useLayoutEffect(() => {
    const v = view.current
    if (!v) return
    const { origin } = doc
    const at = new Map(origin.flatMap((o, i) => (o === null ? [] : [[o, i + 1] as const])))
    // 지운 줄에 단 지시는 그 위에 남은 줄 밑에 둔다.
    const place = (o: number) => {
      for (let k = o; k >= 1; k--) if (at.has(k)) return at.get(k)!
      return 1
    }
    const ranges: Range<Decoration>[] = []
    const numbers: Range<GutterMarker>[] = []
    if (pointed?.now && pointed.lines[0] <= origin.length) {
      const line = pointed.lines[0]
      if (origin[line - 1] === null) ranges.push(Decoration.line({ attributes: { class: 'code-line', 'data-pointed': '' } }).range(v.state.doc.line(line).from)) // 새로 쓴 줄
    }
    for (const [o, n] of at) {
      const state = lineStates[o - 1]!
      const here = pointed?.now ? n : o
      if (review) numbers.push(new LineNumber(n, { origin: o, state, label: latest.current.review?.onLine ? t('mark', { line: n }) : null }).range(v.state.doc.line(n).from))
      ranges.push(Decoration.line({ attributes: { class: 'code-line', 'data-row': String(o), 'data-state': state, ...(pointed && pointed.lines[0] <= here && here <= pointed.lines[1] && { 'data-pointed': '' }) } }).range(v.state.doc.line(n).from))
    }
    for (const e of ends) if (at.has(e.line)) ranges.push(Decoration.widget({ widget: new Slot(slot(e.key, false)), side: 1 }).range(v.state.doc.line(at.get(e.line)!).to))
    // 줄 밑의 칸은 다음 줄 바로 앞에 붙인다. 보이는 자리는 같지만, 그 줄 끝에 붙이면 거기를 고칠 때 다음 줄이 딸려 올라온다
    // (@codemirror/view 6.44.5까지 있는 버그. e2e/editor.spec.ts가 본다). 마지막 줄은 딸려 올 줄이 없어서 그 뒤에 붙인다.
    const now = v.state.doc
    blocks.forEach((b, i) => {
      const n = place(b.line)
      const last = n === now.lines
      const widget = new Slot(slot(b.key, true), b.key.startsWith('values-'))
      ranges.push(Decoration.widget({ widget, side: last ? 10 + i : -100 + i, block: true }).range(last ? now.line(n).to : now.line(n + 1).from))
    })
    v.dispatch({ effects: setMarks.of({ deco: Decoration.set(ranges, true), numbers: RangeSet.of(numbers, true) }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signature가 나머지를 다 담는다
  }, [signature])

  // 지시 칸이 길어지면 줄 번호가 밀린 만큼 다시 맞춘다.
  useEffect(() => {
    const watch = new ResizeObserver(() => view.current?.requestMeasure())
    for (const el of slots.current.values()) watch.observe(el)
    return () => watch.disconnect()
  }, [signature])

  async function run() {
    prepare()
    setBusy(true)
    const sent: SourceFile[] = files.map((f) => ({ name: f.name, content: docs.get(f.name)!.text }))
    try {
      const tests = sent.filter((f) => isTestFile(f.name))
      const outcome = await (tests.length > 0 ? runner.test(sent.filter((f) => !isTestFile(f.name)), tests) : runner.run(sent))
      if (outcome.kind !== 'cancelled') {
        setLast({ edited, result: { outcome } })
        if (!edited && outcome.kind !== 'compile-error') setRanOriginal(true)
        if (outcome.kind !== 'tested') onRun?.({ content: sent[0]!.content, outcome })
      }
    } catch (error) {
      setLast({ edited, result: { error } })
    } finally {
      setBusy(false)
    }
  }
  const go = () => {
    if (!busy) void run()
  }
  useRunKey(panel, go)

  // 답을 고르면 처음 코드를 돌려 보여 준다. 이미 돌렸거나 고쳐 놓은 코드가 있으면 그대로 둔다.
  const showAnswer = useRef(() => {})
  useEffect(() => {
    showAnswer.current = () => {
      if (!last && !edited && !busy) void run()
    }
  })
  // 레슨을 이어서 열면 앞 화면들의 답도 되살아난다. 숨어 있는 화면은 볼 때 돌려서 지금 화면이 기다리지 않게 한다.
  useEffect(() => {
    if (!answered) return
    if (panel.current!.offsetParent) return showAnswer.current()
    const seen = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return
      seen.disconnect()
      showAnswer.current()
    })
    seen.observe(panel.current!)
    return () => seen.disconnect()
  }, [answered])

  // 고친 파일을 모두 처음 코드로. 닫힌 파일도 되돌리기로 다시 살릴 수 있다.
  function reset() {
    const v = view.current!
    for (const f of files) {
      if (!changed(f.name)) continue
      const state = f.name === open ? v.state : states.current.get(f.name)!
      const back = { changes: { from: 0, to: state.doc.length, insert: originals.get(f.name)!.replace(/\n$/, '') }, annotations: isolateHistory.of('full') } // 방금 친 글과 한 번에 되돌려지지 않게
      if (f.name === open) v.dispatch(back)
      else {
        const next = state.update(back).state
        states.current.set(f.name, next)
        write(f.name, next)
      }
    }
    runButton.current?.focus()
  }

  // 막 끼운 파일에는 브라우저의 커서가 없다. 그 파일에서 마지막으로 있던 자리로 들어간다.
  function onFocus(e: React.FocusEvent) {
    if (!swapped.current || e.target !== view.current?.contentDOM) return
    swapped.current = false
    view.current.focus()
  }

  function onNumber(target: EventTarget) {
    const n = (target as HTMLElement).closest?.<HTMLElement>('button.live-number')?.dataset.line
    if (n) latest.current.review?.onLine?.(Number(n))
  }

  function moveNumber(e: React.KeyboardEvent) {
    const at = (e.target as HTMLElement).closest?.('button.live-number')
    if (!at) return
    // 옆 파일의 줄 번호로 간다 (변경 리뷰의 CodeView와 같다)
    if (many && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault()
      const names = files.map((f) => f.name)
      const to = names[(names.indexOf(open) + (e.key === 'ArrowRight' ? 1 : -1) + names.length) % names.length]!
      flushSync(() => nav.setOpen(to))
      host.current!.querySelector<HTMLElement>('button.live-number[tabindex="0"]')?.focus()
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const all = [...host.current!.querySelectorAll<HTMLElement>('button.live-number')]
    const to = all[all.indexOf(at as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]
    if (!to) return
    all.forEach((b) => (b.tabIndex = b === to ? 0 : -1))
    to.focus()
  }

  // 글이 가리키는 줄이 화면 밖이면 데려온다 (좁은 화면에서는 코드가 글 위로 지나가 있다).
  // 긴 파일은 화면 밖의 줄이 DOM에 없어서 편집기에 맡긴다. 여백은 머리줄과 실행 칸에 가리지 않을 만큼이다.
  useEffect(() => {
    const v = view.current
    if (!v || !pointed) return
    const [from, to] = pointed.now ? pointed.lines : (pointed.lines.map((n) => doc.origin.indexOf(n) + 1) as LineRange)
    // 에러가 가리키는 줄은 고치러 가는 것이라 커서도 둔다. 터치 화면에서는 자판이 올라와 가리니 줄만 보여 준다.
    if (pointed.now && to <= v.state.doc.lines) {
      v.dispatch({ selection: { anchor: v.state.doc.line(from).from } })
      if (matchMedia('(pointer: fine)').matches) v.contentDOM.focus({ preventScroll: true })
    }
    if (from > 0 && to > 0 && to <= v.state.doc.lines) v.dispatch({ effects: EditorView.scrollIntoView(EditorSelection.range(v.state.doc.line(from).from, v.state.doc.line(to).to), { y: 'nearest', yMargin: 110 }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 가리킨 순간 한 번
  }, [nav.place])

  const label = busy ? t('running') : last ? t(last.edited ? 'outputEdited' : edited ? 'outputOriginal' : 'output') : t('idle')
  return (
    <div ref={panel} data-live-code data-edited={edited || undefined} className={`space-y-4 ${files.some(wideCode) ? 'code-wide' : ''}`}>
      <figure data-testid="code-view" translate="no" className="min-w-0">
        {many ? (
          <div ref={tablist} className="contents">
            <FileTabs id={id} label={t('files')} files={files.map((f) => f.name)} open={open} onOpen={nav.setOpen} note={(name) => (<>{changed(name) && <span data-changed className="font-sans font-bold text-ink">{t('changed')}</span>}{note?.(name)}</>)} />
          </div>
        ) : (
          <figcaption className="px-5 pb-1 font-mono text-code-sm text-soft">{file.name}</figcaption>
        )}
        {many && guide && <p className="px-5 pt-1 pb-3 text-[15px] font-semibold">{guide}</p>}
        <div {...(many && { role: 'tabpanel', id: panelId(id, open), 'aria-labelledby': tabId(id, open) })}>
          {!ready && <CodeView file={{ ...file, hints: undefined }} bare wrap />}
          <div ref={host} hidden={!ready} className="cm-live" onClick={(e) => onNumber(e.target)} onKeyDown={moveNumber} onFocus={onFocus} />
        </div>
      </figure>
      {ready && ends.map((e) => createPortal(e.node, slot(e.key, false), `${open}/${e.key}`))}
      {ready && blocks.map((b) => createPortal(b.node, slot(b.key, true), `${open}/${b.key}`))}
      <div className="board mx-4 lg:mx-5">
        <div data-run-output aria-live="polite">
          <RunOutput busy={busy} last={last} />
        </div>
        <div className="flex gap-0.5">
          <p className="flex min-w-0 flex-1 items-center px-5 text-[15px] leading-snug text-soft max-sm:px-3 max-sm:py-2">{label}</p>
          <button type="button" disabled={!edited} onClick={reset} className="btn">
            {t(many ? 'resetAll' : 'reset')}
          </button>
          <button ref={runButton} type="button" title={t('runKey')} aria-keyshortcuts="Meta+Enter Control+Enter" onClick={busy ? () => runner.cancel() : go} className={`btn ${primary ? 'btn-primary' : ''}`}>
            {t(busy ? 'stop' : 'run')}
          </button>
        </div>
      </div>
    </div>
  )
}

// 코드 열이 스크롤되는 칸. 좁은 화면에서는 페이지다.
function scroller(el: HTMLElement): Element {
  const column = el.closest('[data-scroll]')
  return column && getComputedStyle(column).overflowY === 'auto' ? column : document.scrollingElement!
}

const splitDoc = (text: string) => text.replace(/\n$/, '').split('\n')
