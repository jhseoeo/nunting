import type { CodeFileView } from './highlight'

// 한 줄이 길면 글자를 조금 줄여 접히는 줄을 줄인다.
export const wideCode = (file: CodeFileView) => file.lines.some((l) => l.tokens.reduce((n, t) => n + t.content.replaceAll('\t', '    ').length, 0) > 58)
