// 문제를 화면용 데이터로 바꾼다. 텍스트는 화면 언어로 고르고 코드는 하이라이트한다.
// 리뷰 정답 키(issues, instruction, hiddenTests), 어긋나는 때의 예시(examples), 브리프 conditions는 넣지 않는다: 제출 전에는 클라이언트로 보내지 않는다.
import type { SourceFile } from '@prolang/runner'
import { diffLines, splitLines } from '../code/diff.ts'
import type { CodeValue } from '../code/Values.tsx'
import { highlightCode, type CodeFileView } from '../code/highlight.ts'
import type { Locale } from '../i18n/locale.ts'
import type { BundledProblem } from './build.ts'
import { figureView, type FigureView } from './figure.ts'
import { foldViews, type FoldView } from './folds.ts'
import type { Text, Try } from './schema.ts'
import { pickText } from './text.ts'

export type ProblemView = { folds?: FoldView[] } & (
  | { id: string; type: 'card'; intro?: string; prompt: string; example: CodeFileView[]; expectedOutput: string; predict?: { does?: true; question?: string; choices: string[]; answer: number }; tries?: Try[]; figure?: FigureView; values?: CodeValue[] }
  | { id: string; type: 'quiz'; prompt: string; code: CodeFileView[]; does?: true; question?: string; choices: string[]; answer: number; explanation: string; figure?: FigureView; values?: CodeValue[] }
  | {
      id: string
      type: 'write'
      prompt: string
      mode: 'blank' | 'function'
      starter: SourceFile[]
      tests: SourceFile[]
      explanation: string
    }
  | {
      id: string
      type: 'review'
      prompt: string
      request: string
      summary: { choices: string[]; answer: number; explanation: string }
      code: CodeFileView[]
      files: SourceFile[] // 배포하는 code/ 원본. 보이는 테스트를 브라우저에서 돌릴 때 쓴다
      tests: SourceFile[]
      testCode: CodeFileView[] // 펼쳐 보는 보이는 테스트
      counts: { mismatch: number; practice: number }
    }
  | { id: string; type: 'brief'; prompt: string; request: string; code: CodeFileView[]; conditionCount: number; maxLines: 5 }
  )

async function highlightFiles(files: SourceFile[] = []): Promise<CodeFileView[]> {
  return Promise.all(files.map(async (f) => ({ name: f.name, lines: await highlightCode(f.name, f.content) })))
}

// 배우는 사람이 읽는 코드에 그 문제의 문법 설명(hints)을 붙인다.
function withHints(p: BundledProblem, files: CodeFileView[], locale: Locale): CodeFileView[] {
  const { hints } = p
  if (!hints) return files
  return files.map((f, i) => ({ ...f, hints: hints.filter((h) => (h.file ? h.file === f.name : i === 0)).map((h) => ({ line: h.line, text: pickText(h.text, locale) })) }))
}

// 줄 밑에 매달 값에 식이 시작하는 칸을 붙인다. 탭은 화면처럼 4칸으로 센다.
function codeValues(p: BundledProblem, files: SourceFile[] = []): { values?: CodeValue[] } {
  if (!p.values) return {}
  const values = p.values.map((v) => {
    const lines = splitLines((v.file ? files.find((f) => f.name === v.file) : files[0])?.content ?? '')
    const line = lines[v.line - 1] ?? ''
    const at = line.indexOf(v.expr)
    if (at < 0) throw new Error(`${p.id}: line ${v.line} has no ${v.expr}`)
    return { ...v, col: line.slice(0, at).replaceAll('\t', '    ').length }
  })
  return { values }
}

// 변경 리뷰의 파일: 바뀌기 전과 비교해 새 줄과 없어진 줄을 붙인다.
async function changedFiles(before: SourceFile[], after: SourceFile[]): Promise<CodeFileView[]> {
  const files = await highlightFiles(after)
  return Promise.all(
    files.map(async (f, i): Promise<CodeFileView> => {
      const old = before.find((b) => b.name === f.name)
      if (!old) return { ...f, change: { status: 'new', added: [], removed: [] } }
      const { added, removed } = diffLines(splitLines(old.content), splitLines(after[i]!.content))
      const oldLines = await highlightCode(old.name, old.content)
      return {
        ...f,
        change: { status: added.length + removed.length > 0 ? 'changed' : 'same', added, removed: removed.map((r) => ({ at: r.at, line: oldLines[r.line - 1]! })) },
      }
    }),
  )
}

// 말로 답하는 문제가 스스로 적은 질문. 없으면 화면이 정한 질문을 쓴다.
const question = (q: Text | undefined, locale: Locale) => (q ? { question: pickText(q, locale) } : {})

export async function toProblemView(p: BundledProblem, locale: Locale): Promise<ProblemView> {
  const base = { id: p.id, prompt: pickText(p.prompt, locale), ...foldViews(p.folds, locale) }
  const figure = p.figure && { figure: figureView(p.figure, locale) }
  switch (p.type) {
    case 'card':
      return {
        ...base,
        type: 'card',
        ...(p.card.intro && { intro: pickText(p.card.intro, locale) }),
        example: withHints(p, await highlightFiles(p.files.example), locale),
        expectedOutput: p.card.expectedOutput,
        ...figure,
        ...codeValues(p, p.files.example),
        ...(p.card.choices && p.card.answer !== undefined && { predict: { choices: p.card.choices, answer: p.card.answer } }),
        ...(p.card.does && p.card.answer !== undefined && { predict: { does: true as const, ...question(p.card.question, locale), choices: p.card.does.map((c) => pickText(c, locale)), answer: p.card.answer } }),
        ...(p.card.tries && { tries: p.card.tries }),
      }
    case 'quiz':
      return {
        ...base,
        type: 'quiz',
        ...figure,
        ...codeValues(p, p.files.code),
        code: withHints(p, await highlightFiles(p.files.code), locale),
        ...('does' in p.quiz
          ? { does: true as const, ...question(p.quiz.question, locale), choices: p.quiz.does.map((c) => pickText(c, locale)) }
          : { choices: p.quiz.choices }),
        answer: p.quiz.answer,
        explanation: pickText(p.quiz.explanation, locale),
      }
    case 'write':
      return {
        ...base,
        type: 'write',
        mode: p.write.mode,
        starter: p.files.starter ?? [],
        tests: p.files.tests ?? [],
        explanation: pickText(p.write.explanation, locale),
      }
    case 'review':
      return {
        ...base,
        type: 'review',
        request: pickText(p.review.request, locale),
        summary: {
          choices: p.review.summary.choices.map((c) => pickText(c, locale)),
          answer: p.review.summary.answer,
          explanation: pickText(p.review.summary.explanation, locale),
        },
        code: withHints(p, await (p.files.before ? changedFiles(p.files.before, p.files.code ?? []) : highlightFiles(p.files.code)), locale),
        files: p.files.code ?? [],
        tests: p.files.tests ?? [],
        testCode: await highlightFiles(p.files.tests),
        counts: {
          mismatch: p.review.issues.filter((i) => i.kind === 'mismatch').length,
          practice: p.review.issues.filter((i) => i.kind === 'practice').length,
        },
      }
    case 'brief':
      return {
        ...base,
        type: 'brief',
        request: pickText(p.brief.request, locale),
        code: await highlightFiles(p.files.code),
        conditionCount: p.brief.conditions.length,
        maxLines: 5,
      }
  }
}
