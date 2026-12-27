// 복습에서는 어긋난 곳이 몇 개인지 제출 전에 알려 주지 않는다. 레슨에서는 무엇을 하는 코드인지 고른 뒤에 알려 준다.
import { NextIntlClientProvider } from 'next-intl'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { buildContentBundle } from '@/content/build'
import { toProblemView } from '@/content/views'
import { LanguageProvider } from '@/learn/LanguageProvider'
import { ReviewStep, SpotCount } from '@/learn/ReviewStep'
import { RunnerProvider } from '@/runner/RunnerProvider'
import ko from '../messages/ko.json'

vi.mock('@/review/actions', () => ({ gradeReview: vi.fn(), revealReview: vi.fn() }))
vi.mock('@/learn/VisibleTests', () => ({ useVisibleTests: () => ({ busy: false, shown: null, run: () => {} }), VisibleTestResults: () => null }))

async function reviewView() {
  const { problems } = await buildContentBundle('../../content/go', { includeCandidates: true })
  const view = await toProblemView(problems['review.slice-window.005']!, 'ko')
  if (view.type !== 'review') throw new Error('not a review')
  return view
}

const html = (node: ReactNode) =>
  renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale: 'ko',
      messages: ko,
      children: createElement(LanguageProvider, { language: 'go', children: createElement(RunnerProvider, { language: 'go', children: node }) }),
    }),
  )

test('a lesson says how many spots to find, once the question is answered', async () => {
  const view = await reviewView()
  expect(html(createElement(ReviewStep, { view }))).not.toContain('data-counts')
  expect(html(createElement(SpotCount, { counts: view.counts }))).toBe('요청과 어긋난 곳 2개, 고칠 만한 곳 1개')
})

test('a review does not', async () => {
  const page = html(createElement(ReviewStep, { view: await reviewView(), hideCounts: true }))
  expect(page).toContain('어긋난 곳 찾기')
  expect(page).not.toMatch(/(어긋난|고칠 만한) 곳 \d개/)
})
