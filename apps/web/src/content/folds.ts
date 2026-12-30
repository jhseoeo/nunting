import type { Locale } from '../i18n/locale.ts'
import type { Fold } from './schema.ts'
import { pickText } from './text.ts'

export type FoldView = { ask: string; answer: string; after?: true }

// 접어 두는 질문을 화면 언어로. 없으면 필드도 없다.
export function foldViews(folds: Fold[] | undefined, locale: Locale): { folds?: FoldView[] } {
  return folds ? { folds: folds.map((f) => ({ ask: pickText(f.ask, locale), answer: pickText(f.answer, locale), ...(f.after && { after: true as const }) })) } : {}
}
