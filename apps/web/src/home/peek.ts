// 카드에 보일 화면의 조각. 레슨이 문제를 풀기 전에 이미 보여 주는 것(코드, 조건 쓰기의 요청)만 꺼낸다.
// 답, 해설, 어긋난 곳, 고친 코드, 숨은 테스트와 리뷰의 어긋나는 예시(files.examples)는 여기서 읽지 않는다.
import { highlightCode, type HighlightedLine } from '../code/highlight.ts'
import type { BundledProblem } from '../content/build.ts'
import { pickText } from '../content/text.ts'
import type { Locale } from '../i18n/locale.ts'

// from: 첫 줄의 번호. files: 이 화면의 파일 이름 모두(첫 파일의 코드만 보인다).
export type Peek = { kind: 'code'; files: string[]; from: number; lines: HighlightedLine[] } | { kind: 'request'; text: string }

export const PEEK_LINES = 13

// 파일이 다 안 들어가면 import는 건너뛰고 코드부터 보인다. 줄 번호는 파일의 번호 그대로다.
export function firstLine(lines: string[], max = PEEK_LINES): number {
  if (lines.length <= max) return 0
  let i = 0
  for (let inImport = false; i < lines.length; i++) {
    const line = lines[i]!
    if (inImport) inImport = !/^[)}]/.test(line)
    else if (/^(import|from)\b.*[({]\s*$/.test(line)) inImport = true
    else if (!/^(package|import|from)\b|^\s*$/.test(line)) break
  }
  return Math.min(i, lines.length - max)
}

export async function peekOf(p: BundledProblem | undefined, locale: Locale): Promise<Peek | null> {
  if (!p) return null
  const files = p.files.example ?? p.files.code ?? p.files.starter ?? []
  const file = files[0]
  if (!file) return p.type === 'brief' ? { kind: 'request', text: pickText(p.brief.request, locale) } : null
  const lines = await highlightCode(file.name, file.content)
  const from = firstLine(lines.map((l) => l.tokens.map((t) => t.content).join('')))
  return { kind: 'code', files: files.map((f) => f.name), from: from + 1, lines: lines.slice(from, from + PEEK_LINES) }
}
