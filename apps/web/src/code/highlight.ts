// 코드를 줄 단위 토큰으로 바꾼다. 문법은 파일 이름의 확장자로 고른다 (서버에서만 부른다: 클라이언트 번들에 shiki를 싣지 않는다).
import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import type { ThemeRegistration } from 'shiki/core'
import { SYNTAX } from './syntax.ts'

export type Token = { content: string; style?: Record<string, string> }
export type HighlightedLine = { tokens: Token[] }
// change: 변경 리뷰에서 이 파일이 어떻게 바뀌었는지. new는 새 파일(added는 비운다), removed는 at번 줄 바로 위에 있던 없어진 줄.
export type FileChange = { status: 'new' | 'changed' | 'same'; added: number[]; removed: { at: number; line: HighlightedLine }[] }
// hints: 문법을 모르는 사람만 줄 끝의 ?를 눌러 보는 한 줄 설명.
export type CodeFileView = { name: string; lines: HighlightedLine[]; change?: FileChange; hints?: { line: number; text: string }[] }

const THEME: ThemeRegistration = {
  name: 'dojo',
  type: 'light',
  colors: { 'editor.foreground': SYNTAX.ink, 'editor.background': '#ffffff' },
  settings: [
    { settings: { foreground: SYNTAX.ink } },
    { scope: ['keyword', 'storage', 'constant.language', 'variable.language'], settings: { foreground: SYNTAX.word, fontStyle: 'bold' } },
    { scope: ['storage.type', 'support.type', 'entity.name.type', 'entity.other.inherited-class', 'support.class'], settings: { foreground: SYNTAX.word, fontStyle: '' } },
    { scope: ['storage.type.function', 'storage.type.class', 'keyword.function', 'keyword.type', 'keyword.var', 'keyword.package', 'keyword.import'], settings: { foreground: SYNTAX.word, fontStyle: 'bold' } },
    { scope: ['entity.name.function', 'support.function'], settings: { foreground: SYNTAX.ink, fontStyle: 'bold' } },
    { scope: ['string', 'punctuation.definition.string', 'constant.numeric', 'constant.character'], settings: { foreground: SYNTAX.text } },
    { scope: ['meta.template.expression'], settings: { foreground: SYNTAX.ink } },
    { scope: ['keyword.operator', 'comment', 'punctuation.definition.comment'], settings: { foreground: SYNTAX.quiet, fontStyle: '' } },
  ],
}

const GRAMMARS: Record<string, string> = { ts: 'typescript', py: 'python' }

let highlighter: Promise<HighlighterCore> | undefined

function getHighlighter(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [THEME],
    langs: [import('shiki/langs/go.mjs'), import('shiki/langs/typescript.mjs'), import('shiki/langs/python.mjs')],
    engine: createJavaScriptRegexEngine(),
  })
  return highlighter
}

// tokenizeTimeLimit: 우리가 쓴 짧은 파일만 칠하므로 시간 제한을 끈다. 켜 두면 바쁜 서버가 색을 빼고 돌려준다.
// 줄 수는 소스 줄 수와 같다: 끝 줄바꿈 뒤에 빈 줄을 만들지 않는다 (리뷰 정답의 줄 번호와 맞아야 한다).
export async function highlightCode(fileName: string, code: string): Promise<HighlightedLine[]> {
  const h = await getHighlighter()
  const src = code.endsWith('\n') ? code.slice(0, -1) : code
  const { tokens } = h.codeToTokens(src, { lang: GRAMMARS[fileName.slice(fileName.lastIndexOf('.') + 1)] ?? 'go', theme: 'dojo', tokenizeTimeLimit: 0 })
  return tokens.map((line) => ({
    tokens: line.map((t) => ({
      content: t.content,
      ...((t.color && t.color.toLowerCase() !== SYNTAX.ink) || t.fontStyle ? { style: { ...(t.color && { color: t.color }), ...(((t.fontStyle ?? 0) & 2) !== 0 && { fontWeight: '700' }) } } : {}),
    })),
  }))
}
