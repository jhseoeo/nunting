// 로그인한 사람의 메인(/). 처음 온 사람은 언어를 고르고, 배우던 사람은 보던 화면이 카드로 나온다.
// 줄이 스크롤로 나오는 방식이 엔진마다 달라서 세 브라우저로 돌린다.
// 확인용 내용: Go는 maps(5화면) 하나, Python은 falsy-values(5화면)와 tests(1화면), TypeScript는 erased-types(6화면) 하나.
import { expect, test, type Page } from './fixtures'
import { finishMaps, finishUnsolved, passDays } from './lesson-helpers'

test.use({ locale: 'ko-KR' })
test.setTimeout(40_000) // 실행기를 기다리지 않는다

const lead = (page: Page) => page.locator('[data-lead]')
const title = (page: Page) => page.getByRole('heading', { level: 1 })
const row = (page: Page, href: string) => page.locator(`a[href="${href}"]`)
const count = (page: Page) => page.locator('[data-lesson-belt]').getByText(/^\d+ \/ \d+$/)
const screen = (page: Page) => page.locator('[data-step]:not([hidden])')

const LESSONS = {
  go: ['basics', 'maps', ['card.maps.001', 'quiz.maps.001', 'write.maps.001', 'review.nil-map-write.001', 'brief.nil-map-write.001']],
  python: ['empty', 'falsy-values', ['card.falsy-values.001', 'quiz.falsy-values.001', 'review.falsy-values.002', 'review.falsy-values.001', 'brief.falsy-values.001']],
  typescript: ['types', 'erased-types', ['card.erased-types.001', 'card.erased-types.002', 'quiz.erased-types.001', 'review.erased-types.002', 'review.erased-types.001', 'brief.erased-types.001']],
} as const
type Lang = keyof typeof LESSONS
const href = (l: Lang) => `/learn/${l}/${LESSONS[l][0]}/${LESSONS[l][1]}`

// 화면이 보내는 것과 같은 저장. n번째 화면을 보고 있었다. 화면 수보다 크면 끝 화면이다.
let seq = 0
async function see(page: Page, l: Lang, n: number) {
  const [unitId, roundId, ids] = LESSONS[l]
  const r = await page.request.post('/api/place', {
    data: { language: l, unitId, roundId, screen: ids[n - 1] ?? null, done: false, fresh: false, cards: {}, tab: 'home', seq: ++seq, age: 0 },
  })
  expect(r.status(), await r.text()).toBe(204)
}
const finish = (page: Page, l: Lang) => finishUnsolved(page, l, LESSONS[l][0], LESSONS[l][1])

test('a newcomer picks a language by its code', async ({ page }) => {
  await page.goto('/')
  await expect(title(page)).toHaveText('어떤 언어부터 읽어 볼까요?')
  await expect(lead(page)).toHaveCount(0)
  const main = page.getByRole('main')
  await expect(main.getByRole('link')).toHaveCount(3)
  await expect(main).toContainText('func total(orders []Order) int {')
  await expect(main).toContainText('def total(orders: list[Order]) -> int:')
  await expect(main).toContainText('function total(orders: Order[]): number {')
  await expect(main.locator('[data-soon]')).toHaveText(/^Rust\s*준비 중$/)
  await main.getByRole('link', { name: /^Python/ }).click()
  await expect(page).toHaveURL(/\/learn\/python$/)
  await page.getByRole('link', { name: '메인으로' }).click()
  await expect(title(page)).toHaveText('어떤 언어부터 읽어 볼까요?') // 목록만 보고 돌아왔다
})

test('the card opens the screen last seen, from anywhere on it', async ({ page }) => {
  await see(page, 'typescript', 2)
  await page.goto('/')
  await expect(title(page)).toHaveText(/^TypeScript /)
  await expect(lead(page)).toContainText('6화면 중 2번째')
  await expect(page.getByRole('main').getByRole('link', { name: /이어서 하기$/ })).toHaveCount(1)
  await lead(page).locator('.lead-code').click({ force: true }) // 버튼이 아니라 코드. 버튼의 누르는 자리가 카드를 덮고 있다
  await expect(count(page)).toHaveText('2 / 6')
  await expect(screen(page)).toHaveAttribute('data-step', 'card.erased-types.002')
  // 카드에 있던 코드가 그 화면의 코드다
  const shown = (await screen(page).textContent())!
  await page.goBack()
  const line = (await lead(page).locator('.peek code').first().textContent())!
  expect(shown).toContain(line.trim())
})

test('two languages: the last one is the card, the other is one row away', async ({ page }) => {
  await see(page, 'go', 4)
  await see(page, 'python', 2)
  await page.goto('/')
  await expect(title(page)).toHaveText(/^Python /)
  await expect(lead(page)).toContainText('5화면 중 2번째')
  await expect(row(page, href('go'))).toContainText('5화면 중 4번째')
  await row(page, href('go')).click()
  await expect(count(page)).toHaveText('4 / 5')
  // 방금 본 언어가 카드가 된다
  await expect(async () => {
    await page.goto('/')
    await expect(title(page)).toHaveText('Go map', { timeout: 1000 })
  }).toPass()
})

