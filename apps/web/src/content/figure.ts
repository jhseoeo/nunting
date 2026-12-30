// 문제의 figure(값과 이름)를 화면에 줄 모양으로 바꾼다. 색과 자리는 learn/Figure.tsx와 globals.css의 .figure에만 있다.
import type { Locale } from '../i18n/locale.ts'
import type { Figure } from './schema.ts'
import { pickText } from './text.ts'

// 그림의 글(Text)을 화면 언어로 고른 것.
export type FigureView =
  | (Omit<Extract<Figure, { kind: 'map' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'cases' }>, 'alt' | 'cases'> & { alt: string; cases: { label: string; value: string | null; out: string[] }[] })
  | (Omit<Extract<Figure, { kind: 'slice' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'cut' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'vars' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'calls' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'divide' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'io' }>, 'alt'> & { alt: string })
  | (Omit<Extract<Figure, { kind: 'loop' }>, 'alt'> & { alt: string })

export function figureView(f: Figure, locale: Locale): FigureView {
  const alt = pickText(f.alt, locale)
  if (f.kind === 'cases') return { ...f, alt, cases: f.cases.map((c) => ({ ...c, label: pickText(c.label, locale) })) }
  return { ...f, alt }
}
