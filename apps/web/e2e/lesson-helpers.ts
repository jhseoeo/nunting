import { expect, type Page } from './fixtures'
import { line, mark, submit } from './review-helpers'
import { TIME_PORT } from './time-port'

const at = (page: Page, id: string) => page.locator(`[data-step="${id}"]`)
const next = (page: Page) => page.getByRole('button', { name: '다음', exact: true }).click()

// 하나뿐인 maps 레슨을 쓰기만 빼고 다 맞힌다.
export async function finishMaps(page: Page) {
  await page.goto('/learn/go/basics/maps?step=2')
  await at(page, 'quiz.maps.001').getByRole('button', { name: '3 0 true 0 false' }).click()
  await next(page)
  await next(page)
  await mark(page, 18, '안쪽 map이 nil이라 panic')
  await submit(page)
  await expect(line(page, 18)).toHaveAttribute('data-state', 'correct')
  await next(page)
  const brief = at(page, 'brief.nil-map-write.001')
  await brief.getByLabel('조건 1', { exact: true }).fill('[ok] 안쪽 map을 만들어 줘')
  await brief.getByLabel('조건 2', { exact: true }).fill('[ok] 자른 slice는 복사해 줘')
  await brief.getByRole('button', { name: '제출', exact: true }).click()
  await expect(brief.locator('[data-condition][data-verdict="covered"]')).toHaveCount(2)
  await next(page)
  await expect(page.getByText('레슨 끝', { exact: true })).toBeVisible()
  // 끝낸 것은 기다리지 않고 저장한다. 저장되기 전에 날을 넘기지 않는다.
  await expect(async () => {
    await page.goto('/learn/go')
    await expect(page.locator('ol').getByRole('img', { name: '완료' })).toHaveCount(1, { timeout: 1000 })
  }).toPass()
}

// 문제를 풀지 않고 끝낸 레슨. 화면으로는 이제 이렇게 끝낼 수 없지만 전에 이렇게 끝낸 사람이 있다.
export async function finishUnsolved(page: Page, language: string, unitId: string, roundId: string) {
  const r = await page.request.post('/api/place', {
    data: { language, unitId, roundId, screen: null, done: true, fresh: false, cards: {}, tab: 'e2e', seq: 1, age: 0 },
  })
  expect(r.status()).toBe(204)
}

// 이 사용자의 기록을 며칠 앞으로 옮긴다 (time-server.ts). playwright.config.ts가 띄운 서버에서만 된다.
export async function passDays(page: Page, email: string, days: number) {
  const r = await page.request.post(`http://127.0.0.1:${TIME_PORT}/?email=${encodeURIComponent(email)}&days=${days}`)
  expect(r.ok(), await r.text()).toBe(true)
}
