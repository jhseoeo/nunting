import type { CSSProperties, ReactNode } from 'react'
import { getTranslations } from 'next-intl/server'
import { highlightCode } from '@/code/highlight'
import { HeroSample } from './HeroSample'
import { Sash } from './Sash'
import { titleLines, titleWidth } from './titleLines'

// 첫 화면 (DESIGN.md Layout 홈): 무엇을 하는 곳인지 말하고, 바로 아래에서 실제 리뷰 문제 하나를 풀어 보게 한다. 홈과 로그인이 같이 쓴다.
// 도구가 잡는 버그가 아니라 테스트는 통과하는데 요청과 다르게 동작하는 코드다. 레슨 문제와 겹치지 않게 여기에만 둔다.
// actions는 소개 바로 아래 자리다: 로그인 버튼, 또는 이어서 하기와 트랙.
const SAMPLE = `func activeOrders(orders []Order) []Order {
	active := orders[:0]
	for _, o := range orders {
		if !o.Canceled {
			active = append(active, o)
		}
	}
	sort.Slice(active, func(i, j int) bool {
		return active[i].CreatedAt < active[j].CreatedAt
	})
	return active
}`
const SAMPLE_LINE = 2

const code = (chunks: ReactNode) => <code className="font-mono text-[0.88em] font-medium">{chunks}</code>

export async function Hero({ actions }: { actions: ReactNode }) {
  const t = await getTranslations('picker')
  const tr = await getTranslations('review')
  const sample = await highlightCode('orders.go', SAMPLE)
  const title = titleLines(t('title'))
  return (
    <div data-hero>
      <section className="on-mat teeth-bottom relative overflow-hidden pt-9 lg:pt-14">
        <h1 style={{ '--n': titleWidth(title) } as CSSProperties} className="hero-title px-5 lg:px-14">
          {title.map((l) => (
            <span key={l} className="block">
              {l}{' '}
            </span>
          ))}
        </h1>
        <div className="relative mt-8 lg:mt-10 lg:min-h-[430px]">
          <Sash label={(await getTranslations('common'))('appName')} />
          <div className="relative space-y-6 px-5 pt-32 pb-14 lg:w-[660px] lg:pt-40 lg:pl-14">
            <div className="space-y-2">
              <p className="text-headline-md">{t('lead')}</p>
              <p className="max-w-[34em] text-[18px] leading-[1.7] font-medium">{t('intro')}</p>
            </div>
            {actions}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-content px-5 py-14 lg:px-10">
        <HeroSample
          caption={t('sample.caption')}
          file={{ name: 'orders.go', lines: sample }}
          answer={SAMPLE_LINE}
          text={{
            request: t('sample.request'),
            requestText: t('sample.requestText'),
            passed: t('sample.passed'),
            ask: t('sample.ask'),
            notThis: t('sample.notThis'),
            reveal: t('sample.reveal'),
            caught: tr('note.caught'),
            structureName: t('sample.structureName'),
            instruction: t('sample.instruction'),
          }}
          structureText={t.rich('sample.structureText', { c: code })}
          instructionText={t.rich('sample.instructionText', { c: code })}
        />
      </section>
    </div>
  )
}