test('choosing a language opens its lessons, and the list leads back', async ({ page }) => {
  await see(page, 'go', 1)
  await page.goto('/')
  await expect(row(page, '/learn/go')).toContainText('레슨 1개')
  await expect(page.locator('[data-soon]')).toHaveText(/^Rust\s*준비 중$/)
  const ts = row(page, '/learn/typescript')
  await ts.focus() // 키보드로도 열린다
  await expect(ts).toBeInViewport()
  await expect(ts).toHaveCSS('opacity', '1')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/learn\/typescript$/)
  await page.getByRole('link', { name: '메인으로' }).click()
  await expect(lead(page)).toBeVisible()
})

test('a problem without code shows its request, and no answer is on the page', async ({ page }) => {
  await see(page, 'go', 5)
  await page.goto('/')
  await expect(lead(page)).toContainText('5화면 중 5번째')
  await expect(lead(page).locator('blockquote')).toBeVisible()
  await expect(lead(page).locator('.peek')).toHaveCount(0)
  // 조건 쓰기의 답(적어야 할 조건)은 페이지 데이터에도 없다
  const html = await (await page.request.get('/')).text()
  for (const answer of ['안쪽 map', '복사']) expect(html).not.toContain(answer)
})

test('seen to the end without solving: it says so and offers the next lesson too', async ({ page }) => {
  await see(page, 'python', 6)
  await page.goto('/')
  await expect(lead(page)).toContainText('끝까지 봤어요. 푼 문제는 아직 없어요.')
  await expect(page.getByRole('link', { name: /다음 레슨 열기$/ })).toHaveAttribute('href', '/learn/python/reading/tests')
  await lead(page).getByRole('link').click()
  await expect(page.locator('[data-unsolved]')).toBeVisible()
})

test('right after finishing a lesson the card is the next lesson', async ({ page }) => {
  await finish(page, 'python')
  await page.goto('/')
  await expect(lead(page)).toContainText('레슨까지 끝냈어요.')
  await expect(row(page, '/learn/python')).toContainText('레슨 2개 중 1개 끝냄')
  await lead(page).getByRole('link', { name: /다음 레슨 열기$/ }).click()
  await expect(page).toHaveURL(/\/learn\/python\/reading\/tests/)
})

test('rereading a finished lesson continues there and still offers the next one', async ({ page }) => {
  await finish(page, 'python')
  await see(page, 'python', 3)
  await page.goto('/')
  await expect(lead(page)).toContainText('끝낸 레슨을 다시 보고 있었어요.')
  await expect(lead(page)).toContainText('5화면 중 3번째')
  await expect(page.getByRole('link', { name: /다음 레슨 열기$/ })).toBeVisible()
  await lead(page).getByRole('link').click()
  await expect(count(page)).toHaveText('3 / 5')
})

test('one language finished, then all of them, with nothing to review', async ({ page }) => {
  await finish(page, 'go')
  await page.goto('/')
  await expect(title(page)).toHaveText('Go 레슨 1개를 모두 끝냈어요.')
  await expect(page.getByText('레슨에서 문제를 풀면 하루 뒤부터 복습이 열려요.')).toBeVisible()
  await expect(lead(page)).toHaveCount(0)
  await expect(row(page, '/learn/go')).toContainText('레슨 1개 모두 끝냄')
  await expect(row(page, '/learn/python')).toContainText('첫 레슨은')

  await finish(page, 'typescript')
  await finish(page, 'python')
  await finishUnsolved(page, 'python', 'reading', 'tests')
  await page.goto('/')
  await expect(title(page)).toHaveText('레슨 4개를 모두 끝냈어요.')
  await row(page, '/learn/go').click()
  await expect(page).toHaveURL(/\/learn\/go$/)
})

test.describe('reviews', () => {
  test.skip(!!process.env.PROLANG_E2E_BASE_URL, 'needs the server that playwright.config.ts starts')

  test('a due review is the card when there is no lesson left, and a row when there is', async ({ page, user }) => {
    await finishMaps(page)
    await page.goto('/')
    await expect(page.locator('[data-next-review]')).toContainText('다음 복습은')
    await expect(page.getByRole('link', { name: /복습/ })).toHaveCount(0)

    await passDays(page, user.email, 1)
    await page.goto('/')
    await expect(title(page)).toHaveText('Go 복습 2개')
    await expect(lead(page)).toContainText('Go 레슨 1개를 모두 끝냈어요.')
    await expect(lead(page).locator('.peek')).toBeVisible()

    await see(page, 'typescript', 1)
    await page.goto('/')
    await expect(title(page)).toHaveText(/^TypeScript /)
    const reviews = page.locator('[data-reviews]').getByRole('link')
    await expect(reviews).toHaveText(['Go 복습 2개 풀기'])
    await reviews.click()
    await expect(page).toHaveURL(/\/learn\/go\/today/)
    await expect(screen(page)).toHaveCount(1)
  })
})

test('nothing scrolls sideways or stays hidden, wide or narrow, with or without motion', async ({ page }) => {
  await see(page, 'go', 4)
  await see(page, 'python', 3)
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion })
    for (const [width, height] of [[1280, 720], [1024, 700], [390, 844], [320, 640]] as const) {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBeLessThanOrEqual(width)
      const rows = page.locator('.shelf-rows > *')
      await rows.last().scrollIntoViewIfNeeded()
      await expect(page.locator('[data-scene="wait"]')).toHaveCount(0)
      if (reducedMotion === 'reduce') await expect(page.locator('[data-scene]')).toHaveCount(0)
      for (const r of await rows.all()) await expect(r).toHaveCSS('opacity', '1')
    }
  }
})
