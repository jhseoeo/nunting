import { indentWithTab } from '@codemirror/commands'
import { indentUnit } from '@codemirror/language'
import { basicSetup, Decoration, EditorState, EditorView, keymap, type Extension, type Range } from '@uiw/react-codemirror'
import { editorHighlight, editorTheme } from './editorTheme'

// 레슨의 코드 편집기가 같이 쓰는 구성 (LiveCode, WriteStep). 커서, 선택, 줄 번호, 되돌리기, 들여쓰기는 모두 CodeMirror의 것이다.
// 괄호 자동 닫기와 자동 완성은 끈다: 친 그대로 들어가야 한다. 찾기는 브라우저의 것을 쓴다.
// Tab은 들여쓰기다. Esc를 누른 바로 뒤의 Tab은 편집기를 빠져나간다 (CodeMirror 기본 동작).
export function editorSetup(fileName: string, label: string): Extension {
  const go = fileName.endsWith('.go')
  return [
    basicSetup({ foldGutter: false, highlightActiveLineGutter: false, highlightActiveLine: false, closeBrackets: false, autocompletion: false, syntaxHighlighting: false, highlightSelectionMatches: false, searchKeymap: false }),
    keymap.of([indentWithTab]),
    indentUnit.of(go ? '\t' : fileName.endsWith('.py') ? '    ' : '  '),
    EditorState.tabSize.of(4),
    editorTheme,
    editorHighlight,
    EditorView.lineWrapping,
    hanging(go ? 8 : 6),
    EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
  ]
}

// 접힌 아래쪽은 그 줄의 들여쓰기보다 더 들어간다. 맨 앞으로 떨어지면 새 줄처럼 읽힌다 (CodeView의 wrap과 같다).
const hanging = (by: number) =>
  EditorView.decorations.compute(['doc'], (state) => {
    const ranges: Range<Decoration>[] = []
    for (let n = 1; n <= state.doc.lines; n++) {
      const line = state.doc.line(n)
      const indent = /^[\t ]*/.exec(line.text)![0].replaceAll('\t', '    ').length
      ranges.push(Decoration.line({ attributes: { style: `--hang:${indent + by}ch` } }).range(line.from))
      const lead = /^[\t ]+\S/.exec(line.text)
      if (lead) ranges.push(Decoration.mark({ class: 'cm-lead' }).range(line.from, line.from + lead[0].length))
    }
    return Decoration.set(ranges)
  })
