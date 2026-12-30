import type { HighlightedLine } from '@/code/highlight'

export function Tokens({ line }: { line: HighlightedLine }) {
  if (line.tokens.length === 0) return ' '
  return line.tokens.map((t, i) => (
    <span key={i} style={t.style}>
      {t.content}
    </span>
  ))
}
