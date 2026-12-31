import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import type { HighlightedLine } from '@/code/highlight'
import { Tokens } from '@/components/landing/Tokens'
import { Steps } from '@/components/Steps'
import type { LanguageView, Seat } from '@/home/view'

const width = (l: HighlightedLine) => l.tokens.reduce((n, t) => n + t.content.replaceAll('\t', '    ').length, 0)

// 읽기만 하는 코드. 누르면 레슨에서 다 볼 수 있어서 낭독기에는 읽히지 않는다. from: 첫 줄의 번호. 없으면 번호를 적지 않는다.
export function CodePeek({ lines, from }: { lines: HighlightedLine[]; from?: number }) {
  const len = Math.max(...lines.map(width))
  return (
    <div aria-hidden translate="no" className="peek" data-wide={len > 44 || undefined} style={{ '--len': len } as CSSProperties}>
      {lines.map((l, i) => (
        <div key={i} className="peek-line" style={{ '--i': i } as CSSProperties}>
          {from !== undefined && <span>{from + i}</span>}
          <code>
            <Tokens line={l} />
          </code>
        </div>
      ))}
    </div>
  )
}

// 레슨의 어디까지 봤는지. 글자가 말하고 칸은 거든다.
export function ScreenAt({ seat }: { seat: Seat }) {
  const t = useTranslations('main')
  const { kind, n, total } = seat
  const seen = kind === 'unsolved' ? total : n - 1
  return (
    <span className="screen-at">
      <span>{kind === 'unsolved' ? t('unsolved') : kind === 'next' ? t('screens', { total }) : t('screen', { n, total })}</span>
      <Steps total={total} done={(i) => i < seen} current={kind === 'seen' || kind === 'again' ? n - 1 : undefined} />
    </span>
  )
}

// 언어마다 어디까지 했는지
export function Progress({ language: l }: { language: LanguageView }) {
  const t = useTranslations('main')
  const th = useTranslations('home')
  if (!l.open) return <span className="screen-at">{t('soon')}</span>
  if (l.failed) return <span className="screen-at">{t('failed')}</span>
  return (
    <span className="screen-at">
      <span>{l.done === 0 ? t('lessons', { total: l.total }) : l.done === l.total ? t('lessonsDone', { total: l.total }) : th('progress', { done: l.done, total: l.total })}</span>
      <Steps total={l.total} done={(i) => i < l.done} />
    </span>
  )
}
