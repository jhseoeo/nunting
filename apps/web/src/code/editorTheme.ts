// 편집기(CodeMirror)의 모양. 색은 globals.css의 토큰을 쓰고 문법 색은 읽기 화면과 같다 (syntax.ts).
// 편집기 안쪽(.cm-*)의 모양은 globals.css가 아니라 여기 적는다: CodeMirror는 기본 모양을 레이어 밖에 넣어서 globals.css의 @layer 안 규칙을 늘 이긴다.
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { EditorView } from '@uiw/react-codemirror'
import { SYNTAX } from './syntax'

export const editorHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.bool, t.null, t.atom], color: SYNTAX.word, fontWeight: '700' },
    { tag: [t.standard(t.typeName), t.typeName, t.definition(t.typeName)], color: SYNTAX.word },
    { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], color: SYNTAX.ink, fontWeight: '700' },
    { tag: [t.number, t.string, t.special(t.string), t.character], color: SYNTAX.text },
    { tag: [t.operator, t.operatorKeyword, t.comment, t.lineComment, t.blockComment], color: SYNTAX.quiet },
  ]),
)

const cursor = { borderLeft: '2px solid var(--c-accent)', marginLeft: '-1px' }
const selection = 'color-mix(in srgb, var(--c-accent) 34%, transparent)'

// dark: 여기 안 적은 것(짝 안 맞는 괄호 등)도 CodeMirror가 어두운 바탕용 색으로 고른다. 빼면 검정 커서처럼 밝은 바탕용 색이 된다.
export const editorTheme = EditorView.theme(
  {
    '&': { color: 'var(--c-ink)', backgroundColor: 'transparent' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.8' },
    '.cm-content': { padding: '0.25rem 0' },
    '.cm-cursor, .cm-dropCursor': cursor,
    '&.cm-focused .cm-cursor': cursor,
    // 고른 글자는 줄 바탕(판정, 가리키는 줄) 위에 얇게 덧칠한다. 기본처럼 글자 뒤에 두면 바탕이 칠해진 줄에서 가려진다.
    '.cm-selectionLayer': { zIndex: '1 !important', pointerEvents: 'none' },
    '.cm-selectionLayer .cm-selectionBackground': { background: selection },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': { background: selection },
    '.cm-line::selection, .cm-line ::selection': { color: 'currentColor' },
    '&.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--c-rule)' },
    '.cm-line': { padding: '0 1rem 0 var(--hang, 0px)', textIndent: 'calc(-1 * var(--hang, 0px))' },
    // 접을 곳이 들여쓰기 바로 뒤뿐이어도 첫 줄을 비우지 않는다
    '.cm-lead': { whiteSpace: 'pre' },
    '.cm-gutters': { border: '0', backgroundColor: 'transparent', color: 'var(--c-soft)' },
    '.cm-lineNumbers .cm-gutterElement': { width: 'var(--gutter)', padding: '0 var(--gutter-gap) 0 0', textAlign: 'right' },
    '@media (max-width: 1023px)': {
      '.cm-line:has(.code-hint)': { paddingRight: '2.75rem' },
    },
  },
  { dark: true },
)
