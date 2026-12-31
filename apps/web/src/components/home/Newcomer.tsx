import { useTranslations } from 'next-intl'
import Link from 'next/link'
import type { HighlightedLine } from '@/code/highlight'
import { Scene } from '@/components/landing/Scene'
import type { HomeView } from '@/home/view'
import type { LanguageId } from '@/languages'
import { learnPath } from '@/paths'
import { CodePeek, Progress } from './parts'

// 아직 아무 레슨도 안 연 사람의 메인. 언어 이름과 그 언어의 코드가 가장 크다. 세 코드가 같은 일을 해서 눈으로 비교하며 고른다.
export function Newcomer({ view, samples }: { view: HomeView; samples: Partial<Record<LanguageId, HighlightedLine[]>> }) {
  const t = useTranslations('main')
  return (
    <div className="home-page" data-home="new">
      <header className="home-ask">
        <h1>{t('ask')}</h1>
        <p>{t('sameText')}</p>
      </header>
      <Scene each className="same-rows">
        {view.languages.map((l) => {
          const side = (
            <span className="same-side">
              <span className="same-name">{l.name}</span>
              <Progress language={l} />
              {l.open && <span className="same-open">{t('list')}</span>}
            </span>
          )
          const sample = samples[l.id]
          return l.open ? (
            <Link key={l.id} href={learnPath(l.id)} className="same-row">
              {side}
              {sample && <CodePeek lines={sample} />}
            </Link>
          ) : (
            <div key={l.id} className="same-row" data-soon>
              {side}
            </div>
          )
        })}
      </Scene>
    </div>
  )
}
