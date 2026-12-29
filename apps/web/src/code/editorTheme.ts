// 편집기(CodeMirror)의 문법 색. 읽기 화면과 같은 색이다 (syntax.ts).
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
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
