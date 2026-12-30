import type { CSSProperties, ReactNode } from 'react'
import { getTranslations } from 'next-intl/server'
import { highlightCode } from '@/code/highlight'
import { titleLines, titleWidth } from '../titleLines'
import { Gaze } from './Gaze'
import { ReadDemo } from './ReadDemo'
import { READ_CODE } from './readTrace'
import { ReviewDemo } from './ReviewDemo'
import { Scene } from './Scene'
import { Tokens } from './Tokens'

// 로그인 전 첫 화면 (DESIGN.md Layout 첫 화면). 큰 제목 → 코드 읽기 → 시킨 대로 짰는지 → 레슨 열 개 → 시작.
// 리뷰 예시는 도구가 잡는 버그가 아니라 테스트는 통과하는데 요청과 다르게 동작하는 코드다. 레슨 문제와 겹치지 않게 여기에만 둔다.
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

const HELLO = `package main

import "fmt"

func main() {
	fmt.Println("Hello, World")
}`

// Go 입문 레슨의 순서. round가 콘텐츠에 있으면 열린 레슨이고, 없으면 준비 중이다. 이름과 설명은 messages의 picker.path.lessons.
const PATH = [
  { key: 'hello', round: 'hello-world' },
  { key: 'variables', round: 'variables' },
  { key: 'functions', round: 'functions' },
  { key: 'flow', round: 'if-for' },
  { key: 'slice', round: 'slice-basics' },
  { key: 'map', round: 'maps' },
  { key: 'struct', round: 'structs' },
  { key: 'errors', round: 'errors' },
  { key: 'library', round: 'standard-library' },
  { key: 'file', round: 'one-file' },
] as const

const code = (chunks: ReactNode) => <code className="font-mono text-[0.88em] font-medium">{chunks}</code>
const nth = (i: number) => ({ '--i': i }) as CSSProperties

// actions: 소개 밑의 로그인 버튼. closing: 맨 아래의 시작 버튼. openRounds: 지금 있는 Go 레슨.
export async function Landing({ actions, closing, openRounds }: { actions: ReactNode; closing: ReactNode; openRounds: string[] }) {
  const t = await getTranslations('picker')
  const tr = await getTranslations('review')
  const [read, sample, hello] = await Promise.all([highlightCode('main.go', READ_CODE), highlightCode('orders.go', SAMPLE), highlightCode('main.go', HELLO)])
  const title = titleLines(t('title'))
  const short = title.map((l) => titleLines(l, 2)) // 폰에서는 줄마다 한 번 더 나눈다
  const open = PATH.filter((p) => openRounds.includes(p.round)).length
  let word = 0
  return (
    <div data-hero className="landing">
      <Gaze />
      <section className="hero">
        <h1 style={{ '--n': titleWidth(title), '--n-short': titleWidth(short.flat()) } as CSSProperties} className="hero-title">
          {short.map((halves) => (
            <span key={halves[0]} className="block">
              {halves.map((half) => (
                <span key={half} className="title-half">
                  {half.split(' ').map((w) => (
                    <span key={w}>
                      <span className="hero-word" style={nth(word++)}>
                        {w}
                      </span>{' '}
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="hero-foot">
          <div className="space-y-2">
            <p className="hero-lead">{t('lead')}</p>
            <p className="land-text">{t('intro')}</p>
          </div>
          {actions}
        </div>
      </section>

      <ReadDemo lines={read} />

      <section className="land-section">
        <h2 className="land-title">{t('checkTitle')}</h2>
        <ReviewDemo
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

      <section className="land-section">
        <h2 className="land-title">{t('path.title')}</h2>
        <p className="land-text mt-3">{t('path.text', { open, more: openRounds.length - open })}</p>
        <Scene each className="path">
          {PATH.map(({ key, round }, i) => {
            const ready = openRounds.includes(round)
            return (
              <div key={key} data-path={key} data-open={ready || undefined} className="path-row">
                <div>
                  <span className="path-no">{i + 1}</span>
                  <div className="path-body">
                    <h3>{t(`path.lessons.${key}.name`)}</h3>
                    <p>{t(`path.lessons.${key}.reads`)}</p>
                    {!ready && <span className="path-soon">{t('path.soon')}</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </Scene>
      </section>

      <Scene className="closing">
        <div className="space-y-8">
          <h2 className="closing-title">{t('closing.title')}</h2>
          {closing}
        </div>
        <figure aria-label={t('closing.codeLabel')} translate="no" className="closing-code">
          {hello.map((l, i) => (
            <div key={i} style={nth(i)}>
              <span aria-hidden>{i + 1}</span>
              <code>
                <Tokens line={l} />
              </code>
            </div>
          ))}
        </figure>
      </Scene>
    </div>
  )
}
